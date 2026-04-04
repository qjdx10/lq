const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// 静态文件服务
app.use(express.static(__dirname));

// Socket.io连接处理
io.on('connection', (socket) => {
    console.log('New client connected, socket ID:', socket.id);
    
    socket.on('registerClient', (clientType) => {
        console.log(`${clientType} client registered`);
    });
    
    socket.on('updateGameData', (data) => {
        console.log('Received game data:', data);
        io.emit('gameDataUpdated', data);
    });
    
    socket.on('updateFoulDotCount', (data) => {
        console.log('Foul dot count updated:', data);
        io.emit('updateFoulDotCount', data);
    });
    
    socket.on('disconnect', () => {
        console.log('Client disconnected, socket ID:', socket.id);
    });
});

const PORT = 3001;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Test server started on port: ${PORT}`);
    console.log(`Control panel: http://localhost:${PORT}/index.html`);
    console.log(`Display: http://localhost:${PORT}/display.html`);
});
