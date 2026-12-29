const palettes=[['paper','宣纸'],['snow','素白'],['night','夜读']];
function applyPrefs(){
  const root=document.documentElement,{theme='paper',size=24,font='kai'}=store.prefs;
  root.dataset.theme=theme;
  root.style.setProperty('--size',size+'px');
  root.style.setProperty('--poemfont',font==='sans'?'var(--body)':font==='song'?'var(--serif)':'var(--kai)');
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--bg').trim();

}
function preferences(){
  const prefs={theme:'paper',size:24,font:'kai',...store.prefs};
  const options=(key,values)=>`<div class="actions">${values.map(([value,label])=>`<button data-pref="${key}" data-choice="${value}" aria-pressed="${value===prefs[key]}" class="${value===prefs[key]?'on':''}">${label}</button>`).join('')}</div>`;
  sheet('阅读偏好',`<div class="verse">明月松间照，清泉石上流。</div>
  <h3>纸色</h3>${options('theme',palettes)}
  <h3>正文字体</h3>${options('font',[['kai','楷体'],['song','宋体'],['sans','黑体']])}
  <h3>文字大小</h3>${options('size',[[22,'小'],[24,'标准'],[27,'大'],[31,'特大']])}
  <p>实际字体取决于设备上已安装的字库。</p><button class="on" data-close>完成</button>`);
}
$('type').onclick=preferences;
$('sheet').addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;
  if(!d?.pref)return;
  store.prefs[d.pref]=d.pref==='size'?+d.choice:d.choice;
  applyPrefs();save();preferences();
});
const isRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function validId(id){
  if(typeof id!=='string')return false;
  const m=/^b(0|[1-9]\d*)-(0|[1-9]\d*)$/.exec(id);
  return lookup.has(id)||!!(m&&+m[1]<CATALOG.shards.length&&+m[2]<CATALOG.shards[+m[1]]);
}
function cleanBackup(x){
  if(!isRecord(x)||!isRecord(x.items)||!isRecord(x.days))throw Error('不是有效的拾诗备份');
  let out={items:{},days:{},lists:[],prefs:{}};
  const num=v=>Number.isFinite(+v)?Math.max(0,+v):0;
  for(const [id,v] of Object.entries(x.items)){
    if(!validId(id)||!isRecord(v))throw Error('存在无法识别的诗词记录');
    const status=['learning','done','familiar'].includes(v.status)?v.status:'';
    const s=out.items[id]={status,fav:v.fav===true,note:typeof v.note==='string'?v.note:'',updated:num(v.updated)};
    if(Array.isArray(v.quotes))s.quotes=[...new Set(v.quotes.filter(q=>typeof q==='string'&&q.trim()))];
    if(v.review||status==='familiar'){
      const r=v.review||{};
      s.review={weight:status==='familiar'?0:Math.max(.25,Math.min(12,num(r.weight)||1)),last:num(r.last),attempts:num(r.attempts),accuracy:Math.min(1,num(r.accuracy)),shown:num(r.shown),due:num(r.due),interval:num(r.interval)};
    }
  }
  for(const [k,id] of Object.entries(x.days)){
    if(!/^\d{4}-\d{1,2}-\d{1,2}$/.test(k)||!validId(id))throw Error('推荐历史无效');
    out.days[k]=id;
  }
  if(x.lists!==undefined&&!Array.isArray(x.lists))throw Error('诗单格式无效');
  for(const l of x.lists||[]){
    if(typeof l?.name!=='string'||!l.name.trim()||!Array.isArray(l.ids)||!l.ids.every(validId))throw Error('诗单内容无效');
    out.lists.push({name:l.name,ids:[...new Set(l.ids)]});
  }
  const p=x.prefs||{};
  if(palettes.some(([k])=>k===p.theme))out.prefs.theme=p.theme;
  if([22,24,27,31].includes(p.size))out.prefs.size=p.size;
  if(['kai','song','sans'].includes(p.font))out.prefs.font=p.font;
  return out;
}
function download(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
}
function backup(){
  download(new Blob([JSON.stringify(store,null,2)],{type:'application/json'}),'拾诗备份-'+day+'.json');
}
$('backupExport').onclick=backup;
$('backupImport').onclick=()=>$('backupFile').click();
$('backupFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const next=cleanBackup(JSON.parse(await f.text()));
    if(!confirm(`备份包含 ${Object.keys(next.items).length} 条记录、${next.lists.length} 个诗单。恢复将替换当前学习记录和阅读偏好，确定继续吗？`))return;
    localStorage.setItem(STORE,JSON.stringify(next));location.reload();
  }catch(err){alert('恢复失败：'+err.message)}finally{e.target.value=''}
};
let registration,downloading=false,paused=false;
async function offlineCount(){
  const c=await caches.open(DATA_CACHE),keys=new Set((await c.keys()).map(req=>req.url));
  return CATALOG.shards.filter((_,i)=>keys.has(dataURL(i))).length;
}
function offlineUI(n,message){
  const total=CATALOG.shards.length;
  $('offlineProgress').max=total;$('offlineProgress').value=n;
  $('offlineStatus').textContent=message||(n===total?'完整诗库已下载，可以离线检索。':`已保存 ${n} / ${total} 份诗词数据`);
  $('downloadOffline').textContent=downloading?'暂停下载':n===total?'检查离线诗库':n?'继续下载':'下载完整离线诗库';
}
$('settings').onclick=async()=>{
  $('settingsPanel').showModal();
  try{
    if(location.protocol==='file:')throw Error();
    offlineUI(await offlineCount());
  }catch{
    $('offlineStatus').textContent='当前环境不支持离线缓存。请通过本地启动程序或 HTTPS 打开。';
    $('downloadOffline').disabled=true;
  }
};
$('downloadOffline').onclick=async()=>{
  if(downloading){paused=true;$('downloadOffline').textContent='正在暂停…';return}
  downloading=true;paused=false;let n=0,message='';
  try{
    const c=await caches.open(DATA_CACHE);
    n=await offlineCount();offlineUI(n);
    for(let i=0;i<CATALOG.shards.length&&!paused;i++){
      const url=dataURL(i);
      if(await c.match(url))continue;
      const r=await fetch(url,{cache:'reload'});if(!r.ok)throw Error('下载失败');
      const rows=await r.clone().json();
      if(!Array.isArray(rows)||rows.length!==CATALOG.shards[i]||rows[0]?.id!=='b'+i+'-0')throw Error('分卷数据不完整');
      await c.put(url,r);offlineUI(++n);
    }
    n=await offlineCount();
  }catch(e){message='下载暂停，已保留下载进度。'+e.message}
  finally{downloading=false;offlineUI(n,message)}
};
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{registration=r}).catch(()=>{});
}
$('checkUpdate').onclick=async()=>{
  const el=$('updateStatus');
  try{
    const r=registration||await navigator.serviceWorker?.getRegistration();
    if(!r)throw Error('请通过本地启动程序或 HTTPS 打开');
    el.textContent='正在检查…';await r.update();const w=r.installing||r.waiting;
    if(w&&w.state!=='activated'){
      el.textContent='正在准备新版…';
      await new Promise((resolve,reject)=>{
        const done=()=>{if(w.state==='activated')resolve();if(w.state==='redundant')reject(Error('更新未完成'))};
        w.addEventListener('statechange',done);done();setTimeout(()=>reject(Error('请稍后再检查')),20000);
      });
    }
    el.textContent='检查完成。';if(confirm('检查完成，是否重新加载拾诗？'))location.reload();
  }catch(e){el.textContent='暂时无法检查更新。'+e.message}
};

