# 🏀 篮球比赛计分器 - Electron版本使用说明

## 📦 项目结构

```
计分/
├── main.js           # Electron主进程文件
├── preload.js       # 预加载脚本（安全通信）
├── package.json     # 项目配置
├── index.html       # 控制端页面
├── display.html     # 显示端页面
├── script.js        # 控制端逻辑
├── display.js      # 显示端逻辑
├── style.css       # 控制端样式
├── display.css    # 显示端样式
├── assets/          # 资源文件夹（放图标）
└── Electron使用说明.md  # 本文档
```

## 🚀 快速开始

### 前置要求
- Node.js (建议版本 16.x 或更高)
- npm (随Node.js一起安装)

### 开发调试
1. 安装依赖：
   ```bash
   npm install
   ```

2. 启动开发模式：
   ```bash
   npm start
   ```

3. 开发模式下会：
   - 自动打开控制端窗口
   - 自动启动内置HTTP服务器（端口3000）
   - 显示端地址自动显示在控制端界面

## 📱 显示端使用

### 本地使用
在控制端界面复制显示端地址，在浏览器中打开：
- `http://localhost:3000/display.html

### 直播软件嵌入
1. 打开OBS等直播软件
2. 添加"浏览器"源
3. 粘贴显示端地址
4. 调整大小和位置

### 局域网访问
其他设备通过您的电脑IP访问：
- `http://您的电脑IP:3000/display.html`

## 🔨 打包成EXE

### Windows版本
```bash
npm run build:win
```

打包后的文件在 `dist/` 文件夹中

### 其他平台
```bash
# Mac版本
npm run build:mac

# Linux版本
npm run build:linux
```

## 🎯 功能特点

1. **控制端**（桌面应用）
- 球队信息编辑
- 比分加减控制
- 犯规次数管理
- 比赛阶段选择
- 视觉效果设置
- 显示端地址显示
- 显示端连接状态监控

2. **显示端**（网页）
- 实时比分显示
- 球队信息展示
- 犯规点阵指示
- 可嵌入直播软件
- 支持局域网访问

3. **内置服务器**
- 自动启动
- 无需配置
- Socket.io实时通信
- 显示端连接状态

## 📝 注意事项

1. **图标文件**
   - 打包前请在 `assets/` 文件夹中放置应用图标
   - Windows需要 `.ico` 格式
   - Mac需要 `.icns` 格式

2. **防火墙设置**
   - 如需局域网访问，请允许3000端口通过防火墙

3. **数据存储**
   - 数据保存在浏览器localStorage中

## 🆘 常见问题

**Q: 显示端打不开？**
A: 确保控制端（Electron应用）正在运行

**Q: 局域网访问不了？**
A: 检查防火墙设置，确保3000端口开放

**Q: 如何获取电脑IP？**
A: Windows: `ipconfig` | Mac/Linux: `ifconfig`

---

祝你使用愉快！🎉
