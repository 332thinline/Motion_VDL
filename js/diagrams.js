'use strict';
/* =========================================================
   解説図（SVG）— 「〜とは？」を1枚で見せる図
   ========================================================= */
const PK = '#ff5fa8', CY = '#6fe3ff', YE = '#ffd166';
const svg = (body, h = 300) => `<svg class="dg" viewBox="0 0 640 ${h}" role="img">${body}</svg>`;
const T = (x, y, t, c = '', a = '') => `<text x="${x}" y="${y}" class="${c}" ${a}>${t}</text>`;
const NUM = (x, y, n) => `<circle cx="${x}" cy="${y}" r="11" fill="${YE}"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="n">${n}</text>`;
const BOX = (x, y, w, h, c, label, sub = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#16141f" stroke="${c}" stroke-width="2"/>${T(x + 10, y + 22, label, 'b')}${sub ? T(x + 10, y + 42, sub, 's') : ''}`;
const AR = (x1, y1, x2, y2, c = YE) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="2.5" marker-end="url(#ah)"/>`;
const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="${YE}"/></marker></defs>`;

const DIAGRAMS = {
layout: svg(`${DEFS}
${[0, 1, 2, 3].map(i => `<g transform="translate(${70 + i * 34},${200 - i * 44}) skewY(-12)"><rect width="250" height="140" rx="4" fill="${['#1d1626', '#2a1d36', '#3a2448', '#4a2a58'][i]}" stroke="${[CY, PK, YE, '#fff'][i]}" stroke-width="2" opacity=".95"/></g>`).join('')}
${T(400, 70, '4  文字（Illustrator）', 'b')}${T(400, 112, '3  キャラ（Photoshop）', 'b')}${T(400, 154, '2  シェイプ・模様（Illustrator）', 'b')}${T(400, 196, '1  背景（Photoshop）', 'b')}
${T(400, 236, 'レイヤーを分けて保存すると', 's')}${T(400, 256, 'AEで1枚ずつ動かせる', 's')}
${T(20, 292, '※1枚に統合した画像は、AEでは「1つの絵」としてしか動かせない。', 's m')}`),

motion: svg(`${DEFS}
<rect x="40" y="30" width="270" height="180" fill="#12111c" stroke="#34313f"/>
<path d="M40,210 L310,30" stroke="#7a7690" stroke-width="2" fill="none" stroke-dasharray="6 5"/>
<path d="M40,210 C150,210 200,30 310,30" stroke="${YE}" stroke-width="3" fill="none"/>
${T(48, 52, '値グラフ', 's')}${T(160, 236, 'リニア（点線）：等速', 's')}${T(160, 256, 'イージーイーズ（黄）：ゆっくり→速く→ゆっくり', 's a')}
<rect x="340" y="30" width="270" height="180" fill="#12111c" stroke="#34313f"/>
${T(348, 52, '速度グラフ', 's')}
<path d="M340,190 C420,190 430,60 475,60 C520,60 530,190 610,190" stroke="${YE}" stroke-width="3" fill="none"/>
<line x1="340" y1="120" x2="610" y2="120" stroke="#7a7690" stroke-width="2" stroke-dasharray="6 5"/>
${NUM(352, 180, 1)}${NUM(475, 72, 2)}${NUM(598, 180, 3)}
${T(20, 290, '① 動き出しはゆっくり ② 真ん中が一番速い ③ ゆっくり止まる ＝ 気持ちのよい動き', 's m')}`),

blend: svg(`${DEFS}
${BOX(30, 40, 170, 70, CY, '上のレイヤー', '光・テクスチャ・色')}
${BOX(30, 160, 170, 70, PK, '下のレイヤー', 'イラスト')}
${AR(205, 75, 270, 125)}${AR(205, 195, 270, 145)}
<rect x="275" y="100" width="90" height="70" rx="35" fill="#2a1d36" stroke="${YE}" stroke-width="2"/>${T(292, 132, '描画', 'b')}${T(292, 154, 'モード', 'b')}
${AR(370, 135, 420, 135)}
${T(430, 60, '暗くする：乗算', 'b')}${T(430, 82, '白が消えて黒が残る', 's')}
${T(430, 120, '明るくする：スクリーン・加算', 'b')}${T(430, 142, '黒が消えて光が残る', 's')}
${T(430, 180, 'コントラスト：オーバーレイ', 'b')}${T(430, 202, '明るい所は明るく、暗い所は暗く', 's')}
${T(430, 240, '色を変える：カラー・色相', 'b')}${T(430, 262, '明るさはそのまま色だけ変える', 's')}`),

mask: svg(`${DEFS}
<rect x="30" y="40" width="170" height="110" fill="#3a2448"/>${T(40, 170, '素材（イラスト）', 's')}
<rect x="235" y="40" width="170" height="110" fill="#0b0b10" stroke="#34313f"/><circle cx="320" cy="95" r="42" fill="#fff"/>${T(245, 170, 'マスク（形）', 's')}
<rect x="440" y="40" width="170" height="110" fill="#0b0b10" stroke="#34313f"/><clipPath id="cm"><circle cx="525" cy="95" r="42"/></clipPath><rect x="440" y="40" width="170" height="110" fill="#3a2448" clip-path="url(#cm)"/><circle cx="525" cy="95" r="42" fill="none" stroke="${YE}" stroke-width="2"/>${T(450, 170, '白い所だけ見える', 's')}
${T(205, 100, '×', 'b')}${T(412, 100, '＝', 'b')}
${T(30, 214, 'マスク：レイヤーの中に描く形（ペン・楕円）', 'b')}
${T(30, 240, 'トラックマット：上のレイヤーの形・明るさで抜く（文字で抜くときに便利）', 'b')}
${T(30, 280, 'ぼかし＝境界をやわらかく ／ 拡張＝形を太らせる ／ 反転＝見える所を入れ替える', 's m')}`),

character: svg(`${DEFS}
${BOX(250, 18, 140, 40, PK, 'Master ヌル')}
${AR(320, 58, 320, 82)}
${BOX(250, 84, 140, 40, PK, 'Hip ヌル')}
${AR(300, 124, 140, 150)}${AR(320, 124, 320, 150)}${AR(340, 124, 500, 150)}
${BOX(80, 152, 120, 40, CY, '胴体')}${BOX(260, 152, 120, 40, CY, '（スカート）')}${BOX(440, 152, 140, 40, CY, 'R_leg / L_leg')}
${AR(110, 192, 60, 220)}${AR(140, 192, 140, 220)}${AR(170, 192, 240, 220)}
${BOX(10, 222, 100, 34, YE, 'head（首）')}${BOX(115, 222, 100, 34, YE, 'shoulder')}${BOX(220, 222, 100, 34, YE, 'hand')}
${AR(215, 239, 220, 239)}${T(115, 290, '肩 → ひじ（親子）', 's')}
${T(400, 236, '親を動かすと、子もついてくる', 's a')}${T(400, 258, '回転の中心＝アンカーポイント', 's a')}${T(400, 280, '（首の付け根・肩・ひじに置く）', 's')}`),

glitch: svg(`${DEFS}
<g font-weight="900">
<text x="40" y="110" font-size="72" fill="#ff0000" opacity=".9" style="mix-blend-mode:screen">RGB</text>
<text x="52" y="110" font-size="72" fill="#00ff00" opacity=".9" style="mix-blend-mode:screen">RGB</text>
<text x="64" y="110" font-size="72" fill="#0000ff" opacity=".9" style="mix-blend-mode:screen">RGB</text></g>
${T(40, 150, '① RGBずれ：赤・緑・青を別々にずらす', 's')}
<rect x="340" y="40" width="260" height="22" fill="#3a2448"/><rect x="370" y="64" width="260" height="14" fill="#3a2448"/><rect x="320" y="80" width="260" height="26" fill="#3a2448"/><rect x="350" y="108" width="260" height="10" fill="${CY}" opacity=".5"/>
${T(340, 150, '② ブロックずれ：横の帯ごとにずらす', 's')}
<rect x="40" y="180" width="120" height="60" fill="#f2eef8"/><rect x="160" y="180" width="120" height="60" fill="#0d1107"/>${T(60, 216, '元', 'b', 'fill="#111"')}${T(180, 216, '反転', 'b')}
${T(40, 262, '③ 反転：ネガのように一瞬だけ', 's')}
${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${340 + i * 22}" y="180" width="22" height="22" fill="${['#ff5fa8', '#6fe3ff', '#3a2448', '#ffd166', '#2a1d36', '#ff5fa8'][i]}"/><rect x="${340 + i * 22}" y="202" width="22" height="22" fill="${['#2a1d36', '#ff5fa8', '#6fe3ff', '#3a2448', '#ffd166', '#6fe3ff'][i]}"/>`).join('')}
${T(340, 262, '④ モザイク・走査線・ノイズ', 's')}
${T(20, 292, 'どれも「ずっと」ではなく「一瞬だけ・ランダムに」入れるのがコツ。', 's m')}`),

particle: svg(`${DEFS}
<circle cx="120" cy="120" r="10" fill="${YE}"/>${T(80, 160, 'Producer', 'b')}${T(60, 182, '（生まれる場所）', 's')}
${[...Array(14)].map((_, i) => { const a = i / 14 * 6.283, r = 50 + (i % 3) * 18; return `<line x1="120" y1="120" x2="${120 + Math.cos(a) * r}" y2="${120 + Math.sin(a) * r + (i % 3) * 8}" stroke="${PK}" stroke-width="2"/><circle cx="${120 + Math.cos(a) * r}" cy="${120 + Math.sin(a) * r + (i % 3) * 8}" r="3" fill="#fff"/>`; }).join('')}
${T(270, 50, 'Birth Rate：1秒に生まれる量', 'b')}
${T(270, 82, 'Longevity：寿命（何秒で消えるか）', 'b')}
${T(270, 114, 'Velocity：飛び出す速さ', 'b')}
${T(270, 146, 'Gravity：下に落ちる力', 'b')}
${T(270, 178, 'Birth / Death Color：生まれた時・消える時の色', 'b')}
${AR(120, 210, 120, 260, CY)}${T(140, 250, '重力', 's')}
${T(20, 292, 'CC Particle World は「生まれる → 飛ぶ → 落ちる → 消える」を数値で決めるエフェクト。', 's m')}`),

typo: svg(`${DEFS}
${['夜', '明', 'け', 'の', '色'].map((c, i) => `<rect x="${40 + i * 58}" y="${60 + (4 - i) * 0}" width="52" height="62" fill="none" stroke="${CY}" stroke-dasharray="4 3"/><text x="${66 + i * 58}" y="${108 + Math.max(0, 2 - i) * 14}" text-anchor="middle" font-size="44" font-weight="900" fill="#fff" opacity="${[1, 1, .8, .45, .15][i]}">${c}</text>`).join('')}
${T(40, 150, '1文字ずつ時間をずらして動かす（範囲セレクター）', 's')}
<rect x="40" y="170" width="290" height="14" fill="#1c1a28"/><rect x="40" y="170" width="170" height="14" fill="${CY}"/>${T(40, 204, '開始 0% → 100% にキーフレーム', 's a')}
${T(370, 70, '分解の考え方', 'b')}
${T(370, 100, '行 → 単語 → 文字', 's')}
${T(370, 130, '強調したい単語は別レイヤーに', 's')}
${T(370, 160, '大きさ・色・タイミングを変える', 's')}
${T(370, 200, '気持ちいい動き', 'b')}
${T(370, 228, 'イーズアウトで止める', 's')}${T(370, 252, '音の頭（拍）に合わせて出す', 's')}
${T(20, 292, '歌詞は1行ずつ「出る → 読める時間 → 消える」。読めない速さにしない。', 's m')}`),

vj: svg(`${DEFS}
${[...Array(8)].map((_, i) => `<rect x="${40 + i * 70}" y="40" width="66" height="30" fill="${i % 4 === 0 ? PK : '#2c2638'}"/>${T(60 + i * 70, 62, String(i + 1), 'b')}`).join('')}
${T(40, 96, '8拍（2小節）＝ BPM128 なら 3.75秒', 's')}
${AR(600, 110, 40, 110, CY)}${T(250, 132, '最後の絵 ＝ 最初の絵 → ループ', 's a')}
${BOX(40, 160, 170, 80, CY, '1. 素材', 'ループする映像')}${AR(215, 200, 240, 200)}
${BOX(245, 160, 170, 80, PK, '2. 書き出し', 'H.264 / DXV / HAP')}${AR(420, 200, 445, 200)}
${BOX(450, 160, 160, 80, YE, '3. VJソフト', 'Resolumeで重ねる')}
${T(20, 290, 'VJ素材は「拍の数」で長さを決めると、曲に合わせやすい。', 's m')}`),

show: svg(`${DEFS}
${['INTRO', 'CHARA', 'LYRIC', 'KALEIDO', 'GLITCH', 'DROP', 'FIRE', 'OUTRO'].map((n, i) => `<rect x="${24 + i * 76}" y="40" width="70" height="56" rx="6" fill="#16141f" stroke="${[CY, PK, YE, CY, PK, YE, CY, PK][i]}" stroke-width="2"/>${T(30 + i * 76, 64, String(i + 1), 'b')}${T(30 + i * 76, 86, n, 's')}`).join('')}
${T(24, 130, '1〜10章で作った素材を、キー1〜8のシーンに割り当てる', 's')}
<path d="M24,240 C120,240 140,170 220,170 C300,170 320,150 400,140 C470,130 500,250 616,250" stroke="${YE}" stroke-width="3" fill="none"/>
${T(24, 266, '導入', 's')}${T(200, 160, '展開', 's')}${T(390, 130, 'ピーク', 's')}${T(570, 240, '終幕', 's')}
${T(20, 292, '曲の盛り上がりに合わせてシーンを選ぶ＝VJの演出', 's m')}`)
};
Object.assign(DIAGRAMS, {
psd: svg(`${DEFS}
<rect x="30" y="30" width="190" height="230" rx="6" fill="#16141f" stroke="#34313f"/>${T(44, 56, '1枚の絵（統合）', 'b')}
<circle cx="125" cy="110" r="30" fill="#e9d6d0"/><rect x="95" y="140" width="60" height="80" fill="#2b2533"/><rect x="62" y="145" width="30" height="70" fill="#e9d6d0"/><rect x="158" y="145" width="30" height="70" fill="#e9d6d0"/>
${T(44, 248, '腕を回すと体ごと回る', 's')}
${AR(230, 140, 290, 140)}
${[['head', 70, '#e9d6d0'], ['body', 112, '#2b2533'], ['R/L_shoulder', 154, '#2b2533'], ['R/L_hand', 196, '#e9d6d0'], ['R/L_leg', 238, '#3a3446']].map(([n, y, c]) => `<rect x="300" y="${y - 26}" width="150" height="34" rx="4" fill="#16141f" stroke="${CY}"/><rect x="308" y="${y - 20}" width="22" height="22" fill="${c}"/>${T(340, y - 3, n, 'b')}`).join('')}
${T(470, 70, '1パーツ＝1レイヤー', 'b')}${T(470, 100, '背景は透明', 's')}${T(470, 124, '関節の隠れる所は描き足す', 's a')}${T(470, 148, 'レイヤー名は英数字で', 's')}${T(470, 172, '左右は本人基準', 's')}
${T(20, 290, '描き足し：腕を上げたとき、肩の下に「無い絵」が見えないように少し大きめに描く。', 's m')}`),

shape: svg(`${DEFS}
<rect x="60" y="70" width="120" height="120" fill="none" stroke="#fff" stroke-width="3"/>${T(64, 220, '元の図形', 's')}
${AR(200, 130, 250, 130)}
${[...Array(9)].map((_, i) => `<rect x="${380 - 60 * Math.pow(.9, i)}" y="${130 - 60 * Math.pow(.9, i)}" width="${120 * Math.pow(.9, i)}" height="${120 * Math.pow(.9, i)}" fill="none" stroke="${i % 2 ? CY : '#fff'}" stroke-width="2" transform="rotate(${i * 12} 380 130)"/>`).join('')}
${T(290, 240, 'リピーター：コピー9・回転12°・スケール90%', 's a')}
<path d="M480,190 L600,190" stroke="#3a3446" stroke-width="6"/><path d="M480,190 L560,190" stroke="${PK}" stroke-width="6"/>${T(480, 176, 'パスのトリミング', 's')}${T(480, 216, '終了 0% → 100%', 's')}
${T(20, 286, 'シェイプレイヤーは「パス＋塗り／線＋リピーターなどの操作」を上から順に重ねて作る。', 's m')}`),

fx: svg(`${DEFS}
${[['グロー', '発光', 40], ['ブラー（方向）', 'スピード感', 90], ['エコー', '残像', 140], ['モーションタイル', '敷き詰め', 190], ['CC Kaleida', '万華鏡', 240]].map(([a, b, y]) => `<rect x="30" y="${y - 22}" width="170" height="34" rx="4" fill="#16141f" stroke="${PK}"/>${T(40, y, a, 'b')}${T(220, y, b, 's')}`).join('')}
${T(340, 50, '組み合わせの例', 'b')}
${T(340, 84, 'フラクタルノイズ（背景）', 's')}${T(340, 108, '＋ 素材をスクリーンで重ねる', 's')}${T(340, 132, '＋ グローで光らせる', 's')}${T(340, 156, '＋ エコーで残像', 's')}
${T(340, 200, '1つ足したら、必ず「なし」と見比べる', 's a')}
${T(20, 290, 'エフェクトは上から順に計算される。順番を入れ替えると結果が変わる。', 's m')}`),

lyric: svg(`${DEFS}
${[...Array(60)].map((_, i) => { const h = 8 + Math.pow(1 - ((i / 7.5) % 1), 4) * 50; return `<rect x="${40 + i * 9.5}" y="${90 - h / 2}" width="5" height="${h}" fill="#5a4f7a"/>`; }).join('')}
${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line x1="${40 + i * 71}" y1="50" x2="${40 + i * 71}" y2="130" stroke="${i % 4 ? CY : YE}" stroke-width="${i % 4 ? 1.5 : 3}"/>`).join('')}
${T(40, 40, '音声波形とマーカー（拍）', 's')}
${T(40, 170, '夜明けの色を', 'b', 'font-size="26"')}${T(300, 170, '探しにいこう', 'b', 'fill="#ff5fa8" font-size="30"')}
${T(40, 200, '↑ 小節の頭（黄）に合わせて行を出す', 's')}
${T(40, 236, '強調語は別レイヤーで大きく・色を変える', 's a')}
${T(40, 262, '1行は最低でも「声に出して読める時間」出しておく', 's')}
${T(20, 290, '音源は権利処理済みのもの、歌詞はオリジナルを使う。', 's m')}`),

loop: svg(`${DEFS}
${[...Array(8)].map((_, i) => `<rect x="${30 + i * 62}" y="60" width="58" height="58" rx="4" fill="#16141f" stroke="${i === 0 ? YE : '#34313f'}"/><g transform="translate(${59 + i * 62},89) rotate(${i * 11.25})"><rect x="-14" y="-14" width="28" height="28" fill="none" stroke="${CY}" stroke-width="3"/></g>`).join('')}
<rect x="526" y="60" width="58" height="58" rx="4" fill="#2a1414" stroke="#ff5f5f" stroke-dasharray="4 3"/><g transform="translate(555,89) rotate(90)"><rect x="-14" y="-14" width="28" height="28" fill="none" stroke="#ff5f5f" stroke-width="3"/></g>
${T(30, 46, '0f', 's')}${T(464, 46, '最後', 's')}${T(526, 46, '書き出さない', 's', 'fill="#ff9c9c"')}
${T(30, 150, '90°回る四角：0fの絵 ＝ 書き出さないコマの絵（90°は0°と同じ形）', 's')}
${T(30, 190, '120BPM × 4拍 ＝ 2秒 ＝ 30fpsで60コマ（0〜59）', 'b')}
${T(30, 222, 'loopOut("cycle") で同じ動きをくり返す', 's a')}
${T(20, 286, '最初と同じ絵のコマ（60コマ目）まで書き出すと、つなぎ目で一瞬止まる。', 's m')}`)
});
