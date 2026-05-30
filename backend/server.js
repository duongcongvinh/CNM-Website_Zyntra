const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config();
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(cookieParser());

// Expose io to routes
app.set('io', io);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/livestreams', require('./routes/livestreams'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/users', require('./routes/users'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/chatbot', require('./routes/chatbot'));

// Lưu trữ dữ liệu chung trên RAM cho tất cả các kết nối
const registeredSellers = new Set();
const chatHistory = new Map();

// Socket.IO for Livestream Chat & Real-time Viewers
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('register-seller', (sellerId) => {
    socket.join(`seller_${sellerId}`);
    if (!registeredSellers.has(sellerId.toString())) {
      registeredSellers.add(sellerId.toString());
      console.log(`[Socket ${socket.id}] Seller ${sellerId} registered for notifications`);
    }
  });

  socket.on('join-stream', async (streamId) => {
    socket.join(streamId);
    socket.currentRoom = streamId; 
    console.log(`[Socket ${socket.id}] Joined stream ${streamId}`);

    // Gửi lịch sử chat cho người mới vào
    if (chatHistory.has(streamId)) {
      socket.emit('chat-history', chatHistory.get(streamId));
    }

    // Gửi số lượng mắt xem mới cho mọi người trong phòng
    const viewerCount = io.sockets.adapter.rooms.get(streamId)?.size || 0;
    io.to(streamId).emit('viewer-count', viewerCount);

    // Thông báo cho seller dashboard cập nhật lượt xem
    try {
      const Livestream = require('./models/Livestream');
      const stream = await Livestream.findById(streamId);
      if (stream && stream.seller) {
        io.to(`seller_${stream.seller.toString()}`).emit('stream-view-update', {
          streamId,
          totalViewers: viewerCount
        });
      }
    } catch (e) { /* ignore */ }
  });

  socket.on('leave-stream', (streamId) => {
    if (streamId) {
      socket.leave(streamId);
      if (socket.currentRoom === streamId) socket.currentRoom = null;
      console.log(`[Socket ${socket.id}] Left stream ${streamId}`);
      
      const viewerCount = io.sockets.adapter.rooms.get(streamId)?.size || 0;
      io.to(streamId).emit('viewer-count', viewerCount);
    }
  });

  socket.on('send-message', (data) => {
    // Lưu tin nhắn vào lịch sử
    if (!chatHistory.has(data.streamId)) {
      chatHistory.set(data.streamId, []);
    }
    const history = chatHistory.get(data.streamId);
    history.push(data);
    // Giới hạn 200 tin nhắn gần nhất để tránh tràn RAM
    if (history.length > 200) {
      history.shift();
    }

    io.to(data.streamId).emit('new-message', data);
  });

  // WebRTC Signaling Events
  socket.on('seller-started', ({ streamId }) => {
    socket.to(streamId).emit('seller-started');
  });

  socket.on('viewer-ready', ({ streamId }) => {
    socket.to(streamId).emit('viewer-ready', { viewerSocketId: socket.id });
  });

  socket.on('webrtc-offer', ({ to, sdp }) => {
    io.to(to).emit('webrtc-offer', { sdp, from: socket.id });
  });

  socket.on('webrtc-answer', ({ to, sdp }) => {
    io.to(to).emit('webrtc-answer', { sdp, from: socket.id });
  });

  socket.on('webrtc-ice-candidate', ({ to, candidate }) => {
    io.to(to).emit('webrtc-ice-candidate', { candidate, from: socket.id });
  });

  socket.on('disconnect', () => {
    const roomToUpdate = socket.currentRoom;
    if (roomToUpdate) {
      const viewerCount = io.sockets.adapter.rooms.get(roomToUpdate)?.size || 0;
      io.to(roomToUpdate).emit('viewer-count', viewerCount);
    }
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Kết nối DB
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        server.listen(process.env.PORT, () => console.log(`Server running on port ${process.env.PORT}`));
    })
    .catch(err => console.log(err));