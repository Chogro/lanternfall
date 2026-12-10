/* Online play for the standalone Lanternfall app.
   The game talks to a "room": each player publishes a small presence object and reads everyone else's.
   On claude.ai that room is Claude's own; here the same calls run over direct peer-to-peer links
   (WebRTC through PeerJS). PeerJS's free public server only introduces the computers; the game itself
   then flows directly between them.

   The host claims the room's name ("lanternfall-net-lf-abcd") and accepts up to MAXC friends. Each friend
   connects only to the host, which is all the game needs: the host runs the game and every friend reads
   the host's presence, while the host reads each friend's. */
(function () {
  if (window.claude) return;
  const PREFIX = 'lanternfall-net-';
  const SEND_MS = 33, KEEP_MS = 1000, DROP_MS = 4000, MAXC = 6;
  const ME = Math.random().toString(36).slice(2, 10);

  function makeRoom(name, networked, anchor) {
    const st = { my: {}, links: new Map(), snap: Object.freeze([]), subs: new Set(), peer: null,
      dirty: false, lastSent: 0, closed: false, anchor: !!anchor, timer: 0, tries: 0 };
    const rebuild = () => {
      const arr = [Object.freeze({ peer: ME, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false,
        presence: Object.freeze({ ...st.my }), updatedAt: Date.now() })];
      for (const [id, l] of st.links) if (l.pres) arr.push(Object.freeze({ peer: id, by: null, isMe: false, sameTab: false,
        kind: 'viewer', guest: false, presence: l.pres, updatedAt: l.at }));
      st.snap = Object.freeze(arr);
      for (const f of st.subs) { try { f({ peers: st.snap, joined: [], left: [], updated: [] }); } catch (e) {} }
    };
    rebuild();
    const api = {
      name,
      presence(patch) {
        for (const k in patch) { if (patch[k] === null) delete st.my[k]; else st.my[k] = patch[k]; }
        st.dirty = true; rebuild(); return Promise.resolve();
      },
      peers() { return st.snap; },
      onPeers(fn) { st.subs.add(fn); return () => st.subs.delete(fn); },
      connected() { for (const l of st.links.values()) if (l.conn.open) return true; return false; },
      onConnection() { return () => {}; },
      emit() { return Promise.resolve(); },
      on() { return () => {}; },
      join(n, o) { return Promise.resolve(makeRoom(n, true, o && o.anchor)); },
      leave() {
        st.closed = true; clearInterval(st.timer);
        for (const l of st.links.values()) { try { l.conn.close(); } catch (e) {} }
        try { if (st.peer) st.peer.destroy(); } catch (e) {}
        st.links.clear(); rebuild();
        return Promise.resolve();
      },
    };
    if (networked) connect(st, name, rebuild);
    return api;
  }

  function connect(st, name, rebuild) {
    if (typeof Peer !== 'function') return;
    const id = PREFIX + String(name).toLowerCase().replace(/[^a-z0-9-]/g, '');
    const attach = (conn) => {
      if (st.closed) { try { conn.close(); } catch (e) {} return; }
      if (st.anchor && st.links.size >= MAXC) { try { conn.close(); } catch (e) {} return; }
      const key = conn.peer || conn.connectionId;
      const old = st.links.get(key); if (old && old.conn !== conn) { try { old.conn.close(); } catch (e) {} }
      const l = { conn, pres: null, at: 0 }; st.links.set(key, l);
      conn.on('open', () => { st.dirty = true; });
      conn.on('data', (d) => {
        try {
          const o = typeof d === 'string' ? JSON.parse(d) : null;
          if (o && typeof o === 'object' && !Array.isArray(o)) { l.pres = Object.freeze(o); l.at = Date.now(); rebuild(); }
        } catch (e) {}
      });
      conn.on('close', () => {
        if (st.links.get(key) !== l) return;
        st.links.delete(key); rebuild();
        if (!st.closed && !st.anchor) setTimeout(reach, 1200);
      });
      conn.on('error', () => {});
    };
    const keepServer = (p) => p.on('disconnected', () => { if (!st.closed && !p.destroyed) { try { p.reconnect(); } catch (e) {} } });
    // The host claims the room's name and waits for friends.
    const claim = () => {
      if (st.closed) return;
      const p = new Peer(id); st.peer = p; keepServer(p);
      p.on('connection', (c) => attach(c));
      p.on('error', (err) => {
        if (st.closed) return;
        const t = (err && err.type) || '';
        // The name can stay taken for a few seconds after a previous game with the same code closed.
        if (t === 'unavailable-id' || /network|server-error|socket/.test(t)) {
          try { p.destroy(); } catch (e) {}
          setTimeout(claim, Math.min(8000, 1500 + 1000 * st.tries++));
        }
      });
    };
    // A friend connects to whoever holds the name, and keeps trying until the host is there.
    let guestPeer = null;
    const reach = () => {
      if (st.closed) return;
      for (const l of st.links.values()) if (l.conn.open) return;
      const go = () => attach(guestPeer.connect(id, { serialization: 'raw', reliable: true }));
      if (guestPeer && !guestPeer.destroyed && guestPeer.open) { go(); return; }
      try { if (guestPeer) guestPeer.destroy(); } catch (e) {}
      const p = new Peer(); guestPeer = p; st.peer = p; keepServer(p);
      p.on('open', go);
      p.on('error', (err) => {
        if (st.closed) return;
        const t = (err && err.type) || '';
        if (t === 'peer-unavailable') setTimeout(reach, 2000);
        else if (/network|server-error|socket/.test(t)) { try { p.destroy(); } catch (e) {} setTimeout(reach, 3000); }
      });
    };
    if (st.anchor) claim(); else reach();
    st.timer = setInterval(() => {
      const now = Date.now();
      if (st.dirty || now - st.lastSent > KEEP_MS) {
        let sent = false;
        const msg = JSON.stringify(st.my);
        for (const l of st.links.values()) if (l.conn.open) { try { l.conn.send(msg); sent = true; } catch (e) {} }
        if (sent) { st.dirty = false; st.lastSent = now; }
      }
      let gone = false;
      for (const [k, l] of st.links) {
        if (l.pres && now - l.at > DROP_MS) { l.pres = null; gone = true; }
        if (!l.conn.open && l.at && now - l.at > DROP_MS * 2) { st.links.delete(k); gone = true; }
      }
      if (gone) rebuild();
    }, SEND_MS);
  }

  const lobby = makeRoom('lobby', false, false);
  window.claude = { use: async (n) => (n === 'room' ? lobby : null) };
})();
