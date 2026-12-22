/* メニューの画像を軽い形式（webp）にする。中身・大きさは変えない。画像を差し替えた時だけ動かす：node tools/menu_images.js
   元の画像は .menu-src/（git には入れない。本番のメディアから取ったもの。元の場所は tools/build_demo.py の MENU にある）
   スマホなど小さい画面用に、幅 1200px の版（-1200）も作る（元が 1320px 以下の画像は作らない）。切り抜きや組み替えはしない */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), SRC = path.join(R, '.menu-src'), OUT = path.join(R, 'assets/img/menu');
/* 名前: 画質 */
const JOBS = { 'harajuku-dish-ja': .84, 'harajuku-dish-en': .84, 'roppongi-dish': .84, 'roppongi-dessert': .82, 'ueno-dish': .84,
  'harajuku-dessert': .86, 'harajuku-drink': .8, 'roppongi-drink': .74, 'ueno-dessert': .86, 'ueno-drink': .74, 'ueno-morning': .76 }, SMALL = 1200;
(async () => {
  /* 元の画像がそろっているかを先に見て、全部できてから入れ替える（途中で失敗しても今の画像を消さない） */
  const lack = Object.keys(JOBS).filter(n => !(fs.existsSync(SRC) ? fs.readdirSync(SRC) : []).some(x => path.parse(x).name === n)); if (lack.length) { console.error('.menu-src/ にない: ' + lack.join(', ')); process.exit(1); }
  const done = [];
  const b = await chromium.launch(), p = await b.newPage(), man = {};
  for (const n in JOBS) {
    const f = fs.readdirSync(SRC).find(x => path.parse(x).name === n), buf = fs.readFileSync(path.join(SRC, f));
    const r = await p.evaluate(async ([u, q, S]) => {
      const m = await createImageBitmap(await (await fetch(u)).blob());
      const make = async w => { const c = new OffscreenCanvas(w, Math.round(m.height * w / m.width)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height);
        const y = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer()); let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); return btoa(s); };
      return { w: m.width, h: m.height, f: [await make(m.width), ...(m.width > S * 1.1 ? [await make(S)] : [])] };
    }, [`data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,${buf.toString('base64')}`, JOBS[n], SMALL]);
    man[n] = { w: r.w, h: r.h };
    console.log(n, r.w + 'x' + r.h, Math.round(buf.length / 1024) + 'KB →', r.f.map((d, i) => { const o = Buffer.from(d, 'base64'); done.push([n + ['', '-' + SMALL][i] + '.webp', o]); return Math.round(o.length / 1024) + 'KB'; }).join(' / '));
  }
  const NEW = OUT + '.new'; fs.rmSync(NEW, { recursive: true, force: true }); fs.mkdirSync(NEW, { recursive: true }); for (const [n, o] of done) fs.writeFileSync(path.join(NEW, n), o);
  fs.writeFileSync(path.join(NEW, 'menu.json'), JSON.stringify(man, null, 1) + '\n'); fs.rmSync(OUT, { recursive: true, force: true }); fs.renameSync(NEW, OUT); await b.close();
})();
