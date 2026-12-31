/* お問い合わせの送信（WordPress 用。デモには使わない）。
   画面に出ている3段階のフォームの内容を、隠してある Contact Form 7 のフォームに写して送り、結果を画面に戻す。
   tkSend(画面のフォーム, 送れた時, 入力に問題があった時([{field,message}]), 送れなかった時)
   決まり：
   - 隠したフォームに中身を入れておくのは、結果を待っている間だけ。終わったら空にする。あきらめた回が遅れて動き出しても、
     空のまま送られて Contact Form 7 に断られるので、同じ問い合わせが2通届いたり、直す前の中身が届いたりしない
   - 結果を待っている間は「入力画面に戻る」も止める（送った中身と画面の中身が食い違わないように）
   - 返事が遅いだけの時は待ち続ける。通信そのものを見張り、切れた時・サーバーのエラーの時だけ知らせる
     （Contact Form 7 はこの2つを画面に知らせず「送信中」のまま止まり、次の送信も受け付けなくなる）
   - Turnstile（鍵を入れた時だけ）は、送る直前に人かどうかを確かめる。疑わしい時だけ送信ボタンの上にチェックが出て、済めばそのまま送る
   - reCAPTCHA・Turnstile の印が取れない時の判断は Contact Form 7 に任せる。断られたら、入力を残したまま知らせる */
(function(){
  var d=document,live=null,held=false,flight=0;
  function form(){return d.querySelector('.tk-cf7 form.wpcf7-form')}
  function busy(w){return !!(w.wpcf7&&w.wpcf7.status==='submitting')}
  function field(w,n){return w.querySelector('[name="'+n+'"]')}
  /* 送信の通信だけを見張る。Contact Form 7 は同時に1つしか送らないので、始まった時に待っている回のものと決まる */
  function watch(){
    if(window.fetch.tk)return;var real=window.fetch;
    window.fetch=function(u,o){
      var p=real.apply(this,arguments);
      if(/contact-forms(\/|%2F)\d+(\/|%2F)feedback(?!\/|%2F)/i.test(String(u&&u.url||u))&&o&&/post/i.test(o.method||'')){
        var me=++flight,of=live;if(of)of.seen=true;
        /* 通信が切れた・サーバーのエラー・読めない返事。どれも Contact Form 7 は途中でやめて、結果を知らせない。
           読める返事なら必ず結果の知らせ（wpcf7submit）が来るので、ここでは何もしない（時間では決めない） */
        var lost=function(){var w=form();if(me!==flight)return;if(w&&busy(w))w.wpcf7.status='init';if(of)of.fail()};
        p.then(function(r){return r.ok&&r.clone().text().then(function(t){try{return !!JSON.parse(t).status}catch(e){return false}})}).then(function(good){if(!good)lost()},lost)}
      return p};
    window.fetch.tk=1}
  /* 送る直前に Turnstile で確かめる。Contact Form 7 の置き場所は隠してあるので、見えている確認画面のほうに出す。next(印) は1回だけ。戻り値は片付け */
  function human(w,next){
    var host=w.querySelector('.wpcf7-turnstile'),btn=d.querySelector('.wc3-send'),en=/^en/i.test(d.documentElement.lang),box,id,tm,done=false,left=40;
    if(!host||!btn){next(null);return function(){}}
    function fin(v){if(done)return;done=true;clearTimeout(tm);next(v||'')}
    function draw(){
      if(done)return;
      if(!window.turnstile||!window.turnstile.render){if(left--)tm=setTimeout(draw,200);else fin('');return}
      box=d.createElement('div');box.className='tk-human';box.innerHTML='<p role="status" tabindex="-1"></p><div></div>';btn.parentNode.parentNode.insertBefore(box,btn.parentNode);
      tm=setTimeout(function(){fin('')},20000);
      try{id=window.turnstile.render(box.lastChild,{sitekey:host.getAttribute('data-sitekey'),appearance:'interaction-only',size:'flexible',theme:'light',language:en?'en':'ja','response-field':false,
        callback:fin,'error-callback':function(){fin('');return true},'unsupported-callback':function(){fin('')},
        'before-interactive-callback':function(){clearTimeout(tm);if(done)return;tm=setTimeout(function(){fin('')},120000);
          box.className='tk-human on';box.firstChild.textContent=en?'Please complete the check below. Your message will then be sent automatically.':'下の確認をお願いします。終わると、そのまま送信されます。';box.firstChild.focus({preventScroll:true});box.scrollIntoView({block:'center'})}})}catch(e){fin('')}}
    draw();
    /* Contact Form 7 も同じ知らせで reset するので、消すのはそのあと */
    return function(){done=true;clearTimeout(tm);if(!box)return;box.hidden=true;setTimeout(function(){if(id!==undefined&&window.turnstile)try{window.turnstile.remove(id)}catch(e){}box.remove()},0)}}
  window.tkSend=function(f,ok,bad,ng){
    var w=form(),back=d.querySelector('.wc3-back'),me={seen:false},over=false,sent=false,tm=[],tidy=null,mark=null;
    if(held)return;
    if(live||!w||!window.wpcf7||typeof window.wpcf7.submit!=='function'||!window.fetch)return ng();
    var names=[].map.call(f.querySelectorAll('[data-f]'),function(i){return i.getAttribute('data-f')});
    function empty(){names.forEach(function(n){var t=field(w,n);if(t){if(t.type==='checkbox')t.checked=false;else t.value=''}})}
    function end(fn,a){if(over)return;over=true;live=null;held=false;tm.forEach(clearTimeout);d.removeEventListener('wpcf7submit',got);d.removeEventListener('wpcf7grecaptchaexecuted',ready);empty();if(mark)mark.value='';if(tidy)tidy();if(back)back.disabled=false;fn(a)}
    function got(e){if(!w.parentNode||!w.parentNode.contains(e.target))return;var r=e.detail&&e.detail.apiResponse||{},x=r.invalid_fields||[];
      if(r.status==='mail_sent')end(ok);
      else if(r.status==='validation_failed'&&x.length&&x.every(function(i){return names.indexOf(i.field)>=0}))end(bad,x);
      else end(ng)}
    function send(){if(sent||over||me.seen)return;sent=true;window.wpcf7.submit(w);
      /* 通信が始まらないまま止まった時（reCAPTCHA が読めないなど） */
      tm.push(setTimeout(function(){if(me.seen)return;if(busy(w))w.wpcf7.status='init';end(ng)},20000))}
    function ready(){tm.push(setTimeout(send,0))}
    function start(){   /* 先に人かどうかを確かめ、済んでから中身を写す（待っている間に、あきらめた回が動き出しても空のまま） */
      tidy=human(w,function(v){if(!over)go(v)});
      if(over)tidy()}
    function go(v){
      if(over)return;
      if(busy(w)){tm.push(setTimeout(function(){go(v)},200));return}   /* あきらめた回が、空のまま今ちょうど送られている：終わるのを待つ */
      var miss=[].some.call(f.querySelectorAll('[data-f]'),function(i){var t=field(w,i.getAttribute('data-f'));if(!t)return true;
        if(i.type==='checkbox'){t.checked=i.checked;return false}
        var v=i.tagName==='SELECT'?i.options[i.selectedIndex].getAttribute('data-send'):i.value;t.value=v;
        return t.tagName==='SELECT'&&t.value!==v});   /* 種類の選択肢が Contact Form 7 と違っていたら、送らずに知らせる */
      if(miss)return end(ng);
      if(v!==null){mark=field(w,'_wpcf7_turnstile_response');if(!mark){mark=d.createElement('input');mark.type='hidden';mark.name='_wpcf7_turnstile_response';w.appendChild(mark)}mark.value=v}
      d.addEventListener('wpcf7submit',got);live=me;
      /* reCAPTCHA の印は2分で切れるので、送る直前に取り直す（取れない時も5秒で先へ） */
      var cap=field(w,'_wpcf7_recaptcha_response');
      if(cap){d.addEventListener('wpcf7grecaptchaexecuted',ready);tm.push(setTimeout(send,5000))}
      w.dispatchEvent(new Event('change',{bubbles:true}));
      if(!cap)send()}
    me.fail=function(){end(ng)};held=true;if(back)back.disabled=true;watch();start()};
})();
