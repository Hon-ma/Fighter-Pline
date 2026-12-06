/* 入力: キーボード・マウス */

addEventListener('keydown', e => {
  if (phase == 'play' && (e.code.startsWith('Arrow') || e.code == 'Space')) e.preventDefault();
  if (e.repeat) return;
  K[e.code] = 1;
  if (phase == 'play' && e.code == 'Space') press();
  if (sub == 'pick' && /^Digit[1-4]$/.test(e.code)) selCard(+e.code[5] - 1);
  if (e.target.tagName != 'INPUT') {
    if (e.code == 'KeyT') {
      LT = !LT;
      applyTheme();
    }
    if (e.code == 'KeyV') sfxToggle();
    if (e.code == 'KeyF') {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
  }
});

addEventListener('keyup', e => (K[e.code] = 0));

addEventListener('blur', () => {
  for (const k in K) K[k] = 0;
});

function mpos(e) {
  const r = cv.getBoundingClientRect();
  mx = ((e.clientX - r.left) * VW) / r.width;
  my = ((e.clientY - r.top) * VH) / r.height;
}

cv.addEventListener('mousemove', mpos);

cv.addEventListener('mousedown', e => {
  mpos(e);
  if (sub != 'place') return;
  if (mx >= MM.x && mx <= MM.x + MM.w && my >= MM.y && my <= MM.y + MM.h) {
    pcam.x = ((mx - MM.x) / MM.w) * W;
    pcam.y = ((my - MM.y) / MM.h) * H;
    return;
  }
  if (placed) return;
  const cx = view.x - VW / 2 + mx,
    cy = view.y - VH / 2 + my;
  if (!validPos(cx, cy)) return;
  placed = true;
  tx({ t: 'put', x: rd(cx), y: rd(cy), a: +myA.toFixed(2) });
});
