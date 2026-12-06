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

function ui_() {
  ui.style.display = 'flex';
  ui.style.background = '';
  let h = '';
  if (shipScr) {
    ui.innerHTML = shipScreen();
    return;
  }
  if (phase == 'menu')
    h = `<b>ラインバトル</b><input id="nm" placeholder="名前" maxlength="12" value="${esc(nm0)}"><button onclick="mkj(1)">部屋を作る</button><div><input id="cd" placeholder="部屋コード" maxlength="4" size="6" value="${esc(cd0)}"> <button onclick="mkj(0)">参加</button></div><button class="sub" onclick="openShip()">機体選択: ${(SHM[myShip] || SHM.plain).n}</button><div>${esc(msg)}</div><div style="font-size:12px;opacity:.75">T: 背景切替　F: 全画面　V: スピード演出</div>`;
  else {
    const list = ros
      .map(
        r =>
          `<div style="color:${COL[r.slot]}">● ${esc(r.name)}${r.slot == host ? '(ホスト)' : ''}<br><small style="opacity:.7">${(SHM[r.ship] || SHM.plain).n}</small></div>`
      )
      .join('');
    h =
      phase == 'lobby'
        ? `<div>部屋コード</div><b>${esc(code)}</b><div style="display:flex;gap:18px">${list}</div><button class="sub" onclick="openShip()">機体変更</button><div style="font-size:12px;opacity:.75">移動: 矢印/WASD　ライン: Space(2連打でブースト)　射撃: Shift長押し　アイテム: 触れて取得　T: 背景切替　F: 全画面　V: スピード演出</div>`
        : `<b>結果</b>` +
          res
            .map(r => {
              const rk = 1 + res.filter(o => rd(o.sc) > rd(r.sc)).length,
                tie = res.filter(o => rd(o.sc) == rd(r.sc)).length > 1;
              return `<div style="color:${COL[r.slot]}">${rk}位${tie ? '(同点)' : ''} ${esc(r.name)} ${rd(r.sc)}点<br><small style="opacity:.85">撃破${r.k || 0} 被撃破${r.dth || 0} ライン${r.ln || 0}px シージング${r.sg || 0}回 アイテム${r.it || 0} ボーナス${r.bn || 0}</small></div>`;
            })
            .join('') +
          `<div>部屋 ${esc(code)}</div><button class="sub" onclick="openShip()">機体を変更</button>`;
    h +=
      me == host
        ? ros.length > 1
          ? `<button onclick="startReq()">${phase == 'over' ? 'もう一度' : '開始'}</button>`
          : '<div>2人以上で開始できます</div>'
        : '<div>ホストの開始を待っています</div>';
  }
  ui.innerHTML = h;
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

function shipSvg(id) {
  const pts = (SHAPE[id] || SHAPE.plain).map(p => p.join(',')).join(' ');
  return `<svg width="150" height="100" viewBox="-26 -17 52 34"><polygon points="${pts}" fill="${COL[Math.max(0, me)] || '#4fd1ff'}"/></svg>`;
}

const statRow = (name, v) =>
  `<div style="display:flex;gap:8px;align-items:center;font-size:13px"><span style="width:36px">${name}</span>${[
    1, 2, 3, 4, 5
  ]
    .map(
      i =>
        `<i style="display:inline-block;width:22px;height:8px;border-radius:2px;background:${i <= v ? '#ffd54a' : '#2a3350'}"></i>`
    )
    .join('')}</div>`;

function shipDetail(id) {
  const x = SHM[id];
  return `<div style="display:flex;gap:24px;align-items:center;justify-content:center">${shipSvg(id)}<div style="text-align:left;display:flex;flex-direction:column;gap:5px"><b style="font-size:22px;letter-spacing:0">${x.n}${id == myShip ? ' ✔' : ''}</b>${statRow('体力', x.hp)}${statRow('速度', x.sp)}${statRow('重量', x.wt)}</div></div><div style="font-size:13px">${x.d}</div><div style="font-size:13px;color:#ffd54a;max-width:720px">${x.p}</div><div style="font-size:13px;color:#ff9f6a;max-width:720px">基本攻撃(Shift): ${WP[id].n}　${wpLine(WP[id])}</div><div style="font-size:12px;opacity:.85;max-width:720px">${WP[id].d}</div>${UNL.has(id) ? '' : '<div style="font-size:12px;opacity:.8">🔒 未解放</div>'}`;
}

function shipScreen() {
  return (
    `<b>機体選択</b><div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:860px">` +
    SH.map(
      x =>
        `<button class="chip${x.id == myShip ? ' on' : ''}${UNL.has(x.id) ? '' : ' lock'}" onclick="pickShip('${x.id}')" onmouseenter="hovShip('${x.id}')" onmouseleave="hovShip()">${UNL.has(x.id) ? '' : '🔒 '}${x.n}</button>`
    ).join('') +
    `</div><div id="sd" style="min-height:190px;display:flex;flex-direction:column;gap:6px;align-items:center;justify-content:center">${shipDetail(myShip)}</div><button onclick="closeShip()">戻る</button>`
  );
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
  ui.style.background = '#0b0e16e6';
  ui.innerHTML =
    `<div>妨害を選ぼう(変更自由)　残り <b id="pt" style="font-size:22px;letter-spacing:0">${Math.ceil(pickT)}</b> 秒</div><div style="font-size:12px;opacity:.7">未選択のまま終わるとランダムで決まります</div><div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">` +
    cards
      .map((c, i) => {
        const d = TR[c];
        return `<button class="cd" id="cd${i}" onclick="selCard(${i})"><span style="font-size:12px;opacity:.7">${i + 1}</span><svg viewBox="0 0 60 40" width="90" height="60" style="color:${COL[me]}">${ICON[c]}</svg><b style="font-size:18px;letter-spacing:0">${d.n}</b><span style="font-size:12px">${d.d}</span><span style="font-size:12px;opacity:.8">寿命 ${d.life}ターン</span></button>`;
      })
      .join('') +
    `</div><div id="ss" style="font-size:13px;opacity:.85"></div>`;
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
          `<span style="color:${COL[r.slot]}">${esc(r.name)} ${selst[r.slot] ? '✓選択済み' : '…選択中'}</span>`
      )
      .join('　');
}
