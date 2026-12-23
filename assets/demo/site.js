/* 確認用デモ（demo/）の共通の動き */
(function(){
  var d=document;
  /* プライバシーポリシーの目次：PC では開いておく（スマホは閉じた形から） */
  var toc=d.querySelector('.pv-toc');if(toc&&window.matchMedia){var mq=matchMedia('(min-width:1101px)'),set=function(){toc.open=mq.matches};set();mq.addEventListener?mq.addEventListener('change',set):mq.addListener(set)}
  /* トップ（指で触る画面）：最初の画面の高さを開いた時の高さで止める（使うのは site.css の --fv-h）。測り直すのは、画面を回すなどで幅が変わった時だけ
     （幅は拡大しても変わらない clientWidth で見る） */
  var hero=d.body.getAttribute('data-page')==='index'&&d.querySelector('.hero');
  if(hero&&window.matchMedia&&matchMedia('(hover:none) and (pointer:coarse)').matches){
    var r=d.documentElement,w=r.clientWidth,wait=0,
        hold=function(){wait=0;r.style.setProperty('--fv-h',hero.getBoundingClientRect().height+'px')};
    hold();
    addEventListener('resize',function(){if(r.clientWidth===w&&!wait)return;w=r.clientWidth;r.style.removeProperty('--fv-h');clearTimeout(wait);wait=setTimeout(hold,300)});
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
