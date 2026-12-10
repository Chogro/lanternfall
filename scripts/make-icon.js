// Run with Electron (npm run icon): draws the game's own lantern icon, the same drawing the
// claude.ai version uses, and saves it as build/icon.png for the installer and the window.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const gameJs = fs.readFileSync(path.join(__dirname, '..', '..', 'Lanternfall', 'game.js'), 'utf8');
const start = gameJs.indexOf('function drawIcon(){');
const endMark = "return c.toDataURL('image/png');\n}";
const end = gameJs.indexOf(endMark, start);
if (start < 0 || end < 0) throw new Error('drawIcon() not found in game.js');
const src = gameJs.slice(start, end + endMark.length);

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL('data:text/html,<!DOCTYPE html><title>icon</title>');
  const url = await w.webContents.executeJavaScript(`const TAU=Math.PI*2;${src};drawIcon()`);
  const out = path.join(__dirname, '..', 'build', 'icon.png');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  console.log('Saved', out);
  app.quit();
});
