// Gives the game page a small, safe window onto the desktop app: its version and update news.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lfDesktop', {
  getVersion: () => ipcRenderer.invoke('lf-version'),
  onUpdate: (cb) => {
    ipcRenderer.on('lf-update', (_e, state) => cb(state));
    ipcRenderer.invoke('lf-update-state').then((state) => { if (state) cb(state); });
  },
  restart: () => ipcRenderer.send('lf-restart'),
  toggleFullScreen: () => ipcRenderer.send('lf-fullscreen'),
  quit: () => ipcRenderer.send('lf-quit'),
});
