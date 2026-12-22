/* 確認用デモ（demo/）のお知らせのチラシ：スマホ用の小さい版を作る。元の画像（assets/img/news/）はそのまま。
   チラシを差し替えた時だけ動かす：node tools/demo_images.js → assets/pub-demo/img/*-<幅>.webp */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), OUT = path.join(R, 'assets/pub-demo/img'), W = 800, Q = .82;
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch(), p = await b.newPage();
  for (const n of ['allday-2', 'desserts']) {
    const buf = fs.readFileSync(path.join(R, `assets/img/news/${n}.webp`));
    const s = await p.evaluate(async ([u, W, Q]) => {
      const m = await createImageBitmap(await (await fetch(u)).blob()), c = new OffscreenCanvas(W, Math.round(m.height * W / m.width)), g = c.getContext('2d');
      g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height);
      const y = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: Q })).arrayBuffer()); let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); return btoa(s);
    }, [`data:image/webp;base64,${buf.toString('base64')}`, W, Q]);
    const o = Buffer.from(s, 'base64'); fs.writeFileSync(path.join(OUT, `${n}-${W}.webp`), o); console.log(n, Math.round(buf.length / 1024) + 'KB →', Math.round(o.length / 1024) + 'KB');
  }
  await b.close();
})();
