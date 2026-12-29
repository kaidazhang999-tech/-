let q='',dyn='全部',author='',theme='',limit=24,searchJob=null,remote=null,jobId=0;
const themes=[
  ['山水清音','空山新雨后','山水|山居|田园|山林|江雪|归隐|渔舟|山色|清泉|空山'],
  ['月下相思','明月几时有','明月|月光|望月|月夜|月下|月色|秋月|月明'],
  ['送别怀人','故人西辞黄鹤楼','送别|离别|别离|送友|赠别|送.*之|送.*归|怀人'],
  ['四时花信','花落知多少','梅花|荷花|桃花|落花|咏梅|梨花|菊花|杏花|荷叶'],
  ['边塞长风','大漠孤烟直','边塞|塞下|征战|玉门关|出塞|关山月|燕然|单于'],
  ['雨打芭蕉','巴山夜雨涨秋池','夜雨|春雨|细雨|小雨|听雨|风雨|雨打|雨声|微雨']
];
const poets=['李白','杜甫','王维','白居易','苏轼','李清照','辛弃疾','柳永'];
const seenPoems=new Set();
const prepared=db.filter(p=>{
  const k=p.a+'|'+verseKey(p);
  if(seenPoems.has(k))return false;
  seenPoems.add(k);return true;
}).map(p=>({
  p,hay:[p.t,p.a,p.d,p.v,p.source,...SHISHI_GUIDE[p.id]?.tags||[]].join(' ')
}));
function cancelSearch(){
  jobId++;searchJob?.terminate();searchJob=null;
  if(remote?.running)remote.running=false;
}
const termsFor=()=>simplifyText(q).trim().split(/\s+/).filter(Boolean);
function localMatches(){
  const terms=termsFor(),pattern=theme?new RegExp(themes.find(t=>t[0]===theme)[2]):null;
  const score=p=>terms.some(t=>t===p.t)?0:terms.some(t=>p.t.includes(t))?1:2;
  return prepared.filter(({p,hay})=>(dyn==='全部'||p.d===dyn)&&(!author||p.a===author)&&(!pattern||pattern.test(hay))&&terms.every(t=>hay.includes(t))).map(r=>r.p).sort((a,b)=>score(a)-score(b)||Number(!a.source)-Number(!b.source));
}
function renderExplore(v){
  const groups=['全部','先秦','汉末','东晋','唐','唐五代','宋','元','清'];
  v.innerHTML=`<div class="sectionHead"><h1>寻诗</h1><button class="link" data-reset>重置</button></div>
    <form id="searchBar"><input id="q" type="search" placeholder="诗名、诗人、诗句，可用空格组合" aria-label="搜诗" maxlength="100" value="${esc(q)}">
    <button class="on" aria-label="搜索全库">${icon('search')}<span>搜全库</span></button></form>
    ${chips(groups,'dyn',dyn)}
    <section id="results"></section>`;
  $('q').oninput=e=>{
    q=e.target.value;author='';theme='';resetResults();
  };
  $('searchBar').onsubmit=e=>{e.preventDefault();if(theme){theme=''};startSearch()};
  results();
}
function resetResults(){
  cancelSearch();remote=null;limit=24;results();
}
async function results(append=false){
  const el=$('results');if(!el)return;
  const terms=termsFor();
  if(!terms.length&&!author&&!theme&&dyn==='全部'&&!remote){
    el.innerHTML=`<div class="sectionHead"><h2>循景读诗</h2><small>精选主题</small></div>
    <div class="themes">${themes.map(([name,desc],i)=>`<button data-theme-pick="${i}" class="tile"><strong>${name}</strong><span>${desc}</span>${themeDrawing(i)}</button>`).join('')}</div>
    <div class="sectionHead"><h2>按诗人读</h2></div><div class="chips">${poets.map(n=>`<button data-author="${n}">${n}</button>`).join('')}</div>
    <p class="muted">收录 ${CATALOG.total.toLocaleString()} 首。输入时先查精选，按回车检索全库。</p>`;return;
  }
  const local=localMatches(),localIds=new Set(local.map(p=>p.id));
  const ids=remote?[...localIds,...remote.ids.filter(id=>!localIds.has(id))]:[...localIds];
  const topic=author||theme||'精选匹配';
  if(!append)el.innerHTML=`<div class="sectionHead"><h2>${esc(topic)} · ${local.length} 首</h2>
    ${!theme&&!remote&&dyn!=='东晋'?'<button class="link" data-full>检索全库 ›</button>':''}</div>
    <div id="scanStatus" role="status"></div><div id="matches"></div><div id="more"></div>`;
  scanStatus();
  const container=$('matches'),shown=ids.slice(0,limit);
  const unloaded=shown.filter(id=>!get(id));
  if(unloaded.length){
    if(!append)container.innerHTML='<p class="muted">正在载入诗文…</p>';
    else $('more').innerHTML='<p class="muted">正在载入诗文…</p>';
    await Promise.allSettled(unloaded.map(load));
    if(!container.isConnected)return;
  }
  const found=shown.map(get).filter(Boolean);
  container.innerHTML=found.length?list(found,terms):remote?.running?'':`<div class="empty"><h2>暂无匹配</h2><p class="muted">${remote?'试着减少关键词或切换朝代':'可检索全库，或试试更短的诗句'}</p></div>`;
  if(found.length<shown.length)container.innerHTML+='<p class="note">部分诗文暂不可用，请联网重试。</p>';
  $('more').innerHTML=ids.length>limit?'<button data-more>再看 '+Math.min(24,ids.length-limit)+' 首</button>':'';
}
function scanStatus(){
  const el=$('scanStatus');if(!el||!remote)return;
  const r=remote;
  el.innerHTML=`<div class="row"><p class="muted">${r.message||`全库找到 ${r.ids.length} 首 · 已查 ${r.finished} / ${r.total} 卷${r.missing?'，其中 '+r.missing+' 卷不可用':''}`}</p>
    <button class="link" ${r.running?'data-stop':'data-full'}>${r.running?'停止':'重新检索'}</button></div>`;
}
function startSearch(){
  cancelSearch();limit=24;
  if(!termsFor().length&&!author&&dyn==='全部')return toast('输入关键词或选择一个朝代');
  if(dyn==='东晋')return toast('东晋作品仅在精选中收录');
  remote={running:true,ids:[],finished:0,total:CATALOG.shards.length,missing:0};
  const r=remote;
  const fail=()=>{
    if(r!==remote)return;
    cancelSearch();r.message='全库检索需要本地启动程序或 HTTPS，精选仍可阅读。';results();
  };
  if(location.protocol==='file:')return fail();
  try{
    const id=jobId;
    const job=searchJob=new Worker('search.js');
    results();let last=0;
    job.onmessage=({data})=>{
      if(id!==jobId||remote!==r)return;
      const {matched,finished,total,missing}=data;
      r.ids.push(...matched);Object.assign(r,{finished,total,missing});
      if(finished===total){cancelSearch();results();return}
      if(matched.length&&last<limit&&Date.now()-(r.time||0)>250){
        last=r.ids.length;r.time=Date.now();results();
      }else scanStatus();
    };
    job.onerror=fail;job.postMessage({terms:termsFor(),dyn,author});
  }catch{fail()}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('reset' in d||d.author||'themePick' in d||d.dyn){
    if(!d.dyn){author=d.author||'';q='';theme=themes[d.themePick]?.[0]||'';dyn='全部'}
    else dyn=d.dyn;
    cancelSearch();remote=null;limit=24;go(1);
  }
  if('full' in d)startSearch();
  if('stop' in d){cancelSearch();results()}
  if('more' in d){limit+=24;results(true)}
});

