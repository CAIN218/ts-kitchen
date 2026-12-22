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
  addEventListener('load',function(){(d.fonts&&d.fonts.ready||Promise.resolve()).then(function(){var c=d.querySelector('link[href*="assets/pub/top.css"]');if(!c)return;
    var l=d.createElement('link');l.rel='stylesheet';l.href=c.href.replace(/top\.css.*$/,'@@REST@@');c.parentNode.insertBefore(l,c)})});
})();
