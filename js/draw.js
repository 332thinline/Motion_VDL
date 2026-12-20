'use strict';
/* =========================================================
   MOTION & VISUAL DESIGN LAB v0.3 — 描画エンジン
   すべての描画は 960×540 の座標で行う（表示サイズに合わせて拡大縮小）
   ========================================================= */
const TAU = Math.PI * 2, W = 960, H = 540;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = d => d * Math.PI / 180;
const FONT = 'system-ui,"Hiragino Sans","Yu Gothic",sans-serif';
function hex(c) { const n = parseInt((c || '#ffffff').slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${clamp(a, 0, 1)})`; }
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function mk(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function bg(g, c = '#07080c') { g.fillStyle = c; g.fillRect(0, 0, W, H); }
function text(g, t, x, y, o = {}) {
  g.save(); g.font = `${o.bold ? 700 : 500} ${o.size || 15}px ${FONT}`;
  g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
  if (o.box) { const m = g.measureText(t).width, s = o.size || 15, x0 = o.align === 'center' ? x - m / 2 : o.align === 'right' ? x - m : x;
    g.fillStyle = 'rgba(8,10,14,.84)'; g.fillRect(x0 - 6, y - s - 2, m + 12, s + 10); }
  g.fillStyle = o.color || '#ffe1f3'; g.fillText(t, x, y); g.restore();
}
function lineP(g, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function arrow(g, x1, y1, x2, y2, c = '#ffd166', w = 2) {
  g.save(); g.strokeStyle = g.fillStyle = c; g.lineWidth = w; lineP(g, x1, y1, x2, y2);
  const a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - 11 * Math.cos(a - .45), y2 - 11 * Math.sin(a - .45)); g.lineTo(x2 - 11 * Math.cos(a + .45), y2 - 11 * Math.sin(a + .45)); g.fill(); g.restore();
}
function dot(g, x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); }
function guideNum(g, n, x, y) { dot(g, x, y, 13, '#ffd166'); text(g, String(n), x, y + 5, { align: 'center', color: '#111', bold: 1, size: 14 }); }
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
/* 決まった順番の乱数（同じ番号なら毎回同じ値）*/
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const tri = p => 1 - Math.abs(2 * (((p % 1) + 1) % 1) - 1);

/* ---------- イージング（AEのキーフレーム補間のイメージ）---------- */
const EASE = {
  linear: x => x,
  in: x => x * x * x,
  out: x => 1 - Math.pow(1 - x, 3),
  inout: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  back: x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  bounce: x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; },
  elastic: x => x === 0 || x === 1 ? x : Math.pow(2, -10 * x) * Math.sin((x * 10 - .75) * TAU / 3) + 1,
  hold: x => x < 1 ? 0 : 1
};
const ez = (name, x) => (EASE[name] || EASE.linear)(clamp(x, 0, 1));

/* ---------- 配色 ---------- */
const PAL = {
  night: { bg1: '#0d0b2a', bg2: '#3a1a5c', a: '#ff5fa8', b: '#6fe3ff', c: '#ffd166', ink: '#ffffff' },
  neon: { bg1: '#05050a', bg2: '#101030', a: '#39ff9c', b: '#ff2bd6', c: '#2bd9ff', ink: '#f4fffb' },
  mono: { bg1: '#0a0a0a', bg2: '#2a2a2a', a: '#ffffff', b: '#9a9a9a', c: '#ff3b3b', ink: '#ffffff' },
  pastel: { bg1: '#ffd9e8', bg2: '#c9e4ff', a: '#ff7eb6', b: '#7aa8ff', c: '#ffe27a', ink: '#3a2a55' },
  goth: { bg1: '#07060a', bg2: '#2a0f22', a: '#c71f4f', b: '#d9d4e8', c: '#7a3cff', ink: '#f2eef8' }
};

/* ---------- 作例イラスト（教材用のオリジナル）----------
   月・星・山・街のシルエット。合成・マスク・グリッチの「元素材」として使う */
function artPlate(g, t = 0, o = {}) {
  const p = PAL[o.pal || 'night'];
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, p.bg1); gr.addColorStop(1, p.bg2);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const x = hash(i) * W, y = hash(i + 99) * 300, tw = .4 + .6 * tri(t * .3 + hash(i + 7)); dot(g, x, y, 1 + hash(i + 3) * 1.6, `rgba(255,255,255,${.25 + .6 * tw})`); }
  const mx = 650, my = 150; const mg = g.createRadialGradient(mx, my, 10, mx, my, 160); mg.addColorStop(0, rgba(p.c, .5)); mg.addColorStop(1, rgba(p.c, 0));
  g.fillStyle = mg; g.fillRect(0, 0, W, H); dot(g, mx, my, 70, p.c); dot(g, mx + 26, my - 14, 64, rgba(p.bg1, .55));
  g.fillStyle = rgba(p.b, .35); g.beginPath(); g.moveTo(0, 380); for (let x = 0; x <= W; x += 40) g.lineTo(x, 360 - Math.sin(x * .012) * 50 - Math.sin(x * .031) * 20); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = rgba(p.a, .55); g.beginPath(); g.moveTo(0, 430); for (let x = 0; x <= W; x += 30) g.lineTo(x, 420 - Math.sin(x * .02 + 1) * 30); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = '#08060f';
  for (let i = 0, x = 0; x < W; i++) { const w = 30 + hash(i + 40) * 50, h = 40 + hash(i + 80) * 110; g.fillRect(x, H - h, w - 4, h); x += w; }
  g.fillStyle = rgba(p.c, .8); for (let i = 0; i < 60; i++) { const x = hash(i + 200) * W, y = H - hash(i + 300) * 100; if (hash(i + 400) > .4) g.fillRect(x, y, 4, 5); }
}
/* 大きな文字（タイトル素材）*/
function bigWord(g, word, x, y, size, color, o = {}) {
  g.save(); g.font = `${o.weight || 900} ${size}px ${o.font || FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = color; g.strokeText(word, x, y); } else { g.fillStyle = color; g.fillText(word, x, y); }
  g.restore();
}
/* 作例の図形モチーフ（ハート・十字・星・リボン）*/
function motif(g, type, x, y, s, color, rot = 0, fill = true, lw = 4) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = g.strokeStyle = color; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath();
  if (type === 'heart') { g.moveTo(0, s * .35); g.bezierCurveTo(-s * .9, -s * .25, -s * .45, -s * .85, 0, -s * .38); g.bezierCurveTo(s * .45, -s * .85, s * .9, -s * .25, 0, s * .35); }
  else if (type === 'cross') { const a = s * .14; g.moveTo(-a, -s * .5); g.lineTo(a, -s * .5); g.lineTo(a, -s * .22); g.lineTo(s * .32, -s * .22); g.lineTo(s * .32, s * .06); g.lineTo(a, s * .06); g.lineTo(a, s * .5); g.lineTo(-a, s * .5); g.lineTo(-a, s * .06); g.lineTo(-s * .32, s * .06); g.lineTo(-s * .32, -s * .22); g.lineTo(-a, -s * .22); g.closePath(); }
  else if (type === 'star') { for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .2 : s * .5, a = i * TAU / 10; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); }
  else if (type === 'circle') g.arc(0, 0, s / 2, 0, TAU);
  else if (type === 'square') g.rect(-s / 2, -s / 2, s, s);
  else if (type === 'tri') { g.moveTo(0, -s / 2); g.lineTo(s * .45, s * .35); g.lineTo(-s * .45, s * .35); g.closePath(); }
  else if (type === 'ribbon') { g.moveTo(0, 0); g.lineTo(-s * .5, -s * .3); g.lineTo(-s * .5, s * .3); g.closePath(); g.moveTo(0, 0); g.lineTo(s * .5, -s * .3); g.lineTo(s * .5, s * .3); g.closePath(); }
  else if (type === 'ring') { g.arc(0, 0, s / 2, 0, TAU); fill = false; }
  if (fill) g.fill(); else g.stroke(); g.restore();
}

/* ---------- 作業用キャンバス ---------- */
const BUF = {}; const buf = (k, w = W, h = H) => { const b = BUF[k] || (BUF[k] = mk(w, h)); const p = b.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; p.globalCompositeOperation = 'source-over'; return [b, p]; };

/* ---------- グリッチ（RGBずれ・ブロック・反転・走査線・モザイク・ノイズ）----------
   src のキャンバスを g に描く。o の値は 0〜100 */
function glitchFX(g, src, t, o) {
  const step = Math.floor(t * (o.speed || 12)), R = k => hash(step * 13.7 + k);
  const burst = (o.burst == null ? 1 : R(1) < o.burst / 100 ? 1 : 0);
  const [a, pa] = buf('gA'), [b, pb] = buf('gB');
  // 1. RGBずれ（シフトチャンネル）
  const sh = (o.rgb || 0) * .4 * (o.rgbJitter ? (.4 + R(2) * 1.2) * (burst ? 1 : .25) : 1);
  pa.fillStyle = '#000'; pa.fillRect(0, 0, W, H);
  if (sh > .2) {
    [['#ff0000', -sh, 0], ['#00ff00', 0, 0], ['#0000ff', sh, 0]].forEach(([col, dx, dy]) => {
      pb.globalCompositeOperation = 'source-over'; pb.clearRect(0, 0, W, H); pb.drawImage(src, 0, 0);
      pb.globalCompositeOperation = 'multiply'; pb.fillStyle = col; pb.fillRect(0, 0, W, H);
      pa.globalCompositeOperation = 'lighter'; pa.drawImage(b, dx, dy);
    });
    pa.globalCompositeOperation = 'source-over';
  } else pa.drawImage(src, 0, 0);
  // 2. モザイク
  if (o.mosaic > 0 && burst) {
    const n = Math.max(8, Math.round(W / (2 + o.mosaic * .5))), m = Math.round(n * H / W);
    const [c, pc] = buf('gC', 240, 136); pc.imageSmoothingEnabled = true; pc.clearRect(0, 0, 240, 136); pc.drawImage(a, 0, 0, n, m);
    const y0 = o.mosaicFull ? 0 : Math.floor(R(5) * H * .6), h = o.mosaicFull ? H : H * (.15 + R(6) * .3);
    pa.imageSmoothingEnabled = false; pa.save(); pa.beginPath(); pa.rect(0, y0, W, h); pa.clip(); pa.drawImage(c, 0, 0, n, m, 0, 0, W, H); pa.restore(); pa.imageSmoothingEnabled = true;
  }
  // 3. ブロックずれ（ディスプレイスメント）
  g.drawImage(a, 0, 0);
  const nS = Math.round((o.slices || 0) / 100 * 18 * (burst ? 1 : .2));
  for (let i = 0; i < nS; i++) {
    const y = Math.floor(R(10 + i) * H), h = 4 + Math.floor(R(30 + i) * 46), dx = (R(50 + i) - .5) * (o.amount || 40) * 6;
    g.drawImage(a, 0, y, W, h, dx, y, W, h);
    if (R(70 + i) > .7) { g.fillStyle = rgba(['#ff2bd6', '#2bd9ff', '#39ff9c'][i % 3], .25); g.fillRect(0, y, W, h); }
  }
  // 4. 反転（チャンネル > 反転）
  if (o.invert && R(90) < o.invert / 100 * (burst ? 1 : 0)) { g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }
  // 5. ノイズ
  if (o.noise > 0) { g.save(); for (let i = 0; i < o.noise * 8; i++) { g.fillStyle = `rgba(255,255,255,${R(200 + i) * .5})`; g.fillRect(R(400 + i) * W, R(600 + i) * H, 1 + R(800 + i) * 3, 1); } g.restore(); }
  // 6. 走査線
  if (o.scan > 0) { g.save(); g.fillStyle = `rgba(0,0,0,${o.scan / 100 * .55})`; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2); g.restore(); }
}

/* ---------- キャラクター（提供PSD「Gothic_Doll.psd」の8レイヤー：assets/*.png）----------
   PSDを50%に縮小して書き出した画像。座標は「腰（PSDの 864,940）」を原点にした、縮小後のピクセル。
   左右は本人基準：R_＝本人の右＝画面の左。 ax,ay＝そのレイヤーの中でのアンカーポイント */
const CHAR_SCALE = .354;               // 全身がおよそ370pxになる倍率
const PARTS = {
  body: { src: 'assets/body.png', ax: 231.5, ay: 260 },                       /* 腰 */
  head: { src: 'assets/head.png', ax: 137, ay: 183 },                         /* 首の付け根（あごの下）*/
  armR: { src: 'assets/R_shoulder.png', ax: 95, ay: 21 },                     /* 肩（袖つきの上腕）*/
  foreR: { src: 'assets/R_hand.png', ax: 149.5, ay: 15.5 },                   /* ひじ（前腕と手）*/
  armL: { src: 'assets/L_shoulder.png', ax: 21.5, ay: 21 },
  foreL: { src: 'assets/L_hand.png', ax: 14, ay: 12.5 },
  legR: { src: 'assets/R_leg.png', ax: 41.5, ay: 12, el: [41.5, 215], wr: [41.5, 400] },   /* 股関節・ひざ・足首 */
  legL: { src: 'assets/L_leg.png', ax: 41.5, ay: 10.5, el: [41.5, 215], wr: [41.5, 400] }
};
const CHAR_IMG = {}; let CHAR_OK = 0;
const CHAR_READY = Promise.all(Object.entries(PARTS).map(([n, p]) => new Promise(res => { const im = new Image(); im.onload = () => { CHAR_IMG[n] = im; CHAR_OK++; res(); }; im.onerror = res; im.src = p.src + '?v=0.4.1'; })));
/* リグの階層（AEの「親とリンク」）。pivot＝親の中でのアンカーポイントの位置 */
const RIG = {
  master: { parent: null, pivot: [0, 0] },
  hip: { parent: 'master', pivot: [0, 0] },
  legR: { parent: 'hip', pivot: [-48.5, 142.5] }, legL: { parent: 'hip', pivot: [48.5, 142.5] },
  body: { parent: 'hip', pivot: [0, 0] },
  head: { parent: 'body', pivot: [-1.5, -231] },
  armR: { parent: 'body', pivot: [-55, -192] }, armL: { parent: 'body', pivot: [56, -192] },
  foreR: { parent: 'armR', pivot: [-71, 145] }, foreL: { parent: 'armL', pivot: [72, 145] }
};
/* PSDと同じ重なり順（下→上）*/
const ORDER = ['legL', 'legR', 'armL', 'foreL', 'armR', 'foreR', 'body', 'head'];
const ORDER_FRONT_ARMS = ORDER;
function rigMatrices(pose) {
  const M = {};
  const get = name => {
    if (M[name]) return M[name];
    const r = RIG[name], p = pose[name] || {};
    const parent = r.parent ? get(r.parent) : new DOMMatrix();
    return M[name] = parent.translate(r.pivot[0] + (p.x || 0), r.pivot[1] + (p.y || 0)).rotate(p.r || 0).scale(p.sx || 1, p.sy || 1);
  };
  Object.keys(RIG).forEach(get); return M;
}
/* 1枚の絵を、付け根→先の軸にそって帯に切り、帯の境目で少しずつ回す（パペットのイメージ）。
   bends＝[[軸上の距離, 角度], ...] */
function drawLimb(g, name, bends, mesh) {
  const P = PARTS[name], im = CHAR_IMG[name]; if (!im) return;
  const [ex, ey] = P.el, [wx, wy] = P.wr, phi = Math.atan2(wy - P.ay, wx - P.ax) - Math.PI / 2;
  const elD = Math.hypot(ex - P.ax, ey - P.ay), L = Math.hypot(im.width, im.height);
  const cuts = [-80, ...bends.map(b => b[0]), L];
  g.save(); g.rotate(phi);
  for (let k = 0; k < cuts.length - 1; k++) {
    g.save();
    for (let j = 0; j < k; j++) { const d = bends[j][0]; g.translate(0, d); g.rotate(rad(bends[j][1])); g.translate(0, -d); }
    g.beginPath(); g.rect(-400, cuts[k] - (k ? 8 : 0), 800, cuts[k + 1] - cuts[k] + (k ? 10 : 2)); g.clip();
    g.rotate(-phi); g.drawImage(im, -P.ax, -P.ay); g.restore();
  }
  if (mesh) {
    const at = d => { let px = 0, py = 0, ang = 0, last = 0; for (const [bd, bb] of bends) { if (bd > d) break; px += -Math.sin(ang) * (bd - last); py += Math.cos(ang) * (bd - last); ang += rad(bb); last = bd; } return [px - Math.sin(ang) * (d - last), py + Math.cos(ang) * (d - last), ang]; };
    const side = (dd, k) => { const [px, py, a] = at(dd); return [px + Math.cos(a) * k, py + Math.sin(a) * k]; };
    const end = Math.hypot(wx - P.ax, wy - P.ay);
    g.lineWidth = 1.2 / CHAR_SCALE; g.strokeStyle = 'rgba(255,209,102,.45)';
    for (let dd = 0; dd < end + 60; dd += 30) { const A1 = side(dd, -30), A2 = side(dd, 30), B1 = side(dd + 30, -30), B2 = side(dd + 30, 30); g.beginPath(); g.moveTo(...A1); g.lineTo(...A2); g.lineTo(...B2); g.lineTo(...B1); g.closePath(); g.moveTo(...A1); g.lineTo(...B2); g.stroke(); }
    [0, elD, end].forEach(dd => { const [px, py] = at(dd); dot(g, px, py, 6 / CHAR_SCALE, '#ffd166'); g.strokeStyle = '#111'; g.lineWidth = 1.5 / CHAR_SCALE; g.beginPath(); g.arc(px, py, 6 / CHAR_SCALE, 0, TAU); g.stroke(); });
  }
  g.restore();
}
/* 頭：ツインテールの毛先だけを横にずらす（根元は固定＝パペットの考え方）*/
function drawHead(g, sL, sR) {
  const im = CHAR_IMG.head, P = PARTS.head; if (!im) return;
  if (Math.abs(sL) < .3 && Math.abs(sR) < .3) { g.drawImage(im, -P.ax, -P.ay); return; }
  const C = 8, y0 = 110;
  g.drawImage(im, 0, 0, im.width, y0, -P.ax, -P.ay, im.width, y0);
  for (let y = y0; y < im.height; y += C) for (let x = 0; x < im.width; x += C) {
    const v = Math.pow((y - y0) / (im.height - y0), 1.3), cx = x + C / 2;
    const wL = clamp((95 - cx) / 35, 0, 1), wR = clamp((cx - 192) / 35, 0, 1);
    const dx = v * (sL * wL + sR * wR) * 2.2, h = Math.min(C, im.height - y), w = Math.min(C, im.width - x);
    g.drawImage(im, x, y, w, h, x - P.ax + dx - .5, y - P.ay - .5, w + 1, h + 1);
  }
}
/* 胴体：スカートのすそだけを横にずらす */
function drawBody(g, sk) {
  const im = CHAR_IMG.body, P = PARTS.body; if (!im) return;
  if (Math.abs(sk) < .3) { g.drawImage(im, -P.ax, -P.ay); return; }
  const y0 = 270, S = 3; g.drawImage(im, 0, 0, im.width, y0, -P.ax, -P.ay, im.width, y0);
  for (let y = y0; y < im.height; y += S) { const v = Math.pow((y - y0) / (im.height - y0), 1.5), h = Math.min(S, im.height - y); g.drawImage(im, 0, y, im.width, h, -P.ax + sk * 2.2 * v, y - P.ay - .5, im.width, h + 1); }
}
/* pose: { master:{x,y,r,sx,sy}, body:{r,sy}, head:{r}, armR/armL:{r}, foreR/foreL:{r}(ひじ), legR/legL:{r}, sway:{tail,tail2,skirt} }
   o: { rig, puppet, mesh, frontArms, labels } */
function drawCharacter(g, pose, o = {}) {
  if (!CHAR_OK) { g.save(); text(g, 'キャラクター画像を読み込み中…', 0, 0, { align: 'center', size: 20 }); g.restore(); return; }
  g.save(); g.scale(CHAR_SCALE, CHAR_SCALE);
  const M = rigMatrices(pose), base = g.getTransform(), sw = pose.sway || {};
  for (const name of ORDER) {
    g.setTransform(base.multiply(M[name]));
    if (name === 'legR' || name === 'legL') {
      const kn = (pose[name === 'legR' ? 'kneeR' : 'kneeL'] || {}).r || 0, P = PARTS[name], elD = Math.hypot(P.el[0] - P.ax, P.el[1] - P.ay);
      if (Math.abs(kn) > .2 || (o.puppet && o.mesh)) drawLimb(g, name, [...Array(8)].map((_, i) => [elD - 60 + i * 15, kn / 8]), o.puppet && o.mesh);
      else g.drawImage(CHAR_IMG[name], -P.ax, -P.ay);
    }
    else if (name === 'head') drawHead(g, sw.tail || 0, sw.tail2 ?? sw.tail ?? 0);
    else if (name === 'body') drawBody(g, sw.skirt || 0);
    else { const P = PARTS[name], im = CHAR_IMG[name]; if (im) g.drawImage(im, -P.ax, -P.ay); }
  }
  g.setTransform(base);
  if (o.rig) drawRigGuide(g, M, base, o);
  g.restore();
}
/* アンカーポイント（＋）とヌル（□）、親子の線 */
function drawRigGuide(g, M, base, o) {
  const pt = n => { const m = base.multiply(M[n]); return [m.e, m.f]; };
  const s = Math.hypot(base.a, base.b) / CHAR_SCALE;      // 画面への倍率（キャラの外側の拡大）
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  Object.entries(RIG).forEach(([n, r]) => { if (!r.parent || r.parent === 'master') return; const [x1, y1] = pt(r.parent), [x2, y2] = pt(n); g.strokeStyle = 'rgba(111,227,255,.9)'; g.lineWidth = 2 * s; g.setLineDash([5 * s, 4 * s]); lineP(g, x1, y1, x2, y2); });
  g.setLineDash([]);
  Object.keys(RIG).forEach(n => { if (n === 'master') return; const [x, y] = pt(n), isNull = n === 'hip';
    if (isNull) { g.strokeStyle = '#ff5fa8'; g.lineWidth = 2.5 * s; g.strokeRect(x - 11 * s, y - 11 * s, 22 * s, 22 * s); }
    else { g.strokeStyle = '#ffd166'; g.lineWidth = 2 * s; g.beginPath(); g.arc(x, y, 6 * s, 0, TAU); g.stroke(); lineP(g, x - 10 * s, y, x + 10 * s, y); lineP(g, x, y - 10 * s, x, y + 10 * s); }
    const LP = { hip: [16, 5, 'left'], head: [0, -16, 'center'], armR: [-14, -10, 'right'], armL: [14, -10, 'left'], foreR: [-14, 4, 'right'], foreL: [14, 4, 'left'], legR: [-14, 22, 'right'], legL: [14, 22, 'left'] }[n];
    if (o.labels && o.labels[n] && LP) { g.font = `700 ${12 * s}px ${FONT}`; g.textAlign = LP[2]; g.lineWidth = 3 * s; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(o.labels[n], x + LP[0] * s, y + LP[1] * s); g.fillStyle = isNull ? '#ff9cc8' : '#ffe39a'; g.fillText(o.labels[n], x + LP[0] * s, y + LP[1] * s); g.textAlign = 'left'; }
  });
  g.restore();
}

/* ---------- 文字を1文字ずつ扱う（テキストアニメーター）---------- */
function charLayout(g, str, size, weight = 800) {
  g.save(); g.font = `${weight} ${size}px ${FONT}`; const ws = [...str].map(ch => g.measureText(ch).width); g.restore();
  const total = ws.reduce((a, b) => a + b, 0); let x = -total / 2;
  return [...str].map((ch, i) => { const c = { ch, x: x + ws[i] / 2, w: ws[i], i }; x += ws[i]; return c; });
}
