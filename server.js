const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

// Konfigurasi Socket.io agar bisa diakses dari Flutter
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = 3000;

// Database sementara menggunakan array (tersimpan di memory)
// Berisi object { senderName, message, timestamp }
const announcements = [];

io.on('connection', (socket) => {
  console.log(`[+] Client connected: ${socket.id}`);

  // 1. Saat client baru konek, kirimkan semua riwayat pengumuman
  socket.emit('announcement:history', announcements);

  // 2. Saat client mengirim pengumuman baru
  socket.on('announcement:send', (data) => {
    console.log(`[MSG] from ${data.senderName}: ${data.message}`);

    const announcement = {
      senderName: data.senderName,
      message: data.message,
      timestamp: data.timestamp || Date.now(),
    };

    // Simpan ke riwayat lokal server
    announcements.push(announcement);

    // 3. Broadcast pesan ini ke semua client LAINNYA yang sedang terkoneksi
    // Flutter yang mengirim tidak akan menerima event ini lagi (karena sudah ditambahkan ke UI secara lokal di Flutter)
    socket.broadcast.emit('announcement:received', announcement);
  });

  // 3. Saat client terputus
  socket.on('disconnect', () => {
    console.log(`[-] Client disconnected: ${socket.id}`);
  });
});

app.get('/', (req, res) => {
  res.send({
    status: 'success',
    message: 'HomeCareImy Realtime Announcement Server is running! 🚀',
    total_announcements: announcements.length,
  });
});

// Mulai jalankan server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server berjalan di http://0.0.0.0:${PORT}`);
});