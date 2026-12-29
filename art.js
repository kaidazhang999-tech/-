// Original ink landscape. Paint once per palette and reuse the transparent wash.
const scenery = new Map();
function landscape(dark=false){
  if(scenery.has(dark)) return scenery.get(dark);
  const canvas=document.createElement('canvas');
  canvas.width=1800;canvas.height=510;
  const c=canvas.getContext('2d');
  c.scale(2,2);
  let seed=98;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ink=dark?'#aec8be':'#204d49',deep=dark?'#0a191b':'#173937';
  function dot(x,y,w,h,color,a=1,angle=0){
    c.fillStyle=color;c.globalAlpha=a;c.beginPath();
    c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
  }
  function brush(points,color,a,width=0){
    c.globalAlpha=a;c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function rough(points,f){
    let out=[];
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i];
      out.push([x,y],[(x+u)/2,(y+v)/2+(rand()-.5)*f*Math.hypot(u-x,v-y)]);
    }
    out.push(points.at(-1));return out;
  }
  function mountain(points,alpha,base,trees=false){
    let ridge=points;
    for(let i=0;i<6;i++)ridge=rough(ridge,.32);
    let fade=c.createLinearGradient(0,Math.min(...points.map(p=>p[1])),0,base);
    fade.addColorStop(0,ink);fade.addColorStop(.65,ink+'a0');fade.addColorStop(1,ink+'00');
    for(let j=0;j<5;j++){
      brush([...ridge,[ridge.at(-1)[0],base],[ridge[0][0],base]],fade,alpha*.26);
      ridge=ridge.map(([x,y])=>[x,y+(rand()-.38)*4]);
    }
    for(let [x,y] of ridge){
      if(rand()<.42){
        let h=3+rand()*54,k=x<430?-1:1;
        brush([[x,y],[x+k*h*.12,y+h*.24],[x+k*h*.55,y+h],[x+k*h*.15+4,y+h*.24]],fade,rand()*alpha*.22);
      }
      if(trees&&rand()<.23)pine(x,y+2,2+rand()**2*14,alpha*.78,ink);
    }
  }
  function pine(x,y,h,a,color){
    const l=(rand()-.5)*.24;
    brush([[x-h*.018,y],[x+l*h,y-h],[x+h*.02,y]],color,a);
    for(let j=0;j<20;j++){
      let t=.27+rand()*.72,w=h*(1.1-t)*(.08+rand()*.19),u=x+l*h*t,v=y-h*t;
      dot(u+(j%2?1:-1)*w*.45,v,w*.72,h*.036,color,a*(.45+rand()*.55),(j%2?1:-1)*rand()*.6);
    }
  }
  dot(658,85,29,29,'#cc5839',.8);
  for(let j=0;j<100;j++)dot(658+(rand()-.5)*44,85+(rand()-.5)*38,4,1,'#eab581',.1);
  mountain([[-5,77],[67,94],[122,55],[150,62],[219,103],[256,83],[318,128],[380,124],[425,150],[500,119],[539,126],[580,105],[620,132],[705,88],[774,78],[815,55],[900,70]],.19,175);
  mountain([[-5,65],[30,40],[82,85],[138,94],[161,126],[195,112],[262,150],[331,146],[409,173],[496,181],[580,154],[643,147],[722,99],[746,103],[805,68],[850,110],[910,80]],.32,191);
  mountain([[-10,88],[26,94],[48,77],[113,134],[158,127],[219,173],[289,185],[342,202]],.54,203,true);
  mountain([[513,194],[555,183],[620,166],[640,171],[702,144],[739,145],[807,108],[856,125],[905,61]],.47,200,true);
  for(let j=0;j<490;j++){
    const x=rand()*900,y=180+rand()*80;
    dot(x,y,rand()**3*56,.18+rand()*.55,ink,rand()*.16);
  }
  for(let j=0;j<48;j++)dot(658+(rand()-.5)*32,184+rand()*51,rand()*20,.58,'#cb6c46',rand()*.25);
  // A distant riverside pavilion and the pines along the bank.
  for(let j=0;j<2;j++){
    c.save();if(j){c.translate(900,40);c.scale(-.74,.88)}
    mountain([[-5,129],[42,153],[74,139],[140,182],[202,197],[294,211]],.91,218,true);
    for(let k=0;k<82;k++){
      let x=rand()*207;pine(x,202-(207-x)*.16,rand()*(207-x)*.31+6,.63,deep);
    }
    if(!j){
      const x=184,y=186;
      for(let u of [-10,-6,6,10])brush([[x+u,y],[x+u,y-13]],deep,.9,1.5);
      brush([[x-18,y-16],[x-13,y-15],[x-6,y-18],[x,y-24],[x+6,y-18],[x+13,y-15],[x+18,y-16],[x+12,y-12],[x-12,y-12]],deep,.92);
      brush([[x,y-23],[x,y-28]],deep,1,1.2);
      brush([[x-14,y],[x+14,y]],deep,1,2.8);
    }
    for(let k=0;k<600;k++){
      const x=rand()*307;
      dot(x,211-(1-x/307)*(rand()*26+13),rand()*23,rand()*4,deep,rand()*.5);
    }
    for(let k=0;k<254;k++)dot(rand()*300,205+rand()*21,rand()*34,rand(),deep,rand()*.35);
    c.restore();
  }
  brush([[427,219],[448,221],[480,219],[469,224],[439,224]],deep,.98);
  brush([[453,220],[455,214],[460,212],[468,212],[473,219]],deep,.9);
  brush([[444,221],[445,210],[448,207],[450,211],[448,215],[449,221]],deep,.95);
  dot(447,206,2,2,deep);brush([[442,206],[447,202],[452,206]],deep,1);
  brush([[448,211],[418,229]],deep,1,1);
  for(let j=0;j<18;j++)dot(453+(rand()-.5)*43,227+rand()*6,rand()*12,.45,deep,rand()*.45);
  for(let [x,y,r] of [[291,68,1],[327,54,.72],[353,74,.55],[274,85,.47],[368,62,.42]]){
    c.save();c.translate(x,y);c.scale(r,r);c.rotate((rand()-.5)*.8);
    brush([[-13,-7],[-5,-5],[0,-1],[5,-5],[12,-6],[6,-4],[0,2],[-6,-3]],deep,.84);c.restore();
  }
  const pixels=c.getImageData(0,0,1800,510);
  for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]*=.84+rand()*.29;
  c.putImageData(pixels,0,0);
  scenery.set(dark,canvas);return canvas;
}
// Small, independent illustrations for the six discovery collections.
function themeDrawing(i){
  const birds=`<path d="M174 42q6-3 10 3 2-6 10-6-7 2-10 9-4-6-10-6m25-11q4-2 8 2 4-4 9-4-5 1-9 7-4-5-8-5"/>`;
  const art=[
    '',
    `<circle cx="235" cy="39" r="26" fill="#e7c782"/>
    <path d="M0 84Q60 52 111 75T231 71T320 47V111H0Z" opacity=".2"/>
    <path d="M0 100Q70 83 131 90T250 84T320 65V111H0Z" opacity=".32"/>
    <path d="M151 102h80m20-9h40m-152-5h56m23-4h43m-49 10h31" fill="none" stroke="#e6c281" stroke-width="2"/>
    <path d="M311 0q-19 54-90 103 39-22 60-41-20 22-23 43 10-22 30-45L320 29V0M304 18q-64 7-104 4l55 5-28 10 59-13Z" opacity=".88"/>
    ${Array.from({length:15},(_,n)=>`<path d="M${207+n*5} ${22+n%4}q4 17 -5 ${16+n%5*6}q7-10 5-${16+n%5*6}"/>`).join('')}`,
    `<path d="M0 86Q63 55 114 78T221 76T320 51V110H0Z" opacity=".19"/>
    <path d="M0 109Q94 77 152 92T320 68V110H0Z" opacity=".27"/>
    <path d="M194 89q29 5 72-1l-14 8h-44zM224 87l1-62 3 62z"/>
    <path d="M230 33l26 44-25 5zm-7 12-21 36h20z" fill="#b16b44"/>
    <path d="M157 98h62m9 4h48m-29-3h48" stroke="currentColor" opacity=".45"/>${birds}`,
    `<path d="M320 80Q268 78 241 47L218 21l22 32-54-13 58 20q25 21 47 25l-62 10 63-4-15 19h19l24-13M282 80l6-27 21-27-25 26-22 22" opacity=".88"/>
    ${[[230,36],[215,23],[277,55],[190,38],[242,66],[285,43],[302,23],[206,47],[258,89],[165,77],[222,92]].map(([x,y],j)=>`<g transform="translate(${x} ${y}) scale(${j%3===0?1.2:.9})">${[0,72,144,216,288].map(a=>`<ellipse cy="-5" ry="6" rx="4.6" fill="${j%2?'#c3534c':'#e89386'}" opacity=".75" transform="rotate(${a})"/>`).join('')}<circle r="2" fill="#ffdc81"/></g>`).join('')}`,
    `<circle cx="230" cy="49" r="22" fill="#cd6042"/>
    <path d="M0 87Q104 98 147 74T239 67T320 45V110H0Z" fill="#cf9954" opacity=".45"/>
    <path d="M0 91Q67 77 166 94T320 69V111H0Z" fill="#c3975b"/>
    <path d="M144 102l65-21 38 6 6-30h30l6 19 31-12v16l-30 11-47 7-42-8zM250 57V47h6v4h5v-4h6v4h6v-4h6v4h5v6z" fill="#8c6447"/>
    <path d="M269 47V15q10 6 20 0l-3 9 4 6q-10 5-19 0v17z" fill="#ac4930"/>${birds}`,
    `<g stroke="currentColor" opacity=".22">${Array.from({length:44},(_,n)=>`<path d="M${125+(n*31)%218} ${(n*17)%108}l-8 19"/>`).join('')}</g>
    <path d="M252 112Q257 15 203 8q-20 58 49 104M252 112Q254 26 317 20q-2 57-65 92" opacity=".7"/>
    <path d="M236 115Q223 46 145 60q19 40 91 55m16-3Q284 54 329 79q-17 25-77 33" opacity=".95"/>
    <path d="M250 109Q202 44 166 29q-1 26 38 42Z" opacity=".42"/>
    <path d="M253 110Q239 48 207 15M252 111Q273 48 311 26M233 109Q205 78 151 63M263 109l48-27" stroke="#fff" stroke-width="1.6" opacity=".61" fill="none"/>`
  ];
  return i?`<svg class="motif" viewBox="0 0 320 110" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${art[i]}</svg>`:'';
}

