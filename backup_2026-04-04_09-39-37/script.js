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

// Socket.io 连接
let socket = null;

// 比赛阶段选项
const phases = ['warmup', '1st', '2nd', 'halftime', '3rd', '4th', 'overtime'];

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
        // 保存比赛数据
        const gameData = {
            homeScore: homeScore,
            awayScore: awayScore,
            homeFouls: homeFouls,
            awayFouls: awayFouls,
            isPaused: isPaused,
            gamePhase: localStorage.getItem('gamePhase') || 'warmup',
            // 球队信息
            homeName: document.getElementById('home-name').value || '主队',
            awayName: document.getElementById('away-name').value || '客队',
            homeShort: document.getElementById('home-english').value || 'HOME TEAM',
            awayShort: document.getElementById('away-english').value || 'AWAY TEAM',
            homeLogo: localStorage.getItem('homeLogo') || '',
            awayLogo: localStorage.getItem('awayLogo') || '',
            // 显示设置
            showLogos: localStorage.getItem('showLogos') === 'true',
            showScorebar: localStorage.getItem('showScorebar') !== 'false',
            scorebarEffect: localStorage.getItem('scorebarEffect') || 'none',
            scoreEffect: localStorage.getItem('scoreEffect') || 'none',
            scoreShadow: localStorage.getItem('scoreShadow') !== 'false',
            shadowColor: localStorage.getItem('shadowColor') || '#000000',
            shadowIntensity: localStorage.getItem('shadowIntensity') || '0.7',
            language: localStorage.getItem('language') || 'zh',
            // 颜色设置
            homeColorMode: localStorage.getItem('homeColorMode') || 'gradient',
            homeGradientDirection: localStorage.getItem('homeGradientDirection') || '135',
            homeColor1: localStorage.getItem('homeColor1') || '#e63946',
            homeColor2: localStorage.getItem('homeColor2') || '#c1121f',
            awayColorMode: localStorage.getItem('awayColorMode') || 'gradient',
            awayGradientDirection: localStorage.getItem('awayGradientDirection') || '135',
            awayColor1: localStorage.getItem('awayColor1') || '#e63946',
            awayColor2: localStorage.getItem('awayColor2') || '#c1121f',
            scoreColorMode: localStorage.getItem('scoreColorMode') || 'gradient',
            scoreGradientDirection: localStorage.getItem('scoreGradientDirection') || '135',
            scoreColor1: localStorage.getItem('scoreColor1') || '#5a1a1a',
            scoreColor2: localStorage.getItem('scoreColor2') || '#3d1010',
            phaseColorMode: localStorage.getItem('phaseColorMode') || 'gradient',
            phaseGradientDirection: localStorage.getItem('phaseGradientDirection') || '135',
            phaseColor1: localStorage.getItem('phaseColor1') || '#f8f9fa',
            phaseColor2: localStorage.getItem('phaseColor2') || '#e9ecef',
            // 尺寸设置


            // 加分效果信息
            lastScoreEffect: scoreEffectData?.effect || null,
            lastScoreTeam: scoreEffectData?.team || null
        };
        
        // 保存到localStorage，作为备份
        localStorage.setItem('gameData', JSON.stringify(gameData));
        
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
            const backupData = {
                homeScore: homeScore,
                awayScore: awayScore,
                homeFouls: homeFouls,
                awayFouls: awayFouls,
                isPaused: isPaused,
                gamePhase: localStorage.getItem('gamePhase') || 'warmup',
                homeName: document.getElementById('home-name').value || '主队',
                awayName: document.getElementById('away-name').value || '客队',
                homeShort: document.getElementById('home-english').value || 'HOME TEAM',
                awayShort: document.getElementById('away-english').value || 'AWAY TEAM'
            };
            localStorage.setItem('gameData', JSON.stringify(backupData));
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
            localStorage.setItem(`${team}Logo`, e.target.result);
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
    localStorage.removeItem(`${team}Logo`);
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
        localStorage.removeItem('homeLogo');
        
        // 清除localStorage中的球队信息
        localStorage.removeItem('homeName');
        localStorage.removeItem('homeShort');
        
        // 更新显示
        updateTeamName('home');
        updateTeamShort('home');
        
        // 保存重置后的信息到localStorage
        localStorage.setItem('homeName', '主队');
        localStorage.setItem('homeShort', 'HOME TEAM');
        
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
        localStorage.removeItem('awayLogo');
        
        // 清除localStorage中的球队信息
        localStorage.removeItem('awayName');
        localStorage.removeItem('awayShort');
        
        // 更新显示
        updateTeamName('away');
        updateTeamShort('away');
        
        // 保存重置后的信息到localStorage
        localStorage.setItem('awayName', '客队');
        localStorage.setItem('awayShort', 'AWAY TEAM');
        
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
        localStorage.removeItem('homeLogo');
        
        // 重置客队信息
        document.getElementById('away-name').value = '客队';
        document.getElementById('away-english').value = 'AWAY TEAM';
        // 重置客队队标
        const awayLogo = document.getElementById('away-logo');
        const awayLogoInput = document.getElementById('away-logo-upload');
        awayLogo.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='M12 2L2 7l10 5 10-5-10-5z'></path><path d='M2 17l10 5 10-5'></path><path d='M2 12l10 5 10-5'></path></svg>";
        awayLogoInput.value = '';
        localStorage.removeItem('awayLogo');
        
        // 重置队标显示开关
        document.getElementById('show-logos').checked = true;
        localStorage.setItem('showLogos', 'true');
        
        // 清除localStorage中的球队信息
        localStorage.removeItem('homeName');
        localStorage.removeItem('homeShort');
        localStorage.removeItem('awayName');
        localStorage.removeItem('awayShort');
        
        // 更新显示
        updateTeamName('home');
        updateTeamShort('home');
        updateTeamName('away');
        updateTeamShort('away');
        
        // 保存重置后的信息到localStorage
        localStorage.setItem('homeName', '主队');
        localStorage.setItem('homeShort', 'HOME TEAM');
        localStorage.setItem('awayName', '客队');
        localStorage.setItem('awayShort', 'AWAY TEAM');
        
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
    localStorage.setItem('showLogos', showLogos.toString());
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
    // 保存球队名称和简写到localStorage
    if (team === 'home') {
        const homeName = document.getElementById('home-name').value;
        const homeShort = document.getElementById('home-english').value;
        localStorage.setItem('homeName', homeName);
        localStorage.setItem('homeShort', homeShort);
        console.log('主队信息已保存到localStorage');
    } else if (team === 'away') {
        const awayName = document.getElementById('away-name').value;
        const awayShort = document.getElementById('away-english').value;
        localStorage.setItem('awayName', awayName);
        localStorage.setItem('awayShort', awayShort);
        console.log('客队信息已保存到localStorage');
    } else {
        // 保存所有球队信息
        const homeName = document.getElementById('home-name').value;
        const homeShort = document.getElementById('home-english').value;
        const awayName = document.getElementById('away-name').value;
        const awayShort = document.getElementById('away-english').value;
        localStorage.setItem('homeName', homeName);
        localStorage.setItem('homeShort', homeShort);
        localStorage.setItem('awayName', awayName);
        localStorage.setItem('awayShort', awayShort);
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
    localStorage.setItem('gamePhase', phase);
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

// 结束比赛
function endGame() {
    if (confirm('确定要结束比赛吗？')) {
        // 设置比赛阶段为gameover
        localStorage.setItem('gamePhase', 'gameover');
        // 保存游戏数据
        saveGameData();
        console.log('比赛已结束');
    }
}

// 切换比分条显示/隐藏
function toggleScorebar() {
    const showScorebar = document.getElementById('show-scorebar').checked;
    localStorage.setItem('showScorebar', showScorebar);
    console.log('比分条显示状态:', showScorebar);
    syncAllData();
}

// 更新比分条显示效果
function updateScorebarEffect() {
    const effect = document.getElementById('scorebar-effect').value;
    localStorage.setItem('scorebarEffect', effect);
    console.log('比分条显示效果:', effect);
    syncAllData();
}

// 更新加分效果
function updateScoreEffect() {
    const effect = document.getElementById('score-effect').value;
    localStorage.setItem('scoreEffect', effect);
    console.log('加分效果:', effect);
    syncAllData();
}

// 切换分数阴影
function toggleScoreShadow() {
    const showShadow = document.getElementById('score-shadow').checked;
    localStorage.setItem('scoreShadow', showShadow);
    console.log('分数阴影状态:', showShadow);
    syncAllData();
}

// 更新阴影颜色
function updateShadowColor() {
    const color = document.getElementById('shadow-color').value;
    localStorage.setItem('shadowColor', color);
    console.log('阴影颜色:', color);
    syncAllData();
}

// 更新阴影强度
function updateShadowIntensity() {
    const intensity = document.getElementById('shadow-intensity').value;
    document.getElementById('shadow-intensity-value').textContent = intensity;
    localStorage.setItem('shadowIntensity', intensity);
    console.log('阴影强度:', intensity);
    syncAllData();
}

// 切换阶段显示语言
function changeLanguage() {
    const language = document.getElementById('language-select').value;
    localStorage.setItem('language', language);
    console.log('阶段显示已切换为:', language);
    // 这里可以添加语言切换的具体逻辑
    syncAllData();
}

// 更新颜色设置
function updateColors() {
    // 保存主队颜色设置
    const homeColorMode = document.getElementById('home-color-mode').value;
    const homeGradientDirection = document.getElementById('home-gradient-direction').value;
    const homeColor1 = document.getElementById('home-color1').value;
    const homeColor2 = document.getElementById('home-color2').value;
    
    localStorage.setItem('homeColorMode', homeColorMode);
    localStorage.setItem('homeGradientDirection', homeGradientDirection);
    localStorage.setItem('homeColor1', homeColor1);
    localStorage.setItem('homeColor2', homeColor2);
    
    // 保存客队颜色设置
    const awayColorMode = document.getElementById('away-color-mode').value;
    const awayGradientDirection = document.getElementById('away-gradient-direction').value;
    const awayColor1 = document.getElementById('away-color1').value;
    const awayColor2 = document.getElementById('away-color2').value;
    
    localStorage.setItem('awayColorMode', awayColorMode);
    localStorage.setItem('awayGradientDirection', awayGradientDirection);
    localStorage.setItem('awayColor1', awayColor1);
    localStorage.setItem('awayColor2', awayColor2);
    
    // 保存比分区域颜色设置
    const scoreColorMode = document.getElementById('score-color-mode').value;
    const scoreGradientDirection = document.getElementById('score-gradient-direction').value;
    const scoreColor1 = document.getElementById('score-color1').value;
    const scoreColor2 = document.getElementById('score-color2').value;
    
    localStorage.setItem('scoreColorMode', scoreColorMode);
    localStorage.setItem('scoreGradientDirection', scoreGradientDirection);
    localStorage.setItem('scoreColor1', scoreColor1);
    localStorage.setItem('scoreColor2', scoreColor2);
    
    // 保存阶段区域颜色设置
    const phaseColorMode = document.getElementById('phase-color-mode').value;
    const phaseGradientDirection = document.getElementById('phase-gradient-direction').value;
    const phaseColor1 = document.getElementById('phase-color1').value;
    const phaseColor2 = document.getElementById('phase-color2').value;
    
    localStorage.setItem('phaseColorMode', phaseColorMode);
    localStorage.setItem('phaseGradientDirection', phaseGradientDirection);
    localStorage.setItem('phaseColor1', phaseColor1);
    localStorage.setItem('phaseColor2', phaseColor2);
    
    console.log('颜色设置已更新');
    syncAllData();
}





// 更新犯规点数量
function updateFoulDotCount() {
    const count = document.getElementById('foul-dot-count').value;
    localStorage.setItem('foulDotCount', count);
    
    // 发送更新到显示端
    if (socket) {
        socket.emit('updateFoulDotCount', { count: parseInt(count) });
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
            // 显示局域网访问地址
            document.getElementById('display-url').value = serverInfo.displayUrl;
        });
        
        // 监听显示端状态变化
        window.electronAPI.onDisplayStatusChanged((data) => {
            console.log('显示端状态变化:', data.connected);
            updateDisplayStatusUI(data.connected);
        });
    } else {
        // 获取当前页面的URL信息
        const currentUrl = window.location.href;
        const url = new URL(currentUrl);
        
        // 检查是否是本地文件协议
        if (url.protocol === 'file:') {
            // 如果是本地文件，使用相对路径提示
            const displayUrl = '请直接打开 display.html 文件';
            document.getElementById('display-url').value = displayUrl;
            
            console.log('检测到本地文件访问，请直接打开display.html');
        } else {
            // 使用当前访问的端口构建显示端地址
            const displayUrl = `${url.protocol}//${url.hostname}:${url.port}/display.html`;
            document.getElementById('display-url').value = displayUrl;
            
            console.log('显示端地址:', displayUrl);
        }
    }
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
    initDisplayUrl();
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