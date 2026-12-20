'use strict';
{
const $ = id => document.getElementById(id);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const SEC = [['know', '知識'], ['atlas', '種類'], ['structure', '仕組み'], ['sim', 'シミュレーター'], ['ae', 'AE手順'], ['values', '設定値'], ['anim', '動き'], ['practice', '実習']];
let page = 0, state = {}, playing = true, t0 = performance.now(), frozen = 0, raf = 0, stageG = null;
let cueRows = [['0:00', '導入', '1', '静かに始める'], ['0:30', '展開', '2', 'キャラクター登場'], ['1:00', '展開', '3', '歌詞を見せる'], ['1:30', 'ためる', '5', 'グリッチで崩す'], ['2:15', 'ピーク', '6', 'サビで全開'], ['3:00', '終幕', '8', '雪で余韻'], ['3:20', '暗転', '0', '終わり']];

const SIM = c => SIMS[c.sim || c.id];
const S = id => state[id] || (state[id] = { ...SIM(CHAPTERS.find(c => c.id === id)).def });
const now = () => playing ? (performance.now() - t0) / 1000 : frozen;

/* 小さなキャンバスに章のシミュレーターを描く */
function paint(cv, fn) {
  const g = cv.getContext('2d'); g.setTransform(cv.width / 960, 0, 0, cv.height / 540, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  try { fn(g); } catch (e) { console.error(e); }
}
const thumb = (w = 384, h = 216) => `<canvas width="${w}" height="${h}" aria-hidden="true"></canvas>`;

/* ---------- ナビ ---------- */
$('nav').innerHTML = CHAPTERS.map((c, i) => `<button data-i="${i}"><b>${pad(i + 1)}</b><em>${c.code}<span>${esc(c.title.split(' — ')[0])}</span></em></button>`).join('');
$('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });

/* ---------- 章を表示 ---------- */
function render() {
  const c = CHAPTERS[page], sim = SIM(c), s = S(c.id);
  document.body.classList.remove('blackout');
  [...$('nav').children].forEach((b, i) => b.classList.toggle('on', i === page));
  try { const nb = $('nav').children[page], nv = $('nav'); nv.scrollLeft = nb.offsetLeft - nv.clientWidth / 2 + nb.clientWidth / 2; } catch (e) {}
  const atlasHTML = c.atlas.items.map((a, i) => `<button data-a="${i}">${thumb()}<b>${esc(a.name)}</b><span class="d">${esc(a.desc)}</span>${a.effect ? `<span class="e">→ ${esc(a.effect)}</span>` : ''}</button>`).join('');
  const ctlHTML = sim.params.map(p => {
    const [k, label, type] = p, v = s[k];
    if (type === 'toggle') return `<label class="tog"><input type="checkbox" id="p-${k}" data-k="${k}" ${v ? 'checked' : ''}>${esc(label)}</label>`;
    if (type === 'select') return `<label class="ctl">${esc(label)}<select id="p-${k}" data-k="${k}">${p[3].map(o => `<option value="${o[0]}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if (type === 'color') return `<label class="ctl">${esc(label)}<input type="color" id="p-${k}" data-k="${k}" value="${v}"></label>`;
    return `<label class="ctl">${esc(label)}<span class="v" id="v-${k}">${v}${p[6] || ''}</span><input type="range" id="p-${k}" data-k="${k}" min="${p[3]}" max="${p[4]}" step="${p[5]}" value="${v}"></label>`;
  }).join('');
  const keypad = sim.keypad ? `<p class="mute" style="margin:0 0 10px;font-size:14px">キー1〜8でシーン切り替え、0で暗転。Resolumeのキーボード操作の練習用プレビューです（MIDIは使いません）。</p><div class="keypad">${CUES.map((q, i) => `<button data-q="${i}"><b>${q.k}</b>${esc(q.name)}</button>`).join('')}<button data-q="-1"><b>0</b>BLACKOUT 暗転</button></div>` : '';
  const pr = c.practice;
  $('chBody').innerHTML = `
  <div class="hero">
    <div><div class="code">CHAPTER ${pad(page + 1)} / ${c.code}</div><h2>${esc(c.title)}</h2><p class="lead">${esc(c.lead)}</p>
      <div class="goal"><small>この章で作るもの</small><b>${esc(c.goal)}</b></div></div>
    <figure>${thumb(960, 540).replace('<canvas', '<canvas id="heroCv" class="shot"')}<figcaption>完成見本（ブラウザで描いた概念図。AEの実際のレンダリングではありません）</figcaption></figure>
  </div>
  <div class="tabs scroll" role="navigation" aria-label="章の中の項目">${SEC.map(x => `<button data-s="${x[0]}">${x[1]}</button>`).join('')}</div>

  <section id="sec-know"><h3>${esc(c.know.q)}</h3><p class="sub">KNOWLEDGE — 用語の意味と考え方</p>
    <div class="know"><div>${DIAGRAMS[c.know.diagram]}</div>
      <dl class="terms">${c.know.terms.map(t => `<dt>${esc(t[0])}</dt><dd>${esc(t[1])}</dd>`).join('')}</dl></div>
    <div class="two"><div class="box"><h4>VJ・デザインの現場では</h4><p>${esc(c.know.field)}</p></div><div class="box"><h4>After Effectsでは</h4><p>${esc(c.know.ae)}</p></div></div></section>

  <section id="sec-atlas"><h3>${esc(c.atlas.title)}</h3><p class="sub">VISUAL ATLAS — 絵をクリックするとシミュレーターに反映されます</p><div class="atlas">${atlasHTML}</div></section>

  <section id="sec-structure"><h3>${esc(c.structure.title)}</h3><p class="sub">STRUCTURE — 仕組みとAEでの置き換え</p>
    <table class="stack"><thead><tr><th>項目</th><th>AEでの作り方</th><th>ポイント</th></tr></thead><tbody>${c.structure.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>

  <section id="sec-sim"><h3>シミュレーター</h3><p class="sub">SIMULATOR — この章の要素だけを表示しています。数値を動かして違いを確かめましょう</p>
    <div class="lab"><div><canvas id="stage" width="1280" height="720"></canvas>
      <div class="bar"><button id="play">${playing ? '一時停止' : '再生'}</button><button id="reset">リセット</button><button id="save">設定を保存</button><button id="load">設定を復元</button><span id="status" role="status"></span></div>
      <small>概念プレビュー：AEの実際の描画結果とは異なります。</small></div>
      <div class="panel">${keypad}${ctlHTML}</div></div></section>

  <section id="sec-ae"><h3>AEでの作り方</h3><p class="sub">AE TUTORIAL — 工程ごとの途中の状態</p>
    <div class="steps">${c.steps.map((st, i) => `<div class="step">${thumb()}<div class="no">STEP ${pad(i + 1)}</div><h4>${esc(st.t)}</h4><span class="ae">${esc(st.ae)}</span><p>${esc(st.d)}</p></div>`).join('')}</div>
    <h4 style="margin:22px 0 8px">タイムラインとレイヤーの階層</h4><pre>${esc(c.tree)}</pre></section>

  <section id="sec-values"><h3>設定値</h3><p class="sub">PARAMETERS — シミュレーターの値に合わせて自動で変わります（開始の目安。AEの画面を見て調整）</p>
    <button class="cp" id="copyVals">設定値をコピー</button>
    <table class="stack" id="vals"><thead><tr><th>機能</th><th>English</th><th>場所</th><th>設定値</th></tr></thead><tbody></tbody></table>
    ${c.expr ? `<h4 style="margin:22px 0 8px">${esc(c.expr.title)}</h4><button class="cp" data-copy="expr">コピー</button><pre id="exprCode">${esc(c.expr.code)}</pre>` : ''}
</section>

  <section id="sec-anim"><h3>動き（キーフレーム）</h3><p class="sub">ANIMATION — どの時刻に、どのプロパティを、どの値にするか</p>
    <table class="stack" id="keys"><thead><tr><th>時刻</th><th>プロパティ</th><th>値</th><th>メモ</th></tr></thead><tbody></tbody></table></section>

  <section id="sec-practice"><h3>実習：${esc(pr.title)}</h3><p class="sub">PRACTICE — この絵を目標に作ります</p>
    <div class="prac"><figure>${thumb(960, 540).replace('<canvas', '<canvas id="pracCv" class="shot"')}<figcaption class="mute" style="font-size:13px">完成見本</figcaption></figure>
      <div><h4 style="margin:0">作るもの</h4><ol>${pr.spec.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <div class="box" style="margin-bottom:14px"><h4>提出するもの</h4><p>${esc(pr.deliver)}</p></div>
      <h4 style="margin:0">できたらチェック</h4><div class="check">${pr.check.map((x, i) => `<label><input type="checkbox" id="ck-${c.id}-${i}"> ${esc(x)}</label>`).join('')}</div></div></div>
    ${c.cue ? `<h4 style="margin:26px 0 8px">キューシート（発表用）</h4><table class="cue stack"><thead><tr><th>時刻</th><th>場面</th><th>キー</th><th>演出意図</th></tr></thead><tbody id="cueBody"></tbody></table><div class="bar"><button id="cueAdd">行を追加</button><button id="cueCopy">CSVをコピー</button><button id="cueSave">CSVを保存</button></div>` : ''}
  </section>`;

  // 絵を描く
  const hero = $('heroCv'), prac = $('pracCv'), tg = { ...sim.def, guide: false, ...c.target };
  paint(hero, g => sim.draw(g, tg, c.atlasT || 1.6)); paint(prac, g => sim.draw(g, tg, c.atlasT || 1.6));
  document.querySelectorAll('#sec-atlas canvas').forEach((cv, i) => paint(cv, g => sim.draw(g, { ...sim.def, guide: false, ...c.atlas.items[i].set }, c.atlasT || 1.4)));
  document.querySelectorAll('.step canvas').forEach((cv, i) => paint(cv, c.steps[i].img));
  stageG = $('stage').getContext('2d');
  // イベント
  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) $('sec-' + b.dataset.s).scrollIntoView({ behavior: 'smooth' }); });
  $('sec-atlas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setState({ ...sim.def, guide: s.guide, ...c.atlas.items[+b.dataset.a].set }); $('sec-sim').scrollIntoView({ behavior: 'smooth' }); });
  $('sec-sim').addEventListener('input', onCtl); $('sec-sim').addEventListener('change', onCtl);
  $('play').onclick = () => { if (playing) { frozen = now(); playing = false; } else { t0 = performance.now() - frozen * 1000; playing = true; } $('play').textContent = playing ? '一時停止' : '再生'; };
  $('reset').onclick = () => { setState({ ...sim.def }); t0 = performance.now(); };
  $('save').onclick = () => { try { const all = JSON.parse(localStorage.getItem('mvdl-v04') || '{}'); all[c.id] = S(c.id); localStorage.setItem('mvdl-v04', JSON.stringify(all)); msg('保存しました'); } catch (e) { msg('この環境では保存できません'); } };
  $('load').onclick = () => { try { const all = JSON.parse(localStorage.getItem('mvdl-v04') || '{}'); if (all[c.id]) { setState({ ...sim.def, ...all[c.id] }); msg('復元しました'); } else msg('保存された設定がありません'); } catch (e) { msg('この環境では復元できません'); } };
  if (sim.keypad) document.querySelector('.keypad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) cue(+b.dataset.q); });
  $('copyVals').onclick = () => copy(tableText('vals'));
  document.querySelectorAll('[data-copy=expr]').forEach(b => b.onclick = () => copy(c.expr.code));
  if (c.cue) renderCue();
  // チェックの保存
  document.querySelectorAll('.check input').forEach(el => { try { el.checked = localStorage.getItem(el.id) === '1'; } catch (e) {} el.onchange = () => { try { localStorage.setItem(el.id, el.checked ? '1' : '0'); } catch (e) {} }; });
  tables();
}
function onCtl(e) {
  const el = e.target, k = el.dataset && el.dataset.k; if (!k) return;
  const c = CHAPTERS[page], p = SIM(c).params.find(x => x[0] === k), s = S(c.id);
  s[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
  if (el.type === 'range') $('v-' + k).textContent = s[k] + (p[6] || '');
  tables();
}
function setState(v) {
  const c = CHAPTERS[page]; state[c.id] = v;
  SIM(c).params.forEach(p => { const el = $('p-' + p[0]); if (!el) return; if (el.type === 'checkbox') el.checked = !!v[p[0]]; else el.value = v[p[0]]; const vv = $('v-' + p[0]); if (vv) vv.textContent = v[p[0]] + (p[6] || ''); });
  tables();
}
function tables() {
  const c = CHAPTERS[page], s = S(c.id);
  const row = r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`;
  document.querySelector('#vals tbody').innerHTML = c.values(s).map(row).join('');
  document.querySelector('#keys tbody').innerHTML = c.keys(s).map(row).join('');
}
function tableText(id) { return [...$(id).rows].map(r => [...r.cells].map(x => x.textContent).join('\t')).join('\n'); }
function msg(t) { const el = $('status'); if (el) { el.textContent = t; clearTimeout(msg.h); msg.h = setTimeout(() => el.textContent = '', 2500); } }
async function copy(t) { try { await navigator.clipboard.writeText(t); msg('コピーしました'); } catch (e) { msg('コピーできません。文字を選択してコピーしてください'); } }
function download(name, body, type = 'text/plain') { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); msg('保存しました（保存できない環境ではコピーを使ってください）'); } catch (e) { msg('保存できません。コピーを使ってください'); } }
function cue(i) {
  if (i < 0) { document.body.classList.toggle('blackout'); return; }
  document.body.classList.remove('blackout');
  const c = CHAPTERS[page]; setState({ ...SIM(c).def, ...S(c.id), ...CUES[i].set }); t0 = performance.now(); msg('CUE ' + CUES[i].k + '　' + CUES[i].name);
}
function renderCue() {
  const tb = $('cueBody'); tb.innerHTML = cueRows.map((r, i) => `<tr>${r.map((v, j) => `<td><input id="cue-${i}-${j}" value="${esc(v)}" aria-label="${['時刻', '場面', 'キー', '演出意図'][j]}"></td>`).join('')}</tr>`).join('');
  tb.oninput = e => { const m = e.target.id.match(/cue-(\d+)-(\d+)/); if (m) cueRows[+m[1]][+m[2]] = e.target.value; };
  const csv = () => '\ufeff' + [['時刻', '場面', 'キー', '演出意図'], ...cueRows].map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  $('cueAdd').onclick = () => { cueRows.push(['', '', '', '']); renderCue(); };
  $('cueCopy').onclick = () => copy(csv().slice(1));
  $('cueSave').onclick = () => download('cue-sheet.csv', csv(), 'text/csv');
}
/* ---------- 章の移動 ---------- */
function go(i, scroll = true) {
  page = Math.max(0, Math.min(CHAPTERS.length - 1, i));
  if (location.hash.slice(1) !== CHAPTERS[page].id) history.replaceState(null, '', '#' + CHAPTERS[page].id);
  render(); if (scroll) window.scrollTo({ top: 0 });
}
$('prev').onclick = () => go(page - 1); $('next').onclick = () => go(page + 1);
$('lecture').onclick = () => { document.body.classList.toggle('lecture'); $('lecture').textContent = document.body.classList.contains('lecture') ? '通常表示' : '講義モード'; };
$('full').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {} };
addEventListener('hashchange', () => { const i = CHAPTERS.findIndex(c => c.id === location.hash.slice(1)); if (i >= 0 && i !== page) go(i); });
document.addEventListener('keydown', e => {
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (SIM(CHAPTERS[page]).keypad && /^[0-8]$/.test(e.key)) { e.preventDefault(); cue(e.key === '0' ? -1 : +e.key - 1); }
  else if (e.key === 'ArrowRight') go(page + 1); else if (e.key === 'ArrowLeft') go(page - 1);
});

/* ---------- 描画ループ ---------- */
function loop() {
  raf = requestAnimationFrame(loop);
  const cv = $('stage'); if (!cv || !stageG) return;
  const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; // 画面外では描かない
  const c = CHAPTERS[page]; paint(cv, g => SIM(c).draw(g, S(c.id), now()));
}
const start = CHAPTERS.findIndex(c => c.id === location.hash.slice(1));
go(start >= 0 ? start : 0, false);
loop();
CHAR_READY.then(() => render());   // キャラクター画像が読み込めたら、見本の絵を描き直す
}
