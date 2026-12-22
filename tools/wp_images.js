/* WordPress 用の、デモに無い画像を作る：検索・SNS 用の画像（OGP）と、ブラウザのタブのアイコン（favicon）。
   元は今あるロゴと、トップの料理写真だけ。元を差し替えた時だけ動かす：node tools/wp_images.js → assets/wp/img/ */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), OUT = path.join(R, 'assets/wp/img');
const data = f => `data:image/${path.extname(f).slice(1).replace('jpg', 'jpeg')};base64,${fs.readFileSync(path.join(R, f)).toString('base64')}`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage();
  const make = (name, src, w, h, type, bg, pad = 0) => p.evaluate(async ([u, w, h, type, bg, pad]) => {
    const m = await createImageBitmap(await (await fetch(u)).blob()), c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    let cur = m, cw = m.width, ch = m.height; const iw = w - pad * 2, ih = h - pad * 2, k = bg || pad ? Math.min(iw / cw, ih / ch) : Math.max(iw / cw, ih / ch), tw = cw * k, th = ch * k;
    while (cw / 2 >= tw) { const t = new OffscreenCanvas(Math.round(cw / 2), Math.round(ch / 2)), q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cur, 0, 0, t.width, t.height); cur = t; cw = t.width; ch = t.height; }
    g.drawImage(cur, (w - tw) / 2, (h - th) / 2, tw, th);
    const y = new Uint8Array(await (await c.convertToBlob({ type, quality: .86 })).arrayBuffer()); let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); return btoa(s);
  }, [data(src), w, h, type, bg, pad]).then(s => { const o = Buffer.from(s, 'base64'); fs.writeFileSync(path.join(OUT, name), o); console.log(name, w + '×' + h, Math.round(o.length / 1024) + 'KB'); });
  await make('ogp.jpg', 'assets/img/fv/food-2560.webp', 1200, 630, 'image/jpeg');
  await make('icon-48.png', 'src/images/logo.png', 48, 48, 'image/png');
  await make('icon-192.png', 'src/images/logo.png', 192, 192, 'image/png');
  await make('apple-touch-icon.png', 'src/images/logo.png', 180, 180, 'image/png', '#ffffff', 10);
  await b.close();
})();
