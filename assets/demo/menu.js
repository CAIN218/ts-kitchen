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
