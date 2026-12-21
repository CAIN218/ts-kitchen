/* お知らせ一覧（warm-c/news/）：カテゴリの絞り込み、その場での開閉、10件ごとのページ切り替え。
   状態は URL（?cat=menu&page=2、#お知らせのid）に残すので、再読み込みや共有でも同じ表示になる */
(function(){
  var d=document,list=d.getElementById('nw-list');if(!list)return;
  var PER=10,GROUP={important:['important','hours']},en=(d.documentElement.lang||'').indexOf('en')===0,L=function(j,e){return en?e:j};
  var items=[].slice.call(list.children),tabsBox=d.querySelector('.nw-tabs'),tabs=[].slice.call(tabsBox.querySelectorAll('button')),
      pager=d.querySelector('.nw-pager'),none=d.querySelector('.nw-none'),status=d.querySelector('.nw-status'),cat='all',page=1;

  function set(li,open){var b=li.querySelector('button.nw-row'),p=li.querySelector('.nw-panel');if(!b)return;
    b.setAttribute('aria-expanded',open?'true':'false');p.inert=!open;li.classList.toggle('is-open',open)}
  function match(li){var c=li.getAttribute('data-cat');return cat==='all'||(GROUP[cat]||[cat]).indexOf(c)>-1}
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
