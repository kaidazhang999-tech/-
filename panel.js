let guideTab='t',guideId='';
function guideFor(p){
  if(typeof SHISHI_GUIDE==='undefined'||hide)return '';
  const g=SHISHI_GUIDE[p.id];
  if(!g)return '';
  const active=guideTab==='b'&&!g.b&&!g.who?'t':guideTab;
  const tabs=[['t','译文'],['n','注释'],['a','赏析']];
  if(g.b||g.who)tabs.push(['b',g.b?'背景':'作者']);
  return `<section class="guide" aria-label="诗词解读">
    <div class="readerTabs">${tabs.map(([key,label])=>`<button type="button" data-guide="${key}" aria-pressed="${key===active}" aria-controls="guideText">${label}</button>`).join('')}</div>
    <div id="guideText" aria-live="polite" ${active?'':'hidden'}>${guideBody(g,active)}</div>
  </section>`;
}
function guideBody(g,k){
  if(!k)return '';
  const paragraphs=str=>str.split(/\n+/).filter(Boolean).map(line=>'<p>'+esc(line)+'</p>').join('');
  const ai='<small class="guideHint">由 AI 生成，仅供参考</small>';
  const lib='<a href="https://github.com/byj233/ChinesePoetryLibrary" target="_blank" rel="noopener noreferrer">ChinesePoetryLibrary</a>';
  const db='<a href="https://github.com/yxcs/poems-db" target="_blank" rel="noopener noreferrer">poems-db</a>';
  let body='',sources=[],generated=true;
  if(k==='b'){
    if(g.b)body='<h3>读前小记</h3>'+paragraphs(g.b)+ai;
    if(g.who)body+='<h3>关于'+esc(g.who)+'</h3>'+paragraphs(SHISHI_BIOS[g.who])+'<small class="guideHint">作者资料节选自 <a href="https://github.com/chinese-poetry/chinese-poetry" target="_blank" rel="noopener noreferrer">chinese-poetry</a></small>';
    return body;
  }
  if(k==='n'){
    generated=g.n.some(n=>!n[2]);
    if(g.n.some(n=>n[2]))sources.push(db);
    body='<dl>'+g.n.map(([w,m,h])=>'<div><dt>'+esc(w)+'</dt><dd>'+esc(m)+(h?'':'<small> · AI 生成</small>')+'</dd></div>').join('')+'</dl>';
  }else{
    if(k==='a'&&g.tags.length)body='<div class="guideTags">'+g.tags.map(esc).join('　·　')+'</div>';
    body+=paragraphs(g[k]);
  }
  if(g.ref&&generated)sources.push(lib);
  if(g.link)sources.push('<a href="https://www.gushiwen.cn/shiwenv_'+g.link+'.aspx" target="_blank" rel="noopener noreferrer">古诗文网原篇 ↗</a>');
  if(sources.length)body+='<div class="guideRef">'+sources.join('　')+'</div>';
  if(generated)body+=k==='n'?'<small class="guideHint">标有 AI 的注释由 AI 生成，仅供参考</small>':ai;
  return body;
}
$('view').addEventListener('click',e=>{
  const b=e.target.closest('[data-guide]');
  if(!b)return;
  const panel=b.closest('.guide');
  guideId=$('view').querySelector('[data-fav]').dataset.fav;
  guideTab=b.dataset.guide;
  panel.querySelectorAll('[data-guide]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  const area=$('guideText');
  area.innerHTML=guideBody(SHISHI_GUIDE[guideId],guideTab);
  area.hidden=!guideTab;
  if(innerWidth<900&&guideTab&&innerHeight-panel.getBoundingClientRect().top<340)panel.scrollIntoView({behavior:quiet()?'instant':'smooth',block:'start'});
});

