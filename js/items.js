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
  p.shHP = 0;
  p.stunT = 0;
  p.aimSpread = 0;
  p.snb = false;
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
      p.shHP = IT.shieldHP;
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
    if (Math.hypot(p.x - it.x, p.y - it.y) < IT.grab + C.r * p.sz && now > it.req) {
      it.req = now + 0.4;
      tx({ t: 'ipk', id: it.id });
    }
  }
}

/* ---------- ミサイル ----------
 全員が同じミサイルを計算し、自分の機体への命中は自分が判定する(被弾は食らった側が判定)。
 爆発したら mx で全員に知らせる。 */
/* ミサイルが距離 s(t) だけ進むのにかかる時間の逆: 加速テーブルの累積距離 */
function msS(t) {
  const c = IT.ms;
  let s = 0,
    i = 0;
  while ((i + 1) * c.step <= t) {
    s += Math.min(c.vmax, c.v0 * Math.pow(c.mul, i)) * c.step;
    i++;
  }
  return s + Math.min(c.vmax, c.v0 * Math.pow(c.mul, i)) * (t - i * c.step);
}

const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

/* 目標の進行方向(遅いときは向き) */
function targetDir(q) {
  const s = Math.hypot(q.vx, q.vy);
  return s > 80 ? [q.vx / s, q.vy / s] : [Math.cos(q.a), Math.sin(q.a)];
}

/* 1発目(直進): 目標が今の速度で動き続けると仮定した「命中予測地点」へ撃つ(偏差射撃) */
function leadAngle(x, y, q) {
  let a = Math.atan2(q.y - y, q.x - x);
  for (let T = 0.05; T <= 7; T += 0.05) {
    const px = clampN(q.x + q.vx * T, 8, W - 8),
      py = clampN(q.y + q.vy * T, 8, H - 8);
    a = Math.atan2(py - y, px - x);
    if (msS(T) >= Math.hypot(px - x, py - y)) break;
  }
  return a;
}

/* 回り込み先: 目標の正面(side=+1)または真後ろ(side=-1)の少し離れた地点。
   ミサイルがいる側へ横にずらし、目標の真上を突っ切って背中に当たらないようにする */
function flankPoint(kd, x, y, q) {
  const [ux, uy] = targetDir(q),
    d = Math.hypot(q.x - x, q.y - y),
    sp = Math.hypot(q.vx, q.vy),
    o = clampN(d * kd.offK + sp * (kd.offV || 0), kd.offMin, kd.offMax + sp * (kd.offV || 0)),
    sg = -uy * (x - q.x) + ux * (y - q.y) >= 0 ? 1 : -1;
  return [
    clampN(q.x + ux * kd.side * o - uy * sg * o * kd.lat, 20, W - 20),
    clampN(q.y + uy * kd.side * o + ux * sg * o * kd.lat, 20, H - 20)
  ];
}

/* 発射時の向き(タイプごと) */
function msAim(k, x, y, q) {
  const kd = IT.ms.kinds[k];
  if (!kd.side) return leadAngle(x, y, q);
  const [ax, ay] = flankPoint(kd, x, y, q);
  return Math.atan2(ay - y, ax - x);
}

/* 自分を狙っていて、まだ脅威になるミサイルか(直進型は自分へ向かっている間だけ) */
function isThreat(m) {
  return (
    m.tg == me && !!M && M.alive && (m.home || (M.x - m.x) * Math.cos(m.a) + (M.y - m.y) * Math.sin(m.a) > 0)
  );
}

function launch(k, n) {
  const p = M,
    l = [];
  for (const q of others()) if (q.alive) l.push([q.i, +msAim(k, p.x, p.y, q).toFixed(3)]);
  if (!l.length) return 0;
  tx({ t: 'ml', n, k, x: rd(p.x), y: rd(p.y), l });
  addMs(me, n, k, p.x, p.y, l);
  return l.length;
}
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
      k,
      mode: 'app',
      home: !!IT.ms.kinds[k].side /* 直進型はホーミングしない */,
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
  explode(x, y, R, (IT.ms.kinds[m.k] || IT.ms.kinds[0]).col);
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
    const kd = c.kinds[m.k] || c.kinds[0];
    if (m.home) {
      if (!tq || !tq.alive || m.age >= c.homeT) m.home = false;
      else {
        /* 正面型/背後型: 目標の前(後ろ)の地点へ回り込み、その位置取りに入ったら目標へ直接向かう */
        let ax = tq.x,
          ay = tq.y;
        const rx = m.x - tq.x,
          ry = m.y - tq.y,
          rd_ = Math.hypot(rx, ry);
        if (m.mode != 'eng') {
          const [ux, uy] = targetDir(tq);
          if (((rx * ux + ry * uy) / (rd_ || 1)) * kd.side > kd.cone) m.mode = 'eng';
          else [ax, ay] = flankPoint(kd, m.x, m.y, tq);
        }
        if (m.mode == 'eng' && rd_ < kd.rel) m.home = false;
        else {
          let df = Math.atan2(ay - m.y, ax - m.x) - m.a;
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
