/* 基本攻撃: Shiftキー長押しで射撃。弾は全クライアントが同じ条件で計算し、
   自分の機体への命中だけを自分が判定する(被弾は食らった側が判定)。 */

const wpOf = p => WP[p.ship] || WP.plain;
const fmtDmg = a => '-' + (a >= 10 || Number.isInteger(a) ? Math.round(a) : a.toFixed(1));
const wpLine = w =>
  w.dmg +
  '×' +
  (w.sp == 'accRate'
    ? 'フルオート'
    : (w.cnt > 1 ? w.cnt + '発同時' : '') + (w.burst > 1 ? w.burst + '連射' : w.cnt > 1 ? '' : '単発'));

/* ---------- 自機の射撃(毎フレーム) ---------- */
function weaponTick(p, dt) {
  const spec = wpOf(p),
    w = p.wp;
  if (p.aimSpread > 0) p.aimSpread = Math.max(0, p.aimSpread - WP_SYS.flinchRec * dt);
  if (p.stunT > 0) {
    w.burstRem = 0;
    return;
  }
  if (w.burstRem > 0) {
    w.burstT -= dt;
    if (w.burstT <= 0) {
      fireVolley(p, spec, w.idx);
      w.burstRem--;
      w.idx++;
      if (w.burstRem > 0) w.burstT += spec.gap;
      else {
        w.carry = Math.min(0, w.burstT); /* 端数(フレームの余り)を次の硬直へ持ち越す */
        startCd(p, spec);
      }
    }
    return;
  }
  let left = 0;
  if (w.cdT > 0) {
    w.cdT -= dt * (spec.sp == 'boostCD' && p.dt > 0 ? 2 : 1); /* プレーン: ブースト中は硬直が半減 */
    if (w.cdT > 0) return;
    left =
      w.cdT; /* 硬直が明けたフレームの余り(負の値)。同じフレームで撃ち、連射の遅れが積もらないようにする */
  }
  w.cdT = 0;
  if (!(K.ShiftLeft || K.ShiftRight)) return;
  const free = p.edT > 0,
    has = free || p.e >= spec.cost;
  w.noEn = !has; /* エネルギー不足でも撃てるが、硬直が延びる */
  if (!free) p.e = Math.max(0, p.e - spec.cost);
  fireVolley(p, spec, 0);
  if (spec.burst > 1) {
    w.burstRem = spec.burst - 1;
    w.idx = 1;
    w.burstT = spec.gap + left;
  } else {
    w.carry = left;
    startCd(p, spec);
  }
}

function startCd(p, spec) {
  const w = p.wp;
  let cd = spec.cd;
  if (spec.sp == 'accRate')
    cd = spec.cd - (spec.cd - spec.cdMin) * Math.min(1, Math.hypot(p.vx, p.vy) / p.vmax);
  if (w.noEn) cd *= WP_SYS.noEnergyCdK;
  if (spec.burst > 1) cd += spec.gap; /* 1サイクル = 連射間隔×連射数 + 硬直 */
  w.cdM = cd;
  w.cdT = cd + (w.carry || 0);
  w.carry = 0;
}

/* HUD用: [準備できた割合, 色] */
function wpBar(p) {
  const w = p.wp;
  if (p.stunT > 0) return [0, '#888'];
  if (w.burstRem > 0) return [0, '#ff9a6a'];
  const r = w.cdT > 0 ? 1 - w.cdT / (w.cdM || 1) : 1;
  return [r, p.e < wpOf(p).cost ? '#ff5a5a' : w.cdT > 0 ? '#a8664a' : '#ff9a6a'];
}

/* 1回分の射撃: 角度(ブレ・扇)と位置はここで決めて全員に送る(乱数をそろえるため) */
function fireVolley(p, spec, idx) {
  const act = spec.shots && spec.shots[idx] ? { ...spec, ...spec.shots[idx] } : spec,
    cnt = act.cnt || 1,
    fx_ = Math.cos(p.a),
    fy_ = Math.sin(p.a),
    mz = C.r * p.sz + 4,
    list = [];
  for (let i = 0; i < cnt; i++) {
    let ang = p.a,
      side = 0,
      sx = p.x + fx_ * mz,
      sy = p.y + fy_ * mz;
    if (act.spread) ang += (Math.random() - 0.5) * act.spread;
    if (p.aimSpread > 0) ang += (Math.random() - 0.5) * 2 * p.aimSpread; /* 被弾で射撃がブレる */
    if (act.sp == 'fan' && cnt > 1) ang += (i - (cnt - 1) / 2) * act.fan;
    if (act.offset && cnt == 2) {
      side = i == 0 ? -1 : 1;
      sx += -fy_ * act.offset * side;
      sy += fx_ * act.offset * side;
    }
    list.push([+sx.toFixed(1), +sy.toFixed(1), +ang.toFixed(3), side]);
  }
  const n = ++bseq;
  tx({ t: 'fi', n, k: idx, vx: rd(p.vx), vy: rd(p.vy), b: list });
  addBullets(me, n, idx, p.vx, p.vy, list);
}

function addBullets(o, n, k, svx, svy, list) {
  const q = pl[o],
    spec = WP[(q && q.ship) || 'plain'] || WP.plain,
    act = spec.shots && spec.shots[k] ? { ...spec, ...spec.shots[k] } : spec;
  list.forEach(([x, y, ang, side], i) =>
    bullets.push({
      id: o + '_' + n + '_' + i,
      o,
      sp: act.sp,
      act,
      x,
      y,
      px: x,
      py: y,
      ang,
      vx: Math.cos(ang) * act.v + svx * WP_SYS.inherit,
      vy: Math.sin(ang) * act.v + svy * WP_SYS.inherit,
      dmg: act.dmg,
      r: act.r,
      dist: 0,
      range: act.range,
      life: 0,
      side,
      hit: false,
      done: false
    })
  );
  bullets.slice(-list.length).forEach(muzzleFx); /* 発射炎 */
}

/* ---------- 全弾の更新(全クライアント共通) ---------- */
function bulletTick(dt) {
  if (!bullets.length) return;
  const p = M;
  for (const b of bullets) {
    if (b.done) continue;
    b.px = b.x;
    b.py = b.y;
    b.life += dt;
    if (b.sp == 'homing') {
      /* ボナパルト: 正面の相手を軽く追う */
      let best = null,
        bd = b.range - b.dist;
      const ux = Math.cos(b.ang),
        uy = Math.sin(b.ang);
      for (const q of Object.values(pl)) {
        if (q.i == b.o || !q.alive) continue;
        const dx = q.x - b.x,
          dy = q.y - b.y,
          d = Math.hypot(dx, dy);
        if (d > 0 && d < bd && (dx * ux + dy * uy) / d >= b.act.cone) {
          bd = d;
          best = q;
        }
      }
      if (best) {
        let df = Math.atan2(best.y - b.y, best.x - b.x) - b.ang;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        const mt = b.act.turn * dt,
          s = Math.hypot(b.vx, b.vy);
        b.ang += Math.max(-mt, Math.min(mt, df));
        b.vx = Math.cos(b.ang) * s;
        b.vy = Math.sin(b.ang) * s;
      }
    }
    const sx = b.vx * dt,
      sy = b.vy * dt;
    b.x += sx;
    b.y += sy;
    b.dist += Math.hypot(sx, sy);
    if (b.sp == 'wobble' && b.side) {
      /* プレーンⅡ: 遠くへ行くほど左右に波打つ */
      const wv = Math.sin(b.life * 22) * 140 * Math.min(1, b.dist / b.range) * b.side;
      b.x += -Math.sin(b.ang) * wv * dt;
      b.y += Math.cos(b.ang) * wv * dt;
    }
    if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) {
      b.done = true;
      bulletEnd(b, Math.max(0, Math.min(W, b.x)), Math.max(0, Math.min(H, b.y)), -1);
      continue;
    }
    if (b.sp != 'pierce') {
      let hw = null;
      for (const t of trp)
        if (t.type == 'wall') {
          const k = segWall(t, b.px, b.py, b.x, b.y, b.r);
          if (k != null) {
            hw = { x: b.px + (b.x - b.px) * k, y: b.py + (b.y - b.py) * k };
            break;
          }
        }
      if (hw) {
        b.done = true;
        bulletEnd(b, hw.x, hw.y, -1);
        continue;
      }
    }
    if (b.sp == 'flare' && b.o == me) {
      /* 九式: 地雷の感知範囲を通ったら、その地雷の起爆(0.5秒の導火線)を始める。判定は撃った人が行い全員へ知らせる */
      let hit = false;
      for (const t of trp)
        if (
          t.type == 'mine' &&
          t.trig == null &&
          !(t.cool > now) &&
          dps(t.x, t.y, { x: b.px, y: b.py }, b) < WP_SYS.mineSense + b.r
        ) {
          t.trig = now;
          tx({ t: 'mt', id: t.id });
          hit = true;
        }
      if (hit) {
        b.done = true;
        bulletEnd(b, b.x, b.y, -1);
        continue;
      }
    }
    if (p && p.alive && b.o != me && !b.hit && dps(p.x, p.y, { x: b.px, y: b.py }, b) < b.r + C.r * p.sz) {
      bulletHit(b);
      if (b.done) continue;
    }
    if (b.dist >= b.range) {
      b.done = true;
      bulletEnd(b, b.x, b.y, -1);
    }
  }
  bullets = bullets.filter(b => !b.done);
}

/* 自分に命中した(判定は食らった側) */
function bulletHit(b) {
  const p = M;
  if (b.sp == 'pierce') b.hit = true; /* 貫通弾は1発につき1回だけ当たる */
  else {
    b.done = true;
    tx({ t: 'bx', id: b.id, x: rd(b.x), y: rd(b.y) });
    bulletEnd(b, b.x, b.y, me);
  }
  if (hurt(p, b.dmg, b.o, 'b')) applyBulletHit(p, b);
}

/* 被弾の副作用: 射撃のブレ・減速(重いほど軽減)、ヘビーインパクト砲のノックバックとスタン */
function applyBulletHit(p, b) {
  if (!p.alive) return;
  const rs = 1 / p.mass;
  p.aimSpread = Math.min((p.aimSpread || 0) + b.dmg * WP_SYS.flinchPerDmg * rs, WP_SYS.flinchMax * rs);
  const slow = Math.min(b.dmg * WP_SYS.slowPerDmg * rs, WP_SYS.slowMax);
  p.vx *= 1 - slow;
  p.vy *= 1 - slow;
  p.v *= 1 - slow;
  if (b.sp == 'heavy') {
    const a = b.act;
    p.vx += Math.cos(b.ang) * a.kb * rs;
    p.vy += Math.sin(b.ang) * a.kb * rs;
    if (p.stunImm <= 0) {
      p.stunT = a.stun;
      p.stunImm = a.stun + WP_SYS.stunImm;
      p.dt = 0;
      toast_('スタン！', '#ffe15a');
      stunFx(p);
    }
    shake(8);
  }
}

/* 弾の終了(命中・射程・壁・場外): 炎や爆発を出す。victimは直撃した機体の番号(爆風を受けない) */
function bulletEnd(b, x, y, victim) {
  const a = b.act;
  if (a.sp == 'fire') fires.push({ x, y, r: WP_SYS.fireR, t: 0, life: WP_SYS.fireT, o: b.o });
  if (a.sp == 'flare') {
    fx.push({ boom: { x, y, r: a.boomR }, col: '#ff5a5a', t: 0 });
    explode(x, y, a.boomR, '#ff5a5a');
    const p = M;
    if (
      p &&
      p.alive &&
      sub == 'fight' &&
      p.i != b.o &&
      p.i != victim &&
      Math.hypot(p.x - x, p.y - y) < a.boomR + C.r * p.sz
    )
      hurt(p, a.boomDmg, b.o, 'b');
  } else impactFx(x, y, b);
}

const bulletCol = b =>
  ({ omitoast: '#ff9a3d', kyuushiki: '#ff5a5a', tanker: '#ffe08a', weolpan: '#d6a8ff' })[
    (pl[b.o] || {}).ship
  ] || COL[b.o];

/* 炎ゾーン(焼きたてトースト弾): 触れている間、一定間隔でダメージ。設置者本人は受けない */
function fireTick(dt) {
  fires.forEach(f => (f.t += dt));
  fires = fires.filter(f => f.t < f.life);
  const p = M;
  if (!p) return;
  p.fireT = Math.max(0, p.fireT - dt);
  if (!p.alive || p.fireT > 0) return;
  for (const f of fires)
    if (f.o != p.i && Math.hypot(p.x - f.x, p.y - f.y) < f.r + C.r * (p.sz - 1)) {
      hurt(p, WP_SYS.fireDps * WP_SYS.fireTick, f.o, 'b');
      p.fireT = WP_SYS.fireTick;
      break;
    }
}

/* スパインテイルの近接トゲ: 近づいた敵(自分)に一定間隔でダメージ */
function auraTick(dt) {
  const p = M;
  if (!p) return;
  for (const k in p.auraT) p.auraT[k] = Math.max(0, p.auraT[k] - dt);
  if (!p.alive) return;
  for (const q of others()) {
    if (!q.alive || !q.sd.spine) continue;
    if (Math.hypot(q.x - p.x, q.y - p.y) <= WP_SYS.spineAuraR * q.sz + C.r * p.sz && !(p.auraT[q.i] > 0)) {
      hurt(p, WP_SYS.spineAuraDmg, q.i, 'b');
      p.auraT[q.i] = WP_SYS.spineAuraTick;
    }
  }
}
