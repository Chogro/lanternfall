/* Online play for the standalone Lanternfall app.
   The game talks to a "room": each player publishes a small presence object, and reads the other
   player's. On claude.ai that room is Claude's own; here the same calls run over a direct
   peer-to-peer link (WebRTC through PeerJS). PeerJS's free public server only introduces the two
   computers; the game itself then flows directly between them.

   Joining a room named "lf-abcd" tries to claim that name on the server. The first player to claim
   it waits for the other; the second finds it taken and connects to the first. */
(function () {
  if (window.claude) return;
  const PREFIX = 'lanternfall-net-';
  const SEND_MS = 33, KEEP_MS = 1000, DROP_MS = 4000;
  const ME = Math.random().toString(36).slice(2, 10);

  function makeRoom(name, networked) {
    const st = { my: {}, other: null, otherAt: 0, snap: Object.freeze([]), subs: new Set(),
      conn: null, peer: null, dirty: false, lastSent: 0, closed: false, anchor: false, timer: 0 };
    const rebuild = () => {
      const arr = [Object.freeze({ peer: ME, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false,
        presence: Object.freeze({ ...st.my }), updatedAt: Date.now() })];
      if (st.other) arr.push(Object.freeze({ peer: 'friend', by: null, isMe: false, sameTab: false, kind: 'viewer',
        guest: false, presence: st.other, updatedAt: st.otherAt }));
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
      connected() { return !!(st.conn && st.conn.open); },
      onConnection() { return () => {}; },
      emit() { return Promise.resolve(); },
      on() { return () => {}; },
      join(n) { return Promise.resolve(makeRoom(n, true)); },
      leave() {
        st.closed = true; clearInterval(st.timer);
        try { if (st.conn) st.conn.close(); } catch (e) {}
        try { if (st.peer) st.peer.destroy(); } catch (e) {}
        st.conn = null; st.other = null; rebuild();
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
      if (st.conn && st.conn !== conn && st.conn.open) { try { conn.close(); } catch (e) {} return; }
      st.conn = conn;
      conn.on('open', () => { st.dirty = true; });
      conn.on('data', (d) => {
        try {
          const o = typeof d === 'string' ? JSON.parse(d) : null;
          if (o && typeof o === 'object' && !Array.isArray(o)) { st.other = Object.freeze(o); st.otherAt = Date.now(); rebuild(); }
        } catch (e) {}
      });
      conn.on('close', () => {
        if (st.conn !== conn) return;
        st.conn = null; st.other = null; rebuild();
        if (!st.closed && !st.anchor) setTimeout(() => { if (!st.closed) { try { st.peer.destroy(); } catch (e) {} claim(); } }, 800);
      });
      conn.on('error', () => {});
    };
    const keepServer = (p) => p.on('disconnected', () => { if (!st.closed && !p.destroyed) { try { p.reconnect(); } catch (e) {} } });
    // Claim the room's name and wait for the friend.
    const claim = () => {
      if (st.closed) return;
      const p = new Peer(id); st.peer = p; keepServer(p);
      p.on('open', () => { st.anchor = true; });
      p.on('connection', (c) => attach(c));
      p.on('error', (err) => {
        if (st.closed) return;
        if (err && err.type === 'unavailable-id') { try { p.destroy(); } catch (e) {} reach(); }
        else if (err && /network|server-error|socket/.test(err.type || '')) setTimeout(() => { if (!st.closed && p.destroyed) claim(); }, 3000);
      });
    };
    // The name is taken: connect to whoever holds it.
    const reach = () => {
      if (st.closed) return;
      st.anchor = false;
      const p = new Peer(); st.peer = p; keepServer(p);
      p.on('open', () => attach(p.connect(id, { serialization: 'raw', reliable: true })));
      p.on('error', (err) => {
        if (st.closed) return;
        if (err && err.type === 'peer-unavailable') setTimeout(() => { if (!st.closed) { try { p.destroy(); } catch (e) {} claim(); } }, 1000);
      });
    };
    claim();
    st.timer = setInterval(() => {
      const now = Date.now(), c = st.conn;
      if (c && c.open && (st.dirty || now - st.lastSent > KEEP_MS)) {
        st.dirty = false; st.lastSent = now;
        try { c.send(JSON.stringify(st.my)); } catch (e) {}
      }
      if (st.other && now - st.otherAt > DROP_MS) { st.other = null; rebuild(); }
    }, SEND_MS);
  }

  const lobby = makeRoom('lobby', false);
  window.claude = { use: async (n) => (n === 'room' ? lobby : null) };
})();
