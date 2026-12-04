/**
 * WebSocket server started from server/index.js.
 *
 * Development: Vite serves the page on :5173 and the server runs separately on
 * :8000, on whatever hostname the page was loaded from (so other devices on the
 * network work too, e.g. http://192.168.1.20:5173 -> ws://192.168.1.20:8000).
 *
 * Production: the server also serves the page, so connect back to the same
 * host, using wss:// when the page came over https.
 */
const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

export const WS_URL = import.meta.env.DEV
  ? `ws://${window.location.hostname}:8000`
  : `${wsProtocol}//${window.location.host}`;

// Minimum gap between position updates sent to the server.
export const THROTTLE_MS = 50;

// Keep in sync with USERNAME_MAX_LENGTH in server/index.js.
export const USERNAME_MAX_LENGTH = 20;

/**
 * Swatches offered in the login color picker. All are dark/saturated enough
 * to stand out as a cursor against the light background.
 */
export const COLORS = [
  { name: 'Red', value: '#e5484d' },
  { name: 'Tomato', value: '#f76b15' },
  { name: 'Amber', value: '#f5a524' },
  { name: 'Lime', value: '#8db600' },
  { name: 'Green', value: '#30a46c' },
  { name: 'Teal', value: '#12a594' },
  { name: 'Cyan', value: '#05a2c2' },
  { name: 'Sky', value: '#3e9ee6' },
  { name: 'Blue', value: '#3e63dd' },
  { name: 'Indigo', value: '#5b5bd6' },
  { name: 'Violet', value: '#8e4ec6' },
  { name: 'Plum', value: '#ab4aba' },
  { name: 'Pink', value: '#d6409f' },
  { name: 'Crimson', value: '#e93d82' },
  { name: 'Brown', value: '#a07553' },
  { name: 'Slate', value: '#4b5563' }
];
