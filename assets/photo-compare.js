/* デモだけ：写真の載せ方を見比べる切り替え（2026-12-22 yuga「前のと比較できるように」）。決まったら消す。WordPress には持っていかない
   compare.html だけで読み込む（tools/photo_compare.py）。左下に「新しい／前の」を出す。切り替えても、見ていた場所のまま */
(function(){
  var m=/[?&]photo=(new|old)\b/.exec(location.search)||['','new'];
  var d=document,en=d.documentElement.lang==='en',KEY='tsk-photo-pos';
  function secs(){return [].filter.call(d.querySelectorAll('main>section,body>section,main>.hero'),function(e){return e.offsetHeight>0})}
  function save(){
    var y=innerHeight*.4,L=secs();
    for(var i=0;i<L.length;i++){var b=L[i].getBoundingClientRect();if(b.top<=y&&b.bottom>y){try{sessionStorage.setItem(KEY,i+','+(y-b.top)/b.height)}catch(e){}return}}
  }
  function restore(){
    var s;try{s=sessionStorage.getItem(KEY)}catch(e){}if(!s)return;
    var p=s.split(','),e=secs()[+p[0]];if(!e)return;var b=e.getBoundingClientRect();
    scrollTo({top:b.top+scrollY+b.height*p[1]-innerHeight*.4,behavior:'instant'});
  }
  var nav=d.createElement('nav');nav.className='photo-cmp';nav.setAttribute('aria-label',en?'Compare photo layouts':'写真の載せ方を比べる');
  [['new',en?'New':'新しい'],['old',en?'Before':'前の']].forEach(function(x){
    var a=d.createElement('a');a.textContent=x[1];a.href='?photo='+x[0];
    if(x[0]===m[1])a.setAttribute('aria-current','true');
    a.addEventListener('click',save);nav.appendChild(a);
  });
  d.body.appendChild(nav);
  var saved;try{saved=sessionStorage.getItem(KEY)}catch(e){}
  if(saved){history.scrollRestoration='manual';restore();addEventListener('load',function(){restore();try{sessionStorage.removeItem(KEY)}catch(e){}})}
})();
