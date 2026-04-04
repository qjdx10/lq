// 前端展示页面逻辑

// Socket.io 连接
let socket = null;

// 初始化数据
let gameData = {
    homeScore: 0,
    awayScore: 0,
    homeFouls: 0,
    awayFouls: 0,
    isPaused: false,
    homeName: '主队',
    homeShort: 'HOME TEAM',
    awayName: '客队',
    awayShort: 'AWAY TEAM',
    homeLogo: '',
    awayLogo: ''
};

// 获取配置值的辅助函数（支持多比分条）
function getConfig(key, defaultValue) {
    // 优先使用 configManager（如果可用）
    if (window.configManager) {
        return window.configManager.get(key, defaultValue);
    }
    // 回退到直接读取 localStorage
    const value = localStorage.getItem(key);
    return value !== null ? value : defaultValue;
}

// 设置配置值的辅助函数（支持多比分条）
function setConfig(key, value) {
    // 优先使用 configManager（如果可用）
    if (window.configManager) {
        window.configManager.set(key, value);
    } else {
        localStorage.setItem(key, value);
    }
}

// 更新显示
function updateDisplay() {
    // 更新比分条显示状态
    const showScorebar = getConfig('showScorebar', 'true') !== 'false';
    const scorebar = document.getElementById('scorebar');
    if (scorebar) {
        // 获取显示效果
        const effect = getConfig('scorebarEffect', 'none');
        
        // 移除所有效果类
        scorebar.classList.remove('effect-fade', 'effect-slide-up', 'effect-slide-down', 'effect-none');
        
        // 添加当前效果类
        if (effect !== 'scale') {
            scorebar.classList.add('effect-' + effect);
        }
        
        // 显示或隐藏
        if (showScorebar) {
            scorebar.classList.remove('hidden');
        } else {
            scorebar.classList.add('hidden');
        }
    }
    
    // 更新比分
    document.getElementById('home-score-display').textContent = gameData.homeScore;
    document.getElementById('away-score-display').textContent = gameData.awayScore;
    
    // 更新球队名称
    document.getElementById('home-name-display').textContent = gameData.homeName;
    document.getElementById('away-name-display').textContent = gameData.awayName;
    
    // 更新球队简称
    document.getElementById('home-short-display').textContent = gameData.homeShort;
    document.getElementById('away-short-display').textContent = gameData.awayShort;
    
    // 更新队标
    const showLogos = getConfig('showLogos', 'false') === 'true';
    const homeLogo = document.getElementById('home-logo-display');
    const awayLogo = document.getElementById('away-logo-display');
    
    if (showLogos && gameData.homeLogo && gameData.awayLogo) {
        homeLogo.style.display = 'flex';
        homeLogo.style.width = '100px';
        homeLogo.style.height = '100px';
        awayLogo.style.display = 'flex';
        awayLogo.style.width = '100px';
        awayLogo.style.height = '100px';
        
        homeLogo.querySelector('img').src = gameData.homeLogo;
        awayLogo.querySelector('img').src = gameData.awayLogo;
    } else {
        homeLogo.style.display = 'none';
        homeLogo.style.width = '0';
        homeLogo.style.height = '0';
        homeLogo.style.padding = '0';
        homeLogo.style.margin = '0';
        awayLogo.style.display = 'none';
        awayLogo.style.width = '0';
        awayLogo.style.height = '0';
        awayLogo.style.padding = '0';
        awayLogo.style.margin = '0';
    }
    
    // 更新比赛阶段和暂停状态
    const phase = getConfig('gamePhase', '1st');
    const language = getConfig('language', 'zh');
    const isPaused = gameData.isPaused || getConfig('isPaused', 'false') === 'true';
    
    const phaseMap = {
        'zh': {
            'warmup': '热身',
            '1st': '第一节',
            '2nd': '第二节',
            'halftime': '中场',
            '3rd': '第三节',
            '4th': '第四节',
            'overtime': '加时',
            'gameover': '结束'
        },
        'en': {
            'warmup': 'WARM',
            '1st': '1ST',
            '2nd': '2ND',
            'halftime': 'HALF',
            '3rd': '3RD',
            '4th': '4TH',
            'overtime': 'OT',
            'gameover': 'END'
        }
    };
    
    const phaseLabelMap = {
        'zh': '阶段',
        'en': 'PERIOD'
    };
    
    const pauseLabelMap = {
        'zh': '暂停',
        'en': 'PAUSE'
    };
    
    document.getElementById('game-phase-label').textContent = phaseLabelMap[language] || 'PERIOD';
    
    // 如果暂停，显示暂停状态，否则显示比赛阶段
    if (isPaused) {
        document.getElementById('game-phase-display').textContent = pauseLabelMap[language] || 'PAUSE';
    } else {
        document.getElementById('game-phase-display').textContent = phaseMap[language][phase] || '1ST';
    }
    
    // 更新犯规点阵
    const foulDotCount = parseInt(getConfig('foulDotCount', '4'));
    updateFoulsDots('home', gameData.homeFouls, foulDotCount);
    updateFoulsDots('away', gameData.awayFouls, foulDotCount);
    
    // 应用设置
    applySettings();

}

// 更新单个球队的犯规点阵
function updateFoulsDots(team, fouls, count = 4) {
    const dotsContainer = document.getElementById(`${team}-fouls-dots`);
    if (dotsContainer) {
        // 清空现有犯规点
        dotsContainer.innerHTML = '';
        
        // 根据设置的数量创建犯规点
        for (let i = 0; i < count; i++) {
            const dot = document.createElement('div');
            dot.className = 'foul-dot';
            dot.style.width = '48px';
            dot.style.height = '5px';
            if (i < fouls) {
                dot.classList.add('active');
            }
            dotsContainer.appendChild(dot);
        }
    }
}

// 更新两个球队的犯规点阵
function updateFoulDots(count, homeFouls, awayFouls) {
    updateFoulsDots('home', homeFouls, count);
    updateFoulsDots('away', awayFouls, count);
}

// 应用设置
function applySettings() {
    // 应用颜色设置
    applyColorSettings();
    // 应用字体大小设置
    applyFontSizeSettings();
    // 应用犯规点大小设置
    applyFoulDotSizeSettings();
    // 应用犯规点颜色设置
    applyFoulDotColorSettings();
    // 应用分数阴影设置
    applyScoreShadowSettings();
}

// 应用分数阴影设置
function applyScoreShadowSettings() {
    const showShadow = getConfig('scoreShadow', 'true') !== 'false';
    const shadowColor = getConfig('shadowColor', '#000000');
    const shadowIntensity = getConfig('shadowIntensity', '0.7');
    const scoreElements = document.querySelectorAll('.score');
    
    scoreElements.forEach(element => {
        if (showShadow) {
            element.style.textShadow = `3px 3px 6px ${shadowColor}${Math.round(parseFloat(shadowIntensity) * 255).toString(16).padStart(2, '0')}`;
        } else {
            element.style.textShadow = 'none';
        }
    });
}

// 应用颜色设置
function applyColorSettings() {
    // 获取主队颜色设置
    const homeColorMode = getConfig('homeColorMode', 'gradient');
    const homeGradientDirection = getConfig('homeGradientDirection', '135');
    const homeColor1 = getConfig('homeColor1', '#e63946');
    const homeColor2 = getConfig('homeColor2', '#c1121f');
    
    // 获取客队颜色设置
    const awayColorMode = getConfig('awayColorMode', 'gradient');
    const awayGradientDirection = getConfig('awayGradientDirection', '135');
    const awayColor1 = getConfig('awayColor1', '#e63946');
    const awayColor2 = getConfig('awayColor2', '#c1121f');
    
    // 获取比分区域颜色设置
    const scoreColorMode = getConfig('scoreColorMode', 'gradient');
    const scoreGradientDirection = getConfig('scoreGradientDirection', '135');
    const scoreColor1 = getConfig('scoreColor1', '#5a1a1a');
    const scoreColor2 = getConfig('scoreColor2', '#3d1010');
    
    // 获取阶段区域颜色设置
    const phaseColorMode = getConfig('phaseColorMode', 'gradient');
    const phaseGradientDirection = getConfig('phaseGradientDirection', '135');
    const phaseColor1 = getConfig('phaseColor1', '#f8f9fa');
    const phaseColor2 = getConfig('phaseColor2', '#e9ecef');
    
    // 应用主队颜色
    const homeSection = document.querySelector('.home-section');
    if (homeSection) {
        if (homeColorMode === 'gradient') {
            homeSection.style.background = `linear-gradient(${homeGradientDirection}deg, ${homeColor1} 0%, ${homeColor2} 100%)`;
        } else {
            homeSection.style.background = homeColor1;
        }
    }
    
    // 应用客队颜色
    const awaySection = document.querySelector('.away-section');
    if (awaySection) {
        if (awayColorMode === 'gradient') {
            awaySection.style.background = `linear-gradient(${awayGradientDirection}deg, ${awayColor1} 0%, ${awayColor2} 100%)`;
        } else {
            awaySection.style.background = awayColor1;
        }
    }
    
    // 应用比分区域颜色
    const scoreSection = document.querySelector('.score-section');
    if (scoreSection) {
        if (scoreColorMode === 'gradient') {
            scoreSection.style.background = `linear-gradient(${scoreGradientDirection}deg, ${scoreColor1} 0%, ${scoreColor2} 100%)`;
        } else {
            scoreSection.style.background = scoreColor1;
        }
    }
    
    // 应用阶段区域颜色
    const phaseSection = document.querySelector('.game-phase-section');
    if (phaseSection) {
        if (phaseColorMode === 'gradient') {
            phaseSection.style.background = `linear-gradient(${phaseGradientDirection}deg, ${phaseColor1} 0%, ${phaseColor2} 100%)`;
        } else {
            phaseSection.style.background = phaseColor1;
        }
    }
}

// 应用字体大小设置
function applyFontSizeSettings() {
    // 固定字体大小为38px
    const fontSize = '38';
    
    // 应用字体大小到主队
    const homeNameDisplay = document.getElementById('home-name-display');
    if (homeNameDisplay) {
        homeNameDisplay.style.fontSize = fontSize + 'px';
    }
    
    // 应用字体大小到客队
    const awayNameDisplay = document.getElementById('away-name-display');
    if (awayNameDisplay) {
        awayNameDisplay.style.fontSize = fontSize + 'px';
    }
}

// 应用犯规点大小设置
function applyFoulDotSizeSettings() {
    // 固定犯规点大小
    const foulDotSize = '48';
    const foulDotHeight = '5';
    
    // 应用犯规点大小到所有犯规点
    const foulDots = document.querySelectorAll('.foul-dot');
    foulDots.forEach(dot => {
        dot.style.width = foulDotSize + 'px';
        dot.style.height = foulDotHeight + 'px';
    });
}

// 应用犯规点颜色设置
function applyFoulDotColorSettings() {
    // 固定犯规点颜色为黄色
    const foulDotColor = '#ffeb3b';
    
    // 创建动态样式
    let styleElement = document.getElementById('foul-dot-color-style');
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = 'foul-dot-color-style';
        document.head.appendChild(styleElement);
    }
    
    // 更新样式规则
    styleElement.textContent = `
        .foul-dot.active {
            background: ${foulDotColor};
            box-shadow: 0 0 5px ${foulDotColor}80;
        }
    `;
}

// 从localStorage加载数据
function loadData() {
    // 加载球队信息
    const homeName = getConfig('homeName', null);
    const awayName = getConfig('awayName', null);
    const homeShort = getConfig('homeShort', null);
    const awayShort = getConfig('awayShort', null);
    const homeLogo = getConfig('homeLogo', null);
    const awayLogo = getConfig('awayLogo', null);
    
    if (homeName) gameData.homeName = homeName;
    if (awayName) gameData.awayName = awayName;
    if (homeShort) gameData.homeShort = homeShort;
    if (awayShort) gameData.awayShort = awayShort;
    if (homeLogo) gameData.homeLogo = homeLogo;
    if (awayLogo) gameData.awayLogo = awayLogo;
    
    // 加载比赛数据
    const savedData = getConfig('gameData', null);
    if (savedData) {
        try {
            const parsed = JSON.parse(savedData);
            // 只加载需要的数据，忽略gameTime和gamePhase
            gameData.homeScore = parsed.homeScore || 0;
            gameData.awayScore = parsed.awayScore || 0;
            gameData.homeFouls = parsed.homeFouls || 0;
            gameData.awayFouls = parsed.awayFouls || 0;
            if (parsed.isPaused !== undefined) gameData.isPaused = parsed.isPaused;
        } catch (e) {
            console.error('解析gameData失败:', e);
        }
    }
    
    updateDisplay();
    applySettings();
}

// 处理加分效果
function handleScoreEffect() {
    const effect = getConfig('lastScoreEffect', null);
    const team = getConfig('lastScoreTeam', null);
    
    if (effect && team && effect !== 'none') {
        const scoreElement = document.querySelector(`.score.${team}-score`);
        if (scoreElement) {
            // 移除之前的效果类
            scoreElement.classList.remove('score-effect-pulse', 'score-effect-flash', 'score-effect-bounce', 'score-effect-scale');
            
            // 强制重绘
            void scoreElement.offsetWidth;
            
            // 添加效果类
            scoreElement.classList.add('score-effect-' + effect);
            
            // 动画结束后移除效果类
            setTimeout(() => {
                scoreElement.classList.remove('score-effect-' + effect);
                // 清除效果信息
                if (window.configManager) {
                    window.configManager.set('lastScoreEffect', '');
                    window.configManager.set('lastScoreTeam', '');
                } else {
                    localStorage.removeItem('lastScoreEffect');
                    localStorage.removeItem('lastScoreTeam');
                }
            }, 500);
        }
    }
}

// 监听数据变化
window.addEventListener('storage', function(e) {
    // 当localStorage发生变化时更新显示
    loadData();
    
    // 检查是否需要触发加分效果
    if (e.key === 'scoreUpdated') {
        handleScoreEffect();
    }
});

// 定期刷新数据（备用方案）
setInterval(function() {
    loadData();
}, 1000);

// 初始化
loadData();
initDisplaySocketConnection();

// 添加键盘快捷键
document.addEventListener('keydown', function(e) {
    // F11 切换全屏
    if (e.key === 'F11') {
        e.preventDefault();
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            document.documentElement.requestFullscreen();
        }
    }
    
    // ESC 退出全屏
    if (e.key === 'Escape' && document.fullscreenElement) {
        document.exitFullscreen();
    }
});

console.log('前端展示页面已加载');

// 初始化Socket.io连接
function initDisplaySocketConnection() {
    try {
        // 连接到服务器，使用当前访问的端口
        const serverUrl = `${window.location.protocol}//${window.location.hostname}:${window.location.port}`;
        console.log('尝试连接到服务器:', serverUrl);
        
        // 检测是否在OBS浏览器中运行
        const isOBS = navigator.userAgent.includes('OBS') || 
                      window.location.href.includes('obs-browser') ||
                      typeof window.obsstudio !== 'undefined';
        
        if (isOBS) {
            console.log('检测到OBS浏览器环境，使用轮询模式');
        }
        
        // 检查io是否可用
        if (typeof io === 'undefined') {
            console.error('Socket.io 库未加载，将使用localStorage模式');
            return;
        }
        
        // 优化Socket.io连接配置
        socket = io(serverUrl, {
            reconnection: true,           // 启用自动重连
            reconnectionAttempts: 10,     // 增加重连尝试次数
            reconnectionDelay: 1000,      // 重连延迟（毫秒）
            reconnectionDelayMax: 5000,   // 最大重连延迟（毫秒）
            timeout: 30000,               // 增加连接超时时间（毫秒）
            transports: isOBS ? ['polling'] : ['websocket', 'polling'], // OBS中强制使用轮询
            autoConnect: true,            // 自动连接
            forceNew: true,               // 强制创建新连接
            upgrade: !isOBS,              // OBS中禁止协议升级
            withCredentials: false        // 禁用凭证，避免CORS问题
        });
        
        socket.on('connect', () => {
            console.log('显示端已连接到服务器，socket ID:', socket.id);
            // 注册为显示端
            socket.emit('registerClient', 'display');
            console.log('已发送显示端注册请求');
            // 连接后请求最新数据
            socket.emit('requestGameData');
        });
        
        socket.on('connect_error', (error) => {
            console.error('显示端连接错误:', error.message);
        });
        
        socket.on('disconnect', (reason) => {
            console.log('显示端与服务器断开连接，原因:', reason);
        });
        
        socket.on('reconnect', (attemptNumber) => {
            console.log('显示端重新连接到服务器，尝试次数:', attemptNumber);
            // 重新注册为显示端
            socket.emit('registerClient', 'display');
            // 重新请求最新数据
            socket.emit('requestGameData');
        });
        
        socket.on('reconnect_attempt', (attemptNumber) => {
            console.log('显示端尝试重新连接，尝试次数:', attemptNumber);
        });
        
        socket.on('reconnect_error', (error) => {
            console.log('显示端重新连接错误:', error);
        });
        
        socket.on('reconnect_failed', () => {
            console.log('显示端重新连接失败，将依赖localStorage模式');
        });
        
        socket.on('gameDataUpdated', (data) => {
            console.log('收到游戏数据更新:', data);
            
            // 如果有比分条ID，切换到对应的比分条
            if (data.scorebarId && window.configManager) {
                if (data.scorebarId !== window.configManager.currentScorebarId) {
                    console.log('切换到比分条:', data.scorebarId);
                    window.configManager.setCurrentScorebarId(data.scorebarId);
                }
            }
            
            // 保存数据到localStorage，防止刷新后丢失
            if (window.configManager) {
                window.configManager.set('gameData', JSON.stringify(data));
            } else {
                localStorage.setItem('gameData', JSON.stringify(data));
            }
            
            // 更新本地数据
            if (data.homeScore !== undefined) gameData.homeScore = data.homeScore;
            if (data.awayScore !== undefined) gameData.awayScore = data.awayScore;
            if (data.homeFouls !== undefined) gameData.homeFouls = data.homeFouls;
            if (data.awayFouls !== undefined) gameData.awayFouls = data.awayFouls;
            if (data.isPaused !== undefined) gameData.isPaused = data.isPaused;
            
            // 使用辅助函数保存配置
            if (data.gamePhase !== undefined) setConfig('gamePhase', data.gamePhase);
            
            // 球队信息
            if (data.homeName !== undefined) gameData.homeName = data.homeName;
            if (data.awayName !== undefined) gameData.awayName = data.awayName;
            if (data.homeShort !== undefined) gameData.homeShort = data.homeShort;
            if (data.awayShort !== undefined) gameData.awayShort = data.awayShort;
            if (data.homeLogo !== undefined) gameData.homeLogo = data.homeLogo;
            if (data.awayLogo !== undefined) gameData.awayLogo = data.awayLogo;
            
            // 显示设置
            if (data.showLogos !== undefined) setConfig('showLogos', data.showLogos.toString());
            if (data.showScorebar !== undefined) setConfig('showScorebar', data.showScorebar);
            if (data.scorebarEffect !== undefined) setConfig('scorebarEffect', data.scorebarEffect);
            if (data.scoreEffect !== undefined) setConfig('scoreEffect', data.scoreEffect);
            if (data.scoreShadow !== undefined) setConfig('scoreShadow', data.scoreShadow);
            if (data.shadowColor !== undefined) setConfig('shadowColor', data.shadowColor);
            if (data.shadowIntensity !== undefined) setConfig('shadowIntensity', data.shadowIntensity);
            if (data.language !== undefined) setConfig('language', data.language);
            
            // 颜色设置
            if (data.homeColorMode !== undefined) setConfig('homeColorMode', data.homeColorMode);
            if (data.homeGradientDirection !== undefined) setConfig('homeGradientDirection', data.homeGradientDirection);
            if (data.homeColor1 !== undefined) setConfig('homeColor1', data.homeColor1);
            if (data.homeColor2 !== undefined) setConfig('homeColor2', data.homeColor2);
            if (data.awayColorMode !== undefined) setConfig('awayColorMode', data.awayColorMode);
            if (data.awayGradientDirection !== undefined) setConfig('awayGradientDirection', data.awayGradientDirection);
            if (data.awayColor1 !== undefined) setConfig('awayColor1', data.awayColor1);
            if (data.awayColor2 !== undefined) setConfig('awayColor2', data.awayColor2);
            if (data.scoreColorMode !== undefined) setConfig('scoreColorMode', data.scoreColorMode);
            if (data.scoreGradientDirection !== undefined) setConfig('scoreGradientDirection', data.scoreGradientDirection);
            if (data.scoreColor1 !== undefined) setConfig('scoreColor1', data.scoreColor1);
            if (data.scoreColor2 !== undefined) setConfig('scoreColor2', data.scoreColor2);
            if (data.phaseColorMode !== undefined) setConfig('phaseColorMode', data.phaseColorMode);
            if (data.phaseGradientDirection !== undefined) setConfig('phaseGradientDirection', data.phaseGradientDirection);
            if (data.phaseColor1 !== undefined) setConfig('phaseColor1', data.phaseColor1);
            if (data.phaseColor2 !== undefined) setConfig('phaseColor2', data.phaseColor2);
            
            // 检查是否有加分效果
            if (data.lastScoreEffect && data.lastScoreTeam) {
                setConfig('lastScoreEffect', data.lastScoreEffect);
                setConfig('lastScoreTeam', data.lastScoreTeam);
                setConfig('scoreUpdated', Date.now().toString());
                
                // 直接触发加分效果
                setTimeout(() => {
                    handleScoreEffect();
                }, 100);
            }
            
            // 更新显示
            updateDisplay();
        });
        
        // 监听犯规点数量更新
        socket.on('updateFoulDotCount', (data) => {
            const { count } = data;
            // 保存到localStorage
            setConfig('foulDotCount', count.toString());
            // 获取当前的犯规数
            const homeFouls = gameData.homeFouls || 0;
            const awayFouls = gameData.awayFouls || 0;
            // 更新犯规点阵
            updateFoulDots(count, homeFouls, awayFouls);
        });
        
        socket.on('connect_error', (error) => {
            console.log('显示端连接错误:', error);
        });
        
    } catch (error) {
        console.log('显示端Socket.io初始化失败:', error);
    }
}

// 从URL参数中读取比分条ID并设置
function initScorebarFromUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const scorebarId = urlParams.get('scorebar');
    
    if (scorebarId && window.configManager) {
        console.log('从URL参数中读取到比分条ID:', scorebarId);
        window.configManager.setCurrentScorebarId(scorebarId);
    }
}

// 延迟初始化Socket.io，确保页面完全加载
setTimeout(() => {
    initScorebarFromUrl();
    initDisplaySocketConnection();
}, 500);
