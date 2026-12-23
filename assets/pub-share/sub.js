/* assets/speed.js */
/* 公開用だけ（tools/build_public.py が先頭に入れる） */
(function(){
  var d=document,r=d.documentElement,ev=['pointerdown','touchstart','wheel','keydown','scroll'];
  /* 1) speed.css で後回しにした章の配置。最初の表示が終わったら、操作がなくても手の空いた時に1章ずつ済ませる
        （読み上げソフトやページ内検索に、下の章も渡すため。待たせたままにしない）。操作があればすぐ始める。
        ページ内リンク・Tab・End・検索・印刷の時は、行き先がずれないよう先に全部済ませる */
  function parts(){return [].slice.call(d.querySelectorAll('main>:nth-child(n+4),footer'))}
  function all(){if(!r.classList.contains('cv-later'))return;r.classList.remove('cv-later');parts().forEach(function(e){e.style.contentVisibility=''})}
  var idle=window.requestIdleCallback?function(f){return requestIdleCallback(f,{timeout:300})}:function(f){return setTimeout(f,60)},begun=false;
  function begin(){if(begun)return;begun=true;ev.forEach(function(n){removeEventListener(n,begin,true)});var q=parts();
    (function next(){if(!r.classList.contains('cv-later'))return;var e=q.shift();if(!e){all();return}e.style.contentVisibility='visible';idle(next)})()}
  if(r.classList.contains('cv-later')){
    ev.forEach(function(n){addEventListener(n,begin,{capture:true,passive:true})});
    if(d.readyState==='complete')setTimeout(begin,600);else addEventListener('load',function(){setTimeout(begin,600)});
    d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="#"]');if(a&&a.pathname===location.pathname)all()},true);
    d.addEventListener('keydown',function(e){if(e.key==='Tab'||e.key==='End'||((e.ctrlKey||e.metaKey)&&e.key==='f'))all()},true);
    ['hashchange','popstate','beforeprint'].forEach(function(n){addEventListener(n,all)});
  }
  /* 2) スライドの写真：2枚目からは、スライドが画面に近づいてから読む（data-src → src）。warm-c.js が作る複製も一緒に */
  var car=d.querySelector('.wc-car.strip');
  function pics(){[].forEach.call(car.querySelectorAll('img[data-src]'),function(i){i.sizes=i.getAttribute('data-sizes');i.srcset=i.getAttribute('data-srcset');i.src=i.getAttribute('data-src');i.removeAttribute('data-src')})}
  if(car)addEventListener('beforeprint',pics);
  if(car){if(!('IntersectionObserver' in window))pics();
    else{var io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting})){io.disconnect();pics()}},{rootMargin:'500px 0px'});io.observe(car)}}
  /* 3) このページの文字の一覧に無い文字のための予備フォント。最初の表示を止めないよう、読み込みが終わってから、まとめた CSS より前に差し込む */
  addEventListener('load',function(){(d.fonts&&d.fonts.ready||Promise.resolve()).then(function(){var c=d.querySelector('link[href*="assets/pub-share/"]');if(!c)return;
    var l=d.createElement('link');l.rel='stylesheet';l.href=c.href.replace(/sub\.css.*$/,'fonts-rest.css?v=2525605fd8');c.parentNode.insertBefore(l,c)})});
})();
;/* src/script.js */
(function(){
  var root=document.documentElement;
  var RSV={ja:'https://www.tablecheck.com/ja/glutenfree/reserve/landing?require_venue=true',
           en:'https://www.tablecheck.com/en/glutenfree/reserve/landing?require_venue=true'};
  /* 日本語ページ・英語ページが別URLのとき（data-lang-fixed）は、URLの言語を使う。ブラウザの言語や保存した言語では切り替えない */
  var fixed=root.getAttribute('data-lang-fixed');
  function setLang(l){
    root.setAttribute('data-lang',l); root.lang=l;
    document.querySelectorAll('a.rsv').forEach(function(a){a.href=RSV[l]});
    document.dispatchEvent(new CustomEvent('langchange',{detail:l}));
    if(!fixed)try{localStorage.setItem('tsk-lang',l)}catch(e){}
  }
  var saved=null; try{saved=localStorage.getItem('tsk-lang')}catch(e){}
  var q=new URLSearchParams(location.search).get('lang');
  setLang(fixed||q||saved||((navigator.language||'ja').toLowerCase().indexOf('ja')===0?'ja':'en'));
  document.querySelectorAll('[data-lang-toggle]').forEach(function(b){b.addEventListener('click',function(){setLang(root.getAttribute('data-lang')==='ja'?'en':'ja')})});
  var tabs=document.querySelectorAll('.store-tabs button'),cards=document.querySelectorAll('.cards .card');
  tabs.forEach(function(t){t.addEventListener('click',function(){var i=+t.dataset.i;
    tabs.forEach(function(x,j){x.setAttribute('aria-selected',j===i)});
    cards.forEach(function(c,j){c.classList.toggle('on',j===i)});});});
  var btn=document.getElementById('menuBtn'),dr=document.getElementById('drawer');
  btn.addEventListener('click',function(){var o=dr.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
  dr.addEventListener('click',function(e){if(e.target.closest('a')){dr.classList.remove('open');btn.setAttribute('aria-expanded','false')}});
})();
;/* assets/renew.js */
/* リニューアル（renew）の追加スクリプト。script.js の後に読み込む。動きは最小限。 */
(function(){
  var d=document;
  /* ヘッダー：スクロールで少しコンパクトに */
  var hd=d.querySelector('.hd'),tk=false;
  function upd(){tk=false;if(hd)hd.classList.toggle('scrolled',scrollY>40)}
  addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});upd();
  /* いま見ているページを支援技術にも伝える */
  d.querySelectorAll('.nav a.on,.drawer>a.on').forEach(function(a){a.setAttribute('aria-current','page')});
  /* メニュー（ドロワー）：Escで閉じる */
  var btn=d.getElementById('menuBtn'),dr=d.getElementById('drawer');
  if(btn&&dr){
    d.addEventListener('keydown',function(e){if(e.key==='Escape'&&dr.classList.contains('open')){dr.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.focus()}});
  }
  /* タブ：矢印キーで移動できる（店舗・メニューの店舗） */
  function tablist(el){
    if(!el)return;el.setAttribute('role','tablist');
    el.querySelectorAll('button').forEach(function(b){b.setAttribute('role','tab')});
    el.addEventListener('keydown',function(e){
      var k=e.key;if(k!=='ArrowRight'&&k!=='ArrowLeft'&&k!=='Home'&&k!=='End')return;
      var bs=[].slice.call(el.querySelectorAll('button')),i=bs.indexOf(d.activeElement);if(i<0)return;
      var n=k==='Home'?0:k==='End'?bs.length-1:(i+(k==='ArrowRight'?1:bs.length-1))%bs.length;
      bs[n].focus();bs[n].click();e.preventDefault();
    });
  }
  tablist(d.querySelector('.store-tabs'));tablist(d.querySelector('.menu-stores'));
  /* メニュー画像が切り替わるとき、やわらかく差し替える */
  var mv=d.querySelector('.menu-view');
  if(mv)d.querySelectorAll('.menu-stores,.menu-cats').forEach(function(g){g.addEventListener('click',function(e){if(!e.target.closest('button'))return;setTimeout(function(){mv.classList.remove('sw');void mv.offsetWidth;mv.classList.add('sw')},0)})});
  /* 画像拡大：開いたら閉じるボタンへ、閉じたら元の位置へ */
  var lb=d.getElementById('lightbox'),link=d.getElementById('menuLink');
  if(lb&&window.MutationObserver){
    new MutationObserver(function(){
      var cb=lb.querySelector('.lb-close');
      if(!lb.hidden){lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label','メニュー画像 / Menu image');if(cb)cb.focus()}
      else if(link)link.focus();
    }).observe(lb,{attributes:true,attributeFilter:['hidden']});
  }
})();
;/* assets/renew2.js */
/* RENEW 第2次の追加スクリプト。renew/renew.js の後に読み込む。動きは「動きを減らす」設定のときは付けない。 */
(function(){
  var d=document,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 店舗・メニューのタブ：オレンジの線が選択位置へ滑らかに動く */
  function tabInd(el){
    if(!el)return;var ind=d.createElement('span');ind.className='tab-ind';el.appendChild(ind);
    function place(anim){var b=el.querySelector('[aria-selected=true]');if(!b||!b.offsetWidth)return;
      ind.classList.toggle('on',!!anim);ind.style.width=b.offsetWidth+'px';ind.style.transform='translateX('+b.offsetLeft+'px)'}
    el.addEventListener('click',function(){requestAnimationFrame(function(){place(true)})});
    addEventListener('resize',function(){place(false)});
    d.addEventListener('langchange',function(){setTimeout(function(){place(false)},0)});
    if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){place(false)});
    place(false);
  }
  tabInd(d.querySelector('.store-tabs'));tabInd(d.querySelector('.menu-stores'));
  /* スクロール表示：まとまり（セクション・写真・一覧）ごとに、一度だけ */
  if(reduce||!('IntersectionObserver' in window))return;
  var SEL=['main section .wrap > h2','main section .wrap > .lead','.about > img','.about .lead','.points','.store-tabs','.cards','.policy',
    '.cater .tx','.flyer','.shopbox .ph','.shopbox .tx','.ig','.badges','.profile > *','.philosophy .wrap > *','.nums > div','.cv-box',
    '.biz > div','.timeline li','.media > *','.sec-in > *','.svc-row','.dl-grid > div','.steps li','.only-text','.quote.big',
    '.menu-sec .wrap > *','.contact .narrow > *'];
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1,rootMargin:'0px 0px -6% 0px'});
  var seen=new Set(),count=new Map();
  d.querySelectorAll(SEL.join(',')).forEach(function(el){
    if(seen.has(el)||el.closest('.page-hero,.hero'))return;seen.add(el);
    /* 親の中での順番で、少しずつ時間差をつける（最大4つ目まで） */
    var p=el.parentElement,n=count.get(p)||0;count.set(p,n+1);
    el.setAttribute('data-rv','');el.style.setProperty('--d',Math.min(n,3)*90+'ms');io.observe(el);
  });
})();
;/* assets/renew4.js */
/* RENEW 第4次の追加スクリプト。renew/renew.js → renew2/renew2.js の後に読み込む。 */
(function(){
  var d=document,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 画像の拡大（メニューのライトボックス）：もう一度タップで等倍／拡大を切り替え */
  var lb=d.getElementById('lightbox'),img=d.getElementById('lbImg');
  if(lb&&img){
    img.addEventListener('click',function(e){e.stopPropagation();lb.classList.toggle('zoom')});
    new MutationObserver(function(){if(lb.hidden)lb.classList.remove('zoom')}).observe(lb,{attributes:true,attributeFilter:['hidden']});
  }
  /* 追加したまとまりの、スクロール表示（一度だけ） */
  if(reduce||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1,rootMargin:'0px 0px -6% 0px'});
  d.querySelectorAll('.about-ph,.cater-vis').forEach(function(el){
    if(el.hasAttribute('data-rv'))return;el.setAttribute('data-rv','');io.observe(el)});
  /* 会社の沿革：上から順に点がともる */
  d.querySelectorAll('.timeline li').forEach(function(li,i){li.style.setProperty('--d',Math.min(i%4,3)*90+'ms')});
})();
;/* assets/renew5.js */
/* RENEW 第5次の追加スクリプト。renew4.js の後に読み込む。動きは「動きを減らす」設定のときは付けない。 */
(function(){
  var d=document;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  /* 書籍・引用・重要な言葉：下からふわっと（一度だけ） */
  d.querySelectorAll('.book-card,.quote,.only-text,.cons-hero .free-note').forEach(function(el){
    if(el.hasAttribute('data-rv')||el.closest('.page-hero,.hero'))return;el.setAttribute('data-rv','');io.observe(el)});
  /* 3つの実績数値・3つのサービス：左から順に（時間差） */
  d.querySelectorAll('.nums3>div').forEach(function(el,i){el.style.setProperty('--d',i*120+'ms')});
  d.querySelectorAll('#services .svc-row').forEach(function(el,i){el.style.setProperty('--d',i*130+'ms')});
})();
;/* assets/renew6.js */
/* RENEW 第6次の追加スクリプト。renew5.js の後に読み込む。 */
(function(){
  var d=document,lb=d.getElementById('lightbox'),link=d.getElementById('menuLink');
  /* メニュー画像の拡大：押した位置を中心に円形に開く／閉じる */
  if(lb&&link){
    link.addEventListener('click',function(e){
      var x=e.clientX||innerWidth/2,y=e.clientY||innerHeight/2;
      lb.style.setProperty('--cx',x+'px');lb.style.setProperty('--cy',y+'px');
    },true);
  }
  /* コンサルの流れ：リングを左から順に描く */
  d.querySelectorAll('.steps li').forEach(function(li,i){li.style.setProperty('--d',i*160+'ms')});
})();
;/* assets/renew14.js */
/* RENEW 第10次（renew9.js をもとに、画面幅が変わったときだけ測り直すよう変更）
   RENEW 第9次：スマホの固定ボタン（renew8.js の置き換え）。renew6.js の後に読み込む。
   スマホでは右下の固定ボタンだけを常設の案内にする（ページ内の予約・無料相談ボタンは CSS で隠す）。
   メニュー末尾の予約ボタン・フッター・フォームが画面に入る少し手前で固定ボタンを引っ込め、2つの予約ボタンが同時に見えないようにする。 */
(function(){
  var d=document,r=d.documentElement,page=d.body.getAttribute('data-page');
  /* コンサル：ページ内の「無料相談」ボタン（既存の文言そのまま）を、スマホでは画面下に固定表示 */
  if(page==='consulting'){var src=d.querySelector('.hd-consult');if(src){var c=src.cloneNode(true);c.className='btn cta-float';d.body.appendChild(c)}}
  /* ファーストビューを過ぎたら表示し、フッター・お問い合わせ・予約の案内が見えている間は隠す */
  /* スマホでは最初から表示（ページ内の予約ボタンを隠すため）。PCでは従来どおりファーストビューを過ぎてから */
  var sp=matchMedia('(max-width:640px)');
  var top=d.querySelector('.hero,.page-hero'),stops=d.querySelectorAll('footer,#contact,.menu-actions'),past=sp.matches,blocked=0;
  /* 入力中（キーボード表示中）は固定ボタンを引っ込める */
  d.addEventListener('focusin',function(e){if(e.target.matches('input,textarea,select'))r.classList.add('typing')});
  d.addEventListener('focusout',function(e){if(e.target.matches('input,textarea,select'))r.classList.remove('typing')});
  function upd(){r.classList.toggle('fab-on',past&&blocked===0)}
  if(!('IntersectionObserver' in window)){r.classList.add('fab-on');return}
  if(top)new IntersectionObserver(function(es){past=sp.matches||!es[0].isIntersecting;upd()},{threshold:0}).observe(top);
  var vis=new Set();var io=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?vis.add(e.target):vis.delete(e.target)});blocked=vis.size;upd()},{threshold:0,rootMargin:'0px 0px 240px 0px'});
  stops.forEach(function(s){io.observe(s)});
})();

/* ───────── 沿革：HTMLの並び（2017→2026）どおりに、上から一度だけ表示する ───────── */
(function(){
  var d=document,tl=d.querySelector('.timeline');if(!tl)return;
  var lis=[].slice.call(tl.children),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 個別の表示（renew2.js）を外し、年表全体をひとつの流れとして扱う */
  lis.forEach(function(li,i){li.removeAttribute('data-rv');li.classList.remove('in');li.style.setProperty('--i',i)});
  /* 線の始点：各年のマーカーの中心（言語・画面幅で変わるので測る） */
  function mark(){lis.forEach(function(li){var t=li.querySelector('time');if(!t)return;
    var fs=parseFloat(getComputedStyle(t).fontSize),m=parseFloat(getComputedStyle(t,'::before').height)||11;
    li.style.setProperty('--mk',(t.getBoundingClientRect().top-li.getBoundingClientRect().top+fs*.62+m/2)+'px')})}
  mark();var mw=innerWidth;addEventListener('resize',function(){if(innerWidth!==mw){mw=innerWidth;mark()}});/* スマホのアドレスバー出入り（高さだけの変化）では測り直さない */d.addEventListener('langchange',function(){setTimeout(mark,0)});if(d.fonts&&d.fonts.ready)d.fonts.ready.then(mark);
  tl.classList.add('tl-line');
  if(reduce||!('IntersectionObserver' in window)){tl.classList.add('tl-done');return}
  tl.classList.add('tl-wait');
  var io=new IntersectionObserver(function(es){var e=es[0];
    /* 画面に入った時、またはすでに通り過ぎていた時（高速スクロール・途中から再読込）に、まとめて開始 */
    if(e.isIntersecting||e.boundingClientRect.top<0){tl.classList.add('tl-go');io.disconnect();
      setTimeout(function(){tl.classList.add('tl-done')},lis.length*240+1200)}
  },{threshold:0,rootMargin:'0px 0px -12% 0px'});
  io.observe(tl);
})();

/* ───────── 日本語・英語の切り替えで、ボタン・ナビ・見出しの位置が動かないようにする ───────── */
(function(){
  var d=document,r=d.documentElement;
  /* 幅と高さを、両方の言語の大きいほうに揃える操作部品 */
  var CTRL=['.hd .nav a','.hd .lang','.hd-rsv','.drawer-foot .btn','.fab','.cta-float','.hero .row .btn','.cons-cta .btn',
    '.store-tabs button','.menu-stores button','.menu-actions .btn','.cater .row .btn','.cf7 button.btn'];
  /* 高さだけを揃える、ファーストビューの文章（左上の位置は変えない） */
  var TEXT=['.hero-in h1','.hero-in .hero-sub','.hero-in .sub','.page-hero h1','.page-hero .wrap > p'];
  function slots(sel){var els=[].slice.call(d.querySelectorAll(sel));
    if(els.length&&els.every(function(e){return e.hasAttribute('lang')}))return [els];/* 日英が別の要素のとき（トップの見出し）はひと組 */
    return els.map(function(e){return [e]})}
  /* 改善版（data-fb）は日本語と英語が別のページで、その場で切り替わらないので、測ってそろえる必要がない（表示のたびに測ると遅く、見出しの下に余白が残ることもあった） */
  if(r.hasAttribute('data-fb')&&r.hasAttribute('data-lang-fixed')){r.classList.add('lang-stable');return}
  function run(){
    var all=[],cur=r.getAttribute('data-lang')||'ja',oth=cur==='ja'?'en':'ja';
    CTRL.forEach(function(s){slots(s).forEach(function(g){all.push({g:g,w:1})})});
    /* スマホでは見出し・説明文の高さは揃えない（言語ごとの自然な折り返しを優先し、余計な空白を作らない） */
    if(!matchMedia('(max-width:640px)').matches)TEXT.forEach(function(s){slots(s).forEach(function(g){all.push({g:g,w:0})})});
    TEXT.forEach(function(s){d.querySelectorAll(s).forEach(function(e){e.style.minHeight=''})});
    all.forEach(function(o){o.g.forEach(function(e){e.style.minWidth='';e.style.minHeight=''})});
    function measure(){all.forEach(function(o){o.g.forEach(function(e){if(!e.getClientRects().length)return;var b=e.getBoundingClientRect();
      o.W=Math.max(o.W||0,b.width);o.H=Math.max(o.H||0,b.height)})})}
    measure();r.setAttribute('data-lang',oth);measure();r.setAttribute('data-lang',cur);
    all.forEach(function(o){o.g.forEach(function(e){
      /* 親の幅を超える場合は親の幅まで（スマホで画面からはみ出さない） */
      if(o.w&&o.W){var pa=e.parentElement,cs=getComputedStyle(pa),lim=pa.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);e.style.minWidth=Math.ceil(Math.min(o.W,lim>0?lim:o.W))+'px'}if(o.H)e.style.minHeight=Math.ceil(o.H)+'px'})});
    r.classList.add('lang-stable');
  }
  var t;function later(){clearTimeout(t);t=setTimeout(run,120)}
  /* 幅が変わったときだけ測り直す（スマホでスクロール中にアドレスバーが出入りして高さが変わるたびに、ボタンの幅を一旦外して測り直すと表示が揺れるため） */
  var lw=innerWidth;run();addEventListener('resize',function(){if(innerWidth!==lw){lw=innerWidth;later()}});if(d.fonts&&d.fonts.ready)d.fonts.ready.then(run);
  d.addEventListener('langchange',later);
})();
;/* assets/warm-c.js */
/* 案C 用の小さなJS（3回目・4回目）
   - 差し色は 3（金茶）で固定。切り替えの UI はなくした（plan 12）
   - ヘッダーの高さを --hd-h に入れる（固定のドロワーと FV の高さに使う）
   - 固定予約ボタンの出し入れを1つにまとめる（html に wc-fab。4回目）
   - 背景色と FV のデモの切り替え（4回目）
   - ドロワーにヘッダーと同じ SNS を写す。開いている間は幕（.wc-scrim）と inert（3回目の批評・QA）
   - お問い合わせ：?type=catering などで「お問い合わせの種類」を選んだ状態にする（plan 13） */
(function(){
  var d=document,r=d.documentElement;
  r.setAttribute('data-acc','3');

  /* 日付で替わる表示：data-from はその日から出し、data-until はその日になったら消す（日本時間の0時。原宿店の通し営業 2027-01-01） */
  var now=Date.now();
  [].forEach.call(d.querySelectorAll('#stores [data-from],#stores [data-until]'),function(e){
    var f=e.getAttribute('data-from'),started=now>=Date.parse((f||e.getAttribute('data-until'))+'T00:00:00+09:00');
    if(f){if(started)e.hidden=false;else e.remove()}else if(started)e.remove();
  });

  /* ヘッダーの高さ（スクロールで低くなるので ResizeObserver で追う） */
  var hd=d.querySelector('.hd-in')||d.querySelector('.hd');
  function setH(){if(hd)r.style.setProperty('--hd-h',Math.round(hd.getBoundingClientRect().height)+'px')}
  setH();if(hd&&'ResizeObserver' in window)new ResizeObserver(setH).observe(hd);else addEventListener('resize',setH);

  /* 固定ボタン（.fab／コンサルは .cta-float）の出し入れ（4回目）：renew14 の fab-on・warm.js の warm-stop・前の warm-c-stop・メニューのスクロール連動アニメの4つをやめ、
     ここだけで html に wc-fab を付け外しする（CSS は opacity と transform の 200ms。display は切り替えない）。
     - 出す：TOP はヒーローを過ぎたら、ほかのページは最初の画面（画面の高さの半分）を過ぎたら
     - 隠す：TOP は #stores・商品のボタン・フッターが見えている間。ほかのページは、そのページの予約ボタン・フォーム・卸売のボタンとフッターが見えている間
     - 境目で行ったり来たりしないよう、同じ判定が 120ms 続いたときだけ切り替える */
  var page=d.body.getAttribute('data-page'),fab=d.querySelector('body>.fab,body>.cta-float');
  if(fab){
    var isTop=page==='index',hero=d.querySelector('.hero'),
        stops=[].slice.call(d.querySelectorAll(isTop?'#stores,.shop-act,footer':'.menu-actions,.pd-ws-btn,#contact,.cons-hero .cons-cta,footer'));
    var on=false,timer=0,raf=0;
    function want(){
      var vh=window.innerHeight,past=isTop&&hero?hero.getBoundingClientRect().bottom<=0:window.scrollY>vh*.5;
      if(!past)return false;
      for(var i=0;i<stops.length;i++){var b=stops[i].getBoundingClientRect();if(b.top<vh&&b.bottom>0)return false}
      return true;
    }
    function commit(){timer=0;var w=want();if(w!==on){on=w;r.classList.toggle('wc-fab',on)}}
    function check(){raf=0;var w=want();if(w===on){if(timer){clearTimeout(timer);timer=0}return}if(!timer)timer=setTimeout(commit,120)}
    function onScroll(){if(!raf)raf=requestAnimationFrame(check)}
    addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
    on=want();r.classList.toggle('wc-fab',on);
  }

  /* ドロワーが開いている間、裏のページを止める（位置は動かさない。CSS の overflow:hidden に加えて、iPhone 用に、メニューの外と、メニューが端まで来た時の指の動きを止める） */
  /* 開いている間は、下に半透明の紺の幕（タップで閉じる）を出し、main・footer・固定ボタンを inert にして Tab が裏へ抜けないようにする */
  var dr=d.getElementById('drawer'),mb=d.getElementById('menuBtn'),sc=null,ty=0;
  function behind(on){[].forEach.call(d.querySelectorAll('body>main,body>footer,body>.fab,body>.cta-float,body>.awards-band,body>section,.hd .logo,.hd .nav,.hd .tools>*:not(.menu-btn)'),function(el){on?el.setAttribute('inert',''):el.removeAttribute('inert')})}
  if(dr&&mb){sc=d.createElement('div');sc.className='wc-scrim';sc.setAttribute('aria-hidden','true');(d.querySelector('.hd')||d.body).appendChild(sc); /* ヘッダーごと暗くするので、ヘッダーの中に置く */
    sc.addEventListener('click',function(){if(dr.classList.contains('open')){dr.classList.remove('open');mb.setAttribute('aria-expanded','false');mb.focus({preventScroll:true})}})}
  function tstart(e){if(e.touches.length===1)ty=e.touches[0].clientY}
  function tmove(e){
    if(e.touches.length>1)return; /* 2本指の拡大は止めない */
    var s=e.target.closest&&e.target.closest('.drawer')?dr:null,yy=e.touches[0].clientY,dy=yy-ty;ty=yy;
    if(e.cancelable&&(!s||s.scrollHeight<=s.clientHeight||(dy>0&&s.scrollTop<=0)||(dy<0&&s.scrollTop+s.clientHeight>=s.scrollHeight-1)))e.preventDefault();
  }
  if(dr&&'MutationObserver' in window){
    new MutationObserver(function(){
      var open=dr.classList.contains('open'),locked=r.classList.contains('warm-c-lock');
      if(open&&!locked){r.classList.add('warm-c-lock');behind(true);d.addEventListener('touchstart',tstart,{passive:true});d.addEventListener('touchmove',tmove,{passive:false})}
      else if(!open&&locked){behind(false);r.classList.remove('warm-c-lock');d.removeEventListener('touchstart',tstart);d.removeEventListener('touchmove',tmove)}
    }).observe(dr,{attributes:true,attributeFilter:['class']});
  }

  /* 開いたまま PC の幅になったら閉じる（タブレットの回転など。閉じないと裏が操作できないまま残る） */
  if(dr&&mb&&window.matchMedia){var wide=matchMedia('(max-width:1100px)'),shut=function(e){if(!e.matches&&dr.classList.contains('open')){dr.classList.remove('open');mb.setAttribute('aria-expanded','false')}};wide.addEventListener?wide.addEventListener('change',shut):wide.addListener(shut)}

  /* ドロワーにも SNS（リンク先・ラベルは同じ） */
  var f=d.querySelector('.drawer-foot');
  if(f)[].forEach.call(d.querySelectorAll('.hd .tools .sns'),function(a){f.appendChild(a.cloneNode(true))});

  /* 英語の H1：固定の改行を空白に置き換え、text-wrap:balance で均す（1 語だけの行と、語のくっつきを防ぐ。文言は同じ） */
  if((r.getAttribute('lang')||'').indexOf('en')===0){var h1=d.querySelector('.hero-in h1');if(h1)[].forEach.call(h1.querySelectorAll('br'),function(b){b.parentNode.insertBefore(d.createTextNode(' '),b);b.className='en-br'})}
  /* ↑ 7回目：br は消さずに空白を前に足し、CSS で隠す（.en-br）。FV4・5 の PC だけ、元の改行（2行）を見せる */

  /* デモ用の切り替え（4回目。7回目に 4〜6 へ入れ替え。旧1〜3 は ?fv=1〜3 で開ける）：背景色（html[data-bg]）と FV（html[data-fv]、トップだけ）。フッター最下部に置き、選んだものは localStorage に残す。
     最初の値は <head> の小さなスクリプトが ?bg= ?fv= と localStorage から決めている */
  var ft=d.querySelector('footer'),en=(r.getAttribute('lang')||'').indexOf('en')===0;
  function sw(label,key,attr,opts,def){
    var p=d.createElement('p');p.className='acc-switch';p.appendChild(d.createTextNode(label));
    var cur=r.getAttribute(attr)||def;
    opts.forEach(function(o,i){
      if(i)p.appendChild(d.createTextNode(' / '));
      var b=d.createElement('button');b.type='button';b.textContent=o[1];b.setAttribute('aria-pressed',String(o[0]===cur));
      b.addEventListener('click',function(){
        if(o[0]===def&&attr!=='data-fv')r.removeAttribute(attr);else r.setAttribute(attr,o[0]);
        try{localStorage.setItem(key,o[0])}catch(e){}
        [].forEach.call(p.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',String(x===b))});
        dispatchEvent(new Event('scroll'));
      });
      p.appendChild(b);
    });
    ft.appendChild(p);
  }
  if(ft){
    /* FV は「全画面の写真からふわっと」に決定したので、切り替えはやめた（yuga 2026-11-25） */
    /* 背景色の切り替えは、B 玄米に決まったのでやめた（yuga 2026-11-25） */
  }

  /* お問い合わせの種類：URL の ?type= で選ぶ */
  var m=/[?&]type=([a-z]+)/.exec(location.search),sel=d.querySelector('.cf7 select[name=type]');
  if(m&&sel){[].forEach.call(sel.options,function(o){if(o.value===m[1])sel.value=m[1]})}
})();
/* 13回目：お問い合わせを3段階に（入力 → 確認 → 送信・完了）。デモなので、どこにも送らない。本番は Contact Form 7 の確認画面のしくみに置き換える */
(function(){
  var d=document,f=d.querySelector('form.cf7.wc3');if(!f)return;
  var en=(d.documentElement.getAttribute('lang')||'').indexOf('en')===0,L=function(j,e){return en?e:j};
  var body=f.parentNode,steps=d.querySelectorAll('.wc-steps li'),sec=f.closest('section')||body;
  function step(n){[].forEach.call(steps,function(li){var k=+li.getAttribute('data-s');li.classList.toggle('done',k<n);if(k===n)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current')});
    body.setAttribute('data-step',n);var top=sec.getBoundingClientRect().top+window.scrollY-(parseInt(getComputedStyle(d.documentElement).getPropertyValue('--hd-h'))||64)-8;
    if(window.scrollY>top)window.scrollTo({top:top,behavior:'smooth'})}
  function clear(){[].forEach.call(f.querySelectorAll('.wpcf7-not-valid-tip,.wpcf7-response-output'),function(t){t.remove()});[].forEach.call(f.querySelectorAll('.not-valid'),function(i){i.classList.remove('not-valid');i.removeAttribute('aria-invalid')})}
  function tip(el,msg){var t=d.createElement('span');t.className='wpcf7-not-valid-tip';t.setAttribute('role','alert');t.textContent=msg;(el.closest('label')||el.parentNode).appendChild(t);el.classList.add('not-valid');el.setAttribute('aria-invalid','true')}
  f.addEventListener('input',function(e){var l=e.target.closest('label');if(l){var x=l.querySelector('.wpcf7-not-valid-tip');if(x)x.remove();e.target.classList.remove('not-valid');e.target.removeAttribute('aria-invalid')}});
  f.addEventListener('change',function(e){f.dispatchEvent(new Event('input'));var l=e.target.closest('label');if(l){var x=l.querySelector('.wpcf7-not-valid-tip');if(x)x.remove();e.target.classList.remove('not-valid')}});
  function rows(){var out=[];[].forEach.call(f.querySelectorAll('p>label'),function(l){var el=l.querySelector('select,input:not([type=checkbox]),textarea');if(!el)return;var name=l.querySelector('span').textContent;
    var v=el.tagName==='SELECT'?(el.value?el.options[el.selectedIndex].text:''):el.value.trim();out.push([name,v])});return out}
  f.querySelector('.wc3-next').addEventListener('click',function(){
    clear();var bad=[];
    [].forEach.call(f.querySelectorAll('p>label'),function(l){var el=l.querySelector('select,input:not([type=checkbox]),textarea');if(!el)return;var req=!!l.querySelector('em');
      if(el.tagName==='SELECT'){if(!el.value){tip(el,L('お問い合わせの種類を選んでください。','Please choose a type of inquiry.'));bad.push(el)}}
      else if(req&&!el.value.trim()){tip(el,L('この項目は必須です。','This field is required.'));bad.push(el)}
      else if(el.type==='email'&&el.value&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value)){tip(el,L('メールアドレスの形式をご確認ください。','Please check the email address.'));bad.push(el)}});
    var cb=f.querySelector('input[type=checkbox]');if(cb&&!cb.checked){tip(cb,L('同意が必要です。','Consent is required.'));bad.push(cb)}
    if(bad.length){var o=d.createElement('div');o.className='wpcf7-response-output ng';o.setAttribute('role','alert');o.textContent=L('入力内容をご確認ください。','Please check the highlighted fields.');this.parentNode.appendChild(o);bad[0].focus();return}
    var c=body.querySelector('.wc3-confirm');if(c)c.remove();c=d.createElement('div');c.className='wc3-confirm';
    var h='<h2 tabindex="-1">'+L('入力内容の確認','Review your message')+'</h2><p class="wc3-lead">'+L('以下の内容でよろしければ「送信する」を押してください。','If everything looks right, press “Send”.')+'</p><dl>';
    rows().forEach(function(r){var v=r[1]?r[1].replace(/[&<>"]/g,function(m){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]}):'<span class="none">'+L('（未入力）','(not provided)')+'</span>';h+='<dt>'+r[0]+'</dt><dd>'+v+'</dd>'});
    h+='<dt>'+L('プライバシーポリシー','Privacy Policy')+'</dt><dd>'+L('同意する','Agreed')+'</dd></dl><p class="wc3-acts"><button type="button" class="btn line wc3-back">'+L('入力画面に戻る','Back to edit')+'</button><button type="button" class="btn wc3-send">'+L('送信する','Send')+'</button></p>';
    c.innerHTML=h;body.appendChild(c);step(2);c.querySelector('h2').focus({preventScroll:true});
    c.querySelector('.wc3-back').addEventListener('click',function(){c.remove();step(1);f.querySelector('.wc3-next').focus({preventScroll:true})});
    c.querySelector('.wc3-send').addEventListener('click',function(){var b=this;b.disabled=true;b.classList.add('sending');b.firstChild&&(b.textContent=L('送信中…','Sending…'));
      setTimeout(function(){c.remove();f.reset();var dn=d.createElement('div');dn.className='wc3-done';
        dn.innerHTML='<h2 tabindex="-1">'+L('送信が完了しました','Your message has been sent')+'</h2><p>'+L('お問い合わせありがとうございます。内容を確認のうえ、ご連絡いたします。','Thank you for contacting us. We will get back to you after reviewing your message.')+'</p><p class="wc3-demo">'+L('※ これはデモです。実際には送信されていません。','* This is a demo. Nothing was actually sent.')+'</p>';
        body.appendChild(dn);step(3);dn.querySelector('h2').focus({preventScroll:true})},900)})
  });
})();
/* 13回目：FV の帯とヘッダーは、写真の表示と文字の読み込みが済んでから動かす（途中で読み込みが重なると、がくっと止まるため）。最大 1.2 秒待つ */
(function(){var r=document.documentElement;if(r.getAttribute('data-fv')!=='8'||!document.querySelector('.fv8-panel')){r.classList.remove('fv-wait');return} /* fv-wait は head で付けてある。ここで付け直すと、読み込みが遅い時に動き出した写真がまた止まる */
  var done=false,go=function(){if(done)return;done=true;requestAnimationFrame(function(){r.classList.remove('fv-wait')})};
  var im=document.querySelector('.fvx-band img'),ps=[];if(im&&im.decode)ps.push(im.decode().catch(function(){}));if(document.fonts&&document.fonts.ready)ps.push(document.fonts.ready);
  Promise.all(ps).then(go);setTimeout(go,1200);
  var pn=document.querySelector('.fv8-panel');pn.addEventListener('animationend',function(e){if(e.target===pn)r.classList.add('fv-done')});
  /* 2026-12-21（yuga「ちょっと動かしたらアニメーションが終わって、ご予約や上のタブを出してほしい」）：
     スクロール・スワイプ・ホイール・キー操作があったら、待ち時間を飛ばして帯とヘッダーをすぐ（約0.4秒で）出す。スクロールは止めない。
     写真の拡大は速めない（急に縮んで「がくん」と見えるため）。帯とヘッダーだけ2倍の速さにする */
  var ev=['scroll','wheel','touchmove','keydown'],hurry=function(){
    ev.forEach(function(n){removeEventListener(n,hurry)});done=true;r.classList.remove('fv-wait');
    if(!document.getAnimations)return;
    document.getAnimations().forEach(function(a){if(!/^wc-fv8-(up|down|rise)$/.test(a.animationName||'')||a.playState==='finished')return;
      var t=a.effect.getTiming();if((a.currentTime||0)<t.delay)a.currentTime=t.delay;if(a.updatePlaybackRate)a.updatePlaybackRate(2)})};
  ev.forEach(function(n){addEventListener(n,hurry,{passive:true})})})();

/* 16回目（yuga 2026-11-25「受賞歴のアニメーションの線がない」）：renew14.js は最初の年表（沿革）だけに線を引く。2つ目以降（会社概要の受賞歴）にも同じ線と表示の流れを付ける */
(function(){
  var d=document,tls=[].slice.call(d.querySelectorAll('.timeline')).slice(1);if(!tls.length)return;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  tls.forEach(function(tl){
    var lis=[].slice.call(tl.children);
    lis.forEach(function(li,i){li.removeAttribute('data-rv');li.classList.remove('in');li.style.setProperty('--i',i)});
    function mark(){lis.forEach(function(li){var t=li.querySelector('time');if(!t)return;
      var fs=parseFloat(getComputedStyle(t).fontSize),m=parseFloat(getComputedStyle(t,'::before').height)||11;
      li.style.setProperty('--mk',(t.getBoundingClientRect().top-li.getBoundingClientRect().top+fs*.62+m/2)+'px')})}
    mark();var mw=innerWidth;addEventListener('resize',function(){if(innerWidth!==mw){mw=innerWidth;mark()}});d.addEventListener('langchange',function(){setTimeout(mark,0)});if(d.fonts&&d.fonts.ready)d.fonts.ready.then(mark);
    tl.classList.add('tl-line');
    if(reduce||!('IntersectionObserver' in window)){tl.classList.add('tl-done');return}
    tl.classList.add('tl-wait');
    var io=new IntersectionObserver(function(es){var e=es[0];
      if(e.isIntersecting||e.boundingClientRect.top<0){tl.classList.add('tl-go');io.disconnect();
        setTimeout(function(){tl.classList.add('tl-done')},lis.length*240+1200)}
    },{threshold:0,rootMargin:'0px 0px -12% 0px'});
    io.observe(tl);
  });
})();

/* 18回目（yuga 2026-11-25「メニューのズーム機能をもっと使いやすく」）：メニュー画像の拡大ビューアー。
   ピンチ・ダブルタップ（ダブルクリック）・ホイールで拡大、ドラッグで移動、＋／−／全体ボタン、Esc で閉じる。元の lightbox の代わりに開く */
(function(){
  var d=document,link=d.getElementById('menuLink'),src=d.getElementById('menuImg');if(!link||!src)return;
  var en=(d.documentElement.getAttribute('lang')||'').indexOf('en')===0,L=function(j,e){return en?e:j};
  var v=d.createElement('div');v.className='wc-zoom';v.hidden=true;v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label',L('メニュー画像','Menu image'));
  v.innerHTML='<div class="wz-stage"><img alt="" draggable="false"></div>'+
    '<div class="wz-bar"><button type="button" class="wz-out" aria-label="'+L('縮小','Zoom out')+'">−</button><button type="button" class="wz-fit">'+L('全体','Fit')+'</button><button type="button" class="wz-in" aria-label="'+L('拡大','Zoom in')+'">＋</button></div>'+
    '<button type="button" class="wz-close" aria-label="'+L('閉じる','Close')+'">✕</button>'+
    '<p class="wz-hint">'+L('ピンチ・ダブルタップで拡大、ドラッグで移動','Pinch or double-tap to zoom, drag to move')+'</p>';
  d.body.appendChild(v);
  var stage=v.querySelector('.wz-stage'),im=stage.querySelector('img'),s=1,x=0,y=0,MAX=5,last=null,opener=null;
  function base(){var sw=stage.clientWidth,sh=stage.clientHeight,r=Math.min(sw/im.naturalWidth,sh/im.naturalHeight);return {w:im.naturalWidth*r,h:im.naturalHeight*r,sw:sw,sh:sh}}
  function clamp(){var b=base(),mx=Math.max(0,(b.w*s-b.sw)/2),my=Math.max(0,(b.h*s-b.sh)/2);x=Math.min(mx,Math.max(-mx,x));y=Math.min(my,Math.max(-my,y))}
  function apply(anim){clamp();im.style.transition=anim?'transform .28s cubic-bezier(.2,.7,.2,1)':'none';im.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';v.classList.toggle('zoomed',s>1.01);
    var bi=v.querySelector('.wz-in'),bo=v.querySelector('.wz-out'),bf=v.querySelector('.wz-fit');if(bi){var fo=v.contains(d.activeElement)&&d.activeElement;bi.disabled=s>=MAX-.01;bo.disabled=s<=1.01;bf.disabled=s<=1.01;
      /* 今いるボタンが押せなくなったら、枠の外へ出ないよう反対のボタンへ移す */if(fo&&fo.disabled)(fo===bi?bo:bi).focus()}}
  /* 画面上の点 (cx,cy) を中心に倍率を変える */
  function zoomAt(ns,cx,cy,anim){ns=Math.min(MAX,Math.max(1,ns));var r=stage.getBoundingClientRect(),px=cx-r.left-r.width/2,py=cy-r.top-r.height/2;
    x=px-(px-x)*ns/s;y=py-(py-y)*ns/s;s=ns;apply(anim)}
  function center(){var r=stage.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}
  function open(){opener=d.activeElement;im.src=src.currentSrc||src.src;im.alt=src.alt;s=1;x=0;y=0;apply(false);v.hidden=false;d.documentElement.classList.add('wz-open');v.querySelector('.wz-close').focus();
    setTimeout(function(){v.classList.add('hint-off')},2600)}
  function close(){v.hidden=true;v.classList.remove('hint-off');d.documentElement.classList.remove('wz-open');if(opener&&opener.focus)opener.focus()}
  addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#menuLink')){e.preventDefault();e.stopImmediatePropagation();open()}},true);
  v.querySelector('.wz-close').addEventListener('click',close);
  /* 19回目（yuga「プラスボタンでズームすると詰むことがある」）：ボタンを続けて押した時に、ブラウザ自体の拡大（ダブルタップ・ピンチ）が起きて、画面が固まったように見えていた。
     ビューアーの中ではブラウザの拡大を止め、＋−は上限・下限で押せなくし、「全体」でいつでも元に戻せるようにする */
  ['gesturestart','gesturechange','gestureend'].forEach(function(t){d.addEventListener(t,function(e){if(!v.hidden)e.preventDefault()},{passive:false})});
  v.addEventListener('touchend',function(e){if(e.target.closest('button')){e.preventDefault();e.target.closest('button').click()}},{passive:false});
  v.addEventListener('touchmove',function(e){if(e.touches.length>1||!e.target.closest('.wz-stage'))e.preventDefault()},{passive:false});
  v.querySelector('.wz-in').addEventListener('click',function(){var c=center();zoomAt(s*1.6,c[0],c[1],true)});
  v.querySelector('.wz-out').addEventListener('click',function(){var c=center();zoomAt(s/1.6,c[0],c[1],true)});
  v.querySelector('.wz-fit').addEventListener('click',function(){s=1;x=0;y=0;apply(true)});
  d.addEventListener('keydown',function(e){if(v.hidden)return;var c=center();
    if(e.key==='Escape')close();else if(e.key==='+'||e.key==='=')zoomAt(s*1.6,c[0],c[1],true);else if(e.key==='-')zoomAt(s/1.6,c[0],c[1],true);
    else if(/^Arrow/.test(e.key)){e.preventDefault();var k=60;if(e.key==='ArrowLeft')x+=k;if(e.key==='ArrowRight')x-=k;if(e.key==='ArrowUp')y+=k;if(e.key==='ArrowDown')y-=k;apply(true)}
    else if(e.key==='Tab'){var f=[].slice.call(v.querySelectorAll('button:not(:disabled)')),i=f.indexOf(d.activeElement);e.preventDefault();f[e.shiftKey?(i<=0?f.length-1:i-1):(i+1)%f.length].focus()}});
  stage.addEventListener('wheel',function(e){e.preventDefault();zoomAt(s*Math.exp(-e.deltaY*.0022),e.clientX,e.clientY,false)},{passive:false});
  /* ポインター：1本でドラッグ、2本でピンチ、素早く2回でダブルタップ */
  var pts={},start=null,tap=0,moved=false;
  stage.addEventListener('pointerdown',function(e){stage.setPointerCapture(e.pointerId);pts[e.pointerId]=[e.clientX,e.clientY];moved=false;
    var ids=Object.keys(pts);if(ids.length===2){var a=pts[ids[0]],b=pts[ids[1]];start={dist:Math.hypot(a[0]-b[0],a[1]-b[1]),s:s}}else start=null});
  stage.addEventListener('pointermove',function(e){if(!pts[e.pointerId])return;var p=pts[e.pointerId],dx=e.clientX-p[0],dy=e.clientY-p[1];pts[e.pointerId]=[e.clientX,e.clientY];
    var ids=Object.keys(pts);if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
    if(ids.length===2&&start){var a=pts[ids[0]],b=pts[ids[1]],dist=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt(start.s*dist/start.dist,(a[0]+b[0])/2,(a[1]+b[1])/2,false)}
    else if(ids.length===1&&s>1){x+=dx;y+=dy;apply(false)}});
  function up(e){var was=Object.keys(pts).length;delete pts[e.pointerId];if(Object.keys(pts).length<2)start=null;
    if(was===1&&!moved){var now=Date.now();if(now-tap<320){zoomAt(s>1.01?1:2.5,e.clientX,e.clientY,true);tap=0}else tap=now}}
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  addEventListener('resize',function(){if(!v.hidden)apply(false)});
})();

/* 18回目：写真の原寸への差し替え（data-hq）。原寸が読めた時だけ入れ替え、読めなければ今の画像のまま */
(function(){
  function swap(el){
    var u=el.getAttribute('data-hq'),t=new Image();t.decoding='async';
    t.onload=function(){if(el.tagName==='IMG'){el.removeAttribute('srcset');el.src=u}else el.style.backgroundImage='url("'+u+'")'};
    t.src=u;
  }
  var els=[].slice.call(document.querySelectorAll('[data-hq]'));
  /* 改善版（data-fb）：画面に近づいてから、今の画像（幅320）では細かさが足りない時だけ原寸を読む。画面に出ないものは読まない */
  if(!document.documentElement.hasAttribute('data-fb')||!('IntersectionObserver' in window)){els.forEach(swap);return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting||e.target.clientWidth*(window.devicePixelRatio||1)<=320)return;io.unobserve(e.target);swap(e.target)})},{rootMargin:'600px 0px'});
  els.forEach(function(el){io.observe(el)});
})();

/* 「私たちのレストランについて」の店舗写真カルーセル（18回目、20回目に作り直し）
   写真の下に小さな丸（今の写真は塗り）。指でスワイプ、丸を押す、← → キー。4.5秒ごとに自動で次へ、最後の次は最初へ。
   送りはなめらかに（自前のイージングで動かし、その間だけ scroll-snap を外す）。触っている間・操作の直後・画面外・タブが裏の時は止める */
(function(){
  var d=document,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(d.querySelectorAll('.wc-car:not(.strip)'),function(car){
    var tr=car.querySelector('.car-track'),dots=car.querySelector('.car-dots'),en=(d.documentElement.getAttribute('lang')||'').indexOf('en')===0;
    function slides(){return [].slice.call(tr.querySelectorAll('.car-s'))}
    function build(){dots.innerHTML='';slides().forEach(function(s,k){var b=d.createElement('button');b.type='button';b.className='car-dot';
      b.setAttribute('aria-label',en?('Photo '+(k+1)):((k+1)+'枚目の写真'));b.addEventListener('click',function(){pauseFor(8000);go(k)});dots.appendChild(b)});upd()}
    [].forEach.call(tr.querySelectorAll('img[data-car-img]'),function(im){
      function bad(){var f=im.closest('.car-s');if(f&&slides().length>1){f.remove();build()}}
      if(im.complete&&im.naturalWidth===0&&im.getAttribute('src'))bad();else im.addEventListener('error',bad);
    });
    function pos(s){return Math.max(0,Math.min(s.offsetLeft-(tr.clientWidth-s.offsetWidth)/2,tr.scrollWidth-tr.clientWidth))}
    function idx(){var ss=slides(),sl=tr.scrollLeft;var b=0,bd=1e9;ss.forEach(function(s,k){var dd=Math.abs(pos(s)-sl);if(dd<bd){bd=dd;b=k}});return b}
    function upd(){var i=idx();[].forEach.call(dots.children,function(b,k){if(k===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
      slides().forEach(function(s,k){s.toggleAttribute('inert',k!==i)})}
    var anim=null;
    function go(i){var ss=slides();if(!ss.length)return;i=(i+ss.length)%ss.length;var to=pos(ss[i]),from=tr.scrollLeft;
      if(anim)cancelAnimationFrame(anim);if(reduce||Math.abs(to-from)<1){tr.scrollLeft=to;upd();return}
      var t0=null,dur=Math.min(1100,700+Math.abs(to-from)*.5);tr.style.scrollSnapType='none';
      function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
      function step(ts){if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/dur);tr.scrollLeft=from+(to-from)*ease(k);if(k<1)anim=requestAnimationFrame(step);else{anim=null;tr.style.scrollSnapType='';upd()}}
      anim=requestAnimationFrame(step)}
    tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();pauseFor(8000);go(idx()+1)}else if(e.key==='ArrowLeft'){e.preventDefault();pauseFor(8000);go(idx()-1)}});
    var to;tr.addEventListener('scroll',function(){if(anim)return;clearTimeout(to);to=setTimeout(upd,60)},{passive:true});
    addEventListener('resize',function(){tr.scrollLeft=pos(slides()[idx()])});
    var hold=false,seen=false,resume=0;function pauseFor(ms){resume=Date.now()+ms}
    if(!reduce){setInterval(function(){if(hold||!seen||d.hidden||Date.now()<resume||anim)return;go(idx()+1)},4500);
      if('IntersectionObserver' in window)new IntersectionObserver(function(es){seen=es[0].isIntersecting},{threshold:.4}).observe(car);else seen=true;
      car.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')hold=true});car.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')hold=false});
      tr.addEventListener('focusin',function(){hold=true});tr.addEventListener('focusout',function(){hold=false});
      tr.addEventListener('touchstart',function(){pauseFor(8000);if(anim){cancelAnimationFrame(anim);anim=null;tr.style.scrollSnapType=''}},{passive:true});}
    build();
  });
})();

/* 21c回目（yuga 2026-11-26）：ファーストビューは触ってもスクロールでき、動き（2秒）は止めずに最後まで再生する（ロック・スキップなし） */

/* 23回目（yuga「カルーセルがスクエアなのを変えたい。3枚表示させる版を」）：店舗写真を横長で横に並べ、PC は3枚・タブレットは2枚・スマホは1枚（両隣が少し見える）。
   画面の端から端まで帯のように並べ、終わりなく1枚ずつ送る（前後に複製を置いて、端に来たら気づかれないように位置を戻す）。
   指・マウスのドラッグ、丸、← → キーで操作。4.5秒ごとに自動送り。触っている間・操作の直後・画面外・タブが裏の時・動きを減らす設定では止める */
(function(){
  var d=document,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(d.querySelectorAll('.wc-car.strip'),function(car){
    var tr=car.querySelector('.car-track'),dots=car.querySelector('.car-dots'),en=(d.documentElement.getAttribute('lang')||'').indexOf('en')===0;
    var orig=[].slice.call(tr.querySelectorAll('.car-s')),n=0,cur=0,busy=false,ctl=car.hasAttribute('data-ctl'),stopped=false,GAP=0,sw=0,base=0;
    function per(){var w=innerWidth;return w>=1024?3:w>=768?2:1}
    function measure(){var wrap=car.parentElement,cs=getComputedStyle(wrap),r=wrap.getBoundingClientRect(),cr=car.getBoundingClientRect();
      var inner=r.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),left=r.left+parseFloat(cs.paddingLeft)-cr.left,p=per();
      GAP=p===1?10:16;sw=p===1?inner*.86:(inner-GAP*(p-1))/p;base=p===1?left+(inner-sw)/2:left;car.style.setProperty('--sw',sw+'px');car.style.setProperty('--gap',GAP+'px')}
    function x(i){return base-(i+n)*(sw+GAP)}
    function place(anim){tr.style.transition=anim&&!reduce?'transform .9s cubic-bezier(.65,0,.35,1)':'none';tr.style.transform='translate3d('+x(cur)+'px,0,0)'}
    function upd(){var k=((cur%n)+n)%n;[].forEach.call(dots.children,function(b,j){if(j===k)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
      if(ctl)orig.forEach(function(s,j){var a=s.querySelector('a');if(a)a.tabIndex=j>=k&&j<k+per()?0:-1});
      if(ctl){var f=d.activeElement;if(f&&f.tagName==='A'&&f.tabIndex<0&&tr.contains(f)){var fa=orig[k].querySelector('a');if(fa)fa.focus({preventScroll:true})}}}
    /* 同じ写真へは動かさない。動きの終わりの合図が来ない時（途中で幅が変わった時など）も、必ず次へ進めるように戻す */
    var tmr=0;function go(i){if(!n||i===cur)return;cur=i;busy=true;place(true);upd();clearTimeout(tmr);if(reduce)done();else tmr=setTimeout(done,1100)}
    function done(){clearTimeout(tmr);busy=false;if(cur<0||cur>=n){cur=((cur%n)+n)%n;place(false);void tr.offsetWidth}}
    tr.addEventListener('transitionend',function(e){if(e.target===tr)done()});
    function setup(){
      orig=orig.filter(function(s){var im=s.querySelector('img');return s.isConnected&&!(im&&im.getAttribute('src')&&im.complete&&im.naturalWidth===0)});
      [].forEach.call(tr.querySelectorAll('.car-s'),function(s){s.remove()});n=orig.length;if(!n)return;
      var pre=d.createDocumentFragment(),post=d.createDocumentFragment();
      orig.forEach(function(s){var a=s.cloneNode(true),b=s.cloneNode(true);[a,b].forEach(function(c){c.setAttribute('aria-hidden','true');if(ctl)[].forEach.call(c.querySelectorAll('a'),function(a){a.tabIndex=-1});else c.setAttribute('inert','');c.removeAttribute('role');c.removeAttribute('aria-label')});pre.appendChild(a);post.appendChild(b)});
      tr.appendChild(pre);orig.forEach(function(s){tr.appendChild(s)});tr.appendChild(post);
      dots.innerHTML='';orig.forEach(function(s,k){var b=d.createElement('button');b.type='button';b.className='car-dot';b.setAttribute('aria-label',en?('Photo '+(k+1)):((k+1)+'枚目の写真'));
        b.addEventListener('click',function(){pauseFor(8000);var c=((cur%n)+n)%n;go(cur+(k-c))});dots.appendChild(b)});
      measure();cur=Math.min(cur,n-1);place(false);upd()}
    /* 読めない写真（WordPress 側の画像など）は外してから並べ直す */
    var pend=orig.map(function(s){var im=s.querySelector('img');if(!im||im.complete)return Promise.resolve();return new Promise(function(r){im.addEventListener('load',r,{once:true});im.addEventListener('error',r,{once:true});setTimeout(r,4000)})});
    function eager(){[].forEach.call(tr.querySelectorAll('img'),function(im){im.loading='eager'})}
    if(!ctl||!('IntersectionObserver' in window))eager();
    setup();Promise.all(pend).then(function(){var bad=orig.some(function(s){var im=s.querySelector('img');return im&&im.getAttribute('src')&&im.complete&&im.naturalWidth===0});if(bad)setup()});
    /* data-ctl：写真は後から読むので、読めなかった写真はその時に外して並べ直す */
    if(ctl){var et=0;tr.addEventListener('error',function(){clearTimeout(et);et=setTimeout(function(){clearTimeout(tmr);busy=false;setup()},120)},true)}
    addEventListener('resize',function(){measure();place(false);if(ctl)upd()});
    /* ドラッグ・スワイプ */
    var sx=0,sy=0,dx=0,drag=false,lock=null;
    tr.addEventListener('pointerdown',function(e){dx=0;if(busy)return;drag=true;lock=null;sx=e.clientX;sy=e.clientY;pauseFor(8000)});
    addEventListener('pointermove',function(e){if(!drag)return;dx=e.clientX-sx;var dy=e.clientY-sy;if(lock===null&&(Math.abs(dx)>6||Math.abs(dy)>6))lock=Math.abs(dx)>Math.abs(dy);
      if(lock){tr.style.transition='none';tr.style.transform='translate3d('+(x(cur)+dx)+'px,0,0)'}});
    function end(){if(!drag)return;drag=false;if(lock&&Math.abs(dx)>40){var k=Math.max(1,Math.round(Math.abs(dx)/(sw+GAP)));go(cur+(dx<0?k:-k))}else if(lock)place(true)}
    addEventListener('pointerup',end);addEventListener('pointercancel',end);
    tr.addEventListener('click',function(e){if(Math.abs(dx)>6&&e.detail){e.preventDefault();e.stopPropagation()}},true);
    tr.addEventListener('dragstart',function(e){e.preventDefault()});
    car.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();pauseFor(8000);if(!busy)go(cur+1)}else if(e.key==='ArrowLeft'){e.preventDefault();pauseFor(8000);if(!busy)go(cur-1)}});
    var hold=false,seen=false,resume=0;function pauseFor(ms){resume=Date.now()+ms}
    /* data-ctl：前後のボタンと、自動送りの停止・再開。写真は近づいてから読み込む */
    if(ctl){
      if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();eager()}},{rootMargin:'600px 0px'});io.observe(car)}
      var bar=d.createElement('div');bar.className='car-bar';dots.parentNode.insertBefore(bar,dots);
      var mk=function(cls,label,path,fn){var b=d.createElement('button');b.type='button';b.className='car-b '+cls;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="'+path+'"/></svg>';b.addEventListener('click',fn);return b};
      var PAUSE='M9 6v12M15 6v12',PLAY='M8 5.5v13l10-6.5z';
      bar.appendChild(mk('is-prev',en?'Previous photo':'前の写真','M15 5l-7 7 7 7',function(){pauseFor(8000);if(!busy)go(cur-1)}));bar.appendChild(dots);
      bar.appendChild(mk('is-next',en?'Next photo':'次の写真','M9 5l7 7-7 7',function(){pauseFor(8000);if(!busy)go(cur+1)}));
      if(!reduce){var pb=mk('is-pause',en?'Stop the slideshow':'自動で動くのを止める',PAUSE,function(){stopped=!stopped;resume=0;pb.setAttribute('aria-label',stopped?(en?'Start the slideshow':'自動で動かす'):(en?'Stop the slideshow':'自動で動くのを止める'));pb.querySelector('path').setAttribute('d',stopped?PLAY:PAUSE)});bar.appendChild(pb)}
    }
    if(!reduce){setInterval(function(){if(stopped||hold||drag||!seen||d.hidden||Date.now()<resume||busy)return;go(cur+1)},4500);
      if('IntersectionObserver' in window)new IntersectionObserver(function(es){seen=es[0].isIntersecting},{threshold:.4}).observe(car);else seen=true;
      car.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')hold=true});car.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')hold=false});
      car.addEventListener('focusin',function(){hold=true});car.addEventListener('focusout',function(){hold=false})}
  });
})();

/* 2026-12-21：スマホでは Instagram の写真を Instagram の行のすぐ下へ移す（見た目と、読み上げ・キー操作の順番をそろえる）。PC は元の位置（2つのアカウントの下） */
(function(){
  var ig=document.querySelector('.shop-sns .ig'),li=document.querySelector('.shop-sns .sns-list li');if(!ig||!li||!window.matchMedia)return;
  var ul=li.parentNode,mq=matchMedia('(max-width:767px)'),put=function(){var a=document.activeElement,f=ig.contains(a);if(mq.matches)li.appendChild(ig);else ul.parentNode.insertBefore(ig,ul.nextSibling);if(f)a.focus({preventScroll:true})};
  put();if(mq.addEventListener)mq.addEventListener('change',put);else if(mq.addListener)mq.addListener(put);
})();
;/* assets/news.js */
/* お知らせ一覧（warm-c/news/）：カテゴリの絞り込み、その場での開閉、10件ごとのページ切り替え。
   状態は URL（?cat=menu&page=2、#お知らせのid）に残すので、再読み込みや共有でも同じ表示になる */
(function(){
  var d=document,list=d.getElementById('nw-list');if(!list)return;
  var PER=10,en=(d.documentElement.lang||'').indexOf('en')===0,L=function(j,e){return en?e:j};
  var items=[].slice.call(list.children),tabsBox=d.querySelector('.nw-tabs'),tabs=[].slice.call(tabsBox.querySelectorAll('button')),
      pager=d.querySelector('.nw-pager'),none=d.querySelector('.nw-none'),status=d.querySelector('.nw-status'),cat='all',page=1;

  function set(li,open){var b=li.querySelector('button.nw-row'),p=li.querySelector('.nw-panel');if(!b)return;
    b.setAttribute('aria-expanded',open?'true':'false');p.inert=!open;li.classList.toggle('is-open',open)}
  function match(li){var c=li.getAttribute('data-cat');return cat==='all'||c===cat}
  function save(hash){var q=new URLSearchParams(location.search);
    if(cat==='all')q.delete('cat');else q.set('cat',cat);if(page<2)q.delete('page');else q.set('page',page);
    var s=q.toString();try{history.replaceState(null,'',location.pathname+(s?'?'+s:'')+(hash||''))}catch(e){}}
  function btn(label,to,o){var b=d.createElement('button');b.type='button';b.textContent=label;o=o||{};
    if(o.name)b.setAttribute('aria-label',o.name);if(o.now)b.setAttribute('aria-current','page');if(o.off)b.disabled=true;else b.setAttribute('data-p',to);return b}

  /* ページ番号：5ページまでは全部。それより多い時は 1 2 3 … 最大 / 1 … 今 … 最大 / 1 … 最後の3つ（スマホの1行に収まる数） */
  function nums(n){var a=[],i;if(n<6){for(i=1;i<=n;i++)a.push(i);return a}
    return page<4?[1,2,3,0,n]:page>n-3?[1,0,n-2,n-1,n]:[1,0,page,0,n]}

  function render(say){
    var hit=items.filter(match),pages=Math.max(1,Math.ceil(hit.length/PER));page=Math.min(Math.max(1,page),pages);
    var show=hit.slice((page-1)*PER,page*PER),from=(page-1)*PER+1;
    items.forEach(function(li){var on=show.indexOf(li)>-1;li.hidden=!on;if(!on)set(li,false)});
    tabs.forEach(function(t){t.setAttribute('aria-pressed',t.getAttribute('data-f')===cat?'true':'false')});
    none.hidden=hit.length>0;list.hidden=!hit.length;
    pager.hidden=pages<2;pager.textContent='';
    if(pages>1){pager.appendChild(btn('<',page-1,{name:L('前のページ','Previous page'),off:page===1}));
      nums(pages).forEach(function(i){if(i)return pager.appendChild(btn(String(i),i,{name:L(i+'ページ目','Page '+i),now:i===page}));
        var s=d.createElement('span');s.textContent='…';s.setAttribute('aria-hidden','true');pager.appendChild(s)});
      pager.appendChild(btn('>',page+1,{name:L('次のページ','Next page'),off:page===pages}))}
    if(say)status.textContent=hit.length?L(hit.length+'件中 '+from+'〜'+(from+show.length-1)+'件目を表示',from+' to '+(from+show.length-1)+' of '+hit.length+' shown'):none.textContent}

  function openHash(){var id=location.hash.slice(1),li=id&&d.getElementById(id);if(!li||items.indexOf(li)<0)return false;
    if(!match(li))cat='all';page=Math.floor(items.filter(match).indexOf(li)/PER)+1;render();set(li,true);save('#'+id);
    li.scrollIntoView({block:'start'});return true}

  list.addEventListener('click',function(e){var b=e.target.closest('button.nw-row');if(!b)return;
    var li=b.closest('.nw-item'),open=b.getAttribute('aria-expanded')!=='true',now=location.hash;set(li,open);
    /* 最後に開いた1件を URL に残す。それを閉じたら消す */
    save(open?'#'+li.id:now==='#'+li.id?'':now)});
  tabsBox.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;cat=b.getAttribute('data-f');page=1;render(true);save()});
  pager.addEventListener('click',function(e){var b=e.target.closest('button[data-p]');if(!b)return;page=+b.getAttribute('data-p');render(true);save();
    /* 読む位置と一緒に、キーボードの位置も一覧の先頭へ戻す */
    list.focus({preventScroll:true});tabsBox.scrollIntoView({block:'start'})});
  addEventListener('hashchange',openHash);

  var q=new URLSearchParams(location.search),c=q.get('cat');if(tabs.some(function(t){return t.getAttribute('data-f')===c}))cat=c;page=parseInt(q.get('page'),10)||1;
  items.forEach(function(li){set(li,false)});list.classList.add('nw-ready');list.tabIndex=-1;tabsBox.hidden=false;
  render();openHash();
  /* 初めの表示では開閉の動きを付けない */
  requestAnimationFrame(function(){requestAnimationFrame(function(){list.classList.add('nw-anim')})});
})();
;/* assets/demo/menu.js */
/* メニュー（確認用デモ）：店舗と種類の切り替え、URL（#ueno、#ueno-drink）、予約先と日英リンクの連動、画像の拡大。
   script が無い時は、3店舗の全部のメニューが上から順に見える */
(function(){
  var d=document,r=d.documentElement,mn=d.querySelector('.mn');if(!mn)return;
  var en=(r.lang||'').indexOf('en')===0,L=function(j,e){return en?e:j},$=function(s,c){return [].slice.call((c||d).querySelectorAll(s))};
  var stores=$('.mn-store',mn),sTabs=$('.mn-stores a',mn),lang=d.querySelector('.lg-sw a'),langTo=lang&&lang.getAttribute('href'),fab=d.querySelector('body>.fab'),cur='';

  /* ── 切り替え ── */
  function parse(h){var m=/^#(\w+?)(?:-(\w+))?$/.exec(h||''),s=m&&d.getElementById(m[1]);if(!s||stores.indexOf(s)<0)return null;
    var p=$('.mn-p',s),k=m[2]?p.map(function(x){return x.id}).indexOf(m[1]+'-'+m[2]):0;return {s:s,p:p[Math.max(0,k)],i:Math.max(0,k)}}
  function mark(tabs,id){tabs.forEach(function(t){var on=t.getAttribute('aria-controls')===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1})}
  function show(t){
    var key=t.s.id+(t.i?t.p.id.slice(t.s.id.length):'');cur=key;
    stores.forEach(function(s){s.hidden=s!==t.s});mark(sTabs,t.s.id);
    $('.mn-p',t.s).forEach(function(p){p.hidden=p!==t.p});mark($('.mn-cats a',t.s),t.p.id);
    var b=t.s.querySelector('.menu-actions .btn');if(fab){fab.href=b.href;(fab.querySelector('span')||fab).textContent=b.textContent}
    if(lang)lang.href=langTo+'#'+key;
    watch(t.p);dispatchEvent(new Event('scroll'));
  }
  function toTop(){var hd=d.querySelector('.hd'),y=mn.querySelector('.mn-stores').getBoundingClientRect().top+scrollY-(hd?hd.offsetHeight:0)-8;return Math.max(0,y)}
  function go(id,focus){var t=parse('#'+id);if(!t)return;var key=t.s.id+(t.i?t.p.id.slice(t.s.id.length):''),same=key===cur,past=scrollY>toTop();
    show(t);if(!same)history.pushState(null,'','#'+key);
    if(past)scrollTo({top:toTop(),behavior:'instant'});
    if(focus){var f=d.getElementById(focus);if(f)f.focus({preventScroll:true})}}
  function onTab(e){var a=e.target.closest('[role=tab]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();go(a.getAttribute('href').slice(1),a.id)}
  function onKey(e){var a=e.target.closest('[role=tab]'),k=e.key;if(!a||e.altKey||e.ctrlKey||e.metaKey)return;if(k===' '){e.preventDefault();a.click();return}
    if(!/^(ArrowLeft|ArrowRight|Home|End)$/.test(k))return;e.preventDefault();
    var ts=$('[role=tab]',a.parentNode),i=ts.indexOf(a),n=k==='Home'?0:k==='End'?ts.length-1:(i+(k==='ArrowRight'?1:ts.length-1))%ts.length;go(ts[n].getAttribute('href').slice(1),ts[n].id)}
  $('[role=tablist]',mn).forEach(function(b){b.addEventListener('click',onTab);b.addEventListener('keydown',onKey)});
  if(history.state&&history.state.wz)history.replaceState(null,'');   // 拡大したまま読み直した時の印を消す
  show(parse(location.hash)||parse('#'+stores[0].id));mn.classList.add('on');
  /* 戻る・進む。別の場所（ヘッダーのメニューなど）から店舗を選んだ時は、店舗の並びまで動く */
  addEventListener('popstate',function(){if(!v.hidden){var z=parse(location.hash)||parse('#'+stores[0].id),mv=z.s.id+(z.i?z.p.id.slice(z.s.id.length):'')!==cur;closeZoom(true,mv);if(mv)show(z);return}if(back){back();back=null;return}if(history.state&&history.state.wz&&last){var g=/^#(notice|top)$/.test(location.hash)?null:parse(location.hash)||parse('#'+stores[0].id),q=g?g.p:last[0];if(g)show(g);open(q,q===last[0]?last[1]:null,true);return}if(/^#(notice|top)$/.test(location.hash))return;var t=parse(location.hash)||parse('#'+stores[0].id);if(t)show(t)});
  addEventListener('hashchange',function(){if(parse(location.hash)&&clicked){scrollTo({top:toTop(),behavior:'instant'})}clicked=false});
  var clicked=false;
  d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a||mn.contains(a)||a.pathname!==location.pathname||!parse(a.hash))return;
    clicked=true;if(a.hash===location.hash)setTimeout(function(){show(parse(a.hash));scrollTo({top:toTop(),behavior:'instant'});clicked=false},0)});
  if(parse(location.hash))requestAnimationFrame(function(){if(performance.getEntriesByType&&(performance.getEntriesByType('navigation')[0]||{}).type==='navigate')scrollTo({top:toTop(),behavior:'instant'})});

  /* 「ご注文の前にお読みください」：URL は選んだ店舗のまま（読み直しても店舗が変わらない） */
  $('.mn-read a',mn).forEach(function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;var n=d.getElementById('notice');e.preventDefault();history.pushState(null,'','#'+cur);n.focus({preventScroll:true});n.scrollIntoView({block:'start'})})});

  /* ── 画像が読めなかった時：案内と、やり直しのボタン ── */
  /* やり直しを待つ間に、ほかの場所へ移っていたら、フォーカスを取り戻さない */
  function free(x){var a=d.activeElement;return !a||a===d.body||x.contains(a)}
  function watch(p){var i=p.querySelector('.mn-open img'),done=function(){var x=p.querySelector('.mn-err'),f=x&&free(x);p._f=false;if(x)x.remove();if(f)p.querySelector('.mn-open').focus({preventScroll:true})};
    if(!p._w){p._w=true;i.addEventListener('load',done);i.addEventListener('error',function(){fail(p)});if(i.complete&&i.src&&!i.naturalWidth)fail(p)}}
  function fail(p){var x=p.querySelector('.mn-err');if(x){var r=x.querySelector('button');r.disabled=false;r.textContent=L('もう一度読み込む','Try again');if(p._f&&free(x))r.focus();p._f=false;return}x=d.createElement('p');x.className='mn-err';x.setAttribute('role','alert');x.textContent=L('メニューの画像を表示できませんでした。','The menu image could not be loaded.');
    var b=d.createElement('button');b.type='button';b.textContent=L('もう一度読み込む','Try again');x.appendChild(b);p.insertBefore(x,p.firstChild);
    b.addEventListener('click',function(){p._f=true;b.disabled=true;b.textContent=L('読み込み中…','Loading…');var i=p.querySelector('.mn-open img'),q=function(u){return u.replace(/&t=\d+/,'')+'&t='+Date.now()};
      i.loading='eager';i.srcset=i.getAttribute('srcset').split(', ').map(function(c){c=c.split(' ');return q(c[0])+' '+c[1]}).join(', ');i.src=q(i.getAttribute('src'));p.dataset.img=q(p.dataset.img)})}

  /* ── 拡大（ピンチ・ダブルタップ・＋−・ドラッグ・キー）──
     スマホ・タブレットは、画像全体を中央に出して開く。指の下にある所が、拡大しても指の下に残る。端を越えて引くと重くなり、離すとなめらかに戻る。
     パソコン（マウス）は、押した所を大きくして開く（ページの中の画像のほうが、全体表示より大きいため） */
  var v=d.createElement('div');v.className='wc-zoom';v.hidden=true;v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');
  v.innerHTML='<div class="wz-stage"><img alt="" draggable="false"></div><div class="wz-bar"><button type="button" class="wz-out" aria-label="'+L('縮小','Zoom out')+'">−</button><button type="button" class="wz-fit">'+L('全体','Fit')+'</button><button type="button" class="wz-in" aria-label="'+L('拡大','Zoom in')+'">＋</button></div><button type="button" class="wz-close" aria-label="'+L('閉じる','Close')+'">✕</button><p class="wz-hint" role="status"></p>';
  d.body.appendChild(v);
  var stage=v.querySelector('.wz-stage'),im=stage.querySelector('img'),hint=v.querySelector('.wz-hint'),bi=v.querySelector('.wz-in'),bo=v.querySelector('.wz-out'),bf=v.querySelector('.wz-fit'),s=1,x=0,y=0,MAX=8,W=1,H=1,opener=null,last=null,tm=0,back=null,at=0,
    fine=false,pts={},g=null,run=0,frame=0,moving=false,calm=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* s・x・y は指の動きそのままの値。画面に出す時に、限界を越えた分だけ重くする（soft・band）。un〜 はその逆 */
  function base(){var w=stage.clientWidth,h=stage.clientHeight,k=Math.min(w/W,h/H);return {k:k,w:W*k,h:H*k,sw:w,sh:h}}
  function soft(n){return fine?Math.min(MAX,Math.max(1,n)):n<1?1-(1-n)*.4:n>MAX?MAX*(1.25-.25*MAX/n):n}
  function unsoft(n){return n<1?1-(1-n)/.4:n>MAX?MAX*.25/Math.max(.01,1.25-n/MAX):n}
  function band(n,m,c){var o=Math.abs(n)-m,q=n<0?-1:1;return o<=0?n:fine?q*m:q*(m+c*(1-1/(o*.5/c+1)))}
  function unband(n,m,c){var o=Math.min(Math.abs(n)-m,c*.95);return o<=0?n:(n<0?-1:1)*(m+c/.5*(1/(1-o/c)-1))}
  /* 動かせる範囲。指の時は「全体を出した時の枠」より内側に入らない所まで＝枠の中のどこをピンチしても、離した時に動かない */
  function lim(z){var b=base();return [Math.max(0,(b.w*z-(fine?b.sw:b.w))/2),Math.max(0,(b.h*z-(fine?b.sh:b.h))/2),b]}
  function draw(){frame=0;var z=soft(s),l=lim(z),b=l[2];im.style.transform='translate3d('+band(x,l[0],b.sw).toFixed(2)+'px,'+band(y,l[1],b.sh).toFixed(2)+'px,0) scale('+z.toFixed(4)+')'}
  function later(){if(!frame)frame=requestAnimationFrame(draw)}
  function fit(){var b=base();im.style.width=b.w+'px';im.style.height=b.h+'px';im.style.left=(b.sw-b.w)/2+'px';im.style.top=(b.sh-b.h)/2+'px'}
  /* 動いている途中で触った時は、今見えている所で止める（飛ばないように） */
  function grab(){cancelAnimationFrame(run);if(!moving)return;moving=false;var t=/matrix(3d)?\((.+)\)/.exec(getComputedStyle(im).transform);if(!t)return;
    var m=t[2].split(',').map(Number),z=m[0],l=lim(z);s=unsoft(z);x=unband(t[1]?m[12]:m[4],l[0],l[2].sw);y=unband(t[1]?m[13]:m[5],l[1],l[2].sh);im.style.transition='none';draw()}
  /* 範囲の中におさめて止める */
  function apply(anim){cancelAnimationFrame(run);cancelAnimationFrame(frame);var z=Math.min(MAX,Math.max(1,s)),l;if(z!==s){if(g){var q=z/soft(s);x=g.lx-(g.lx-x)*q;y=g.ly-(g.ly-y)*q}s=z}l=lim(s);
    x=Math.min(l[0],Math.max(-l[0],x));y=Math.min(l[1],Math.max(-l[1],y));if(s<1.01)x=y=0;
    moving=!!anim&&!calm;im.style.transition=moving?'transform .32s cubic-bezier(.2,.7,.2,1)':'none';draw();v.classList.toggle('zoomed',s>1.01);
    var fo=v.contains(d.activeElement)&&d.activeElement;bi.disabled=s>=MAX-.01;bo.disabled=bf.disabled=s<=1.01;if(fo&&fo.disabled)(fo===bi?bo:bi).focus()}
  function zoomAt(ns,cx,cy,anim){ns=Math.min(MAX,Math.max(1,ns));var c=stage.getBoundingClientRect(),px=cx-c.left-c.width/2,py=cy-c.top-c.height/2;x=px-(px-x)*ns/s;y=py-(py-y)*ns/s;s=ns;g=null;apply(anim)}
  function mid(){var c=stage.getBoundingClientRect();return [c.left+c.width/2,c.top+c.height/2]}
  function by(f){var c=mid();zoomAt(s*f,c[0],c[1],true)}
  function open(p,box,again){
    last=[p,box];opener=p.querySelector('.mn-open');at=scrollY;W=+p.dataset.w;H=+p.dataset.h;var name=p.querySelector('.mn-open').getAttribute('aria-label');v.setAttribute('aria-label',name);im.alt=name.replace(/を拡大する$| – enlarge$/,'');
    var done=function(){v.classList.add('ready');hint.textContent=L('ピンチ・ダブルタップで拡大、ドラッグで移動','Pinch or double-tap to zoom, drag to move');clearTimeout(tm);tm=setTimeout(function(){v.classList.add('hint-off')},2600)};
    hint.textContent=L('読み込み中…','Loading…');v.classList.remove('hint-off','ready');im.onload=done;im.onerror=function(){hint.textContent=L('画像を表示できませんでした。','The image could not be loaded.')};
    im.src=p.dataset.img;v.hidden=false;r.classList.add('wz-open');s=1;x=y=0;pts={};g=null;fine=!!window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;v.classList.toggle('touch',!fine);fit();
    if(fine&&box){var b=base();s=Math.min(MAX,Math.max(1.6,Math.min(b.sw/(box[2]*b.k),b.sh/(box[3]*b.k))));x=-(box[0]+box[2]/2-W/2)*b.k*s;y=-(box[1]+box[3]/2-H/2)*b.k*s}
    apply(false);v.querySelector('.wz-close').focus();history.scrollRestoration='manual';if(!again)history.pushState({wz:1},'',location.href)}
  function closeZoom(byBack,moved){if(v.hidden)return false;v.hidden=true;cancelAnimationFrame(run);cancelAnimationFrame(frame);frame=0;moving=false;pts={};g=null;r.classList.remove('wz-open');clearTimeout(tm);if(moved){history.scrollRestoration='auto';return true}var o=opener,y=at,home=function(){o.focus({preventScroll:true});scrollTo({top:y,behavior:'instant'});setTimeout(function(){if(!v.hidden)return;if(d.activeElement===d.body)o.focus({preventScroll:true});scrollTo({top:y,behavior:'instant'});history.scrollRestoration='auto'},50)};home();if(!byBack&&history.state&&history.state.wz){back=home;history.back()}return true}
  $('.mn-open',mn).forEach(function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();var p=a.closest('.mn-p'),box=null;
    if(e.detail&&e.target.tagName==='IMG'){var c=e.target.getBoundingClientRect(),w=+p.dataset.w,h=+p.dataset.h,cx=(e.clientX-c.left)*w/c.width,cy=(e.clientY-c.top)*h/c.height;box=[cx-w*.2,cy-h*.2,w*.4,h*.4]}
    open(p,box)})});
  v.querySelector('.wz-close').addEventListener('click',function(){closeZoom()});bi.addEventListener('click',function(){by(1.6)});bo.addEventListener('click',function(){by(1/1.6)});bf.addEventListener('click',function(){s=1;x=y=0;apply(true)});
  ['gesturestart','gesturechange','gestureend'].forEach(function(t){d.addEventListener(t,function(e){if(!v.hidden)e.preventDefault()},{passive:false})});
  /* ボタン：押したその場で離した時だけ働く（ピンチやなぞる動きがボタンの上から始まっても、閉じたりしない） */
  var stray=false,t0=null;v.addEventListener('touchstart',function(e){t0=e.touches[0];stray=e.touches.length>1},{passive:true});
  v.addEventListener('touchend',function(e){var b=e.target.closest('button');if(!b)return;e.preventDefault();var t=e.changedTouches[0],o=d.elementFromPoint(t.clientX,t.clientY);if(!stray&&o&&o.closest('button')===b)b.click()},{passive:false});
  v.addEventListener('touchmove',function(e){e.preventDefault();var t=e.touches[0];if(t0&&Math.hypot(t.clientX-t0.clientX,t.clientY-t0.clientY)>12)stray=true},{passive:false});
  d.addEventListener('keydown',function(e){if(v.hidden)return;var k=e.key;
    if(k==='Escape'){e.stopPropagation();closeZoom()}else if(k==='+'||k==='=')by(1.6);else if(k==='-')by(1/1.6);
    else if(/^Arrow/.test(k)){e.preventDefault();if(k==='ArrowLeft')x+=60;if(k==='ArrowRight')x-=60;if(k==='ArrowUp')y+=60;if(k==='ArrowDown')y-=60;apply(true)}
    else if(k==='Tab'){var f=$('button:not(:disabled)',v),i=f.indexOf(d.activeElement);e.preventDefault();f[e.shiftKey?(i<=0?f.length-1:i-1):(i+1)%f.length].focus()}},true);
  stage.addEventListener('wheel',function(e){e.preventDefault();grab();zoomAt(s*Math.exp(-e.deltaY*.0022),e.clientX,e.clientY,false)},{passive:false});
  /* 指（マウス）の動き。指が増えたり減ったりするたびに、その時の位置から数え直す */
  var tap=null,held=false,trail=[],pinched=0;
  function hold(){var k=Object.keys(pts),c=stage.getBoundingClientRect(),ox=c.left+c.width/2,oy=c.top+c.height/2,a=pts[k[0]],q=pts[k[1]];trail=[];
    if(!a)return null;if(!q)return {ox:ox,oy:oy,x:x,y:y,ax:a[0],ay:a[1],lx:a[0]-ox,ly:a[1]-oy};
    var mx=(a[0]+q[0])/2-ox,my=(a[1]+q[1])/2-oy;return {ox:ox,oy:oy,x:x,y:y,s:s,d:Math.max(24,Math.hypot(a[0]-q[0],a[1]-q[1])),mx:mx,my:my,lx:mx,ly:my}}
  v.addEventListener('pointerdown',function(e){if(e.target.closest('button')||e.button>0)return;if(!Object.keys(pts).length)held=false;else held=true;
    try{v.setPointerCapture(e.pointerId)}catch(_){}grab();pts[e.pointerId]=[e.clientX,e.clientY,e.clientX,e.clientY];g=hold()});
  v.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p||!g)return;if(moving&&(g.d||s>1.01)){grab();g=hold()}p[0]=e.clientX;p[1]=e.clientY;if(Math.hypot(p[0]-p[2],p[1]-p[3])>8)held=true;
    var k=Object.keys(pts),a=pts[k[0]],q=pts[k[1]];
    if(q){var n=Math.max(24,Math.hypot(a[0]-q[0],a[1]-q[1]));g.lx=(a[0]+q[0])/2-g.ox;g.ly=(a[1]+q[1])/2-g.oy;s=g.s*n/g.d;var z=soft(s)/soft(g.s);x=g.lx-(g.mx-g.x)*z;y=g.ly-(g.my-g.y)*z;im.style.transition='none';later()}
    else if(s>1.01){x=g.x+a[0]-g.ax;y=g.y+a[1]-g.ay;g.lx=a[0]-g.ox;g.ly=a[1]-g.oy;if(fine){var m=lim(s);x=Math.min(m[0],Math.max(-m[0],x));y=Math.min(m[1],Math.max(-m[1],y));g=hold()}trail.push([e.timeStamp,a[0],a[1]]);if(trail.length>12)trail.shift();im.style.transition='none';later()}});
  function up(e){if(!pts[e.pointerId])return;var two=Object.keys(pts).length>1,now=e.timeStamp;delete pts[e.pointerId];
    if(Object.keys(pts).length){if(two){pinched=now;var o=g;g=hold();if(s<1||s>MAX){g=o;apply(true);g=hold()}}return}
    if(!held&&e.type==='pointerup'){if(tap&&now-tap[0]<320&&Math.hypot(e.clientX-tap[1],e.clientY-tap[2])<32){tap=null;zoomAt(s>1.01?1:2.5,e.clientX,e.clientY,true);return}tap=[now,e.clientX,e.clientY]}else tap=null;
    var t=trail.filter(function(q){return now-q[0]<90}),f=t[0],l=t[t.length-1];
    if(e.type==='pointerup'&&!fine&&!calm&&s>1.01&&s<=MAX&&f&&l[0]-f[0]>12&&now-pinched>180)glide((l[1]-f[1])/(l[0]-f[0]),(l[2]-f[2])/(l[0]-f[0]));else apply(true);g=null}
  /* 指を離したあと、少しすべって止まる */
  function glide(vx,vy){cancelAnimationFrame(frame);frame=0;var t0=0;function go(t){var dt=t0?Math.min(32,t-t0):16,l=lim(s);t0=t;x+=vx*dt;y+=vy*dt;vx*=Math.exp(-dt/(Math.abs(x)>l[0]?40:260));vy*=Math.exp(-dt/(Math.abs(y)>l[1]?40:260));draw();
    if(Math.hypot(vx,vy)<.03||Math.abs(x)>l[0]+60||Math.abs(y)>l[1]+60)apply(true);else run=requestAnimationFrame(go)}run=requestAnimationFrame(go)}
  v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
  addEventListener('resize',function(){if(!v.hidden){fit();if(Object.keys(pts).length){draw();g=hold()}else{g=null;apply(false)}}else{var p=$('.mn-p:not([hidden])',mn).filter(function(q){return !q.parentNode.hidden})[0];if(p)watch(p)}});
})();
;/* assets/demo/site.js */
/* 確認用デモ（demo/）の共通の動き */
(function(){
  var d=document;
  /* プライバシーポリシーの目次：PC では開いておく（スマホは閉じた形から） */
  var toc=d.querySelector('.pv-toc');if(toc&&window.matchMedia){var mq=matchMedia('(min-width:1101px)'),set=function(){toc.open=mq.matches};set();mq.addEventListener?mq.addEventListener('change',set):mq.addListener(set)}
  /* トップ（指で触る画面）：最初の画面の高さを開いた時の高さで止める（使うのは site.css の --fv-h）。測り直すのは、画面を回すなどで幅が変わった時だけ
     （幅は、拡大しても変わらない clientWidth で見る）。CSS の読み込みが遅れても正しく測れるよう、写真ではなく 100svh の見えない箱で測る */
  if(d.body.getAttribute('data-page')==='index'&&window.matchMedia&&matchMedia('(hover:none) and (pointer:coarse)').matches){
    var r=d.documentElement,w=r.clientWidth,wait=0,
        hold=function(){var b=d.createElement('div');b.style.cssText='position:absolute;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';r.appendChild(b);
          var h=b.getBoundingClientRect().height;r.removeChild(b);if(h>0)r.style.setProperty('--fv-h',h+'px')},
        turn=function(){if(r.clientWidth===w)return;w=r.clientWidth;r.style.removeProperty('--fv-h');clearTimeout(wait);wait=setTimeout(hold,400)};
    hold();addEventListener('resize',turn);addEventListener('pageshow',turn);
  }
  /* お問い合わせ：エラーの文と入力欄を、読み上げでつなぐ */
  var f=d.querySelector('form.cf7.wc3');
  if(f&&window.MutationObserver){var n=0,base=function(l){return l&&l.querySelector('select,textarea,input')};
    new MutationObserver(function(ms){ms.forEach(function(m){
      [].forEach.call(m.addedNodes,function(t){if(!t.classList||!t.classList.contains('wpcf7-not-valid-tip'))return;var el=base(t.closest('label'));if(!el)return;t.id='tip-'+(++n);
        if(!el.hasAttribute('data-desc'))el.setAttribute('data-desc',el.getAttribute('aria-describedby')||'');el.setAttribute('aria-describedby',(el.getAttribute('data-desc')+' '+t.id).trim())});
      [].forEach.call(m.removedNodes,function(t){if(!t.classList||!t.classList.contains('wpcf7-not-valid-tip'))return;var el=base(m.target.closest&&m.target.closest('label'));if(!el||el.parentNode.querySelector('.wpcf7-not-valid-tip'))return;
        var b=el.getAttribute('data-desc');b?el.setAttribute('aria-describedby',b):el.removeAttribute('aria-describedby')})})}).observe(f,{childList:true,subtree:true})}
})();
;