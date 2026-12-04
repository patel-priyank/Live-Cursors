import { useEffect, useMemo } from 'react';

import throttle from 'lodash.throttle';
import * as ReactUseWebSocket from 'react-use-websocket';

import Cursor from '../components/Cursor';

import { THROTTLE_MS, WS_URL } from '../constants';

/**
 * react-use-websocket ships as CJS; depending on how Vite interops it, the hook
 * is either the default export or nested one level deeper.
 */
const useWebSocket =
  typeof ReactUseWebSocket.default === 'function' ? ReactUseWebSocket.default : ReactUseWebSocket.default.default;

// A user has no coordinates until their first mousemove reaches the server.
const hasPosition = user => typeof user.state?.x === 'number' && typeof user.state?.y === 'number';

/**
 * Turns the server's { uuid: user } map into a sorted array:
 * the current user first, then everyone else by name (case-insensitive),
 * with uuid as a tiebreaker so users with the same name keep a stable order.
 */
const sortUsers = (users, you) =>
  Object.entries(users)
    .map(([uuid, user]) => ({ uuid, ...user }))
    .sort((a, b) => {
      if (a.uuid === you) return -1;
      if (b.uuid === you) return 1;
      const byName = a.username.localeCompare(b.username, undefined, { sensitivity: 'base' });
      return byName !== 0 ? byName : a.uuid.localeCompare(b.uuid);
    });

const Home = ({ username, color }) => {
  /**
   * react-use-websocket appends queryParams to the URL without encoding them,
   * so encode here. Otherwise the "#" in a hex color starts a URL fragment and
   * the browser refuses to open the socket.
   */
  const { sendJsonMessage, lastJsonMessage } = useWebSocket(WS_URL, {
    queryParams: {
      username: encodeURIComponent(username),
      color: encodeURIComponent(color)
    }
  });

  /**
   * Stream this user's mouse position to the server, throttled so we don't
   * flood the socket. Throttle and listener are torn down on unmount.
   */
  useEffect(() => {
    const send = throttle(sendJsonMessage, THROTTLE_MS);
    const onMove = e => send({ x: e.clientX, y: e.clientY });

    window.addEventListener('mousemove', onMove);

    return () => {
      window.removeEventListener('mousemove', onMove);
      send.cancel();
    };
  }, [sendJsonMessage]);

  // Every server message is a full snapshot: { you: uuid, users: { uuid: user } }.
  const you = lastJsonMessage?.you;
  const users = useMemo(() => sortUsers(lastJsonMessage?.users ?? {}, you), [lastJsonMessage, you]);

  return (
    <main className="screen">
      <section className="card users">
        <header className="card-header">
          <h1>
            Online <span className="muted">· {users.length}</span>
          </h1>
        </header>

        {/* Card has a fixed height; only the table area scrolls. */}
        <div className="table-scroll">
          <table className="user-table">
            <thead>
              <tr>
                <th className="col-color" aria-label="Color" />
                <th>Name</th>
                <th className="col-coord">X</th>
                <th className="col-coord">Y</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => {
                const isYou = user.uuid === you;
                const positioned = hasPosition(user);
                return (
                  <tr key={user.uuid} className={isYou ? 'is-you' : undefined}>
                    <td className="col-color">
                      <span className="swatch" style={{ '--swatch': user.color }} />
                    </td>
                    <td>
                      {/* Flex lives on an inner div: display:flex on a <td> breaks table layout. */}
                      <div className="name-cell">
                        <span className="name" title={user.username}>
                          {user.username}
                        </span>
                        {isYou && <span className="you-tag">you</span>}
                      </div>
                    </td>
                    <td className="col-coord">{positioned ? user.state.x : '—'}</td>
                    <td className="col-coord">{positioned ? user.state.y : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!lastJsonMessage && <p className="muted empty">Connecting…</p>}
        </div>
      </section>

      {/* Remote cursors only: your own is already your native pointer. */}
      {users
        .filter(user => user.uuid !== you && hasPosition(user))
        .map(user => (
          <Cursor key={user.uuid} color={user.color} point={[user.state.x, user.state.y]} />
        ))}
    </main>
  );
};

export default Home;
