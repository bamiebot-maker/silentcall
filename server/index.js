import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// Ensure audio directory exists
const audioDir = path.join(__dirname, 'audio');
if (!fs.existsSync(audioDir)) {
  fs.mkdirSync(audioDir, { recursive: true });
}

// Serve generated audio files
app.use('/audio', express.static(audioDir));

// ─── TTS Instance ───────────────────────────────────────────────
let ttsInstance = null;

async function getTTS() {
  if (!ttsInstance) {
    ttsInstance = new MsEdgeTTS();
    await ttsInstance.setMetadata(
      'en-US-ChristopherNeural',
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );
  }
  return ttsInstance;
}

// ─── Room Management ────────────────────────────────────────────
const rooms = new Map();

// ─── TTS Endpoint ───────────────────────────────────────────────
app.post('/api/tts', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const filename = `${uuidv4()}.mp3`;
    const filepath = path.join(audioDir, filename);

    // Generate TTS using msedge-tts (new instance per request for concurrency)
    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      'en-US-ChristopherNeural',
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );
    const { audioFilePath } = await tts.toFile(audioDir, text.trim());

    // Rename to our desired filename
    const finalPath = filepath;
    fs.renameSync(audioFilePath, finalPath);

    // Schedule cleanup after 10 minutes
    setTimeout(() => {
      fs.unlink(finalPath, (err) => {
        if (err && err.code !== 'ENOENT') {
          console.error('Failed to delete audio file:', err);
        }
      });
    }, 10 * 60 * 1000);

    const audioUrl = `/audio/${filename}`;
    console.log(`[TTS] Generated: "${text.substring(0, 50)}..." → ${audioUrl}`);
    res.json({ audioUrl });
  } catch (error) {
    console.error('[TTS] Error:', error);
    res.status(500).json({ error: 'Failed to generate speech' });
  }
});

// ─── Health Check ───────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', rooms: rooms.size });
});

// ─── Socket.IO Signaling ────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  // Create a new room
  socket.on('create-room', (callback) => {
    const roomId = uuidv4().substring(0, 8).toUpperCase();
    rooms.set(roomId, {
      id: roomId,
      users: [{ socketId: socket.id, role: null }],
      createdAt: Date.now()
    });
    socket.join(roomId);
    socket.roomId = roomId;
    console.log(`[Room] Created: ${roomId} by ${socket.id}`);
    callback({ roomId, success: true });
  });

  // Join an existing room
  socket.on('join-room', ({ roomId }, callback) => {
    const room = rooms.get(roomId);

    if (!room) {
      return callback({ success: false, error: 'Room not found' });
    }

    if (room.users.length >= 2) {
      return callback({ success: false, error: 'Room is full' });
    }

    room.users.push({ socketId: socket.id, role: null });
    socket.join(roomId);
    socket.roomId = roomId;
    console.log(`[Room] Joined: ${roomId} by ${socket.id}`);

    // Notify the other user
    socket.to(roomId).emit('user-joined', { socketId: socket.id });
    callback({ roomId, success: true });
  });

  // Set user role
  socket.on('set-role', ({ role }) => {
    const room = rooms.get(socket.roomId);
    if (room) {
      const user = room.users.find(u => u.socketId === socket.id);
      if (user) {
        user.role = role;
        socket.to(socket.roomId).emit('peer-role', { role });
        console.log(`[Room ${socket.roomId}] ${socket.id} set role: ${role}`);
      }
    }
  });

  // WebRTC signaling: relay offer
  socket.on('offer', ({ offer }) => {
    console.log(`[Signaling] Offer from ${socket.id}`);
    socket.to(socket.roomId).emit('offer', { offer, from: socket.id });
  });

  // WebRTC signaling: relay answer
  socket.on('answer', ({ answer }) => {
    console.log(`[Signaling] Answer from ${socket.id}`);
    socket.to(socket.roomId).emit('answer', { answer, from: socket.id });
  });

  // WebRTC signaling: relay ICE candidates
  socket.on('ice-candidate', ({ candidate }) => {
    socket.to(socket.roomId).emit('ice-candidate', { candidate, from: socket.id });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
    if (socket.roomId) {
      const room = rooms.get(socket.roomId);
      if (room) {
        room.users = room.users.filter(u => u.socketId !== socket.id);
        socket.to(socket.roomId).emit('user-left', { socketId: socket.id });

        // Clean up empty rooms
        if (room.users.length === 0) {
          rooms.delete(socket.roomId);
          console.log(`[Room] Deleted empty room: ${socket.roomId}`);
        }
      }
    }
  });
});

// ─── Auto-cleanup old audio files ───────────────────────────────
setInterval(() => {
  const now = Date.now();
  try {
    const files = fs.readdirSync(audioDir);
    files.forEach(file => {
      const filepath = path.join(audioDir, file);
      const stat = fs.statSync(filepath);
      if (now - stat.mtimeMs > 10 * 60 * 1000) {
        fs.unlinkSync(filepath);
      }
    });
  } catch (e) {
    // ignore
  }
}, 5 * 60 * 1000);

// ─── Start Server ───────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🔊 SilentCall server running on http://localhost:${PORT}`);
  console.log(`   Signaling: Socket.IO`);
  console.log(`   TTS: msedge-tts (Microsoft Neural Voices)\n`);
});
