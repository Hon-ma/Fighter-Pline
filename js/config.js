/* 設定値: バランス調整はここ(C=基本, IT=アイテム, SH=機体, TR=妨害の説明) */

const C = {
  hp: 100,
  time: 90,
  r: 7,
  vmin: 170,
  vmax: 560,
  inertia: 3.5,
  fade: 3,
  gap: 6,
  eMax: 100,
  drain: 34,
  regen: 6,
  regenB: 16,
  dashCost: 15,
  dashCD: 1.5,
  dashT: 0.15,
  dashV: 900,
  respawn: 3,
  minArea: 1200,
  S: {
    kill: 100,
    dmg: 0.4 /* 撃ち合いでダメージ点が膨らみすぎないよう抑える */,
    line: 0.02,
    siege: 20,
    death: -20,
    item: 10
  }
};

/* アイテム設定(遊びながら調整) */
const IT = {
  pick: 22 /* アイテムの見た目の半径 */,
  grab: 32 /* 取得判定の半径(自機の半径は別に加算)。見た目より大きくして取りやすくする */,
  life: 0.33,
  drinkT: 5,
  shieldT: 10,
  shieldHP: 30 /* シールドが吸収できるダメージ量(0なら従来の「1回だけ無効」) */,
  shieldGrace: 0.5,
  bigT: 10,
  bigK: 2.5,
  burn: { n: 5, dmg: 3, self: false },
  ms: {
    v0: 9,
    mul: 3,
    step: 0.5,
    vmax: 729,
    turn: 6 /* 旋回性能(rad/s) */,
    waves: 3,
    gap: 0.3,
    /* 1発目=直進(偏差射撃)、2発目=正面から衝突、3発目=真後ろから追跡
       side: 目標の前(+1)/後ろ(-1)へ回り込む。cone: 回り込み完了とみなす角度(cos)。off*: 回り込み先の距離。offV: 目標が速いほど先へ寄せる係数。lat: 横へずらす割合(目標の背中/正面を突っ切らないため)。rel: 最後の直進に切り替える距離 */
    kinds: [
      { id: 'straight', name: '直進', col: '#ff7a45' },
      {
        id: 'front',
        name: '正面衝突',
        col: '#ff4fa3',
        side: 1,
        cone: 0.55,
        offMin: 220,
        offMax: 450,
        offK: 0.5,
        offV: 1,
        lat: 0.6,
        rel: 60
      },
      {
        id: 'rear',
        name: '背後追跡',
        col: '#4fd8ff',
        side: -1,
        cone: 0.55,
        offMin: 220,
        offMax: 450,
        offK: 0.5,
        lat: 0.6,
        rel: 60
      }
    ],
    homeT: 8,
    r: 4,
    boomR: 90,
    dmg: 30,
    grace: 1.5,
    maxT: 20
  }
};

const IC = {
    missile: '#ff7a45',
    drink: '#ffd54a',
    shield: '#5ad7ff',
    life: '#5dff8a',
    big: '#c77dff',
    burn: '#ff6a1f'
  },
  IN = {
    missile: 'ミサイル',
    drink: 'エナジードリンク',
    shield: 'シールド',
    life: 'ライフ',
    big: '巨大化',
    burn: '炎上'
  };

/* ---------- 機体 ----------
 段階(1〜5)→倍率。体力=最大HP、速度=最高速度、重量=慣性の強さ(重いほど慣性が強い)。
 MASS は体当たりでの弾かれにくさ(重いほど弾かれにくい)。 */
const LV = [0.9, 0.95, 1, 1.05, 1.1],
  MASS = [0.7, 0.85, 1, 1.15, 1.3];

const SH = [
  {
    id: 'plain',
    n: 'プレーンファイター',
    hp: 4,
    sp: 3,
    wt: 3,
    d: '癖のなく扱いやすい一般的な機体。',
    p: 'ブースト距離が長い(通常の1.5倍)。',
    boostK: 1.5,
    cd: 1.2 /*隠し性能*/
  },
  {
    id: 'omitoast',
    n: 'オミトースト',
    hp: 3,
    sp: 4,
    wt: 2,
    d: 'トースターを違法改造してエンジンにした機体。',
    p: '最高速度の時に引いたラインが燃える。燃えたラインを跨いだ機体は5秒間、毎秒3ダメージ(重ねがけなし)。',
    burn: 1
  },
  {
    id: 'tanker',
    n: 'メテオタンカー',
    hp: 5,
    sp: 2,
    wt: 5,
    d: '軍用の戦車をベースに作られた機体。',
    p: '全てのダメージを15%軽減する(最低1ダメージ)。',
    red: 0.15
  },
  {
    id: 'highline',
    n: 'ハイライン',
    hp: 2,
    sp: 4,
    wt: 3,
    d: '初心者には扱いにくい、マニアック向けの機体。',
    p: 'ラインによるエネルギー消費が20%少ない。',
    lineK: 0.8
  },
  {
    id: 'bonaparte',
    n: 'ボナパルト',
    hp: 5,
    sp: 3,
    wt: 4,
    d: '新大陸で発見された未開文明の機体。',
    p: 'ターン開始前の妨害カードが4枚から選べる。'
  },
  {
    id: 'weolpan',
    n: 'ウェオルパン',
    hp: 3,
    sp: 2,
    wt: 1,
    d: '最新技術を詰め込んだハイテクな機体。',
    p: 'ブーストが前方へのワープになる(通常のブースト距離。障害物はすり抜け、壁の地点では手前で止まる)。',
    warp: 1
  },
  {
    id: 'afterimage',
    n: 'アフターイメージ',
    hp: 1,
    sp: 5,
    wt: 1,
    d: '圧倒的な機動力と低体力を誇る機体。',
    p: '最高速度に達するまでの距離が通常の半分。',
    accK: 2
  },
  {
    id: 'spine',
    n: 'スパインテイル',
    hp: 3,
    sp: 3,
    wt: 3,
    d: '全身に棘があるアブナイ機体。',
    p: '機体の周囲にトゲの領域があり、近づいた敵に継続ダメージを与える。',
    spine: 1
  },
  {
    id: 'kyuushiki',
    n: '九式戦闘機',
    hp: 3,
    sp: 4,
    wt: 2,
    d: 'どこかの国の9つ目の機体。',
    p: '自分が置いた妨害や使ったアイテムで与えるダメージが30%増加。',
    trapK: 1.3
  },
  {
    id: 'plain2',
    n: 'プレーンファイターⅡ',
    hp: 4,
    sp: 3,
    wt: 2,
    d: '『プレーンファイター』を改良した正当な後継機体。',
    p: 'ブーストでエネルギーを消費しない。',
    free: 1,
    cd: 1.2 /*隠し性能*/
  }
];

const SHM = {};

SH.forEach(x => (SHM[x.id] = x));

const SHAPE = {
  plain: [
    [16, 0],
    [-11, -10],
    [-6, 0],
    [-11, 10]
  ],
  plain2: [
    [16, 0],
    [-8, -12],
    [-4, -4],
    [-12, -9],
    [-8, 0],
    [-12, 9],
    [-4, 4],
    [-8, 12]
  ],
  omitoast: [
    [14, -8],
    [14, 8],
    [-10, 11],
    [-10, -11]
  ],
  tanker: [
    [16, -5],
    [16, 5],
    [9, 11],
    [-12, 11],
    [-12, -11],
    [9, -11]
  ],
  highline: [
    [18, 0],
    [-12, -6],
    [-8, 0],
    [-12, 6]
  ],
  bonaparte: [
    [16, 0],
    [4, -10],
    [-12, -7],
    [-8, 0],
    [-12, 7],
    [4, 10]
  ],
  weolpan: [
    [16, 0],
    [0, -9],
    [-12, 0],
    [0, 9]
  ],
  afterimage: [
    [20, 0],
    [-10, -5],
    [-14, 0],
    [-10, 5]
  ],
  kyuushiki: [
    [16, 0],
    [-2, -11],
    [-12, -11],
    [-6, 0],
    [-12, 11],
    [-2, 11]
  ],
  spine: (() => {
    const a = [];
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 9 : 17,
        t = (i / 16) * 6.2832;
      a.push([Math.cos(t) * r, Math.sin(t) * r]);
    }
    return a;
  })()
};

const COL = ['#4fd1ff', '#ff6a8a', '#ffd54a', '#8dff7a'],
  spn = s =>
    [
      [300, 300],
      [W - 300, H - 300],
      [W - 300, 300],
      [300, H - 300]
    ][s];

const COLD = COL.slice(),
  COLL = ['#0a8fd1', '#e0356a', '#b88a00', '#2fa84a'],
  BG = () => (LT ? '#f4f6fa' : '#0b0e16'),
  FG = () => (LT ? '#1b2030' : '#fff');

const TR = {
  wall: { n: '壁', d: '触れると大減速する長い壁', life: 5 },
  saw: { n: 'ノコギリ', d: '往復する刃。触れると大ダメージ', life: 5 },
  glue: { n: '粘着ワナ', d: '範囲内では大きく減速する', life: 5 },
  mine: { n: '地雷', d: '踏むと爆発し範囲にダメージ。爆発後10秒で復活', life: 5 },
  cutter: { n: 'ラインカッター', d: '通過するとラインが切れる', life: 5 },
  panel: { n: '加速パネル', d: '踏むと向きの方向へ急加速する', life: 5 },
  laser: { n: 'レーザー', d: '一定間隔で直線を撃つ砲台', life: 5 },
  hole: { n: 'ブラックホール', d: '引き寄せ、中心に入ると即死', life: 5 }
};

const ICON = {
  wall: '<rect x="6" y="15" width="48" height="10" fill="currentColor" opacity=".3"/><rect x="6" y="15" width="48" height="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 25l8-10M20 25l8-10M30 25l8-10M40 25l8-10" stroke="currentColor" stroke-width="2"/>',
  saw: '<line x1="6" y1="20" x2="54" y2="20" stroke="currentColor" stroke-dasharray="4 4"/><circle cx="30" cy="20" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  glue: '<circle cx="30" cy="20" r="16" fill="currentColor" opacity=".35"/>',
  mine: '<circle cx="30" cy="20" r="5" fill="currentColor"/><circle cx="30" cy="20" r="16" fill="none" stroke="currentColor" stroke-dasharray="3 3"/>',
  cutter:
    '<line x1="6" y1="20" x2="54" y2="20" stroke="currentColor" stroke-width="5" stroke-dasharray="7 5"/>',
  panel:
    '<rect x="8" y="6" width="44" height="28" fill="currentColor" opacity=".25"/><path d="M18 12l8 8-8 8M32 12l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  laser:
    '<rect x="4" y="13" width="14" height="14" fill="currentColor"/><line x1="18" y1="20" x2="57" y2="20" stroke="currentColor" stroke-width="7" opacity=".3"/><line x1="18" y1="20" x2="57" y2="20" stroke="currentColor" stroke-width="2.5"/>',
  hole: '<circle cx="30" cy="20" r="5" fill="currentColor"/><circle cx="30" cy="20" r="16" fill="none" stroke="currentColor" stroke-dasharray="3 4"/>'
};

const MM = { w: 168, h: 105, x: VW - 168 - 12, y: VH - 105 - 12 };

/* カメラ: 臨界減衰ばねで「自機+先読み」へなめらかに追従(速度が急変しない) */
const CAM = {
  omega: 5 /* 大きいほど素早く追従 */,
  lead: 0.6 /* 先読み(秒) */,
  leadMax: 320 /* 先読みの上限px */
};

/* ---------- 基本攻撃(Shiftキー長押しで射撃) ----------
   dmg=1発のダメージ / burst=1回の射撃の連射数 / gap=連射間隔 / cd=射撃後の硬直(次を撃てるまで)
   cost=1回の射撃の消費エネルギー(アフターイメージは1発ごと) / cnt=同時発射数 / v=弾速 / r=弾の半径 / range=射程
   消費はおよそ毎秒12前後の持続射撃になるよう揃えてある(回復は静止時6・全速時22 → 走りながらなら保つ、止まると減る) */
const WP = {
  plain: {
    n: 'プレーンアサルト',
    d: 'ブースト中は硬直が半減する。',
    dmg: 3,
    burst: 3,
    gap: 0.07,
    cd: 0.35,
    cost: 7,
    v: 900,
    r: 3,
    range: 520,
    sp: 'boostCD'
  },
  omitoast: {
    n: '焼きたてトースト弾',
    d: '着弾地点に2秒間炎を残し、触れた敵に毎秒3ダメージ(設置者本人は受けない)。',
    dmg: 3,
    burst: 2,
    gap: 0.09,
    cd: 0.45,
    cost: 7.5,
    v: 840,
    r: 3.5,
    range: 460,
    sp: 'fire'
  },
  tanker: {
    n: 'ヘビーインパクト砲',
    d: '当たると強いノックバックと0.35秒のスタン(スタン後1秒は再スタンしない)。',
    dmg: 20,
    burst: 1,
    gap: 0,
    cd: 1.0,
    cost: 12,
    v: 820,
    r: 5,
    range: 500,
    sp: 'heavy',
    kb: 380,
    stun: 0.35
  },
  highline: {
    n: 'エネルギーブラスト',
    d: '1発目は太く短く、2発目は細く長い。',
    dmg: 7,
    burst: 2,
    gap: 0.1,
    cd: 0.5,
    cost: 8.5,
    v: 900,
    r: 3,
    range: 500,
    sp: 'dual',
    shots: [
      { v: 820, r: 5, range: 320 },
      { v: 1050, r: 2.5, range: 680 }
    ]
  },
  bonaparte: {
    n: 'エンシェントロケット',
    d: '正面にいる相手を軽くホーミングする。',
    dmg: 3,
    burst: 3,
    gap: 0.08,
    cd: 0.45,
    cost: 8,
    v: 800,
    r: 3.5,
    range: 560,
    sp: 'homing',
    turn: 1.6,
    cone: 0.8
  },
  weolpan: {
    n: '位相シフトビーム',
    d: '最速・最長射程。敵機を貫通し、壁(妨害)もすり抜ける。',
    dmg: 4,
    burst: 2,
    gap: 0.07,
    cd: 0.45,
    cost: 8,
    v: 1150,
    r: 2.5,
    range: 850,
    sp: 'pierce'
  },
  afterimage: {
    n: 'アクセラレーション・ガトリング',
    d: '機体の速度が上がるほど連射間隔が短くなる(0.1秒→0.065秒)。',
    dmg: 1,
    burst: 1,
    gap: 0,
    cd: 0.1,
    cdMin: 0.065,
    cost: 1,
    v: 940,
    r: 2.5,
    range: 480,
    spread: 0.06,
    sp: 'accRate'
  },
  spine: {
    n: 'ニードルショットガン',
    d: '時間差なしで前方扇状に3発を同時に発射する。',
    dmg: 5,
    burst: 1,
    gap: 0,
    cd: 0.8,
    cost: 10,
    cnt: 3,
    fan: 0.16,
    v: 880,
    r: 2.5,
    range: 360,
    sp: 'fan'
  },
  kyuushiki: {
    n: '誘爆フレア弾',
    d: '着弾地点が小爆発する(直撃した相手は爆風を受けない)。地雷の感知範囲を通ると、その地雷の起爆が始まる。',
    dmg: 2,
    burst: 3,
    gap: 0.07,
    cd: 0.4,
    cost: 8,
    v: 900,
    r: 3,
    range: 520,
    sp: 'flare',
    boomR: 45,
    boomDmg: 2
  },
  plain2: {
    n: 'デュアルアサルト',
    d: '並列2発。遠くへ飛ぶほど2列の軌道が波打ってブレる。',
    dmg: 2,
    burst: 2,
    gap: 0.07,
    cd: 0.4,
    cost: 7,
    cnt: 2,
    offset: 6,
    v: 930,
    r: 2.5,
    range: 540,
    sp: 'wobble'
  }
  // js/config.js の WP 定義の直後に置いて一括テスト調整
Object.values(WP).forEach(w => {
  w.v = Math.round(w.v * 1.5);          // 弾速 1.5倍
  w.range = Math.round(w.range * 1.5);  // 射程 1.5倍（2倍にしたい場合は 2.0 に）
  w.cost = +(w.cost * 1.25).toFixed(1); // コスト 1.25倍
  w.r += 1.5;                           // 当たり判定半径を +1.5px 拡大して当てやすく
  if (w.shots) {
    w.shots.forEach(s => {
      s.v = Math.round(s.v * 1.5);
      s.range = Math.round(s.range * 1.5);
      s.r += 1.5;
    });
  }
});
};
const WP_SYS = {
  spineAuraR: 19 /* スパインの近接トゲの半径(相手の半径は別に加算) */,
  spineAuraTick: 0.25,
  spineAuraDmg: 2,
  flinchPerDmg: 0.035 /* 被弾1ダメージあたり、自分の射撃がブレる角度(rad) */,
  flinchMax: 0.25,
  flinchRec: 0.35 /* ブレの回復(rad/秒) */,
  slowPerDmg: 0.018 /* 被弾1ダメージあたりの減速率 */,
  slowMax: 0.35,
  noEnergyCdK: 1.6 /* エネルギー不足で撃つときの硬直倍率 */,
  inherit: 0.25 /* 弾が引き継ぐ機体速度の割合 */,
  stunImm: 1.0 /* スタン後の再スタン無効時間 */,
  fireR: 40,
  fireT: 2.0,
  fireDps: 3,
  fireTick: 0.5,
  mineSense: 75 /* 地雷の感知半径(traps.jsの値と同じ) */
};
