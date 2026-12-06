/* スピード演出: 速度メーター・視野ズーム・流れる線・トレイル/残像・周辺減光
   速度は px/s の数値をそのまま km/h として表示する。演出の強さは V キーで 標準→弱→OFF と切り替え */

let SFX = 1 /* 演出の強さ: 1=標準 .5=弱 0=OFF */,
  zm = 1 /* 現在のズーム(1より小さいほど広く見える) */,
  spdD = 0 /* 表示用になめらかにした速度 */,
  sfxF = 0 /* 速度の強さ 0〜1 (200px/sから700px/sで0→1)×SFX */,
  cvx = 0,
  cvy = 0 /* カメラの動き(背景が流れる向き)をなめらかにしたもの */,
  pvx = null,
  pvy = null;

const SFX_TUNE = {
  zoomMax: 0.1 /* 最高速付近でのズームアウト量 */,
  zoomBoost: 0.05 /* ブースト中の追加ズームアウト */,
  dust: 70 /* 流れる線の本数 */,
  trailT: 0.28 /* トレイルが残る秒数 */
};

try {
  const v = localStorage.getItem('sfx');
  if (v !== null && !isNaN(+v)) SFX = +v;
} catch (e) {}

const dust = [];
for (let i = 0; i < SFX_TUNE.dust; i++)
  dust.push({
    x: Math.random() * (VW + 120) - 60,
    y: Math.random() * (VH + 120) - 60,
    s: 1.2 + Math.random() * 1.8,
    a: 0.4 + Math.random() * 0.6
  });

function sfxToggle() {
  SFX = SFX == 1 ? 0.5 : SFX == 0.5 ? 0 : 1;
  try {
    localStorage.setItem('sfx', SFX);
  } catch (e) {}
  toast_('スピード演出: ' + (SFX == 1 ? '標準' : SFX == 0.5 ? '弱' : 'OFF'), '#fff');
}

/* 毎フレーム: 速度・ズーム・流れる線・トレイル履歴の更新 */
function sfxUpdate(dt) {
  const p = M,
    live = phase == 'play' && sub == 'fight' && p && p.alive,
    spd = live ? Math.hypot(p.vx, p.vy) : 0;
  spdD += (spd - spdD) * (1 - Math.exp(-12 * dt));
  sfxF = Math.max(0, Math.min(1, (spdD - 200) / 700)) * SFX;
  /* ズーム: 速いほど・ブースト中ほど視野が広がる。広がるのは速く、戻るのはゆっくり */
  let zt = 1;
  if (live) zt = 1 - SFX_TUNE.zoomMax * sfxF - (p.dt > 0 ? SFX_TUNE.zoomBoost * SFX : 0);
  else zm = 1;
  if (SFX == 0) zm = 1; /* OFFなら即座に等倍 */
  zm += (zt - zm) * (1 - Math.exp(-(zt < zm ? 9 : 2.5) * dt));
  /* 流れる線: 背景と同じ「カメラの動き」に視差(s倍)を付けて流す。自機の速度では動かさない */
  if (pvx === null) {
    pvx = view.x;
    pvy = view.y;
  }
  let dvx = view.x - pvx,
    dvy = view.y - pvy;
  pvx = view.x;
  pvy = view.y;
  if (Math.abs(dvx) > 300 || Math.abs(dvy) > 300) dvx = dvy = 0; /* 復活・ターン開始などのカメラ瞬間移動 */
  if (dt > 0) {
    const kv = 1 - Math.exp(-10 * dt);
    cvx += (dvx / dt - cvx) * kv;
    cvy += (dvy / dt - cvy) * kv;
  }
  for (const d of dust) {
    d.x -= dvx * d.s * zm;
    d.y -= dvy * d.s * zm;
    if (d.x < -60) d.x += VW + 120;
    else if (d.x > VW + 60) d.x -= VW + 120;
    if (d.y < -60) d.y += VH + 120;
    else if (d.y > VH + 60) d.y -= VH + 120;
  }
  /* トレイル用の位置履歴(全プレイヤー) */
  for (const q of Object.values(pl)) {
    if (!q.alive || sub != 'fight') {
      q.th = null;
      continue;
    }
    const th = q.th || (q.th = []),
      l = th[th.length - 1];
    if (l && Math.hypot(q.x - l.x, q.y - l.y) > 300) th.length = 0;
    th.push({ x: q.x, y: q.y, a: q.a, t: now });
    while (th.length && now - th[0].t > SFX_TUNE.trailT) th.shift();
  }
}

/* 流れる線(画面座標): 進行方向と平行な細い線が後ろへ流れる */
function drawSpeedLines() {
  const cs = Math.hypot(cvx, cvy) * zm,
    fc = Math.max(0, Math.min(1, (cs - 200) / 700)) * SFX;
  if (!(phase == 'play' && sub == 'fight') || fc <= 0.02) return;
  const ux = cvx / (Math.hypot(cvx, cvy) || 1),
    uy = cvy / (Math.hypot(cvx, cvy) || 1);
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = LT ? '#51618a' : '#cfe8ff';
  for (const d of dust) {
    const L = Math.min(150, cs * 0.07 * d.s);
    g.globalAlpha = 0.32 * fc * d.a;
    g.lineWidth = 1 + d.s * 0.4;
    g.beginPath();
    g.moveTo(d.x, d.y);
    g.lineTo(d.x + ux * L, d.y + uy * L);
    g.stroke();
  }
  g.restore();
}

/* 周辺減光(画面座標): 速いほど四隅が暗くなって中心に集中する */
function drawVignette() {
  if (sfxF <= 0.03) return;
  const r1 = Math.hypot(VW, VH) / 2,
    gr = g.createRadialGradient(VW / 2, VH / 2, r1 * 0.45, VW / 2, VH / 2, r1);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, LT ? `rgba(60,70,100,${0.35 * sfxF})` : `rgba(0,0,0,${0.6 * sfxF})`);
  g.fillStyle = gr;
  g.fillRect(0, 0, VW, VH);
}

/* トレイルと残像(ワールド座標): 速い機体は尾を引き、ブースト中は残像が出る(他プレイヤーにも) */
function drawTrails() {
  if (SFX <= 0) return;
  for (const q of Object.values(pl)) {
    const th = q.th;
    if (!q.alive || !th || th.length < 3) continue;
    const spd = Math.hypot(q.vx, q.vy),
      boost = q === M ? q.dt > 0 : q.dash,
      f = Math.max(0, Math.min(1, (spd - 220) / 500)) * SFX;
    if (f <= 0.02) continue;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = q.col;
    const n = th.length,
      w = (boost ? 9 : 6) * q.sz;
    for (let i = 1; i < n; i++) {
      const u = i / n;
      g.globalAlpha = (boost ? 0.55 : 0.32) * f * u;
      g.lineWidth = w * (0.25 + 0.75 * u);
      g.beginPath();
      g.moveTo(th[i - 1].x, th[i - 1].y);
      g.lineTo(th[i].x, th[i].y);
      g.stroke();
    }
    if (boost) {
      g.fillStyle = q.col;
      for (const [ago, al] of [
        [0.07, 0.3],
        [0.14, 0.18],
        [0.21, 0.08]
      ]) {
        let s = null;
        for (let i = n - 1; i >= 0; i--)
          if (now - th[i].t >= ago) {
            s = th[i];
            break;
          }
        if (!s) continue;
        g.save();
        g.globalAlpha = al * SFX;
        g.translate(s.x, s.y);
        g.rotate(s.a);
        g.scale(0.58 * q.sz, 0.58 * q.sz);
        g.beginPath();
        shapePath(q.ship);
        g.fill();
        g.restore();
      }
    }
    g.restore();
  }
}

/* 速度メーター(画面左下): 針とN km/h。黄=最高速付近、橙=ブースト域。目盛りは機体の最高速 */
function speedMeter() {
  const p = M;
  if (!p) return;
  const cx = 76,
    cy = VH - 52,
    r = 40,
    a0 = Math.PI * 0.75,
    a1 = Math.PI * 2.25,
    top = 1000,
    v = Math.round(spdD),
    fr = Math.min(1, spdD / top);
  g.save();
  g.lineCap = 'round';
  g.lineWidth = 7;
  g.strokeStyle = LT ? '#d5dbe8' : '#232c44';
  g.beginPath();
  g.arc(cx, cy, r, a0, a1);
  g.stroke();
  const col = spdD > p.vmax * 1.03 ? '#ff7a45' : spdD >= p.vmax * 0.9 ? '#ffd54a' : '#4fd1ff';
  if (fr > 0.003) {
    g.strokeStyle = col;
    g.beginPath();
    g.arc(cx, cy, r, a0, a0 + (a1 - a0) * fr);
    g.stroke();
  }
  const ta = a0 + (a1 - a0) * Math.min(1, p.vmax / top);
  g.lineWidth = 2;
  g.strokeStyle = FG();
  g.globalAlpha = 0.7;
  g.beginPath();
  g.moveTo(cx + Math.cos(ta) * (r - 8), cy + Math.sin(ta) * (r - 8));
  g.lineTo(cx + Math.cos(ta) * (r + 7), cy + Math.sin(ta) * (r + 7));
  g.stroke();
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.fillStyle = col;
  g.font = 'bold 22px system-ui';
  g.fillText(v, cx, cy + 6);
  g.fillStyle = '#9aa6c4';
  g.font = '10px system-ui';
  g.fillText('km/h', cx, cy + r * 0.78);
  g.restore();
}
