// One worker per full search. Termination also cancels outstanding fetches.
importScripts('text.js','catalog.js','volumes.js');
self.onmessage=async({data:{terms,dyn,author}})=>{
  const volumes=VOLUMES.dynasties[dyn];
  const byAuthor=Object.hasOwn(VOLUMES.authors,author)?VOLUMES.authors[author]:[];
  const likely=terms.flatMap(t=>Object.hasOwn(VOLUMES.authors,t)?VOLUMES.authors[t]:[]);
  const order=CATALOG.shards.map((_,i)=>i).filter(i=>
    (!volumes||volumes.includes(i))&&(!author||byAuthor.includes(i)));
  const priority=i=>likely.includes(i)?2:i>=88?1:0;
  order.sort((a,b)=>priority(b)-priority(a));
  const total=order.length;
  if(!total)return postMessage({matched:[],finished:0,total,missing:0});
  let finished=0,missing=0;
  const cache=await self.caches?.open('shishi-data-v1').catch(()=>null);
  const scan=async()=>{
    while(order.length){
      const i=order.shift(),path='data/'+i+'.json';
      const matched=[];
      try{
        const r=await cache?.match(path)||await fetch(path);
        if(!r.ok)throw Error();
        const rows=await r.json();
        if(rows.length!==CATALOG.shards[i]||rows[0]?.id!=='b'+i+'-0')throw Error();
        const exceptions=new Set(VOLUMES.exceptions[i]);
        for(const [index,row] of rows.entries()){
          if(dyn!=='全部'&&row.d!==dyn)continue;
          if(author&&simplifyText(row.a)!==author)continue;
          if(terms.length){
            const raw=[row.t,row.a,row.d,row.v].join(' ');
            const content=exceptions.has(index)?(row.s||raw)+' '+simplifyText(raw):row.s||raw;
            if(!terms.every(t=>content.includes(t)))continue;
          }
          matched.push(row.id);
        }
      }catch{missing++}
      postMessage({matched,finished:++finished,total,missing});
    }
  };
  await Promise.all([scan(),scan(),scan()]);
};
