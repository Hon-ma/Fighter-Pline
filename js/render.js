/* 描画: 妨害・アイテム・ミサイル・HUD・ミニマップ */

function drawTrap(t, al) {
  const col = COL[t.o];
  g.save();
  g.translate(t.x, t.y);
  g.rotate(t.a || 0);
  g.globalAlpha = al;
  g.strokeStyle = col;
  g.fillStyle = col;
  g.lineWidth = 3;
  switch (t.type) {
    case 'wall': {
      g.globalAlpha = al * 0.3;
      g.fillRect(-200, -7, 400, 14);
      g.globalAlpha = al;
      g.lineWidth = 2.5;
      g.strokeRect(-200, -7, 400, 14);
      g.lineWidth = 2;
      g.beginPath();
      for (let x = -200; x <= 186; x += 14) {
        g.moveTo(x, 7);
        g.lineTo(x + 14, -7);
      }
      g.stroke();
      g.fillRect(-206, -11, 10, 22);
      g.fillRect(196, -11, 10, 22);
      break;
    }
    case 'saw': {
      g.lineWidth = 2;
      g.setLineDash([8, 8]);
      g.beginPath();
      g.moveTo(-200, 0);
      g.lineTo(200, 0);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(200 * tri(ft * 150), 0, 40, 0, 6.3);
      g.stroke();
      g.globalAlpha = al * 0.4;
      g.fill();
      break;
    }
    case 'glue':
      g.globalAlpha = al * 0.25;
      g.beginPath();
      g.arc(0, 0, 150, 0, 6.3);
      g.fill();
      g.globalAlpha = al;
      g.lineWidth = 2;
      g.stroke();
      break;
    case 'mine': {
      /* 地雷: 設置者本人にだけ感知範囲(75)と爆破範囲(180)を見せる。他人には中心の小さな本体だけ */
      const dor = t.cool > now;
      if (t.o == me) {
        g.globalAlpha = 0.45;
        g.lineWidth = 1;
        g.setLineDash([6, 6]);
        if (!dor) {
          g.beginPath();
          g.arc(0, 0, 75, 0, 6.3);
          g.stroke();
        }
        g.beginPath();
        g.arc(0, 0, 180, 0, 6.3);
        g.stroke();
        g.setLineDash([]);
        if (dor) {
          g.globalAlpha = 0.9;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(0, 0, 22, -1.5708, -1.5708 + 6.2832 * (1 - (t.cool - now) / 10));
          g.stroke();
        }
      }
      g.globalAlpha = al * (dor ? 0.5 : 1);
      g.beginPath();
      g.arc(0, 0, t.pv ? 9 : 5, 0, 6.3);
      g.fill();
      if (t.trig != null) {
        const p = Math.min(1, (now - t.trig) / 0.5);
        g.setLineDash([]);
        g.globalAlpha = 0.9;
        g.strokeStyle = '#ff3030';
        g.fillStyle = '#ff3030';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 180, 0, 6.3);
        g.stroke();
        g.globalAlpha = 0.2 + 0.2 * Math.sin(now * 40);
        g.beginPath();
        g.arc(0, 0, 180 * (1 - p) + 10, 0, 6.3);
        g.fill();
      }
      break;
    }
    case 'cutter':
      g.lineWidth = 10;
      g.setLineDash([14, 10]);
      g.beginPath();
      g.moveTo(-250, 0);
      g.lineTo(250, 0);
      g.stroke();
      break;
    case 'panel':
      g.globalAlpha = al * 0.25;
      g.fillRect(-150, -60, 300, 120);
      g.globalAlpha = al;
      g.beginPath();
      for (let x = -110; x <= 90; x += 70) {
        g.moveTo(x, -30);
        g.lineTo(x + 30, 0);
        g.lineTo(x, 30);
      }
      g.stroke();
      break;
    case 'laser': {
      const ph = sub == 'fight' ? lph(t) : 2;
      g.fillRect(-14, -14, 28, 28);
      g.fillRect(14, -5, 16, 10);
      g.fillStyle = BG();
      g.fillRect(-7, -7, 14, 14);
      g.fillStyle = col;
      g.fillRect(-4, -4, 8, 8);
      if (ph < 1) {
        g.lineWidth = 2;
        g.setLineDash([10, 8]);
        g.globalAlpha = 0.35 + 0.5 * ph;
        g.beginPath();
        g.moveTo(30, 0);
        g.lineTo(1500, 0);
        g.stroke();
      } else if (ph < 1.4) {
        g.setLineDash([]);
        const fl = 0.85 + 0.15 * Math.sin(now * 80);
        g.beginPath();
        g.moveTo(30, 0);
        g.lineTo(1500, 0);
        g.globalAlpha = 0.3 * fl;
        g.lineWidth = 40;
        g.stroke();
        g.globalAlpha = 0.9 * fl;
        g.lineWidth = 16;
        g.stroke();
        g.strokeStyle = FG();
        g.globalAlpha = 1;
        g.lineWidth = 6;
        g.stroke();
      } else {
        g.lineWidth = 2;
        g.setLineDash([4, 10]);
        g.globalAlpha = al * 0.4;
        g.beginPath();
        g.moveTo(30, 0);
        g.lineTo(700, 0);
        g.stroke();
      }
      break;
    }
    case 'hole': {
      g.beginPath();
      g.arc(0, 0, 18, 0, 6.3);
      g.fill();
      g.rotate(now * 1.5);
      g.lineWidth = 1.5;
      g.setLineDash([5, 7]);
      g.beginPath();
      g.arc(0, 0, 350, 0, 6.3);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 180, 0, 6.3);
      g.stroke();
    }
  }
  g.setLineDash([]);
  g.restore();
}

function drawTraps() {
  for (const t of trp) {
    const carry = t.tn < turnN,
      fight = sub == 'fight' || sub == 'cd' || sub == 'gap';
    let al = fight ? 0.8 : carry ? 0.3 : 0.6;
    if (t.type == 'mine' && t.trig == null) al = t.o == me ? 0.3 : 0.15; /* 地雷はほぼ見えない */
    drawTrap(t, al);
  }
}

function drawRespawn(dead, zs) {
  const u = 1 / zs;
  if (dead)
    for (const q of Object.values(pl))
      if (q.alive) {
        g.globalAlpha = 1;
        g.fillStyle = q.col;
        g.beginPath();
        g.arc(q.x, q.y, 6 * u, 0, 6.3);
        g.fill();
      }
  for (const q of others()) {
    const c = rcs[q.i];
    if (!c || q.alive || sub != 'fight') continue;
    g.globalAlpha = 0.25;
    g.strokeStyle = q.col;
    g.fillStyle = q.col;
    g.lineWidth = 2 * u;
    g.beginPath();
    g.arc(c.x, c.y, 14 * u, 0, 6.3);
    g.stroke();
    g.font = 11 * u + 'px system-ui';
    g.textAlign = 'center';
    g.fillText(q.name, c.x, c.y - 20 * u);
  }
  if (dead) {
    g.globalAlpha = 1;
    g.strokeStyle = M.col;
    g.fillStyle = M.col;
    g.lineWidth = 2.5 * u;
    g.beginPath();
    g.arc(rcx, rcy, 16 * u, 0, 6.3);
    g.stroke();
    g.save();
    g.translate(rcx, rcy);
    g.rotate(Math.atan2(H / 2 - rcy, W / 2 - rcx));
    g.scale(0.9 * u, 0.9 * u);
    g.beginPath();
    g.moveTo(16, 0);
    g.lineTo(-11, -10);
    g.lineTo(-6, 0);
    g.lineTo(-11, 10);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

function drawPreviews() {
  if (sub != 'place') return;
  for (const q of Object.values(pl)) {
    const [sx, sy] = spn(q.i);
    g.globalAlpha = 0.25;
    g.strokeStyle = q.col;
    g.lineWidth = 2;
    g.setLineDash([10, 10]);
    g.beginPath();
    g.arc(sx, sy, 250, 0, 6.3);
    g.stroke();
    g.setLineDash([]);
  }
  g.globalAlpha = 1;
  for (const q of Object.values(pl)) {
    if (ready[q.i] || !picks[q.i]) continue;
    let c;
    if (q === M) c = { x: view.x - VW / 2 + mx, y: view.y - VH / 2 + my, a: myA };
    else c = curs[q.i];
    if (!c) continue;
    drawTrap({ type: picks[q.i], x: c.x, y: c.y, a: c.a, o: q.i, pv: true }, 0.55);
    g.globalAlpha = 1;
    g.fillStyle = q.col;
    g.font = '11px system-ui';
    g.textAlign = 'center';
    g.fillText(q.name, c.x, c.y - 24);
    if (q === M && !validPos(c.x, c.y)) {
      g.strokeStyle = '#ff4040';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(c.x, c.y, 26, 0, 6.3);
      g.moveTo(c.x - 18, c.y - 18);
      g.lineTo(c.x + 18, c.y + 18);
      g.stroke();
    }
  }
}

function hudPlace() {
  g.textAlign = 'center';
  g.fillStyle = FG();
  g.font = 'bold 20px system-ui';
  if (sub == 'place') g.fillText('設置フェーズ  残り ' + Math.ceil(placeT) + '秒', VW / 2, 28);
  g.font = '12px system-ui';
  g.fillStyle = '#9aa6c4';
  g.fillText('ターン ' + turnN + '/' + turnTot, VW / 2, 46);
  g.font = '13px system-ui';
  g.fillText(
    placed
      ? '他のプレイヤーを待っています'
      : 'クリックで設置(1回のみ) / Q・E 回転 / WASDでカメラ移動 / ミニマップをクリックでジャンプ',
    VW / 2,
    VH - 16
  );
  if (placed) {
    g.fillStyle = '#ffd54a';
    g.font = 'bold 34px system-ui';
    g.fillText('準備完了！', VW / 2, VH - 48);
  } else if (picks[me]) {
    g.fillStyle = M.col;
    g.font = 'bold 14px system-ui';
    g.textAlign = 'left';
    g.fillText('設置するもの: ' + TR[picks[me]].n, 16, 28);
  }
  g.textAlign = 'right';
  g.font = 'bold 13px system-ui';
  let y = 22;
  ros.forEach(r => {
    g.fillStyle = COL[r.slot];
    g.fillText(r.name + (ready[r.slot] ? '  準備完了' : '  設置中…'), VW - 16, y);
    y += 18;
  });
}

function drawIcon(ty, s) {
  g.save();
  g.scale(s, s);
  g.fillStyle = g.strokeStyle = IC[ty];
  g.lineWidth = 2;
  g.lineJoin = 'round';
  g.beginPath();
  switch (ty) {
    case 'missile':
      g.rotate(-0.785);
      g.moveTo(12, 0);
      g.lineTo(-2, -5);
      g.lineTo(-10, -5);
      g.lineTo(-10, 5);
      g.lineTo(-2, 5);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(-10, -5);
      g.lineTo(-14, -9);
      g.moveTo(-10, 5);
      g.lineTo(-14, 9);
      g.stroke();
      break;
    case 'drink':
      g.moveTo(3, -13);
      g.lineTo(-7, 2);
      g.lineTo(-1, 2);
      g.lineTo(-4, 13);
      g.lineTo(8, -4);
      g.lineTo(1, -4);
      g.closePath();
      g.fill();
      break;
    case 'shield':
      g.moveTo(0, -12);
      g.lineTo(10, -8);
      g.lineTo(9, 2);
      g.quadraticCurveTo(7, 10, 0, 13);
      g.quadraticCurveTo(-7, 10, -9, 2);
      g.lineTo(-10, -8);
      g.closePath();
      g.stroke();
      g.globalAlpha = 0.35;
      g.fill();
      break;
    case 'life':
      g.rect(-3, -11, 6, 22);
      g.rect(-11, -3, 22, 6);
      g.fill();
      break;
    case 'burn':
      g.moveTo(0, -13);
      g.quadraticCurveTo(10, -3, 7, 6);
      g.quadraticCurveTo(4, 13, 0, 12);
      g.quadraticCurveTo(-8, 12, -8, 3);
      g.quadraticCurveTo(-8, -3, -3, -6);
      g.quadraticCurveTo(-3, -10, 0, -13);
      g.fill();
      break;
    case 'big':
      g.arc(-4, 4, 4, 0, 6.3);
      g.fill();
      g.beginPath();
      g.moveTo(1, -1);
      g.lineTo(11, -11);
      g.moveTo(4, -11);
      g.lineTo(11, -11);
      g.lineTo(11, -4);
      g.stroke();
      break;
  }
  g.restore();
}

function drawItems() {
  for (const it of items) {
    const a = now - it.t0;
    if (a < it.w) {
      const u = a / it.w;
      g.save();
      g.translate(it.x, it.y);
      g.strokeStyle = '#9aa6c4';
      g.lineWidth = 2;
      g.globalAlpha = 0.3 + 0.2 * Math.sin(now * 10);
      g.setLineDash([5, 6]);
      g.beginPath();
      g.arc(0, 0, IT.pick + 8, 0, 6.3);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 0.45;
      g.beginPath();
      g.arc(0, 0, IT.pick + 8 + 30 * (1 - u), 0, 6.3);
      g.stroke();
      g.restore();
      continue;
    }
    if (it.w + it.l - a < 3 && Math.floor(now * 8) % 2) continue;
    g.save();
    g.translate(it.x, it.y + Math.sin(now * 3 + it.id) * 2);
    g.fillStyle = g.strokeStyle = IC[it.type];
    g.globalAlpha = 0.2;
    g.beginPath();
    g.arc(0, 0, IT.pick, 0, 6.3);
    g.fill();
    g.globalAlpha = 0.9;
    g.lineWidth = 2;
    g.stroke();
    drawIcon(it.type, 1);
    g.globalAlpha = 0.85;
    g.fillStyle = FG();
    g.font = '11px system-ui';
    g.textAlign = 'center';
    g.fillText(IN[it.type], 0, IT.pick + 14);
    g.restore();
  }
  g.globalAlpha = 1;
}

function drawMissiles() {
  g.save();
  g.lineCap = 'round';
  for (const m of ms) {
    for (let i = 1; i < m.tr.length; i++) {
      g.globalAlpha = (0.6 * i) / m.tr.length;
      g.strokeStyle = (IT.ms.kinds[m.k] || IT.ms.kinds[0]).col;
      g.lineWidth = 2 + (2 * i) / m.tr.length;
      g.beginPath();
      g.moveTo(m.tr[i - 1].x, m.tr[i - 1].y);
      g.lineTo(m.tr[i].x, m.tr[i].y);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.save();
    g.translate(m.x, m.y);
    g.rotate(m.a);
    g.fillStyle = COL[m.o];
    g.strokeStyle = (IT.ms.kinds[m.k] || IT.ms.kinds[0]).col;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(9, 0);
    g.lineTo(-6, -5);
    g.lineTo(-3, 0);
    g.lineTo(-6, 5);
    g.closePath();
    g.fill();
    g.stroke();
    if (isThreat(m)) {
      g.strokeStyle = '#ff3030';
      g.lineWidth = 1.5;
      g.globalAlpha = 0.6 + 0.4 * Math.sin(now * 14);
      g.beginPath();
      g.arc(0, 0, 14, 0, 6.3);
      g.stroke();
    }
    g.restore();
  }
  g.restore();
}

function drawAura(q) {
  const sh = q === M ? q.shT > 0 : q.shd,
    ed = q === M ? q.edT > 0 : q.edb,
    R = C.r * q.sz;
  if (sh && !(q === M && q.shT < 2 && Math.floor(now * 8) % 2)) {
    g.save();
    g.translate(q.x, q.y);
    g.fillStyle = g.strokeStyle = IC.shield;
    g.globalAlpha = 0.2;
    g.beginPath();
    g.arc(0, 0, R + 9, 0, 6.3);
    g.fill();
    g.globalAlpha = 0.9;
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }
  if (ed) {
    g.save();
    g.translate(q.x, q.y);
    g.rotate(now * 4);
    g.strokeStyle = IC.drink;
    g.globalAlpha = 0.8;
    g.lineWidth = 2;
    g.setLineDash([4, 6]);
    g.beginPath();
    g.arc(0, 0, R + 15, 0, 6.3);
    g.stroke();
    g.restore();
  }
  if (q === M ? q.burnN > 0 : q.bub) {
    g.save();
    g.translate(q.x, q.y);
    g.strokeStyle = g.fillStyle = IC.burn;
    g.globalAlpha = 0.4 + 0.3 * Math.sin(now * 30);
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, R + 5, 0, 6.3);
    g.stroke();
    g.globalAlpha *= 0.4;
    g.fill();
    g.restore();
  }
  if (q === M ? q.stunT > 0 : q.snb) {
    /* スタン: 頭上を星がまわる */
    g.save();
    g.translate(q.x, q.y - R - 10);
    g.fillStyle = '#ffe15a';
    for (let i = 0; i < 3; i++) {
      const a = now * 6 + i * 2.094;
      g.beginPath();
      g.arc(Math.cos(a) * 10, Math.sin(a) * 3, 2.5, 0, 6.3);
      g.fill();
    }
    g.restore();
  }
  if (q === M && q.aimSpread > 0.02) {
    /* 被弾で射撃がブレている範囲(自分の画面だけ) */
    g.save();
    g.translate(q.x, q.y);
    g.rotate(q.a);
    g.strokeStyle = '#ff7a45';
    g.globalAlpha = 0.4;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(q.aimSpread) * 80, Math.sin(q.aimSpread) * 80);
    g.moveTo(0, 0);
    g.lineTo(Math.cos(q.aimSpread) * 80, -Math.sin(q.aimSpread) * 80);
    g.stroke();
    g.restore();
  }
  g.globalAlpha = 1;
}

function hudFx() {
  const p = M;
  if (!p) return;
  let y = 86;
  [
    ['シールド', 'shield', p.shT, IT.shieldT],
    ['エナジー', 'drink', p.edT, IT.drinkT],
    ['巨大化', 'big', p.bgT, IT.bigT],
    ['炎上', 'burn', p.burnN > 0 ? p.burnN - 1 + p.burnT : 0, IT.burn.n]
  ].forEach(([n, ty, t, T0]) => {
    if (t <= 0) return;
    g.save();
    g.translate(24, y);
    drawIcon(ty, 0.7);
    g.restore();
    bar(40, y - 4, 110, 8, t / T0, IC[ty]);
    g.fillStyle = IC[ty];
    g.font = '11px system-ui';
    g.textAlign = 'left';
    g.fillText(n + ' ' + t.toFixed(1), 156, y + 4);
    y += 20;
  });
  if (toastT > 0) {
    g.globalAlpha = Math.min(1, toastT);
    g.fillStyle = toastC;
    g.font = 'bold 16px system-ui';
    g.textAlign = 'center';
    g.fillText(toast, VW / 2, 72);
    g.globalAlpha = 1;
  }
  if (p.alive) {
    const n = ms.filter(isThreat).length;
    if (n) {
      g.globalAlpha = 0.65 + 0.35 * Math.sin(now * 14);
      g.fillStyle = '#ff5030';
      g.font = 'bold 16px system-ui';
      g.textAlign = 'center';
      g.fillText('⚠ ミサイル接近 ×' + n, VW / 2, toastT > 0 ? 94 : 72);
      g.globalAlpha = 1;
    }
  }
}

function mArrows() {
  for (const m of ms) {
    if (!isThreat(m)) continue;
    const sx = (m.x - view.x) * zm + VW / 2,
      sy = (m.y - view.y) * zm + VH / 2;
    if (sx > 0 && sx < VW && sy > 0 && sy < VH) continue;
    const ex = sx - VW / 2,
      ey = sy - VH / 2,
      s = Math.min((VW / 2 - 24) / Math.abs(ex || 1e-6), (VH / 2 - 24) / Math.abs(ey || 1e-6));
    g.save();
    g.translate(VW / 2 + ex * s, VH / 2 + ey * s);
    g.rotate(Math.atan2(ey, ex));
    g.globalAlpha = 0.6 + 0.4 * Math.sin(now * 14);
    g.fillStyle = '#ff3030';
    g.beginPath();
    g.moveTo(11, 0);
    g.lineTo(-7, -8);
    g.lineTo(-3, 0);
    g.lineTo(-7, 8);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

function bar(x, y, w, h, r, c) {
  g.fillStyle = LT ? '#d5dbe8' : '#161e33';
  rrect(x, y, w, h, h / 2);
  g.fill();
  const v = Math.max(0, Math.min(1, r));
  if (v > 0) {
    g.fillStyle = c;
    rrect(x, y, Math.max(h, w * v), h, h / 2);
    g.fill();
  }
}

function hud() {
  const p = M;
  g.textAlign = 'left';
  bar(16, 16, 220, 10, p.hp / p.mhp, p.col);
  bar(16, 30, 220, 6, p.e / C.eMax, p.lock ? '#888' : '#ffd54a');
  bar(16, 40, 220, 6, 1 - p.dcd / p.dcdM, p.dcd > 0 ? '#4a7a8a' : '#7dffb0');
  {
    const [wr, wc] = wpBar(p);
    bar(16, 50, 220, 6, wr, wc);
  }
  g.font = '10px system-ui';
  g.fillStyle = '#7f8aa8';
  g.fillText('HP / エネルギー / ブースト / 射撃(Shift)', 16, 68);
  g.font = 'bold 13px system-ui';
  g.textAlign = 'right';
  let y = 22;
  Object.values(pl)
    .sort((a, b) => b.sc - a.sc)
    .forEach(q => {
      g.fillStyle = q.col;
      g.fillText(q.name + '  ' + rd(q.sc), VW - 16, y);
      y += 18;
    });
  g.save();
  g.globalAlpha = 0.55;
  g.fillStyle = LT ? '#ffffff' : '#0a0e1a';
  rrect(VW / 2 - 50, 5, 100, 48, 14);
  g.fill();
  g.restore();
  g.textAlign = 'center';
  g.fillStyle = FG();
  g.font = 'bold 22px system-ui';
  g.fillText(Math.ceil(T), VW / 2, 28);
  g.font = '12px system-ui';
  g.fillStyle = '#9aa6c4';
  g.fillText('ターン ' + turnN + '/' + turnTot, VW / 2, 46);
  hudFx();
  speedMeter();
  drawFeed();
  drawBanners();
  if (pop > 0) {
    g.textAlign = 'right';
    g.fillStyle = '#ffd54a';
    g.font = 'bold 13px system-ui';
    g.fillText('ボーナス +' + popV, VW - 16, 22 + 18 * Object.keys(pl).length + 4);
  }
  if (sub == 'fight' && !M.alive) {
    g.save();
    g.globalAlpha = 0.85;
    g.fillStyle = 'rgba(10,14,26,.85)';
    rrect(VW / 2 - 250, VH - 54, 500, 34, 17);
    g.fill();
    g.restore();
    g.textAlign = 'center';
    g.fillStyle = '#ffd54a';
    g.font = 'bold 17px system-ui';
    g.fillText('復活まで ' + Math.ceil(M.rt) + ' 秒 — マウスで復活位置を選ぼう', VW / 2, VH - 31);
  }
  if (sub == 'cd') drawCountdown();
  if (goT > 0 && sub == 'fight') drawGo();
  if (sub == 'gap' && tres) drawTurnEnd();
}

function mini() {
  const mw = 168,
    mh = 105,
    x0 = VW - mw - 12,
    y0 = VH - mh - 12,
    k = mw / W;
  let ov = false;
  for (const q of others())
    if (q.alive) {
      const sx = (q.x - view.x) * zm + VW / 2,
        sy = (q.y - view.y) * zm + VH / 2;
      if (sx > x0 - 10 && sx < x0 + mw + 10 && sy > y0 - 10 && sy < y0 + mh + 10) ov = true;
    }
  g.globalAlpha = ov ? 0.25 : 0.9;
  g.fillStyle = BG();
  g.fillRect(x0, y0, mw, mh);
  g.strokeStyle = '#3a4666';
  g.lineWidth = 1;
  g.strokeRect(x0, y0, mw, mh);
  g.strokeStyle = '#7f8aa8';
  g.strokeRect(
    x0 + (view.x - VW / 2 / zm) * k,
    y0 + (view.y - VH / 2 / zm) * k,
    (VW / zm) * k,
    (VH / zm) * k
  );
  for (const q of Object.values(pl))
    if (q.alive) {
      g.fillStyle = q.col;
      g.beginPath();
      g.arc(x0 + q.x * k, y0 + q.y * k, q === M ? 3.5 : 2.5, 0, 6.3);
      g.fill();
    }
  for (const it of items) {
    const a = now - it.t0;
    if (a >= it.w + it.l) continue;
    g.beginPath();
    g.arc(x0 + it.x * k, y0 + it.y * k, a < it.w ? 2.5 : 3, 0, 6.3);
    if (a < it.w) {
      g.strokeStyle = '#9aa6c4';
      g.lineWidth = 1;
      g.stroke();
    } else {
      g.fillStyle = IC[it.type];
      g.fill();
    }
  }
  for (const m of ms)
    if (isThreat(m)) {
      g.fillStyle = '#ff3030';
      g.fillRect(x0 + m.x * k - 1.5, y0 + m.y * k - 1.5, 3, 3);
    }
  g.globalAlpha = 1;
}

function arrows() {
  for (const q of others()) {
    if (!q.alive) continue;
    const sx = (q.x - view.x) * zm + VW / 2,
      sy = (q.y - view.y) * zm + VH / 2;
    if (sx > 0 && sx < VW && sy > 0 && sy < VH) continue;
    const ex = sx - VW / 2,
      ey = sy - VH / 2,
      s = Math.min((VW / 2 - 24) / Math.abs(ex || 1e-6), (VH / 2 - 24) / Math.abs(ey || 1e-6));
    g.save();
    g.translate(VW / 2 + ex * s, VH / 2 + ey * s);
    g.rotate(Math.atan2(ey, ex));
    g.fillStyle = q.col;
    g.beginPath();
    g.moveTo(11, 0);
    g.lineTo(-7, -8);
    g.lineTo(-7, 8);
    g.closePath();
    g.fill();
    g.restore();
  }
}

function draw() {
  g.setTransform(RS, 0, 0, RS, 0, 0);
  g.globalAlpha = 1;
  if (phase != 'play') {
    drawAttract(); /* メニュー・ロビー・結果の背景 */
    return;
  }
  g.fillStyle = BG();
  g.fillRect(0, 0, VW, VH);
  const dead = deadView(),
    zs = dead ? Math.min(VW / W, VH / H) : zm;
  if (dead) {
    g.translate(
      (Math.random() - 0.5) * sh + (VW - W * zs) / 2,
      (Math.random() - 0.5) * sh + (VH - H * zs) / 2
    );
    g.scale(zs, zs);
  } else {
    g.translate((Math.random() - 0.5) * sh + VW / 2, (Math.random() - 0.5) * sh + VH / 2);
    g.scale(zs, zs);
    g.translate(-view.x, -view.y);
  }
  const hw = VW / 2 / zs,
    hh = VH / 2 / zs,
    x0 = dead ? 0 : Math.max(0, Math.floor((view.x - hw) / 80) * 80),
    x1 = dead ? W : Math.min(W, view.x + hw),
    y0 = dead ? 0 : Math.max(0, Math.floor((view.y - hh) / 80) * 80),
    y1 = dead ? H : Math.min(H, view.y + hh);
  g.strokeStyle = LT ? '#e1e6f0' : '#1a2236';
  g.lineWidth = 1 / zs;
  g.beginPath();
  for (let x = x0; x <= x1; x += 80) {
    g.moveTo(x, y0);
    g.lineTo(x, y1);
  }
  for (let y = y0; y <= y1; y += 80) {
    g.moveTo(x0, y);
    g.lineTo(x1, y);
  }
  g.stroke();
  g.strokeStyle = LT ? '#c9d1e3' : '#222d4a';
  g.lineWidth = 2 / zs;
  g.beginPath();
  for (let x = Math.ceil(x0 / 400) * 400; x <= x1; x += 400) {
    g.moveTo(x, y0);
    g.lineTo(x, y1);
  }
  for (let y = Math.ceil(y0 / 400) * 400; y <= y1; y += 400) {
    g.moveTo(x0, y);
    g.lineTo(x1, y);
  }
  g.stroke();
  g.save();
  g.shadowColor = LT ? '#8d99b5' : '#4fd1ff';
  g.shadowBlur = 18;
  g.strokeStyle = LT ? '#8d99b5' : '#3f86c8';
  g.lineWidth = 4 / zs;
  g.strokeRect(0, 0, W, H);
  g.restore();
  for (const f of fx) {
    g.globalAlpha = 0.35 * (1 - f.t / 0.4);
    g.fillStyle = f.col;
    g.beginPath();
    if (f.boom) g.arc(f.boom.x, f.boom.y, f.boom.r, 0, 6.3);
    else f.poly.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
    g.fill();
    if (f.poly) {
      g.closePath();
      g.globalAlpha = 0.9 * (1 - f.t / 0.4);
      g.strokeStyle = f.col;
      g.lineWidth = 3 / zs;
      g.stroke();
    }
  }
  g.lineJoin = 'round';
  g.lineWidth = 3 / zs;
  for (const s of S) {
    g.globalAlpha = s.end == null ? 1 : Math.max(0, 1 - (now - s.end) / C.fade);
    g.strokeStyle = COL[s.o];
    g.beginPath();
    s.pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
    const al0 = g.globalAlpha;
    g.globalAlpha = al0 * 0.16; /* ラインのにじみ(光) */
    g.lineWidth = 9 / zs;
    g.stroke();
    g.globalAlpha = al0;
    g.lineWidth = 3 / zs;
    g.stroke();
  }
  for (const s of S) {
    let on = false;
    for (let i = 1; i < s.pts.length; i++)
      if (s.pts[i].f) {
        on = true;
        break;
      }
    if (!on) continue; /* 燃えるライン */
    const al = s.end == null ? 1 : Math.max(0, 1 - (now - s.end) / C.fade);
    g.globalAlpha = al * (0.55 + 0.25 * Math.sin(now * 25));
    g.strokeStyle = '#ff6a1f';
    g.lineWidth = 8 / zs;
    g.beginPath();
    for (let i = 1; i < s.pts.length; i++)
      if (s.pts[i].f) {
        g.moveTo(s.pts[i - 1].x, s.pts[i - 1].y);
        g.lineTo(s.pts[i].x, s.pts[i].y);
      }
    g.stroke();
    g.globalAlpha = al;
    g.strokeStyle = '#ffd54a';
    g.lineWidth = 2 / zs;
    g.stroke();
  }
  g.globalAlpha = 1;
  drawLineHeads();
  drawTraps();
  drawItems();
  drawMissiles();
  drawFires();
  drawTrails();
  drawParts('under');
  for (const q of Object.values(pl)) {
    if (!q.alive) continue;
    const iv = q === M ? q.inv > 0 : q.inv;
    if (iv && Math.floor(now * 20) % 2) continue;
    g.save();
    g.translate(q.x, q.y);
    g.rotate(q.a);
    g.scale(0.58 * q.sz, 0.58 * q.sz);
    g.fillStyle = q.col;
    g.beginPath();
    shapePath(q.ship);
    g.fill();
    if (q.hf > 0) {
      g.globalAlpha = Math.min(1, q.hf / 0.1); /* 被弾の瞬間は機体が白く光る */
      g.fillStyle = LT ? '#222' : '#fff';
      g.fill();
      g.globalAlpha = 1;
    }
    if (q === M) {
      g.globalAlpha = 0.6 * q.b;
      g.strokeStyle = q.col;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, 19, 0, 6.3);
      g.stroke();
    }
    g.restore();
    drawAura(q);
    if (q !== M) {
      g.fillStyle = q.col;
      g.font = '11px system-ui';
      g.textAlign = 'center';
      g.fillText(q.name, q.x, q.y - 14 - C.r * (q.sz - 1));
    }
  }
  drawBullets();
  drawParts('over');
  drawRings();
  drawMarks();
  drawPreviews();
  drawDmgTxt();
  drawRespawn(dead, zs);
  g.setTransform(RS, 0, 0, RS, 0, 0);
  g.globalAlpha = 1;
  if (!dead) {
    drawSpeedLines();
    drawVignette();
  }
  drawScreenFx();
  if (M && phase != 'menu' && phase != 'lobby') {
    if (sub == 'pick' || sub == 'place') hudPlace();
    else hud();
    if (!dead) {
      mini();
      arrows();
      mArrows();
    }
  }
}

/* 被ダメージ表示: 自機の頭上にぽんっと出て、浮かびながら消える */
function drawDmgTxt() {
  g.textAlign = 'center';
  g.lineJoin = 'round';
  for (const f of dmgTxt) {
    const u = f.t / 0.9,
      sc = u < 0.15 ? 0.6 + (u / 0.15) * 0.6 : 1.2 - 0.2 * Math.min(1, (u - 0.15) * 3);
    g.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
    g.font = `bold ${Math.round(f.size * sc)}px system-ui`;
    g.lineWidth = 4;
    g.strokeStyle = LT ? '#fff' : '#000';
    g.strokeText(f.txt, f.x, f.y - 34 * u);
    g.fillStyle = f.col;
    g.fillText(f.txt, f.x, f.y - 34 * u);
  }
  g.globalAlpha = 1;
}

/* 弾: 機体色の本体 + 白い芯 + 進行方向の尾 */
function drawBullets() {
  g.save();
  g.lineCap = 'round';
  for (const b of bullets) {
    const sp = Math.hypot(b.vx, b.vy) || 1,
      L = b.sp == 'pierce' ? 60 : Math.min(34, sp * 0.03),
      ux = b.vx / sp,
      uy = b.vy / sp,
      col = bulletCol(b);
    if (b.sp == 'heavy') {
      g.globalAlpha = 0.35;
      g.fillStyle = col;
      g.beginPath();
      g.arc(b.x, b.y, b.r + 5, 0, 6.3);
      g.fill();
    }
    g.globalAlpha = 0.9;
    g.strokeStyle = col;
    g.lineWidth = b.r * 2;
    g.beginPath();
    g.moveTo(b.x - ux * L, b.y - uy * L);
    g.lineTo(b.x, b.y);
    g.stroke();
    g.globalAlpha = 1;
    g.strokeStyle = LT ? '#222' : '#fff';
    g.lineWidth = Math.max(1, b.r * 0.8);
    g.beginPath();
    g.moveTo(b.x - ux * L * 0.4, b.y - uy * L * 0.4);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.restore();
}

/* 炎ゾーン */
function drawFires() {
  for (const f of fires) {
    const u = f.t / f.life;
    g.save();
    g.translate(f.x, f.y);
    g.globalAlpha = (1 - u * 0.6) * (0.28 + 0.1 * Math.sin(now * 20 + f.x));
    g.fillStyle = '#ff7a1f';
    g.beginPath();
    g.arc(0, 0, f.r, 0, 6.3);
    g.fill();
    g.globalAlpha = 0.6 * (1 - u);
    g.strokeStyle = '#ffd54a';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, f.r * (0.75 + 0.1 * Math.sin(now * 14)), 0, 6.3);
    g.stroke();
    g.restore();
  }
}
