/* メニューの画像を軽い形式（webp）にする。中身・大きさは変えない。画像を差し替えた時だけ動かす：node tools/menu_images.js
   元の画像は .menu-src/（git には入れない。本番のメディアから取ったもの。元の場所は tools/build_demo.py の MENU にある）
   見開き（横長）の画像は、スマホ用に左右を分けたもの（-l / -r）も作る。先に左だけ読めばよいので、早く表示できる。
   右ページの上の帯（印の説明・注意文）は最初の画面に出るので、そこだけの小さな画像（-n）も作る */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), SRC = path.join(R, '.menu-src'), OUT = path.join(R, 'assets/img/menu');
/* 名前: [全体の画質, 左右に分ける位置, 左右の画質, 右ページの上の帯の高さ] */
const JOBS = { 'harajuku-dish-ja': [.84, 1000, .76, 144], 'harajuku-dish-en': [.84, 762, .8, 106], 'roppongi-dish': [.84, 1000, .78, 100], 'roppongi-dessert': [.82, 1000, .78], 'ueno-dish': [.84, 1000, .78, 100],
  'harajuku-dessert': [.86], 'harajuku-drink': [.8], 'roppongi-drink': [.74], 'ueno-dessert': [.86], 'ueno-drink': [.74], 'ueno-morning': [.76] };
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage(), man = {};
  for (const n in JOBS) {
    const f = fs.readdirSync(SRC).find(x => path.parse(x).name === n), buf = fs.readFileSync(path.join(SRC, f)), [q, cut, q2, band] = JOBS[n];
    const r = await p.evaluate(async ([u, q, cut, q2, band]) => {
      const m = await createImageBitmap(await (await fetch(u)).blob());
      const make = async (x, w, k, h = m.height) => { const c = new OffscreenCanvas(w, h); c.getContext('2d').drawImage(m, -x, 0); const y = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: k })).arrayBuffer()); let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); return btoa(s); };
      return { w: m.width, h: m.height, f: [await make(0, m.width, q), ...(cut ? [await make(0, cut, q2), await make(cut, m.width - cut, q2)] : []), ...(band ? [await make(cut, m.width - cut, q2, band)] : [])] };
    }, [`data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${buf.toString('base64')}`, q, cut, q2, band]);
    man[n] = { w: r.w, h: r.h, cut: cut || 0, band: band || 0 };
    console.log(n, r.w + 'x' + r.h, Math.round(buf.length / 1024) + 'KB →', r.f.map((d, i) => { const o = Buffer.from(d, 'base64'); fs.writeFileSync(path.join(OUT, n + ['', '-l', '-r', '-n'][i] + '.webp'), o); return Math.round(o.length / 1024) + 'KB'; }).join(' / '));
  }
  fs.writeFileSync(path.join(OUT, 'menu.json'), JSON.stringify(man, null, 1) + '\n'); await b.close();
})();
