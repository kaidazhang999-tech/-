let reviewRound=null,reviewPrevious=null,practice=null;
function practiceSheet(id){
  const p=get(id),lines=linesOf(p);
  practice={id,index:0,mode:'首字',reveal:false};
  sheet('逐句背诵',`<div class="center"><h2>${esc(p.t)}</h2><p>${esc(p.d)} · ${esc(p.a)}</p></div>
    ${chips(['首字','全遮','跟读原文'],'mode','首字')}
    <progress id="lineProgress" aria-label="背诵进度" max="${lines.length}" value="1"></progress>
    <p id="lineCount"></p><section id="lineBody" aria-live="polite"></section>
    <div class="actions"><button data-step="-1">上一句</button><button data-reveal>看原句</button>
    <button class="on" data-step="1">下一句</button></div>
    <button data-learn>加入背诵中</button>`);
  function showLine(){
    const {index,mode,reveal}=practice;
    const mask=s=>s.replace(/[\p{L}\p{N}]+/gu,t=>[...t].map((c,i)=>i===0&&mode==='首字'?c:'□').join(''));
    const visible=reveal||mode==='跟读原文';
    $('lineProgress').value=index+1;
    $('lineCount').textContent=`第 ${index+1} / ${lines.length} 句`;
    $('lineBody').innerHTML=`<p>${index?esc(lines[index-1]):'从第一句开始'}</p><div class="verse">${esc(visible?lines[index]:mask(lines[index]))}</div>`;
    const controls=$('sheet');
    controls.querySelector('[data-step="-1"]').disabled=!index;
    controls.querySelector('[data-reveal]').textContent=visible?'遮住原句':'看原句';
    controls.querySelector('[data-reveal]').disabled=mode==='跟读原文';
    controls.querySelector('[data-step="1"]').textContent=index===lines.length-1?'完成':'下一句';
    controls.querySelector('[data-learn]').hidden=!!state(id).status;
  }
  $('sheet').querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
    practice.mode=b.dataset.mode;practice.reveal=false;
    for(const a of $('sheet').querySelectorAll('[data-mode]')){
      a.classList.toggle('on',a===b);a.setAttribute('aria-pressed',a===b);
    }
    showLine();
  });
  $('sheet').querySelector('[data-reveal]').onclick=()=>{practice.reveal=!practice.reveal;showLine()};
  $('sheet').querySelector('[data-learn]').onclick=()=>{$('sheet').close();setStatus(id,'learning')};
  $('sheet').querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
    practice.index+=+b.dataset.step;practice.reveal=false;
    if(practice.index<lines.length)return showLine();
    sheet('已读完这首诗',`<p>《${esc(p.t)}》共 ${lines.length} 句</p>
    <button data-practice="${id}">再背一遍</button>
    ${state(id).status!=='done'?`<button class="on" data-state="${id}" data-value="done">标记已背诵，加入复习</button>`:'<button class="on" data-close>完成</button>'}`);
  });
  showLine();
}
function reviewCandidates(){
  const visible=homeFilter(),seen=new Set();
  return Object.entries(store.items).filter(([id,s])=>{
    const p=get(id);
    if(s.status!=='done'||!visible(p)||seen.has(verseKey(p)))return false;
    seen.add(verseKey(p));return true;
  }).map(([id,s])=>({id,review:s.review}));
}
function isDue(entry){return !entry.review?.due||entry.review.due<=Date.now()}
function scheduledReview(previous,accuracy,shown,total,skip,now=new Date()){
  const r=ReviewEngine.update(previous,accuracy,shown,total,skip);
  const last=previous?.interval||0;
  const days=skip||accuracy<.85||shown>0?1:accuracy<1?2:Math.min(60,last?Math.ceil(last*2.2):3);
  const due=new Date(now);due.setDate(due.getDate()+days);due.setHours(0,0,0,0);
  return {...r,interval:days,due:+due,last:+now};
}
function reviewStart(mode='due'){
  const candidates=reviewCandidates();
  const selected=ReviewEngine.choose(mode==='due'?candidates.filter(isDue):candidates,reviewPrevious);
  if(!selected){reviewRound=null;render();return}
  reviewRound={id:selected.id,mode,revealed:new Set(),draft:'',hintText:'',result:null};
  reviewPrevious=selected.id;render();window.scrollTo(0,0);
}
function reviewFinish(skip){
  const r=reviewRound;if(!r||r.result)return;
  const p=get(r.id),s=state(r.id);
  if(s.status!=='done'){reviewRound=null;render();return}
  const total=[...ReviewEngine.normalize(p.v)].length,shown=r.revealed.size;
  const accuracy=skip?0:ReviewEngine.similarity(r.draft,p.v);
  s.review=scheduledReview(s.review,accuracy,shown,total,skip);
  s.updated=Date.now();r.result={accuracy,shown,skip,days:s.review.interval};
  save();render();window.scrollTo(0,0);
}
function reviewDiff(a,b){
  const diff=ReviewEngine.differences(a,b);
  if(!diff)return '<p>篇幅较长，请直接对照原文。</p>';
  if(diff.every(x=>x.typed===x.expected))return '<p class="correct">文字全部正确。</p>';
  return `<h3>错漏字对照</h3><p class="muted">红色划线为多字或错字，绿色下划线为应写的字。</p>
    <div class="diff">${diff.map(x=>x.typed===x.expected?esc(x.typed):
      (x.typed?'<del>'+esc(x.typed)+'</del>':'')+(x.expected?'<ins>'+esc(x.expected)+'</ins>':'')).join('')}</div>`;
}
function renderReview(v){
  const candidates=reviewCandidates(),due=candidates.filter(isDue),r=reviewRound;
  if(!r){
    const learning=Object.keys(store.items).filter(id=>state(id).status==='learning'&&get(id)).map(get);
    const next=candidates.filter(x=>!isDue(x)).sort((a,b)=>a.review.due-b.review.due)[0];
    v.innerHTML=`<div class="study"><div class="sectionHead"><h1>温故</h1><button data-quiz>${icon('quote')}接下句</button></div>
      <div class="box overview"><div class="stats">
      <span><b>${due.length}</b>今日待复习</span>
      <span><b>${candidates.length}</b>可默写</span>
      <span><b>${candidates.filter(x=>x.review?.attempts).length}</b>已练习</span></div>
      <h2>${!candidates.length?'先选一首想背的诗':due.length?'今日默写':'今日复习已完成'}</h2>
      <p class="note">${!candidates.length?'读诗时选择「逐句背诵」，学会后标记「已背诵」，就能在这里默写。也可先点右上角「接下句」试试。':
        due.length?'优先复习到期作品。使用提示或错字较多的诗，明天再练。':'下次复习在 '+new Date(next.review.due).toLocaleDateString('zh-CN')+'。也可以随时加练。'}</p>
      <div class="actions">${due.length?'<button class="on" data-review="start">开始复习</button>':''}
      ${candidates.length?'<button data-review="random">随机加练</button>':'<button class="on" data-tab="1">去选诗</button>'}</div>
      </div>
      ${learning.length?`<div class="sectionHead"><h2>继续背诵</h2></div>${list(learning)}`:''}
      ${candidates.length?`<div class="sectionHead"><h2>复习安排</h2></div>${candidates.sort((a,b)=>(a.review?.due||0)-(b.review?.due||0)).map(x=>`<button class="item" data-open="${x.id}"><strong>${esc(get(x.id).t)}</strong><span>${isDue(x)?'待复习':new Date(x.review.due).toLocaleDateString('zh-CN')}</span></button>`).join('')}`:''}
      </div>`;return;
  }
  const p=get(r.id);
  const head=`<div class="study"><div class="sectionHead"><h1>默写复习</h1><button class="plain" data-review="exit">${r.result?'结束复习':'退出本轮'}</button></div>
    <section class="box center"><h2 class="reviewTitle">${esc(p.t)}</h2><p class="muted">${esc(p.d)} · ${esc(p.a)}</p></section>`;
  if(r.result){
    const x=r.result;
    v.innerHTML=head+`<div class="box result"><h2>${x.skip?'已查看原文':'正确率 '+(x.accuracy===1?100:Math.floor(x.accuracy*100))+'%'}</h2>
      <p class="muted">提示 ${x.shown} 字 · ${x.days} 天后复习</p>
      ${r.draft?`<h3>你的默写</h3><p class="draft">${esc(r.draft)}</p>${reviewDiff(r.draft,p.v)}`:''}
      <h3>原文对照</h3><div class="verse">${esc(p.v)}</div>
      <div class="actions"><button data-review="again">再练此诗</button><button class="on" data-review="${r.mode==='due'?'start':'random'}">${r.mode==='due'&&!due.length?'完成复习':'下一首'}</button></div></div></div>`;
    return;
  }
  v.innerHTML=head+`<label>请默写正文<textarea id="reviewDraft" maxlength="${Math.max(2000,p.v.length*2)}" placeholder="不计标点与换行，可用简体或繁体">${esc(r.draft)}</textarea></label>
    <div id="hintArea" class="note" aria-live="polite">${esc(r.hintText||'需要时，可以从尚未写对的位置获取提示。')}</div>
    <div class="actions"><button data-review="hint">给点提示</button><button data-review="skip">查看原文</button><button class="on" data-review="submit">提交默写</button></div></div>`;
  $('reviewDraft').oninput=e=>{
    r.draft=e.target.value;r.hintText='';$('hintArea').textContent='提示从首个错漏处开始。';
    v.querySelector('[data-review=hint]').disabled=false;
  };
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.practice)return practiceSheet(b.dataset.practice);
  const action=b.dataset.review,r=reviewRound;
  if(action==='start')reviewStart();
  if(action==='random')reviewStart('random');
  if(action==='again'&&r){
    Object.assign(r,{draft:'',revealed:new Set(),hintText:'',result:null});render();window.scrollTo(0,0);
  }
  if(action==='exit'){reviewRound=null;render()}
  if(action==='submit'){
    if(!r?.draft.trim())return toast('请先输入默写内容');
    reviewFinish(false);
  }
  if(action==='skip')reviewFinish(true);
  if(action==='hint'&&r&&!r.result){
    const h=ReviewEngine.nextHint(r.draft,get(r.id).v,r.revealed);
    h.indices.forEach(i=>r.revealed.add(i));
    r.hintText=h.complete?'正文已全部正确写出，可以提交。':h.text?(h.mismatch?'此处可能有错漏：':'接下来：')+h.text:'请检查末尾是否有多余文字。';
    $('hintArea').textContent=r.hintText;b.disabled=h.exhausted;
  }
});
// A short, ungraded recognition exercise, separate from scheduled dictation.
function shuffled(values){
  const a=[...values];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function quizQuestions(){
  const byPrompt=new Map(),ambiguous=new Set(),answers={5:new Set(),7:new Set()};
  const visible=homeFilter();
  for(const p of CLASSICS){
    if(!visible(p))continue;
    for(const line of linesOf(p)){
      const pair=/^(\p{Script=Han}{5}|\p{Script=Han}{7})，(\p{Script=Han}{5}|\p{Script=Han}{7})。$/u.exec(line);
      if(!pair)continue;
      const [,first,second]=pair,n=[...second].length;
      if([...first].length!==n)continue;
      answers[n].add(second);
      if(byPrompt.has(first)&&byPrompt.get(first).second!==second)ambiguous.add(first);
      else byPrompt.set(first,{first,second,p,n});
    }
  }
  const questions=[],used=new Set();
  const options=shuffled(byPrompt.values()).sort((a,b)=>a.p.tier-b.p.tier);
  const basic=options.filter(x=>!x.p.tier).slice(0,2);
  const pool=[...basic,...shuffled(options)];
  for(const q of pool){
    const {p,n,first,second}=q;
    if(used.has(p.id)||ambiguous.has(first))continue;
    const other=shuffled(answers[n]).filter(s=>!p.v.includes(s)).slice(0,2);
    if(other.length!==2)continue;
    questions.push({...q,choices:shuffled([...other,second])});used.add(p.id);
    if(questions.length===5)break;
  }
  return questions;
}
function startQuiz(){
  const qs=quizQuestions();
  if(!qs.length)return toast('可用诗句不足，请先调整诗库中的熟悉标记');
  let i=0,score=0;
  const panel=$('sheet');
  function question(){
    const q=qs[i];
    sheet('接下句',`<div class="row"><small>第 ${i+1} / ${qs.length} 题</small><small>答对 ${score} 题</small></div>
      <progress aria-label="答题进度" max="${qs.length}" value="${i}"></progress>
      <div class="verse quizPrompt">${esc(q.first)}，</div>
      ${q.choices.map((s,j)=>`<button class="pick" data-answer="${j}">${esc(s)}</button>`).join('')}
      <div id="feedback" aria-live="polite"></div>`);
    const choices=panel.querySelectorAll('[data-answer]');
    choices.forEach((b,j)=>b.onclick=()=>{
      q.answer=q.choices[j];const correct=q.answer===q.second;
      if(correct)score++;
      choices.forEach((choice,k)=>{
        choice.disabled=true;
        if(q.choices[k]===q.second)choice.classList.add('rightChoice');
        else if(choice===b)choice.classList.add('wrongChoice');
      });
      panel.querySelector('progress').value=i+1;
      $('feedback').innerHTML=`<p>${correct?'答对了':'原句为「'+esc(q.second)+'」'} · ${esc(q.p.a)}《${esc(q.p.t)}》</p>
        <button class="on" data-next-question>${i===qs.length-1?'查看结果':'下一题'}</button>`;
      const next=panel.querySelector('[data-next-question]');
      next.onclick=()=>{i++;if(i===qs.length)finish();else question()};
      next.focus();
    });
  }
  function finish(){
    const wrong=qs.filter(q=>q.second!==q.answer);
    sheet('答对 '+score+' / '+qs.length+' 题',`<p>${wrong.length?'再读一遍刚才没接上的句子。':'全部答对了。点选诗句可以重读全篇。'}本轮不影响默写安排。</p>
      ${(wrong.length?wrong:qs).map(q=>`<button class="item" data-read-quiz="${q.p.id}"><span><strong>${esc(q.first)}，${esc(q.second)}。</strong><small>${esc(q.p.a)} · ${esc(q.p.t)}</small></span>${icon('right')}</button>`).join('')}
      <button class="on" data-quiz>再练一轮</button>`);
    panel.querySelectorAll('[data-read-quiz]').forEach(b=>b.onclick=()=>{
      panel.close();openPoem(b.dataset.readQuiz,qs.map(q=>q.p.id));
    });
  }
  question();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-quiz]'))startQuiz()});

