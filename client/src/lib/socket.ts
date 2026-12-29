import { io, type Socket } from "socket.io-client";

/**
 * Resolves the BreakRoom backend URL dynamically:
 * 1. In production (or when explicitly configured), uses NEXT_PUBLIC_SERVER_URL.
 * 2. During local development without a hardcoded env override, derives the
 *    backend host from window.location.hostname on port 4000 so BOTH
 *    http://localhost:3000 and http://<LAN-IP>:3000 work seamlessly across devices.
 */
export const DEFAULT_PRODUCTION_SERVER_URL =
  "https://breakroom-3puq.onrender.com";

export function getServerUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SERVER_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isLocal =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      /^192\.168\.\d+\.\d+$/.test(hostname) ||
      /^10\.\d+\.\d+\.\d+$/.test(hostname);

    if (isLocal) {
      const protocol = window.location.protocol === "https:" ? "https:" : "http:";
      return `${protocol}//${hostname}:4000`;
    }

    return DEFAULT_PRODUCTION_SERVER_URL;
  }

  return "http://localhost:4000";
}

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(getServerUrl(), {
      autoConnect: false,
      transports: ["polling", "websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
  }
  return socketInstance;
}
