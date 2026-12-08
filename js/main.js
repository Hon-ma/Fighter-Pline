/* メインループと起動処理(最後に読み込む) */

function loop(t) {
  const dt = Math.min(0.033, (t - last) / 1000);
  last = t;
  now += dt;
  pop = Math.max(0, pop - dt);
  toastT = Math.max(0, toastT - dt);
  if (sub == 'cd') cdT -= dt;
  if (sub == 'fight' && phase == 'play') {
    ft += dt;
    mineTick();
    msTick(dt);
    msqTick(dt);
    bulletTick(dt);
    fireTick(dt);
    auraTick(dt);
    deadTick(t);
  }
  if (sub == 'pick') {
    pickT = Math.max(0, pickT - dt);
    const e = document.getElementById('pt');
    if (e) e.textContent = Math.ceil(pickT);
    const rg = document.getElementById('pring');
    if (rg) rg.style.strokeDashoffset = 2 * Math.PI * 28 * (1 - pickT / (pickTot || 15));
  }
  if (sub == 'place') {
    placeT = Math.max(0, placeT - dt);
    if (!placed) {
      myA += ((K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0)) * 2.5 * dt;
      if (t - lastCur > 66) {
        lastCur = t;
        tx({ t: 'cur', x: rd(view.x - VW / 2 + mx), y: rd(view.y - VH / 2 + my), a: +myA.toFixed(2) });
      }
    }
  }
  if (phase == 'play' && M) {
    if (sub == 'fight') {
      if (hsT > 0) hsT -= dt;
      else {
        upd(M, dt);
        collide(dt);
        itemTick();
      }
    }
    if (t - lastSt > 33) {
      lastSt = t;
      flush();
      sendSt();
    }
  }
  S = S.filter(s => s.end == null || now - s.end < C.fade);
  const pt = performance.now(),
    k = 1 - Math.exp(-18 * dt);
  for (const q of others()) {
    const ex = Math.min(0.12, (pt - q.ts) / 1000);
    q.x += (q.tx + q.vx * ex - q.x) * k;
    q.y += (q.ty + q.vy * ex - q.y) * k;
    q.sz += (q.szt - q.sz) * k;
  }
  fx.forEach(f => (f.t += dt));
  fx = fx.filter(f => f.t < 0.4);
  dmgTxt.forEach(f => (f.t += dt));
  dmgTxt = dmgTxt.filter(f => f.t < 0.9);
  if (phase == 'play') partsTick(dt);
  sh = Math.max(0, sh - 30 * dt);
  updCam(dt);
  sfxUpdate(dt);
  draw();
  requestAnimationFrame(loop);
}

try {
  LT = localStorage.getItem('lt') == '1';
} catch (e) {}

applyTheme();

fit();

setTimeout(fit, 50);

addEventListener('resize', fit);

document.addEventListener('fullscreenchange', () => setTimeout(fit, 80));

ui_();

requestAnimationFrame(loop);
