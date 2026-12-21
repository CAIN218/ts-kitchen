// tools/ga4_head.html の確認：地域ごとに GA4 が動く・動かないを見る。Google へは送らない（通信は途中で止める）。
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const code = fs.readFileSync(path.join(__dirname, 'ga4_head.html'), 'utf8');
const ON = ['Asia/Tokyo', 'America/New_York', 'Australia/Sydney', 'Asia/Taipei', 'Asia/Seoul', 'Pacific/Auckland'];
const OFF = ['Europe/London', 'Europe/Paris', 'Europe/Zurich', 'Europe/Oslo', 'Atlantic/Reykjavik', 'Atlantic/Canary', 'Asia/Nicosia', 'Africa/Ceuta', 'UTC'];
(async () => {
  const b = await chromium.launch(); let ng = 0;
  await Promise.all([...ON.map(z => [z, true]), ...OFF.map(z => [z, false])].map(async ([z, want]) => {
    const c = await b.newContext({ timezoneId: z }), p = await c.newPage(); let hit = 0;
    await c.addCookies([{ name: '_ga', value: 'x', domain: '.example.test', path: '/' }, { name: '_ga_TEST', value: 'x', domain: '.example.test', path: '/' }, { name: 'pll_language', value: 'en', domain: '.example.test', path: '/' }]);
    await c.route('**/*', r => { const u = r.request().url(); if (/google/.test(u)) { hit++; return r.abort(); } return r.fulfill({ contentType: 'text/html', body: '<!doctype html><head>' + code + '</head><body>ok' }); });
    await p.goto('https://example.test/'); await p.waitForTimeout(300);
    const fn = await p.evaluate(() => typeof gtag), ck = (await c.cookies()).map(k => k.name).sort().join();
    const ok = want ? hit === 1 && fn === 'function' && ck.includes('_ga') : hit === 0 && fn === 'undefined' && ck === 'pll_language';
    if (!ok) ng++; console.log(ok ? 'OK' : 'NG', z, want ? '動く' : '止まる', { hit, fn, ck });
  }));
  await b.close(); console.log('NG', ng); process.exit(ng ? 1 : 0);
})();
