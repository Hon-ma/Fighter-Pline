/* メニュー・ロビー・妨害カード選択などのHTML UI */

function applyTheme() {
  COL.splice(0, 4, ...(LT ? COLL : COLD));
  document.documentElement.dataset.theme = LT ? 'light' : 'dark';
  cv.style.background = BG();
  try {
    localStorage.setItem('lt', LT ? '1' : '0');
  } catch (e) {}
}

function fit() {
  const k = Math.max(1, Math.min(3, ((window.devicePixelRatio || 1) * cv.clientWidth) / VW));
  RS = k;
  if (cv.width != Math.round(VW * k)) {
    cv.width = Math.round(VW * k);
    cv.height = Math.round(VH * k);
  }
  ui.style.transform = 'scale(' + cv.clientWidth / VW + ')';
}

let uiKey = '' /* 表示中の画面(切り替わった時だけ入場アニメを再生する) */,
  pickTot = 15;

const keysHtml = () =>
  [
    ['<i class="key">←↑↓→</i><i class="key">WASD</i>', '移動'],
    ['<i class="key">Space</i>', 'ライン(2連打でブースト)'],
    ['<i class="key">Shift</i>', '射撃'],
    ['<i class="key">T</i>', '背景'],
    ['<i class="key">F</i>', '全画面'],
    ['<i class="key">V</i>', 'スピード演出']
  ]
    .map(([k, t]) => `<span>${k}${t}</span>`)
    .join('');

const myCol = () => COL[Math.max(0, me)] || '#4fd1ff';

/* 機体の形のSVG(機体色で光る) */
function shipSvg(id, col, w = 150, h = 100) {
  const pts = (SHAPE[id] || SHAPE.plain).map(p => p.join(',')).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="-26 -17 52 34" style="filter:drop-shadow(0 0 6px ${col || myCol()})"><polygon points="${pts}" fill="${col || myCol()}" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/></svg>`;
}

/* タイトルロゴ: 機体が線を引きながら飛ぶ */
function logoHtml() {
  const path = 'M6 22 C90 2 150 40 230 18 S350 6 414 20';
  return `<div class="logo"><div class="t">FIGHTER <em>PLINE</em></div>
<svg width="420" height="40" viewBox="0 0 420 40"><path d="${path}" fill="none" stroke="#4fd1ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="460" stroke-dashoffset="460" style="filter:drop-shadow(0 0 6px #4fd1ff)"><animate attributeName="stroke-dashoffset" values="460;0;0;-460" keyTimes="0;.55;.8;1" dur="3.6s" repeatCount="indefinite"/></path>
<g><polygon points="9,0 -6,-5 -3,0 -6,5" fill="#fff" style="filter:drop-shadow(0 0 5px #4fd1ff)"/><animateMotion dur="3.6s" keyPoints="0;1;1" keyTimes="0;.55;1" calcMode="linear" path="${path}" rotate="auto" repeatCount="indefinite"/></g></svg>
<div class="tag">線を引き、囲み、撃ち落とせ</div></div>`;
}

function homeScreen() {
  const s = SHM[myShip] || SHM.plain;
  return `${logoHtml()}<div class="panel" style="width:400px">
<div class="lbl">PILOT</div><input id="nm" placeholder="パイロット名" maxlength="12" value="${esc(nm0)}" style="width:300px">
<button class="big" onclick="mkj(1)">部屋を作る</button>
<div class="or">OR</div>
<div class="row"><input id="cd" placeholder="部屋コード" maxlength="4" size="6" value="${esc(cd0)}" style="width:140px;text-transform:uppercase"><button onclick="mkj(0)">参加</button></div>
<div class="shipsel">${shipSvg(myShip, myCol(), 70, 44)}<div class="nm"><small>YOUR FIGHTER</small><b>${s.n}</b></div><button class="sub" onclick="openShip()">機体選択</button></div>
<div class="msg">${esc(msg)}</div></div>
<div class="keys">${keysHtml()}</div>`;
}

function copyCode(btn) {
  try {
    navigator.clipboard.writeText(code);
    btn.textContent = 'コピーしました ✓';
  } catch (e) {
    btn.textContent = code;
  }
}

function lobbyScreen() {
  const cards = [];
  for (let i = 0; i < 4; i++) {
    const r = ros.find(x => x.slot == i);
    cards.push(
      r
        ? `<div class="pcard" style="--c:${COL[r.slot]}">${r.slot == host ? '<span class="badge">HOST</span>' : ''}${shipSvg(r.ship || 'plain', COL[r.slot], 84, 52)}<div class="pn">${esc(r.name)}</div><div class="ps">${(SHM[r.ship] || SHM.plain).n}</div></div>`
        : `<div class="pcard empty">待機中…</div>`
    );
  }
  const act =
    me == host
      ? ros.length > 1
        ? `<button class="big" onclick="startReq()">開始</button>`
        : '<div class="wait">2人以上で開始できます</div>'
      : '<div class="wait">ホストの開始を待っています…</div>';
  return `<div class="lbl">ROOM CODE</div><div class="codebox">${[...String(code)].map(c => `<i>${esc(c)}</i>`).join('')}</div>
<div class="row"><button class="sub" onclick="copyCode(this)">コードをコピー</button><span style="font-size:12px;color:#8fa0cc">友達に伝えて集まろう(2〜4人)</span></div>
<div class="pcards">${cards.join('')}</div>
<div class="row"><button class="sub" onclick="openShip()">機体変更</button>${act}</div>
<div class="keys">${keysHtml()}</div>`;
}

function resultScreen() {
  const max = Math.max(1, ...res.map(r => r.sc)),
    top = res[0],
    tied = top && res.filter(o => rd(o.sc) == rd(top.sc)).length > 1;
  const rows = res
    .map(r => {
      const rk = 1 + res.filter(o => rd(o.sc) > rd(r.sc)).length,
        tie = res.filter(o => rd(o.sc) == rd(r.sc)).length > 1,
        sh = SHM[(pl[r.slot] || {}).ship] || SHM.plain;
      return `<div class="rrow r${rk}" style="--c:${COL[r.slot]}"><div class="rk">${rk}<small style="font-size:12px">位</small></div>${shipSvg(sh.id, COL[r.slot], 56, 36)}<div class="who"><b>${esc(r.name)}</b><small>${sh.n}${tie ? '・同点' : ''}</small></div>
<div class="chips2"><span>撃破 ${r.k || 0}</span><span>被撃破 ${r.dth || 0}</span><span>ライン ${r.ln || 0}px</span><span>シージング ${r.sg || 0}回</span><span>アイテム ${r.it || 0}</span><span>ボーナス ${r.bn || 0}</span></div>
<div class="pt">${rd(r.sc)}<small>点</small></div><div class="bar" style="width:${Math.max(3, (100 * Math.max(0, r.sc)) / max)}%"></div></div>`;
    })
    .join('');
  const act =
    me == host
      ? ros.length > 1
        ? `<button class="big" onclick="startReq()">もう一度</button>`
        : '<div class="wait">2人以上で開始できます</div>'
      : '<div class="wait">ホストの開始を待っています…</div>';
  return `<div class="rtitle">RESULT</div><div class="winner">${top ? (tied ? '引き分け' : esc(top.name) + ' の勝利!') : ''}</div><div class="rlist">${rows}</div>
<div class="row"><span style="font-size:12px;color:#8fa0cc">ROOM ${esc(code)}</span><button class="sub" onclick="openShip()">機体を変更</button>${act}</div>`;
}

function ui_() {
  ui.style.display = 'flex';
  ui.style.background = '';
  const key = shipScr ? 'ship' : phase == 'menu' ? 'menu' : phase;
  ui.className = key !== uiKey ? 'anim' : '';
  uiKey = key;
  ui.innerHTML = shipScr
    ? shipScreen()
    : phase == 'menu'
      ? homeScreen()
      : phase == 'lobby'
        ? lobbyScreen()
        : resultScreen();
}

/* ---------- 機体選択(専用画面) ---------- */
function openShip() {
  const n = document.getElementById('nm'),
    c = document.getElementById('cd');
  if (n) nm0 = n.value;
  if (c) cd0 = c.value;
  shipScr = true;
  ui_();
}

function closeShip() {
  shipScr = false;
  ui_();
}

const statRow = (name, v) =>
  `<div class="stat"><span>${name}</span>${[1, 2, 3, 4, 5].map(i => `<i class="${i <= v ? 'f' : ''}"></i>`).join('')}</div>`;

function shipDetail(id) {
  const x = SHM[id];
  return `<div style="display:flex;gap:26px;align-items:center;justify-content:center">${shipSvg(id, myCol(), 170, 108)}<div style="text-align:left;display:flex;flex-direction:column;gap:6px"><b style="font-size:24px;letter-spacing:1px">${x.n}${id == myShip ? ' <span style="color:#ffd54a">✔</span>' : ''}</b>${statRow('体力', x.hp)}${statRow('速度', x.sp)}${statRow('重量', x.wt)}</div></div><div style="font-size:13px;color:#cfd9f5">${x.d}</div><div style="font-size:13px;color:#ffd54a;max-width:740px">特殊: ${x.p}</div><div style="font-size:13px;color:#ff9f6a;max-width:740px">基本攻撃(Shift): ${WP[id].n}　${wpLine(WP[id])}</div><div style="font-size:12px;opacity:.85;max-width:740px">${WP[id].d}</div>${UNL.has(id) ? '' : '<div style="font-size:12px;opacity:.85">🔒 未解放</div>'}`;
}

function shipScreen() {
  return `<b style="font-size:28px;letter-spacing:6px">機体選択</b><div class="chips">${SH.map(
    x =>
      `<button class="chip${x.id == myShip ? ' on' : ''}${UNL.has(x.id) ? '' : ' lock'}" onclick="pickShip('${x.id}')" onmouseenter="hovShip('${x.id}')" onmouseleave="hovShip()">${shipSvg(x.id, myCol(), 64, 40)}<span>${UNL.has(x.id) ? '' : '🔒 '}${x.n}</span></button>`
  ).join(
    ''
  )}</div><div id="sd">${shipDetail(myShip)}</div><button class="sub" onclick="closeShip()">戻る</button>`;
}

function hovShip(id) {
  const e = document.getElementById('sd');
  if (e) e.innerHTML = shipDetail(id || myShip);
}

function pickShip(id) {
  if (!UNL.has(id)) return hovShip(id);
  myShip = id;
  try {
    localStorage.setItem('ship', id);
  } catch (e) {}
  tx({ t: 'ship', id });
  ui_();
}

function pickUI() {
  ui.style.display = 'flex';
  ui.style.background = 'radial-gradient(ellipse at center,rgba(11,14,22,.8),rgba(11,14,22,.94))';
  ui.className = uiKey !== 'pick' ? 'anim' : '';
  uiKey = 'pick';
  const CIRC = 2 * Math.PI * 28;
  ui.innerHTML =
    `<div class="picktop"><div class="ring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="none" stroke="#27314f" stroke-width="5"/><circle id="pring" cx="32" cy="32" r="28" fill="none" stroke="#4fd1ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC * (1 - pickT / (pickTot || 15))}" style="filter:drop-shadow(0 0 5px #4fd1ff)"/></svg><b id="pt">${Math.ceil(pickT)}</b></div><div style="text-align:left"><b style="font-size:24px;letter-spacing:3px">妨害を選ぼう</b><div style="font-size:12px;opacity:.75">何度でも変更OK / 未選択のまま終わるとランダムで決まります</div></div></div><div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">` +
    cards
      .map((c, i) => {
        const d = TR[c];
        return `<button class="cd" id="cd${i}" onclick="selCard(${i})"><span class="hk">${i + 1}</span><svg viewBox="0 0 60 40" width="110" height="74" style="color:${COL[me]};filter:drop-shadow(0 0 8px ${COL[me]})">${ICON[c]}</svg><b style="font-size:19px;letter-spacing:1px">${d.n}</b><span style="font-size:12px;color:#c4d0f2;line-height:1.35">${d.d}</span><span class="life">寿命 ${d.life}ターン</span></button>`;
      })
      .join('') +
    `</div><div id="ss" style="font-size:13px"></div>`;
  selStatus();
}

function selCard(i) {
  if (sub != 'pick' || i >= cards.length) return;
  selI = i;
  for (let k = 0; k < cards.length; k++) {
    const e = document.getElementById('cd' + k);
    if (e) e.classList.toggle('on', k == i);
  }
  tx({ t: 'sel', i });
}

function selStatus() {
  const e = document.getElementById('ss');
  if (e)
    e.innerHTML = ros
      .map(
        r =>
          `<span style="color:${COL[r.slot]};display:inline-block;padding:3px 12px;margin:0 4px;border-radius:99px;background:#121a31;border:1px solid #2c3a66">${esc(r.name)} ${selst[r.slot] ? '✓ 選択済み' : '… 選択中'}</span>`
      )
      .join('');
}
