import express from "express";
import http from "http";
import path from "path";
import { Server as SocketIOServer, Socket } from "socket.io";
import { createServer as createViteServer } from "vite";

interface RoomParticipant {
  socketId: string;
  peerId: string;
  userName: string;
  isAudioMuted: boolean;
  isVideoOff: boolean;
  joinedAt: number;
}

interface RoomState {
  roomId: string;
  createdAt: number;
  participants: Map<string, RoomParticipant>;
}

const app = express();
const server = http.createServer(app);
const PORT = 3000;

// Enable JSON middleware
app.use(express.json());

// In-memory room storage
const rooms = new Map<string, RoomState>();

// Socket.IO setup with CORS enabled
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

// API Routes
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    activeRooms: rooms.size,
    timestamp: Date.now(),
  });
});

app.get("/api/room/:roomId", (req, res) => {
  const { roomId } = req.params;
  const room = rooms.get(roomId);
  if (!room) {
    return res.json({ exists: false, count: 0 });
  }
  return res.json({
    exists: true,
    count: room.participants.size,
    participants: Array.from(room.participants.values()).map((p) => ({
      userName: p.userName,
      isAudioMuted: p.isAudioMuted,
      isVideoOff: p.isVideoOff,
    })),
  });
});

// Socket.IO WebRTC Signaling & Room Management
io.on("connection", (socket: Socket) => {
  let currentRoomId: string | null = null;
  let currentPeerId: string | null = null;

  // Client joins a room
  socket.on("join-room", ({ roomId, peerId, userName = "Guest", isAudioMuted = false, isVideoOff = false }) => {
    if (!roomId) return;

    currentRoomId = roomId;
    currentPeerId = peerId || socket.id;

    socket.join(roomId);

    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        roomId,
        createdAt: Date.now(),
        participants: new Map(),
      });
    }

    const room = rooms.get(roomId)!;
    const participantInfo: RoomParticipant = {
      socketId: socket.id,
      peerId: currentPeerId,
      userName: userName || `User-${socket.id.slice(0, 4)}`,
      isAudioMuted,
      isVideoOff,
      joinedAt: Date.now(),
    };

    // Store participant
    room.participants.set(socket.id, participantInfo);

    // Get list of other existing participants in this room
    const otherParticipants = Array.from(room.participants.entries())
      .filter(([id]) => id !== socket.id)
      .map(([id, info]) => ({
        socketId: id,
        peerId: info.peerId,
        userName: info.userName,
        isAudioMuted: info.isAudioMuted,
        isVideoOff: info.isVideoOff,
      }));

    // Send existing peers to newly joined client
    socket.emit("room-users", {
      roomId,
      users: otherParticipants,
      you: participantInfo,
    });

    // Notify all existing users in the room that a new peer has joined
    socket.to(roomId).emit("user-joined", {
      socketId: socket.id,
      peerId: currentPeerId,
      userName: participantInfo.userName,
      isAudioMuted,
      isVideoOff,
    });

    console.log(`[Socket] User ${socket.id} (peer: ${currentPeerId}) joined room: ${roomId}. Total: ${room.participants.size}`);
  });

  // WebRTC Signal Forwarding (Offer, Answer, ICE Candidate)
  socket.on("signal", ({ targetSocketId, signal, fromPeerId }) => {
    if (targetSocketId) {
      io.to(targetSocketId).emit("signal", {
        fromSocketId: socket.id,
        fromPeerId: fromPeerId || currentPeerId,
        signal,
      });
    }
  });

  // Media state changes (Mute / Unmute, Camera toggle)
  socket.on("toggle-audio", ({ isAudioMuted }) => {
    if (currentRoomId && rooms.has(currentRoomId)) {
      const room = rooms.get(currentRoomId)!;
      const participant = room.participants.get(socket.id);
      if (participant) {
        participant.isAudioMuted = isAudioMuted;
      }
      socket.to(currentRoomId).emit("user-toggle-audio", {
        socketId: socket.id,
        isAudioMuted,
      });
    }
  });

  socket.on("toggle-video", ({ isVideoOff }) => {
    if (currentRoomId && rooms.has(currentRoomId)) {
      const room = rooms.get(currentRoomId)!;
      const participant = room.participants.get(socket.id);
      if (participant) {
        participant.isVideoOff = isVideoOff;
      }
      socket.to(currentRoomId).emit("user-toggle-video", {
        socketId: socket.id,
        isVideoOff,
      });
    }
  });

  // In-call Chat Message
  socket.on("send-chat", ({ text, senderName }) => {
    if (currentRoomId && text?.trim()) {
      const msg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        text: text.trim().slice(0, 500),
        senderName: senderName || "Anonymous",
        senderSocketId: socket.id,
        timestamp: Date.now(),
      };
      io.in(currentRoomId).emit("new-chat", msg);
    }
  });

  // Floating Emoji Reaction
  socket.on("send-reaction", ({ emoji, senderName }) => {
    if (currentRoomId && emoji) {
      socket.to(currentRoomId).emit("receive-reaction", {
        emoji,
        senderName: senderName || "Friend",
        id: `${Date.now()}-${Math.random()}`,
      });
    }
  });

  // Ping for connection latency
  socket.on("ping-check", (clientTimestamp, callback) => {
    if (typeof callback === "function") {
      callback(clientTimestamp);
    }
  });

  // Handle Disconnect
  const handleLeave = () => {
    if (currentRoomId && rooms.has(currentRoomId)) {
      const room = rooms.get(currentRoomId)!;
      room.participants.delete(socket.id);

      socket.to(currentRoomId).emit("user-left", {
        socketId: socket.id,
        peerId: currentPeerId,
      });

      console.log(`[Socket] User ${socket.id} left room ${currentRoomId}. Remaining: ${room.participants.size}`);

      if (room.participants.size === 0) {
        rooms.delete(currentRoomId);
      }
    }
  };

  socket.on("leave-room", handleLeave);
  socket.on("disconnect", handleLeave);
});

// Vite middleware & Production static serving
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

start();
