/* 状態: DOM・キャンバス・グローバル変数(最初に読み込む) */

const VW = 960,
  VH = 600,
  cv = document.getElementById('c'),
  g = cv.getContext('2d'),
  ui = document.getElementById('ui');

let W = 2400,
  H = 1500,
  RS = 1,
  LT = false,
  ft = 0,
  cdm = {},
  rcx = 0,
  rcy = 0,
  rcs = {},
  lastRc = 0;

const K = {},
  rd = Math.round,
  esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

let ws,
  me = -1,
  M = null,
  code = '',
  host = -1,
  ros = [],
  res = [],
  phase = 'menu',
  msg = '',
  nm0 = '',
  pl = {},
  S = [],
  fx = [],
  now = 0,
  T = 0,
  sub = '',
  turnN = 0,
  turnTot = 0,
  cdT = 0,
  tres = null,
  pop = 0,
  popV = 0,
  trp = [],
  picks = {},
  cards = [],
  selI = -1,
  selst = {},
  ready = {},
  curs = {},
  placed = false,
  pickT = 0,
  placeT = 0,
  myA = 0,
  mx = 480,
  my = 300,
  lastCur = 0,
  pcam = { x: 0, y: 0 },
  cd = {},
  hsT = 0,
  sh = 0,
  pend = [],
  items = [],
  ms = [],
  mseq = 0,
  toast = '',
  toastT = 0,
  toastC = '#fff',
  shipScr = false /* 機体選択画面を開いているか */,
  cd0 = '' /* 機体選択へ移るときに退避する部屋コード入力 */,
  dmgTxt = [] /* 被ダメージの浮遊表示 */,
  bullets = [] /* 基本攻撃の弾 */,
  fires = [] /* 炎ゾーン */,
  bseq = 0,
  lastSt = 0,
  last = performance.now();

const cam = { x: W / 2, y: H / 2, vx: 0, vy: 0 },
  view = { x: W / 2, y: H / 2 };

try {
  nm0 = localStorage.getItem('nm') || '';
} catch (e) {}

const shake = m => {
    sh = Math.max(sh, m);
  },
  hs = t => {
    hsT = Math.max(hsT, t);
  },
  sp = p => (p.dt > 0 ? C.dashV : Math.hypot(p.vx, p.vy));

const others = () => Object.values(pl).filter(q => q !== M);
