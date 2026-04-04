// NBL Style Scoreboard Display Logic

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
    homeShort: 'HOME',
    awayName: '客队',
    awayShort: 'AWAY',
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
    
    // 更新联赛名称和Logo
    const leagueName = getConfig('leagueName', 'NBL');
    const leagueLogo = getConfig('leagueLogo', '');
    const showLeagueLogo = getConfig('showLeagueLogo', 'false') === 'true';
    const showLeagueSection = getConfig('showLeagueSection', 'true') === 'true';
    const leagueNameDisplay = document.getElementById('league-name-display');
    const leagueLogoImg = document.getElementById('league-logo-img');
    const logoPlaceholder = document.querySelector('.logo-placeholder');
    const leagueSection = document.querySelector('.league-logo-section');
    
    // 控制联赛区域的显示/隐藏
    if (leagueSection) {
        if (showLeagueSection) {
            leagueSection.style.display = 'flex';
        } else {
            leagueSection.style.display = 'none';
        }
    }
    
    if (showLeagueLogo && leagueLogo) {
        // 显示Logo，隐藏文字
        leagueLogoImg.src = leagueLogo;
        leagueLogoImg.style.display = 'block';
        leagueLogoImg.classList.remove('hidden');
        leagueNameDisplay.classList.add('hidden');
        leagueNameDisplay.classList.remove('scrolling');
        logoPlaceholder.classList.add('has-logo');
    } else {
        // 显示文字，隐藏Logo
        leagueNameDisplay.textContent = leagueName;
        leagueNameDisplay.classList.remove('hidden');
        leagueLogoImg.classList.add('hidden');
        leagueLogoImg.style.display = 'none';
        logoPlaceholder.classList.remove('has-logo');
        
        // 如果联赛名称长度超过4个字符，启用滚动效果
        if (leagueName.length > 4) {
            leagueNameDisplay.classList.add('scrolling');
        } else {
            leagueNameDisplay.classList.remove('scrolling');
        }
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
    
    const phaseSuffixMap = {
        '1st': 'st',
        '2nd': 'nd',
        '3rd': 'rd',
        '4th': 'th',
        'warmup': '',
        'halftime': '',
        'overtime': 'OT',
        'gameover': ''
    };
    
    // 更新节次显示 - 合并为一个区域，根据语言自动显示
    const periodContent = document.getElementById('period-content');
    
    if (isPaused) {
        // 暂停状态
        periodContent.textContent = language === 'zh' ? '暂停' : 'PAUSE';
    } else {
        // 根据语言显示不同的格式
        if (language === 'zh') {
            // 中文：直接显示中文阶段名称
            periodContent.textContent = phaseMap['zh'][phase] || '第一节';
        } else {
            // 英文：对于非数字阶段（warmup, halftime, overtime, gameover）直接显示缩写
            // 对于数字阶段（1st, 2nd, 3rd, 4th）显示数字+后缀
            if (phase === 'warmup' || phase === 'halftime' || phase === 'overtime' || phase === 'gameover') {
                periodContent.textContent = phaseMap['en'][phase] || phase.toUpperCase();
            } else {
                // 数字阶段：1st, 2nd, 3rd, 4th
                const suffix = phaseSuffixMap[phase] || '';
                const phaseNumber = phase.replace(/\D/g, '');
                periodContent.textContent = `${phaseNumber}${suffix}`;
            }
        }
    }
    
    // 更新犯规点阵
    const foulDotCount = parseInt(getConfig('foulDotCount', '5'));
    updateFoulsDots('home', gameData.homeFouls, foulDotCount);
    updateFoulsDots('away', gameData.awayFouls, foulDotCount);
    
    // 应用颜色设置
    applyColorSettings();
}

// 更新单个球队的犯规点阵
function updateFoulsDots(team, fouls, count = 5) {
    const dotsContainer = document.getElementById(`${team}-fouls-dots`);
    if (dotsContainer) {
        // 清空现有犯规点
        dotsContainer.innerHTML = '';
        
        // 根据设置的数量创建犯规点
        for (let i = 0; i < count; i++) {
            const dot = document.createElement('div');
            dot.className = 'foul-dot';
            if (i < fouls) {
                dot.classList.add('active');
            }
            dotsContainer.appendChild(dot);
        }
    }
}

// 应用颜色设置
function applyColorSettings() {
    // NBL风格使用固定的深蓝色主题，但可以通过配置自定义
    const homeColor1 = getConfig('homeColor1', '#0d2a8a');
    const homeColor2 = getConfig('homeColor2', '#06184d');
    const awayColor1 = getConfig('awayColor1', '#0d2a8a');
    const awayColor2 = getConfig('awayColor2', '#06184d');
    
    // 应用主队颜色（如果需要自定义）
    const homeSection = document.querySelector('.home-team-section');
    if (homeSection) {
        // NBL风格使用白色背景，但可以通过CSS变量自定义
    }
    
    // 应用客队颜色（如果需要自定义）
    const awaySection = document.querySelector('.away-team-section');
    if (awaySection) {
        // NBL风格使用白色背景，但可以通过CSS变量自定义
    }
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
}

// 处理加分效果
function handleScoreEffect() {
    const effect = getConfig('lastScoreEffect', null);
    const team = getConfig('lastScoreTeam', null);
    
    if (effect && team && effect !== 'none') {
        const scoreElement = document.querySelector(`.score-number.${team}-score`);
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

console.log('NBL风格前端展示页面已加载');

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
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            timeout: 30000,
            transports: isOBS ? ['polling'] : ['websocket', 'polling'],
            autoConnect: true,
            forceNew: true,
            upgrade: !isOBS,
            withCredentials: false
        });
        
        socket.on('connect', () => {
            console.log('显示端已连接到服务器，socket ID:', socket.id);
            socket.emit('registerClient', 'display');
            console.log('已发送显示端注册请求');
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
            socket.emit('registerClient', 'display');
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
            
            // 保存数据到localStorage
            setConfig('gameData', JSON.stringify(data));
            
            // 更新本地数据
            if (data.homeScore !== undefined) gameData.homeScore = data.homeScore;
            if (data.awayScore !== undefined) gameData.awayScore = data.awayScore;
            if (data.homeFouls !== undefined) gameData.homeFouls = data.homeFouls;
            if (data.awayFouls !== undefined) gameData.awayFouls = data.awayFouls;
            if (data.isPaused !== undefined) gameData.isPaused = data.isPaused;
            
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
            if (data.language !== undefined) setConfig('language', data.language);
            if (data.gamePhase !== undefined) setConfig('gamePhase', data.gamePhase);
            if (data.leagueName !== undefined) setConfig('leagueName', data.leagueName);
            if (data.leagueLogo !== undefined) setConfig('leagueLogo', data.leagueLogo);
            if (data.showLeagueLogo !== undefined) setConfig('showLeagueLogo', data.showLeagueLogo.toString());
            if (data.showLeagueSection !== undefined) setConfig('showLeagueSection', data.showLeagueSection.toString());
            
            // 颜色设置
            if (data.homeColor1 !== undefined) setConfig('homeColor1', data.homeColor1);
            if (data.homeColor2 !== undefined) setConfig('homeColor2', data.homeColor2);
            if (data.awayColor1 !== undefined) setConfig('awayColor1', data.awayColor1);
            if (data.awayColor2 !== undefined) setConfig('awayColor2', data.awayColor2);
            
            // 检查是否有加分效果
            if (data.lastScoreEffect && data.lastScoreTeam) {
                setConfig('lastScoreEffect', data.lastScoreEffect);
                setConfig('lastScoreTeam', data.lastScoreTeam);
                setConfig('scoreUpdated', Date.now().toString());
                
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
            setConfig('foulDotCount', count.toString());
            const homeFouls = gameData.homeFouls || 0;
            const awayFouls = gameData.awayFouls || 0;
            updateFoulsDots('home', homeFouls, count);
            updateFoulsDots('away', awayFouls, count);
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
