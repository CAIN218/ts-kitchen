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
  addEventListener('popstate',function(){if(closeZoom(true))return;if(back){back();back=null;return}if(history.state&&history.state.wz&&last){open(last[0],last[1],true);return}if(/^#(notice|top)$/.test(location.hash))return;var t=parse(location.hash)||parse('#'+stores[0].id);if(t)show(t)});
  addEventListener('hashchange',function(){if(parse(location.hash)&&clicked){scrollTo({top:toTop(),behavior:'instant'})}clicked=false});
  var clicked=false;
  d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a||mn.contains(a)||a.pathname!==location.pathname||!parse(a.hash))return;
    clicked=true;if(a.hash===location.hash)setTimeout(function(){show(parse(a.hash));scrollTo({top:toTop(),behavior:'instant'});clicked=false},0)});
  if(parse(location.hash))requestAnimationFrame(function(){if(performance.getEntriesByType&&(performance.getEntriesByType('navigation')[0]||{}).type==='navigate')scrollTo({top:toTop(),behavior:'instant'})});

  /* 「ご注文の前にお読みください」：URL は選んだ店舗のまま（読み直しても店舗が変わらない） */
  $('.mn-read a',mn).forEach(function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;var n=d.getElementById('notice');e.preventDefault();history.pushState(null,'','#'+cur);n.focus({preventScroll:true});n.scrollIntoView({block:'start'})})});

  /* ── 画像が読めなかった時：案内と、やり直しのボタン ── */
  function urls(p){var f=p.querySelector('.mn-flow'),o=p.querySelector('.mn-open'),seen=function(e){return e&&getComputedStyle(e).display!=='none'};
    if(seen(f))return ['.t:not(.r):not(.n)','.t.n','.t.r'].map(function(k){var t=f.querySelector(k);return t&&(/url\(["']?(.*?)["']?\)/.exec(getComputedStyle(t).backgroundImage)||[])[1]}).filter(Boolean);
    return $('img',o).filter(function(i){return seen(i)&&seen(i.parentNode)}).map(function(i){return i.getAttribute('src')})}
  /* 右ページの画像は、そこに近づいてから読む */
  function more(p){var f=p.querySelector('.mn-flow'),t=f.querySelector('.t.r');if(!t||f.classList.contains('mn-near')||p._io)return;var on=function(){f.classList.add('mn-near');p._ok=false;watch(p)};
    if(!window.IntersectionObserver)return on();p._io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting})){p._io.disconnect();on()}},{rootMargin:'0px 0px 900px 0px'});p._io.observe(t)}
  function watch(p){more(p);if(p._ok)return;var left=urls(p).map(function(u){return new Promise(function(ok,ng){var i=new Image();i.onload=ok;i.onerror=ng;i.src=u})});
    Promise.all(left).then(function(){p._ok=true;var x=p.querySelector('.mn-err');if(x)x.remove()},function(){fail(p)})}
  function fail(p){var x=p.querySelector('.mn-err');if(x)return;x=d.createElement('p');x.className='mn-err';x.setAttribute('role','alert');x.textContent=L('メニューの画像を表示できませんでした。','The menu image could not be loaded.');
    var b=d.createElement('button');b.type='button';b.textContent=L('もう一度読み込む','Try again');x.appendChild(b);p.insertBefore(x,p.firstChild);
    b.addEventListener('click',function(){x.remove();var q=function(u){return u.replace(/&t=\d+$/,'')+'&t='+Date.now()},f=p.querySelector('.mn-flow');
      $('.t',f).forEach(function(t){var g=getComputedStyle(t).backgroundImage;if(g!=='none')t.style.backgroundImage=g.replace(/url\(["']?(.*?)["']?\)/,function(m,u){return 'url("'+q(u)+'")'})});
      $('img',p).forEach(function(i){i.src=q(i.getAttribute('src'))});watch(p)})}

  /* ── 拡大（ピンチ・ダブルタップ・＋−・ドラッグ・キー）。スマホでは、押した料理の所を大きくして開く ── */
  var v=d.createElement('div');v.className='wc-zoom';v.hidden=true;v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');
  v.innerHTML='<div class="wz-stage"><img alt="" draggable="false"></div><div class="wz-bar"><button type="button" class="wz-out" aria-label="'+L('縮小','Zoom out')+'">−</button><button type="button" class="wz-fit">'+L('全体','Fit')+'</button><button type="button" class="wz-in" aria-label="'+L('拡大','Zoom in')+'">＋</button></div><button type="button" class="wz-close" aria-label="'+L('閉じる','Close')+'">✕</button><p class="wz-hint" role="status"></p>';
  d.body.appendChild(v);
  var stage=v.querySelector('.wz-stage'),im=stage.querySelector('img'),hint=v.querySelector('.wz-hint'),bi=v.querySelector('.wz-in'),bo=v.querySelector('.wz-out'),bf=v.querySelector('.wz-fit'),s=1,x=0,y=0,MAX=8,W=1,H=1,opener=null,last=null,tm=0,back=null,at=0;
  function base(){var w=stage.clientWidth,h=stage.clientHeight,k=Math.min(w/W,h/H);return {k:k,w:W*k,h:H*k,sw:w,sh:h}}
  function apply(anim){var b=base(),mx=Math.max(0,(b.w*s-b.sw)/2),my=Math.max(0,(b.h*s-b.sh)/2);x=Math.min(mx,Math.max(-mx,x));y=Math.min(my,Math.max(-my,y));
    im.style.transition=anim?'transform .28s cubic-bezier(.2,.7,.2,1)':'none';im.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';v.classList.toggle('zoomed',s>1.01);
    var fo=v.contains(d.activeElement)&&d.activeElement;bi.disabled=s>=MAX-.01;bo.disabled=bf.disabled=s<=1.01;if(fo&&fo.disabled)(fo===bi?bo:bi).focus()}
  function zoomAt(ns,cx,cy,anim){ns=Math.min(MAX,Math.max(1,ns));var c=stage.getBoundingClientRect(),px=cx-c.left-c.width/2,py=cy-c.top-c.height/2;x=px-(px-x)*ns/s;y=py-(py-y)*ns/s;s=ns;apply(anim)}
  function mid(){var c=stage.getBoundingClientRect();return [c.left+c.width/2,c.top+c.height/2]}
  function by(f){var c=mid();zoomAt(s*f,c[0],c[1],true)}
  function open(p,box,again){
    last=[p,box];opener=p.querySelector('.mn-open');at=scrollY;W=+p.dataset.w;H=+p.dataset.h;var name=p.querySelector('.mn-open').getAttribute('aria-label');v.setAttribute('aria-label',name);im.alt=name.replace(/を拡大する$| – enlarge$/,'');
    var done=function(){hint.textContent=L('ピンチ・ダブルタップで拡大、ドラッグで移動','Pinch or double-tap to zoom, drag to move');clearTimeout(tm);tm=setTimeout(function(){v.classList.add('hint-off')},2600)};
    hint.textContent=L('読み込み中…','Loading…');v.classList.remove('hint-off');im.onload=done;im.onerror=function(){hint.textContent=L('画像を表示できませんでした。','The image could not be loaded.')};
    im.src=p.dataset.img;v.hidden=false;r.classList.add('wz-open');s=1;x=y=0;
    if(box){var b=base();s=Math.min(MAX,Math.max(1.6,Math.min(b.sw/(box[2]*b.k),b.sh/(box[3]*b.k))));x=-(box[0]+box[2]/2-W/2)*b.k*s;y=-(box[1]+box[3]/2-H/2)*b.k*s}
    apply(false);v.querySelector('.wz-close').focus();history.scrollRestoration='manual';if(!again)history.pushState({wz:1},'',location.href)}
  function closeZoom(byBack){if(v.hidden)return false;v.hidden=true;r.classList.remove('wz-open');clearTimeout(tm);var o=opener,y=at,home=function(){o.focus({preventScroll:true});scrollTo({top:y,behavior:'instant'});setTimeout(function(){if(!v.hidden)return;if(d.activeElement===d.body)o.focus({preventScroll:true});scrollTo({top:y,behavior:'instant'});history.scrollRestoration='auto'},50)};home();if(!byBack&&history.state&&history.state.wz){back=home;history.back()}return true}
  $('.mn-open',mn).forEach(function(a){a.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();var p=a.closest('.mn-p'),t=e.target.closest('.t'),box=null;
    if(t)box=t.dataset.b.split(',').map(Number);
    else if(e.detail&&e.target.tagName==='IMG'){var c=e.target.getBoundingClientRect(),w=+p.dataset.w,h=+p.dataset.h,half=e.target.parentNode.className==='mn-half',k=(half?+e.target.getAttribute('width'):w)/c.width,ox=half&&e.target.previousElementSibling?w-+e.target.getAttribute('width'):0;
      var cx=ox+(e.clientX-c.left)*k,cy=(e.clientY-c.top)*k;box=[cx-w*.2,cy-h*.2,w*.4,h*.4]}
    open(p,box)})});
  v.querySelector('.wz-close').addEventListener('click',function(){closeZoom()});bi.addEventListener('click',function(){by(1.6)});bo.addEventListener('click',function(){by(1/1.6)});bf.addEventListener('click',function(){s=1;x=y=0;apply(true)});
  ['gesturestart','gesturechange','gestureend'].forEach(function(t){d.addEventListener(t,function(e){if(!v.hidden)e.preventDefault()},{passive:false})});
  v.addEventListener('touchend',function(e){var b=e.target.closest('button');if(b){e.preventDefault();b.click()}},{passive:false});
  v.addEventListener('touchmove',function(e){e.preventDefault()},{passive:false});
  d.addEventListener('keydown',function(e){if(v.hidden)return;var k=e.key;
    if(k==='Escape'){e.stopPropagation();closeZoom()}else if(k==='+'||k==='=')by(1.6);else if(k==='-')by(1/1.6);
    else if(/^Arrow/.test(k)){e.preventDefault();if(k==='ArrowLeft')x+=60;if(k==='ArrowRight')x-=60;if(k==='ArrowUp')y+=60;if(k==='ArrowDown')y-=60;apply(true)}
    else if(k==='Tab'){var f=$('button:not(:disabled)',v),i=f.indexOf(d.activeElement);e.preventDefault();f[e.shiftKey?(i<=0?f.length-1:i-1):(i+1)%f.length].focus()}},true);
  stage.addEventListener('wheel',function(e){e.preventDefault();zoomAt(s*Math.exp(-e.deltaY*.0022),e.clientX,e.clientY,false)},{passive:false});
  var pts={},start=null,tap=0,moved=false,dist=function(){var k=Object.keys(pts),a=pts[k[0]],b=pts[k[1]];return [Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2]};
  stage.addEventListener('pointerdown',function(e){stage.setPointerCapture(e.pointerId);if(!Object.keys(pts).length)moved=false;pts[e.pointerId]=[e.clientX,e.clientY];start=Object.keys(pts).length===2?{d:dist()[0],s:s}:null});
  stage.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p)return;var dx=e.clientX-p[0],dy=e.clientY-p[1];pts[e.pointerId]=[e.clientX,e.clientY];if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
    if(start&&Object.keys(pts).length===2){moved=true;var q=dist();zoomAt(start.s*q[0]/start.d,q[1],q[2],false)}else if(Object.keys(pts).length===1&&s>1){x+=dx;y+=dy;apply(false)}});
  function up(e){var one=Object.keys(pts).length===1;delete pts[e.pointerId];if(Object.keys(pts).length<2)start=null;
    if(one&&!moved&&e.type==='pointerup'){var now=Date.now();if(now-tap<320){zoomAt(s>1.01?1:2.5,e.clientX,e.clientY,true);tap=0}else tap=now}}
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  addEventListener('resize',function(){if(!v.hidden)apply(false);else{var p=$('.mn-p:not([hidden])',mn).filter(function(q){return !q.parentNode.hidden})[0];if(p)watch(p)}});
})();
