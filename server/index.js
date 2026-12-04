import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { v4 as uuidv4 } from 'uuid';

// Hosts like Railway assign the port through the environment.
const port = Number(process.env.PORT) || 8000;

/**
 * In production the built client (client/dist) is served from this same
 * process, so the page and the WebSocket share one origin. In development
 * Vite serves the client instead and this folder may not exist.
 */
const DIST_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

const sendFile = async (response, filePath) => {
  const info = await stat(filePath).catch(() => null);
  if (!info?.isFile()) return false;

  response.writeHead(200, {
    'Content-Type': CONTENT_TYPES[path.extname(filePath)] ?? 'application/octet-stream',
    // Vite fingerprints everything under /assets, so those can be cached forever.
    'Cache-Control': filePath.includes(`${path.sep}assets${path.sep}`)
      ? 'public, max-age=31536000, immutable'
      : 'no-cache'
  });
  createReadStream(filePath).pipe(response);
  return true;
};

const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const filePath = path.join(DIST_DIR, decodeURIComponent(pathname));

  // Refuse anything that resolves outside DIST_DIR (e.g. /../server/index.js).
  if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
    response.writeHead(403).end();
    return;
  }

  // Unknown paths fall back to index.html so client-side routes still load.
  if (await sendFile(response, filePath)) return;
  if (await sendFile(response, path.join(DIST_DIR, 'index.html'))) return;

  response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Client not built. Run npm run build.');
});

const wsServer = new WebSocketServer({ server });

// Keep in sync with USERNAME_MAX_LENGTH in client/src/constants.js.
const USERNAME_MAX_LENGTH = 20;
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

/**
 * Both maps are keyed by a per-connection uuid.
 * connections: uuid -> WebSocket
 * users:       uuid -> { username, color, state: { x, y } | {} }
 */
const connections = {};
const users = {};

/**
 * Sends the full user map to every client, along with that client's own uuid
 * so it can find itself (pin its row first, skip drawing its own cursor).
 */
const broadcast = () => {
  Object.entries(connections).forEach(([uuid, connection]) => {
    if (connection.readyState !== WebSocket.OPEN) return;
    connection.send(JSON.stringify({ you: uuid, users }));
  });
};

const isCoordinate = value => typeof value === 'number' && Number.isFinite(value);

/**
 * Clients only ever send { x, y }. Anything malformed is dropped silently
 * rather than letting a bad payload throw and kill the process.
 */
const handleMessage = (uuid, bytes) => {
  let message;

  try {
    message = JSON.parse(bytes.toString());
  } catch {
    return;
  }

  if (!message || !isCoordinate(message.x) || !isCoordinate(message.y)) return;

  users[uuid].state = { x: Math.round(message.x), y: Math.round(message.y) };

  broadcast();
};

const handleClose = uuid => {
  console.log(`${users[uuid].username} disconnected`);

  delete connections[uuid];
  delete users[uuid];

  broadcast();
};

wsServer.on('connection', (connection, request) => {
  // URLSearchParams decodes username and color arriving as query params
  const { searchParams } = new URL(`http://${process.env.HOST ?? 'localhost'}${request.url}`);
  const username = (searchParams.get('username') ?? '').trim();
  const color = searchParams.get('color') ?? '';

  // 1008 = policy violation. The reason string is visible to the client.
  if (!username || username.length > USERNAME_MAX_LENGTH) {
    connection.close(1008, `username must be 1-${USERNAME_MAX_LENGTH} characters`);
    return;
  }

  if (!COLOR_PATTERN.test(color)) {
    connection.close(1008, 'color must be a #rrggbb hex value');
    return;
  }

  const uuid = uuidv4();
  connections[uuid] = connection;
  users[uuid] = {
    username,
    color: color.toLowerCase(),
    state: {} // empty until the first mousemove
  };

  console.log(`${username} connected`);

  connection.on('message', message => handleMessage(uuid, message));
  connection.on('close', () => handleClose(uuid));

  /**
   * Without an 'error' listener, ws re-throws socket errors (e.g. an invalid
   * frame) and crashes the whole server. 'close' still fires afterwards.
   */
  connection.on('error', error => console.error(`${username}: ${error.message}`));

  // Let everyone (including the newcomer) see the new user right away.
  broadcast();
});

server.listen(port, () => {
  console.log(`WebSocketServer running on port ${port}`);
});
