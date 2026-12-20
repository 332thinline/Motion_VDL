'use strict';
/* =========================================================
   章ごとの専用シミュレーター
   params: [key, ラベル, 種類, ...]
     range : min, max, step, 単位 ／ select: [[値, 表示名], ...] ／ color ／ toggle
   draw(g, s, t)：s＝設定、t＝秒
   ========================================================= */
const OPT = {
  pal: [['night', 'NIGHT 夜'], ['neon', 'NEON ネオン'], ['goth', 'GOTHIC ゴシック'], ['mono', 'MONO モノクロ'], ['pastel', 'PASTEL パステル']],
  ease: [['linear', 'リニア（等速）'], ['in', 'イーズイン（ゆっくり出る）'], ['out', 'イーズアウト（ゆっくり止まる）'], ['inout', 'イージーイーズ（F9）'], ['back', 'オーバーシュート（行き過ぎて戻る）'], ['bounce', 'バウンド'], ['elastic', 'エラスティック（ゴム）'], ['hold', '停止（ホールド）']],
  blend: [['source-over', '通常 Normal'], ['multiply', '乗算 Multiply'], ['screen', 'スクリーン Screen'], ['lighter', '加算 Add'], ['overlay', 'オーバーレイ Overlay'], ['soft-light', 'ソフトライト Soft Light'], ['hard-light', 'ハードライト Hard Light'], ['color-dodge', 'カラー覆い焼き Color Dodge'], ['darken', '比較（暗）Darken'], ['lighten', '比較（明）Lighten'], ['difference', '差 Difference'], ['exclusion', '除外 Exclusion'], ['hue', '色相 Hue'], ['color', 'カラー Color'], ['luminosity', '輝度 Luminosity']]
};
const BLEND_JP = Object.fromEntries(OPT.blend.map(([k, v]) => [k, v]));
const SIMS = {};
const label = (g, s, ...a) => { if (s.guide) text(g, ...a); };

/* ---------- 01 LAYOUT：AI・PSでのレイアウトとレイヤー分け ---------- */
const LAYOUTS = {
  center: { title: [480, 440], art: [480, 215, .8], shapes: 'ring' },
  thirds: { title: [320, 360], art: [640, 180, .8], shapes: 'scatter' },
  diagonal: { title: [330, 400], art: [650, 170, .9], shapes: 'diag' },
  split: { title: [250, 270], art: [700, 270, .9], shapes: 'split' },
  frame: { title: [480, 430], art: [480, 220, .65], shapes: 'frame' },
  pattern: { title: [480, 440], art: [480, 215, .75], shapes: 'pattern' }
};
function layoutLayers(g, s, t, layer) {
  const p = PAL[s.pal], L = LAYOUTS[s.layout], m = s.margin;
  if (layer === 'bg') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, p.bg1); gr.addColorStop(1, p.bg2); g.fillStyle = gr; g.fillRect(0, 0, W, H); return; }
  if (layer === 'shape') {
    g.save(); g.globalAlpha = .9;
    if (L.shapes === 'ring') { for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * .2; motif(g, i % 2 ? 'star' : 'cross', 480 + Math.cos(a) * 200, 260 + Math.sin(a) * 150, 26, i % 2 ? p.c : p.b); } }
    else if (L.shapes === 'scatter') { for (let i = 0; i < 14; i++) motif(g, ['heart', 'star', 'cross', 'circle'][i % 4], 60 + hash(i) * 840, 40 + hash(i + 9) * 460, 18 + hash(i + 3) * 26, [p.a, p.b, p.c][i % 3], hash(i + 5) * 3 + t * .3 * (i % 2 ? 1 : -1)); }
    else if (L.shapes === 'diag') { g.strokeStyle = p.a; g.lineWidth = 10; for (let i = -3; i < 6; i++) lineP(g, i * 160, H, i * 160 + 540, 0); }
    else if (L.shapes === 'split') { g.fillStyle = rgba(p.a, .85); g.fillRect(0, 0, 440, H); motif(g, 'ring', 700, 270, 360, p.c, 0, false, 6); }
    else if (L.shapes === 'frame') { g.strokeStyle = p.c; g.lineWidth = 6; g.strokeRect(m + 10, m + 10, W - 2 * m - 20, H - 2 * m - 20); for (const [x, y] of [[m + 10, m + 10], [W - m - 10, m + 10], [m + 10, H - m - 10], [W - m - 10, H - m - 10]]) motif(g, 'cross', x, y, 40, p.a); }
    else { for (let y = 30; y < H; y += 60) for (let x = 30 + (y / 60 % 2) * 30; x < W; x += 60) motif(g, 'heart', x, y + Math.sin(t * 2 + x * .02) * 4, 18, rgba(p.a, .5)); }
    g.restore(); return;
  }
  if (layer === 'art') { const [x, y, sc] = L.art; g.save(); g.translate(x, y); g.scale(sc, sc); drawCharacter(g, { master: { y: 0 } }); g.restore(); return; }
  if (layer === 'text') { const [x, y] = L.title; bigWord(g, 'NIGHT PARADE', x, y, s.layout === 'split' ? 54 : 72, p.ink); text(g, 'VJ MOTION GRAPHICS 2027', x, y + 56, { align: 'center', size: 22, color: p.c, bold: 1 }); }
}
SIMS.layout = {
  params: [['layout', 'レイアウトの型', 'select', [['center', '中央配置'], ['thirds', '三分割'], ['diagonal', '対角線'], ['split', '左右分割'], ['frame', 'フレーム（枠）'], ['pattern', 'パターン（敷き詰め）']]],
    ['pal', '配色', 'select', OPT.pal], ['explode', 'レイヤー分解表示', 'range', 0, 100, 1, '%'], ['margin', '余白（セーフエリア）', 'range', 0, 90, 1, 'px'],
    ['grid', 'ガイド線（三分割）', 'toggle'], ['safe', 'セーフエリア枠', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { layout: 'center', pal: 'goth', explode: 0, margin: 48, grid: true, safe: true, guide: true },
  draw(g, s, t) {
    const layers = ['bg', 'shape', 'art', 'text'], names = ['背景（PS）', 'シェイプ・模様（AI）', 'キャラクター（PS・パーツ分け）', '文字（AI・アウトライン化しない）'];
    const ex = s.explode / 100;
    bg(g, '#07080c');
    if (ex < .01) { layers.forEach(l => layoutLayers(g, s, t, l)); }
    else {
      const [c, pc] = buf('lay');
      layers.forEach((l, i) => {
        pc.clearRect(0, 0, W, H); layoutLayers(pc, s, t, l);
        g.save(); const k = i - 1.5; g.translate(480 + k * 120 * ex, 270 - k * 70 * ex); g.transform(1, -.2 * ex, 0, 1, 0, 0); const sc = 1 - .45 * ex; g.scale(sc, sc);
        g.globalAlpha = l === 'bg' ? 1 : 1; g.drawImage(c, -480, -270); g.strokeStyle = rgba('#ffd166', ex); g.lineWidth = 3; g.strokeRect(-480, -270, W, H); g.restore();
        if (s.guide && ex > .5) text(g, `${4 - i}. ${names[i]}`, 480 + k * 120 * ex + 150 * ex, 270 - k * 70 * ex - 140 * ex, { box: 1, size: 15, color: '#ffe39a' });
      });
    }
    if (ex < .5) {
      g.save(); g.globalAlpha = 1 - ex * 2;
      if (s.grid) { g.strokeStyle = 'rgba(111,227,255,.45)'; g.lineWidth = 1.5; g.setLineDash([8, 6]); [320, 640].forEach(x => lineP(g, x, 0, x, H)); [180, 360].forEach(y => lineP(g, 0, y, W, y)); g.setLineDash([]); }
      if (s.safe) { g.strokeStyle = 'rgba(255,209,102,.8)'; g.lineWidth = 2; g.strokeRect(s.margin, s.margin, W - 2 * s.margin, H - 2 * s.margin); label(g, s, 'セーフエリア：文字はこの内側に', s.margin + 6, s.margin + 22, { size: 14, box: 1, color: '#ffe39a' }); }
      label(g, s, '1920×1080（16:9）', W - 12, H - 12, { align: 'right', size: 14, box: 1 });
      g.restore();
    }
  }
};

/* ---------- 02 SHAPE & MOTION：イージングとグラフエディター ---------- */
SIMS.motion = {
  params: [['ease', '補間（イージング）', 'select', OPT.ease], ['dur', '移動にかける時間', 'range', .2, 2, .1, '秒'], ['shape', '動かす図形', 'select', [['circle', '円'], ['square', '正方形（回転つき）'], ['heart', 'ハート'], ['star', '星']]],
    ['onion', '軌跡（オニオンスキン）', 'toggle'], ['graph', '速度グラフ', 'toggle'], ['trim', 'パスのトリミング（線を描く）', 'toggle'], ['blur', 'モーションブラー', 'toggle'], ['color', '色', 'color'], ['guide', '解説ラベル', 'toggle']],
  def: { ease: 'inout', dur: .8, shape: 'circle', onion: true, graph: true, trim: false, blur: false, color: '#ff5fa8', guide: true },
  draw(g, s, t) {
    bg(g, '#0a0912');
    const cyc = s.dur * 2 + 1.2, lt = t % cyc, x0 = 140, x1 = 820, y = 170;
    const prog = lt < s.dur ? lt / s.dur : lt < s.dur + .6 ? 1 : lt < s.dur * 2 + .6 ? 1 - (lt - s.dur - .6) / s.dur : 0;
    const fwd = lt < s.dur + .6, v = ez(s.ease, fwd ? prog : 1 - prog), X = fwd ? lerp(x0, x1, v) : lerp(x1, x0, v);
    // トラック
    g.strokeStyle = '#2c2a3a'; g.lineWidth = 2; g.setLineDash([6, 6]); lineP(g, x0, y, x1, y); g.setLineDash([]);
    dot(g, x0, y, 5, '#6fe3ff'); dot(g, x1, y, 5, '#6fe3ff');
    label(g, s, 'キーフレーム1', x0, y + 70, { align: 'center', size: 14, color: '#6fe3ff' }); label(g, s, 'キーフレーム2', x1, y + 70, { align: 'center', size: 14, color: '#6fe3ff' });
    // オニオンスキン（1/30秒ごとの位置）
    if (s.onion) { const n = Math.round(s.dur * 30); for (let i = 0; i <= n; i++) { const xx = lerp(x0, x1, ez(s.ease, i / n)); g.strokeStyle = rgba(s.color, .35); g.lineWidth = 1.5; g.beginPath(); g.arc(xx, y, 30, 0, TAU); g.stroke(); dot(g, xx, y + 46, 2.5, '#ffd166'); }
      label(g, s, '● の間隔＝1フレームごとの位置。詰まっている所はゆっくり', 140, y + 100, { size: 14, color: '#ffe39a' }); }
    if (s.trim) { g.strokeStyle = s.color; g.lineWidth = 6; g.lineCap = 'round'; lineP(g, x0, y - 60, lerp(x0, x1, v), y - 60); label(g, s, 'パスのトリミング：終了 ' + Math.round(v * 100) + '%', x0, y - 76, { size: 14 }); }
    const rot = s.shape === 'square' ? v * Math.PI : 0;
    if (s.blur) { for (let k = 1; k <= 6; k++) { const pv = ez(s.ease, clamp((fwd ? prog : 1 - prog) - k * .012 * (fwd ? 1 : -1), 0, 1)); const px = lerp(x0, x1, pv); motif(g, s.shape, px, y, 60, rgba(s.color, .12), rot); } }
    motif(g, s.shape, X, y, 60, s.color, rot);
    // グラフ
    if (s.graph) {
      const gx = 140, gy = 300, gw = 680, gh = 200;
      g.fillStyle = '#12111c'; g.fillRect(gx, gy, gw, gh); g.strokeStyle = '#2c2a3a'; g.strokeRect(gx, gy, gw, gh);
      text(g, s.guide ? '速度グラフ（グラフエディター）：高いほど速く動いている' : '速度', gx + 8, gy + 20, { size: 14, color: '#a7a3c0' });
      const n = 120, sp = []; let mx = 0; for (let i = 0; i <= n; i++) { const a = ez(s.ease, (i - .5) / n), b = ez(s.ease, (i + .5) / n); const vv = Math.abs(b - a) * n; sp.push(vv); mx = Math.max(mx, vv); }
      g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath(); sp.forEach((vv, i) => g.lineTo(gx + i / n * gw, gy + gh - 14 - vv / Math.max(mx, 1.5) * (gh - 40))); g.stroke();
      const cx = gx + (fwd ? prog : 1 - prog) * gw; g.strokeStyle = s.color; g.lineWidth = 2; lineP(g, cx, gy, cx, gy + gh);
      text(g, '時間 →', gx + gw - 60, gy + gh - 4, { size: 13, color: '#a7a3c0' });
    }
  }
};

/* ---------- 03 BLEND：描画モード ---------- */
function topLayer(g, type, t, p) {
  if (type === 'leak') { for (let i = 0; i < 3; i++) { const x = 200 + i * 280 + Math.sin(t * .6 + i) * 80, gr = g.createRadialGradient(x, 200, 10, x, 200, 320); const c = [p.a, p.c, p.b][i]; gr.addColorStop(0, rgba(c, .95)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H); } }
  else if (type === 'grad') { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#000'); gr.addColorStop(.5, '#808080'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  else if (type === 'color') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#ff2bd6'); gr.addColorStop(.5, '#2bd9ff'); gr.addColorStop(1, '#ffe600'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  else if (type === 'shapes') { for (let i = 0; i < 9; i++) motif(g, ['circle', 'tri', 'square'][i % 3], 110 + (i % 5) * 190 + Math.sin(t + i) * 20, 150 + Math.floor(i / 5) * 230, 170, ['#ff2bd6', '#2bd9ff', '#ffe600', '#ffffff', '#000000'][i % 5], t * .3 + i); }
  else if (type === 'texture') { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const v = hash(i * 3.1 + Math.floor(t * 12) * .01) * 255 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(hash(i) * W, hash(i + 5000) * H, 3, 3); } g.strokeStyle = '#ddd'; for (let i = 0; i < 30; i++) { g.lineWidth = hash(i + 9) * 2; lineP(g, hash(i + 70) * W, 0, hash(i + 90) * W, H); } }
  else if (type === 'text') { bigWord(g, 'BLEND', 480, 270, 230, '#ffffff'); }
}
SIMS.blend = {
  params: [['mode', '描画モード', 'select', OPT.blend], ['top', '上に重ねる素材', 'select', [['leak', '光（ライトリーク）'], ['grad', '白黒グラデーション'], ['color', 'カラーグラデーション'], ['shapes', '色の図形'], ['texture', 'ざらざらテクスチャ'], ['text', '白い文字']]],
    ['opacity', '上の素材の不透明度', 'range', 0, 100, 1, '%'], ['pal', '下のイラストの配色', 'select', OPT.pal], ['split', '左半分は「通常」で比較', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { mode: 'screen', top: 'leak', opacity: 100, pal: 'night', split: true, guide: true },
  draw(g, s, t) {
    artPlate(g, t, { pal: s.pal });
    const [c, pc] = buf('top'); pc.clearRect(0, 0, W, H); topLayer(pc, s.top, t, PAL[s.pal]);
    g.save(); if (s.split) { g.beginPath(); g.rect(480, 0, 480, H); g.clip(); }
    g.globalAlpha = s.opacity / 100; g.globalCompositeOperation = s.mode; g.drawImage(c, 0, 0); g.restore();
    if (s.split) { g.save(); g.beginPath(); g.rect(0, 0, 480, H); g.clip(); g.globalAlpha = s.opacity / 100 * .0; g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 2; lineP(g, 480, 0, 480, H);
      label(g, s, '下のイラストだけ', 20, 34, { box: 1, size: 16 }); label(g, s, '描画モード：' + BLEND_JP[s.mode], 500, 34, { box: 1, size: 16, color: '#ffe39a' }); }
    else label(g, s, '描画モード：' + BLEND_JP[s.mode], 20, 34, { box: 1, size: 16, color: '#ffe39a' });
  }
};

/* ---------- 04 MASK：マスクとトラックマット ---------- */
function maskShape(p, s, v, t) {
  const f = s.feather;
  if (s.type === 'circle') { p.beginPath(); p.arc(480, 270, 20 + v * 560 + s.expand, 0, TAU); p.fill(); }
  else if (s.type === 'wipe') { p.beginPath(); p.moveTo(-200, 0); p.lineTo(-200 + v * 1400 + s.expand, 0); p.lineTo(-400 + v * 1400 + s.expand, H); p.lineTo(-200, H); p.fill(); }
  else if (s.type === 'window') { p.fillRect(0, 0, W, H); p.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3; i++) { const w = 180 * v + s.expand; p.beginPath(); p.ellipse(220 + i * 260, 270, Math.max(1, w * .7), Math.max(1, w), 0, 0, TAU); p.fill(); } p.globalCompositeOperation = 'source-over'; }
  else if (s.type === 'split') { for (let i = 0; i < 6; i++) { const d = clamp(v * 1.6 - i * .12, 0, 1); p.fillRect(i * 160, 0, 160, H * ez('out', d)); } }
  else if (s.type === 'text') { p.save(); p.translate(480, 270); const sc = .6 + v * .9; p.scale(sc, sc); p.font = `900 220px ${FONT}`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('NIGHT', 0, 0); p.restore(); }
  else if (s.type === 'luma') { const gr = p.createLinearGradient(0, 0, W, 0); const e = v * 1.4 - .2; gr.addColorStop(clamp(e - .2, 0, 1), '#fff'); gr.addColorStop(clamp(e, 0, 1), 'rgba(255,255,255,0)'); p.fillStyle = gr; p.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const x = hash(i) * W, a = clamp((v * 1.4 - x / W) * 3, 0, 1); p.fillStyle = `rgba(255,255,255,${a})`; p.beginPath(); p.arc(x, hash(i + 3) * H, 10 + hash(i + 6) * 60, 0, TAU); p.fill(); } }
}
SIMS.mask = {
  params: [['type', 'マスクの種類', 'select', [['circle', '円マスクで広げる'], ['wipe', '斜めのワイプ'], ['window', '穴をあける（減算）'], ['split', '短冊で順番に出す'], ['text', '文字の形で抜く（トラックマット）'], ['luma', '明るさで抜く（ルミナンスマット）']]],
    ['auto', '自動で動かす', 'toggle'], ['progress', '進み具合（自動OFFのとき）', 'range', 0, 100, 1, '%'], ['feather', '境界のぼかし', 'range', 0, 60, 1, 'px'], ['expand', 'マスクの拡張', 'range', -60, 60, 1, 'px'],
    ['invert', '反転', 'toggle'], ['outline', 'マスクの線を表示', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { type: 'circle', auto: true, progress: 60, feather: 20, expand: 0, invert: false, outline: true, guide: true },
  draw(g, s, t) {
    const v = s.auto ? ez('inout', tri(t / 6) * 1.15) : s.progress / 100;
    bg(g, '#101018'); g.save(); g.strokeStyle = '#1c1c2a'; for (let x = 0; x < W; x += 40) lineP(g, x, 0, x, H); for (let y = 0; y < H; y += 40) lineP(g, 0, y, W, y); g.restore();
    const [m, pm] = buf('mask'); pm.clearRect(0, 0, W, H); pm.fillStyle = '#fff';
    if (s.feather > 0) { const n = 6; for (let i = n; i >= 0; i--) { pm.globalAlpha = 1 / (n + 1) * 1.6; maskShape(pm, { ...s, expand: s.expand + (i - n / 2) * s.feather / n * 1.6 }, v, t); } pm.globalAlpha = 1; }
    else maskShape(pm, s, v, t);
    if (s.invert) { pm.globalCompositeOperation = 'xor'; pm.fillStyle = '#fff'; pm.fillRect(0, 0, W, H); pm.globalCompositeOperation = 'source-over'; }
    const [a, pa] = buf('maskArt'); artPlate(pa, t, { pal: 'goth' }); pa.save(); pa.translate(480, 300); pa.scale(.75, .75); drawCharacter(pa, {}); pa.restore();
    pa.globalCompositeOperation = 'destination-in'; pa.drawImage(m, 0, 0); pa.globalCompositeOperation = 'source-over';
    g.drawImage(a, 0, 0);
    if (s.outline) { g.save(); g.globalAlpha = .9; const [o, po] = buf('mOut'); po.clearRect(0, 0, W, H); po.fillStyle = '#fff'; maskShape(po, s, v, t); g.globalCompositeOperation = 'source-over';
      // 輪郭線：形を少し太らせた差分で描く
      const [o2, po2] = buf('mOut2'); po2.clearRect(0, 0, W, H); for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) po2.drawImage(o, dx, dy); po2.globalCompositeOperation = 'destination-out'; po2.drawImage(o, 0, 0); po2.globalCompositeOperation = 'source-in'; po2.fillStyle = '#ffd166'; po2.fillRect(0, 0, W, H);
      g.drawImage(o2, 0, 0); g.restore(); }
    const names = { circle: '円マスク：マスクパスにキーフレーム', wipe: 'マスクパスを横に動かす', window: 'マスクのモード「減算」で穴', split: '6本のマスクを時間差で', text: '上の文字レイヤー＝トラックマット（アルファ）', luma: '白黒の画像の明るさで抜く' };
    label(g, s, names[s.type] + '　進み ' + Math.round(v * 100) + '%', 16, 30, { box: 1, size: 16, color: '#ffe39a' });
  }
};

/* ---------- 05 CHARACTER：パペット・ヌル・親子関係 ---------- */
function charPose(s, t) {
  const bpm = s.bpm || 120, beat = t * bpm / 60, P = { master: {}, hip: {}, body: {}, head: {}, armR: {}, armL: {}, foreR: {}, foreL: {}, legR: {}, legL: {}, kneeR: {}, kneeL: {}, sway: {} };
  const ov = (s.overlap ?? 4) / 30;                     // 時間差（フレーム→秒）
  const k = (s.squash ?? 50) / 50;
  // 腕は「画面の外側へ上げる」をプラスにそろえる（本人の右腕＝画面左は時計回り、左腕は反時計回り）
  const armR = v => v, armL = v => -v;
  let bodyR = tt => s.lean || 0, headR = tt => s.head || 0;
  P.armR.r = armR(s.armR || 0); P.armL.r = armL(s.armL || 0); P.foreR.r = armR(s.elbowR || 0); P.foreL.r = armL(s.elbowL || 0);
  P.kneeR.r = s.knee || 0; P.kneeL.r = -(s.knee || 0);   // ひざ：プラスで外へ（パペット）
  if (s.motion === 'breath') {
    const b = Math.sin(t * TAU / 3.5); P.body.sy = 1 + b * .012; P.armR.r += b * 1.5; P.armL.r -= b * 1.5;
    headR = tt => (s.head || 0) + Math.sin(tt * TAU / 3.5 - .8) * 1.5;
  } else if (s.motion === 'dance') {
    const bnc = Math.abs(Math.sin(beat * Math.PI));
    P.master.y = -bnc * 40 * k; P.master.sy = 1 - (1 - bnc) * .04 * k; P.master.sx = 1 + (1 - bnc) * .03 * k;
    bodyR = tt => (s.lean || 0) + Math.sin(tt * bpm / 60 * Math.PI) * 6;
    headR = tt => (s.head || 0) - Math.sin((tt - ov) * bpm / 60 * Math.PI) * 9;
    const sw = Math.sin(beat * Math.PI), sw2 = Math.sin((beat - ov * bpm / 60) * Math.PI);
    P.armR.r = armR(25 + sw * 40); P.armL.r = armL(25 - sw * 40); P.foreR.r = armR(35 + sw2 * 30); P.foreL.r = armL(35 - sw2 * 30);
    P.legR.r = sw * 3; P.legL.r = sw * 3; P.kneeR.r = (s.knee || 0) + Math.max(0, sw) * 10; P.kneeL.r = -(s.knee || 0) + Math.min(0, sw) * 10;
  } else if (s.motion === 'jump') {
    const T = 1.6, u = (t % T) / T; let y = 0, sy = 1, sx = 1, arm = 0;
    if (u < .2) { const a = ez('out', u / .2); sy = 1 - .12 * a * k; sx = 1 + .07 * a * k; y = 30 * a; arm = -10 * a; }          // ①しゃがむ（予備動作）
    else if (u < .62) { const a = (u - .2) / .42; y = -Math.sin(a * Math.PI) * 200; sy = 1 + .1 * k * Math.max(0, 1 - a * 2); sx = 2 - sy; arm = 70 * Math.sin(a * Math.PI); } // ②伸びて跳ぶ
    else if (u < .75) { const a = ez('out', (u - .62) / .13); sy = 1 - .14 * k * (1 - a); sx = 1 + .08 * k * (1 - a); y = 24 * (1 - a); } // ③着地でつぶれる
    const kn = u < .2 ? ez('out', u / .2) * 14 : u > .62 && u < .75 ? (1 - ez('out', (u - .62) / .13)) * 14 : 0; P.kneeR.r = kn; P.kneeL.r = -kn;
    P.master.y = y; P.master.sy = sy; P.master.sx = sx; P.armR.r = armR(arm); P.armL.r = armL(arm); P.foreR.r = armR(arm * .4); P.foreL.r = armL(arm * .4);
    const hy = tt => { const uu = ((tt % T) + T) % T / T; return uu > .2 && uu < .62 ? Math.sin((uu - .2) / .42 * Math.PI) : 0; };
    const lag = (hy(t - ov) - hy(t)) * 12; P.sway.tail = -lag; P.sway.tail2 = lag; P.sway.skirt = 0;
  } else if (s.motion === 'wave') {
    P.armL.r = armL(115); P.foreL.r = armL(25 + Math.sin(t * 7) * 30); headR = tt => (s.head || 0) - 5 + Math.sin(tt * 7 - 1.2) * 2;
  }
  P.body.r = bodyR(t); P.head.r = headR(t);
  if (s.motion !== 'jump') {
    // フォロースルー：ツインテールとスカートは体と頭の動きから遅れて揺れる
    const lag = (headR(t - ov - .05) - headR(t)) + (bodyR(t - ov) - bodyR(t)) * 1.5;
    P.sway.tail = lag * 1.6 + Math.sin(t * 2.4) * 1.5; P.sway.tail2 = lag * 1.6 + Math.sin(t * 2.4 + 1) * 1.5;
    P.sway.skirt = clamp((bodyR(t - ov) - bodyR(t)) * 3 + (s.motion === 'dance' ? Math.sin((beat - .3) * Math.PI) * 6 : 0), -14, 14);
  }
  if (s.follow === false) { P.sway.tail = P.sway.tail2 = 0; P.sway.skirt = 0; }
  return P;
}
const RIG_LABEL = { hip: '腰ヌル（全体）', body: '胴体', head: '首（頭の回転の中心）', armR: '右肩', armL: '左肩', foreR: '右ひじ', foreL: '左ひじ', legR: '右脚', legL: '左脚' };
SIMS.character = {
  params: [['motion', '動き', 'select', [['pose', 'ポーズ（手動で関節を回す）'], ['breath', 'ブリージング（呼吸）'], ['dance', 'ダンスループ（BPM同期）'], ['jump', 'ジャンプ（予備動作・伸縮）'], ['wave', '手を振る']]],
    ['bpm', 'BPM（ダンス）', 'range', 60, 180, 1, ''], ['overlap', '時間差（オーバーラップ）', 'range', 0, 12, 1, 'f'], ['squash', 'スカッシュ＆ストレッチ', 'range', 0, 100, 1, '%'],
    ['armR', '右腕（画面左）を上げる', 'range', -20, 150, 1, '°'], ['elbowR', '右ひじを曲げる', 'range', -30, 140, 1, '°'], ['armL', '左腕（画面右）を上げる', 'range', -20, 150, 1, '°'], ['elbowL', '左ひじを曲げる', 'range', -30, 140, 1, '°'],
    ['head', '首の傾き', 'range', -25, 25, 1, '°'], ['lean', '体の傾き', 'range', -15, 15, 1, '°'],
    ['follow', 'フォロースルー（髪・スカートが遅れて揺れる）', 'toggle'], ['knee', 'ひざの曲げ（パペット）', 'range', -30, 30, 1, '°'], ['puppet', 'パペットのメッシュとピンを脚に表示', 'toggle'], ['rig', 'アンカーポイントと親子を表示', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { motion: 'dance', bpm: 120, overlap: 4, squash: 50, armR: 0, elbowR: 0, armL: 0, elbowL: 0, head: 0, lean: 0, knee: 0, follow: true, puppet: false, mesh: true, rig: false, guide: true },
  draw(g, s, t) {
    bg(g, '#0b0910'); const gr = g.createRadialGradient(480, 300, 40, 480, 300, 420); gr.addColorStop(0, '#2a1830'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#16121c'; g.fillRect(0, 495, W, 45);
    const P = charPose(s, t);
    g.save(); g.translate(480, 252); g.scale(1.15, 1.15);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(0, 222, 60 * (1 + (P.master.y || 0) * CHAR_SCALE / 300), 8, 0, 0, TAU); g.fill();
    drawCharacter(g, P, { rig: s.rig, puppet: s.puppet, mesh: s.mesh, labels: s.guide ? RIG_LABEL : null, frontArms: s.motion === 'wave' || s.motion === 'dance' || s.puppet });
    g.restore();
    if (s.guide) {
      const msg = { pose: '腕は「上腕（R_shoulder）→前腕（R_hand）」の親子。肩を回すと前腕もついてくる（FK）', breath: '胴体を 1〜2% だけ縦に伸び縮み。頭は少し遅れて動く', dance: `BPM ${s.bpm}：1拍で1回はずむ。頭は体と逆向き＋${s.overlap}f遅れ`, jump: '①しゃがむ（予備動作）②伸びる ③着地でつぶれる ④髪が遅れて戻る', wave: '前腕だけを回す。頭が少し遅れて傾く' }[s.motion];
      text(g, msg, 16, 30, { box: 1, size: 16, color: '#ffe39a' });
      if (s.puppet) text(g, 'パペット：1枚の脚に股関節・ひざ・足首の3本のピン。ひざの周りがなめらかに曲がる', 16, 58, { box: 1, size: 15, color: '#ffd166' });
      if (s.motion === 'dance') { const beat = t * s.bpm / 60; for (let i = 0; i < 4; i++) { const on = Math.floor(beat) % 4 === i; dot(g, 830 + i * 30, 510, on ? 10 : 7, on ? '#ff5fa8' : '#3a3046'); } text(g, 'BEAT', 800, 516, { size: 13, color: '#a7a3c0', align: 'right' }); }
    }
  }
};

/* ---------- 06 GLITCH ---------- */
function glitchSource(p, s, t) {
  const pal = PAL[s.pal || 'neon'];
  if (s.src === 'art') { artPlate(p, t, { pal: s.pal || 'night' }); bigWord(p, 'GLITCH', 480, 270, 150, '#ffffff'); }
  else if (s.src === 'char') { p.fillStyle = '#07060a'; p.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) motif(p, 'cross', 80 + i * 115, 80 + (i % 2) * 380, 40, '#3a2a40'); p.save(); p.translate(480, 300); p.scale(.95, .95); drawCharacter(p, charPose({ ...SIMS.character.def, motion: 'breath' }, t)); p.restore(); }
  else { p.fillStyle = '#050508'; p.fillRect(0, 0, W, H); bigWord(p, 'NO SIGNAL', 480, 240, 120, pal.ink); for (let i = 0; i < 7; i++) { p.fillStyle = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f'][i]; p.fillRect(150 + i * 94, 360, 94, 90); } }
}
SIMS.glitch = {
  params: [['src', '元の素材', 'select', [['art', 'イラスト＋文字'], ['char', 'キャラクター'], ['bars', 'カラーバー＋文字']]],
    ['rgb', 'RGBずれ（チャンネルを分ける）', 'range', 0, 100, 1, ''], ['rgbJitter', 'RGBずれを毎コマ変える', 'toggle'], ['slices', 'ブロックずれの量', 'range', 0, 100, 1, ''], ['amount', 'ずれ幅', 'range', 0, 100, 1, ''],
    ['invert', '反転（ネガ）の頻度', 'range', 0, 100, 1, '%'], ['mosaic', 'モザイク', 'range', 0, 100, 1, ''], ['scan', '走査線', 'range', 0, 100, 1, ''], ['noise', 'ノイズ', 'range', 0, 100, 1, ''],
    ['burst', 'グリッチが出る頻度', 'range', 0, 100, 1, '%'], ['speed', '切り替わる速さ（コマ/秒）', 'range', 2, 30, 1, 'fps'], ['guide', '解説ラベル', 'toggle']],
  def: { src: 'art', rgb: 30, rgbJitter: true, slices: 40, amount: 35, invert: 10, mosaic: 0, scan: 30, noise: 20, burst: 45, speed: 12, guide: true },
  draw(g, s, t) {
    const [c, pc] = buf('gsrc'); glitchSource(pc, s, t); glitchFX(g, c, t, s);
    if (s.guide) text(g, `RGB ${s.rgb} ／ ブロック ${s.slices} ／ 反転 ${s.invert}% ／ ${s.speed}fps で切り替え`, 16, 30, { box: 1, size: 15, color: '#ffe39a' });
  }
};

/* ---------- 07 PARTICLE：Particle World（花火・雪）---------- */
function particles(g, s0, t) {
  // 画面の値はAEのCC Particle Worldに近い単位。内部でピクセルに換算する
  const s = { ...s0, rate: s0.rate * 40, vel: s0.vel * 80, grav: s0.grav * 60, resist: s0.resist * 10, wind: s0.wind * 100 };
  const col1 = s.color, col2 = s.color2, n = Math.round(s.rate), life = s.life;
  g.save(); g.globalCompositeOperation = 'lighter';
  if (s.type === 'firework') {
    const period = 1.4;
    for (let k = Math.floor((t - life - 1) / period); k <= Math.floor(t / period); k++) {
      if (k < -2) continue;
      const bt = k * period + .5, age = t - bt; if (age < -1 || age > life + 1.2) continue;
      const bx = 220 + hash(k * 3.3) * 520, by = 130 + hash(k * 7.1) * 140, c = hash(k) > .5 ? col1 : col2;
      if (age < 0) { // 打ち上げ
        const a = (age + 1); const y = lerp(H, by, ez('out', a)); dot(g, bx, y, 3, '#fff8d0'); g.strokeStyle = 'rgba(255,240,200,.4)'; g.lineWidth = 2; lineP(g, bx, y, bx, y + 40); continue; }
      const drag = s.resist / 100 * 3 + .01;
      for (let i = 0; i < n; i++) {
        const ang = hash(k * 100 + i) * TAU, sp = s.vel * (.55 + hash(k * 200 + i) * .45) * 2.2;
        const pos = tt => { const d = (1 - Math.exp(-drag * tt)) / drag; return [bx + Math.cos(ang) * sp * d, by + Math.sin(ang) * sp * d + .5 * s.grav * 1.6 * tt * tt]; };
        const a = 1 - age / life; if (a <= 0) continue;
        const [x, y] = pos(age), [x0, y0] = pos(Math.max(0, age - .08));
        g.strokeStyle = rgba(c, a); g.lineWidth = s.size * .6; g.lineCap = 'round'; lineP(g, x0, y0, x, y);
        if (hash(i + k) > .7) dot(g, x, y, s.size * .5 * a, rgba('#ffffff', a * tri(t * 6 + i * .3)));
      }
      if (age < .15) { const gr = g.createRadialGradient(bx, by, 0, bx, by, 160); gr.addColorStop(0, rgba(c, .6 * (1 - age / .15))); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(bx - 160, by - 160, 320, 320); }
    }
  } else if (s.type === 'snow') {
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < n * 2; i++) {
      const z = .3 + hash(i * 1.7) * .7, fall = s.vel * 5 * z + 15, T = (H + 40) / fall, off = hash(i * 2.9) * T;
      const u = ((t + off) % T), y = -20 + u * fall + .5 * s.grav * .05 * u * u;
      const x = ((hash(i * 4.1) * (W + 200) + s.wind * u * z + Math.sin(t * 1.3 + i) * 14 * z) % (W + 200) + W + 200) % (W + 200) - 100;
      const a = clamp(1 - u / (life * 3), .2, 1);
      dot(g, x, y, s.size * .5 * z + .6, rgba(hash(i) > .8 ? col2 : col1, .85 * z * a));
    }
  } else if (s.type === 'fountain') {
    const ex = 480, ey = 470;
    for (let i = 0; i < n * 2; i++) {
      const per = life, off = hash(i * 3.7) * per, age = (t + off) % per, ang = rad(-90 + (hash(i * 5.3) - .5) * 40), sp = s.vel * (2.2 + hash(i) * 1.2);
      const x = ex + Math.cos(ang) * sp * age + s.wind * age, y = ey + Math.sin(ang) * sp * age + .5 * s.grav * 9 * age * age;
      const a = 1 - age / per; dot(g, x, y, s.size * .5 * (.4 + a), rgba(lerp(0, 1, a) > .5 ? col1 : col2, a));
    }
  } else { // sparkle：きらきら（ランダムに生まれて消える）
    for (let i = 0; i < n * 2; i++) {
      const per = life + hash(i) * .5, off = hash(i * 9.1) * per, age = (t + off) % per, cyc = Math.floor((t + off) / per);
      const x = hash(i * 13 + cyc) * W, y = hash(i * 17 + cyc) * H - age * s.vel * .3 + .5 * s.grav * age * age, a = Math.sin(age / per * Math.PI), r = s.size * a;
      g.strokeStyle = rgba(hash(i) > .5 ? col1 : col2, a); g.lineWidth = 1.5; lineP(g, x - r * 2, y, x + r * 2, y); lineP(g, x, y - r * 2, x, y + r * 2); dot(g, x, y, r * .5, rgba('#ffffff', a));
    }
  }
  g.restore();
}
SIMS.particle = {
  params: [['type', '種類', 'select', [['firework', '花火（Explosive）'], ['snow', '雪（Direction・重力弱め）'], ['fountain', '噴水（Jet）'], ['sparkle', 'きらきら（Viscouse）']]],
    ['rate', 'Birth Rate（生まれる量）', 'range', .2, 5, .1, ''], ['life', 'Longevity（寿命）', 'range', .3, 6, .1, '秒'], ['vel', 'Velocity（速さ）', 'range', .05, 3, .05, ''], ['grav', 'Gravity（重力）', 'range', -.3, 1.5, .05, ''],
    ['resist', 'Resistance（空気抵抗）', 'range', 0, 10, .5, ''], ['wind', 'Gravity Vector X（横に流す）', 'range', -1, 1, .05, ''], ['size', 'Birth Size（大きさ）', 'range', 1, 12, .5, ''],
    ['color', 'Birth Color（生まれた時の色）', 'color'], ['color2', 'Death Color（消える時の色）', 'color'], ['bgArt', '背景にイラストを敷く', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { type: 'firework', rate: 2.2, life: 1.6, vel: 1, grav: .5, resist: 4, wind: 0, size: 4, color: '#ffd166', color2: '#ff5fa8', bgArt: true, guide: true },
  draw(g, s, t) {
    if (s.bgArt) { artPlate(g, t, { pal: 'night' }); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, W, H); } else bg(g, '#030306');
    particles(g, s, t);
    if (s.guide) text(g, { firework: 'Explosive：1点から全方向に飛び、重力で落ちる', snow: '上から生まれ、重力を弱く・風で横に流す', fountain: '下から上へ吹き出し、重力で戻る', sparkle: 'その場で生まれて消える。寿命を短く' }[s.type], 16, 30, { box: 1, size: 16, color: '#ffe39a' });
  }
};

/* ---------- 08 TYPO：リリックビデオのタイポグラフィ ---------- */
const LYRICS = [['夜明けの色を 探しにいこう', '夜明けの色を', '探しにいこう'], ['ことばが ひかりに なる', 'ことばが', 'ひかりに なる'], ['MAKE SOME NOISE', 'MAKE SOME', 'NOISE'], ['まだ 終わらない 夜', 'まだ', '終わらない 夜']];
function typo(g, s, t, cx = 480, cy = 270) {
  const line = s.text || LYRICS[s.line][0], size = s.size, cyc = s.cyc || s.dur + 1.6, lt = t % cyc, chars = charLayout(g, line, size, s.weight), n = chars.length;
  const st = s.stagger / 1000, total = s.dur;           // 1文字のアニメ時間＝dur、文字ごとのずらし＝stagger
  const outP = clamp((lt - (cyc - .5)) / .5, 0, 1);       // 最後の0.5秒で消える
  g.save(); g.font = `${s.weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (s.anim === 'word') {                                // 単語ごとに切り替え（ジャンプカット）
    const words = line.split(' '), per = (cyc - .4) / words.length, i = Math.min(words.length - 1, Math.floor(lt / per)), w = words[i], p = (lt - i * per) / per;
    const sc = 1 + (1 - ez('out', Math.min(1, p * 4))) * .5; g.translate(cx, cy); g.scale(sc, sc);
    g.font = `${s.weight} ${size * 1.6}px ${FONT}`; g.fillStyle = i % 2 ? s.color2 : s.color; g.fillText(w, 0, 0);
    if (s.guide) { g.restore(); text(g, `単語 ${i + 1}/${words.length}：1単語＝1レイヤー、カットで切り替え`, 16, 30, { box: 1, size: 15, color: '#ffe39a' }); return; }
    g.restore(); return;
  }
  chars.forEach((c, i) => {
    const order = s.anim === 'random' ? Math.floor(hash(i * 7.7) * n) : i;
    const p = clamp((lt - order * st) / total, 0, 1), e = ez(s.ease, p);
    let x = cx + c.x, y = cy, a = 1, sc = 1, r = 0, show = true;
    if (s.anim === 'fadeup') { a = e; y += (1 - e) * 60; }
    else if (s.anim === 'pop') { a = p > 0 ? 1 : 0; sc = e; }
    else if (s.anim === 'tracking') { a = clamp(p * 2, 0, 1); x = cx + c.x * lerp(2.2, 1, e); }
    else if (s.anim === 'type') { show = p > 0; }
    else if (s.anim === 'random') { a = p > 0 ? (p < .3 ? (hash(Math.floor(lt * 30) + i) > .5 ? 1 : .15) : 1) : 0; }
    else if (s.anim === 'wave') { a = clamp(p * 3, 0, 1); y += Math.sin(t * 4 - i * .5) * 18 * e; }
    else if (s.anim === 'explode') { const q = 1 - e; a = e; x += (hash(i) - .5) * 700 * q; y += (hash(i + 30) - .5) * 500 * q; r = (hash(i + 60) - .5) * 6 * q; sc = 1 + q; }
    else if (s.anim === 'slide') { g.save(); g.beginPath(); g.rect(cx + c.x - c.w / 2 - 2, cy - size * .7, c.w + 4, size * 1.4); g.clip(); y += (1 - e) * size * 1.3; g.fillStyle = s.color; g.fillText(c.ch, x, y); g.restore(); show = false; }
    if (outP > 0) a *= 1 - outP;
    if (!show || a <= 0) return;
    g.save(); g.globalAlpha = clamp(a, 0, 1); g.translate(x, y); g.rotate(r); g.scale(sc, sc);
    g.fillStyle = i % 5 === 4 ? s.color2 : s.color; g.fillText(c.ch, 0, 0); g.restore();
    if (s.guide && s.boxes) { g.strokeStyle = 'rgba(111,227,255,.5)'; g.lineWidth = 1; g.strokeRect(cx + c.x - c.w / 2, cy - size * .6, c.w, size * 1.2); }
  });
  if (s.anim === 'type' && Math.floor(t * 2) % 2) { const k = clamp(Math.floor(lt / st), 0, n - 1), c = chars[k]; g.fillStyle = s.color; g.fillRect(cx + c.x + c.w / 2 + 4, cy - size * .45, 4, size * .9); }
  g.restore();
  if (s.guide) {
    // 範囲セレクターのイメージ：どこまで進んだか
    const pr = clamp((lt / st) / n, 0, 1), x0 = 160, x1 = 800, y = 470;
    g.fillStyle = '#1c1a28'; g.fillRect(x0, y - 8, x1 - x0, 16); g.fillStyle = '#6fe3ff'; g.fillRect(x0, y - 8, (x1 - x0) * pr, 16);
    text(g, `範囲セレクター 開始 → ${Math.round(pr * 100)}%`, x0, y - 16, { size: 14, color: '#a7e8ff' }); text(g, `1文字 ${s.dur}秒 ／ ずらし ${s.stagger}ms`, x1, y - 16, { size: 14, color: '#a7a3c0', align: 'right' });
  }
}
SIMS.typo = {
  params: [['anim', '文字の動き', 'select', [['fadeup', 'フェード＋下から上がる'], ['pop', 'ポップ（拡大して出る）'], ['tracking', 'トラッキング（字間が詰まる）'], ['type', 'タイプライター'], ['random', 'ランダムな順で点滅して出る'], ['wave', '波打つ'], ['explode', 'ばらばらから集まる（分解）'], ['slide', 'マスクの中から上がる'], ['word', '単語ごとにジャンプカット']]],
    ['line', '歌詞（教材用のオリジナル）', 'select', LYRICS.map((l, i) => [i, l[0]])], ['ease', 'イージング', 'select', OPT.ease.slice(0, 7)], ['dur', '1文字の動きの長さ', 'range', .1, 1.5, .05, '秒'], ['stagger', '文字ごとのずらし', 'range', 0, 200, 5, 'ms'],
    ['size', '文字サイズ', 'range', 40, 120, 1, 'px'], ['weight', '太さ', 'select', [[400, 'Regular'], [700, 'Bold'], [900, 'Black']]], ['color', '文字の色', 'color'], ['color2', 'アクセント色', 'color'], ['boxes', '1文字ずつの枠を表示', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { anim: 'fadeup', line: 0, ease: 'out', dur: .5, stagger: 60, size: 72, weight: 900, color: '#ffffff', color2: '#ff5fa8', boxes: true, guide: true },
  draw(g, s, t) { bg(g, '#0a0812'); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#120c24'); gr.addColorStop(1, '#2a0f22'); g.fillStyle = gr; g.fillRect(0, 0, W, H); typo(g, { ...s, weight: +s.weight, line: +s.line }, t); }
};

/* ---------- 09 VJ：ループ・BPM・万華鏡・タイル・ストロボ ---------- */
function vjBase(g, s, t, beat) {
  const p = PAL[s.pal]; g.fillStyle = p.bg1; g.fillRect(0, 0, W, H);
  const pulse = Math.pow(1 - (beat % 1), 3);
  g.save(); g.translate(480, 270);
  if (s.base === 'radial') { const n = 12; g.rotate(beat * TAU / s.loop / 4 * 4 / 4); for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); motif(g, i % 2 ? 'heart' : 'cross', 0, -150 - pulse * 30, 60 + pulse * 20, i % 2 ? p.a : p.b); g.restore(); } motif(g, 'star', 0, 0, 120 + pulse * 60, p.c, beat * .5); }
  else if (s.base === 'tunnel') { for (let i = 0; i < 10; i++) { const z = ((i - beat / s.loop * 10) % 10 + 10) % 10, sc = Math.pow(1.35, z) * 10; g.strokeStyle = [p.a, p.b, p.c][i % 3]; g.lineWidth = 4 + z; g.strokeRect(-sc * 1.6, -sc, sc * 3.2, sc * 2); } }
  else { g.restore(); g.save(); g.translate(480, 300); g.scale(.9, .9); drawCharacter(g, charPose({ ...SIMS.character.def, motion: 'dance', bpm: s.bpm }, t), { frontArms: true }); }
  g.restore();
}
SIMS.vj = {
  params: [['tech', 'VJの技法', 'select', [['none', 'そのまま'], ['kaleido', '万華鏡（CC Kaleida）'], ['mirror', 'ミラー（左右対称）'], ['tile', 'タイル（モーションタイル）'], ['strobe', 'ストロボ（拍で点滅）'], ['echo', 'エコー（残像）'], ['pulse', 'スケールパルス（拍で拡大）'], ['hue', 'カラーサイクル（色相が回る）']]],
    ['base', '元の素材', 'select', [['radial', '放射模様'], ['tunnel', 'トンネル'], ['char', 'キャラクター']]], ['bpm', 'BPM', 'range', 70, 180, 1, ''], ['loop', 'ループの長さ', 'select', [[4, '4拍（1小節）'], [8, '8拍（2小節）'], [16, '16拍（4小節）']]],
    ['pal', '配色', 'select', OPT.pal], ['seam', 'ループのつなぎ目を表示', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { tech: 'kaleido', base: 'radial', bpm: 128, loop: 8, pal: 'neon', seam: true, guide: true },
  draw(g, s, t) {
    const L = +s.loop, beat = t * s.bpm / 60, lb = beat % L, sec = L * 60 / s.bpm, ss = { ...s, loop: L };
    const [c, pc] = buf('vjsrc');
    const drawSrc = tt => { const b = tt * s.bpm / 60; vjBase(pc, ss, tt, b % L); };
    drawSrc(t);
    bg(g, '#000');
    if (s.tech === 'kaleido') { const n = 8; for (let i = 0; i < n; i++) { g.save(); g.translate(480, 270); g.rotate(i * TAU / n); if (i % 2) g.scale(1, -1); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 700, -TAU / n / 2, TAU / n / 2); g.closePath(); g.clip(); g.rotate(lb / L * TAU / n + (s.base === 'char' ? Math.PI / 2 : 0)); g.drawImage(c, -480, s.base === 'char' ? -470 : -270); g.restore(); } }
    else if (s.tech === 'mirror') { g.drawImage(c, 0, 0, 480, H, 0, 0, 480, H); g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(c, 0, 0, 480, H, 0, 0, 480, H); g.restore(); }
    else if (s.tech === 'tile') { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.save(); g.translate(x * 320 + (x % 2 ? 320 : 0), y * 180 + (y % 2 ? 180 : 0)); g.scale(x % 2 ? -1 : 1, y % 2 ? -1 : 1); g.drawImage(c, 0, 0, 320, 180); g.restore(); } }
    else if (s.tech === 'strobe') { if ((beat % 1) < .15) g.drawImage(c, 0, 0); else { g.globalAlpha = .08; g.drawImage(c, 0, 0); g.globalAlpha = 1; } }
    else if (s.tech === 'echo') { for (let k = 6; k >= 1; k--) { drawSrc(t - k * .06); g.globalAlpha = .12 * (7 - k) / 6 + .04; g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0); } g.globalCompositeOperation = 'source-over'; drawSrc(t); g.globalAlpha = 1; g.drawImage(c, 0, 0); }
    else if (s.tech === 'pulse') { const p = 1 + Math.pow(1 - (beat % 1), 4) * .18; g.save(); g.translate(480, 270); g.scale(p, p); g.drawImage(c, -480, -270); g.restore(); }
    else if (s.tech === 'hue') { g.drawImage(c, 0, 0); g.save(); g.globalCompositeOperation = 'hue'; g.fillStyle = hsl(lb / L * 360, 100, 50); g.fillRect(0, 0, W, H); g.restore(); }
    else g.drawImage(c, 0, 0);
    if (s.guide || s.seam) {
      const x0 = 120, x1 = 840, y = 508; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(x0 - 10, y - 30, x1 - x0 + 20, 44);
      for (let i = 0; i < L; i++) { const x = lerp(x0, x1, i / L), on = Math.floor(lb) === i; g.fillStyle = on ? '#ff5fa8' : i % 4 === 0 ? '#5a4a6a' : '#2c2638'; g.fillRect(x + 1, y - 10, (x1 - x0) / L - 2, 16); }
      g.fillStyle = '#6fe3ff'; g.fillRect(lerp(x0, x1, lb / L) - 1, y - 16, 3, 28);
      text(g, `BPM ${s.bpm} ／ ${L}拍 ＝ ${sec.toFixed(3)}秒 ＝ ${Math.round(sec * 30)}フレーム（30fps）`, x0, y - 16, { size: 14, color: '#d8d0ff' });
      if (s.seam && lb > L - .35) text(g, 'ここで最初に戻る：最初と最後の絵が同じならつなぎ目は見えない', 480, 60, { align: 'center', box: 1, size: 16, color: '#ffe39a' });
    }
  }
};

/* ---------- 10 SHOW：総合（キーでシーン切り替え）---------- */
const CUES = [
  { k: '1', name: 'INTRO 静かに', set: { scene: 'intro' } },
  { k: '2', name: 'CHARA 登場', set: { scene: 'chara' } },
  { k: '3', name: 'LYRIC 歌詞', set: { scene: 'lyric' } },
  { k: '4', name: 'KALEIDO 万華鏡', set: { scene: 'kaleido' } },
  { k: '5', name: 'GLITCH 崩す', set: { scene: 'glitch' } },
  { k: '6', name: 'DROP 全開', set: { scene: 'drop' } },
  { k: '7', name: 'FIREWORK 花火', set: { scene: 'fire' } },
  { k: '8', name: 'OUTRO 雪', set: { scene: 'outro' } }
];
SIMS.show = {
  params: [['bpm', 'BPM', 'range', 80, 170, 1, ''], ['line', '歌詞', 'select', LYRICS.map((l, i) => [i, l[0]])]],
  def: { scene: 'chara', bpm: 128, line: 0 },
  keypad: true,
  draw(g, s, t) {
    const sc = s.scene, beat = t * s.bpm / 60, bpm = s.bpm;
    const [c, p] = buf('show');
    const charP = (o = {}) => { p.save(); p.translate(480, 320); p.scale(o.k || 1, o.k || 1); drawCharacter(p, charPose({ ...SIMS.character.def, motion: o.motion || 'dance', bpm }, t), { frontArms: true }); p.restore(); };
    if (sc === 'intro') { artPlate(p, t, { pal: 'goth' }); p.fillStyle = 'rgba(0,0,0,.4)'; p.fillRect(0, 0, W, H); particles(p, { ...SIMS.particle.def, type: 'sparkle', rate: 1, color: '#d9d4e8', color2: '#7a3cff' }, t); }
    else if (sc === 'chara') { vjBase(p, { pal: 'goth', base: 'radial', loop: 8 }, t, beat % 8); p.fillStyle = 'rgba(0,0,0,.35)'; p.fillRect(0, 0, W, H); charP(); }
    else if (sc === 'lyric') { artPlate(p, t, { pal: 'goth' }); p.fillStyle = 'rgba(0,0,0,.5)'; p.fillRect(0, 0, W, H); charP({ k: .8, motion: 'breath' }); typo(p, { ...SIMS.typo.def, anim: 'fadeup', line: +s.line, guide: false, size: 64 }, t, 480, 110); }
    else if (sc === 'kaleido') { SIMS.vj.draw(p, { ...SIMS.vj.def, tech: 'kaleido', base: 'char', bpm, pal: 'goth', guide: false, seam: false }, t); }
    else if (sc === 'glitch') { const [c2, p2] = buf('show2'); artPlate(p2, t, { pal: 'neon' }); p2.save(); p2.translate(480, 320); drawCharacter(p2, charPose({ ...SIMS.character.def, bpm }, t), { frontArms: true }); p2.restore(); glitchFX(p, c2, t, { ...SIMS.glitch.def, rgb: 60, slices: 70, invert: 25, burst: 70 }); }
    else if (sc === 'drop') { SIMS.vj.draw(p, { ...SIMS.vj.def, tech: 'pulse', base: 'tunnel', bpm, pal: 'neon', guide: false, seam: false }, t); charP(); p.save(); p.globalCompositeOperation = 'lighter'; typo(p, { ...SIMS.typo.def, anim: 'word', line: 2, guide: false, color: '#39ff9c', color2: '#ff2bd6' }, t, 480, 110); p.restore(); }
    else if (sc === 'fire') { artPlate(p, t, { pal: 'night' }); particles(p, { ...SIMS.particle.def }, t); charP({ k: .7, motion: 'wave' }); }
    else { artPlate(p, t, { pal: 'mono' }); p.fillStyle = 'rgba(10,10,20,.5)'; p.fillRect(0, 0, W, H); particles(p, { ...SIMS.particle.def, type: 'snow', rate: 3, vel: .1, grav: .05, life: 5, size: 4, color: '#ffffff', color2: '#cfe8ff', wind: .2 }, t); charP({ k: .8, motion: 'breath' }); }
    g.drawImage(c, 0, 0);
    // 拍のフラッシュ（全シーン共通）
    if (sc === 'drop' && (beat % 1) < .08) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, W, H); }
  }
};

/* ---------- 02 PSD：動かすためのパーツ分け ---------- */
SIMS.psd = {
  params: [['explode', 'パーツを離して見る', 'range', 0, 100, 1, '%'], ['anchor', 'アンカーポイント（回転の中心）', 'toggle'], ['names', 'レイヤー名', 'toggle'], ['test', '関節を回してすき間を確認', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { explode: 60, anchor: true, names: true, test: false, guide: true },
  draw(g, s, t) {
    bg(g, '#0e0d14'); g.save(); g.fillStyle = '#16141f'; for (let y = 0; y < H; y += 24) for (let x = (y / 24 % 2) * 24; x < W; x += 48) g.fillRect(x, y, 24, 24); g.restore(); // 透明（市松）
    const e = s.explode / 100, sw = s.test ? Math.sin(t * 2) : 0;
    // 送られた分解図の並び：頭は上、袖と前腕は左右へ、脚は外側と下へ（回転はしない）
    const P = { head: { y: -135 * e, r: sw * 20 }, armR: { x: -250 * e, y: -25 * e, r: sw * 35 }, foreR: { x: 15 * e, y: 45 * e, r: sw * 40 }, armL: { x: 250 * e, y: -25 * e, r: -sw * 35 }, foreL: { x: -15 * e, y: 45 * e, r: -sw * 40 }, legR: { x: -300 * e, y: 60 * e, r: sw * 10 }, legL: { x: 300 * e, y: 60 * e, r: -sw * 10 }, sway: {} };
    g.save(); g.translate(480, 250 - e * 10); g.scale(1.1 - e * .08, 1.1 - e * .08);
    drawCharacter(g, P, { rig: s.anchor, labels: null });
    if (s.names) {
      const M = rigMatrices(P), k = CHAR_SCALE, lab = { head: ['head（頭・髪）', 70, -70], body: ['body（胴体・首・スカート）', 0, 112], armR: ['R_shoulder（右の袖・上腕）', -50, -14], foreR: ['R_hand（右の前腕・手）', -66, 84], armL: ['L_shoulder（左の袖・上腕）', 50, -14], foreL: ['L_hand（左の前腕・手）', 66, 84], legR: ['R_leg（右脚）', -30, 175], legL: ['L_leg（左脚）', 30, 175] };
      Object.entries(lab).forEach(([n, [l, dx, dy]]) => { const m = M[n], x = m.e * k + dx, y = m.f * k + dy; text(g, l, x, y, { size: 12, box: 1, color: '#bff4ff', align: dx < 0 ? 'right' : dx > 0 ? 'left' : 'center' }); });
    }
    g.restore();
    if (s.guide) text(g, s.test ? '関節を回したとき、すき間が見えたら「描き足し」が足りない' : '背景は透明（市松）。1パーツ＝1レイヤー。黄色の＋がアンカーポイント', 16, 30, { box: 1, size: 16, color: '#ffe39a' });
  }
};

/* ---------- 05 SHAPE：リピーターとパスのトリミング ---------- */
SIMS.shape = {
  params: [['shape', '元の図形', 'select', [['rect', '長方形'], ['ellipse', '楕円'], ['poly', '多角形（六角形）'], ['star', 'スター'], ['heart', 'ハート（パス）']]],
    ['copies', 'リピーター：コピー数', 'range', 1, 40, 1, ''], ['rot', 'リピーター：回転', 'range', -45, 45, 1, '°'], ['scale', 'リピーター：スケール', 'range', 70, 110, 1, '%'], ['pos', 'リピーター：位置X', 'range', 0, 120, 1, 'px'],
    ['size', '図形のサイズ', 'range', 40, 460, 1, 'px'], ['stroke', '線幅', 'range', 1, 16, 1, 'px'], ['fill', '塗り', 'toggle'], ['trim', 'パスのトリミング（終了を0→100%）', 'toggle'], ['spin', '全体を回す（8秒で）', 'range', 0, 360, 15, '°'],
    ['color', '線の色', 'color'], ['color2', '2色目（交互）', 'color'], ['guide', '解説ラベル', 'toggle']],
  def: { shape: 'rect', copies: 16, rot: 18, scale: 94, pos: 0, size: 420, stroke: 3, fill: false, trim: true, spin: 90, color: '#ffffff', color2: '#6fe3ff', guide: true },
  draw(g, s, t) {
    bg(g, '#08080d'); const n = Math.max(1, s.copies | 0), tr = s.trim ? ez('inout', clamp((t % 4) / 2, 0, 1)) : 1;
    g.save(); g.translate(480, 270); g.rotate(rad(s.spin * (t % 8) / 8)); g.lineJoin = 'round'; g.lineCap = 'round';
    for (let i = n - 1; i >= 0; i--) {
      g.save(); for (let k = 0; k < i; k++) { g.translate(s.pos, 0); g.rotate(rad(s.rot)); g.scale(s.scale / 100, s.scale / 100); }
      const sc = Math.pow(s.scale / 100, i); g.lineWidth = s.stroke / Math.max(.05, sc);
      g.strokeStyle = g.fillStyle = i % 2 ? s.color2 : s.color; const z = s.size;
      g.beginPath();
      if (s.shape === 'rect') g.rect(-z / 2, -z / 2, z, z);
      else if (s.shape === 'ellipse') g.ellipse(0, 0, z / 2, z / 3, 0, 0, TAU);
      else if (s.shape === 'poly') { for (let k = 0; k <= 6; k++) g.lineTo(Math.cos(k * TAU / 6) * z / 2, Math.sin(k * TAU / 6) * z / 2); }
      else if (s.shape === 'star') { for (let k = 0; k <= 10; k++) { const r = k % 2 ? z * .2 : z * .5, a = k * TAU / 10 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
      else { g.moveTo(0, z * .35); g.bezierCurveTo(-z * .9, -z * .25, -z * .45, -z * .85, 0, -z * .38); g.bezierCurveTo(z * .45, -z * .85, z * .9, -z * .25, 0, z * .35); }
      if (s.fill) { g.globalAlpha = .18; g.fill(); g.globalAlpha = 1; }
      if (tr < 1) { const per = s.shape === 'ellipse' ? Math.PI * z * .85 : z * 4.2; g.setLineDash([per * tr, per * 2]); }
      g.stroke(); g.restore();
    }
    g.restore();
    if (s.guide) { text(g, `コピー${n} ／ 回転${s.rot}° ／ スケール${s.scale}% ／ 位置X ${s.pos}px${s.trim ? ` ／ トリミング終了 ${Math.round(tr * 100)}%` : ''}`, 16, 30, { box: 1, size: 15, color: '#ffe39a' }); text(g, '1つ目の図形（オレンジ以外は全部コピー）', 16, 520, { size: 13, color: '#a7a3c0' }); }
  }
};

/* ---------- 08 FX：標準エフェクトの組み合わせ ---------- */
function fxSource(p, s, t) {
  p.fillStyle = '#000'; p.fillRect(0, 0, W, H);
  if (s.src === 'logo') { bigWord(p, 'NIGHT', 480 + Math.sin(t * 1.5) * 160, 250, 120, '#ffffff'); motif(p, 'cross', 480 + Math.sin(t * 1.5) * 160, 370, 70, '#ff5fa8'); }
  else if (s.src === 'shapes') { for (let i = 0; i < 5; i++) motif(p, ['heart', 'star', 'circle', 'tri', 'cross'][i], 480 + Math.cos(t + i * 1.26) * 220, 270 + Math.sin(t * 1.3 + i * 1.26) * 140, 80, ['#ff5fa8', '#ffd166', '#6fe3ff', '#39ff9c', '#ffffff'][i], t + i); }
  else { p.save(); p.translate(480 + Math.sin(t) * 120, 280); p.scale(.95, .95); drawCharacter(p, charPose({ ...SIMS.character.def, motion: 'dance' }, t)); p.restore(); }
}
SIMS.fx = {
  params: [['fx', 'エフェクト', 'select', [['none', 'なし（元の素材）'], ['glow', 'グロー（発光）'], ['dir', 'ブラー（方向）'], ['echo', 'エコー（残像）'], ['tile', 'モーションタイル'], ['kaleida', 'CC Kaleida（万華鏡）'], ['turb', 'タービュレントディスプレイス（ゆらぎ）'], ['noise', 'フラクタルノイズ（背景）']]],
    ['src', '元の素材', 'select', [['logo', '文字＋図形'], ['shapes', '色の図形'], ['char', 'キャラクター']]],
    ['amount', '強さ（半径・量）', 'range', 0, 100, 1, ''], ['num', '数（エコーの数・タイル数）', 'range', 2, 8, 1, ''], ['decay', '減衰（エコー）', 'range', 30, 95, 1, '%'], ['guide', '解説ラベル', 'toggle']],
  def: { fx: 'glow', src: 'logo', amount: 40, num: 5, decay: 70, guide: true },
  draw(g, s, t) {
    const [c, pc] = buf('fxsrc'); fxSource(pc, s, t); bg(g, '#000'); const A = s.amount;
    if (s.fx === 'glow') { const [b, pb] = buf('fxb', 240, 135); pb.clearRect(0, 0, 240, 135); pb.drawImage(c, 0, 0, 240, 135); g.drawImage(c, 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; for (let k = 1; k <= 3; k++) { const r = A * .25 * k; g.globalAlpha = A / 100 * .14 / k; for (let i = 0; i < 8; i++) g.drawImage(b, Math.cos(i * TAU / 8) * r, Math.sin(i * TAU / 8) * r, W, H); } g.restore(); }
    else if (s.fx === 'dir') { g.globalAlpha = 1 / 10; for (let i = 0; i < 10; i++) g.drawImage(c, (i - 4.5) * A * .5, 0); g.globalAlpha = 1; }
    else if (s.fx === 'echo') { for (let k = s.num; k >= 1; k--) { fxSource(pc, s, t - k * .05); g.globalAlpha = Math.pow(s.decay / 100, k); g.globalCompositeOperation = 'lighter'; g.drawImage(c, 0, 0); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; fxSource(pc, s, t); g.drawImage(c, 0, 0); }
    else if (s.fx === 'tile') { const n = s.num, w = W / n, h = H / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.save(); g.translate(x * w + (x % 2 ? w : 0), y * h + (y % 2 ? h : 0)); g.scale(x % 2 ? -1 : 1, y % 2 ? -1 : 1); g.drawImage(c, 0, 0, w, h); g.restore(); } }
    else if (s.fx === 'kaleida') { const n = s.num * 2; for (let i = 0; i < n; i++) { g.save(); g.translate(480, 270); g.rotate(i * TAU / n); if (i % 2) g.scale(1, -1); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 700, -TAU / n / 2, TAU / n / 2); g.closePath(); g.clip(); if (s.src === 'char') { g.rotate(Math.PI / 2 + Math.sin(t * .7) * .15); g.drawImage(c, -(480 + Math.sin(t) * 120), -470); } else { g.rotate(t * .2); g.drawImage(c, -480, -270); } g.restore(); } }
    else if (s.fx === 'turb') { const S = 6; for (let y = 0; y < H; y += S) { const dx = (Math.sin(y * .02 + t * 2) + Math.sin(y * .047 - t * 1.3) * .6) * A * .5; g.drawImage(c, 0, y, W, S, dx, y, W, S); } }
    else if (s.fx === 'noise') { const n = 48, m = 27, cw = W / n, ch = H / m; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const v = (Math.sin(x * .3 + t) + Math.sin(y * .4 - t * .7) + Math.sin((x + y) * .17 + t * 1.3)) / 3 * .5 + .5; g.fillStyle = hsl(260 + v * 80, 70, v * 40 * (A / 50 + .3)); g.fillRect(x * cw, y * ch, cw + 1, ch + 1); } g.globalCompositeOperation = 'screen'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; }
    else g.drawImage(c, 0, 0);
    if (s.guide) text(g, { none: '元の素材（黒背景）', glow: 'グロー：明るい所をぼかして加算 → 発光して見える', dir: 'ブラー（方向）：一方向にだけぼかす → スピード感', echo: 'エコー：少し前の時間の絵を重ねる → 残像', tile: 'モーションタイル：画面を並べて敷き詰める（ミラーで継ぎ目なし）', kaleida: 'CC Kaleida：一部を切り取り、回して反転 → 万華鏡', turb: 'タービュレントディスプレイス：絵をゆらがせる（液体・熱）', noise: 'フラクタルノイズ：動く背景を作る → 素材をスクリーンで重ねる' }[s.fx], 16, 30, { box: 1, size: 15, color: '#ffe39a' });
  }
};

/* ---------- 12 LYRIC：音と言葉の同期 ---------- */
SIMS.lyric = {
  params: [['bpm', 'BPM', 'range', 70, 160, 1, ''], ['beats', '1行を出しておく拍数', 'range', 2, 8, 1, '拍'], ['lead', '音より先に出す', 'range', 0, 10, 1, 'f'], ['anim', '文字の出方', 'select', [['fadeup', 'フェード＋上がる'], ['pop', 'ポップ'], ['slide', 'マスクの中から'], ['tracking', 'トラッキング']]],
    ['stagger', '文字ごとのずらし', 'range', 0, 150, 5, 'ms'], ['emph', '強調語を大きく・色を変える', 'toggle'], ['markers', '波形とマーカーを表示', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { bpm: 110, beats: 4, lead: 2, anim: 'fadeup', stagger: 70, emph: true, markers: true, guide: true },
  draw(g, s, t) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#120c24'); gr.addColorStop(1, '#2a0f22'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const spb = 60 / s.bpm, lineDur = spb * s.beats, idx = Math.floor((t + s.lead / 30) / lineDur) % LYRICS.length, lt = ((t + s.lead / 30) % lineDur);
    const L = LYRICS[idx];
    // 1行目と強調語（2行目）を分けて出す
    typo(g, { ...SIMS.typo.def, anim: s.anim, line: idx, text: s.emph ? L[1] : L[0], cyc: lineDur, stagger: s.stagger, dur: .45, size: 52, guide: false, color: '#e8e0ff' }, lt, 480, s.emph ? 170 : 250);
    if (s.emph) { const lt2 = lt - spb; if (lt2 > 0) { const p = ez('back', clamp(lt2 / .35, 0, 1)); g.save(); g.translate(480, 270); g.scale(p, p); bigWord(g, L[2], 0, 0, 88, '#ff5fa8'); g.restore(); } }
    // 読める時間のバー
    if (s.guide) { const rd = clamp(lt / lineDur, 0, 1); g.fillStyle = '#2a2438'; g.fillRect(330, 330, 300, 6); g.fillStyle = '#ffd166'; g.fillRect(330, 330, 300 * rd, 6); text(g, `この行の表示 ${lineDur.toFixed(2)}秒（${s.beats}拍）＝ ${Math.round(lineDur * 30)}f`, 480, 358, { align: 'center', size: 14, color: '#ffe39a' }); }
    if (s.markers) {
      const x0 = 60, x1 = 900, y = 440, span = lineDur * 2, now = t;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x0 - 10, y - 50, x1 - x0 + 20, 90);
      for (let x = x0; x < x1; x += 3) { const tt = now - span / 2 + (x - x0) / (x1 - x0) * span, b = (tt / spb) % 1, amp = (Math.pow(1 - ((b + 1) % 1), 4) * .8 + .15 * hash(Math.floor(tt * 40))) * 34; g.fillStyle = Math.abs(x - (x0 + x1) / 2) < 2 ? '#fff' : '#5a4f7a'; g.fillRect(x, y - amp, 2, amp * 2); }
      for (let k = Math.floor((now - span / 2) / spb); k <= (now + span / 2) / spb; k++) { const x = x0 + (k * spb - (now - span / 2)) / span * (x1 - x0); if (x < x0 || x > x1) continue; const bar = k % s.beats === 0; g.fillStyle = bar ? '#ffd166' : '#3fb6c9'; g.fillRect(x - 1, y - 44, 2, bar ? 84 : 20); if (bar) text(g, '▼ 歌詞', x + 4, y - 32, { size: 12, color: '#ffd166' }); }
      g.fillStyle = '#ff5fa8'; g.fillRect((x0 + x1) / 2 - 1, y - 48, 3, 88);
      text(g, '音声波形（L L で表示）＋ マーカー（テンキー * ）', x0, y + 58, { size: 13, color: '#a7a3c0' });
    }
    if (s.guide) text(g, `BPM ${s.bpm}：1拍 ${spb.toFixed(3)}秒 ／ 音より ${s.lead}f 先に出し始める`, 16, 30, { box: 1, size: 15, color: '#ffe39a' });
  }
};

/* ---------- 14 LOOP：継ぎ目を消して書き出す ---------- */
SIMS.loop = {
  params: [['bpm', 'BPM', 'range', 80, 160, 1, ''], ['beats', 'ループの長さ', 'select', [[4, '4拍'], [8, '8拍'], [16, '16拍']]], ['fps', 'フレームレート', 'select', [[24, '24fps'], [30, '30fps'], [60, '60fps']]],
    ['dup', '失敗例：最後に最初と同じコマを入れて書き出す', 'toggle'], ['nonloop', '失敗例：最初と最後の絵が違う', 'toggle'], ['guide', '解説ラベル', 'toggle']],
  def: { bpm: 120, beats: 4, fps: 30, dup: false, nonloop: false, guide: true },
  draw(g, s, t) {
    const B = +s.beats, fps = +s.fps, sec = B * 60 / s.bpm, nf = Math.round(sec * fps), frames = nf + (s.dup ? 1 : 0);
    const f = Math.floor(t * fps) % frames, u = Math.min(f, nf) / nf;           // 書き出したファイルを繰り返し再生
    bg(g, '#07070c');
    // 素材：回る放射模様（周期運動）
    g.save(); g.translate(330, 230); const ang = (s.nonloop ? u * 1.25 : u) * TAU / 4;
    g.rotate(ang); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); motif(g, i % 2 ? 'heart' : 'cross', 0, -120, 56, i % 2 ? '#ff5fa8' : '#6fe3ff'); g.restore(); }
    g.restore(); dot(g, 330, 230, 40 + Math.cos(u * TAU) * 14, '#ffd166');
    // フレーム表示
    const hitch = (s.dup && f >= nf - 1) || (s.nonloop && f > nf - 4);
    text(g, `フレーム ${String(f).padStart(3, '0')} / ${frames - 1}`, 330, 440, { align: 'center', size: 22, color: hitch ? '#ff5f5f' : '#e8e0ff', bold: 1 });
    // 右：計算
    const x = 600; text(g, '長さの計算', x, 90, { size: 20, bold: 1, color: '#ffd166' });
    [[`1拍 = 60 ÷ ${s.bpm}`, `${(60 / s.bpm).toFixed(3)}秒`], [`${B}拍`, `${sec.toFixed(3)}秒`], [`× ${fps}fps`, `${(sec * fps).toFixed(2)}フレーム`], ['書き出す範囲', `0〜${nf - 1}（${nf}コマ）`]].forEach(([a, b], i) => { text(g, a, x, 130 + i * 34, { size: 16, color: '#cfc8e8' }); text(g, b, 930, 130 + i * 34, { size: 16, align: 'right', color: '#fff', bold: 1 }); });
    if (Math.abs(sec * fps - nf) > .01) text(g, '※ 割り切れない：BPMかfpsを見直す', x, 280, { size: 14, color: '#ff9c9c' });
    // タイムライン
    const x0 = 60, x1 = 900, y = 490; g.fillStyle = '#16141f'; g.fillRect(x0, y - 14, x1 - x0, 28);
    for (let i = 0; i < frames; i++) { const xx = lerp(x0, x1, i / frames), w = (x1 - x0) / frames; g.fillStyle = i === f ? '#ff5fa8' : (s.dup && i === nf) ? '#ff5f5f' : i % fps === 0 ? '#5a4a6a' : '#2c2638'; g.fillRect(xx + .5, y - 10, Math.max(1, w - 1), 20); }
    if (s.guide) {
      text(g, s.dup ? '最後のコマ＝最初のコマ → 同じ絵が2回続き、ループで一瞬止まって見える' : s.nonloop ? '最初と最後の絵が違う → 戻るときに「カクッ」と跳ぶ' : '最後のコマの次が、ちょうど最初のコマになる → 継ぎ目なし', 16, 30, { box: 1, size: 15, color: hitch ? '#ff9c9c' : '#ffe39a' });
    }
  }
};

/* 章で同じシミュレーターを別の初期値で使う */
SIMS.vjtech = { ...SIMS.vj, def: { ...SIMS.vj.def, tech: 'kaleido', base: 'tunnel' } };
