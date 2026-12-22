/* メニューの切り出し（tools/menu_layout.py）に漏れがないかを調べる。node tools/menu_check.js [出力フォルダ]
   demo/ の切り出しの位置を読み、元の画像で「どの切り出しにも入っていない所」に文字や絵が残っていないかを見る。
   残りは赤い枠で書き出す。切り出しの端が文字にかかっている所（edge）も数える */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(R, '.shots/mcheck'));
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch(); let bad = 0;
  const jobs = []; const seen = new Set();
  for (const f of ['demo/menu/index.html', 'demo/en/menu/index.html']) {
    const h = fs.readFileSync(path.join(R, f), 'utf8');
    for (const p of h.split('<div class="mn-p"').slice(1)) {
      const name = /img\/menu\/([\w-]+)\.webp/.exec(p)[1]; if (seen.has(name)) continue; seen.add(name);
      jobs.push({ name, boxes: [...p.matchAll(/data-b="([\d.,]+)"/g)].map(m => m[1].split(',').map(Number)) });
    }
  }
  await Promise.all(jobs.map(async j => {
    const p = await b.newPage(), src = 'data:image/webp;base64,' + fs.readFileSync(path.join(R, 'assets/img/menu', j.name + '.webp')).toString('base64');
    const r = await p.evaluate(async ({ src, boxes }) => {
      const i = new Image(); i.src = src; await i.decode(); const W = i.naturalWidth, H = i.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, W, H).data, L = new Uint8Array(W * H);
      for (let k = 0; k < W * H; k++) L[k] = (d[k * 4] * 3 + d[k * 4 + 1] * 6 + d[k * 4 + 2]) / 10;
      const cov = new Uint8Array(W * H); for (const [X, Y, w, h] of boxes) for (let yy = Y; yy < Y + h; yy++) cov.fill(1, yy * W + X, yy * W + X + w);
      /* 中身＝まわり（5px 先）との明るさの差が大きい所 */
      const ink = (a, z) => { const k = z * W + a; let m = 0; for (const [dx, dy] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) { const u = a + dx, v = z + dy; if (u < 0 || v < 0 || u >= W || v >= H) continue; m = Math.max(m, Math.abs(L[k] - L[v * W + u])); } return m > 70; };
      /* 点線・罫線は除く：細長い線が続く行・列（明るい点が 1〜4px の太さで長く並ぶ）を消してから、つながった固まりを見る */
      const I = new Uint8Array(W * H); for (let z = 0; z < H; z++) for (let a = 0; a < W; a++) if (ink(a, z)) I[z * W + a] = 1;
      const N = I.slice(), hit = (a, z) => a >= 0 && z >= 0 && a < W && z < H && I[z * W + a];
      const thin = (a, z, dx, dy) => { let n = 0, side = 0; for (let e = -40; e <= 40; e += 2) { let on = 0; for (let g = -2; g <= 2; g++) on |= hit(a + dx * e + dy * g, z + dy * e + dx * g); n += on; side += hit(a + dx * e + dy * 9, z + dy * e + dx * 9) || hit(a + dx * e - dy * 9, z + dy * e - dx * 9) ? 1 : 0; } return n > 24 && side < 7; };
      for (let z = 0; z < H; z++) for (let a = 0; a < W; a++) if (I[z * W + a] && (thin(a, z, 1, 0) || thin(a, z, 0, 1))) N[z * W + a] = 0;
      const vis = new Uint8Array(W * H), out = [], cut = [];
      for (let s = 0; s < W * H; s++) { if (!N[s] || vis[s]) continue; const q = [s]; vis[s] = 1; let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0, un = 0;
        while (q.length) { const t = q.pop(), a = t % W, z = t / W | 0; n++; if (!cov[t]) un++; if (a < x0) x0 = a; if (a > x1) x1 = a; if (z < y0) y0 = z; if (z > y1) y1 = z;
          for (let e = -2; e <= 2; e++) for (let g = -2; g <= 2; g++) { const u = a + e, v = z + g, k = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && N[k] && !vis[k]) { vis[k] = 1; q.push(k); } } }
        if (un > 12 && Math.min(x1 - x0, y1 - y0) > 5) (un === n ? out : cut).push([x0, y0, x1 - x0 + 1, y1 - y0 + 1, un]); }
      x.fillStyle = 'rgba(0,120,255,.28)'; for (let z = 0; z < H; z += 4) for (let a = 0; a < W; a += 4) if (!cov[z * W + a]) x.fillRect(a, z, 4, 4);
      x.strokeStyle = '#0c0'; x.lineWidth = 2; for (const q of boxes) x.strokeRect(...q); x.strokeStyle = '#f00'; x.lineWidth = 4; for (const q of [...out, ...cut]) x.strokeRect(q[0] - 3, q[1] - 3, q[2] + 6, q[3] + 6);
      return { out, cut, png: c.toDataURL('image/jpeg', .85) };
    }, { src, boxes: j.boxes });
    fs.writeFileSync(path.join(OUT, j.name + '.jpg'), Buffer.from(r.png.split(',')[1], 'base64')); bad += r.out.length + r.cut.length;
    console.log(j.name, j.boxes.length, 'ます\n   入っていない', r.out.length, r.out.slice(0, 25).map(q => q.join(',')).join('  '), '\n   途中で切れている', r.cut.length, r.cut.slice(0, 25).map(q => q.join(',')).join('  '));
  }));
  await b.close(); console.log('赤い枠（枠線・飾り・区切りの「/」も含む）を ' + OUT + ' の画像で見て、文字が切れていないことを確かめる'); process.exit(0);
})();
