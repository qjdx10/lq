const { app, BrowserWindow, ipcMain } = require('electron');
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const os = require('os');

let mainWindow = null;
let server = null;
let io = null;
let displaySocketId = null;
let scorebarWindow = null;

// 获取本机IP地址
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return '127.0.0.1';
}

// 启动内置HTTP服务器
function startServer() {
    const expressApp = express();
    const httpServer = http.createServer(expressApp);
    
    io = socketIo(httpServer);
    
    // 静态文件服务
    expressApp.use(express.static(__dirname));
    
    // Socket.io连接处理
    io.on('connection', (socket) => {
        console.log('New client connected, socket ID:', socket.id);
        
        socket.on('registerClient', (clientType) => {
            console.log(`${clientType} client registered`);
            if (clientType === 'display') {
                displaySocketId = socket.id;
                if (mainWindow) {
                    mainWindow.webContents.send('displayStatusChanged', { connected: true });
                }
                console.log('显示端已连接');
            } else if (clientType === 'control') {
                // 向新连接的控制端发送当前显示端状态
                socket.emit('displayStatusChanged', { connected: displaySocketId !== null });
            }
        });
        
        socket.on('updateGameData', (data) => {
            console.log('Received game data:', data);
            io.emit('gameDataUpdated', data);
        });
        
        // 处理显示端请求数据
        socket.on('requestGameData', () => {
            console.log('Display client requested game data');
            // 发送当前游戏数据
            // 由于gameData是由控制端发送的，这里暂时发送一个默认数据
            const defaultGameData = {
                homeScore: 0,
                awayScore: 0,
                homeFouls: 0,
                awayFouls: 0,
                isPaused: false,
                gamePhase: 'warmup',
                homeName: '主队',
                awayName: '客队',
                homeShort: 'HOME TEAM',
                awayShort: 'AWAY TEAM',
                homeLogo: '',
                awayLogo: '',
                showLogos: false,
                showScorebar: true,
                scorebarEffect: 'none',
                scoreEffect: 'none',
                scoreShadow: false,
                shadowColor: '#000000',
                shadowIntensity: '0.7',
                homeColorMode: 'gradient',
                homeGradientDirection: '135',
                homeColor1: '#e63946',
                homeColor2: '#c1121f',
                awayColorMode: 'gradient',
                awayGradientDirection: '135',
                awayColor1: '#e63946',
                awayColor2: '#c1121f',
                scoreColorMode: 'gradient',
                scoreGradientDirection: '135',
                scoreColor1: '#5a1a1a',
                scoreColor2: '#3d1010',
                phaseColorMode: 'gradient',
                phaseGradientDirection: '135',
                phaseColor1: '#f8f9fa',
                phaseColor2: '#e9ecef',
                fontSize: '20',
                foulDotSize: '20',
                foulDotColor: '#ffeb3b'
            };
            socket.emit('gameDataUpdated', defaultGameData);
        });
        
        // 处理犯规点数量更新
        socket.on('updateFoulDotCount', (data) => {
            console.log('犯规点数量已更新:', data);
            // 广播给所有客户端
            io.emit('updateFoulDotCount', data);
        });
        
        socket.on('disconnect', () => {
            console.log('Client disconnected, socket ID:', socket.id);
            if (socket.id === displaySocketId) {
                displaySocketId = null;
                if (mainWindow) {
                    mainWindow.webContents.send('displayStatusChanged', { connected: false });
                }
                console.log('显示端已断开连接');
            }
        });
    });
    
    const PORT = 3000;
    httpServer.listen(PORT, '0.0.0.0', () => {
        console.log(`服务器已启动，端口: ${PORT}`);
        console.log(`控制端地址: http://localhost:${PORT}/index.html`);
        console.log(`显示端地址: http://localhost:${PORT}/display.html`);
        console.log(`局域网地址: http://${getLocalIP()}:${PORT}/display.html`);
    });
    
    return httpServer;
}

// 创建主窗口（控制端）
function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 790,
        height: 800,
        resizable: false,
        maximizable: false,
        minWidth: 790,
        minHeight: 800,
        maxWidth: 790,
        maxHeight: 800,
        autoHideMenuBar: true, // 隐藏系统菜单栏
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        title: '篮球直播比分条 - 控制端'
    });
    
    // 加载控制端页面
    mainWindow.loadFile('index.html');
    
    // 开发模式下打开开发者工具
    // mainWindow.webContents.openDevTools();
    
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
    
    // 向渲染进程发送服务器信息
    mainWindow.webContents.on('did-finish-load', () => {
        const localIP = getLocalIP();
        mainWindow.webContents.send('serverInfo', {
            port: 3000,
            localIP: localIP,
            displayUrl: `http://${localIP}:3000/display.html`,
            localhostUrl: 'http://localhost:3000/display.html'
        });
    });
}

// 应用准备就绪
app.whenReady().then(() => {
    // 启动服务器
    server = startServer();
    
    // 创建主窗口
    createMainWindow();
    
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
});

// 所有窗口关闭时退出应用
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// 应用退出时关闭服务器
app.on('before-quit', () => {
    if (server) {
        server.close();
    }
});

// IPC处理
ipcMain.handle('getServerInfo', () => {
    return {
        port: 3000,
        localIP: getLocalIP(),
        displayUrl: `http://${getLocalIP()}:3000/display.html`,
        localhostUrl: 'http://localhost:3000/display.html'
    };
});

// 打开比分条窗口
ipcMain.handle('openScorebarWindow', (event, options) => {
    const { scorebarId, isNBL, width, height } = options;
    
    // 先关闭已有的比分条窗口
    if (scorebarWindow) {
        scorebarWindow.close();
    }
    
    scorebarWindow = new BrowserWindow({
        width: width,
        height: height,
        frame: false,
        transparent: true,
        resizable: false,
        alwaysOnTop: false, // 改为false，不始终在最前端
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });
    
    // 启用窗口拖动
    scorebarWindow.setMovable(true);
    
    // 加载对应的比分条页面
    const page = isNBL ? 'display-nbl.html' : 'display.html';
    scorebarWindow.loadFile(page);
    
    // 窗口关闭时重置变量
    scorebarWindow.on('closed', () => {
        scorebarWindow = null;
    });
    
    return true;
});

// 关闭比分条窗口
ipcMain.handle('closeScorebarWindow', () => {
    if (scorebarWindow) {
        scorebarWindow.close();
        scorebarWindow = null;
        return true;
    }
    return false;
});
