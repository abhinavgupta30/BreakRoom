# BreakRoom – The Office Game Arena

> A real-time, browser-based multiplayer office quiz game built for quick team breaks. A host creates a room, shares a unique 6-character code (or invite link), and colleagues join from their laptops or phones to compete simultaneously on a live leaderboard.

---

## Table of Contents

- [Introduction](#introduction)
- [Features](#features)
- [System Architecture](#system-architecture)
- [Real-Time Multiplayer Workflow](#real-time-multiplayer-workflow)
- [Database & Data Model Diagram](#database--data-model-diagram)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Game Rules & Scoring Formula](#game-rules--scoring-formula)
- [API & Socket.IO Event Reference](#api--socketio-event-reference)
- [Local Setup & Execution](#local-setup--execution)
- [Multi-Device LAN Testing](#multi-device-lan-testing)
- [Automated Testing](#automated-testing)
- [Environment Variables](#environment-variables)
- [Deployment Guide (Render & Vercel)](#deployment-guide-render--vercel)
- [Troubleshooting & Known Limitations](#troubleshooting--known-limitations)
- [Author & License](#author--license)

---

## Introduction

Workplace teams often spend breaks disconnected on separate screens. **BreakRoom – The Office Game Arena** turns any short break into a live, shared trivia tournament right inside the browser — with zero app installs and zero account sign-ups.

### Problem Statement
- Coordinating a multiplayer trivia game across laptops and mobile devices requires low-latency state synchronization.
- Client-side quiz apps are easy to cheat if correct answers or timers are controlled by the browser.
- Hosting should stay simple: one code, one lobby, instant play.

### Solution
BreakRoom uses a **server-authoritative real-time architecture** powered by **Next.js**, **Express.js**, and **Socket.IO**:
- A single Node.js backend owns room state, question shuffling, answer validation, round timers, and scoring.
- All connected clients stay synchronized via WebSocket events (with automatic HTTP long-polling fallback).
- Correct answers and explanations are withheld until each round concludes.

---

## Features

- **Unique 6-Character Room Codes** — Ambiguity-free alphanumeric codes (excluding confusing characters like `0`/`O`/`1`/`I`), plus one-click **Copy Code** and **Copy Invite Link** (`/play?code=XXXXXX`).
- **Real-Time Lobby** — Live player roster with initials avatars, host badge, join/leave/host-transfer notices, and host-only round length selection (`5`, `10`, or `15` questions).
- **Authoritative Quiz Engine** — Simultaneous question broadcast to all devices; server rejects invalid codes, duplicate names (case-insensitive), late joins, non-host actions, and duplicate answers.
- **Synchronized Countdown Timer** — 15-second timer per question corrected against the server clock offset so every phone and laptop sees the same time remaining.
- **Speed & Streak Scoring** — Correct answers earn base points plus a speed bonus and consecutive-answer streak bonus.
- **Round Breakdown & Live Leaderboard** — Visual answer distribution bars, explanation text, personal points delta, and updated rankings after every round.
- **Tournament Podium & Replay** — Champion banner (gracefully handles ties), Top-3 podium, final standings, and host-triggered **Play Again** using the same room code.
- **Resilient Networking** — Automatic reconnection, request timeouts, clean disconnects, automatic host reassignment when the host leaves, and empty-room garbage collection.
- **Responsive Dark Theme** — Modern dark navy/black UI with violet accents tailored for both desktop and mobile screens.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Browsers on Desktop & Mobile)"]
        Host["Host Browser\n(Next.js /play)"]
        P2["Player 2 Browser\n(Next.js /play)"]
        PN["Player N Browser\n(Next.js /play)"]
    end

    subgraph FrontendHost["Frontend Hosting (Vercel)"]
        NextApp["Next.js 16 App Router\nReact 19 + TypeScript + Tailwind v4\nLanding (/) & Arena (/play)"]
    end

    subgraph BackendHost["Backend Hosting (Render Web Service)"]
        HTTP["Express 5 HTTP Server\nGET /  &  GET /health\nCORS Policy Middleware"]
        SIO["Socket.IO 4 Real-Time Server\n(Polling -> WebSocket Upgrade)"]
        Handler["roomHandler.js\nEvent Validation & Broadcasts"]
        Service["roomService.js\nAuthoritative State, Timers,\nScoring & Leaderboard"]
        QBank["data/questions.js\n15 Office Trivia Questions"]
    end

    subgraph Storage["State & Persistence Layer"]
        Memory["Active In-Memory Map\n(Live Rooms, Answers, Timers)"]
        Mongo[("MongoDB Atlas\n(Planned Persistent History\nvia MONGODB_URI)")]
    end

    Host & P2 & PN <-->|"HTTPS (HTML/CSS/JS)"| NextApp
    Host & P2 & PN <-->|"WSS / Socket.IO Events"| SIO
    HTTP --- SIO
    SIO --> Handler
    Handler --> Service
    Service --> QBank
    Service <--> Memory
    Service -.->|"Optional future\npersistence"| Mongo
```

### Key Architectural Decisions

1. **Server-Authoritative State**: Correct answers, timers, and score calculations exist strictly in `server/services/roomService.js` — clients only submit an option index (`0–3`) and render server events.
2. **Clock-Offset Timer Sync**: Every `question-started` payload includes `serverTime` and `endsAt`, allowing each client to compute `clockOffsetMs = serverTime - Date.now()` and display an accurate countdown even if device clocks differ.
3. **Dynamic Backend Discovery**: In local development without a hardcoded `NEXT_PUBLIC_SERVER_URL`, the client derives `http://<current-hostname>:4000`, so `localhost:3000` and Wi-Fi LAN (`192.168.x.x:3000`) both work seamlessly. In production on Vercel, `NEXT_PUBLIC_SERVER_URL` points to the Render URL.
4. **Transport Reliability**: Socket.IO uses default `["polling", "websocket"]` upgrade rather than forcing WebSocket-only, ensuring stable connections across corporate Wi-Fi, mobile carriers, and Render cold starts.

---

## Real-Time Multiplayer Workflow

```mermaid
sequenceDiagram
    actor Host
    participant Server as Backend (Socket.IO)
    actor Player2 as Player 2..N

    Host->>Server: create-room { hostName }
    Server-->>Host: ack { success, playerId, room }

    Player2->>Server: join-room { roomCode, playerName }
    Server-->>Player2: ack { success, playerId, room }
    Server-->>Host: room-updated { players, notice }

    Host->>Server: update-settings { roomCode, questionCount }
    Server-->>Host: room-updated { settings }
    Server-->>Player2: room-updated { settings }

    Host->>Server: start-game { roomCode }
    Server-->>Host: game-started + question-started (no correctIndex)
    Server-->>Player2: game-started + question-started (no correctIndex)

    par Players answer within 15s
        Host->>Server: submit-answer { optionIndex }
        Server-->>Host: ack { success }
        Server-->>Player2: answer-progress { 1 / 2 }
    and
        Player2->>Server: submit-answer { optionIndex }
        Server-->>Player2: ack { success }
    end

    Note over Server: Round ends when all answer<br/>OR 15s server timer expires

    Server-->>Host: round-ended { correctIndex, leaderboard, outcomes }
    Server-->>Player2: round-ended { correctIndex, leaderboard, outcomes }

    Host->>Server: next-question { roomCode }
    alt More questions remain
        Server-->>Host: question-started
        Server-->>Player2: question-started
    else Final round finished
        Server-->>Host: game-finished { winners, leaderboard }
        Server-->>Player2: game-finished { winners, leaderboard }
    end
```

---

## Database & Data Model Diagram

> **Current Implementation Note:** To keep the multiplayer MVP fast and reliable, **live room state is currently stored in memory** inside a JavaScript `Map` (`server/services/roomService.js`). The ER diagram below models **both** the exact active runtime entities and how they map cleanly to **MongoDB Atlas collections** when persistent match history (`MONGODB_URI`) is enabled.

```mermaid
erDiagram
    ROOM ||--o{ PLAYER : contains
    ROOM ||--o{ ROOM_QUESTION : selects
    QUESTION ||--o{ ROOM_QUESTION : provides
    ROOM_QUESTION ||--o{ ANSWER : receives
    PLAYER ||--o{ ANSWER : submits
    ROOM ||--o| MATCH_RESULT : "archives (MongoDB Atlas)"
    MATCH_RESULT ||--o{ LEADERBOARD_ENTRY : ranks

    ROOM {
        string code PK "6-char unique room code"
        string hostSocketId "Current host socket ID"
        string status "waiting | playing | round_end | finished"
        int questionCount "5, 10, or 15"
        int timePerQuestion "Default 15 seconds"
        int currentQuestionIndex "-1 before start"
        timestamp questionStartedAt "Server epoch ms"
        timestamp questionEndsAt "Server epoch ms"
    }

    PLAYER {
        string id PK "Socket ID"
        string roomCode FK "Parent room code"
        string name "Unique per room (max 25 chars)"
        boolean isHost "True for room host"
        int score "Cumulative tournament score"
        int streak "Consecutive correct answers"
        int correctCount "Total correct answers"
        int lastPoints "Points earned in last round"
        boolean lastCorrect "Last round correctness"
    }

    QUESTION {
        string id PK "q1 .. q15"
        string category "Trivia category label"
        string question "Prompt text"
        string[] options "4 answer choices (A-D)"
        int correctIndex "0..3 (server-only until round_end)"
        int timeLimit "Seconds per question (15)"
        string explanation "Post-round explanation"
    }

    ROOM_QUESTION {
        string roomCode FK
        string questionId FK
        int orderIndex "0 .. questionCount-1"
    }

    ANSWER {
        string playerId FK
        string roomCode FK
        int questionIndex
        int optionIndex "0..3"
        timestamp submittedAt "Server epoch ms"
        boolean isCorrect "Evaluated server-side"
        int points "Base + speed + streak bonus"
    }

    MATCH_RESULT {
        objectId _id PK "Planned MongoDB collection"
        string roomCode
        int totalQuestions
        boolean isTie
        timestamp completedAt
    }

    LEADERBOARD_ENTRY {
        objectId matchId FK
        string playerName
        int rank
        int finalScore
        int correctCount
    }
```

### Runtime Lifecycle & Cleanup Rules
- **Disconnect during lobby**: Player is removed; if they were host, `players[0]` automatically becomes the new host.
- **Disconnect during active round**: Player and pending answer are removed; if all *remaining* players have answered, the round ends immediately.
- **Empty room**: Server timer is cleared and the room entry is deleted from memory.

---

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Frontend Framework** | Next.js 16 (App Router), React 19, TypeScript | Landing page, routing, responsive quiz UI |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons | Dark navy/violet design system, accessible controls |
| **Real-Time Client** | `socket.io-client` 4 | Bi-directional live event communication |
| **Backend Runtime** | Node.js (ESM), Express 5 | HTTP health endpoints, CORS, server lifecycle |
| **Real-Time Server** | `socket.io` 4 | Rooms, broadcasts, acknowledgements, timeouts |
| **State Storage** | In-memory `Map` (MongoDB Atlas optional) | Fast zero-latency room & match state |
| **Deployment** | Vercel (Frontend), Render (Backend), GitHub | Public hosting with HTTPS/WSS |

---

## Project Structure

```text
BreakRoom/
├── client/                          # Next.js frontend (Vercel Root Directory)
│   ├── next.config.ts               # allowedDevOrigins for LAN access
│   ├── package.json
│   ├── .env.example                 # Production backend URL template
│   └── src/
│       ├── app/
│       │   ├── globals.css          # Dark navy/violet theme tokens
│       │   ├── layout.tsx           # Root layout & metadata
│       │   ├── page.tsx             # Landing page
│       │   └── play/page.tsx        # Multiplayer arena controller
│       ├── components/
│       │   ├── game/
│       │   │   ├── lobby-view.tsx   # Room code, copy/invite, players, host settings
│       │   │   ├── quiz-view.tsx    # Question, synced timer bar, A/B/C/D options
│       │   │   └── results-view.tsx # Round breakdown, live board, final podium
│       │   ├── landing/             # Hero, How It Works, Features, Tournaments, About
│       │   ├── layout/              # SiteHeader, SiteFooter, Logo
│       │   └── ui/                  # Shared Button & Card primitives
│       ├── hooks/use-scrolled.ts
│       ├── lib/
│       │   ├── content.ts           # Landing page content
│       │   ├── socket.ts            # Dynamic URL resolution & lazy Socket.IO client
│       │   └── utils.ts
│       └── types/
│           ├── game.ts              # Multiplayer TypeScript types
│           └── landing.ts
├── server/                          # Express + Socket.IO backend (Render Root Directory)
│   ├── server.js                    # HTTP server, CORS, /health, graceful shutdown
│   ├── package.json                 # start, dev, and test scripts
│   ├── .env.example                 # PORT, CLIENT_ORIGIN, optional MONGODB_URI
│   ├── data/
│   │   └── questions.js             # 15 curated office-friendly trivia questions
│   ├── services/
│   │   └── roomService.js           # Authoritative rooms, scoring, timers, leaderboards
│   ├── sockets/
│   │   └── roomHandler.js           # Socket.IO event handlers & validation
│   └── testMultiplayer.js           # Automated 16-check multiplayer test suite
├── render.yaml                      # Render Blueprint configuration
├── .gitignore                       # Ignores node_modules, .next, .env*
└── README.md
```

---

## Game Rules & Scoring Formula

Every question gives players **15 seconds** to pick one of 4 options (`A`, `B`, `C`, or `D`).

- **Wrong answer or timeout**: `0` points, streak resets to `0`.
- **Correct answer**:

$$\text{Points} = 1000 + \operatorname{round}\!\left(500 \times \frac{\text{Remaining ms}}{\text{Duration ms}}\right) + \min(\text{Streak} - 1,\; 3) \times 100$$

| Component | Range | Description |
| --- | --- | --- |
| Base points | `1,000` | Awarded for every correct answer |
| Speed bonus | `0 – 500` | Linearly scales with time remaining when submitted |
| Streak bonus | `0 – 300` | `+100` per consecutive correct answer (capped at +300) |
| **Max per round** | **`1,800`** | Instant answer on a 4+ question streak |

---

## API & Socket.IO Event Reference

### HTTP Endpoints (Backend)

| Method & Path | Response | Purpose |
| --- | --- | --- |
| `GET /` | `200 text/plain` — `"BreakRoom Backend is Running!"` | Human-readable status check |
| `GET /health` | `200 JSON` — `{ status, activeRooms, activePlayers, uptimeSeconds, timestamp }` | Render health check & monitoring |

### Client → Server Socket.IO Events

| Event | Payload | Access | Description |
| --- | --- | --- | --- |
| `create-room` | `{ hostName }` | Anyone | Creates a new room & returns 6-char code |
| `join-room` | `{ roomCode, playerName }` | Anyone | Joins a waiting room (rejects invalid/started/duplicate) |
| `leave-room` | — | Member | Leaves current room cleanly |
| `update-settings` | `{ roomCode, questionCount }` | Host only | Sets round count to `5`, `10`, or `15` |
| `start-game` | `{ roomCode }` | Host only | Starts quiz (requires ≥ 2 players) |
| `submit-answer` | `{ roomCode, optionIndex }` | Member | Submits option `0–3` once per round |
| `next-question` | `{ roomCode }` | Host only | Advances to next round or final results |
| `play-again` | `{ roomCode }` | Host only | Resets scores & returns room to lobby |

### Server → Client Socket.IO Events

| Event | Payload | Description |
| --- | --- | --- |
| `room-updated` | `{ ...room, notice? }` | Broadcast when players join/leave, settings change, or host transfers |
| `game-started` | `{ ...room }` | Broadcast when host starts the tournament |
| `question-started` | `{ question, progress }` | Broadcast question + server timestamps (no `correctIndex`) |
| `answer-progress` | `{ answeredCount, totalPlayers, answeredPlayerIds }` | Live counter of submitted answers |
| `round-ended` | `{ correctIndex, explanation, optionCounts, playerOutcomes, leaderboard, isLastQuestion }` | Reveals answer & updated standings |
| `game-finished` | `{ roomCode, leaderboard, winners, isTie, totalQuestions }` | Declares winner(s) & final tournament rankings |
| `room-reset` | `{ ...room, notice }` | Returns all players to lobby for replay |

---

## Local Setup & Execution

### Prerequisites
- **Node.js** 18+ (tested with Node 24)
- **npm** 9+

### 1. Start the Backend Server

```powershell
cd C:\BreakRoom\server
npm install
npm start
```

Runs on `http://localhost:4000` (bound to `0.0.0.0`). For auto-reload during development, run `npm run dev`.

### 2. Start the Frontend Client

In a second terminal:

```powershell
cd C:\BreakRoom\client
npm install
npm run dev
```

Open `http://localhost:3000` in your browser and click **Create a Room** or **Get Started**.

---

## Multi-Device LAN Testing

1. Find your machine's **Wi-Fi IPv4 address** (`ipconfig` on Windows — ignore VirtualBox adapters like `192.168.56.1`).
2. Leave `NEXT_PUBLIC_SERVER_URL` unset in `client/.env.local`. BreakRoom automatically derives `http://<current-hostname>:4000`:
   - Laptop at `http://localhost:3000` → connects to `http://localhost:4000`
   - Phone at `http://<YOUR-WIFI-IP>:3000` → connects to `http://<YOUR-WIFI-IP>:4000`
3. Ensure your Wi-Fi IP is listed in `allowedDevOrigins` inside `client/next.config.ts` (defaults include `192.168.31.80` and `192.168.56.1`).
4. Allow inbound TCP ports `3000` and `4000` on your Private network in Windows Firewall if phones cannot connect.

---

## Automated Testing

With the backend server running on `http://localhost:4000`:

```powershell
cd C:\BreakRoom\server
npm test
```

`testMultiplayer.js` runs **16 end-to-end Socket.IO assertions**:
1. `GET /health` returns status `ok`
2. Three clients connect cleanly via Socket.IO
3. Host creates room with valid 6-character code
4. Cannot start game with fewer than 2 players
5. Invalid room code rejected
6. Duplicate player name rejected (case-insensitive)
7. Second player joins and host receives `room-updated`
8. Third player joins lobby
9. Non-host blocked from updating settings or starting game
10. Host updates round count to 5 questions
11. All players receive identical question simultaneously (no answer leaked)
12. Late join rejected after game starts
13. Duplicate answer rejected within a round
14. All 5 rounds complete with verified server scoring & leaderboard rankings
15. Host resets room for replay (scores zeroed, same room code)
16. Host disconnect reassigns host cleanly & empty rooms auto-delete

To lint and build the frontend:

```powershell
cd C:\BreakRoom\client
npm run lint
npm run build
```

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `4000` | Port to bind (assigned automatically by Render) |
| `CLIENT_ORIGIN` | Recommended (prod) | Allow all | Comma-separated allowed frontend URLs (e.g. `https://breakroom.vercel.app`) |
| `MONGODB_URI` | Optional | — | Reserved for optional MongoDB Atlas match history persistence |

### Frontend (`client/.env.local` / Vercel Settings)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SERVER_URL` | **Yes (prod)** | Auto-detect `:4000` | Deployed Render backend URL (no trailing slash) |

> **Security:** Never commit `.env` files, API keys, or database credentials to GitHub. Only `.env.example` templates are tracked.

---

## Deployment Guide (Render & Vercel)

### Step 1: Push to GitHub

```powershell
cd C:\BreakRoom
git init
git add .
git commit -m "Complete BreakRoom multiplayer quiz game"
git branch -M main
git remote add origin https://github.com/<your-username>/BreakRoom.git
git push -u origin main
```

### Step 2: Deploy Backend to Render

1. Open [render.com](https://render.com) → **New +** → **Blueprint** (imports `render.yaml` automatically) or **Web Service**.
2. Connect your GitHub repository with:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
3. Copy your deployed URL (e.g. `https://breakroom-backend.onrender.com`).

### Step 3: Deploy Frontend to Vercel

1. Open [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repository.
2. Set **Root Directory** to `client` and **Framework Preset** to `Next.js`.
3. Add environment variable:
   - `NEXT_PUBLIC_SERVER_URL` = `https://breakroom-backend.onrender.com` *(no trailing slash)*
4. Click **Deploy** and copy your Vercel URL (e.g. `https://breakroom-arena.vercel.app`).

### Step 4: Lock Down CORS on Render

1. In Render → **Environment**, add:
   - `CLIENT_ORIGIN` = `https://breakroom-arena.vercel.app`
2. Save and wait for the short redeploy, then test the live Vercel URL across two devices/browsers.

---

## Troubleshooting & Known Limitations

- **Render Free-Tier Sleep:** Free Render web services spin down after ~15 minutes of inactivity. The first connection may take 30–50 seconds to wake up.
- **In-Memory State:** Active rooms live in server memory; restarting the backend clears ongoing rooms. MongoDB Atlas persistence can be layered in via `MONGODB_URI` for tournament history.
- **Browser Refresh Mid-Game:** Refreshing a tab assigns a new Socket.IO connection ID, so the player must rejoin a lobby.
- **Windows LAN Access:** Make sure you connect using your Wi-Fi IP (`ipconfig`), not VirtualBox (`192.168.56.1`).

---

## Author & License

Created by **Abhinav Gupta** for academic assignment submission.  
**BreakRoom – The Office Game Arena**
