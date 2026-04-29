const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat');

const MessageSchema = new mongoose.Schema({
  user: String, room: String, text: String, timestamp: { type: Date, default: Date.now }
});
const Message = mongoose.model('Message', MessageSchema);

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join_room', (room) => {
    socket.join(room);
    io.to(room).emit('message', { user: 'System', text: `${socket.id} joined ${room}` });
  });
  
  socket.on('send_message', async (data) => {
    const msg = new Message(data);
    await msg.save();
    io.to(data.room).emit('receive_message', data);
  });
  
  socket.on('disconnect', () => console.log('User disconnected'));
});

app.get('/messages/:room', async (req, res) => {
  const messages = await Message.find({ room: req.params.room }).limit(50);
  res.json(messages);
});

server.listen(3000, () => console.log('Chat server running on port 3000'));
