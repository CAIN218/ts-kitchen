#!/usr/bin/env node
/* WordPress に入れる一式（wp-site/）を、手元の「WordPress に似せたページ」で確かめる。サイトには何もしない。
     python tools/build_wp_site.py                          （先に作る）
     node tools/wp_check.js [--widths 375,390] [--langs ja,en] [--pages top,menu] [--modes hestia,clean] [--skip-look] [--skip-actions] [--no-build]
     node tools/wp_check.js --site http://localhost:8960     （手元に作った本物の WordPress と比べる。docs/WP_SITE.md の4。フォームの送信は別に確かめる）
   速く終わらせるには、幅などで分けて同時に動かす（1つ目が作り終えてから、残りは --no-build を付ける）
   見ること：demo/ と wp-site/ を同じ幅で開き、(1) 全部の要素の位置・大きさ・見た目の指定 (2) 画面の画像 (3) リンク先と文章
             (4) メニュー・店舗の切り替え・拡大・お知らせ・フォームなどの動き、が同じか。
   hestia = テーマ・Elementor の CSS が外れずに残り、本文の記号の置き換えも起きた、いちばん悪い場合。clean = スニペットがそれらを外せた場合。
   似せたもの（tools/wp_mock/theme.css）での確認なので、公開ページでの確認（docs/RELEASE_CHECKLIST.md の B）は別に要る。結果：.shots/wp/ */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > -1 ? process.argv[i + 1] : d; }, flag = k => process.argv.includes('--' + k);
const R = path.resolve(__dirname, '..'), OUT = path.join(R, '.shots/wp'), READY = path.join(OUT, 'ready');
const SITE = arg('site', ''), WIDTHS = arg('widths', '375,390,430,768,1440').split(',').map(Number), LANGS = arg('langs', 'ja,en').split(','), MODES = arg('modes', 'hestia,clean').split(',');
const ALL = ['', 'menu', 'products', 'about', 'consulting', 'media', 'news', 'news/harajuku-all-day-dining', 'news/harajuku-desserts', 'privacy'];
const PAGES = arg('pages', '') ? arg('pages').split(',').map(p => p === 'top' ? '' : p) : ALL;
const UP = '/wp-content/uploads/', TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
fs.mkdirSync(OUT, { recursive: true });
if (!flag('no-build')) execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['tools/build_wp_site.py', '--media-base', UP + '2027/01/', '--assets-base', UP + 'tsk/', '--out', path.relative(R, READY), '--cf7', '[contact-form-7 id="mock" title="mock"]'], { cwd: R, stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' } });
const heads = JSON.parse(fs.readFileSync(path.join(READY, 'heads.json'), 'utf8')), problems = [], note = (...a) => { problems.push(a.join(' ')); console.log('  ✗', ...a); };

/* ── WordPress に似せたページ ── */
const CF7 = `<div class="wpcf7 no-js" id="wpcf7-f394-p4224-o1" lang="ja" dir="ltr" data-wpcf7-id="394"><div class="screen-reader-response"><p role="status" aria-live="polite" aria-atomic="true"></p> <ul></ul></div>
<form action="#wpcf7-f394-p4224-o1" method="post" class="wpcf7-form init" aria-label="コンタクトフォーム" novalidate="novalidate" data-status="init"><fieldset class="hidden-fields-container"><input type="hidden" name="_wpcf7" value="394"><input type="hidden" name="_wpcf7_recaptcha_response" value=""></fieldset>
%F%<div class="wpcf7-response-output" aria-hidden="true"></div></form></div>
<script>/* Contact Form 7 と reCAPTCHA の動きのまね（公開されている submit.js・api-fetch.js・recaptcha/index.js の順番どおり）。?cf7= で結果を変える */(function(){
var q=new URLSearchParams(location.search).get('cf7')||'mail_sent',n=0,first=true;window.cf7Sent=[];window.cf7Calls=0;if(q==='none')return;
function status(f,s){(f.wpcf7=f.wpcf7||{}).status=s;f.setAttribute('data-status',s)}
function api(f,data){var m=q;if(first&&/^(offline|http500|badjson)$/.test(q))first=false;else if(/^(offline|http500|badjson|hang.*)$/.test(q))m='mail_sent';
  return window.fetch('/wp-json/contact-form-7/v1/contact-forms/394/feedback',{method:'POST',body:data,headers:{'x-mode':m}}).then(function(r){if(r.status>=200&&r.status<300)return r.json().catch(function(){throw{code:'invalid_json'}});throw r},function(){throw{code:'fetch_error'}})}
async function submit(f){if(f.wpcf7&&f.wpcf7.status==='submitting')return;var data=new FormData(f),o={};data.forEach(function(v,k){o[k]=v});status(f,'submitting');cf7Calls++;if(o['your-name'])cf7Sent.push(o);
  var r=await api(f,data);status(f,{mail_sent:'sent',validation_failed:'invalid'}[r.status]||r.status);f.dispatchEvent(new CustomEvent('wpcf7submit',{bubbles:true,detail:{apiResponse:r}}));if(r.status==='mail_sent')f.reset()}
function cap(){return new Promise(function(ok){setTimeout(ok,80)}).then(function(){var t='tok'+(++n);document.querySelector('[name=_wpcf7_recaptcha_response]').value=t;document.dispatchEvent(new CustomEvent('wpcf7grecaptchaexecuted',{detail:{token:t}}))})}
document.addEventListener('change',cap);
/* 印が取れてから本物の submit を呼び、結果も失敗も返さない。hang の1回目は、cf7Late() を呼ぶまで印が取れない */
window.wpcf7={submit:function(f){var g=/^hang/.test(q)&&!window.cf7Late?new Promise(function(ok){window.cf7Late=ok}):cap();g.then(function(){return submit(f)}).catch(function(e){console.log('CF7',e&&e.code||e)})}}})()</script>`;
function cf7Form() {   // ひな形（assets/wp/cf7-form.txt）を、Contact Form 7 が出す形に
  return fs.readFileSync(path.join(READY, 'snippet/cf7-form.txt'), 'utf8').replace(/\[(\w+)(\*?) ?([\w-]*)([^\]]*)\]/g, (m, type, req, name, rest) => {
    const wrap = s => `<span class="wpcf7-form-control-wrap" data-name="${name}">${s}</span>`;
    if (type === 'select') return wrap(`<select class="wpcf7-form-control wpcf7-select" name="${name}">${[...rest.matchAll(/"([^"|]*)\|?[^"]*"/g)].map(o => `<option value="${o[1]}">${o[1]}</option>`).join('').replace(/^/, /include_blank/.test(rest) ? '<option value="">—以下から選択してください—</option>' : '')}</select>`);
    if (type === 'textarea') return wrap(`<textarea cols="40" rows="10" class="wpcf7-form-control" name="${name}"></textarea>`);
    if (type === 'acceptance') return `<span class="wpcf7-form-control-wrap" data-name="${name}"><span class="wpcf7-form-control wpcf7-acceptance"><span class="wpcf7-list-item"><label><input type="checkbox" name="${name}" value="1"><span class="wpcf7-list-item-label">`;
    if (type === 'submit') return '<input class="wpcf7-form-control wpcf7-submit has-spinner" type="submit" value="送信する / Send">';
    return wrap(`<input size="40" class="wpcf7-form-control" value="" type="${type}" name="${name}">`);
  }).replace('[/acceptance]', '</span></label></span></span></span>');
}
/* 記号の置き換え（wptexturize）と、写真のタグの書き足しのまね */
const texturize = s => s.split(/(<script[\s\S]*?<\/script>|<[^>]+>)/).map((p, i) => i % 2 ? p.replace(/^<img (?![^>]*decoding=)/, '<img decoding="async" ') : p.replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”').replace(/---/g, '—').replace(/--/g, '–').replace(/\.\.\./g, '…').replace(/(\d)x(\d)/g, '$1×$2')).join('');
const strip = s => s.replace(/<!-- \/?wp:html -->\n?/g, '');
function wpPage(id, mode) {
  const [lang, ...k] = id.split('/'), name = k.join('-'), h = heads[id], bad = mode === 'hestia'; let c = strip(fs.readFileSync(path.join(READY, 'pages', lang, name + '.html'), 'utf8'));
  if (bad) c = texturize(c);
  c = c.replace(/\[contact-form-7 [^\]]*\]/, () => CF7.replace('%F%', cf7Form));
  if (bad) c = `<div data-elementor-type="wp-page" data-elementor-id="4208" class="elementor elementor-4208" data-elementor-post-type="page">\n${c}</div>`;
  return `<!DOCTYPE html>\n<html ${h.html}>\n<head>\n<meta charset="UTF-8">\n<title>${h.title}</title>\n${h.head}${bad ? '<link rel="stylesheet" href="/theme.css">' : ''}<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body class="wp-singular page-template page-template-elementor_canvas page page-id-4208 wp-theme-hestia blog-post header-layout-default elementor-default elementor-kit-5 elementor-template-canvas elementor-page ${h.body}">\n\t${c}\n<div id="pum-1" class="pum pum-overlay" role="dialog"><p>ポップアップ</p></div><div class="grecaptcha-badge" style="position:fixed;right:0;bottom:14px;width:256px;height:60px"></div>\n\t</body>\n</html>`;
}
const file = (f, res) => { if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); };
const serve = h => new Promise(r => { const s = http.createServer(h).listen(0, '127.0.0.1', () => r([s, `http://127.0.0.1:${s.address().port}`])); });
const wpServer = mode => serve((q, res) => {
  const p = decodeURIComponent(q.url.split('?')[0]);
  if (p.startsWith('/wp-json/contact-form-7/')) { const chunks = [], mode = q.headers['x-mode']; q.on('data', c => chunks.push(c)); q.on('end', () => {
    if (mode === 'offline') return q.socket.destroy();
    if (mode === 'http500' || mode === 'badjson') { res.writeHead(mode === 'http500' ? 500 : 200, { 'Content-Type': 'text/html' }); return res.end('<p>error</p>'); }
    const blank = /name="your-name"\r\n\r\n\r\n/.test(Buffer.concat(chunks).toString('utf8')), F = (field, message) => ({ field, message });
    const r = blank ? { status: 'validation_failed', invalid_fields: [F('your-name', '必須')] } : mode === 'validation_failed' ? { status: mode, invalid_fields: [F('your-email', 'CF7 の日本語の文')] } : mode === 'other_field' ? { status: 'validation_failed', invalid_fields: [F('your-email', 'x'), F('your-tel', '画面に無い項目')] } : { status: mode === 'slow' ? 'mail_sent' : mode, invalid_fields: [] };
    setTimeout(() => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r)); }, mode === 'slow' ? 3000 : 150); }); return; }
  if (p === '/theme.css') return file(path.join(__dirname, 'wp_mock/theme.css'), res);
  if (p.startsWith(UP + 'tsk/')) return file(path.join(R, 'wp-site/tsk', path.normalize(p.slice((UP + 'tsk/').length))), res);
  if (p.startsWith(UP + '2027/01/')) return file(path.join(R, 'wp-site/media', path.basename(p)), res);
  const en = p === '/en/' || p.startsWith('/en/'), id = (en ? 'en/' : 'ja/') + (p.slice(en ? 4 : 1).replace(/\/$/, '') || 'home');
  if (!heads[id] || !p.endsWith('/')) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES['.html'] }); res.end(wpPage(id, mode));
});
const demoServer = () => serve((q, res) => { let f = path.join(R, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); file(f, res); });

/* ── ページの中を全部写し取る ── */
const snapshot = () => {
  const root = document.querySelector('.tsk-root') || document.body, out = [], name = u => u.replace(/\?.*/, '').split('/').pop().replace(/^tsk-v2-(menu-|news-)?/, '');
  const css = (e, p) => { const c = getComputedStyle(e, p), o = {}; if (p && c.content === 'none') return null; for (const k of c) if (!k.startsWith('--') && !/^(perspective-origin|transform-origin|block-size|inline-size)$/.test(k)) o[k] = c.getPropertyValue(k).replace(/url\("([^"]*)"\)/g, (m, u) => 'url(' + name(u) + ')'); return o; };
  const walk = (e, at) => {
    if (e.matches('script,style,.tk-cf7,.pum,.grecaptcha-badge')) return;
    const b = e.getBoundingClientRect(), id = at + '>' + e.tagName.toLowerCase() + [...e.classList].map(c => '.' + c.replace(/^tk-/, '')).join('');
    out.push({ id, box: [b.x, b.y + scrollY, b.width, b.height].map(v => Math.round(v * 10) / 10), css: css(e), before: css(e, '::before'), after: css(e, '::after'), img: e.tagName === 'IMG' ? name(e.currentSrc) : '', href: e.tagName === 'A' ? e.href : '' });
    if (e.tagName !== 'svg') for (const c of e.children) walk(c, id.split('>').slice(-3).join('>'));
  };
  for (const c of root.children) walk(c, '');
  const pick = (e, ks) => ks.map(k => getComputedStyle(e)[k]).join('|'), base = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'backgroundColor', 'overflowX', 'overflowY', 'scrollPaddingTop', 'scrollBehavior'];
  return { out, page: [pick(document.documentElement, base), pick(document.body, base), document.documentElement.scrollHeight, document.documentElement.scrollWidth, document.title, document.querySelector('meta[name=description]').content], text: root.innerText.replace(/\s+/g, ' ').trim() };
};
const settle = async (p, motion) => {   // 全部の章を表示し終えてから先頭に戻る
  await p.evaluate(async () => { await document.fonts.ready; for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .7) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 25)); } scrollTo({ top: 0, behavior: 'instant' }); });
  await p.waitForLoadState('networkidle'); await p.evaluate(() => Promise.all([...document.images].filter(i => i.currentSrc && i.getClientRects().length).map(i => Promise.race([i.decode().catch(() => 0), new Promise(r => setTimeout(r, 1200))])))); await p.waitForTimeout(motion ? 2500 : 500);
};
const still = async p => {   // script を切ったページでは、ページの中の時計（setTimeout）が動かないので、外から待つ
  const n = await p.evaluate(() => Math.ceil(document.documentElement.scrollHeight / innerHeight)); for (let i = 0; i <= n; i++) { await p.evaluate(i => scrollTo({ top: i * innerHeight, behavior: 'instant' }), i); await p.waitForTimeout(25); }
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
};
let differ;   // 画像の比べ方：違う画素の数
async function pixels(a, b, photos = []) {
  if (a.equals(b)) return 0;
  return differ.evaluate(async ([a, b, photos]) => { const g = async s => { const m = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(m.width, m.height), x = c.getContext('2d'); x.drawImage(m, 0, 0); return x.getImageData(0, 0, m.width, m.height); };
    const x = await g(a), y = await g(b); if (x.width !== y.width || x.height !== y.height) return -1; const W = x.width, X = x.data, Y = y.data; let n = 0;
    /* まわり3×3の平均で比べる。写真とロゴの中だけは9×9：Chromium が写真を縮める時の細かさは、開くたびに揺れるため（デモどうしでも違う） */
    const box = (i, h) => { let d = 0; for (let c = 0; c < 3; c++) { let t = 0; for (let r = -h; r <= h; r++) for (let k = -h; k <= h; k++) { const j = i + c + (r * W + k) * 4; if (j >= 0 && j < X.length) t += X[j] - Y[j]; } d += Math.abs(t) / (2 * h + 1) ** 2; } return d; };
    for (let i = 0; i < X.length; i += 4) { if (X[i] === Y[i] && X[i + 1] === Y[i + 1] && X[i + 2] === Y[i + 2]) continue; if (box(i, 1) <= 24) continue;
      const px = i / 4 % W, py = Math.floor(i / 4 / W); if (photos.some(q => px >= q[0] && py >= q[1] && px <= q[0] + q[2] && py <= q[1] + q[3]) && box(i, 4) <= 24) continue; n++; } return n; }, [a.toString('base64'), b.toString('base64'), photos]);
}
function compare(label, a, b, demo, wp) {
  if (a.out.length !== b.out.length) { const i = a.out.findIndex((e, i) => !b.out[i] || e.id !== b.out[i].id); return note(label, '要素の数', a.out.length, b.out.length, a.out[i] && a.out[i].id, b.out[i] && b.out[i].id); }
  const seen = {}; let n = 0; const add = (k, id, x, y) => { n++; (seen[k] = seen[k] || []).push(`${id} ${x} → ${y}`); };
  a.out.forEach((e, i) => { const w = b.out[i]; if (e.id !== w.id) return add('並び', e.id, '', w.id); if (e.box.some((v, k) => Math.abs(v - w.box[k]) > .5)) add('位置', e.id, e.box, w.box); if (e.img !== w.img) add('写真', e.id, e.img, w.img);
    if (e.href) { const h = /\/(assets|src)\/.*\.(webp|jpg)/.test(e.href) ? w.href.replace(/[^/]*$/, m => { const f = e.href.split('/').pop(); return m.replace(/^tsk-v2-(menu-|news-)?/, '') === f ? m : f; }) : e.href.startsWith(demo) ? wp + e.href.slice(demo.length).replace(/^\/demo/, '') : e.href; if (h !== w.href) add('リンク', e.id, h, w.href); }
    for (const k of ['css', 'before', 'after']) { if (!e[k] !== !w[k]) { add(k, e.id, !!e[k], !!w[k]); continue; } if (e[k]) for (const q in e[k]) if (e[k][q] !== w[k][q]) add(k + ' ' + q, e.id, e[k][q], w[k][q]); } });
  a.page.forEach((v, i) => { if (v !== b.page[i]) add('ページ全体 ' + i, '', v, b.page[i]); }); if (a.text !== b.text) { let i = 0; while (a.text[i] === b.text[i]) i++; add('文章', '', a.text.slice(i - 10, i + 40), b.text.slice(i - 10, i + 40)); }
  if (n) note(label, n + 'か所違う', Object.entries(seen).slice(0, 6).map(([k, v]) => `\n      ${k} ×${v.length}：${v[0].slice(0, 260)}`).join(''));
}

(async () => {
  const b = await chromium.launch(); differ = await b.newPage(); await differ.goto('about:blank');
  const [ds, demo] = await demoServer(), servers = [ds], sites = {}; if (flag('site')) { if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(SITE)) throw new Error('--site は、このパソコンの中の WordPress だけ'); MODES.splice(0, MODES.length, 'real'); sites.real = SITE; } else for (const m of MODES) { const [s, u] = await wpServer(m); servers.push(s); sites[m] = u; }
  const watch = (p, label) => { p.on('pageerror', e => note(label, 'script のエラー', e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) note(label, r.status(), r.url()); }); p.on('requestfailed', r => { if (!/ERR_ABORTED/.test((r.failure() || {}).errorText)) note(label, '読めない', r.url()); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) note(label, m.text()); }); };
  const url = (site, lang, page) => (site === demo ? demo + '/demo' : site) + (lang === 'en' ? '/en/' : '/') + (page ? page + '/' : ''), H = w => w < 700 ? 812 : w < 1000 ? 1024 : 900;
  let count = 0;
  /* 1ページずつを、同時にいくつか進める（--jobs。多すぎると動きの確認が不安定になる） */
  const jobs = []; if (!flag('skip-look')) for (const js of [true, false]) for (const w of WIDTHS) for (const lang of LANGS) for (const page of PAGES) if (js || page !== 'media') jobs.push([js, w, lang, page]);   // script なしのお問い合わせは、わざと違う（動きの確認で見る）
  const T0 = Date.now(), look = async ([js, w, lang, page], b) => {
    const ctx = await b.newContext({ viewport: { width: w, height: H(w) }, deviceScaleFactor: 1, reducedMotion: 'reduce', javaScriptEnabled: js, hasTouch: w < 1000, isMobile: w < 700 });
    const get = async (site, name) => { const p = await ctx.newPage(); watch(p, `${name} ${lang}/${page || 'top'} ${w}`); await p.goto(url(site, lang, page), { waitUntil: 'load' }); if (js) await settle(p); else await still(p); const s = await p.evaluate(snapshot), img = await p.screenshot({ fullPage: true, animations: 'disabled' }); await p.close(); return [s, img]; };
    const [ds, di] = await get(demo, 'demo');
    for (const m of MODES) { const label = `${js ? '' : 'scriptなし '}${m} ${lang}/${page || 'top'} ${w}`, [ws, wi] = await get(sites[m], m); count++; compare(label, ds, ws, demo, sites[m]);
      const photos = ds.out.filter(e => e.img && e.box[2]).map(e => e.box); let n = await pixels(di, wi, photos), d2 = di, w2 = wi, noise = 0;   // 写真の読み込みの間合いで揺れるので、違った時は両方を撮り直して確かめる。noise = デモどうしの差
      for (let i = 0; n && i < 3; i++) { const d3 = (await get(demo, 'demo'))[1]; noise = Math.max(noise, await pixels(d2, d3, photos)); d2 = d3; w2 = (await get(sites[m], m))[1]; n = await pixels(d2, w2, photos); }
      if (n) { note(label, n < 0 ? '画面の大きさが違う' : n + `画素違う（デモどうしの揺れ ${noise}）`); const f = label.replace(/[ /]/g, '-'); fs.writeFileSync(path.join(OUT, f + '-demo.png'), d2); fs.writeFileSync(path.join(OUT, f + '-wp.png'), w2); } }
    await ctx.close(); if (flag('time')) console.log(((Date.now() - T0) / 1000).toFixed(1), js, w, lang, page);
  };
  await Promise.all(Array.from({ length: Math.min(jobs.length, +arg('jobs', 5)) }, async () => {
    let own = await chromium.launch(); for (let j; (j = jobs.shift());) for (let t = 0; ; t++) try { await look(j, own); break; } catch (e) { if (t || !/crash|closed/i.test(e.message)) { note(j.join(' '), 'とまった', e.message.split('\n')[0]); break; } await own.close().catch(() => 0); own = await chromium.launch(); }
    await own.close(); }));
  if (!flag('skip-actions')) await require('./wp_check_actions.js')({ demo, sites, url, H, watch, note, pixels, OUT, chromium, jobs: +arg('jobs', 5), WIDTHS, LANGS });
  await b.close(); servers.forEach(s => s.close());
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(problems, null, 1)); console.log(problems.length ? `問題 ${problems.length} 件` : `問題なし（見た目の比較 ${count} 組）`); process.exit(problems.length ? 1 : 0);
})();
