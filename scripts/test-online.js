// Development check (npx electron scripts/test-online.js): opens two game windows, hosts in one,
// joins from the other over the real online connection, starts a round and reports what each saw.
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const out = process.env.LF_OUT || path.join(__dirname, '..', 'dist', 'online-test');
ipcMain.handle('lf-version', () => 'test');
ipcMain.handle('lf-update-state', () => null);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mk = (x) => {
  const w = new BrowserWindow({ width: 900, height: 700, x, y: 40, show: false,
    // offscreen: the game loop keeps running at full speed without a window showing on screen
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false, offscreen: true } });
  w.loadFile(path.join(__dirname, '..', 'web', 'index.html'));
  return w;
};
const js = (w, code) => w.webContents.executeJavaScript(code);
const text = (w, sel) => js(w, `(document.querySelector(${JSON.stringify(sel)})||{}).textContent||''`);

app.whenReady().then(async () => {
  fs.mkdirSync(out, { recursive: true });
  const log = [];
  const A = mk(0), B = mk(920);
  try {
    await wait(3000);
    const fps = (w) => js(w, "new Promise(r=>{let n=0;const t=performance.now();const f=()=>{n++;if(performance.now()-t<1000)requestAnimationFrame(f);else r(n)};requestAnimationFrame(f)})");
    log.push(['frames per second', await fps(A), await fps(B)]);
    await js(A, "document.getElementById('oHost').click()");
    let code = '';
    for (let i = 0; i < 30 && !/[A-Z]{4}$/.test(code); i++) { await wait(300); code = await text(A, '#oCodeT'); }
    code = code.slice(-4);
    log.push(['host code', code]);
    await js(B, `document.getElementById('oCode').value=${JSON.stringify(code)};document.getElementById('oJoinB').click()`);
    const t0 = Date.now();
    let joined = false;
    for (let i = 0; i < 60 && !joined; i++) {
      await wait(500);
      joined = /Your friend/.test(await text(A, '#slots')) && /Your friend/.test(await text(B, '#slots'));
    }
    log.push(['connected', joined, `${((Date.now() - t0) / 1000).toFixed(1)}s`]);
    if (joined) {
      const slotTxt = (w) => js(w, "[...document.querySelectorAll('#slots .slot')].map(s=>s.className+' | '+((s.querySelector('.rdy,.rs')||{}).textContent||''))");
      log.push(['before', await slotTxt(A), await slotTxt(B)]);
      await js(B, "document.querySelector('.slot.p2 .rdy').click()");
      await wait(1000);
      log.push(['after friend ready', await slotTxt(A), await slotTxt(B)]);
      await js(A, "document.querySelector('.slot.p1 .rdy').click()");
      await wait(1000);
      log.push(['after host ready', await slotTxt(A), await slotTxt(B)]);
      await wait(4000);
      log.push(['host title hidden', await js(A, "document.getElementById('title').hidden")]);
      log.push(['friend title hidden', await js(B, "document.getElementById('title').hidden")]);
      // the friend moves right for a second
      await js(B, "dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',bubbles:true}))");
      await wait(1000);
      await js(B, "dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',bubbles:true}))");
      await wait(1500);
      // where each screen thinks the two heroes are, and how many foes it shows
      const heroes = "(()=>{const c=document.getElementById('cv');return {hud:(document.querySelector('.hud')||{}).innerText||'',canvas:c.width+'x'+c.height}})()";
      log.push(['host view', await js(A, heroes)], ['friend view', await js(B, heroes)]);
      log.push(['host status', await text(A, '#tStatus')], ['friend paused', await js(B, "!document.getElementById('pause').hidden")]);
    } else {
      log.push(['host status', await text(A, '#oMsg')], ['friend status', await text(B, '#oMsg')]);
    }
    fs.writeFileSync(path.join(out, 'host.png'), (await A.webContents.capturePage()).toPNG());
    fs.writeFileSync(path.join(out, 'friend.png'), (await B.webContents.capturePage()).toPNG());
  } catch (e) {
    log.push(['error', String(e && e.stack || e)]);
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(log, null, 1));
  console.log(JSON.stringify(log));
  app.quit();
});
