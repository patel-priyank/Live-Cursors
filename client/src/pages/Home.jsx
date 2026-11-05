import { useEffect, useRef } from 'react';

import throttle from 'lodash.throttle';
import * as ReactUseWebSocket from 'react-use-websocket';

const useWebSocket =
  typeof ReactUseWebSocket.default === 'function' ? ReactUseWebSocket.default : ReactUseWebSocket.default.default;

import Cursor from '../components/Cursor';

const WS_URL = 'ws://localhost:8000';
const THROTTLE = 50;

const renderCursors = users => {
  return Object.keys(users).map(uuid => {
    const user = users[uuid];
    return <Cursor key={uuid} point={[user.state.x, user.state.y]} />;
  });
};

const renderUsersList = users => {
  return (
    <ul>
      {Object.keys(users).map(uuid => (
        <li key={uuid}>{JSON.stringify(users[uuid])}</li>
      ))}
    </ul>
  );
};

const Home = ({ username }) => {
  const { sendJsonMessage, lastJsonMessage } = useWebSocket(WS_URL, {
    queryParams: { username }
  });

  const sendMessage = useRef(throttle(sendJsonMessage, THROTTLE));

  useEffect(() => {
    sendJsonMessage({ x: 0, y: 0 });

    window.addEventListener('mousemove', e => {
      sendMessage.current({ x: e.clientX, y: e.clientY });
    });
  }, []);

  if (!lastJsonMessage) return null;

  return (
    <>
      {renderCursors(lastJsonMessage)}
      {renderUsersList(lastJsonMessage)}
    </>
  );
};

export default Home;
