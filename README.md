# 篮球比赛计分器

一个功能完整的篮球比赛计分系统，支持实时数据同步、团队信息管理、分数统计和比赛阶段管理。

## 项目特性

### 🎯 核心功能
- **实时计分**：支持主队和客队的分数统计（+1、+2、+3、-1）
- **犯规管理**：实时跟踪两队犯规次数，最多显示 4 个犯规点
- **比赛阶段**：支持热身、1st、2nd、半场、3rd、4th、加时等阶段
- **暂停功能**：一键暂停比赛，显示暂停状态

### 🖥️ 双端设计
- **控制端**：桌面应用，提供完整的管理界面
- **显示端**：网页界面，可用于直播软件嵌入
- **实时同步**：控制端操作实时同步到显示端

### 🎨 自定义功能
- **团队信息**：支持编辑队名、简称、上传队标
- **样式定制**：支持颜色渐变、字体大小、动画效果
- **比分条**：可显示/隐藏比分条，支持多种动画效果

### 🔧 技术特性
- **Electron 桌面应用**：跨平台支持
- **内置服务器**：控制端启动时自动启动显示端服务
- **Socket.io 实时通信**：控制端与显示端实时数据同步
- **响应式设计**：适配不同屏幕尺寸

## 快速开始

### 环境要求
- Node.js 14.0+
- npm 6.0+

### 安装步骤
1. **克隆仓库**
   ```bash
   git clone https://github.com/qjdx10/lq.git
   cd lq
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **启动应用**
   ```bash
   npm start
   ```

4. **访问显示端**
   - 控制端启动后，会在界面上显示显示端地址
   - 默认地址：`http://localhost:3000/display.html`

## 使用指南

### 控制端操作
1. **团队信息**：编辑队名、简称，上传队标
2. **比分控制**：点击对应的按钮进行加减分
3. **犯规管理**：点击犯规按钮记录犯规次数
4. **比赛阶段**：选择当前比赛阶段
5. **暂停比赛**：点击暂停按钮暂停比赛
6. **样式设置**：调整颜色、字体大小、动画效果

### 显示端嵌入
1. 复制显示端地址
2. 在直播软件中添加浏览器源
3. 粘贴显示端地址
4. 调整尺寸和位置

## 项目结构

```
├── assets/            # 资源文件
├── dist/              # 打包输出目录
├── index.html         # 控制端主页面
├── style.css          # 控制端样式
├── script.js          # 控制端脚本
├── display.html       # 显示端页面
├── display.css        # 显示端样式
├── display.js         # 显示端脚本
├── main.js            # Electron 主进程
├── preload.js         # Electron 预加载脚本
├── package.json       # 项目配置
├── LICENSE            # MIT 许可证
├── 项目书.md          # 项目文档
├── Electron使用说明.md # Electron 使用指南
└── 打包指南.txt        # 打包步骤说明
```

## 打包部署

### 构建应用
```bash
# 构建 Windows 版本
npm run build:win

# 构建 macOS 版本
npm run build:mac

# 构建 Linux 版本
npm run build:linux
```

### 打包输出
- 打包文件会生成在 `dist/` 目录
- 包含可执行文件和安装程序

## 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 贡献

欢迎提交 Issue 和 Pull Request 来改进这个项目！

## 联系方式

- 项目地址：https://github.com/qjdx10/lq
- 作者：Basketball Scoreboard Developer

---

## 设计预览

### 控制端界面

![控制端界面](ScreenShot_2026-04-02_082220_817.png)

### 其他截图

<img width="1221" height="1239" alt="image" src="https://github.com/user-attachments/assets/872fe866-a2cc-484d-8721-c2723aace7d5" />
<img width="1251" height="1095" alt="image" src="https://github.com/user-attachments/assets/3de11fc4-5158-480e-b056-edbcb31e2ab7" />
<img width="1719" height="269" alt="image" src="https://github.com/user-attachments/assets/14f83a6d-9398-404e-8c2f-dd2c02e2fffc" />

**享受您的篮球比赛计分体验！** 🏀
