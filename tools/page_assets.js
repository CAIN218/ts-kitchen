/* トップの公開用の画像と、使っている文字の一覧を作る。
   ふだんは手で動かさない：build_public.py が、写真か文章が変わったのを見つけた時に自動で動かす（--chars は文字の一覧だけ）
   → assets/pub/img/*.webp、assets/pub/img.json、assets/pub/chars.json
   写真を新しく足した時は、下の JOBS に1行足す（足さなくても元の写真がそのまま出る）
   画像は「表示する大きさ×画面の細かさ」に足りる幅だけを足す。元の写真はそのまま残し、大きな画面では今まで通り元の写真を使う */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const CHARS_ONLY = process.argv.includes('--chars');
/* 確認用デモ（tools/build_demo.py）から呼ぶ時：TK_DIR=出力先、TK_SET=組の名前、TK_PAGES=ja:ファイル;en:ファイル…（写真は作らず、文字の一覧だけ） */
const R = path.resolve(__dirname, '..'), OUT = path.join(R, process.env.TK_DIR || 'assets/pub'), IMG = path.join(OUT, 'img');
const PAGES = process.env.TK_PAGES ? process.env.TK_PAGES.split(';').map(s => s.split(':')) : [['ja', 'warm-c/demo.html'], ['en', 'warm-c/en/demo.html']], CHARS = process.env.TK_SET ? `chars-${process.env.TK_SET}.json` : 'chars.json';
/* [元の画像, 作る幅, 画質] */
const JOBS = [
  ['assets/img/fv/food-sp-1649.webp', [860, 1300], .8],
  ['src/images/harajuku.jpg', [480, 640, 960, 1448], .84],
  ['assets/img/stores/roppongi.webp', [480, 640, 960], .84],
  ['assets/img/stores/ueno.webp', [480, 640, 960], .84],
  ...['mazesoba', 'croquette', 'karaage', 'okonomiyaki', 'orange-chicken', 'crispy-noodle'].map(n => [`assets/img/food/${n}.webp`, [640], .84]),
  ['src/images/bento.jpg', [800, 1200], .84],
  ['assets/img/products/shop-basket.webp', [800, 1200], .84],
  ['src/images/owner.jpg', [538], .86],
  ...['award-gig', 'award-gf-product-of-the-year', 'award-food-action-nippon', 'award-tripadvisor'].map(n => [`src/images/${n}.png`, [224], .92]),
  ['src/images/logo.png', [104, 200], .95],
];
(async () => {
  fs.mkdirSync(IMG, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage(), man = {};
  if (!CHARS_ONLY) for (const [src, widths, q] of JOBS) {
    const buf = fs.readFileSync(path.join(R, src)), type = { '.jpg': 'jpeg', '.png': 'png', '.webp': 'webp' }[path.extname(src)];
    const made = await p.evaluate(async ({ url, widths, q }) => {
      const bmp = await createImageBitmap(await (await fetch(url)).blob()), out = [];
      for (const want of widths) {
        const w = Math.min(want, bmp.width), h = Math.round(bmp.height * w / bmp.width);
        /* 半分ずつ縮めてから仕上げる（一度に大きく縮めるとざらつくため） */
        let cur = bmp, cw = bmp.width, ch = bmp.height;
        while (cw / 2 >= w) { const c = new OffscreenCanvas(Math.round(cw / 2), Math.round(ch / 2)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, c.width, c.height); cur = c; cw = c.width; ch = c.height; }
        const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, w, h);
        const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: q })).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
        out.push([w, btoa(s)]);
      }
      return { full: bmp.width, h: bmp.height, out };
    }, { url: `data:image/${type};base64,${buf.toString('base64')}`, widths, q });
    const stem = path.basename(src, path.extname(src)).replace(/-1649$/, ''), list = [];
    for (const [w, d] of made.out) { const f = `img/${stem}-${w}.webp`, by = Buffer.from(d, 'base64'); fs.writeFileSync(path.join(OUT, f), by); list.push([w, f]); console.log(f, Math.round(by.length / 1024) + 'KB', '←', Math.round(buf.length / 1024) + 'KB'); }
    man[src] = { w: made.full, h: made.h, hash: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10), v: list };
  }
  if (!CHARS_ONLY) fs.writeFileSync(path.join(OUT, 'img.json'), JSON.stringify(man, null, 1) + '\n');
  /* 文字：書体と太さごとに、トップ（日英）で使うもの。日付で出し分ける文（data-from / data-until）は、消えている方も入れる */
  const use = {}, add = (l, k, t) => { const s = ((use[l] ??= {})[k] ??= new Set()); for (const c of t) if (c.codePointAt(0) >= 0x20) s.add(c); };
  await Promise.all(PAGES.map(async ([l, f]) => {
    const html = fs.readFileSync(path.join(R, f), 'utf8'), dated = [...html.matchAll(/<(tr|a|div|p|span)\b[^>]*data-(?:from|until)=[^>]*>.*?<\/\1>/gs)].map(m => m[0].replace(/<[^>]+>/g, '')).join('');
    for (const w of [390, 768, 1440]) {
      const q = await b.newPage({ viewport: { width: w, height: 900 } }); await q.goto('file:///' + path.join(R, f).replace(/\\/g, '/')); await q.waitForTimeout(1200);
      const got = await q.evaluate(() => {
        const out = [], face = (e, ps, t) => {
          const c = getComputedStyle(e, ps), n = +c.fontWeight;
          for (const fam of c.fontFamily.split(',').map(s => s.trim().replace(/['"]/g, ''))) {
            if (fam === 'Zen Old Mincho') out.push([fam + '|' + (n > 500 ? 700 : 500), t]);
            else if (fam === 'Zen Kaku Gothic New') out.push([fam + '|' + (n > 500 ? 700 : n > 400 ? 500 : 400), t]);
            else if (fam === 'Fraunces' || fam === 'Figtree') out.push([fam, t]);
          }
        };
        const tw = document.createTreeWalker(document.body, 4); let t;
        while ((t = tw.nextNode())) if (t.data.trim() && !/^(SCRIPT|STYLE)$/.test(t.parentElement.tagName)) face(t.parentElement, null, t.data);
        document.querySelectorAll('body *').forEach(e => ['::before', '::after'].forEach(ps => { const c = getComputedStyle(e, ps).content, m = /^"(.*)"/.exec(c); if (m) face(e, ps, m[1]); }));
        return out;
      });
      for (const [k, t] of got) add(l, k, t);
      await q.close();
    }
    for (const k in use[l]) add(l, k, dated);
  }));
  const json = {}; for (const l in use) { json[l] = {}; for (const k in use[l]) json[l][k] = [...use[l][k]].sort().join(''); }
  fs.writeFileSync(path.join(OUT, CHARS), JSON.stringify(json, null, 1) + '\n');
  for (const l in json) console.log(l, Object.entries(json[l]).map(([k, v]) => k + ' ' + [...v].length).join(' / '));
  await b.close();
})();
