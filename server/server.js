import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import dotenv from "dotenv";

import roomHandler from "./sockets/roomHandler.js";
import { clearAllTimers, getActiveStats } from "./services/roomService.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

// Build CORS origin validator:
// - If CLIENT_ORIGIN is set (comma-separated list), allow exact matches (and trailing-slash normalized)
// - Otherwise allow all origins (safe for non-credentialed multiplayer quiz rooms & LAN testing)
const configuredOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function corsOrigin(origin, callback) {
  if (!origin || configuredOrigins.length === 0 || configuredOrigins.includes("*")) {
    return callback(null, true);
  }
  const normalized = origin.replace(/\/+$/, "");
  if (configuredOrigins.includes(normalized)) {
    return callback(null, true);
  }
  // Allow localhost / 127.0.0.1 / private LAN during local development
  if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(normalized)) {
    return callback(null, true);
  }
  return callback(new Error(`Origin ${origin} not allowed by CORS`));
}

app.use(cors({ origin: corsOrigin, methods: ["GET", "POST"] }));
app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"],
  },
  pingTimeout: 20000,
  pingInterval: 10000,
});

app.get("/", (_req, res) => {
  res.send("BreakRoom Backend is Running!");
});

app.get("/health", (_req, res) => {
  const stats = getActiveStats();
  res.status(200).json({
    status: "ok",
    ...stats,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Connect the multiplayer room handler
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);
  roomHandler(io, socket);
});

const PORT = Number(process.env.PORT) || 4000;
const HOST = "0.0.0.0";

server.listen(PORT, HOST, () => {
  console.log(`BreakRoom server running on http://localhost:${PORT} (listening on ${HOST})`);
  if (configuredOrigins.length > 0) {
    console.log(`CORS allowed origins: ${configuredOrigins.join(", ")}`);
  } else {
    console.log("CORS: allowing all origins (set CLIENT_ORIGIN in production to restrict)");
  }
});

function shutdown() {
  console.log("Shutting down BreakRoom server...");
  clearAllTimers();
  io.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 5000);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
