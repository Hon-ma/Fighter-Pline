/* 自機: 生成・移動・ライン・シージング・被弾・体当たり */

function mkp(i, name) {
  return applyShip({
    ship: 'plain',
    mhp: C.hp,
    dcdM: C.dashCD,
    burnN: 0,
    burnT: 0,
    burnBy: 0,
    bub: false,
    msq: null,
    aimSpread: 0,
    stunT: 0,
    stunImm: 0,
    fireT: 0,
    blkT: 0,
    shHP: 0,
    snb: false,
    auraT: {},
    wp: { burstRem: 0, burstT: 0, cdT: 0, cdM: 1, idx: 0, noEn: false },
    i,
    name,
    col: COL[i],
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    a: 0,
    v: 0,
    vx: 0,
    vy: 0,
    b: 0,
    hp: C.hp,
    e: C.eMax,
    on: false,
    alive: false,
    inv: 0,
    sc: 0,
    kills: 0,
    len: 0,
    deaths: 0,
    sg: 0,
    bn: 0,
    lock: false,
    dcd: 0,
    dt: 0,
    wcd: 0,
    rt: 0,
    prev: false,
    lp: -9,
    rs: null,
    st: null,
    dash: false,
    ts: 0,
    it: 0,
    sz: 1,
    szt: 1,
    shT: 0,
    edT: 0,
    bgT: 0,
    shd: false,
    edb: false
  });
}

function cutAt(p, I, np) {
  const s = p.st;
  s.pts.push({ x: I.x, y: I.y });
  pend.push([rd(I.x), rd(I.y)]);
  flush();
  s.end = now;
  tx({ t: 'le' });
  p.st = { o: me, pts: [{ x: np.x, y: np.y }], end: null, base: 0 };
  S.push(p.st);
  tx({ t: 'ls', x: rd(np.x), y: rd(np.y) });
}

function setLine(on) {
  const p = M;
  if (!p || on === p.on) return;
  if (on) {
    if (p.lock || !p.alive) return;
    flush();
    p.on = true;
    p.st = { o: me, pts: [{ x: p.x, y: p.y }], end: null, base: 0 };
    S.push(p.st);
    tx({ t: 'ls', x: rd(p.x), y: rd(p.y) });
  } else {
    flush();
    p.on = false;
    if (p.st) {
      p.st.end = now;
      if (p.st.pts.length < 2) S.splice(S.indexOf(p.st), 1);
      p.st = null;
      tx({ t: 'le' });
    }
  }
}

function press() {
  const p = M;
  if (!p || !p.alive || sub != 'fight' || p.stunT > 0) return;
  const n = performance.now() / 1000;
  if (n - p.lp < 0.25) {
    if (p.prev) {
      const st = p.rs;
      if (st && !p.lock) {
        st.end = null;
        if (S.indexOf(st) < 0) S.push(st);
        p.st = st;
        p.on = true;
        tx({ t: 'lr' });
      }
    } else if (p.on) {
      if (p.st) {
        const i = S.indexOf(p.st);
        if (i >= 0) S.splice(i, 1);
      }
      p.st = null;
      p.on = false;
      pend = [];
      tx({ t: 'lx' });
    }
    p.rs = null;
    {
      const sd = p.sd,
        cost = sd.free ? 0 : C.dashCost,
        cdn = sd.cd || C.dashCD;
      if (p.dcd <= 0 && p.e >= cost) {
        let ok = true;
        if (sd.warp) ok = warp(p);
        else p.dt = C.dashT * (sd.boostK || 1);
        if (ok) {
          if (p.edT <= 0) p.e -= cost;
          p.dcd = cdn;
          p.dcdM = cdn;
          shake(4);
        }
      }
    }
    p.lp = -9;
  } else {
    p.prev = p.on;
    p.rs = p.st;
    setLine(!p.on);
    p.lp = n;
  }
}

function upd(p, dt) {
  if (!p.alive) {
    p.rt -= dt;
    if (p.rt <= 0) respawn(p);
    return;
  }
  p.inv = Math.max(0, p.inv - dt);
  p.shT = Math.max(0, p.shT - dt);
  p.edT = Math.max(0, p.edT - dt);
  p.bgT = Math.max(0, p.bgT - dt);
  {
    const z = p.bgT > 0 ? IT.bigK : 1;
    p.sz += (z - p.sz) * (1 - Math.exp(-12 * dt));
    if (Math.abs(z - p.sz) < 0.01) p.sz = z;
  }
  p.dcd = Math.max(0, p.dcd - dt);
  p.wcd = Math.max(0, p.wcd - dt);
  p.stunT = Math.max(0, p.stunT - dt);
  p.stunImm = Math.max(0, p.stunImm - dt);
  p.blkT = Math.max(0, p.blkT - dt);
  const stn = p.stunT > 0 /* スタン中は操作できない(慣性で流れる) */,
    l = !stn && (K.ArrowLeft || K.KeyA) ? 1 : 0,
    r = !stn && (K.ArrowRight || K.KeyD) ? 1 : 0,
    u = !stn && (K.ArrowUp || K.KeyW) ? 1 : 0,
    d = !stn && (K.ArrowDown || K.KeyS) ? 1 : 0,
    dx = r - l,
    dy = d - u,
    has = dx || dy;
  if (has) {
    let df = Math.atan2(dy, dx) - p.a;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    const tr = (7 - 4.5 * p.b) * dt;
    p.a += Math.max(-tr, Math.min(tr, df));
    const ad = Math.abs(df);
    if (ad < 0.6) p.b = Math.min(1, p.b + 0.35 * p.accK * dt);
    else if (ad > 1.6) p.b = Math.max(0, p.b - 1.2 * dt);
  } else p.b = Math.max(0, p.b - 1.5 * dt);
  const tv = has ? C.vmin + (p.vmax - C.vmin) * p.b : 0;
  p.v += Math.max(-500 * dt, Math.min(450 * p.accK * dt, tv - p.v));
  if (p.dt > 0) {
    p.dt -= dt;
    p.vx = Math.cos(p.a) * C.dashV;
    p.vy = Math.sin(p.a) * C.dashV;
  } else {
    const k = 1 - Math.exp(-p.inert * dt);
    p.vx += (Math.cos(p.a) * p.v - p.vx) * k;
    p.vy += (Math.sin(p.a) * p.v - p.vy) * k;
  }
  const ox = p.x,
    oy = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  let hit = 0;
  const R = C.r * p.sz;
  if (p.x < R) {
    p.x = R;
    hit = 1;
  }
  if (p.x > W - R) {
    p.x = W - R;
    hit = 1;
  }
  if (p.y < R) {
    p.y = R;
    hit = 1;
  }
  if (p.y > H - R) {
    p.y = H - R;
    hit = 1;
  }
  if (hit) {
    if (p.wcd <= 0 && Math.hypot(p.vx, p.vy) > 150) {
      p.vx *= 0.35;
      p.vy *= 0.35;
      p.v *= 0.35;
      p.b *= 0.3;
      shake(6);
    }
    p.wcd = 0.25;
  }
  trapFx(p, dt);
  burnCheck(p, ox, oy);
  if (p.burnN > 0) {
    p.burnT -= dt;
    if (p.burnT <= 0) {
      p.burnT += 1;
      p.burnN--;
      hurt(p, IT.burn.dmg, p.burnBy);
    }
  }
  p.e = Math.min(C.eMax, p.e + (C.regen + C.regenB * p.b) * dt);
  if (p.lock && p.e >= C.eMax) p.lock = false;
  if (p.on) {
    if (p.edT <= 0) p.e -= C.drain * dt * (p.sd.lineK || 1);
    if (p.e <= 0) {
      p.e = 0;
      p.lock = true;
      setLine(false);
    } else linePt(p, { x: p.x, y: p.y });
  }
  weaponTick(p, dt);
}

function linePt(p, np) {
  const s = p.st;
  if (!s) return;
  const q = s.pts[s.pts.length - 1],
    dd = Math.hypot(np.x - q.x, np.y - q.y);
  if (dd < C.gap) return;
  if (p.sd.burn && Math.hypot(p.vx, p.vy) >= p.vmax * 0.97)
    np.f = 1; /* オミトースト: 最高速度で引いたラインは燃える */
  let cut = null;
  for (const t of trp)
    if (t.type == 'cutter') {
      const ca = Math.cos(t.a || 0) * 250,
        sa = Math.sin(t.a || 0) * 250,
        I = seg(q, np, { x: t.x - ca, y: t.y - sa }, { x: t.x + ca, y: t.y + sa });
      if (I) {
        cut = I;
        break;
      }
    }
  p.sc += dd * C.S.line;
  p.len += dd;
  if (cut) cutAt(p, cut, np);
  else {
    s.pts.push(np);
    pend.push(np.f ? [rd(np.x), rd(np.y), 1] : [rd(np.x), rd(np.y)]);
    checkSiege(p, s);
  }
}

function checkSiege(p, s) {
  const n = s.pts.length;
  if (n < 4) return;
  const a = s.pts[n - 2],
    b = s.pts[n - 1];
  for (let i = s.base; i < n - 3; i++) {
    const I = seg(a, b, s.pts[i], s.pts[i + 1]);
    if (I) {
      const poly = [I, ...s.pts.slice(i + 1, n - 1)],
        ar = area(poly);
      if (ar >= C.minArea) {
        const tail = s.pts.slice(0, i + 1);
        tail.push(I);
        if (tail.length > 1) S.push({ o: me, pts: tail, end: now, base: 0 });
        s.pts = [I, b];
        s.base = 0;
        pend = [];
        p.sc += C.S.siege;
        p.sg++;
        fx.push({ poly, col: p.col, t: 0 });
        siegeFx(poly, p.col);
        shake(8);
        hs(0.08);
        sendSc();
        tx({
          t: 'sg',
          poly: poly.map(q => [rd(q.x), rd(q.y)]),
          dmg: 10 + 40 * Math.max(0, Math.min(1, (Math.sqrt(ar) - 35) / 315))
        });
      } else s.base = n - 1;
      return;
    }
  }
}

function carveMine(poly) {
  const o = M,
    out = [];
  let ch = false;
  for (const s of S) {
    if (s.o != me) {
      out.push(s);
      continue;
    }
    const act = o.st === s,
      made = [];
    let run = [],
      cut = false;
    const fl = () => {
      if (run.length > 1) made.push({ o: me, pts: run, end: s.end, base: 0 });
      run = [];
    };
    for (const q of s.pts) {
      if (inside(poly, q.x, q.y)) {
        cut = true;
        fl();
      } else run.push(q);
    }
    if (!cut) {
      out.push(s);
      continue;
    }
    ch = true;
    const kept = run.length > 1;
    fl();
    if (act) {
      if (kept) o.st = made[made.length - 1];
      else {
        o.st = { o: me, pts: [{ x: o.x, y: o.y }], end: null, base: 0 };
        made.push(o.st);
      }
    }
    out.push(...made);
  }
  S = out;
  return ch;
}

function hurt(p, dmg, by, kd) {
  /* 戻り値: ダメージが通ったらtrue(無敵・シールドで防いだらfalse)。kd: 1=妨害/アイテム由来, 'b'=基本攻撃/炎/トゲ */
  if (p.inv > 0 || !p.alive) return false;
  if (p.shT > 0) {
    let pass = false;
    if (IT.shieldHP > 0 && dmg < 9999) {
      /* シールドは一定量(IT.shieldHP)までダメージを吸収し、割れたら超過分だけ通す */
      p.shHP -= dmg;
      if (p.shHP > 0) {
        dmgPop(p, 'ガード', IC.shield, 16);
        shieldFx(p, false);
        if (!(p.blkT > 0)) {
          tx({ t: 'blk' });
          p.blkT = 0.3;
        }
        return false;
      }
      dmg = -p.shHP;
      pass = dmg > 0;
    }
    p.shT = 0;
    p.shHP = 0;
    p.inv = IT.shieldGrace;
    shake(5);
    fx.push({ boom: { x: p.x, y: p.y, r: 50 }, col: IC.shield, t: 0 });
    shieldFx(p, true);
    toast_('シールドが割れた', IC.shield);
    dmgPop(p, 'ガード', IC.shield, 16);
    tx({ t: 'blk' });
    if (!pass) return false;
  }
  {
    const a = pl[by];
    if (kd === 1 && a && a.sd.trapK) dmg *= a.sd.trapK; /* 九式: 妨害・アイテムのダメージ増 */
    if (p.sd.red && dmg < 9999) dmg *= 1 - p.sd.red; /* タンカー: 一律で軽減 */
  }
  dmgPop(
    p,
    dmg >= 9999 ? '即死' : fmtDmg(dmg),
    '#ff5a5a',
    16 + Math.min(12, dmg * 0.35),
    dmg >= 9999 ? undefined : dmg
  );
  hitFx(p, Math.min(dmg, 60), pl[by] ? pl[by].col : '#fff');
  p.hp -= dmg;
  const k = p.hp <= 0;
  tx({ t: 'hit', by, dmg, kill: k });
  if (k) {
    p.hp = 0;
    p.alive = false;
    p.rt = C.respawn;
    rcx = p.x;
    rcy = p.y;
    p.deaths++;
    p.sc += C.S.death;
    setLine(false);
    p.lock = false;
    clearFx(p);
    deathFx(p);
    feedAdd(by, me);
    banner('撃墜された…', '#ff6a6a', 1.6);
    dshake(dmg, 10);
    hs(0.1);
  } else dshake(dmg, 0, kd === 'b');
  return true;
}
function collide(dt) {
  for (const k in cd) cd[k] = Math.max(0, cd[k] - dt);
  const p = M;
  if (!p.alive) return;
  for (const q of others()) {
    if (!q.alive) continue;
    const dx = q.x - p.x,
      dy = q.y - p.y,
      d = Math.hypot(dx, dy);
    const rr = C.r * (p.sz + q.sz);
    if (d >= rr || d == 0) continue;
    const nx = dx / d,
      ny = dy / d;
    const sh_ = q.mass / (p.mass + q.mass);
    p.x -= nx * (rr - d) * sh_;
    p.y -= ny * (rr - d) * sh_; /* 重い相手ほど自分が弾かれる */
    if (cd[q.i] > 0) continue;
    const qs = q.dash ? C.dashV : Math.hypot(q.vx, q.vy),
      front = -(Math.cos(q.a) * nx + Math.sin(q.a) * ny) > 0.5 && qs > 60,
      mine = Math.cos(p.a) * nx + Math.sin(p.a) * ny > 0.5 && sp(p) > 60;
    if (front || mine) {
      cd[q.i] = 0.5;
      hs(0.06);
      shake(7);
      if (front) hurt(p, Math.min(40, 6 + (qs / C.vmax) * 24), q.i);
      const f_ = 1 - 0.8 * sh_;
      p.v *= f_;
      p.vx *= f_;
      p.vy *= f_;
    }
  }
}

function dshake(d, m, soft) {
  /* どんなダメージでも画面を揺らす。連射の弾(soft)は弱めにして揺れっぱなしを避ける */
  sh = Math.max(sh, m || 0, soft ? Math.min(14, 3 + d * 0.9) : Math.min(18, 9 + d * 0.3));
}
/* 被ダメージの浮遊表示。amt を渡すと、同じ相手への短時間の連続ダメージは1つに合算する */
function dmgPop(p, txt, col, size, amt) {
  if (amt !== undefined) {
    const f = dmgTxt.find(f => f.p === p && f.col === col && f.amt !== undefined && f.t < 0.3);
    if (f) {
      f.amt += amt;
      f.txt = fmtDmg(f.amt);
      f.size = Math.max(f.size, size);
      return;
    }
  } else if (dmgTxt.some(f => f.p === p && f.txt === txt && f.t < 0.4)) return;
  dmgTxt.push({
    x: p.x + (Math.random() - 0.5) * 24,
    y: p.y - 18 - C.r * (p.sz - 1),
    t: 0,
    txt,
    col,
    size,
    p,
    amt
  });
}

/* 通常サイズは中心点のみ判定。巨大化中は機体の半径ぶんの円で判定する */
function hitPoly(poly, p) {
  if (inside(poly, p.x, p.y)) return true;
  if (p.sz <= 1.05) return false;
  const r = C.r * p.sz;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
    if (dps(p.x, p.y, poly[j], poly[i]) < r) return true;
  return false;
}
