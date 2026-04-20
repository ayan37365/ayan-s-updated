import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(url?: string): Socket {
  if (!socket) {
    // Use provided URL, or ngrok URL from env, or default (same origin)
    const resolvedUrl = url || process.env.NEXT_PUBLIC_NGROK_URL || undefined;
    console.log("[Socket] 🏗️ Creating socket →", resolvedUrl || "(same origin)");

    socket = io(resolvedUrl, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 15,
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => console.log(`[Socket] 🟢 Connected: ${socket?.id}`));
    socket.on("disconnect", (reason) => console.log(`[Socket] 🔴 Disconnected: ${reason}`));
    socket.on("connect_error", (err) => console.error(`[Socket] ❌ Connect error:`, err.message));
  }
  return socket;
}

// Call this if you need to force a new connection (e.g., after URL change)
export function resetSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
