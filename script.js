// MIT License
// 
// Copyright (c) 2026 Basketball Scoreboard
// 
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// 
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
// 
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
// 
// 初始化分数
let homeScore = 0;
let awayScore = 0;
let homeFouls = 0;
let awayFouls = 0;
let isPaused = false; // 比赛暂停状态

// 清理多余的比分条数据（只保留比分条1和比分条2）
function cleanupScorebars() {
    const validScorebars = ['scorebar1', 'scorebar2'];
    
    // 更新比分条列表
    localStorage.setItem('scorebarsList', JSON.stringify(validScorebars));
    
    // 删除其他比分条的配置数据
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('scorebar3_') || key.startsWith('scorebar4_') || 
                    key.startsWith('scorebar5_') || key.startsWith('scorebar6_'))) {
            keysToRemove.push(key);
        }
    }
    
    keysToRemove.forEach(key => {
        localStorage.removeItem(key);
        console.log(`已删除多余的比分条配置: ${key}`);
    });
    
    console.log('比分条数据已清理，只保留比分条1和比分条2');
}

// Socket.io 连接
let socket = null;

// 缓存服务器信息
let cachedServerInfo = null;

// 比赛阶段选项
const phases = ['warmup', '1st', '2nd', 'halftime', '3rd', '4th', 'overtime'];

// 初始化比分条选择器
function initScorebarSelector() {
    const select = document.getElementById('scorebar-select');
    if (!select) return;
    
    select.innerHTML = '';
    
    // 始终显示默认和NBL两个比分条
    const fixedScorebars = ['scorebar1', 'scorebar2'];
    
    fixedScorebars.forEach(id => {
        const option = document.createElement('option');
        option.value = id;
        // 固定名称：scorebar1=默认, scorebar2=NBL
        const fixedNames = {
            'scorebar1': '默认',
            'scorebar2': 'NBL'
        };
        option.textContent = fixedNames[id] || `比分条 ${id.replace('scorebar', '')}`;
        if (id === window.configManager.currentScorebarId) {
            option.selected = true;
        }
        select.appendChild(option);
    });
    
    updateRemoveButton();
}

// 更新删除按钮状态
function updateRemoveButton() {
    const removeBtn = document.querySelector('.remove-scorebar-btn');
    if (removeBtn) {
        removeBtn.disabled = window.configManager.currentScorebarId === 'scorebar1';
    }
}

// 切换比分条
function switchScorebar() {
    if (!window.configManager) return;
    
    const select = document.getElementById('scorebar-select');
    const newId = select.value;
    
    if (newId !== window.configManager.currentScorebarId) {
        window.configManager.setCurrentScorebarId(newId);
        loadCurrentScorebarConfig();
        updateRemoveButton();
        updateDisplayUrl();
        syncAllData();
        console.log('已切换到:', newId);
    }
}

// 更新显示端地址
function updateDisplayUrl() {
    const urlInput = document.getElementById('display-url');
    if (!urlInput) return;
    
    const currentId = window.configManager ? window.configManager.currentScorebarId : 'scorebar1';
    
    // 根据比分条ID选择对应的显示页面
    const displayPage = currentId === 'scorebar2' ? 'display-nbl.html' : 'display.html';
    
    // 检查是否在Electron环境中
    if (window.electronAPI && cachedServerInfo) {
        // Electron环境下，使用缓存的服务器信息
        const baseUrl = cachedServerInfo.displayUrl;
        const displayUrl = baseUrl.replace('display.html', displayPage);
        urlInput.value = displayUrl;
        console.log('显示端地址已更新:', displayUrl);
    } else {
        // 获取当前页面的URL信息
        const currentUrl = window.location.href;
        const url = new URL(currentUrl);
        
        // 检查是否是本地文件协议
        if (url.protocol === 'file:') {
            // 如果是本地文件，使用相对路径提示
            const displayUrl = `请直接打开 ${displayPage}`;
            urlInput.value = displayUrl;
            console.log('检测到本地文件访问，显示端地址:', displayUrl);
        } else {
            // 使用当前访问的端口构建显示端地址
            const displayUrl = `${url.protocol}//${url.hostname}:${url.port}/${displayPage}`;
            urlInput.value = displayUrl;
            console.log('显示端地址已更新:', displayUrl);
        }
    }
}

// 添加新比分条
function addNewScorebar() {
    const newId = 'scorebar' + (window.configManager.scorebars.length + 1);
    
    if (window.configManager.addScorebar(newId)) {
        window.configManager.setCurrentScorebarId(newId);
        initScorebarSelector();
        loadCurrentScorebarConfig();
        syncAllData();
        console.log('已创建新比分条:', newId);
    }
}

// 删除当前比分条
function removeCurrentScorebar() {
    const currentId = window.configManager.currentScorebarId;
    
    if (currentId === 'scorebar1') {
        alert('无法删除默认比分条');
        return;
    }
    
    if (confirm(`确定要删除比分条 ${currentId.replace('scorebar', '')} 吗？\n\n此操作将清除该比分条的所有配置。`)) {
        window.configManager.removeScorebar(currentId);
        initScorebarSelector();
        loadCurrentScorebarConfig();
        syncAllData();
        console.log('已删除比分条:', currentId);
    }
}

// 复制当前比分条
function copyCurrentScorebar() {
    const currentId = window.configManager.currentScorebarId;
    const newId = 'scorebar' + (window.configManager.scorebars.length + 1);
    
    window.configManager.addScorebar(newId);
    window.configManager.copyConfig(currentId, newId);
    
    console.log('已复制比分条配置:', currentId, '->', newId);
    alert(`比分条已复制到新的比分条 ${newId.replace('scorebar', '')}`);
    
    initScorebarSelector();
}

// 加载当前比分条配置
function loadCurrentScorebarConfig() {
    const cm = window.configManager;
    
    // 加载球队信息
    document.getElementById('home-name').value = cm.get('homeName', '主队');
    document.getElementById('away-name').value = cm.get('awayName', '客队');
    document.getElementById('home-english').value = cm.get('homeShort', 'HOME TEAM');
    document.getElementById('away-english').value = cm.get('awayShort', 'AWAY TEAM');
    
    // 加载Logo
    const homeLogo = cm.get('homeLogo', '');
    const awayLogo = cm.get('awayLogo', '');
    if (homeLogo) {
        document.getElementById('home-logo').src = homeLogo;
    }
    if (awayLogo) {
        document.getElementById('away-logo').src = awayLogo;
    }
    
    // 加载显示设置
    document.getElementById('show-logos').checked = cm.get('showLogos', 'false') === 'true';
    document.getElementById('show-scorebar').checked = cm.get('showScorebar', 'true') !== 'false';
    document.getElementById('scorebar-effect').value = cm.get('scorebarEffect', 'none');
    document.getElementById('score-effect').value = cm.get('scoreEffect', 'none');
    document.getElementById('score-shadow').checked = cm.get('scoreShadow', 'true') === 'true';
    document.getElementById('shadow-color').value = cm.get('shadowColor', '#000000');
    document.getElementById('shadow-intensity').value = cm.get('shadowIntensity', '0.7');
    document.getElementById('shadow-intensity-value').textContent = cm.get('shadowIntensity', '0.7');
    document.getElementById('language-select').value = cm.get('language', 'zh');
    
    // 加载联赛名称
    const leagueNameInput = document.getElementById('league-name');
    if (leagueNameInput) {
        leagueNameInput.value = cm.get('leagueName', 'NBL');
    }
    
    // 加载赛事Logo
    const leagueLogo = cm.get('leagueLogo', '');
    const showLeagueLogo = cm.get('showLeagueLogo', 'false') === 'true';
    
    if (leagueLogo) {
        document.getElementById('league-logo-img-preview').src = leagueLogo;
        document.getElementById('league-logo-img-preview').style.display = 'block';
        document.getElementById('league-logo-placeholder').style.display = 'none';
    } else {
        document.getElementById('league-logo-img-preview').style.display = 'none';
        document.getElementById('league-logo-placeholder').style.display = 'block';
    }
    
    // 加载显示模式
    document.getElementById('league-display-mode').value = showLeagueLogo ? 'logo' : 'name';
    
    // 加载联赛区域显示状态
    const showLeagueSection = cm.get('showLeagueSection', 'true') === 'true';
    document.getElementById('show-league-section').checked = showLeagueSection;
    
    // 加载颜色设置
    document.getElementById('home-color-mode').value = cm.get('homeColorMode', 'gradient');
    document.getElementById('home-gradient-direction').value = cm.get('homeGradientDirection', '135');
    document.getElementById('home-color1').value = cm.get('homeColor1', '#e63946');
    document.getElementById('home-color2').value = cm.get('homeColor2', '#c1121f');
    
    document.getElementById('away-color-mode').value = cm.get('awayColorMode', 'gradient');
    document.getElementById('away-gradient-direction').value = cm.get('awayGradientDirection', '135');
    document.getElementById('away-color1').value = cm.get('awayColor1', '#e63946');
    document.getElementById('away-color2').value = cm.get('awayColor2', '#c1121f');
    
    document.getElementById('score-color-mode').value = cm.get('scoreColorMode', 'gradient');
    document.getElementById('score-gradient-direction').value = cm.get('scoreGradientDirection', '135');
    document.getElementById('score-color1').value = cm.get('scoreColor1', '#5a1a1a');
    document.getElementById('score-color2').value = cm.get('scoreColor2', '#3d1010');
    
    document.getElementById('phase-color-mode').value = cm.get('phaseColorMode', 'gradient');
    document.getElementById('phase-gradient-direction').value = cm.get('phaseGradientDirection', '135');
    document.getElementById('phase-color1').value = cm.get('phaseColor1', '#f8f9fa');
    document.getElementById('phase-color2').value = cm.get('phaseColor2', '#e9ecef');
    
    // 加载犯规点数量
    document.getElementById('foul-dot-count').value = cm.get('foulDotCount', '4');
    
    // 加载比分和犯规数据
    const savedData = cm.get('gameData', null);
    if (savedData) {
        try {
            const parsed = JSON.parse(savedData);
            homeScore = parsed.homeScore || 0;
            awayScore = parsed.awayScore || 0;
            homeFouls = parsed.homeFouls || 0;
            awayFouls = parsed.awayFouls || 0;
            isPaused = parsed.isPaused || false;
        } catch (e) {
            console.error('解析gameData失败:', e);
        }
    }
    
    updateScoreDisplay();
    updateFoulsDisplay();
    
    // 更新暂停按钮状态
    const pauseBtn = document.getElementById('pause-btn');
    if (pauseBtn) {
        pauseBtn.textContent = isPaused ? '继续' : '暂停';
    }
    
    console.log('已加载比分条配置:', window.configManager.currentScorebarId);
}

// 选项卡切换
function openTab(tabId) {
    // 隐藏所有选项卡内容
    const tabContents = document.getElementsByClassName('tab-content');
    for (let i = 0; i < tabContents.length; i++) {
        tabContents[i].style.display = 'none';
    }
    
    // 移除所有选项卡按钮的活动状态
    const tabBtns = document.getElementsByClassName('tab-btn');
    for (let i = 0; i < tabBtns.length; i++) {
        tabBtns[i].className = tabBtns[i].className.replace(' active', '');
    }
    
    // 显示当前选项卡内容并激活按钮
    document.getElementById(tabId).style.display = 'block';
    event.currentTarget.className += ' active';
}

// 更新比分显示
function updateScoreDisplay() {
    // 更新新布局的比分显示
    document.querySelector('.home-score-number').textContent = homeScore;
    document.querySelector('.away-score-number').textContent = awayScore;
    
    // 保持向后兼容
    const homeScoreElement = document.querySelector('.home-score-display');
    const awayScoreElement = document.querySelector('.away-score-display');
    if (homeScoreElement) homeScoreElement.textContent = homeScore;
    if (awayScoreElement) awayScoreElement.textContent = awayScore;
    
    const homeScoreOld = document.querySelector('.home-score .score-display');
    const awayScoreOld = document.querySelector('.away-score .score-display');
    if (homeScoreOld) homeScoreOld.textContent = homeScore;
    if (awayScoreOld) awayScoreOld.textContent = awayScore;
}

// 保存比赛数据到localStorage
function saveGameData() {
    syncAllData();
}

// 更新犯规次数显示
function updateFoulsDisplay() {
    // 更新新布局的犯规显示
    document.getElementById('home-fouls-top').textContent = homeFouls;
    document.getElementById('away-fouls-top').textContent = awayFouls;
    
    // 更新犯规按钮上的犯规次数显示
    document.getElementById('home-foul-count').textContent = homeFouls;
    document.getElementById('away-foul-count').textContent = awayFouls;
    
    saveGameData();
}

// 保存所有数据到localStorage并同步
function syncAllData(scoreEffectData) {
    try {
        const cm = window.configManager;
        
        // 保存比赛数据
        const gameData = {
            homeScore: homeScore,
            awayScore: awayScore,
            homeFouls: homeFouls,
            awayFouls: awayFouls,
            isPaused: isPaused,
            gamePhase: cm.get('gamePhase', 'warmup'),
            // 球队信息
            homeName: document.getElementById('home-name').value || '主队',
            awayName: document.getElementById('away-name').value || '客队',
            homeShort: document.getElementById('home-english').value || 'HOME TEAM',
            awayShort: document.getElementById('away-english').value || 'AWAY TEAM',
            homeLogo: cm.get('homeLogo', ''),
            awayLogo: cm.get('awayLogo', ''),
            // 显示设置
            showLogos: cm.get('showLogos', 'false') === 'true',
            showScorebar: cm.get('showScorebar', 'true') !== 'false',
            scorebarEffect: cm.get('scorebarEffect', 'none'),
            scoreEffect: cm.get('scoreEffect', 'none'),
            scoreShadow: cm.get('scoreShadow', 'true') === 'true',
            shadowColor: cm.get('shadowColor', '#000000'),
            shadowIntensity: cm.get('shadowIntensity', '0.7'),
            language: cm.get('language', 'zh'),
            leagueName: cm.get('leagueName', 'NBL'),
            leagueLogo: cm.get('leagueLogo', ''),
            showLeagueLogo: cm.get('showLeagueLogo', 'false') === 'true',
            showLeagueSection: cm.get('showLeagueSection', 'true') === 'true',
            // 颜色设置
            homeColorMode: cm.get('homeColorMode', 'gradient'),
            homeGradientDirection: cm.get('homeGradientDirection', '135'),
            homeColor1: cm.get('homeColor1', '#e63946'),
            homeColor2: cm.get('homeColor2', '#c1121f'),
            awayColorMode: cm.get('awayColorMode', 'gradient'),
            awayGradientDirection: cm.get('awayGradientDirection', '135'),
            awayColor1: cm.get('awayColor1', '#e63946'),
            awayColor2: cm.get('awayColor2', '#c1121f'),
            scoreColorMode: cm.get('scoreColorMode', 'gradient'),
            scoreGradientDirection: cm.get('scoreGradientDirection', '135'),
            scoreColor1: cm.get('scoreColor1', '#5a1a1a'),
            scoreColor2: cm.get('scoreColor2', '#3d1010'),
            phaseColorMode: cm.get('phaseColorMode', 'gradient'),
            phaseGradientDirection: cm.get('phaseGradientDirection', '135'),
            phaseColor1: cm.get('phaseColor1', '#f8f9fa'),
            phaseColor2: cm.get('phaseColor2', '#e9ecef'),
            foulDotCount: cm.get('foulDotCount', '4'),
            // 加分效果信息
            lastScoreEffect: scoreEffectData?.effect || null,
            lastScoreTeam: scoreEffectData?.team || null,
            // 当前比分条ID
            scorebarId: cm.currentScorebarId
        };
        
        // 保存到localStorage，作为备份
        cm.set('gameData', JSON.stringify(gameData));
        
        // 通过Socket.io发送数据更新
        if (socket && socket.connected) {
            // 添加错误处理和确认机制
            socket.emit('updateGameData', gameData, (ack) => {
                if (ack) {
                    console.log('数据同步成功');
                } else {
                    console.log('数据同步确认失败，将重试');
                    // 重试一次
                    setTimeout(() => {
                        if (socket && socket.connected) {
                            socket.emit('updateGameData', gameData);
                            console.log('数据同步重试');
                        }
                    }, 500);
                }
            });
        } else {
            console.log('Socket未连接，数据已保存到localStorage');
            // 如果Socket未连接，尝试重新连接
            if (socket && !socket.connected) {
                socket.connect();
            }
        }
        
        console.log('数据已同步:', gameData);
    } catch (error) {
        console.error('数据同步失败:', error);
        // 即使同步失败，也要确保数据保存到localStorage
        try {
            const cm = window.configManager;
            const backupData = {
                homeScore: homeScore,
                awayScore: awayScore,
                homeFouls: homeFouls,
                awayFouls: awayFouls,
                isPaused: isPaused,
                gamePhase: cm.get('gamePhase', 'warmup'),
                homeName: document.getElementById('home-name').value || '主队',
                awayName: document.getElementById('away-name').value || '客队',
                homeShort: document.getElementById('home-english').value || 'HOME TEAM',
                awayShort: document.getElementById('away-english').value || 'AWAY TEAM',
                scorebarId: cm.currentScorebarId
            };
            cm.set('gameData', JSON.stringify(backupData));
            console.log('数据已备份到localStorage');
        } catch (backupError) {
            console.error('数据备份失败:', backupError);
        }
    }
}

// 保存比赛数据到localStorage
function saveGameData() {
    syncAllData();
}





// 增加分数
function addScore(team, points) {
    if (team === 'home') {
        homeScore += points;
    } else if (team === 'away') {
        awayScore += points;
    }
    updateScoreDisplay();
    
    // 触发加分效果
    const effect = localStorage.getItem('scoreEffect') || 'none';
    if (effect !== 'none') {
        // 保存加分效果信息
        localStorage.setItem('lastScoreEffect', effect);
        localStorage.setItem('lastScoreTeam', team);
        localStorage.setItem('scoreUpdated', Date.now().toString());
        
        // 同步数据时包含加分效果信息
        syncAllData({ effect, team });
    } else {
        // 没有效果时正常同步
        saveGameData();
    }
}

// 触发加分效果
function triggerScoreEffect(team) {
    const effect = localStorage.getItem('scoreEffect') || 'none';
    if (effect === 'none') return;
    
    // 保存加分效果信息到localStorage，让前端展示页面监听
    localStorage.setItem('lastScoreEffect', effect);
    localStorage.setItem('lastScoreTeam', team);
    
    // 触发localStorage变化
    localStorage.setItem('scoreUpdated', Date.now().toString());
}

// 减少分数
function subtractScore(team, points) {
    if (team === 'home') {
        homeScore -= points;
        if (homeScore < 0) homeScore = 0;
    } else if (team === 'away') {
        awayScore -= points;
        if (awayScore < 0) awayScore = 0;
    }
    updateScoreDisplay();
    saveGameData();
}

// 清零分数
function clearScore(team) {
    if (team === 'home') {
        homeScore = 0;
    } else if (team === 'away') {
        awayScore = 0;
    }
    updateScoreDisplay();
    saveGameData();
    console.log(`${team === 'home' ? '主队' : '客队'}分数已清零`);
}

// 增加犯规次数
function addFoul(team) {
    if (team === 'home') {
        homeFouls++;
    } else if (team === 'away') {
        awayFouls++;
    }
    updateFoulsDisplay();
}

// 减少犯规次数
function subtractFoul(team) {
    if (team === 'home') {
        homeFouls--;
        if (homeFouls < 0) homeFouls = 0;
    } else if (team === 'away') {
        awayFouls--;
        if (awayFouls < 0) awayFouls = 0;
    }
    updateFoulsDisplay();
}

// 清零犯规次数
function clearFouls(team) {
    if (team === 'home') {
        homeFouls = 0;
    } else if (team === 'away') {
        awayFouls = 0;
    }
    updateFoulsDisplay();
    saveGameData();
    console.log(`${team === 'home' ? '主队' : '客队'}犯规次数已清零`);
}

// 上传队标
function uploadLogo(team) {
    const fileInput = document.getElementById(`${team}-logo-upload`);
    const logoImg = document.getElementById(`${team}-logo`);
    
    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            logoImg.src = e.target.result;
            // 保存队徽到localStorage
            window.configManager.set(`${team}Logo`, e.target.result);
        };
        
        reader.readAsDataURL(fileInput.files[0]);
    }
}

// 重置球队logo
function resetLogo(team) {
    const logoImg = document.getElementById(`${team}-logo`);
    const logoInput = document.getElementById(`${team}-logo-upload`);
    
    // 重置为默认图标
    logoImg.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'></path><path d='M2 17l10 5 10-5'></path><path d='M2 12l10 5 10-5'></path></svg>";
    
    // 清除文件输入框
    logoInput.value = '';
    
    // 从localStorage中移除
    window.configManager.set(`${team}Logo`, '');
}



// 重置球队信息
function resetTeamInfo(team) {
    // 直接显示确认对话框，不执行任何其他操作
    if (team === 'home') {
        if (!confirm('确定要重置主队信息吗？\n\n此操作将恢复默认设置，当前输入的信息将被清除。')) {
            return;
        }
    } else if (team === 'away') {
        if (!confirm('确定要重置客队信息吗？\n\n此操作将恢复默认设置，当前输入的信息将被清除。')) {
            return;
        }
    } else {
        if (!confirm('确定要重置所有球队信息吗？\n\n此操作将恢复所有默认设置，当前输入的信息将被清除。')) {
            return;
        }
    }
    
    const cm = window.configManager;
    
    // 只有在用户确认后才执行重置操作
    if (team === 'home') {
        // 重置主队信息
        document.getElementById('home-name').value = '主队';
        document.getElementById('home-english').value = 'HOME TEAM';
        
        // 重置主队队标
        const logo = document.getElementById('home-logo');
        const logoInput = document.getElementById('home-logo-upload');
        logo.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'></path><path d='M2 17l10 5 10-5'></path><path d='M2 12l10 5 10-5'></path></svg>";
        logoInput.value = '';
        cm.set('homeLogo', '');
        
        // 清除localStorage中的球队信息
        cm.set('homeName', '主队');
        cm.set('homeShort', 'HOME TEAM');
        
        // 更新显示
        updateTeamName('home');
        updateTeamShort('home');
        
        // 同步数据到显示端
        syncAllData();
        
        console.log('主队信息已重置并同步到显示端');
    } else if (team === 'away') {
        // 重置客队信息
        document.getElementById('away-name').value = '客队';
        document.getElementById('away-english').value = 'AWAY TEAM';
        
        // 重置客队队标
        const logo = document.getElementById('away-logo');
        const logoInput = document.getElementById('away-logo-upload');
        logo.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'></path><path d='M2 17l10 5 10-5'></path><path d='M2 12l10 5 10-5'></path></svg>";
        logoInput.value = '';
        cm.set('awayLogo', '');
        
        // 清除localStorage中的球队信息
        cm.set('awayName', '客队');
        cm.set('awayShort', 'AWAY TEAM');
        
        // 更新显示
        updateTeamName('away');
        updateTeamShort('away');
        
        // 同步数据到显示端
        syncAllData();
        
        console.log('客队信息已重置并同步到显示端');
    } else {
        // 重置所有球队信息
        // 重置主队信息
        document.getElementById('home-name').value = '主队';
        document.getElementById('home-english').value = 'HOME TEAM';
        // 重置主队队标
        const homeLogo = document.getElementById('home-logo');
        const homeLogoInput = document.getElementById('home-logo-upload');
        homeLogo.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'></path><path d='M2 17l10 5 10-5'></path><path d='M2 12l10 5 10-5'></path></svg>";
        homeLogoInput.value = '';
        cm.set('homeLogo', '');
        
        // 重置客队信息
        document.getElementById('away-name').value = '客队';
        document.getElementById('away-english').value = 'AWAY TEAM';
        // 重置客队队标
        const awayLogo = document.getElementById('away-logo');
        const awayLogoInput = document.getElementById('away-logo-upload');
        awayLogo.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'></path><path d='M2 17l10 5 10-5'></path><path d='M2 12l10 5 10-5'></path></svg>";
        awayLogoInput.value = '';
        cm.set('awayLogo', '');
        
        // 重置队标显示开关
        document.getElementById('show-logos').checked = true;
        cm.set('showLogos', 'true');
        
        // 清除localStorage中的球队信息
        cm.set('homeName', '主队');
        cm.set('homeShort', 'HOME TEAM');
        cm.set('awayName', '客队');
        cm.set('awayShort', 'AWAY TEAM');
        
        // 更新显示
        updateTeamName('home');
        updateTeamShort('home');
        updateTeamName('away');
        updateTeamShort('away');
        
        // 同步数据到显示端
        syncAllData();
        
        console.log('所有球队信息已重置并同步到显示端');
    }
    
    // 重新添加输入框的input事件监听器（先移除现有监听器）
    const homeNameInput = document.getElementById('home-name');
    const homeShortInput = document.getElementById('home-english');
    const awayNameInput = document.getElementById('away-name');
    const awayShortInput = document.getElementById('away-english');
    
    // 先移除所有现有监听器（使用事件委托避免重复添加）
    if (homeNameInput) {
        // 移除所有现有监听器
        const newHomeNameInput = homeNameInput.cloneNode(true);
        homeNameInput.parentNode.replaceChild(newHomeNameInput, homeNameInput);
        // 添加新监听器
        newHomeNameInput.addEventListener('input', function() {
            updateTeamName('home');
        });
    }
    
    if (homeShortInput) {
        // 移除所有现有监听器
        const newHomeShortInput = homeShortInput.cloneNode(true);
        homeShortInput.parentNode.replaceChild(newHomeShortInput, homeShortInput);
        // 添加新监听器
        newHomeShortInput.addEventListener('input', function() {
            updateTeamShort('home');
        });
    }
    
    if (awayNameInput) {
        // 移除所有现有监听器
        const newAwayNameInput = awayNameInput.cloneNode(true);
        awayNameInput.parentNode.replaceChild(newAwayNameInput, awayNameInput);
        // 添加新监听器
        newAwayNameInput.addEventListener('input', function() {
            updateTeamName('away');
        });
    }
    
    if (awayShortInput) {
        // 移除所有现有监听器
        const newAwayShortInput = awayShortInput.cloneNode(true);
        awayShortInput.parentNode.replaceChild(newAwayShortInput, awayShortInput);
        // 添加新监听器
        newAwayShortInput.addEventListener('input', function() {
            updateTeamShort('away');
        });
    }
}

// 切换队标显示
function toggleLogos() {
    const showLogos = document.getElementById('show-logos').checked;
    window.configManager.set('showLogos', showLogos.toString());
    console.log('队标显示已' + (showLogos ? '启用' : '禁用'));
    syncAllData();
}
// 更新球队名称显示
function updateTeamName(team) {
    const nameInput = document.getElementById(`${team}-name`);
    const nameDisplay = document.getElementById(`${team}-name-display`);
    const nameTop = document.getElementById(`${team}-name-top`);
    console.log(`updateTeamName called for ${team}, input value: ${nameInput.value}`);
    if (nameInput && nameDisplay) {
        nameDisplay.textContent = nameInput.value || '';
    }
    if (nameInput && nameTop) {
        nameTop.textContent = nameInput.value || '';
    }
    // 不立即保存到localStorage，等待用户点击确定
    console.log(`${team === 'home' ? '主队' : '客队'}名称已更新`);
}

// 更新球队简称显示
function updateTeamShort(team) {
    const shortInput = document.getElementById(`${team}-english`);
    console.log(`updateTeamShort called for ${team}, input value: ${shortInput.value}`);
    // 不立即保存到localStorage，等待用户点击确定
    console.log(`${team === 'home' ? '主队' : '客队'}简称已更新`);
}

// 确定球队信息
function confirmTeamInfo(team) {
    const cm = window.configManager;
    
    // 保存球队名称和简写到localStorage
    if (team === 'home') {
        const homeName = document.getElementById('home-name').value;
        const homeShort = document.getElementById('home-english').value;
        cm.set('homeName', homeName);
        cm.set('homeShort', homeShort);
        console.log('主队信息已保存到localStorage');
    } else if (team === 'away') {
        const awayName = document.getElementById('away-name').value;
        const awayShort = document.getElementById('away-english').value;
        cm.set('awayName', awayName);
        cm.set('awayShort', awayShort);
        console.log('客队信息已保存到localStorage');
    } else {
        // 保存所有球队信息
        const homeName = document.getElementById('home-name').value;
        const homeShort = document.getElementById('home-english').value;
        const awayName = document.getElementById('away-name').value;
        const awayShort = document.getElementById('away-english').value;
        cm.set('homeName', homeName);
        cm.set('homeShort', homeShort);
        cm.set('awayName', awayName);
        cm.set('awayShort', awayShort);
        console.log('所有球队信息已保存到localStorage');
    }
    
    // 同步所有数据
    syncAllData();
    
    if (team === 'home') {
        console.log('主队信息已确认并同步到显示端');
    } else if (team === 'away') {
        console.log('客队信息已确认并同步到显示端');
    } else {
        console.log('球队信息已确认并同步到显示端');
    }
}

// 上一阶段
function prevPhase() {
    const select = document.getElementById('game-phase');
    let currentIndex = phases.indexOf(select.value);
    if (currentIndex > 0) {
        currentIndex--;
        select.value = phases[currentIndex];
    }
}

// 下一阶段
function nextPhase() {
    const select = document.getElementById('game-phase');
    let currentIndex = phases.indexOf(select.value);
    if (currentIndex < phases.length - 1) {
        currentIndex++;
        select.value = phases[currentIndex];
    }
}

// 设置比赛阶段
function setPhase(phase) {
    // 更新所有阶段按钮的状态
    const phaseBtns = document.getElementsByClassName('phase-btn');
    for (let i = 0; i < phaseBtns.length; i++) {
        phaseBtns[i].className = phaseBtns[i].className.replace(' active', '');
    }
    
    // 激活当前阶段按钮
    event.currentTarget.className += ' active';
    
    // 保存比赛阶段到localStorage
    window.configManager.set('gamePhase', phase);
    syncAllData();
}

// 重置比分
function resetScore() {
    if (confirm('确定要重置比分吗？')) {
        homeScore = 0;
        awayScore = 0;
        homeFouls = 0;
        awayFouls = 0;
        isPaused = false;
        document.getElementById('pause-btn').textContent = '暂停';
        updateScoreDisplay();
        updateFoulsDisplay();
    }
}

// 切换暂停状态
function togglePause() {
    isPaused = !isPaused;
    const pauseBtn = document.getElementById('pause-btn');
    if (isPaused) {
        pauseBtn.textContent = '继续';
    } else {
        pauseBtn.textContent = '暂停';
    }
    // 保存暂停状态到localStorage
    window.configManager.set('isPaused', isPaused);

    // 直接更新gameData对象中的isPaused值
    const cm = window.configManager;
    const gameData = {
        homeScore: homeScore,
        awayScore: awayScore,
        homeFouls: homeFouls,
        awayFouls: awayFouls,
        isPaused: isPaused,
        gamePhase: cm.get('gamePhase', 'warmup'),
        homeName: document.getElementById('home-name').value || '主队',
        awayName: document.getElementById('away-name').value || '客队',
        homeShort: document.getElementById('home-english').value || 'HOME TEAM',
        awayShort: document.getElementById('away-english').value || 'AWAY TEAM',
        homeLogo: cm.get('homeLogo', ''),
        awayLogo: cm.get('awayLogo', ''),
        showLogos: cm.get('showLogos', 'false') === 'true',
        showScorebar: cm.get('showScorebar', 'true') !== 'false',
        scorebarEffect: cm.get('scorebarEffect', 'none'),
        scoreEffect: cm.get('scoreEffect', 'none'),
        scoreShadow: cm.get('scoreShadow', 'true') === 'true',
        shadowColor: cm.get('shadowColor', '#000000'),
        shadowIntensity: cm.get('shadowIntensity', '0.7'),
        language: cm.get('language', 'zh'),
        scorebarId: cm.currentScorebarId
    };
    // 保存到localStorage
    cm.set('gameData', JSON.stringify(gameData));
    // 通过Socket.io发送数据更新
    if (socket && socket.connected) {
        socket.emit('updateGameData', gameData);
    }
}

// 结束比赛
function endGame() {
    if (confirm('确定要结束比赛吗？')) {
        // 设置比赛阶段为gameover
        window.configManager.set('gamePhase', 'gameover');
        // 保存游戏数据
        saveGameData();
        console.log('比赛已结束');
    }
}

// 切换比分条显示/隐藏
function toggleScorebar() {
    const showScorebar = document.getElementById('show-scorebar').checked;
    window.configManager.set('showScorebar', showScorebar);
    console.log('比分条显示状态:', showScorebar);
    syncAllData();
}

// 更新比分条显示效果
function updateScorebarEffect() {
    const effect = document.getElementById('scorebar-effect').value;
    window.configManager.set('scorebarEffect', effect);
    console.log('比分条显示效果:', effect);
    syncAllData();
}

// 更新加分效果
function updateScoreEffect() {
    const effect = document.getElementById('score-effect').value;
    window.configManager.set('scoreEffect', effect);
    console.log('加分效果:', effect);
    syncAllData();
}

// 切换分数阴影
function toggleScoreShadow() {
    const showShadow = document.getElementById('score-shadow').checked;
    window.configManager.set('scoreShadow', showShadow);
    console.log('分数阴影状态:', showShadow);
    syncAllData();
}

// 更新阴影颜色
function updateShadowColor() {
    const color = document.getElementById('shadow-color').value;
    window.configManager.set('shadowColor', color);
    console.log('阴影颜色:', color);
    syncAllData();
}

// 更新阴影强度
function updateShadowIntensity() {
    const intensity = document.getElementById('shadow-intensity').value;
    document.getElementById('shadow-intensity-value').textContent = intensity;
    window.configManager.set('shadowIntensity', intensity);
    console.log('阴影强度:', intensity);
    syncAllData();
}

// 切换阶段显示语言
function changeLanguage() {
    const language = document.getElementById('language-select').value;
    window.configManager.set('language', language);
    console.log('阶段显示已切换为:', language);
    // 这里可以添加语言切换的具体逻辑
    syncAllData();
}

// 更新联赛名称
function updateLeagueName() {
    const leagueName = document.getElementById('league-name').value;
    window.configManager.set('leagueName', leagueName);
    console.log('联赛名称已更新为:', leagueName);
    syncAllData();
}

// 上传赛事Logo
function uploadLeagueLogo() {
    const fileInput = document.getElementById('league-logo-upload');
    const file = fileInput.files[0];
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const logoData = e.target.result;
            window.configManager.set('leagueLogo', logoData);
            
            // 更新预览
            document.getElementById('league-logo-img-preview').src = logoData;
            document.getElementById('league-logo-img-preview').style.display = 'block';
            document.getElementById('league-logo-placeholder').style.display = 'none';
            
            console.log('赛事Logo已上传');
            syncAllData();
        };
        reader.readAsDataURL(file);
    }
}

// 重置赛事Logo
function resetLeagueLogo() {
    window.configManager.set('leagueLogo', '');
    document.getElementById('league-logo-img-preview').src = '';
    document.getElementById('league-logo-img-preview').style.display = 'none';
    document.getElementById('league-logo-placeholder').style.display = 'block';
    document.getElementById('league-logo-upload').value = '';
    console.log('赛事Logo已重置');
    syncAllData();
}

// 更新联赛显示模式
function updateLeagueDisplayMode() {
    const mode = document.getElementById('league-display-mode').value;
    const showLogo = mode === 'logo';
    window.configManager.set('showLeagueLogo', showLogo.toString());
    console.log('联赛显示模式已切换为:', showLogo ? 'Logo' : '名称');
    syncAllData();
}

// 更新联赛区域显示/隐藏
function updateLeagueSectionVisibility() {
    const show = document.getElementById('show-league-section').checked;
    window.configManager.set('showLeagueSection', show.toString());
    console.log('联赛区域显示状态已切换为:', show ? '显示' : '隐藏');
    syncAllData();
}

// 更新颜色设置
function updateColors() {
    const cm = window.configManager;
    
    // 保存主队颜色设置
    const homeColorMode = document.getElementById('home-color-mode').value;
    const homeGradientDirection = document.getElementById('home-gradient-direction').value;
    const homeColor1 = document.getElementById('home-color1').value;
    const homeColor2 = document.getElementById('home-color2').value;
    
    cm.set('homeColorMode', homeColorMode);
    cm.set('homeGradientDirection', homeGradientDirection);
    cm.set('homeColor1', homeColor1);
    cm.set('homeColor2', homeColor2);
    
    // 保存客队颜色设置
    const awayColorMode = document.getElementById('away-color-mode').value;
    const awayGradientDirection = document.getElementById('away-gradient-direction').value;
    const awayColor1 = document.getElementById('away-color1').value;
    const awayColor2 = document.getElementById('away-color2').value;
    
    cm.set('awayColorMode', awayColorMode);
    cm.set('awayGradientDirection', awayGradientDirection);
    cm.set('awayColor1', awayColor1);
    cm.set('awayColor2', awayColor2);
    
    // 保存比分区域颜色设置
    const scoreColorMode = document.getElementById('score-color-mode').value;
    const scoreGradientDirection = document.getElementById('score-gradient-direction').value;
    const scoreColor1 = document.getElementById('score-color1').value;
    const scoreColor2 = document.getElementById('score-color2').value;
    
    cm.set('scoreColorMode', scoreColorMode);
    cm.set('scoreGradientDirection', scoreGradientDirection);
    cm.set('scoreColor1', scoreColor1);
    cm.set('scoreColor2', scoreColor2);
    
    // 保存阶段区域颜色设置
    const phaseColorMode = document.getElementById('phase-color-mode').value;
    const phaseGradientDirection = document.getElementById('phase-gradient-direction').value;
    const phaseColor1 = document.getElementById('phase-color1').value;
    const phaseColor2 = document.getElementById('phase-color2').value;
    
    cm.set('phaseColorMode', phaseColorMode);
    cm.set('phaseGradientDirection', phaseGradientDirection);
    cm.set('phaseColor1', phaseColor1);
    cm.set('phaseColor2', phaseColor2);
    
    console.log('颜色设置已更新');
    syncAllData();
}





// 更新犯规点数量
function updateFoulDotCount() {
    const count = document.getElementById('foul-dot-count').value;
    window.configManager.set('foulDotCount', count);
    
    // 发送更新到显示端
    if (socket) {
        socket.emit('updateFoulDotCount', { 
            count: parseInt(count),
            scorebarId: window.configManager.currentScorebarId 
        });
    }
    
    console.log('犯规点数量已更新为:', count);
}

// 恢复默认设置
function restoreDefaults() {
    if (confirm('确定要恢复所有设置到默认值吗？')) {
        // 恢复语言设置
        document.getElementById('language-select').value = 'zh';
        localStorage.setItem('language', 'zh');
        
        // 恢复队标显示
        document.getElementById('show-logos').checked = false;
        localStorage.setItem('showLogos', 'false');
        
        // 恢复比分条显示
        document.getElementById('show-scorebar').checked = true;
        localStorage.setItem('showScorebar', 'true');
        
        // 恢复显示效果
        document.getElementById('scorebar-effect').value = 'none';
        localStorage.setItem('scorebarEffect', 'none');
        
        // 恢复颜色设置
        document.getElementById('home-color-mode').value = 'gradient';
        document.getElementById('home-gradient-direction').value = '135';
        document.getElementById('home-color1').value = '#e63946';
        document.getElementById('home-color2').value = '#c1121f';
        document.getElementById('away-color-mode').value = 'gradient';
        document.getElementById('away-gradient-direction').value = '135';
        document.getElementById('away-color1').value = '#e63946';
        document.getElementById('away-color2').value = '#c1121f';
        document.getElementById('score-color-mode').value = 'gradient';
        document.getElementById('score-gradient-direction').value = '135';
        document.getElementById('score-color1').value = '#5a1a1a';
        document.getElementById('score-color2').value = '#3d1010';
        document.getElementById('phase-color-mode').value = 'gradient';
        document.getElementById('phase-gradient-direction').value = '135';
        document.getElementById('phase-color1').value = '#f8f9fa';
        document.getElementById('phase-color2').value = '#e9ecef';
        
        // 恢复犯规点数量
        document.getElementById('foul-dot-count').value = '4';
        localStorage.setItem('foulDotCount', '4');
        

        

        
        // 恢复加分效果
        document.getElementById('score-effect').value = 'none';
        localStorage.setItem('scoreEffect', 'none');
        
        // 恢复分数阴影
        document.getElementById('score-shadow').checked = true;
        localStorage.setItem('scoreShadow', 'true');
        
        // 恢复阴影颜色
        document.getElementById('shadow-color').value = '#000000';
        localStorage.setItem('shadowColor', '#000000');
        
        // 恢复阴影强度
        document.getElementById('shadow-intensity').value = '0.7';
        document.getElementById('shadow-intensity-value').textContent = '0.7';
        localStorage.setItem('shadowIntensity', '0.7');
        
        // 清除设置的localStorage数据
        localStorage.removeItem('homeColorMode');
        localStorage.removeItem('homeGradientDirection');
        localStorage.removeItem('homeColor1');
        localStorage.removeItem('homeColor2');
        localStorage.removeItem('awayColorMode');
        localStorage.removeItem('awayGradientDirection');
        localStorage.removeItem('awayColor1');
        localStorage.removeItem('awayColor2');
        localStorage.removeItem('scoreColorMode');
        localStorage.removeItem('scoreGradientDirection');
        localStorage.removeItem('scoreColor1');
        localStorage.removeItem('scoreColor2');
        localStorage.removeItem('phaseColorMode');
        localStorage.removeItem('phaseGradientDirection');
        localStorage.removeItem('phaseColor1');
        localStorage.removeItem('phaseColor2');
        localStorage.removeItem('fontSize');

        localStorage.removeItem('showScorebar');
        localStorage.removeItem('scorebarEffect');
        localStorage.removeItem('scoreEffect');
        localStorage.removeItem('scoreShadow');
        localStorage.removeItem('shadowColor');
        localStorage.removeItem('shadowIntensity');
        
        // 应用设置
        updateColors();
        updateFontSize();
        updateFoulDotSize();
        updateFoulDotColor();
        updateScorebarEffect();
        updateScoreEffect();
        toggleScoreShadow();
        updateShadowColor();
        updateShadowIntensity();
        
        console.log('所有设置已恢复为默认值');
    }
}

// 初始化显示
updateScoreDisplay();
updateFoulsDisplay();

// 初始化显示端地址
function initDisplayUrl() {
    // 检查是否在Electron环境中
    if (window.electronAPI) {
        console.log('检测到Electron环境');
        // 从Electron主进程获取服务器信息
        window.electronAPI.onServerInfo((serverInfo) => {
            console.log('收到服务器信息:', serverInfo);
            cachedServerInfo = serverInfo;
            // 显示局域网访问地址（带当前比分条参数）
            updateDisplayUrl();
        });
        
        // 监听显示端状态变化
        window.electronAPI.onDisplayStatusChanged((data) => {
            console.log('显示端状态变化:', data.connected);
            updateDisplayStatusUI(data.connected);
        });
    }
    // 非Electron环境在 updateDisplayUrl 中处理
}

// 复制显示端地址到剪贴板
function copyDisplayUrl() {
    const urlInput = document.getElementById('display-url');
    const url = urlInput.value;
    
    // 检查是否是提示信息而不是真实地址
    if (url.includes('请直接打开')) {
        alert('您当前是直接打开的本地文件！\n\n请直接在文件夹中找到 "display.html" 文件，用浏览器打开即可使用。');
        return;
    }
    
    urlInput.select();
    urlInput.setSelectionRange(0, 99999); // 兼容移动设备
    
    try {
        document.execCommand('copy');
        alert('显示端地址已复制到剪贴板');
    } catch (err) {
        console.error('复制失败:', err);
        alert('复制失败，请手动复制地址');
    }
}

// 显示桌面比分条
function showDesktopScorebar() {
    // 检查是否在Electron环境中
    if (window.electronAPI) {
        const currentId = window.configManager.currentScorebarId;
        const isNBL = currentId === 'scorebar2';
        
        // 打开新窗口显示比分条
        window.electronAPI.openScorebarWindow({
            scorebarId: currentId,
            isNBL: isNBL,
            width: 945,
            height: 93
        });
    } else {
        alert('桌面悬浮功能仅在桌面应用中可用');
    }
}

// 关闭桌面比分条
function closeDesktopScorebar() {
    // 检查是否在Electron环境中
    if (window.electronAPI) {
        window.electronAPI.closeScorebarWindow();
    } else {
        alert('桌面悬浮功能仅在桌面应用中可用');
    }
}

// 更新显示端状态UI
function updateDisplayStatusUI(connected) {
    const statusLight = document.getElementById('display-status-light');
    const statusText = document.getElementById('display-status-text');
    
    if (connected) {
        statusLight.classList.add('connected');
        statusText.textContent = '已连接';
    } else {
        statusLight.classList.remove('connected');
        statusText.textContent = '未连接';
    }
}

// 初始化Socket.io连接
function initSocketConnection() {
    try {
        // 检查是否在Electron环境中
        let serverUrl;
        if (window.electronAPI) {
            // Electron环境，连接到本地3000端口
            serverUrl = 'http://localhost:3000';
        } else {
            // 浏览器环境，使用当前访问的端口
            serverUrl = `${window.location.protocol}//${window.location.hostname}:${window.location.port}`;
        }
        
        console.log('Socket.io连接地址:', serverUrl);
        
        // 优化Socket.io连接配置
        socket = io(serverUrl, {
            reconnection: true,           // 启用自动重连
            reconnectionAttempts: 5,      // 重连尝试次数
            reconnectionDelay: 1000,      // 重连延迟（毫秒）
            reconnectionDelayMax: 5000,   // 最大重连延迟（毫秒）
            timeout: 20000,               // 连接超时时间（毫秒）
            transports: ['websocket', 'polling'], // 优先使用WebSocket，降级到轮询
            autoConnect: true             // 自动连接
        });
        
        socket.on('connect', () => {
            console.log('控制端已连接到服务器');
            // 注册为控制端
            socket.emit('registerClient', 'control');
            // 连接成功后更新状态
            updateDisplayStatusUI(true);
        });
        
        socket.on('disconnect', (reason) => {
            console.log('控制端与服务器断开连接，原因:', reason);
            updateDisplayStatusUI(false);
        });
        
        socket.on('displayStatusChanged', (data) => {
            console.log('显示端状态变化:', data.connected);
            updateDisplayStatusUI(data.connected);
        });
        
        socket.on('connect_error', (error) => {
            console.log('连接错误:', error);
            updateDisplayStatusUI(false);
        });
        
        socket.on('reconnect', (attemptNumber) => {
            console.log('控制端重新连接到服务器，尝试次数:', attemptNumber);
            updateDisplayStatusUI(true);
            // 重新注册为控制端
            socket.emit('registerClient', 'control');
            // 重新同步数据
            syncAllData();
        });
        
        socket.on('reconnect_attempt', (attemptNumber) => {
            console.log('控制端尝试重新连接，尝试次数:', attemptNumber);
        });
        
        socket.on('reconnect_error', (error) => {
            console.log('控制端重新连接错误:', error);
            updateDisplayStatusUI(false);
        });
        
        socket.on('reconnect_failed', () => {
            console.log('控制端重新连接失败');
            updateDisplayStatusUI(false);
        });
        
    } catch (error) {
        console.log('Socket.io初始化失败:', error);
        updateDisplayStatusUI(false);
    }
}

// 清空输入框
function clearInput(inputId) {
    const input = document.getElementById(inputId);
    if (input) {
        // 方法1: 直接设置value属性
        input.value = '';
        console.log('输入框已清空:', input.value);
        
        // 方法2: 使用setAttribute方法
        input.setAttribute('value', '');
        
        // 方法3: 触发input事件
        input.dispatchEvent(new Event('input'));
        
        // 方法4: 触发change事件
        input.dispatchEvent(new Event('change'));
        
        // 方法5: 强制重新渲染
        input.style.display = 'none';
        input.offsetHeight; // 触发重排
        input.style.display = '';
    }
}

// 页面加载完成后初始化
window.onload = function() {
    // 清理多余的比分条数据
    cleanupScorebars();
    
    // 初始化比分条选择器
    initScorebarSelector();
    // 加载当前比分条配置
    loadCurrentScorebarConfig();
    
    initDisplayUrl();
    updateDisplayUrl();
    // 为输入框添加input事件监听器
    const homeNameInput = document.getElementById('home-name');
    const homeShortInput = document.getElementById('home-english');
    const awayNameInput = document.getElementById('away-name');
    const awayShortInput = document.getElementById('away-english');
    
    if (homeNameInput) {
        homeNameInput.addEventListener('input', function() {
            updateTeamName('home');
        });
    }
    
    if (homeShortInput) {
        homeShortInput.addEventListener('input', function() {
            updateTeamShort('home');
        });
    }
    
    if (awayNameInput) {
        awayNameInput.addEventListener('input', function() {
            updateTeamName('away');
        });
    }
    
    if (awayShortInput) {
        awayShortInput.addEventListener('input', function() {
            updateTeamShort('away');
        });
    }
    
    // 使用事件委托为暂停按钮添加点击事件处理函数
    document.addEventListener('click', function(event) {
        if (event.target.id === 'pause-btn') {
            isPaused = !isPaused;
            const pauseBtn = event.target;
            if (isPaused) {
                pauseBtn.textContent = '继续';
            } else {
                pauseBtn.textContent = '暂停';
            }
            // 保存暂停状态到localStorage
            localStorage.setItem('isPaused', isPaused);
            // 直接更新gameData对象中的isPaused值
            const gameData = {
                homeScore: homeScore,
                awayScore: awayScore,
                homeFouls: homeFouls,
                awayFouls: awayFouls,
                isPaused: isPaused,
                gamePhase: localStorage.getItem('gamePhase') || 'warmup',
                homeName: document.getElementById('home-name').value || '主队',
                awayName: document.getElementById('away-name').value || '客队',
                homeShort: document.getElementById('home-english').value || 'HOME TEAM',
                awayShort: document.getElementById('away-english').value || 'AWAY TEAM',
                homeLogo: localStorage.getItem('homeLogo') || '',
                awayLogo: localStorage.getItem('awayLogo') || '',
                showLogos: localStorage.getItem('showLogos') === 'true',
                showScorebar: localStorage.getItem('showScorebar') !== 'false',
                scorebarEffect: localStorage.getItem('scorebarEffect') || 'none',
                scoreEffect: localStorage.getItem('scoreEffect') || 'none',
                scoreShadow: localStorage.getItem('scoreShadow') !== 'false',
                shadowColor: localStorage.getItem('shadowColor') || '#000000',
                shadowIntensity: localStorage.getItem('shadowIntensity') || '0.7',
                language: localStorage.getItem('language') || 'zh'
            };
            // 保存到localStorage
            localStorage.setItem('gameData', JSON.stringify(gameData));
            // 通过Socket.io发送数据更新
            if (socket && socket.connected) {
                socket.emit('updateGameData', gameData);
            }
        }
    });
    // 延迟一点初始化Socket.io，确保页面完全加载
    setTimeout(initSocketConnection, 500);
};