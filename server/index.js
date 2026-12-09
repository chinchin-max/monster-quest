require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || '*'
}));
app.use(express.json());

// API routes
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// เสิร์ฟไฟล์เกมจากโฟลเดอร์ client (ถ้ามี)
app.use(express.static(path.join(__dirname, '../client')));

// เชื่อม MongoDB
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error('ไม่พบ MONGODB_URI ใน .env');
} else {
  mongoose.connect(mongoUri)
    .then(() => console.log('เชื่อมต่อ MongoDB สำเร็จ'))
    .catch(err => console.error('MongoDB error:', err.message));
}

// ===== Socket.io พื้นฐาน =====
const onlinePlayers = new Map(); // socketId -> player data

io.on('connection', (socket) => {
  console.log('ผู้เล่นเชื่อมต่อ:', socket.id);

  socket.on('join', (data) => {
    const room = data.room || 'ห้องรวม Monster Quest';
    const displayName = String(data.displayName || 'ผู้เล่น').slice(0, 20);

    // ออกจากห้องเก่าถ้ามี
    const prev = onlinePlayers.get(socket.id);
    if (prev && prev.room && prev.room !== room) {
      socket.leave(prev.room);
      // อัปเดตรายชื่อห้องเก่า
      const oldList = [];
      onlinePlayers.forEach((p, id) => {
        if (id !== socket.id && p.room === prev.room) {
          oldList.push({ id, displayName: p.displayName, posR: p.posR, posC: p.posC });
        }
      });
      io.to(prev.room).emit('players_update', oldList);
    }

    onlinePlayers.set(socket.id, {
      displayName,
      room,
      posR: data.posR || 49,
      posC: data.posC || 49,
      userId: data.userId || null
    });

    socket.join(room);

    // ส่งรายชื่อคนในห้องให้ทุกคนในห้อง
    const roomPlayers = [];
    onlinePlayers.forEach((p, id) => {
      if (p.room === room) {
        roomPlayers.push({
          id,
          displayName: p.displayName,
          posR: p.posR,
          posC: p.posC
        });
      }
    });
    io.to(room).emit('players_update', roomPlayers);
  });

  socket.on('chat', (data) => {
    const player = onlinePlayers.get(socket.id);
    if (!player) return;

    const msg = {
      id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      senderId: socket.id,
      senderName: player.displayName,
      room: player.room,
      zone: player.zone || '',
      text: String(data.text || '').slice(0, 160),
      time: new Date().toTimeString().slice(0, 5)
    };

    io.to(player.room).emit('chat', msg);
  });

  socket.on('move', (data) => {
    const player = onlinePlayers.get(socket.id);
    if (!player) return;

    player.posR = data.posR;
    player.posC = data.posC;

    // แจ้งคนอื่นในห้อง (ยังไม่ส่งกลับหาตัวเอง)
    socket.to(player.room).emit('player_moved', {
      id: socket.id,
      displayName: player.displayName,
      posR: player.posR,
      posC: player.posC
    });
  });


  // ===== แลกเปลี่ยน / ท้าประลอง (พื้นฐาน) =====
  socket.on('trade_request', (data) => {
    const from = onlinePlayers.get(socket.id);
    if (!from || !data || !data.toId) return;
    io.to(data.toId).emit('trade_request', {
      fromId: socket.id,
      fromName: from.displayName,
      petOffer: data.petOffer || null
    });
  });

  socket.on('trade_response', (data) => {
    if (!data || !data.toId) return;
    io.to(data.toId).emit('trade_response', {
      fromId: socket.id,
      accepted: !!data.accepted,
      petOffer: data.petOffer || null
    });
  });

  socket.on('pvp_challenge', (data) => {
    const from = onlinePlayers.get(socket.id);
    if (!from || !data || !data.toId) return;
    io.to(data.toId).emit('pvp_challenge', {
      fromId: socket.id,
      fromName: from.displayName,
      petSummary: data.petSummary || null
    });
  });

  socket.on('pvp_response', (data) => {
    if (!data || !data.toId) return;
    io.to(data.toId).emit('pvp_response', {
      fromId: socket.id,
      accepted: !!data.accepted
    });
  });

  socket.on('disconnect', () => {
    const player = onlinePlayers.get(socket.id);
    if (player) {
      const room = player.room;
      onlinePlayers.delete(socket.id);

      const roomPlayers = [];
      onlinePlayers.forEach((p, id) => {
        if (p.room === room) {
          roomPlayers.push({
            id,
            displayName: p.displayName,
            posR: p.posR,
            posC: p.posC
          });
        }
      });
      io.to(room).emit('players_update', roomPlayers);
    }
    console.log('ผู้เล่นออก:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`เซิร์ฟเวอร์รันที่พอร์ต ${PORT}`);
});
