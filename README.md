# Live Cursors

See everyone's mouse cursor move in real time. Pick a name and a cursor color, then open the page in a few windows or on a few devices to watch the cursors follow each other.

Built with React and Vite on the client, and a small Node WebSocket server using `ws`.

## How it works

- The client sends its cursor position to the server over a WebSocket, at most once every 50 ms.
- The server keeps every connected user (name, color, last position) in memory and broadcasts the full list to all clients after each change.
- Each client draws everyone else's cursor and smooths the movement between updates with [`perfect-cursors`](https://github.com/steveruizok/perfect-cursors).

Nothing is saved: refreshing the page returns you to the login form, and restarting the server clears all users.

## Project structure

```
client/                 React app (Vite)
  src/pages/Login.jsx   name + color picker
  src/pages/Home.jsx    cursor canvas and user list
  src/constants.js      WebSocket URL, throttle, color swatches
server/
  index.js              WebSocket server; also serves client/dist in production
package.json            root build/start scripts used for deployment
```

## Running locally

Requires Node 20 or newer.

Start the server (port 8000):

```sh
cd server
npm install
npx nodemon index.js   # or: node index.js
```

In a second terminal, start the client (port 5173):

```sh
cd client
npm install
npm run dev
```

Open http://localhost:5173. To try it from another device on the same network, open `http://<your-computer's-ip>:5173`; the client connects to the server on the same host at port 8000.

## Production build

From the repo root:

```sh
npm run build   # installs both apps and builds the client into client/dist
npm start       # runs server/index.js, serving the page and the WebSocket on $PORT (default 8000)
```

In production the page and the WebSocket share one origin, and the client uses `wss://` automatically when the page is served over HTTPS.

## Deploying to Railway

1. Push the repo to GitHub.
2. In Railway, choose **New Project → Deploy from GitHub repo** and select this repo. Leave the root directory empty.
3. Railway runs `npm run build` and `npm start` from the root `package.json`, and sets `PORT` for you.
4. Under the service's **Settings → Networking**, click **Generate Domain** to get a public URL.

Pushes to the deployed branch redeploy automatically.

Keep the service at **one replica**. Users are stored in the server's memory, so separate copies wouldn't know about each other's users, and people connected to different copies wouldn't see each other's cursors.

Any host that runs a long-lived Node process works the same way (Render, Fly.io, a VPS). Serverless platforms such as Vercel functions can't hold WebSocket connections open, so they can't run the server.

## Limits

- Usernames must be 1–20 characters, and colors must be `#rrggbb` hex values. The server closes the connection with code 1008 if either is invalid.
- There is no authentication, so anyone with the URL can join.
