import http from 'http';
import { WebSocketServer } from 'ws';
import { v4 as uuidv4 } from 'uuid';

const server = http.createServer();
const wsServer = new WebSocketServer({ server });
const port = 8000;

const connections = {};
const users = {};

const broadcast = () => {
  Object.keys(connections).forEach(uuid => {
    const connection = connections[uuid];
    const message = JSON.stringify(users);
    connection.send(message);
  });
};

const handleMessage = (uuid, bytes) => {
  const message = JSON.parse(bytes.toString());
  const user = users[uuid];
  user.state = message;

  console.log(`${user.username} updated their state to ${JSON.stringify(user.state)}`);

  broadcast();
};

const handleClose = uuid => {
  console.log(`${users[uuid].username} disconnected`);

  delete connections[uuid];
  delete users[uuid];

  broadcast();
};

wsServer.on('connection', (connection, request) => {
  const { searchParams } = new URL(`http://${process.env.HOST ?? 'localhost'}${request.url}`);
  const username = searchParams.get('username');

  if (!username) {
    connection.close(1008, 'username required');
    return;
  }

  const uuid = uuidv4();
  connections[uuid] = connection;
  users[uuid] = {
    username,
    state: {}
  };

  console.log(`${username} connected`);

  connection.on('message', message => handleMessage(uuid, message));
  connection.on('close', () => handleClose(uuid));
});

server.listen(port, () => {
  console.log(`WebSocketServer running on port ${port}`);
});
