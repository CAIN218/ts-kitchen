// tools/ga4_head.html の確認：地域ごとに GA4 が動く・動かないを見る。Google へは送らない（通信は途中で止める）。
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, 'ga4_head.html'), 'utf8');
const ON = ['Asia/Tokyo', 'America/New_York', 'Australia/Sydney', 'Asia/Taipei', 'Asia/Seoul', 'Pacific/Auckland', 'America/Toronto', 'America/Sao_Paulo', 'Asia/Hong_Kong', 'Asia/Singapore'];
const OFF = ['Europe/London', 'Europe/Paris', 'Europe/Zurich', 'Europe/Oslo', 'Atlantic/Reykjavik', 'Atlantic/Canary', 'Asia/Nicosia', 'Africa/Ceuta', 'Atlantic/Madeira', 'Atlantic/Azores', 'Atlantic/Faroe', 'Arctic/Longyearbyen', 'Asia/Famagusta', 'Indian/Reunion', 'Indian/Mayotte', 'America/Martinique', 'America/Guadeloupe', 'America/Cayenne', 'Europe/Istanbul', 'UTC', '?', '?undefined', '?Foo/Bar', '?throw'];
(async () => {
  const b = await chromium.launch(); let ng = 0;
  await Promise.all([...ON.map(z => [z, true]), ...OFF.map(z => [z, false])].map(async ([z, want]) => {
    const fake = z[0] === '?', c = await b.newContext(fake ? {} : { timezoneId: z }), p = await c.newPage(); let hit = 0;
    // 「?」は取得できない・知らない名前・例外のまね
    if (fake) await c.addInitScript(v => { Intl.DateTimeFormat.prototype.resolvedOptions = () => { if (v === 'throw') throw new Error('x'); return { timeZone: v === 'undefined' ? undefined : v }; }; }, z.slice(1));
    await c.addCookies([{ name: '_ga', value: 'x', domain: '.example.test', path: '/' }, { name: '_ga_TEST', value: 'x', domain: '.example.test', path: '/' }, { name: 'pll_language', value: 'en', domain: '.example.test', path: '/' }]);
    await c.route('**/*', r => { const u = r.request().url(); if (/google/.test(u)) { hit++; return r.abort(); } return r.fulfill({ contentType: 'text/html', body: '<!doctype html><head>' + code + '</head><body>ok' }); });
    await p.goto('https://example.test/'); await p.waitForTimeout(300);
    const fn = await p.evaluate(() => typeof gtag), ck = (await c.cookies()).map(k => k.name).sort().join();
    const ok = want ? hit === 1 && fn === 'function' && ck === '_ga,_ga_TEST,pll_language' : hit === 0 && fn === 'undefined' && ck === 'pll_language';
    if (!ok) ng++; console.log(ok ? 'OK' : 'NG', z, want ? '動く' : '止まる', { hit, fn, ck });
  }));
  await b.close(); console.log('NG', ng); process.exit(ng ? 1 : 0);
})();
