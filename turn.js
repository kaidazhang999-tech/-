const quiet=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function beginTurn(box,e){
  if(!box||drag||(detail?readingPages:dailyPages).length<2)return;
  const pages=detail?readingPages:dailyPages;
  drag={box,front:box.firstElementChild,width:box.clientWidth,pages,
    index:detail?pages.indexOf(detail):dailyIndex,
    pointer:e?.pointerId,x:e?.clientX,y:e?.clientY,time:e?.timeStamp,dx:0};
}
function movePaper(d,dx){
  const step=dx<0?1:-1;
  if(step!==d.step){
    d.step=step;
    d.back?.remove();
    d.back=null;
    const poem=get(d.pages[d.index+step]);
    if(poem){
      d.box.insertAdjacentHTML('beforeend',card(poem).split('</article>')[0]+'</article>');
      d.back=d.box.lastElementChild;
      d.back.setAttribute('aria-hidden','true');
    }
    d.box.classList.add('moving');
  }
  d.dx=dx;
  const x=d.back?dx:Math.sign(dx)*Math.min(26,Math.sqrt(Math.abs(dx))*2);
  const p=Math.min(1,Math.abs(x)/d.width);
  d.front.style.transform='translate3d('+x+'px,0,0)';
  if(d.back){
    d.back.style.transform='scale('+(0.965+0.035*p)+')';
    d.back.style.opacity=0.62+0.38*p;
  }
}
function finishTurn(commit){
  const d=drag;
  if(!d||d.busy)return;
  if(!d.step){drag=null;return}
  d.busy=true;
  commit=commit&&!!d.back;
  const done=()=>{
    if(drag!==d)return;
    drag=null;
    if(!d.box.isConnected)return;
    if(!commit){
      d.back?.remove();
      d.front.style.transform='';
      d.box.classList.remove('moving');
      return;
    }
    guideTab='t';if(detail)detail=d.pages[d.index+d.step];
    else dailyIndex+=d.step;
    render();
    const box=$('view').querySelector('.folio');
    if(box&&box.getBoundingClientRect().top<0)box.scrollIntoView({block:'start'});
  };
  if(quiet()||!d.front.animate){done();return}
  const timing={duration:commit?270:200,easing:'cubic-bezier(.22,.68,.23,1)',fill:'forwards'};
  const x=commit?-d.step*(d.width+32):0;
  const anim=d.front.animate([{transform:d.front.style.transform},{transform:'translateX('+x+'px)'}],timing);
  if(d.back&&commit){
    d.back.animate([{opacity:d.back.style.opacity,transform:d.back.style.transform},{opacity:1,transform:'scale(1)'}],timing);
    d.box.animate([{height:d.front.offsetHeight+'px'},{height:d.back.offsetHeight+'px'}],timing);
  }
  anim.onfinish=()=>{anim.cancel();done()};
  anim.oncancel=done;
}
function turnPage(step){
  if(drag)return;
  beginTurn($('view').querySelector('.folio'));
  if(!drag)return;
  movePaper(drag,-step);
  finishTurn(true);
}
$('view').addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
  beginTurn(e.target.closest('.folio'),e);
});
window.addEventListener('pointermove',e=>{
  const d=drag;
  if(!d||d.busy||d.pointer!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.step){
    if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
    if(Math.abs(dx)<1.3*Math.abs(dy)){drag=null;return}
    d.box.setPointerCapture(e.pointerId);
  }
  movePaper(d,dx);
});
window.addEventListener('pointerup',e=>{
  const d=drag;
  if(!d||d.pointer!==e.pointerId)return;
  const distance=Math.abs(d.dx);
  finishTurn(distance>d.width*.23||(distance>32&&distance/(e.timeStamp-d.time)>.45));
});
window.addEventListener('pointercancel',e=>{if(drag?.pointer===e.pointerId)finishTurn(false)});
window.addEventListener('blur',()=>finishTurn(false));
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')turnPage(e.key==='ArrowRight'?1:-1);
});

