const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tab=0,detail=null,hide=false,dailyPages=[],readingPages=[],dailyIndex=0,drag=null,previousScroll=0;
const db=[...CLASSICS,...POEMS].map(simplePoem),lookup=new Map(db.map(p=>[p.id,p]));
const get=id=>lookup.get(id),state=id=>store.items[id]||{},edit=id=>store.items[id]??={};
const identity=p=>p?(p.key||p.a+'|'+p.v.split(/[，。！？、；：\n]/)[0]):'';
const verseKey=p=>p.v.replace(/[^\p{L}\p{N}]/gu,'');
const dayKey=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
let date=new Date(),day=dayKey(date);
const STORE='shishi-v1', DATA_CACHE='shishi-data-v1';
const dataURL=i=>new URL('data/'+i+'.json',location.href).href;
let store={items:{},days:{}},locked=false,toastTimer;
function toast(msg){
  clearTimeout(toastTimer);$('toast').textContent=msg;
  toastTimer=setTimeout(()=>$('toast').textContent='',2600);
}
function save(){
  if(locked){toast('记录暂未写入，请先导出备份');return false}
  try{localStorage.setItem(STORE,JSON.stringify(store));return true}
  catch{toast('保存失败，请检查浏览器存储或导出备份');return false}
}
// Don't let a stale reader tab silently overwrite a newer backup or notes.
function changedElsewhere(event){
  if(event.key!==STORE&&event.key!==null)return;
  if(event.newValue===JSON.stringify(store))return;
  locked=true;
  const banner=$('storageWarning');
  banner.hidden=false;
  banner.innerHTML='<span>其他页面更改了学习记录，当前页已暂停保存。需要保留本页改动时，请先导出。</span><button data-backup>导出本页</button><button id="readLatest">重新载入</button>';
  $('readLatest').onclick=()=>location.reload();
}
function readStore(){
  try{
    const raw=localStorage.getItem(STORE);
    if(raw)store=cleanBackup(JSON.parse(raw));
  }catch{locked=true}
  store.lists??=[];store.prefs??={};
}
const pending=new Map();
async function load(id){
  if(get(id))return get(id);
  const m=/^b(\d+)-(\d+)$/.exec(id);
  if(!m)return null;
  const i=+m[1],url=dataURL(i);
  if(!pending.has(i))pending.set(i,(async()=>{
    const c=await window.caches?.open(DATA_CACHE).catch(()=>null);
    const r=await c?.match(url)||await fetch(url);
    if(!r.ok)throw Error('无法读取分卷');
    return r.json();
  })().finally(()=>pending.delete(i)));
  const p=(await pending.get(i))[+m[2]];
  if(p?.id!==id)throw Error('分卷编号不符');
  lookup.set(id,simplePoem(p));return p;
}
let unavailable=0;
async function reloadSaved(){
  const ids=new Set([...Object.keys(store.items),...Object.values(store.days),...store.lists.flatMap(l=>l.ids)]);
  const groups=new Map();
  for(const id of ids)if(!get(id)){
    const key=id.split('-')[0];
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(id);
  }
  let queue=[...groups.values()];
  const worker=async()=>{while(queue.length)await Promise.allSettled(queue.shift().map(load))};
  await Promise.all([worker(),worker(),worker()]);
  unavailable=[...ids].filter(id=>!get(id)).length;
}
function sheet(title,body){
  const el=$('sheet');
  el.innerHTML=`<div class="setting-head"><h2 id="sheetTitle">${esc(title)}</h2>${tool('close','关闭','data-close')}</div>${body}`;
  if(!el.open)el.showModal();
  el.scrollTop=0;
}
function homeFilter(){
  const keys=new Set(),texts=new Set();
  for(const [id,item] of Object.entries(store.items)){
    if(item.status!=='familiar')continue;
    const p=get(id);
    if(p){keys.add(identity(p));texts.add(verseKey(p))}
  }
  return p=>!!p&&state(p.id).status!=='familiar'&&!keys.has(identity(p))&&!texts.has(verseKey(p));
}
function daily(){
  const previous=dailyIndex>0?dailyPages[dailyIndex]:null,visible=homeFilter();
  if(!visible(get(store.days[day]))){
    const used=new Set(Object.values(store.days).map(id=>identity(get(id))));
    const done=new Set(Object.keys(store.items).filter(id=>state(id).status==='done').map(id=>identity(get(id))));
    const all=CLASSICS.filter(visible);
    let available=all.filter(p=>!used.has(identity(p))&&!done.has(identity(p)));
    if(!available.length)available=all.filter(p=>!done.has(identity(p)));
    if(!available.length)available=all;
    const tier=Math.min(...available.map(p=>p.tier));
    let pool=available.filter(p=>p.tier===tier);
    if(pool.length){
      const first=!Object.keys(store.days).length&&pool.find(p=>p.t==='山居秋暝');
      store.days[day]=(first||pool[Math.floor(Math.random()*pool.length)]).id;
      save();
    }
  }
  const today=get(store.days[day]),hasToday=visible(today);
  dailyPages=hasToday?[today.id,...CLASSICS.filter(p=>visible(p)&&identity(p)!==identity(today)).map(p=>p.id)]:[];
  const retained=dailyPages.indexOf(previous);
  dailyIndex=retained>=0?retained:Math.max(0,Math.min(dailyIndex,dailyPages.length-1));
  const history=[...new Set(Object.values(store.days).reverse())].filter(id=>id!==store.days[day]).map(get).filter(visible);
  const lunar=lunarDate(date);

  const when=date.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'});
  return `<div class="dayline"><h1>${dailyIndex?'精选诗篇':'每日一诗'}</h1>
    ${dailyIndex?'<button class="link" data-tab="0">回到今日</button>':''}
    <button class="plain dateButton" data-calendar title="打开诗历">${icon('calendar')}${when}${lunar?'　农历'+lunar:''}</button></div>
    ${reader(dailyPages[dailyIndex],dailyPages)}
    ${history.length?`<section class="history"><h2>往日诗篇</h2>${list(history)}</section>`:''}`;
}
function linesOf(p){
  return p.v.split(/\n+/).map(s=>s.trim()).filter(Boolean);
}
function textLines(p){
  return linesOf(p).map(line=>`<div>${(line.match(/[^，。！？、；：]+[，。！？、；：]*|[，。！？、；：]+/gu)||[line]).map(s=>`<span>${esc(hide?s.replace(/[^\s，。！？、；：]/gu,'□'):s)}</span>`).join('')}</div>`).join('');
}
function card(p){
  if(!p)return '<div class="empty"><h2>精选诗篇都已熟悉</h2><button data-tab="1">去寻诗</button></div>';
  const s=state(p.id),id=p.id;
  return `<article class="paper">
    <div class="paperTools"><span>${esc(p.source||p.n||p.d+'诗词')}</span>${p.v.length>72||linesOf(p).length>5?tool('more','阅读工具','data-quick-tools'):''}
    ${tool(document.body?.classList.contains('focus')?'close':'expand',document.body?.classList.contains('focus')?'退出专注':'专注阅读','data-focus')}
    ${tool('mark',s.fav?'取消收藏':'收藏',`data-fav="${id}" aria-pressed="${!!s.fav}"`)}</div>
    <div class="poem"><h2>${esc(p.t)}</h2>
    <button class="by" data-author="${esc(p.a)}" title="查看同作者作品">${esc(p.d)} <em>·</em> ${esc(p.a)}</button>
    <div class="verse">${textLines(p)}</div></div>
    <div class="land" aria-hidden="true"></div>
  </article>`;
}
function reader(id,pages){
  const p=get(id),i=pages.indexOf(id);
  if(!p)return card(p);
  const s=state(id),multi=pages.length>1&&i>=0;
  return `<div class="reading"><section class="primary">
    <div class="folio">${card(p)}</div>
    <div class="pager">
    ${multi?`${tool('left','上一首','data-turn="-1" '+(i===0?'disabled':''))}
    <span aria-live="polite"><b>${i+1}</b> / ${pages.length}</span>
    ${tool('right','下一首','data-turn="1" '+(i===pages.length-1?'disabled':''))}`:''}
    <div class="spacer"></div>
    ${multi?tool('shuffle','随机一首','data-random'):''}
    ${hide?'':`${tool('quote','摘句','data-quote')}${tool('share','分享诗笺','data-share')}`}
    <button class="plain" data-hide>${icon(hide?'eye':'hide')}${hide?'显示':'遮文'}</button></div>
    <div class="practice">
    <button class="on" data-practice="${id}">${icon('book')}逐句背诵</button>
    <button data-progress="${id}">${({learning:'背诵中',done:'已背诵',familiar:'已熟悉'})[s.status]||'学习状态'}<span>⌄</span></button>
    <button data-add="${id}">${icon('list')}诗单</button>
    </div>
    </section>
    <aside>${guideFor(p)}
    ${hide?'<p class="muted">遮文时暂时收起解读和笔记。</p>':`<section class="jot"><h3>${icon('edit')}我的笔记<small id="saved">${s.note?'已保存':''}</small></h3>
    <textarea data-note="${id}" aria-label="我的笔记" placeholder="记下一点此刻的感悟…">${esc(s.note)}</textarea></section>`}
    </aside></div>`;
}
const current=()=>get(detail||dailyPages[dailyIndex]);
function render(){
  drag=null;
  if(typeof history!=='undefined'&&history.state?.reader&&detail!==history.state.id)
    history.replaceState(detail?{...history.state,id:detail}:{tab},'');
  if(tab!==1||detail)cancelSearch();
  $('nav').innerHTML=['今日','寻诗','诗库','复习'].map((n,i)=>`<button data-tab="${i}" ${tab===i?'aria-current="page" class="on"':''}>${icon(['today','search','book','review'][i])}${n}</button>`).join('');
  const v=$('view');
  if(detail)v.innerHTML=`<div class="dayline"><button class="plain" data-back>${icon('left')}返回${['今日','寻诗','诗库','复习'][tab]}</button></div>`+reader(detail,readingPages);
  else if(tab===0)v.innerHTML=daily();
  else if(tab===1)renderExplore(v);
  else if(tab===2)renderLibrary(v);
  else renderReview(v);
  document.title=(detail?get(detail).t:['每日一诗','寻诗','我的诗库','温故'][tab])+' · 拾诗';
}
function go(index){
  tab=index;dailyIndex=0;detail=null;hide=false;guideTab='t';
  document.body.classList.remove('focus');render();window.scrollTo(0,0);
}
function openPoem(id,pages){
  if(!get(id))return toast('当前分卷不可用，请联网重试');
  previousScroll=scrollY;
  history.replaceState({tab,offset:previousScroll},'');
  history.pushState({reader:true,id,tab},'');
  readingPages=[...new Set(pages||Array.from($('view').querySelectorAll('[data-open]'),el=>el.dataset.open))].filter(key=>get(key));
  if(!readingPages.includes(id))readingPages=[id];
  detail=id;hide=false;guideTab='t';render();window.scrollTo(0,0);
}
function back(){
  if(history.state?.reader){history.back();return}
  detail=null;hide=false;guideTab='t';document.body.classList.remove('focus');
  render();window.scrollTo(0,previousScroll);
}
function setStatus(id,value){
  const s=edit(id);s.status=s.status===value?'':value;
  if(s.status==='familiar'){
    if(tab===0){if(detail){detail=null;dailyIndex=0}hide=false;guideTab='t'}
    s.review={...s.review,weight:0};
  }else if(s.review?.weight===0)s.review={...s.review,weight:1,last:Date.now()};
  if(reviewRound?.id===id&&s.status!=='done')reviewRound=null;
  s.updated=Date.now();save();render();
  if(tab===0&&s.status==='familiar'){
    const next=$('view').querySelector('article')||$('view');
    if(next.getBoundingClientRect().top<0)next.scrollIntoView({block:'start'});
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('calendar' in d)return calendar();
  if('quickTools' in d)return quickTools();
  if('close' in d)return b.closest('dialog').close();
  if(d.tab!==undefined)return go(+d.tab);
  if(d.open)return openPoem(d.open);
  if('back' in d)return back();
  if(d.turn)return turnPage(+d.turn);
  if('random' in d){
    const arr=detail?readingPages:dailyPages,prev=detail?arr.indexOf(detail):dailyIndex;
    const i=(prev+1+Math.floor(Math.random()*(arr.length-1)))%arr.length;
    if(detail)detail=arr[i];else dailyIndex=i;
    guideTab='t';render();window.scrollTo(0,0);return;
  }
  if(d.fav){
    const s=edit(d.fav);s.fav=!s.fav;s.updated=Date.now();
    b.setAttribute('aria-pressed',s.fav);b.title=s.fav?'取消收藏':'收藏';b.setAttribute('aria-label',b.title);
    if(save())toast(s.fav?'已收藏到我的诗库':'已取消收藏');return;
  }
  if(d.progress){
    sheet('学习状态',`<p>${esc(get(d.progress).t)} · 再点一次可取消标记</p>${[['learning','背诵中'],['done','已背诵'],['familiar','已熟悉']].map(([v,n])=>`<button data-state="${d.progress}" data-value="${v}" class="${state(d.progress).status===v?'on':''}">${n}</button>`).join('')}<p>已背诵的诗会加入默写复习。已熟悉的诗会从今日推荐和复习中移除。</p>`);
    return;
  }
  if(d.state){$('sheet').close();return setStatus(d.state,d.value)}
  if('hide' in d){hide=!hide;render();$('view').querySelector('article').scrollIntoView({block:'nearest'})}
  if('focus' in d){
    const active=document.body.classList.toggle('focus');
    b.innerHTML=icon(active?'close':'expand');b.title=active?'退出专注':'专注阅读';b.setAttribute('aria-label',b.title);
    window.scrollTo(0,0);
  }
});
document.addEventListener('input',e=>{
  const id=e.target.dataset.note;
  if(id){
    const s=edit(id);s.note=e.target.value;s.updated=Date.now();
    $('saved').textContent=save()?'已保存':'未保存';
  }
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if(document.body.classList.contains('focus'))document.querySelector('[data-focus]')?.click();
  else if(detail)back();
});
async function init(){
  readStore();applyPrefs();$('settings').innerHTML=icon('settings');
  window.addEventListener('storage',changedElsewhere);
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  history.replaceState({tab},'');
  window.addEventListener('popstate',e=>{
    document.querySelector('dialog[open]')?.close();
    document.body.classList.remove('focus');
    hide=false;guideTab='t';
    if(Number.isInteger(e.state?.tab))tab=e.state.tab;
    detail=e.state?.reader&&get(e.state.id)?e.state.id:null;
    render();window.scrollTo(0,e.state?.offset||0);
  });
  if(Object.keys(store.items).length||store.lists.length||Object.keys(store.days).length)await reloadSaved();
  render();
  if(locked){
    $('storageWarning').hidden=false;
    $('storageWarning').textContent='存储不可用或旧记录无法识别，已暂停写入。可在设置中导出本页记录或恢复有效备份。';
  }
  function checkDay(){
    const now=new Date();
    if(document.hidden||day===dayKey(now)||document.querySelector('dialog[open]')||document.activeElement?.matches('textarea,input'))return;
    day=dayKey(now);date=now;
    if(!tab&&!detail)go(0);
    else if(tab===3&&!reviewRound&&!detail)render();
  }
  document.addEventListener('visibilitychange',checkDay);
  window.setInterval(checkDay,60000);
}
function lunarDate(d){
  try{
    const fmt=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{month:'long',day:'numeric'});
    if(fmt.resolvedOptions().calendar!=='chinese')return '';
    const parts=fmt.formatToParts(d);
    const month=parts.find(p=>p.type==='month').value;
    const n=Number(parts.find(p=>p.type==='day').value);
    const dayName=['','初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'][n];
    return dayName?month+dayName:'';
  }catch{return ''}
}
function calendar(month=new Date(date.getFullYear(),date.getMonth(),1)){
  const y=month.getFullYear(),m=month.getMonth();
  const visible=homeFilter(),start=(month.getDay()+6)%7;
  const count=new Date(y,m+1,0).getDate(),days=[];
  let body='<span></span>'.repeat(start);
  for(let n=1;n<=count;n++){
    const key=dayKey(new Date(y,m,n)),p=get(store.days[key]),available=visible(p);
    if(available)days.push(p.id);
    body+=`<button class="${key===day?'on':''}" data-day="${key}" ${available?'':'disabled'} aria-label="${n}日${available?' '+esc(p.t):''}">${n}</button>`;
  }
  const jump=delta=>calendar(new Date(y,m+delta,1));
  const older=Object.keys(store.days).some(k=>{const [yy,mm]=k.split('-').map(Number);return yy<y||yy===y&&mm<m+1});
  sheet('诗历',`<div class="sectionHead">${tool('left','上个月',older?'data-prev-month':'disabled')}<h3>${y} 年 ${m+1} 月</h3>${tool('right','下个月',new Date(y,m+1,1)<=date?'data-next-month':'disabled')}</div>
    <div class="month">${[...'一二三四五六日'].map(n=>'<small>'+n+'</small>').join('')}${body}</div>
    <p>本月有 ${days.length} 首可重读。点选日期查看当天的推荐，已熟悉的诗可在诗库中找回。</p>
    <div id="calendarPoem"></div>`);
  const panel=$('sheet');
  panel.querySelector('[data-prev-month]')?.addEventListener('click',()=>jump(-1));
  panel.querySelector('[data-next-month]')?.addEventListener('click',()=>jump(1));
  for(const b of panel.querySelectorAll('[data-day]:not(:disabled)')){
    b.onclick=()=>{
      for(const a of panel.querySelectorAll('[data-day]'))a.classList.toggle('on',a===b);
      const p=get(store.days[b.dataset.day]);
      $('calendarPoem').innerHTML=`<button class="item"><span><strong>${esc(p.t)}</strong><small>${esc(p.d)} · ${esc(p.a)}</small><span class="snippet">${esc(linesOf(p)[0])}</span></span>${icon('right')}</button>`;
      $('calendarPoem').firstChild.onclick=()=>{
        panel.close();
        if(p.id===store.days[day])go(0);else openPoem(p.id,days);
      };
    };
  }
  const initial=panel.querySelector('[data-day].on:not(:disabled)')||panel.querySelector('[data-day]:not(:disabled)');
  initial?.click();
}
function quickTools(){
  const p=current(),pages=detail?readingPages:dailyPages,i=pages.indexOf(p.id);
  sheet(p.t,`<div class="actions">${i>=0&&pages.length>1?`<button data-quick="-1" ${i?'':'disabled'}>${icon('left')}上一首</button>
    <button data-quick="1" ${i===pages.length-1?'disabled':''}>下一首${icon('right')}</button>`:''}</div>
    ${SHISHI_GUIDE[p.id]&&!hide?'<button data-jump=".guide">查看解读</button>':''}
    <button data-practice="${p.id}">逐句背诵</button><button data-progress="${p.id}">学习状态</button>
    ${!hide?'<button data-jump=".jot">写笔记</button><button data-quote>摘句</button><button data-share>分享诗笺</button>':''}
    <button data-add="${p.id}">加入诗单</button>`);
  const el=$('sheet');
  for(const b of el.querySelectorAll('[data-quick],[data-jump]'))b.onclick=()=>{
    el.close();
    if(b.dataset.quick)turnPage(+b.dataset.quick);
    else{
      document.body.classList.remove('focus');
      $('view').querySelector(b.dataset.jump)?.scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'});
    }
  };
}


