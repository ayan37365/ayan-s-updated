const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port, dir: __dirname });
const handle = app.getRequestHandler();

// ── Per-room state ──────────────────────────────────────────────────────────
const rooms = new Map();

function getRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { admin: null, clients: new Map() });
  }
  return rooms.get(roomId);
}

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  const io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
    transports: ["websocket", "polling"],
  });

  console.log(`\n📡 VeriStream Signaling Server initializing...`);

  io.on("connection", (socket) => {
    console.log(`[server] 🟢 New connection: ${socket.id}`);

    function registerRole(role, roomId = "default") {
      socket._role = role;
      socket._roomId = roomId;
      const room = getRoom(roomId);
      console.log(`[server] 👤 ${socket.id} → ${role} (room: ${roomId})`);

      if (role === "admin") {
        room.admin = socket;
        console.log(`[server] 💻 Admin in room ${roomId}. Clients: ${room.clients.size}`);
        for (const [, clientSocket] of room.clients) {
          clientSocket.emit("request-offer", { adminId: socket.id });
        }
      } else {
        room.clients.set(socket.id, socket);
        console.log(`[server] 📱 Client in room ${roomId}. Total: ${room.clients.size}`);
        if (room.admin) {
          room.admin.emit("client-joined", { clientId: socket.id });
          socket.emit("request-offer", { adminId: room.admin.id });
        }
      }
    }

    // Support legacy "identify" event
    socket.on("identify", (role) => registerRole(role, socket._roomId || "default"));

    // Support "join" event
    socket.on("join", (data) => {
      const role = data?.role || data;
      const roomId = data?.roomId || "default";
      registerRole(role, roomId);
    });

    // Support "join-room" event
    socket.on("join-room", (data) => {
      registerRole(data?.role || "client", data?.roomId || "default");
    });

    socket.on("signal", (msg) => {
      const roomId = socket._roomId || "default";
      const room = getRoom(roomId);
      // ALWAYS use socket.id as the canonical sender identity.
      // room.clients is keyed by socket.id, so replies routed to
      // msg.from (which may be a crypto UUID) would fail silently.
      const senderId = socket.id;
      const targetId = msg.to;
      console.log(`[server] 📡 Signal ${msg.type?.toUpperCase()} from ${senderId}${targetId ? " → " + targetId : " (broadcast)"}`);
      const packet = { ...msg, from: senderId };

      if (targetId) {
        const isTargetAdmin = targetId === "admin" || (room.admin && targetId === room.admin.id);
        if (isTargetAdmin) {
          room.admin?.emit("signal", packet);
        } else {
          room.clients.get(targetId)?.emit("signal", packet);
        }
      } else {
        if (socket._role === "admin") {
          for (const [, cs] of room.clients) cs.emit("signal", packet);
        } else {
          room.admin?.emit("signal", packet);
        }
      }
    });

    socket.on("request-offer", (msg) => {
      const roomId = socket._roomId || "default";
      const room = getRoom(roomId);
      if (msg?.targetId && room.clients.has(msg.targetId)) {
        room.clients.get(msg.targetId).emit("request-offer", { adminId: socket.id });
      } else {
        for (const [, cs] of room.clients) {
          cs.emit("request-offer", { adminId: socket.id });
        }
      }
    });

    socket.on("metrics", (packet) => {
      const room = getRoom(socket._roomId || "default");
      // Always use socket.id to match WebRTC signal identity
      room.admin?.emit("metrics", { ...packet, clientId: socket.id });
    });

    socket.on("disconnect", (reason) => {
      const roomId = socket._roomId || "default";
      const room = getRoom(roomId);
      console.log(`[server] 🔴 Disconnected: ${socket.id} (${reason})`);
      if (socket === room.admin) {
        room.admin = null;
      } else if (room.clients.has(socket.id)) {
        room.clients.delete(socket.id);
        if (room.admin) {
          room.admin.emit("client-left", { clientId: socket.id });
          room.admin.emit("client-disconnected", socket.id);
        }
        if (!room.admin && room.clients.size === 0) rooms.delete(roomId);
      }
    });
  });

  httpServer.once("error", (err) => { console.error(err); process.exit(1); });

  httpServer.listen(port, hostname, () => {
    const ngrokUrl = process.env.NEXT_PUBLIC_NGROK_URL;
    console.log(`\n🚀 VeriStream Unified Server`);
    console.log(`   Local:  http://localhost:${port}`);
    if (ngrokUrl) console.log(`   Public: ${ngrokUrl}`);
    console.log(`   Rooms:  created on demand\n`);
  });
});
