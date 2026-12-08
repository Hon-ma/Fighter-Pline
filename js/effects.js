/* 戦闘エフェクト(火花・煙・衝撃波・ヒットマーカー・撃破表示・画面フラッシュ)とメニュー背景。
   描画は render.js から呼ぶ。密度は V キーの設定(SFX)に連動する */

let parts = [] /* パーティクル */,
  rings = [] /* 衝撃波リング */,
  marks = [] /* ヒットマーカー(撃った側の画面) */,
  banners = [] /* 中央上の大きな表示(撃破!など) */,
  feed = [] /* キルフィード */,
  dmgFlash = 0 /* 被弾の赤フラッシュ */,
  whiteFlash = 0 /* 撃破などの白フラッシュ */,
  goT = 0 /* GO! の表示残り */,
  lineSpT = 0;
const MAXP = 900,
  efq = () => (SFX == 0 ? 0.35 : SFX == 0.5 ? 0.65 : 1),
  pc = c => (LT && c == '#fff' ? '#ff9f43' : c);

function addP(p) {
  if (parts.length < MAXP) parts.push(p);
}

/* 火花: 放射状に飛ぶ短い線 */
function spark(x, y, col, n, spd, life, ang, spread) {
  n = Math.max(1, Math.round(n * efq()));
  for (let i = 0; i < n; i++) {
    const a = ang === undefined ? Math.random() * 6.283 : ang + (Math.random() - 0.5) * (spread || 0.6),
      v = spd * (0.4 + Math.random() * 0.8);
    addP({
      k: 's',
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      t: 0,
      life: life * (0.6 + Math.random() * 0.6),
      col,
      w: 1.5 + Math.random() * 1.6,
      drag: 2.4
    });
  }
}
/* 光の玉(加算合成) */
function glow(x, y, col, size, life) {
  addP({ k: 'g', x, y, vx: 0, vy: 0, t: 0, life, col, w: size, drag: 0 });
}
/* 煙(広がりながら消える) */
function puff(x, y, col, n, spd, size, life) {
  n = Math.max(1, Math.round(n * efq()));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283,
      v = spd * Math.random();
    addP({
      k: 'p',
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      t: 0,
      life: life * (0.7 + Math.random() * 0.6),
      col,
      w: size * 0.5,
      grow: size,
      drag: 2
    });
  }
}
function ring(x, y, r0, r1, col, life, w) {
  rings.push({ x, y, r0, r1, col, life, t: 0, w: w || 3 });
}
/* 爆発: 衝撃波+火花+煙+閃光 */
function explode(x, y, r, col) {
  ring(x, y, r * 0.12, r, col, 0.38, 4);
  ring(x, y, r * 0.08, r * 0.65, '#fff', 0.24, 2);
  spark(x, y, col, Math.min(42, r / 3), r * 3.4, 0.55);
  spark(x, y, '#fff', 10, r * 2.2, 0.3);
  puff(x, y, '#8a93ab', Math.min(14, r / 10), r * 0.9, r * 0.3, 0.7);
  glow(x, y, col, r * 0.7, 0.2);
}
function banner(txt, col, life) {
  banners.push({ txt, col, t: 0, life: life || 1.3 });
  if (banners.length > 3) banners.shift();
}
function feedAdd(a, b) {
  feed.push({ a, b, t: 0 });
  if (feed.length > 5) feed.shift();
}

/* ---------- イベントごとの演出 ---------- */
/* 被弾(どの画面でも、被弾した機体に出す) */
function hitFx(q, dmg, col) {
  q.hf = 0.14;
  spark(q.x, q.y, col || '#fff', Math.min(16, 3 + dmg * 0.5), 170 + dmg * 4, 0.35);
  if (q === M) dmgFlash = Math.min(0.55, dmgFlash + 0.12 + dmg * 0.012);
}
/* 撃墜 */
function deathFx(q) {
  explode(q.x, q.y, 100, q.col);
  ring(q.x, q.y, 8, 190, '#fff', 0.5, 2);
  spark(q.x, q.y, q.col, 34, 430, 0.9);
  whiteFlash = Math.max(whiteFlash, q === M ? 0.55 : 0.14);
}
function shieldFx(q, broke) {
  const R = C.r * q.sz;
  ring(q.x, q.y, R + 6, R + (broke ? 46 : 26), IC.shield, broke ? 0.4 : 0.28, 2.5);
  spark(q.x, q.y, IC.shield, broke ? 18 : 6, broke ? 260 : 140, 0.35);
}
function muzzleFx(b) {
  const col = bulletCol(b);
  glow(b.x, b.y, col, 5 + b.r * 2, 0.07);
  if (b.dmg >= 2) spark(b.x, b.y, col, 2, 280, 0.12, b.ang, 0.5);
}
function impactFx(x, y, b) {
  const col = bulletCol(b);
  spark(x, y, col, 3 + b.dmg, 210, 0.25);
  glow(x, y, col, 6 + b.dmg, 0.1);
}
function boostFx(q) {
  const cs = Math.cos(q.a),
    sn = Math.sin(q.a);
  ring(q.x - cs * 10, q.y - sn * 10, 6, 48, '#aef0ff', 0.3, 2.5);
  spark(q.x, q.y, '#aef0ff', 10, 330, 0.3, q.a + Math.PI, 1.1);
  glow(q.x, q.y, '#aef0ff', 16, 0.12);
}
function pickupFx(x, y, col, q, type) {
  ring(x, y, 8, 64, col, 0.45, 3);
  spark(x, y, col, 14, 230, 0.5);
  glow(x, y, col, 20, 0.2);
  if (q && type == 'life')
    for (let i = 0; i < 5; i++)
      addP({
        k: 't',
        x: q.x + (Math.random() - 0.5) * 24,
        y: q.y - 8,
        vx: 0,
        vy: -50 - Math.random() * 30,
        t: 0,
        life: 0.9,
        col,
        w: 16,
        txt: '+',
        drag: 0.5
      });
  if (q && (type == 'big' || type == 'drink' || type == 'shield')) ring(q.x, q.y, 10, 70, col, 0.5, 3);
}
function warpFx(x0, y0, x1, y1, col) {
  const n = 12;
  for (let i = 0; i <= n; i++)
    glow(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, col, 9 - i * 0.4, 0.22 + i * 0.012);
  ring(x0, y0, 4, 34, col, 0.3, 2.5);
  ring(x1, y1, 4, 34, col, 0.3, 2.5);
}
function stunFx(q) {
  ring(q.x, q.y, 6, 44, '#ffe15a', 0.35, 3);
  spark(q.x, q.y, '#ffe15a', 10, 200, 0.35);
}
/* シージング成立: 輪の縁から火花、中心から衝撃波 */
function siegeFx(poly, col) {
  let cx = 0,
    cy = 0;
  poly.forEach(p => {
    cx += p.x;
    cy += p.y;
  });
  cx /= poly.length;
  cy /= poly.length;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j],
      b = poly[i],
      d = Math.hypot(b.x - a.x, b.y - a.y),
      n = Math.max(1, Math.min(6, Math.round(d / 70)));
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n,
        x = a.x + (b.x - a.x) * u,
        y = a.y + (b.y - a.y) * u;
      spark(x, y, col, 2, 150, 0.4, Math.atan2(y - cy, x - cx), 0.9);
    }
  }
  ring(cx, cy, 10, Math.min(300, Math.sqrt(area(poly) / Math.PI) * 1.1), col, 0.5, 3);
}

/* ---------- 毎フレームの更新 ---------- */
function partsTick(dt) {
  for (const p of parts) {
    p.t += dt;
    const d = Math.exp(-(p.drag || 0) * dt);
    p.vx *= d;
    p.vy *= d;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  parts = parts.filter(p => p.t < p.life);
  rings.forEach(r => (r.t += dt));
  rings = rings.filter(r => r.t < r.life);
  marks.forEach(m => (m.t += dt));
  marks = marks.filter(m => m.t < 0.35);
  banners.forEach(b => (b.t += dt));
  banners = banners.filter(b => b.t < b.life);
  feed.forEach(f => (f.t += dt));
  feed = feed.filter(f => f.t < 5);
  dmgFlash = Math.max(0, dmgFlash - dt * 2.6);
  whiteFlash = Math.max(0, whiteFlash - dt * 3.5);
  goT = Math.max(0, goT - dt);
  for (const q of Object.values(pl)) q.hf = Math.max(0, (q.hf || 0) - dt);
  if (sub != 'fight') return;
  /* 継続演出: エンジンの炎・ミサイルの煙・ライン先端の火花 */
  for (const q of Object.values(pl)) {
    if (!q.alive) continue;
    const spd = Math.hypot(q.vx, q.vy),
      bst = q === M ? q.dt > 0 : q.dash;
    if (bst && !q.wb) boostFx(q);
    q.wb = bst;
    const thr = Math.min(1.6, Math.max(0, (spd - 90) / 460)) * (bst ? 1.7 : 1);
    q.fa = (q.fa || 0) + dt * 70 * thr * efq();
    const cs = Math.cos(q.a),
      sn = Math.sin(q.a),
      R = C.r * q.sz;
    while (q.fa >= 1) {
      q.fa--;
      const back = R * 1.1 + Math.random() * 3,
        j = (Math.random() - 0.5) * 4 * q.sz,
        v = 70 + spd * 0.25;
      addP({
        k: 'f',
        x: q.x - cs * back - sn * j,
        y: q.y - sn * back + cs * j,
        vx: -cs * v + (Math.random() - 0.5) * 30,
        vy: -sn * v + (Math.random() - 0.5) * 30,
        t: 0,
        life: bst ? 0.32 : 0.26,
        col: bst ? '#aef0ff' : q.col,
        w: (bst ? 4.2 : 3) * Math.sqrt(q.sz),
        drag: 3
      });
    }
  }
  for (const m of ms) {
    if (m.done) continue;
    m.sa = (m.sa || 0) + dt * 50 * efq();
    while (m.sa >= 1) {
      m.sa--;
      const cs = Math.cos(m.a),
        sn = Math.sin(m.a);
      addP({
        k: 'p',
        x: m.x - cs * 5,
        y: m.y - sn * 5,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14,
        t: 0,
        life: 0.6,
        col: '#8a93ab',
        w: 2.5,
        grow: 8,
        drag: 1
      });
      if (Math.random() < 0.6)
        addP({
          k: 'f',
          x: m.x - cs * 7,
          y: m.y - sn * 7,
          vx: -cs * 40,
          vy: -sn * 40,
          t: 0,
          life: 0.18,
          col: (IT.ms.kinds[m.k] || IT.ms.kinds[0]).col,
          w: 3,
          drag: 2
        });
    }
  }
  lineSpT -= dt;
  if (lineSpT <= 0) {
    lineSpT = 0.05;
    for (const s of S)
      if (s.end == null && s.pts.length) {
        const q = s.pts[s.pts.length - 1];
        spark(q.x, q.y, COL[s.o], 1, 90, 0.25);
      }
  }
}

/* ---------- 描画(ワールド座標) ---------- */
/* layer 'under'=炎と煙(機体の下) / 'over'=火花・光・文字(機体の上) */
function drawParts(layer) {
  g.save();
  g.lineCap = 'round';
  const under = layer == 'under';
  for (const p of parts) {
    const isUnder = p.k == 'p' || p.k == 'f';
    if (isUnder != under) continue;
    const u = p.t / p.life,
      a = 1 - u;
    if (p.k == 'p') {
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.26 * a;
      g.fillStyle = LT ? '#7a8399' : p.col;
      g.beginPath();
      g.arc(p.x, p.y, p.w + p.grow * u, 0, 6.3);
      g.fill();
      continue;
    }
    g.globalCompositeOperation = LT ? 'source-over' : 'lighter';
    if (p.k == 's') {
      g.globalAlpha = a;
      g.strokeStyle = pc(p.col);
      g.lineWidth = p.w * (1 - u * 0.5);
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      g.stroke();
    } else if (p.k == 'g' || p.k == 'f') {
      g.globalAlpha = (p.k == 'f' ? 0.75 : 0.55) * a;
      g.fillStyle = pc(p.col);
      g.beginPath();
      g.arc(p.x, p.y, Math.max(0.5, p.w * (p.k == 'f' ? 1 - u * 0.7 : 1 + u * 0.4)), 0, 6.3);
      g.fill();
    } else if (p.k == 't') {
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = a;
      g.fillStyle = p.col;
      g.font = `bold ${p.w}px system-ui`;
      g.textAlign = 'center';
      g.fillText(p.txt, p.x, p.y);
    }
  }
  g.restore();
}
function drawRings() {
  g.save();
  for (const r of rings) {
    const u = r.t / r.life,
      e = 1 - (1 - u) * (1 - u);
    g.globalAlpha = (1 - u) * 0.9;
    g.strokeStyle = pc(r.col);
    g.lineWidth = r.w * (1 - u * 0.6);
    g.beginPath();
    g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, 6.3);
    g.stroke();
  }
  g.restore();
}
/* ヒットマーカー: 当てた相手の位置に×印が広がる(撃破は赤く大きく) */
function drawMarks() {
  g.save();
  g.lineCap = 'round';
  for (const m of marks) {
    const u = m.t / 0.35,
      r0 = 5 + 12 * u,
      r1 = r0 + (m.kill ? 14 : 9);
    g.globalAlpha = 1 - u;
    g.strokeStyle = m.kill ? '#ff4040' : LT ? '#222' : '#fff';
    g.lineWidth = m.kill ? 3.5 : 2.5;
    g.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      g.moveTo(m.x + Math.cos(a) * r0, m.y + Math.sin(a) * r0);
      g.lineTo(m.x + Math.cos(a) * r1, m.y + Math.sin(a) * r1);
    }
    g.stroke();
  }
  g.restore();
}
/* ライン先端の光(描いている最中) */
function drawLineHeads() {
  g.save();
  if (!LT) g.globalCompositeOperation = 'lighter';
  for (const s of S) {
    if (s.end != null || !s.pts.length) continue;
    const q = s.pts[s.pts.length - 1],
      pulse = 1 + 0.25 * Math.sin(now * 18 + s.o);
    g.fillStyle = COL[s.o];
    g.globalAlpha = 0.28;
    g.beginPath();
    g.arc(q.x, q.y, 11 * pulse, 0, 6.3);
    g.fill();
    g.globalAlpha = 0.9;
    g.beginPath();
    g.arc(q.x, q.y, 4.5, 0, 6.3);
    g.fill();
  }
  g.restore();
}

/* ---------- 描画(画面座標) ---------- */
function rrect(x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function edgeGlow(rgb, a) {
  const r1 = Math.hypot(VW, VH) / 2,
    gr = g.createRadialGradient(VW / 2, VH / 2, r1 * 0.42, VW / 2, VH / 2, r1);
  gr.addColorStop(0, `rgba(${rgb},0)`);
  gr.addColorStop(1, `rgba(${rgb},${a})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, VW, VH);
}
function drawScreenFx() {
  const p = M;
  if (dmgFlash > 0.01) edgeGlow('255,40,40', dmgFlash);
  if (p && p.alive && sub == 'fight') {
    const f = p.hp / p.mhp;
    if (f < 0.3)
      edgeGlow(
        '255,40,40',
        (0.1 + 0.1 * Math.sin(now * 7)) * (1 - f / 0.3) + 0.03
      ); /* HPが少ないと縁が脈打つ */
  }
  if (whiteFlash > 0.01) {
    g.globalAlpha = Math.min(0.6, whiteFlash);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, VW, VH);
    g.globalAlpha = 1;
  }
}
function drawBanners() {
  let y = 124;
  g.textAlign = 'center';
  g.lineJoin = 'round';
  for (const b of banners) {
    const u = b.t / b.life,
      pop = u < 0.12 ? 0.6 + (u / 0.12) * 0.6 : 1.2 - 0.2 * Math.min(1, (u - 0.12) * 5);
    g.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25;
    g.font = `900 ${Math.round(34 * pop)}px "Segoe UI",system-ui,sans-serif`;
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(0,0,0,.65)';
    g.strokeText(b.txt, VW / 2, y);
    g.fillStyle = b.col;
    g.fillText(b.txt, VW / 2, y);
    y += 42;
  }
  g.globalAlpha = 1;
}
/* キルフィード(右上のスコアの下) */
function drawFeed() {
  let y = 22 + 18 * Object.keys(pl).length + 28;
  g.font = '12px system-ui';
  g.textAlign = 'right';
  for (const f of feed) {
    const a = pl[f.a],
      b = pl[f.b];
    if (!b) continue;
    g.globalAlpha = f.t < 4 ? 1 : 1 - (f.t - 4);
    let x = VW - 16;
    g.fillStyle = b.col;
    g.fillText(b.name, x, y);
    x -= g.measureText(b.name).width + 6;
    g.fillStyle = '#9aa6c4';
    const mk = a && f.a != f.b ? '▶' : '✖';
    g.fillText(mk, x, y);
    if (a && f.a != f.b) {
      x -= g.measureText(mk).width + 6;
      g.fillStyle = a.col;
      g.fillText(a.name, x, y);
    }
    y += 16;
  }
  g.globalAlpha = 1;
}
/* 開始カウントダウン(3・2・1) */
function drawCountdown() {
  const n = Math.max(1, Math.ceil(cdT)),
    u = n - cdT,
    pop = 1.5 - 0.5 * Math.min(1, u * 4);
  g.save();
  g.textAlign = 'center';
  g.globalAlpha = 1 - Math.max(0, (u - 0.7) / 0.3);
  g.strokeStyle = '#4fd1ff';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(VW / 2, VH / 2 - 14, 46 + u * 130, 0, 6.3);
  g.globalAlpha *= 0.5 * (1 - u);
  g.stroke();
  g.globalAlpha = 1 - Math.max(0, (u - 0.7) / 0.3);
  g.font = `900 ${Math.round(110 * pop)}px "Segoe UI",system-ui,sans-serif`;
  g.lineWidth = 8;
  g.strokeStyle = 'rgba(0,0,0,.6)';
  g.strokeText(n, VW / 2, VH / 2 + 24);
  g.fillStyle = FG();
  g.fillText(n, VW / 2, VH / 2 + 24);
  g.font = '700 14px system-ui';
  g.fillStyle = '#9fb3e6';
  g.fillText('TURN ' + turnN + ' / ' + turnTot + '   READY', VW / 2, VH / 2 + 60);
  g.restore();
}
function drawGo() {
  const u = 1 - goT / 0.9,
    pop = 1.7 - 0.7 * Math.min(1, u * 5);
  g.save();
  g.textAlign = 'center';
  g.globalAlpha = Math.min(1, goT / 0.35);
  g.strokeStyle = '#7dffb0';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(VW / 2, VH / 2 - 14, 40 + u * 260, 0, 6.3);
  g.globalAlpha *= 0.6 * (1 - u);
  g.stroke();
  g.globalAlpha = Math.min(1, goT / 0.35);
  g.font = `900 ${Math.round(96 * pop)}px "Segoe UI",system-ui,sans-serif`;
  g.lineWidth = 8;
  g.strokeStyle = 'rgba(0,0,0,.6)';
  g.strokeText('GO!', VW / 2, VH / 2 + 20);
  g.fillStyle = '#7dffb0';
  g.fillText('GO!', VW / 2, VH / 2 + 20);
  g.restore();
}
/* ターン終了の集計パネル */
function drawTurnEnd() {
  const x = VW / 2 - 190,
    y = VH / 2 - 62;
  g.save();
  g.globalAlpha = 0.92;
  const gr = g.createLinearGradient(0, y, 0, y + 124);
  gr.addColorStop(0, 'rgba(26,36,64,.95)');
  gr.addColorStop(1, 'rgba(10,15,30,.96)');
  g.fillStyle = gr;
  rrect(x, y, 380, 124, 16);
  g.fill();
  g.strokeStyle = 'rgba(110,150,255,.4)';
  g.lineWidth = 1.5;
  g.stroke();
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.fillStyle = '#9fb3e6';
  g.font = '700 12px system-ui';
  g.fillText('TURN ' + turnN + ' / ' + turnTot + '  FINISH', VW / 2, y + 26);
  g.fillStyle = '#fff';
  g.font = '900 30px "Segoe UI",system-ui,sans-serif';
  g.fillText('+' + rd(tres.g) + (tres.b ? '   ボーナス +' + tres.b : ''), VW / 2, y + 68);
  g.fillStyle = '#8fa0cc';
  g.font = '13px system-ui';
  g.fillText(turnN < turnTot ? 'まもなく次のターン' : '集計中…', VW / 2, y + 100);
  g.restore();
}

/* ---------- メニュー背景(アトラクト): 機体が線を引きながら飛び交う ---------- */
let att = null;
function drawAttract() {
  const t = performance.now() / 1000;
  if (!att) {
    att = { last: t, ships: [] };
    const ids = SH.map(s => s.id);
    for (let i = 0; i < 9; i++)
      att.ships.push({
        id: ids[(i * 3) % ids.length],
        col: COLD[i % 4],
        x: Math.random() * VW,
        y: Math.random() * VH,
        a: Math.random() * 6.283,
        sp: 120 + Math.random() * 160,
        ph: Math.random() * 10,
        tr: [],
        ta: 0
      });
  }
  const dt = Math.min(0.05, t - att.last);
  att.last = t;
  g.globalAlpha = 1;
  g.fillStyle = '#080b14';
  g.fillRect(0, 0, VW, VH);
  const gr = g.createRadialGradient(VW / 2, VH * 0.4, 30, VW / 2, VH * 0.4, 560);
  gr.addColorStop(0, 'rgba(60,110,230,.26)');
  gr.addColorStop(1, 'rgba(8,11,20,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, VW, VH);
  g.strokeStyle = '#141d36';
  g.lineWidth = 1;
  g.beginPath();
  const off = (t * 22) % 80;
  for (let x = -80 + off; x < VW + 80; x += 80) {
    g.moveTo(x, 0);
    g.lineTo(x, VH);
  }
  for (let y = -80 + off * 0.6; y < VH + 80; y += 80) {
    g.moveTo(0, y);
    g.lineTo(VW, y);
  }
  g.stroke();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const s of att.ships) {
    s.a += Math.sin(t * 0.55 + s.ph) * 1.25 * dt;
    s.x += Math.cos(s.a) * s.sp * dt;
    s.y += Math.sin(s.a) * s.sp * dt;
    let wrap = false;
    if (s.x < -70) ((s.x = VW + 70), (wrap = true));
    else if (s.x > VW + 70) ((s.x = -70), (wrap = true));
    if (s.y < -70) ((s.y = VH + 70), (wrap = true));
    else if (s.y > VH + 70) ((s.y = -70), (wrap = true));
    if (wrap) s.tr.length = 0;
    s.ta -= dt;
    if (s.ta <= 0) {
      s.ta = 0.03;
      s.tr.push({ x: s.x, y: s.y });
      if (s.tr.length > 80) s.tr.shift();
    }
    const n = s.tr.length;
    for (let i = 1; i < n; i++) {
      const u = i / n;
      g.globalAlpha = u * 0.5;
      g.strokeStyle = s.col;
      g.lineWidth = 1 + u * 3;
      g.beginPath();
      g.moveTo(s.tr[i - 1].x, s.tr[i - 1].y);
      g.lineTo(s.tr[i].x, s.tr[i].y);
      g.stroke();
    }
    g.save();
    g.translate(s.x, s.y);
    g.rotate(s.a);
    g.scale(0.95, 0.95);
    g.globalAlpha = 0.22;
    g.fillStyle = s.col;
    g.scale(1.5, 1.5);
    g.beginPath();
    shapePath(s.id);
    g.fill();
    g.scale(1 / 1.5, 1 / 1.5);
    g.globalAlpha = 0.95;
    g.beginPath();
    shapePath(s.id);
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
  const r1 = Math.hypot(VW, VH) / 2,
    vg = g.createRadialGradient(VW / 2, VH / 2, r1 * 0.5, VW / 2, VH / 2, r1);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = vg;
  g.fillRect(0, 0, VW, VH);
}
