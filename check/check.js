/* スクロールの確認（一時的なページ check/ だけ）。最初のスクロールから10秒間、1コマごとの様子を記録して、最後にまとめて見せる。外には何も送らない */
(function(){
  var d=document,n=+d.currentScript.getAttribute('data-n'),NAMES=['','文字だけ','今のページ','固定の部品なし','動きの script なし'];
  var say=function(t){return d.createTextNode(t)},el=function(t,css,x){var e=d.createElement(t);e.style.cssText=css;if(x)e.appendChild(say(x));return e};
  if(n===3)[].forEach.call(d.querySelectorAll('.hd,.fab,.cta-float,.drawer,.wc-scrim,body>footer,.owner'),function(e){
    if(e.matches('.fab,.cta-float,.drawer,.wc-scrim'))e.style.setProperty('display','none','important');else{e.style.setProperty('position','relative','important');e.style.setProperty('top','auto','important')}});
  /* 測っている間に、別のページへ行かないように（結果のボタンだけ押せる） */
  addEventListener('click',function(e){var x=e.target.closest&&e.target.closest('a,button');if(x&&!x.closest('[data-tkbox]')){e.preventDefault();e.stopPropagation()}},true);
  /* 2か所に残し、中身の多い（新しい）ほうを使う */
  function load(){var a='',b=window.name||'';try{a=sessionStorage.getItem('tkcheck')||''}catch(e){}try{return JSON.parse(b.length>a.length?b:a)||{}}catch(x){return {}}}
  function save(o){var s=JSON.stringify(o);try{sessionStorage.setItem('tkcheck',s)}catch(e){}window.name=s}
  /* 画面の高さの単位が、バーの出入りで変わるか */
  var probe={};['svh','lvh'].forEach(function(u){var e=el('div','position:absolute;left:0;top:0;width:0;visibility:hidden;pointer-events:none;height:100'+u);d.body.appendChild(e);probe[u]=e});
  var t0=0,last=0,F=[],H={},S={},V={},L={},turn=0,shift=0,maxShift=0,y0=scrollY,dir=0,touching=false,a=null,aTop=0,dist=0,doc={},seen=0,ticks=0,over=false;
  addEventListener('touchstart',function(){touching=true;dir=0},{passive:true});['touchend','touchcancel'].forEach(function(k){addEventListener(k,function(){touching=false},{passive:true})});
  d.addEventListener('visibilitychange',function(){if(!d.hidden&&t0&&!over)location.reload()});   /* 途中でほかの画面へ行った時は、測り直す */
  /* 画面の真ん中にある要素を1つ追いかけ、画面から出そうになったら選び直す（毎回探すと、測ること自体が重くなるため） */
  function pick(){var e=d.elementFromPoint(innerWidth/2,innerHeight/2);return e&&e!==d.body&&e!==d.documentElement&&e.tagName!=='MAIN'?e:null}
  function tick(t){
    var y=scrollY,dt=t-last;last=t;if(dt>0)F.push(dt);H[innerHeight]=1;S[probe.svh.offsetHeight]=1;L[probe.lvh.offsetHeight]=1;V[window.visualViewport?Math.round(visualViewport.height):0]=1;doc[d.documentElement.scrollHeight]=1;
    var dy=y-y0;dist+=Math.abs(dy);
    ticks++;var bx=a&&a.getBoundingClientRect();
    if(a){seen++;var m=bx.top,off=Math.abs((m-aTop)+dy);if(off>2){shift++;maxShift=Math.max(maxShift,off)}}   /* 自分で動かしていないのに中身が動いた */
    if(!touching&&Math.abs(dy)>2&&y>40&&y<d.documentElement.scrollHeight-innerHeight-40){var s=dy>0?1:-1;if(dir&&s!==dir)turn++;dir=s}if(touching)dir=0;   /* 指を離したあとに、逆向きへ跳ねた */
    y0=y;if(a&&bx.bottom>60&&bx.top<innerHeight-60)aTop=bx.top;else{a=pick();aTop=a?a.getBoundingClientRect().top:0}
    if(t-t0<10000)requestAnimationFrame(tick);else end()}
  function start(){removeEventListener('scroll',start);t0=last=performance.now();y0=scrollY;requestAnimationFrame(tick)}
  /* 指で触ってから測り始める（読み直した時の、位置の自動の復元で始まらないように） */
  addEventListener('touchstart',function(){addEventListener('scroll',start,{passive:true})},{passive:true,once:true});
  function ks(o){var k=Object.keys(o).map(Number).sort(function(x,y){return x-y});return k.length>1?k[0]+'〜'+k[k.length-1]:''+k[0]}
  function end(){
    over=true;
    var f=F.slice().sort(function(x,y){return x-y}),r={n:n,mid:Math.round(f[f.length>>1]),slow:f.filter(function(x){return x>50}).length,max:Math.round(f[f.length-1]),h:ks(H),hn:Object.keys(H).length,s:ks(S),l:ks(L),v:ks(V),doc:ks(doc),turn:turn,shift:shift,ms:Math.round(maxShift),dist:Math.round(dist),seen:Math.round(seen/ticks*100)};
    var all=load();all[n]=r;save(all);
    var box=el('div','all:initial;position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#1c2b45;color:#fff;font:15px/1.7 sans-serif;padding:20px 20px 28px;box-sizing:border-box;display:block');box.setAttribute('data-tkbox','');
    if(n<4){box.appendChild(el('div','margin-bottom:12px','測り終わりました（'+n+' / 4）。今の画面は、がくがくしましたか？'));
      [['した',1],['しなかった',0]].forEach(function(o){var b=el('a','display:inline-block;margin-right:12px;padding:12px 28px;border-radius:999px;background:#c8963e;color:#1c2b45;font-weight:700;text-decoration:none',o[0]);b.href='../'+(n+1)+'/';b.addEventListener('click',function(){mark(all,o[1])});box.appendChild(b)})}
    else{box.appendChild(el('div','margin-bottom:12px','最後です。今の画面は、がくがくしましたか？'));
      [['した',1],['しなかった',0]].forEach(function(o){var b=el('button','margin-right:12px;padding:12px 28px;border:0;border-radius:999px;background:#c8963e;color:#1c2b45;font:700 15px sans-serif',o[0]);b.addEventListener('click',function(){mark(all,o[1]);show(all)});box.appendChild(b)})}
    d.body.appendChild(box)}
  function mark(all,v){all[n].feel=v;save(all)}
  function show(all){
    d.body.textContent='';d.body.style.cssText='margin:0;padding:14px 14px;background:#fff;color:#1c2b45;font:12px/1.5 sans-serif;min-height:0';d.documentElement.style.background='#fff';scrollTo(0,0);
    d.body.appendChild(el('div','font-size:15px;font-weight:700','この画面をスクリーンショットで送ってください'));
    for(var i=1;i<=4;i++){var r=all[i],p=el('div','margin:8px 0');p.appendChild(el('div','font-weight:700',i+' '+NAMES[i]+'：'+(r?(r.feel===1?'がくがくした':r.feel===0?'しなかった':'答えなし'):'測っていません')));
      if(r)['コマ'+r.mid+'ms 遅れ'+r.slow+' 最長'+r.max+'ms 動'+r.dist+' 逆'+r.turn,'高さ'+r.h+'('+r.hn+') 見'+r.v+' s'+r.s+' l'+r.l,'ずれ'+r.shift+'回 最大'+r.ms+'px 追'+r.seen+'% 頁'+r.doc].forEach(function(x){p.appendChild(el('div','',x))});
      d.body.appendChild(p)}
    var u=navigator.userAgent,m=u.match(/(iPhone OS [\d_]+|Android [\d.]+)/),k=u.match(/Line\/[\d.]+/i),c=u.match(/Chrome\/\d+/);
    d.body.appendChild(el('div','font-size:11px',[screen.width+'x'+screen.height+'@'+devicePixelRatio,m&&m[0],k?k[0]:'LINE の外',c&&c[0]].filter(Boolean).join(' ')));
    var g=el('a','display:inline-block;margin-top:8px;color:#1c2b45','はじめからやり直す');g.href='../';g.setAttribute('data-tkbox','');d.body.appendChild(g)}
})();
