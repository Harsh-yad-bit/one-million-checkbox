<div align="center">

<img src="./assets/banner.jpg" alt="One Million Checkboxes — Real-Time Collaborative Canvas" width="100%" />

<br />
<br />

# ☑️ One Million Checkboxes (`checkbox.world`)

**One shared canvas. Everyone participates. Every click changes the same world in real time.**

<p>
  <img src="https://img.shields.io/badge/Node.js-18%2B-090a0b?style=for-the-badge&logo=nodedotjs&logoColor=c5f467" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-5.x-090a0b?style=for-the-badge&logo=express&logoColor=c5f467" alt="Express" />
  <img src="https://img.shields.io/badge/Socket.IO-4.8-090a0b?style=for-the-badge&logo=socketdotio&logoColor=c5f467" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/Valkey-Pub%2FSub-090a0b?style=for-the-badge&logo=redis&logoColor=c5f467" alt="Valkey" />
  <img src="https://img.shields.io/badge/Docker-Compose-090a0b?style=for-the-badge&logo=docker&logoColor=c5f467" alt="Docker" />
  <img src="https://img.shields.io/badge/License-ISC-090a0b?style=for-the-badge&color=c5f467&labelColor=090a0b" alt="License ISC" />
</p>

<p>
  <a href="#-screenshots">Screenshots</a> •
  <a href="#-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-events--endpoints">Events &amp; API</a> •
  <a href="#-roadmap">Roadmap</a>
</p>

</div>

---

## 🌐 Overview

**One Million Checkboxes** is a real-time collaborative web experiment inspired by shared internet canvases. Every connected visitor sees and modifies the exact same checkbox grid — clicking any square persists the state in **Valkey / Redis**, publishes the update over **Valkey Pub/Sub**, and synchronizes it instantaneously across all open browser tabs via **Socket.IO**.

> *Built for the internet. One click at a time.*

---

## 📸 Screenshots

### Desktop Canvas — `checkbox.world`
*Minimal obsidian (`#090a0b`) interface with electric lime (`#c5f467`) active states and a 10-column collaborative grid.*

<div align="center">
  <img src="./assets/screenshot-desktop.png" alt="One Million Checkboxes Desktop UI" width="100%" />
</div>

<br />

### Rate-Limit Protection & Mobile Experience

<table>
  <tr>
    <td width="63%" valign="top">
      <img src="./assets/screenshot-ratelimit.png" alt="Rate Limit Countdown Toast Notification" width="100%" />
      <p align="center">
        <sub><b>5-Second Rate-Limit Toast</b> — Displays a live countdown badge while temporarily disabling inputs during cooldown.</sub>
      </p>
    </td>
    <td width="37%" valign="top">
      <img src="./assets/screenshot-mobile.png" alt="Mobile Responsive Layout" width="100%" />
      <p align="center">
        <sub><b>Responsive Mobile Grid</b> — Adapts spacing, typography, and grid gutters cleanly on smaller viewports.</sub>
      </p>
    </td>
  </tr>
</table>

---

## ✨ Features

| Feature | Description |
| :--- | :--- |
| ⚡ **Real-Time Synchronization** | Every checkbox toggle is broadcast instantly across connected clients using **Socket.IO**. |
| 🗄️ **Persistent Shared State** | Updates are stored in **Valkey / Redis** under the `clicked` key so refreshes preserve canvas state. |
| 📡 **Valkey Pub/Sub Messaging** | Decouples click ingestion from event fan-out using the `data:clicked` Pub/Sub channel. |
| 🚦 **Per-Socket Rate Limiting** | Enforces a 5-second cooldown per `socket.id` and triggers a live UI countdown toast (`rate-limit:error`). |
| 🔄 **Initial State Hydration** | Loads existing checked boxes on page load via `GET /hello` without emitting duplicate socket events. |
| 🎨 **Dark-Mode Responsive UI** | Custom CSS grid canvas (`public/style.css`) with keyboard focus rings, reduced-motion support, and mobile breakpoints. |

---

## 🏗️ Architecture

The backend separates **state storage** (`clicked`), **message distribution** (`data:clicked`), and **client delivery** (Socket.IO) so real-time traffic stays clean and extensible.

<div align="center">
  <img src="./assets/architecture.jpg" alt="One Million Checkboxes Real-Time System Architecture" width="100%" />
</div>

### How It Works

1. **Initial Hydration (`GET /hello`)** — When a user opens or refreshes the page, the browser fetches saved checkbox states from `/hello` and applies them directly to the DOM.
2. **User Interaction (`check:data`)** — Clicking any checkbox emits `{ index, checked }` over Socket.IO to the Express/Node.js server.
3. **Connection Rate Limiting** — The server checks `rateLimit.get(socket.id)` against a `5000ms` window and emits `rate-limit:error` if the client clicks too fast.
4. **State Persistence & Pub/Sub** — The server appends the update to the `clicked` key in Valkey/Redis and publishes the event to the `data:clicked` channel.
5. **Live Broadcast (`check:data:server`)** — The subscriber receives the published payload and broadcasts it to connected clients to update their grids in real time.

<details>
<summary><b>🔍 View Core Implementation Snippets</b></summary>

#### 1. Frontend Click Emission & State Recovery (`public/index.html`)
```js
// Hydrate saved state on page load
async function starting() {
  const response = await fetch('/hello');
  const data = await response.json();
  data.forEach((e) => {
    const checkbox = document.getElementById(`${e.index}`);
    checkbox.checked = e.checked;
  });
}

// Emit checkbox toggle to server
e.addEventListener('click', () => {
  socket.emit('check:data', { index: i, checked: e.checked });
});

// Receive real-time updates from other clients
socket.on('check:data:server', ({ index, checked }) => {
  const checkbox = document.getElementById(`${index}`);
  checkbox.checked = checked;
});
```

#### 2. Server Rate Limiter, Storage & Pub/Sub (`server.js`)
```js
socket.on('check:data', async ({ index, checked }) => {
  const now = Date.now();
  const lastreq = rateLimit.get(socket.id);

  if (lastreq && now - lastreq < 5000) {
    socket.emit('rate-limit:error', {
      message: 'Wait 5 seconds before making another request'
    });
  }

  const rawData = await st.get('clicked');
  let data = rawData ? JSON.parse(rawData) : [];
  data.push({ index, checked });

  await st.set('clicked', JSON.stringify(data));
  publisher.publish('data:clicked', JSON.stringify({ index, checked }));
  socket.broadcast.emit('check:data:server', { index, checked });
  rateLimit.set(socket.id, now);
});
```

</details>

---

## 🛠️ Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JS | 10,000-checkbox interactive grid, dark theme & toast UI |
| **Backend** | Node.js, Express `^5.3.0` | HTTP static file server and `/hello` state endpoint |
| **Real-Time** | Socket.IO `^4.8.4` | Bidirectional WebSocket event streaming |
| **Store & Broker** | Valkey / Redis (`ioredis ^6.2.0`) | Shared state persistence (`clicked`) & Pub/Sub (`data:clicked`) |
| **Infrastructure** | Docker Compose | Local Valkey container orchestration (`6379:6379`) |

---

## ⚡ Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) & **npm**
- **Docker** (for running Valkey via `docker-compose.yml`, or a local Redis/Valkey instance on port `6379`)

### 1. Clone the repository

```bash
git clone https://github.com/Harsh-yad-bit/one-million-checkbox.git
cd one-million-checkbox
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start Valkey with Docker Compose

The repository includes a [`docker-compose.yml`](./docker-compose.yml) configured for `valkey/valkey` on port `6379`:

```bash
docker compose up -d
```

<details>
<summary>Alternative: Start Valkey manually with <code>docker run</code></summary>

```bash
docker run -d \
  --name valkey \
  -p 6379:6379 \
  valkey/valkey:latest
```

</details>

### 4. Start the application

```bash
npm start
```

> By default, the server listens on `PORT=8080` (configurable via the `PORT` environment variable) and connects to `localhost:6379` via [`valkey.config.js`](./valkey.config.js).

Open your browser at:

```text
http://localhost:8080
```

---

## 📡 Events & Endpoints

| Type | Name | Direction | Payload / Description |
| :--- | :--- | :--- | :--- |
| **HTTP** | `GET /hello` | Client → Server | Returns the saved JSON array of `{ index, checked }` checkbox states from Valkey. |
| **Socket** | `check:data` | Client → Server | `{ index: number, checked: boolean }` — sent when a user clicks a checkbox. |
| **Socket** | `check:data:server` | Server → Clients | `{ index: number, checked: boolean }` — broadcast to sync all connected browsers. |
| **Socket** | `rate-limit:error` | Server → Client | `{ message: string }` — sent when a socket exceeds the 5-second click cooldown. |

---

## 📁 Project Structure

```text
1Million CheckBox/
├── assets/
│   ├── banner.jpg                  # README hero banner
│   ├── architecture.jpg            # System architecture diagram
│   ├── screenshot-desktop.png      # Desktop UI screenshot
│   ├── screenshot-ratelimit.png    # Rate-limit toast notification screenshot
│   └── screenshot-mobile.png       # Mobile responsive screenshot
├── public/
│   ├── index.html                  # Main collaborative canvas UI (10,000 checkboxes)
│   └── style.css                   # Obsidian & electric-lime theme + responsive styles
├── docker-compose.yml              # Valkey container definition (port 6379)
├── valkey.config.js                # ioredis client setup (publisher, subsciber, st)
├── server.js                       # Express server, Socket.IO handlers & rate limiter
├── index.html                      # Early 100-checkbox prototype
├── package.json                    # Dependencies & npm start script (nodemon server.js)
└── README.md
```

---

## 🧠 Key Takeaways

Building this project reinforced core distributed and real-time engineering concepts:

- Managing bidirectional WebSocket lifecycles and per-connection `socket.id` tracking with **Socket.IO**.
- Separating **initial state hydration** (`GET /hello`) from **live delta broadcasts** (`check:data:server`).
- Using **Valkey / Redis Pub/Sub** to decouple event publishing from client broadcasting.
- Implementing connection-level rate limiting with immediate visual feedback on the frontend.

---

## 🚀 Roadmap

- [ ] **Scale to 1,000,000 Checkboxes** — Add virtualized windowing/chunked rendering for smooth 60fps performance at full 1M scale.
- [ ] **Redis Bitfield / Bitmap Storage** — Replace the JSON array in `clicked` with `SETBIT` / `GETBIT` for O(1) toggle updates and ~125 KB memory footprint for 1M boxes.
- [ ] **Dedicated Pub/Sub Client** — Use separate `ioredis` instances for subscriber vs. command/publisher operations (`redis.duplicate()`).
- [ ] **Strict Rate-Limit Return** — Early-return inside the rate-limit guard before persisting/publishing throttled clicks.
- [ ] **Live Presence Counter** — Display real-time connected user counts and total checked boxes in the navbar.

---

## 👨‍💻 Author

**Harsh Yadav** — *B.Tech Computer Science & Engineering*

<p>
  <a href="https://github.com/Harsh-yad-bit">
    <img src="https://img.shields.io/badge/GitHub-Harsh--yad--bit-090a0b?style=for-the-badge&logo=github&logoColor=c5f467" alt="GitHub" />
  </a>
  <a href="https://linkedin.com/in/harsh-yadav-bit/">
    <img src="https://img.shields.io/badge/LinkedIn-Harsh_Yadav-090a0b?style=for-the-badge&logo=linkedin&logoColor=c5f467" alt="LinkedIn" />
  </a>
</p>

---

<div align="center">
  <sub>Built for the internet. One click at a time.</sub>
</div>
