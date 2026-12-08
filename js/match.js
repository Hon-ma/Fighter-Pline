/* 試合進行: 位置リセット・ターン開始・復活・カメラ */

function place(p, x, y, a) {
  Object.assign(p, {
    x,
    y,
    tx: x,
    ty: y,
    a,
    v: 0,
    vx: 0,
    vy: 0,
    b: 0,
    hp: p.mhp,
    e: C.eMax,
    lock: false,
    alive: true,
    inv: 2,
    on: false,
    st: null,
    dt: 0,
    shT: 0,
    edT: 0,
    bgT: 0,
    sz: 1,
    szt: 1,
    burnN: 0,
    burnT: 0,
    msq: null,
    aimSpread: 0,
    stunT: 0,
    stunImm: 0,
    fireT: 0,
    blkT: 0,
    shHP: 0,
    auraT: {},
    wp: { burstRem: 0, burstT: 0, cdT: 0, cdM: 1, idx: 0, noEn: false }
  });
}

function newTurn(m) {
  S = [];
  fx = [];
  dmgTxt = [];
  bullets = [];
  fires = [];
  parts = [];
  rings = [];
  marks = [];
  banners = [];
  feed = [];
  dmgFlash = whiteFlash = 0;
  items = [];
  ms = [];
  cd = {};
  pend = [];
  ft = 0;
  cdm = {};
  rcs = {};
  sub = 'pick';
  pickT = m.T;
  pickTot = m.T;
  turnN = m.n;
  turnTot = m.N;
  tres = null;
  trp = m.traps;
  cards = m.cards;
  selI = -1;
  selst = {};
  ready = {};
  curs = {};
  picks = {};
  placed = false;
  for (const k in pl) {
    applyShip(pl[k]);
    Object.assign(pl[k], {
      alive: false,
      on: false,
      st: null,
      hp: pl[k].mhp,
      e: C.eMax,
      inv: 0,
      sz: 1,
      szt: 1,
      shd: false,
      edb: false,
      shT: 0,
      edT: 0,
      bgT: 0,
      burnN: 0,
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
      wp: { burstRem: 0, burstT: 0, cdT: 0, cdM: 1, idx: 0, noEn: false }
    });
  }
  const [x, y] = spn(me);
  place(M, x, y, Math.atan2(H / 2 - y, W / 2 - x));
  Object.assign(M, { dcd: 0, lp: -9, prev: false, rs: null, rt: 0, inv: 0 });
  cam.x = x;
  cam.y = y;
  cam.vx = cam.vy = 0;
  pcam.x = x;
  pcam.y = y;
  pickUI();
}

const deadView = () => !!(M && phase == 'play' && sub == 'fight' && !M.alive);

function deadTick(t) {
  if (!deadView()) return;
  const zs = Math.min(VW / W, VH / H);
  rcx = Math.max(20, Math.min(W - 20, (mx - (VW - W * zs) / 2) / zs));
  rcy = Math.max(20, Math.min(H - 20, (my - (VH - H * zs) / 2) / zs));
  if (t - lastRc > 66) {
    lastRc = t;
    tx({ t: 'rc', x: rd(rcx), y: rd(rcy) });
  }
}

function respawn(p) {
  const [x, y] = fixRespawn(rcx, rcy);
  place(p, x, y, Math.atan2(H / 2 - y, W / 2 - x));
  cam.x = x;
  cam.y = y;
  cam.vx = cam.vy = 0;
}

function updCam(dt) {
  if (sub == 'place') {
    const mv = 900 * dt;
    pcam.x += ((K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0)) * mv;
    pcam.y += ((K.ArrowDown || K.KeyS ? 1 : 0) - (K.ArrowUp || K.KeyW ? 1 : 0)) * mv;
    pcam.x = Math.max(VW / 2, Math.min(W - VW / 2, pcam.x));
    pcam.y = Math.max(VH / 2, Math.min(H - VH / 2, pcam.y));
    view.x = pcam.x;
    view.y = pcam.y;
    return;
  }
  const p = M;
  if (!p) return;
  /* 目標 = 自機 + 進行方向への先読み。ばねで追従するので、旋回してもカメラの速度が跳ねない */
  let lx = p.vx * CAM.lead,
    ly = p.vy * CAM.lead;
  const ll = Math.hypot(lx, ly);
  if (ll > CAM.leadMax) {
    lx *= CAM.leadMax / ll;
    ly *= CAM.leadMax / ll;
  }
  const w = CAM.omega,
    /* 目標も端でクランプする: ばねが端へなめらかに減速して止まり、画面が急停止しない */
    tx_ = Math.max(VW / 2, Math.min(W - VW / 2, p.x + lx)),
    ty_ = Math.max(VH / 2, Math.min(H - VH / 2, p.y + ly));
  cam.vx += (w * w * (tx_ - cam.x) - 2 * w * cam.vx) * dt;
  cam.vy += (w * w * (ty_ - cam.y) - 2 * w * cam.vy) * dt;
  cam.x += cam.vx * dt;
  cam.y += cam.vy * dt;
  /* フィールド端ではカメラを止める(ばねが外へ膨らんで戻りが遅れないように速度も消す) */
  if (cam.x < VW / 2) {
    cam.x = VW / 2;
    if (cam.vx < 0) cam.vx = 0;
  } else if (cam.x > W - VW / 2) {
    cam.x = W - VW / 2;
    if (cam.vx > 0) cam.vx = 0;
  }
  if (cam.y < VH / 2) {
    cam.y = VH / 2;
    if (cam.vy < 0) cam.vy = 0;
  } else if (cam.y > H - VH / 2) {
    cam.y = H - VH / 2;
    if (cam.vy > 0) cam.vy = 0;
  }
  view.x = cam.x;
  view.y = cam.y;
}
