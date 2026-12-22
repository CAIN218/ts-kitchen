/* お問い合わせの送信（WordPress 用。デモには使わない）。
   画面に出ている3段階のフォームの内容を、隠してある Contact Form 7 のフォームに写して送り、結果を画面に戻す。
   tkSend(画面のフォーム, 送れた時, 入力に問題があった時([{field,message}]), 送れなかった時)
   - 送信中は「入力画面に戻る」も止める（送った中身と画面の中身が食い違わないように）
   - 返事が遅いだけの時は待ち続ける（途中であきらめて送り直すと、同じ問い合わせが2通届くため）
   - reCAPTCHA の印が取れない時も送る。通すかどうかは Contact Form 7 が決め、断られたら入力を残したまま知らせる */
window.tkSend=function(f,ok,bad,ng){
  var d=document,w=d.querySelector('.tk-cf7 form.wpcf7-form'),back=d.querySelector('.wc3-back'),over=false,sent=false,tm=[];
  if(window.tkSend.stop)window.tkSend.stop();   /* 前の回の聞き取りをやめる（1回の返事で2度動かないように） */
  function busy(){return !!(w.wpcf7&&w.wpcf7.status==='submitting')}
  function stop(){over=true;tm.forEach(clearTimeout);d.removeEventListener('wpcf7submit',got);d.removeEventListener('wpcf7grecaptchaexecuted',ready);window.removeEventListener('unhandledrejection',cut)}
  function end(fn,a){if(over)return;stop();if(back)back.disabled=false;fn(a)}
  function got(e){if(!w.parentNode||!w.parentNode.contains(e.target))return;var r=e.detail&&e.detail.apiResponse||{},
      x=(r.invalid_fields||[]).filter(function(i){return f.querySelector('[data-f="'+i.field+'"]')});
    if(r.status==='mail_sent')end(ok);else if(r.status==='validation_failed'&&x.length)end(bad,x);else end(ng)}
  /* 通信が切れると Contact Form 7 は「送信中」のまま止まり、次の送信も受け付けない。印を戻して、もう一度送れるように */
  function lost(){if(w.wpcf7)w.wpcf7.status='init';window.tkSend.fail()}
  function cut(e){if(e.reason&&e.reason.code==='fetch_error'&&busy())lost()}   /* 送信中の時だけ。このページのフォームは1つ */
  if(!w||!window.wpcf7||typeof window.wpcf7.submit!=='function')return ng();
  if(back)back.disabled=true;
  window.tkSend.stop=stop;window.tkSend.fail=function(){end(ng)};   /* 前に送ったものの通信が切れた時も、今待っている画面に知らせる */
  d.addEventListener('wpcf7submit',got);window.addEventListener('unhandledrejection',cut);
  if(busy())return;   /* 前に送ったものの返事がまだ：もう1通は送らず、その返事を待つ */
  var miss=[].some.call(f.querySelectorAll('[data-f]'),function(i){var t=w.querySelector('[name="'+i.getAttribute('data-f')+'"]');if(!t)return true;
    if(i.type==='checkbox'){t.checked=i.checked;return false}
    var v=i.tagName==='SELECT'?i.options[i.selectedIndex].getAttribute('data-send'):i.value;t.value=v;
    return t.tagName==='SELECT'&&t.value!==v});   /* 種類の選択肢が Contact Form 7 と違っていたら、送らずに知らせる */
  if(miss)return end(ng);
  function send(){if(sent||over)return;sent=true;d.removeEventListener('wpcf7grecaptchaexecuted',ready);
    var p=window.wpcf7.submit(w);if(p&&p.then)p.then(null,lost);
    /* 通信が始まらないまま止まった時（reCAPTCHA が読めないなど）は知らせる。聞き取りは続け、遅れて届いたら「完了」に替える（もう1通送らせないため） */
    tm.push(setTimeout(function(){if(!over&&!busy()){if(back)back.disabled=false;ng()}},20000))}
  function ready(){setTimeout(send,0)}
  /* reCAPTCHA の印は2分で切れるので、送る直前に取り直す（取れない時も5秒で送る） */
  var cap=w.querySelector('[name="_wpcf7_recaptcha_response"]');
  if(cap){d.addEventListener('wpcf7grecaptchaexecuted',ready);tm.push(setTimeout(send,5000))}
  w.dispatchEvent(new Event('change',{bubbles:true}));
  if(!cap)send();
};
