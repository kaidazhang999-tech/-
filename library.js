let shelf='全部',needle='',selectedList=-1;
function highlight(text,terms=[]){
  let out='';
  for(let i=0;i<text.length;){
    const hit=terms.find(t=>text.startsWith(t,i));
    if(hit){out+='<mark>'+esc(hit)+'</mark>';i+=hit.length}
    else out+=esc(text[i++]);
  }
  return out;
}
function list(poems,terms=[],notes=false){
  return poems.length?`<div class="rows">${poems.map(p=>{
    const s=state(p.id),lines=linesOf(p);
    const excerpt=lines.find(l=>terms.some(t=>l.includes(t)))||lines[0]||'';
    return `<button class="item" data-open="${p.id}"><span><strong>${highlight(p.t,terms)}</strong>
    <small>${p.d?esc(p.d)+' · ':''}${highlight(p.a,terms)}</small>
    <span class="snippet">${highlight(notes&&s.note?s.note:excerpt,terms)}</span></span>
    ${icon('right')}</button>`;
  }).join('')}</div>`:'<p class="muted empty">没有找到匹配的诗篇</p>';
}
function chips(values,key,active){
  return `<div class="chips">${values.map(n=>`<button data-${key}="${esc(n)}" aria-pressed="${n===active}" class="${n===active?'on':''}">${esc(n)}</button>`).join('')}</div>`;
}
function libraryRows(){
  const term=simplifyText(needle.trim());
  const inList=store.lists[selectedList];
  const hasContent=s=>s.fav||s.status||s.note||s.quotes?.length;
  const ids=new Set(store.lists.flatMap(l=>l.ids));
  const all=[...new Set([...Object.keys(store.items).filter(id=>hasContent(state(id))),...ids])];
  const recent=all.sort((a,b)=>(state(b).updated||0)-(state(a).updated||0));
  const poems=(inList?inList.ids:recent).map(get).filter(p=>{
    if(!p)return false;
    const s=state(p.id);
    if(term&&!simplifyText([p.t,p.a,p.v,s.note,...s.quotes||[]].join(' ')).includes(term))return false;
    return inList||({'全部':true,'已收藏':s.fav,'笔记':s.note?.trim(),'摘句':s.quotes?.length,'背诵中':s.status==='learning','已背诵':s.status==='done','已熟悉':s.status==='familiar'})[shelf];
  });
  const terms=term?[term]:[];
  const target=$('libraryRows');
  target.innerHTML=(inList?`<div class="sectionHead"><h2>${esc(inList.name)}</h2><button class="link" data-delete-list>删除诗单</button></div>`:'')+
    (poems.length?`<p class="muted">共 ${poems.length} 首</p>`+(shelf==='摘句'&&!inList?
    `<div class="rows">${poems.flatMap(p=>state(p.id).quotes.map(q=>`<button class="item" data-open="${p.id}"><span><strong>${highlight(q,terms)}</strong><small>${esc(p.a)}《${esc(p.t)}》</small></span>${icon('right')}</button>`)).join('')}</div>`:
    list(poems,terms,shelf==='笔记'||!!term)):
    `<div class="empty">${icon('book')}<h2>${term?'没有找到匹配的记录':inList?'诗单里还没有作品':shelf==='全部'?'这里收藏你读过的诗':'暂无'+shelf+'记录'}</h2>
    <p class="muted">${term?'试试诗人、诗句或笔记中的其他文字':'在诗页上收藏、写笔记或摘句，日后可在这里重读。'}</p><button class="on" data-tab="1">去寻诗</button></div>`);
}
function renderLibrary(v){
  const entries=Object.values(store.items);
  v.innerHTML=`<div class="sectionHead"><h1>我的诗库</h1><button class="plain" data-backup>${icon('share')}导出备份</button></div>
    <p class="muted">收藏 ${entries.filter(s=>s.fav).length} 首　背诵中 ${entries.filter(s=>s.status==='learning').length} 首　已背诵 ${entries.filter(s=>s.status==='done').length} 首</p>
    ${unavailable?`<p class="note">有 ${unavailable} 首尚未载入，学习记录已保留。<button data-reload>重试</button></p>`:''}
    <input id="needle" type="search" aria-label="搜索我的诗库" placeholder="查找诗篇、摘句或笔记" value="${esc(needle)}">
    ${chips(['全部','已收藏','背诵中','已背诵','已熟悉','笔记','摘句'],'shelf',selectedList<0?shelf:'')}
    <div class="chips folders"><button data-new-list>＋ 新建诗单</button>${store.lists.map((l,i)=>`<button class="${selectedList===i?'on':''}" data-folder="${i}">${esc(l.name)} · ${l.ids.length}</button>`).join('')}</div>
    <section id="libraryRows"></section>`;
  $('needle').oninput=e=>{needle=e.target.value;libraryRows()};
  libraryRows();
}
function listSheet(id=''){
  sheet(id?'加入诗单':'新建诗单',`<form id="newList"><input maxlength="32" aria-label="诗单名称" placeholder="诗单名称，如「雨天重读」" required><button class="on">新建</button></form>
  <p id="listMessage" role="status">${id?'点选诗单加入，再点一次移出。':''}</p>
  ${id?store.lists.map((l,i)=>`<button data-membership="${i}" class="${l.ids.includes(id)?'on':''}">${l.ids.includes(id)?icon('check'):''}${esc(l.name)} · ${l.ids.length}</button>`).join(''):''}
  <button data-close>完成</button>`);
  $('newList').onsubmit=e=>{
    e.preventDefault();const name=e.target.elements[0].value.trim();
    if(!name||store.lists.some(l=>l.name===name))return $('listMessage').textContent='请输入一个未使用的诗单名称';
    store.lists.push({name,ids:id?[id]:[]});save();
    if(id)listSheet(id);else{$('sheet').close();selectedList=store.lists.length-1;needle='';render()}
  };
  $('sheet').querySelectorAll('[data-membership]').forEach(b=>b.onclick=()=>{
    const l=store.lists[+b.dataset.membership];
    if(l.ids.includes(id))l.ids=l.ids.filter(k=>k!==id);else l.ids.push(id);
    save();listSheet(id);
  });
}
function quoteSheet(p){
  const s=edit(p.id);s.quotes??=[];
  sheet('摘句',`<p>轻点诗句，存入「诗库 · 摘句」。再次点选可以移除。</p>
    ${linesOf(p).map((l,i)=>`<button class="pick ${s.quotes.includes(l)?'on':''}" data-pick="${i}" aria-pressed="${s.quotes.includes(l)}">${esc(l)}</button>`).join('')}
    <button data-close>完成</button>`);
  $('sheet').querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
    const line=linesOf(p)[+b.dataset.pick];
    const active=!s.quotes.includes(line);
    s.quotes=active?[...s.quotes,line]:s.quotes.filter(q=>q!==line);s.updated=Date.now();
    save();$('sheet').querySelectorAll('[data-pick]').forEach(btn=>{
      if(btn.textContent===line){btn.classList.toggle('on',active);btn.setAttribute('aria-pressed',active)}
    });
  });
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.shelf){shelf=d.shelf;selectedList=-1;render()}
  if('folder' in d){selectedList=+d.folder;render()}
  if('newList' in d)listSheet();
  if('deleteList' in d&&confirm('确定删除此诗单？收藏、摘句和笔记都会保留。')){
    store.lists.splice(selectedList,1);selectedList=-1;shelf='全部';save();render();
  }
  if('backup' in d)backup();
  if('reload' in d){await reloadSaved();render()}
  if(d.add)listSheet(d.add);
  if('quote' in d)quoteSheet(current());
  if('share' in d)shareSheet(current());
});
function shareSheet(p){
  const lines=linesOf(p),quotes=state(p.id).quotes||[];
  sheet('分享诗笺',`<p>仅包含诗文和署名，个人笔记不会出现在图片中。</p>
    <select id="portion" aria-label="分享内容"><option value="all">整首诗</option>${quotes.length?'<option value="quotes">我的摘句</option>':''}
    ${lines.map((l,i)=>`<option value="${i}">${esc(l.slice(0,22))}</option>`).join('')}</select>
    <div class="preview"><canvas id="preview"></canvas></div>
    <div class="actions"><button id="copyText">${icon('copy')}复制文字</button><button class="on" id="saveImage">保存图片</button></div><p id="copied" role="status"></p>`);
  const canvas=$('preview'),c=canvas.getContext('2d');
  let text='';
  function draw(){
    const val=$('portion').value;
    const selected=val==='all'?lines:val==='quotes'?quotes:[lines[+val]];
    text=`《${p.t}》\n${p.d} · ${p.a}\n\n${selected.join('\n')}`;
    const split=(line,n)=>{
      let result=[],r='';
      for(const ch of line){
        if(r.length>=n&&!/[，。！？、；：]/.test(ch)){result.push(r);r=''}
        r+=ch;
      }
      if(r)result.push(r);
      return result;
    };
    const title=split(p.t,12),rows=selected.flatMap(l=>split(l,16));
    const height=500+title.length*70+rows.length*82;
    if(height>15000){
      canvas.height=0;$('saveImage').disabled=true;$('copied').textContent='全篇较长，请选择单句生成图片，或复制全文。';return;
    }
    $('saveImage').disabled=false;$('copied').textContent='';
    canvas.width=960;canvas.height=height;
    c.fillStyle='#fffdf6';c.fillRect(0,0,960,height);
    c.fillStyle='#1c3831';c.textAlign='center';c.font='bold 56px STKaiti,KaiTi,serif';
    title.forEach((t,i)=>c.fillText(t,480,113+i*70,720));
    c.font='31px STSong,SimSun,serif';c.fillStyle='#726e62';c.fillText(p.d+' · '+p.a,480,115+title.length*70,850);
    c.font='46px STKaiti,KaiTi,serif';c.fillStyle='#1c3831';
    rows.forEach((l,i)=>c.fillText(l,480,222+title.length*70+i*82,870));
    c.drawImage(landscape(),0,height-272,960,272);
    c.fillStyle='#a54935';c.fillRect(862,54,40,72);
    c.fillStyle='#fff5dc';c.font='26px STKaiti,KaiTi,serif';
    c.fillText('拾',882,83);c.fillText('詩',882,114);
  }
  draw();$('portion').onchange=draw;
  $('saveImage').onclick=()=>canvas.toBlob(b=>{if(b)download(b,'拾诗-'+p.t.slice(0,24)+'.png')});
  $('copyText').onclick=async()=>{
    try{await navigator.clipboard.writeText(text);$('copied').textContent='已复制诗文'}
    catch{$('copied').innerHTML='<textarea readonly>'+esc(text)+'</textarea>';$('copied').firstChild.select()}
  };
}

