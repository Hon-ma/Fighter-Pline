/* 妨害: 当たり判定と効果(地雷など) */

function validPos(x, y) {
  if (x < 20 || y < 20 || x > W - 20 || y > H - 20) return false;
  for (const k in pl) {
    const [sx, sy] = spn(+k);
    if (Math.hypot(x - sx, y - sy) < 250) return false;
  }
  return true;
}

const tri = d => {
  const m = (((d / 200) % 4) + 4) % 4;
  return m < 1 ? m : m < 3 ? 2 - m : m - 4;
};

const lph = t => (ft + ((t.id * 0.7) % 4)) % 4;

const lcl = (t, x, y) => {
  const c = Math.cos(t.a || 0),
    s = Math.sin(t.a || 0),
    dx = x - t.x,
    dy = y - t.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
};

const rdy = (k, d) => {
  if (now < (cdm[k] || 0)) return false;
  cdm[k] = now + d;
  return true;
};

function trapFx(p, dt) {
  if (sub != 'fight') return;
  for (const t of trp) {
    const l = lcl(t, p.x, p.y),
      ca = Math.cos(t.a || 0),
      sa = Math.sin(t.a || 0);
    switch (t.type) {
      case 'wall': {
        const hx = 200 + C.r * p.sz,
          hy = 7 + C.r * p.sz;
        if (Math.abs(l.x) < hx && Math.abs(l.y) < hy) {
          const px = hx - Math.abs(l.x),
            py = hy - Math.abs(l.y);
          let nx = 0,
            ny = 0;
          if (py <= px) {
            ny = l.y >= 0 ? 1 : -1;
            l.y += ny * py;
          } else {
            nx = l.x >= 0 ? 1 : -1;
            l.x += nx * px;
          }
          p.x = t.x + l.x * ca - l.y * sa;
          p.y = t.y + l.x * sa + l.y * ca;
          const wx = nx * ca - ny * sa,
            wy = nx * sa + ny * ca,
            vn = p.vx * wx + p.vy * wy;
          if (vn < 0) {
            p.vx -= vn * wx;
            p.vy -= vn * wy;
          }
          if (p.wcd <= 0 && vn < -150) {
            p.vx *= 0.35;
            p.vy *= 0.35;
            p.v *= 0.35;
            p.b *= 0.3;
            shake(6);
          }
          p.wcd = 0.25;
        }
        break;
      }
      case 'saw':
        if (Math.hypot(l.x - 200 * tri(ft * 150), l.y) < 47 + C.r * (p.sz - 1) && rdy('s' + t.id, 0.8))
          hurt(p, 25, t.o, 1);
        break;
      case 'glue':
        if (Math.hypot(l.x, l.y) < 150) {
          p.b = Math.max(0, p.b - 2 * dt);
          if (p.dt <= 0) {
            const sp_ = Math.hypot(p.vx, p.vy),
              cap = p.vmax * 0.35 * p.mass; /* 重い機体ほど粘着の影響が小さい */
            if (sp_ > cap) {
              const f = 1 - (1 - cap / sp_) * Math.min(1, 8 * dt);
              p.vx *= f;
              p.vy *= f;
            }
            p.v = Math.min(p.v, cap);
          }
        }
        break;
      case 'mine':
        if (t.trig == null && !(t.cool > now) && Math.hypot(l.x, l.y) < 75 + C.r * (p.sz - 1)) {
          t.trig = now;
          tx({ t: 'mt', id: t.id });
        }
        break;
      case 'panel':
        if (Math.abs(l.x) < 150 && Math.abs(l.y) < 60 && rdy('p' + t.id, 0.5)) {
          let df = (t.a || 0) - p.a;
          df = Math.atan2(Math.sin(df), Math.cos(df));
          p.a += df * 0.5;
          p.vx = Math.cos(p.a) * 730;
          p.vy = Math.sin(p.a) * 730;
          p.v = p.vmax;
          p.b = 1;
        }
        break;
      case 'laser': {
        const ph = lph(t);
        if (
          ph >= 1 &&
          ph < 1.4 &&
          l.x > 0 &&
          l.x < 1500 &&
          Math.abs(l.y) < 19 + C.r * (p.sz - 1) &&
          rdy('l' + t.id + ':' + Math.floor((ft + ((t.id * 0.7) % 4)) / 4), 3)
        )
          hurt(p, 30, t.o, 1);
        break;
      }
      case 'hole': {
        const dx = t.x - p.x,
          dy = t.y - p.y,
          d = Math.hypot(dx, dy);
        if (d < 350 && d > 0.1) {
          const a = (2855 * Math.pow(1 - d / 350, 2)) / p.mass; /* 重い機体ほど引き寄せられにくい */
          p.vx += (dx / d) * a * dt;
          p.vy += (dy / d) * a * dt;
          if (d < 22 + C.r * (p.sz - 1)) hurt(p, 9999, t.o, 1);
        }
        break;
      }
    }
  }
}

function mineTick() {
  for (const t of trp)
    if (t.type == 'mine' && t.trig != null && now >= t.trig + 0.5) {
      t.trig = null;
      t.cool = now + 10;
      fx.push({ boom: { x: t.x, y: t.y, r: 180 }, col: '#ff5030', t: 0 });
      explode(t.x, t.y, 180, '#ff5030');
      shake(8);
      if (M && M.alive) {
        const d = Math.max(0, Math.hypot(M.x - t.x, M.y - t.y) - C.r * (M.sz - 1));
        if (d < 180) hurt(M, 30 - (15 * d) / 180, t.o, 1);
      }
    }
}

function fixRespawn(x, y) {
  x = Math.max(20, Math.min(W - 20, x));
  y = Math.max(20, Math.min(H - 20, y));
  for (const t of trp)
    if (t.type == 'wall') {
      const l = lcl(t, x, y);
      if (Math.abs(l.x) < 216 && Math.abs(l.y) < 16) {
        l.y = (l.y >= 0 ? 1 : -1) * 17;
        const ca = Math.cos(t.a || 0),
          sa = Math.sin(t.a || 0);
        x = t.x + l.x * ca - l.y * sa;
        y = t.y + l.x * sa + l.y * ca;
      }
    }
  return [Math.max(20, Math.min(W - 20, x)), Math.max(20, Math.min(H - 20, y))];
}

function wallAt(x, y, R) {
  for (const t of trp)
    if (t.type == 'wall') {
      const l = lcl(t, x, y);
      if (Math.abs(l.x) < 200 + R && Math.abs(l.y) < 7 + R) return true;
    }
  return false;
}
