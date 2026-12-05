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
    msq: null
  });
}

function newTurn(m) {
  S = [];
  fx = [];
  dmgTxt = [];
  items = [];
  ms = [];
  cd = {};
  pend = [];
  ft = 0;
  cdm = {};
  rcs = {};
  sub = 'pick';
  pickT = m.T;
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
      msq: null
    });
  }
  const [x, y] = spn(me);
  place(M, x, y, Math.atan2(H / 2 - y, W / 2 - x));
  Object.assign(M, { dcd: 0, lp: -9, prev: false, rs: null, rt: 0, inv: 0 });
  cam.x = x;
  cam.y = y;
  cam.lx = cam.ly = 0;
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
  cam.lx = cam.ly = 0;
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
  const mx = 150,
    my = 90,
    dx = p.x - cam.x,
    dy = p.y - cam.y,
    k = 1 - Math.exp(-10 * dt),
    kl = 1 - Math.exp(-2.5 * dt);
  if (Math.abs(dx) > mx) cam.x += (dx - Math.sign(dx) * mx) * k;
  if (Math.abs(dy) > my) cam.y += (dy - Math.sign(dy) * my) * k;
  cam.lx += (p.vx * 0.3 - cam.lx) * kl;
  cam.ly += (p.vy * 0.3 - cam.ly) * kl;
  view.x = Math.max(VW / 2, Math.min(W - VW / 2, cam.x + cam.lx));
  view.y = Math.max(VH / 2, Math.min(H - VH / 2, cam.y + cam.ly));
}
