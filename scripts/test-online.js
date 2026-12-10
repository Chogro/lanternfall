// Development check (npx electron scripts/test-online.js): opens four game windows, hosts in one and
// joins from the other three over the real online connection, plays a round and reports what each saw.
// Then one friend drops out, to check that an AI keeps their hero going.
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const out = process.env.LF_OUT || path.join(__dirname, '..', 'dist', 'online-test');
ipcMain.handle('lf-version', () => 'test');
ipcMain.handle('lf-update-state', () => null);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mk = (i) => {
  const w = new BrowserWindow({ width: 1000, height: 700, show: false,
    // offscreen: the game loop keeps running at full speed without a window showing on screen
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, sandbox: true,
      backgroundThrottling: false, offscreen: true, partition: 'lftest' + i } });
  w.loadFile(path.join(__dirname, '..', 'web', 'index.html'), { query: { lftest: '1' } });
  return w;
};
const js = (w, code) => w.webContents.executeJavaScript(code);
const text = (w, sel) => js(w, `(document.querySelector(${JSON.stringify(sel)})||{}).textContent||''`);
const view = (w) => js(w, `(()=>{const S=__lf.S;return {mode:S.mode,online:S.online,wave:S.wave,t:Math.round(S.t),kills:S.kills,foes:S.foes.length,heroes:S.players.map(p=>p.cls+(p.lost?'(AI)':'')).join(' '),me:(()=>{const N=__lf.NET,m=S.players.find(p=>p.slot===(N&&N.role==='guest'?N.slot:0));return m?[Math.round(m.x),Math.round(m.y)]:null})(),cam:(()=>{const c=Object.values(S.cams||{})[0];return c?[Math.round(c.x),Math.round(c.y)]:null})(),pres:__lf.NET&&__lf.NET.role==='host'?JSON.stringify(__lf.NET.pres).length:undefined,areas:__lf.NET&&__lf.NET.role==='host'&&__lf.NET.pres.s&&__lf.NET.pres.s.r?__lf.NET.pres.s.r.length:undefined}})()`);

app.whenReady().then(async () => {
  fs.mkdirSync(out, { recursive: true });
  const log = [];
  const W = [0, 1, 2, 3].map(mk);
  try {
    await wait(3500);
    await js(W[0], "document.getElementById('oHost').click()");
    let code = '';
    for (let i = 0; i < 40 && !/[A-Z]{4}$/.test(code); i++) { await wait(300); code = await text(W[0], '#oCodeT'); }
    code = code.slice(-4);
    log.push(['host code', code]);
    const t0 = Date.now();
    for (let i = 1; i < 4; i++) {
      await js(W[i], `document.getElementById('oCode').value=${JSON.stringify(code)};document.getElementById('oJoinB').click()`);
      await wait(400);
    }
    let n = 0;
    for (let i = 0; i < 90 && n < 4; i++) { await wait(500); n = await js(W[0], "document.querySelectorAll('#slots .slot:not(.empty)').length"); }
    log.push(['players in the host lobby', n, `${((Date.now() - t0) / 1000).toFixed(1)}s`]);
    if (n === 4) {
      // each friend picks a different hero and readies up, then the host
      for (let i = 1; i < 4; i++) {
        await js(W[i], `(()=>{const s=[...document.querySelectorAll('#slots .slot')].find(s=>/You, player/.test(s.textContent));
          const g=s.querySelectorAll('.mini')[${[0, 4, 6, 9][i]}];if(g)g.click()})()`);
        await wait(300);
        await js(W[i], `[...document.querySelectorAll('#slots .slot')].find(s=>/You, player/.test(s.textContent)).querySelector('.rdy').click()`);
      }
      await wait(1500);
      await js(W[0], "document.querySelector('.slot.p1 .rdy').click()");
      let shop = 0;
      for (let i = 0; i < 30 && shop < 4; i++) { await wait(500); shop = (await Promise.all(W.map((w) => js(w, "!document.getElementById('shop').hidden")))).filter(Boolean).length; }
      log.push(['opening shop on all four', shop === 4]);
      for (const w of W) await js(w, "(document.querySelector('#shReady button')||{click(){}}).click()");
      await wait(2500);
      // the friends walk about for a few seconds
      for (let i = 1; i < 4; i++) await js(W[i], `dispatchEvent(new KeyboardEvent('keydown',{code:'${['KeyD', 'KeyA', 'KeyW', 'KeyS'][i]}',bubbles:true}))`);
      await wait(5000);
      for (let i = 1; i < 4; i++) await js(W[i], `dispatchEvent(new KeyboardEvent('keyup',{code:'${['KeyD', 'KeyA', 'KeyW', 'KeyS'][i]}',bubbles:true}))`);
      await wait(5000);
      log.push(['views after 10 seconds of play', ...(await Promise.all(W.map(view)))]);
      fs.writeFileSync(path.join(out, 'host.png'), (await W[0].webContents.capturePage()).toPNG());
      fs.writeFileSync(path.join(out, 'friend.png'), (await W[2].webContents.capturePage()).toPNG());
      // player 4 drops out
      W[3].destroy();
      await wait(9000);
      log.push(['host after player 4 dropped', await view(W[0])]);
    } else {
      log.push(['status', ...(await Promise.all(W.map((w) => text(w, '#oMsg'))))]);
    }
  } catch (e) {
    log.push(['error', String(e && e.stack || e)]);
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(log, null, 1));
  console.log(JSON.stringify(log, null, 1));
  app.quit();
});
