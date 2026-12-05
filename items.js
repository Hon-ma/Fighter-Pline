/* アイテム: 取得・効果・ミサイル */

/* どんなダメージでも画面を揺らす */
const toast_ = (m, c) => {
  toast = m;
  toastT = 2.2;
  toastC = c || '#fff';
};

function clearFx(p) {
  if (!p) return;
  p.shT = p.edT = p.bgT = 0;
  p.burnN = 0;
  p.msq = null;
  p.bub = false;
  p.sz = p.szt = 1;
  p.shd = p.edb = false;
}

function applyItem(ty) {
  const p = M;
  if (!p || !p.alive || sub != 'fight') return;
  p.it++;
  p.sc += C.S.item;
  switch (ty) {
    case 'missile':
      p.msq = { k: 0, t: 0, n: ++mseq };
      break;
    case 'drink':
      p.e = C.eMax;
      p.lock = false;
      p.edT = IT.drinkT;
      toast_('エナジードリンク！ ' + IT.drinkT + '秒間エネルギー消費なし', IC.drink);
      break;
    case 'shield':
      p.shT = IT.shieldT;
      toast_('シールド展開！', IC.shield);
      break;
    case 'life':
      p.hp = Math.min(p.mhp, p.hp + p.mhp * IT.life);
      toast_('ライフ +' + Math.round(p.mhp * IT.life), IC.life);
      break;
    case 'big':
      p.bgT = IT.bigT;
      toast_('巨大化！', IC.big);
      break;
  }
}

function itemTick() {
  const p = M;
  items = items.filter(it => now - it.t0 < it.w + it.l + 0.5);
  if (!p || !p.alive) return;
  for (const it of items) {
    const a = now - it.t0;
    if (a < it.w || a >= it.w + it.l) continue;
    if (Math.hypot(p.x - it.x, p.y - it.y) < IT.pick + C.r * p.sz && now > it.req) {
      it.req = now + 0.4;
      tx({ t: 'ipk', id: it.id });
    }
  }
}

/* ---------- ミサイル ----------
 全員が同じミサイルを計算し、自分の機体への命中は自分が判定する(被弾は食らった側が判定)。
 爆発したら mx で全員に知らせる。 */
function launch(k, n) {
  const p = M,
    l = [];
  for (const q of others()) if (q.alive) l.push([q.i, +Math.atan2(q.y - p.y, q.x - p.x).toFixed(3)]);
  if (!l.length) return 0;
  tx({ t: 'ml', n, k, x: rd(p.x), y: rd(p.y), l });
  addMs(me, n, k, p.x, p.y, l);
  return l.length;
}

/* 1人につき3発。波ごとにホーミング解除距離が異なる(200/100/50px) */
function msqTick(dt) {
  const p = M,
    q = p && p.msq;
  if (!q) return;
  if (!p.alive) {
    p.msq = null;
    return;
  }
  q.t -= dt;
  if (q.t > 0) return;
  const c = launch(q.k, q.n);
  if (q.k == 0) {
    if (!c) {
      p.msq = null;
      toast_('ミサイル(ターゲットなし)', IC.missile);
      return;
    }
    toast_('ミサイル発射！ ×' + IT.ms.waves, IC.missile);
  }
  q.k++;
  q.t = IT.ms.gap;
  if (q.k >= IT.ms.waves) p.msq = null;
}

function addMs(o, n, k, x, y, l) {
  l.forEach(([tg, a]) =>
    ms.push({
      id: o + '_' + n + '_' + k + '_' + tg,
      o,
      tg,
      x,
      y,
      a,
      age: 0,
      home: true,
      rel: IT.ms.rels[k] || IT.ms.rels[0],
      tr: [],
      done: false
    })
  );
}

function segWall(t, x0, y0, x1, y1, r) {
  const c = Math.cos(t.a || 0),
    s = Math.sin(t.a || 0),
    a = [(x0 - t.x) * c + (y0 - t.y) * s, -(x0 - t.x) * s + (y0 - t.y) * c],
    b = [(x1 - t.x) * c + (y1 - t.y) * s, -(x1 - t.x) * s + (y1 - t.y) * c],
    h = [200 + r, 7 + r],
    d = [b[0] - a[0], b[1] - a[1]];
  let t0 = 0,
    t1 = 1;
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (Math.abs(a[i]) > h[i]) return null;
    } else {
      let u = (-h[i] - a[i]) / d[i],
        v = (h[i] - a[i]) / d[i];
      if (u > v) [u, v] = [v, u];
      t0 = Math.max(t0, u);
      t1 = Math.min(t1, v);
      if (t0 > t1) return null;
    }
  }
  return t0;
}

function boom(m, x, y, send) {
  if (m.done) return;
  m.done = true;
  if (send) tx({ t: 'mx', id: m.id, x: rd(x), y: rd(y) });
  const R = IT.ms.boomR,
    p = M;
  fx.push({ boom: { x, y, r: R }, col: IC.missile, t: 0 });
  shake(4);
  if (p && p.alive && phase == 'play' && sub == 'fight') {
    const d = Math.max(0, Math.hypot(p.x - x, p.y - y) - C.r * (p.sz - 1));
    if (d < R) hurt(p, IT.ms.dmg * (1 - (0.5 * d) / R), m.o, 1);
  }
}

function msTick(dt) {
  if (!ms.length) return;
  const c = IT.ms,
    p = M;
  for (const m of ms) {
    if (m.done) continue;
    m.age += dt;
    const v = Math.min(c.vmax, c.v0 * Math.pow(c.mul, Math.floor(m.age / c.step))),
      tq = pl[m.tg];
    if (m.home) {
      if (!tq || !tq.alive || m.age >= c.homeT) m.home = false;
      else {
        const dx = tq.x - m.x,
          dy = tq.y - m.y;
        if (Math.hypot(dx, dy) < m.rel) m.home = false;
        else {
          let df = Math.atan2(dy, dx) - m.a;
          df = Math.atan2(Math.sin(df), Math.cos(df));
          const tr = c.turn * dt;
          m.a += Math.max(-tr, Math.min(tr, df));
        }
      }
    }
    const px = m.x,
      py = m.y;
    m.x += Math.cos(m.a) * v * dt;
    m.y += Math.sin(m.a) * v * dt;
    m.tr.push({ x: m.x, y: m.y });
    if (m.tr.length > 12) m.tr.shift();
    let h = null;
    if (m.x < 0 || m.x > W || m.y < 0 || m.y > H)
      h = { x: Math.max(0, Math.min(W, m.x)), y: Math.max(0, Math.min(H, m.y)) };
    if (!h)
      for (const t of trp)
        if (t.type == 'wall') {
          const k = segWall(t, px, py, m.x, m.y, c.r);
          if (k != null) {
            h = { x: px + (m.x - px) * k, y: py + (m.y - py) * k };
            break;
          }
        }
    if (
      !h &&
      p &&
      p.alive &&
      (m.o != me || m.age > c.grace) &&
      dps(p.x, p.y, { x: px, y: py }, m) < c.r + C.r * p.sz
    )
      h = { x: m.x, y: m.y };
    if (!h && m.age > c.maxT) h = { x: m.x, y: m.y };
    if (h) boom(m, h.x, h.y, true);
  }
  ms = ms.filter(m => !m.done);
}
