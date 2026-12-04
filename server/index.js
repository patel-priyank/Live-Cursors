import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { v4 as uuidv4 } from 'uuid';

const server = http.createServer();
const wsServer = new WebSocketServer({ server });
const port = 8000;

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
