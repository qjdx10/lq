const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    getServerInfo: () => ipcRenderer.invoke('getServerInfo'),
    onServerInfo: (callback) => ipcRenderer.on('serverInfo', (event, data) => callback(data)),
    onDisplayStatusChanged: (callback) => ipcRenderer.on('displayStatusChanged', (event, data) => callback(data)),
    openScorebarWindow: (options) => ipcRenderer.invoke('openScorebarWindow', options),
    closeScorebarWindow: () => ipcRenderer.invoke('closeScorebarWindow')
});
