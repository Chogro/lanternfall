// Lanternfall desktop: a window around the game, plus automatic updates from GitHub releases.
const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;
let updateState = null; // last update event, so a page that loads late still hears it

// One copy at a time: opening the game again brings the open window forward.
if (!process.env.LF_MULTI && !app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => {
  if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.focus(); }
});

// The window comes back where and how big it was.
const boundsFile = () => path.join(app.getPath('userData'), 'window.json');
function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(boundsFile(), 'utf8'));
    if (b && b.width >= 720 && b.height >= 540) return b;
  } catch (e) {}
  return null;
}
function saveBounds() {
  if (!win || win.isDestroyed()) return;
  try {
    const b = { ...win.getNormalBounds(), max: win.isMaximized(), full: win.isFullScreen() };
    fs.writeFileSync(boundsFile(), JSON.stringify(b));
  } catch (e) {}
}

function createWindow() {
  const b = loadBounds();
  win = new BrowserWindow({
    width: b ? b.width : 1280,
    height: b ? b.height : 820,
    ...(b && Number.isFinite(b.x) ? { x: b.x, y: b.y } : {}),
    minWidth: 720,
    minHeight: 540,
    backgroundColor: '#0b1c17',
    title: 'Lanternfall',
    icon: path.join(__dirname, 'web', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // the host's game keeps running at full speed while its window is behind another one
      backgroundThrottling: false,
    },
  });
  if (b && b.max) win.maximize();
  if (b && b.full) win.setFullScreen(true);
  win.on('close', saveBounds);
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'web', 'index.html'));

  // Links open in the browser; the game window never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) e.preventDefault();
  });
  // F11 toggles full screen.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });

  // Development check: LF_SHOT=<file.png> saves a picture of the window and quits.
  if (process.env.LF_SHOT) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(process.env.LF_SHOT, img.toPNG());
        app.quit();
      }, Number(process.env.LF_SHOT_DELAY || 4000));
    });
  }
}

function setupUpdates() {
  if (!app.isPackaged) return;
  let autoUpdater;
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch (e) {
    return;
  }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  const send = (type, info) => {
    updateState = { type, version: info && info.version };
    if (win && !win.isDestroyed()) win.webContents.send('lf-update', updateState);
  };
  autoUpdater.on('update-available', (info) => send('available', info));
  autoUpdater.on('update-downloaded', (info) => send('ready', info));
  autoUpdater.on('error', () => {});
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, 30 * 60 * 1000);
  ipcMain.on('lf-restart', () => autoUpdater.quitAndInstall());
}

ipcMain.handle('lf-update-state', () => updateState);
ipcMain.handle('lf-version', () => app.getVersion());
ipcMain.on('lf-fullscreen', () => { if (win && !win.isDestroyed()) win.setFullScreen(!win.isFullScreen()); });
ipcMain.on('lf-quit', () => app.quit());

app.whenReady().then(() => {
  createWindow();
  setupUpdates();
});
app.on('window-all-closed', () => app.quit());
