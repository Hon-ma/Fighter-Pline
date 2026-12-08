/* 機体: 選択・解放・形状・パッシブ(炎上判定・ワープ) */

function shapePath(id) {
  const a = SHAPE[id] || SHAPE.plain;
  g.moveTo(a[0][0], a[0][1]);
  for (let i = 1; i < a.length; i++) g.lineTo(a[i][0], a[i][1]);
  g.closePath();
}

/* 解放済みの機体(段階5でアカウント保存に置き換え予定)。URLに ?unlock=all を付けると全機体を試せる */
const UNL = new Set(['plain', 'omitoast', 'tanker']);

let myShip = 'plain';

try {
  if (/[?&]unlock=all/.test(location.search)) SH.forEach(x => UNL.add(x.id));
  const sv = localStorage.getItem('ship');
  if (sv && UNL.has(sv)) myShip = sv;
} catch (e) {}

function applyShip(p) {
  const x = SHM[p.ship] || SHM.plain;
  p.sd = x;
  p.mhp = Math.round(C.hp * LV[x.hp - 1]);
  p.vmax = C.vmax * LV[x.sp - 1];
  p.inert = C.inertia / LV[x.wt - 1];
  p.mass = MASS[x.wt - 1];
  p.accK = x.accK || 1;
  return p;
}

function burnCheck(p, ox, oy) {
  if (!p.alive || (ox == p.x && oy == p.y)) return;
  const a = { x: ox, y: oy },
    b = { x: p.x, y: p.y };
  for (const s of S) {
    if (s.o == me && !IT.burn.self) continue;
    if (s.end != null && 1 - (now - s.end) / C.fade < 0.25) continue;
    for (let i = 1; i < s.pts.length; i++)
      if (s.pts[i].f && seg(a, b, s.pts[i - 1], s.pts[i])) {
        p.burnN = IT.burn.n;
        p.burnT = 1;
        p.burnBy = s.o;
        return;
      }
  }
}

/* ウェオルパン: ブースト=前方へのワープ。途中の障害物はすり抜け、着地点が壁(フィールド端・妨害の壁)なら手前で止まる */
function warp(p) {
  const D = C.dashV * C.dashT,
    R = C.r * p.sz,
    ca = Math.cos(p.a),
    sa = Math.sin(p.a),
    x0 = p.x,
    y0 = p.y,
    n = Math.ceil(D / 3);
  let k = n;
  while (k > 0) {
    const x = x0 + (ca * D * k) / n,
      y = y0 + (sa * D * k) / n;
    if (x >= R && x <= W - R && y >= R && y <= H - R && !wallAt(x, y, R)) break;
    k--;
  }
  if (k <= 0) return false;
  const Ln = (D * k) / n;
  if (p.on && p.st) for (let d = C.gap; d <= Ln; d += C.gap) linePt(p, { x: x0 + ca * d, y: y0 + sa * d });
  p.x = x0 + ca * Ln;
  p.y = y0 + sa * Ln;
  if (p.on && p.st) linePt(p, { x: p.x, y: p.y });
  fx.push(
    { boom: { x: x0, y: y0, r: 28 }, col: p.col, t: 0 },
    { boom: { x: p.x, y: p.y, r: 28 }, col: p.col, t: 0 }
  );
  warpFx(x0, y0, p.x, p.y, p.col);
  tx({ t: 'wp', x0: rd(x0), y0: rd(y0), x1: rd(p.x), y1: rd(p.y) });
  return true;
}
