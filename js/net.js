/* 通信: WebSocket 送受信 */

function tx(m) {
  if (ws && ws.readyState == 1) ws.send(JSON.stringify(m));
}

function conn(first) {
  ws = new WebSocket((location.protocol == 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => ws.send(JSON.stringify(first));
  ws.onmessage = e => onMsg(JSON.parse(e.data));
  ws.onclose = () => {
    if (phase != 'menu') {
      phase = 'menu';
      shipScr = false;
      msg = '接続が切れました';
      ui_();
    }
  };
}

setInterval(() => tx({ t: 'ping' }), 20000);

function mkj(create) {
  const n = document.getElementById('nm').value || 'player';
  try {
    localStorage.setItem('nm', n);
  } catch (e) {}
  const c = create ? '' : document.getElementById('cd').value.trim();
  if (!create && !c) {
    msg = '部屋コードを入力してください';
    ui_();
    return;
  }
  msg = '';
  conn({ t: 'join', name: n, code: c, ship: myShip });
}

function startReq() {
  tx({ t: 'start' });
}

function active(o) {
  for (let i = S.length - 1; i >= 0; i--) if (S[i].o == o && S[i].end == null) return S[i];
}

function onMsg(m) {
  const f = m.from;
  switch (m.t) {
    case 'err':
      msg = m.msg;
      phase = 'menu';
      ws.onclose = null;
      ws.close();
      ui_();
      break;
    case 'room':
      code = m.code;
      me = m.me;
      phase = 'lobby';
      shipScr = false;
      break;
    case 'roster': {
      ros = m.ps;
      host = m.host;
      const keep = {};
      ros.forEach(r => {
        keep[r.slot] = 1;
        if (!pl[r.slot]) pl[r.slot] = mkp(r.slot, r.name);
        pl[r.slot].name = r.name;
        pl[r.slot].ship = r.ship || 'plain';
        applyShip(pl[r.slot]);
      });
      for (const k in pl)
        if (!keep[k]) {
          delete pl[k];
          S = S.filter(s => s.o != k);
        }
      M = pl[me];
      if (phase != 'play') ui_();
      break;
    }
    case 'start':
      phase = 'play';
      shipScr = false;
      bullets = [];
      fires = [];
      ui.style.display = 'none';
      W = m.fw;
      H = m.fh;
      turnTot = m.N;
      trp = [];
      items = [];
      ms = [];
      for (const k in pl)
        (Object.assign(pl[k], { sc: 0, kills: 0, len: 0, deaths: 0, sg: 0, bn: 0, it: 0 }), applyShip(pl[k]));
      break;
    case 'pick':
      newTurn(m);
      break;
    case 'mt': {
      const t = trp.find(x => x.id == m.id);
      if (t && t.trig == null && !(t.cool > now)) t.trig = now;
      break;
    }
    case 'rc':
      rcs[f] = { x: m.x, y: m.y };
      break;
    case 'selst':
      selst = m.s;
      selStatus();
      break;
    case 'place':
      picks = m.picks;
      sub = 'place';
      placeT = m.T;
      placed = false;
      myA = 0;
      ui.style.display = 'none';
      break;
    case 'cur':
      curs[f] = { x: m.x, y: m.y, a: m.a };
      break;
    case 'placed':
      trp.push(m.trap);
      ready[m.trap.o] = true;
      if (m.trap.o == me) placed = true;
      break;
    case 'cd':
      sub = 'cd';
      cdT = m.cd;
      T = m.T;
      ui.style.display = 'none';
      break;
    case 'go':
      sub = 'fight';
      ft = 0;
      rcs = {};
      M.inv = 2;
      goT = 0.9;
      items = [];
      ms = [];
      bullets = [];
      fires = [];
      break;
    case 'tm':
      T = m.T;
      break;
    case 'tend':
      sub = 'gap';
      items = [];
      ms = [];
      bullets = [];
      fires = [];
      clearFx(M);
      setLine(false);
      Object.assign(M, { vx: 0, vy: 0, v: 0, b: 0 });
      {
        const b = m.bonus[me] || 0;
        M.sc += b;
        M.bn += b;
        tres = { g: m.gain[me] || 0, b };
        pop = 3;
        popV = b;
      }
      break;
    case 'over':
      phase = 'over';
      sub = '';
      res = m.scores.sort((a, b) => b.sc - a.sc);
      if (M) setLine(false);
      ui_();
      break;
    case 'st': {
      const q = pl[f];
      if (!q) break;
      const was = q.alive;
      Object.assign(q, {
        tx: m.x,
        ty: m.y,
        a: m.a,
        vx: m.vx,
        vy: m.vy,
        hp: m.hp,
        e: m.e,
        on: m.on,
        alive: m.al,
        inv: m.inv,
        sc: m.sc,
        kills: m.k,
        dash: m.d,
        szt: m.sz || 1,
        shd: !!m.sh,
        edb: !!m.ed,
        bub: !!m.bu,
        snb: !!m.sn,
        ts: performance.now()
      });
      if (!was && m.al) {
        q.x = m.x;
        q.y = m.y;
      }
      break;
    }
    case 'ls':
      S.push({ o: f, pts: [{ x: m.x, y: m.y }], end: null, base: 0 });
      break;
    case 'lp': {
      const s = active(f);
      if (s) m.p.forEach(p => s.pts.push({ x: p[0], y: p[1], f: p[2] }));
      break;
    }
    case 'le': {
      const s = active(f);
      if (s) s.end = now;
      break;
    }
    case 'lr': {
      let b = null;
      for (const s of S) if (s.o == f && s.end != null && (!b || s.end > b.end)) b = s;
      if (b) b.end = null;
      break;
    }
    case 'lx': {
      const s = active(f);
      if (s) S.splice(S.indexOf(s), 1);
      break;
    }
    case 'sc':
      S = S.filter(s => s.o != f);
      m.s.forEach(o =>
        S.push({ o: f, pts: o.p.map(p => ({ x: p[0], y: p[1], f: p[2] })), end: o.e ? now : null, base: 0 })
      );
      break;
    case 'sg': {
      const poly = m.poly.map(p => ({ x: p[0], y: p[1] }));
      fx.push({ poly, col: COL[f], t: 0 });
      siegeFx(poly, COL[f]);
      shake(5);
      if (M && M.alive && phase == 'play') {
        if (hitPoly(poly, M)) hurt(M, m.dmg, f);
        if (carveMine(poly)) {
          pend = [];
          sendSc();
        }
      }
      break;
    }
    case 'iw':
      items.push({ id: m.id, type: m.type, x: m.x, y: m.y, t0: now, w: m.w, l: m.l, req: 0 });
      break;
    case 'ipg': {
      const k = items.findIndex(i => i.id == m.id);
      if (k >= 0) {
        const it = items.splice(k, 1)[0],
          q = pl[m.by];
        fx.push({ boom: { x: it.x, y: it.y, r: 45 }, col: q ? q.col : '#fff', t: 0 });
        pickupFx(it.x, it.y, IC[it.type] || '#fff', q, it.type);
      }
      if (m.by == me) applyItem(m.type);
      break;
    }
    case 'ml':
      addMs(f, m.n, m.k, m.x, m.y, m.l);
      break;
    case 'wp': {
      fx.push(
        { boom: { x: m.x0, y: m.y0, r: 28 }, col: COL[f], t: 0 },
        { boom: { x: m.x1, y: m.y1, r: 28 }, col: COL[f], t: 0 }
      );
      warpFx(m.x0, m.y0, m.x1, m.y1, COL[f]);
      const q = pl[f];
      if (q) {
        q.x = m.x1;
        q.y = m.y1;
      }
      break;
    }
    case 'mx': {
      const q = ms.find(x => x.id == m.id);
      if (q) boom(q, m.x, m.y, false);
      break;
    }
    case 'hit': {
      /* 被弾した本人が判定して知らせてくる。全員の画面に、被弾した機体の頭上へダメージを出す */
      const v = pl[f];
      if (v) {
        dmgPop(
          v,
          m.dmg >= 9999 ? '即死' : fmtDmg(m.dmg),
          m.by == me ? '#ffd54a' : '#ff9f43',
          14 + Math.min(10, m.dmg * 0.3),
          m.dmg >= 9999 ? undefined : m.dmg
        );
        hitFx(v, Math.min(m.dmg, 60), COL[m.by]);
        if (m.by == me) marks.push({ x: v.x, y: v.y, t: 0, kill: !!m.kill }); /* 当てた手応え */
        if (m.kill) {
          deathFx(v);
          feedAdd(m.by, f);
          if (m.by == me && m.by != f) banner('撃破!  +' + C.S.kill, '#ffd54a', 1.4);
        }
      }
      if (m.by == me && M) {
        M.sc += m.dmg * C.S.dmg;
        if (m.kill) {
          M.kills++;
          M.sc += C.S.kill;
        }
      }
      break;
    }
    case 'fi':
      addBullets(f, m.n, m.k, m.vx, m.vy, m.b);
      break;
    case 'bx': {
      const b = bullets.find(x => x.id == m.id);
      if (b && !b.done) {
        b.done = true;
        bulletEnd(b, m.x, m.y, f);
      }
      break;
    }
    case 'blk': {
      const v = pl[f];
      if (v) {
        dmgPop(v, 'ガード', IC.shield, 14);
        shieldFx(v, false);
      }
      break;
    }
  }
}

function sendSc() {
  tx({
    t: 'sc',
    s: S.filter(s => s.o == me).map(s => ({
      p: s.pts.map(q => (q.f ? [rd(q.x), rd(q.y), 1] : [rd(q.x), rd(q.y)])),
      e: s.end != null ? 1 : 0
    }))
  });
}

function flush() {
  if (pend.length) {
    tx({ t: 'lp', p: pend });
    pend = [];
  }
}

function sendSt() {
  const p = M;
  tx({
    t: 'st',
    x: rd(p.x),
    y: rd(p.y),
    a: +p.a.toFixed(2),
    vx: rd(p.vx),
    vy: rd(p.vy),
    hp: rd(p.hp),
    e: rd(p.e),
    on: p.on,
    al: p.alive,
    inv: p.inv > 0,
    sc: rd(p.sc),
    k: p.kills,
    d: p.dt > 0,
    dth: p.deaths,
    ln: rd(p.len),
    sg: p.sg,
    bn: p.bn,
    it: p.it,
    sz: p.bgT > 0 ? IT.bigK : 1,
    sh: p.shT > 0 ? 1 : 0,
    ed: p.edT > 0 ? 1 : 0,
    bu: p.burnN > 0 ? 1 : 0,
    sn: p.stunT > 0 ? 1 : 0
  });
}
