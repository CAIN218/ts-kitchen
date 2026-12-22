/* お問い合わせの送信（WordPress 用。デモには使わない）。
   画面に出ている3段階のフォームの内容を、隠してある Contact Form 7 のフォームに写して送り、結果を画面に戻す。
   tkSend(画面のフォーム, 送れた時, 入力に問題があった時([{field,message}]), 送れなかった時) */
window.tkSend=function(f,ok,bad,ng){
  var d=document,w=d.querySelector('.tk-cf7 form.wpcf7-form'),over=false,tm=0;
  function end(fn,a){if(over)return;over=true;clearTimeout(tm);d.removeEventListener('wpcf7submit',got);fn(a)}
  function got(e){if(!w.parentNode||!w.parentNode.contains(e.target))return;var r=e.detail&&e.detail.apiResponse||{};
    if(r.status==='mail_sent')end(ok);else if(r.status==='validation_failed'&&r.invalid_fields&&r.invalid_fields.length)end(bad,r.invalid_fields);else end(ng)}
  if(!w||!window.wpcf7||typeof window.wpcf7.submit!=='function')return ng();
  var miss=[].some.call(f.querySelectorAll('[data-f]'),function(i){var t=w.querySelector('[name="'+i.getAttribute('data-f')+'"]');if(!t)return true;
    if(i.type==='checkbox'){t.checked=i.checked;return false}
    var v=i.tagName==='SELECT'?i.options[i.selectedIndex].getAttribute('data-send'):i.value;t.value=v;
    return t.tagName==='SELECT'&&t.value!==v});   /* 種類の選択肢が Contact Form 7 と違っていたら、送らずに知らせる */
  if(miss)return ng();
  d.addEventListener('wpcf7submit',got);tm=setTimeout(function(){end(ng)},45000);
  function send(){if(sent||over)return;sent=true;d.removeEventListener('wpcf7grecaptchaexecuted',ready);
    /* 通信が切れると Contact Form 7 は「送信中」のまま止まり、次の送信も受け付けない。印を戻して、もう一度送れるように */
    if(w.wpcf7&&w.wpcf7.status==='submitting')w.wpcf7.status='init';
    var p=window.wpcf7.submit(w);if(p&&p.then)p.then(null,function(){end(ng)})}
  function ready(){setTimeout(send,0)}
  /* reCAPTCHA の印は2分で切れるので、送る直前に取り直す（取れない時も5秒で送る。通すかどうかは Contact Form 7 が決める） */
  var sent=false,cap=w.querySelector('[name="_wpcf7_recaptcha_response"]');
  if(cap){d.addEventListener('wpcf7grecaptchaexecuted',ready);setTimeout(send,5000)}
  w.dispatchEvent(new Event('change',{bubbles:true}));
  if(!cap)send();
};
