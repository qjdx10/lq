class ScoreboardConfigManager {
    constructor() {
        this.currentScorebarId = this.getCurrentScorebarId();
        this.scorebars = this.loadScorebarsList();
    }

    getCurrentScorebarId() {
        return localStorage.getItem('currentScorebarId') || 'scorebar1';
    }

    setCurrentScorebarId(id) {
        localStorage.setItem('currentScorebarId', id);
        this.currentScorebarId = id;
    }

    loadScorebarsList() {
        const list = localStorage.getItem('scorebarsList');
        if (list) {
            return JSON.parse(list);
        }
        return ['scorebar1'];
    }

    saveScorebarsList() {
        localStorage.setItem('scorebarsList', JSON.stringify(this.scorebars));
    }

    addScorebar(id) {
        if (!this.scorebars.includes(id)) {
            this.scorebars.push(id);
            this.saveScorebarsList();
            return true;
        }
        return false;
    }

    removeScorebar(id) {
        if (id === 'scorebar1') {
            return false;
        }
        const index = this.scorebars.indexOf(id);
        if (index > -1) {
            this.scorebars.splice(index, 1);
            this.saveScorebarsList();
            this.clearScorebarConfig(id);
            if (this.currentScorebarId === id) {
                this.setCurrentScorebarId('scorebar1');
            }
            return true;
        }
        return false;
    }

    getConfigKey(key) {
        return `${this.currentScorebarId}_${key}`;
    }

    get(key, defaultValue) {
        const fullKey = this.getConfigKey(key);
        const value = localStorage.getItem(fullKey);
        return value !== null ? value : defaultValue;
    }

    set(key, value) {
        const fullKey = this.getConfigKey(key);
        localStorage.setItem(fullKey, value);
    }

    clearScorebarConfig(id) {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(id + '_')) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
    }

    getAllConfig() {
        const config = {};
        const prefix = this.currentScorebarId + '_';
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(prefix)) {
                const configKey = key.substring(prefix.length);
                config[configKey] = localStorage.getItem(key);
            }
        }
        
        return config;
    }

    setAllConfig(config) {
        Object.keys(config).forEach(key => {
            this.set(key, config[key]);
        });
    }

    copyConfig(fromId, toId) {
        const fromPrefix = fromId + '_';
        const toPrefix = toId + '_';
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(fromPrefix)) {
                const configKey = key.substring(fromPrefix.length);
                const value = localStorage.getItem(key);
                localStorage.setItem(toPrefix + configKey, value);
            }
        }
    }

    exportConfig(id) {
        const config = {};
        const prefix = id + '_';
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(prefix)) {
                const configKey = key.substring(prefix.length);
                config[configKey] = localStorage.getItem(key);
            }
        }
        
        return JSON.stringify(config, null, 2);
    }

    importConfig(id, jsonString) {
        try {
            const config = JSON.parse(jsonString);
            const prefix = id + '_';
            
            Object.keys(config).forEach(key => {
                localStorage.setItem(prefix + key, config[key]);
            });
            
            return true;
        } catch (e) {
            console.error('导入配置失败:', e);
            return false;
        }
    }
}

window.configManager = new ScoreboardConfigManager();
