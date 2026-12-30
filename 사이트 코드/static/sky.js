/* 자료실의 펼쳐 보기. 점 하나가 영상 한 편이다. 세로가 해, 칸이 방이다(폰에서는 가로가 해).
   고른 조건이나 찾는 말에 맞는 점만 켜고 나머지는 흐리게 남긴다. */
(root=>{
const{ROOMS,LEFT,dye,long,clock}=root.Shelf,PAL=[LEFT.colors,...root.Shelf.PAL.slice(1)],{min,max,sqrt}=Math;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const rnd=i=>{const s=Math.sin(i*127.1+3)*43758.5453;return s-Math.floor(s)};
const seed=id=>{let h=7;for(const c of id)h=Math.imul(h,31)+c.charCodeAt(0)|0;return(h>>>0)%99991};
let host,env,data,box,cv,x,tip,live,Q=[],B=[],hot=-1,on=null,docked=false,touch=false,y0=2010,y1=2026;
const keyOf=v=>ROOMS.includes(v[3])?ROOMS.indexOf(v[3])+1:0,phone=()=>innerWidth<761;

function draw(where,d,ctx){host=where;env=ctx;data=d;hot=-1;docked=false;
  const base=ctx.base,hits=new Set(d.videos.map(v=>v[0]));on=hits.size===base.length?null:hits;
  if(!d.videos.length){host.replaceChildren();if(d.works.length){const p=el('p','say',`여기 맞는 ${d.works.length.toLocaleString()}건은 영상이 없는 책과 글이라 점으로 그리지 않는다. `),b=el('button','','책꽂이에서 보기');b.type='button';b.onclick=()=>ctx.view('shelf');p.append(b);host.append(p)}return}
  const faces=new Map(ctx.covers.map(c=>[c.id,c]));
  box=el('div','sky');cv=el('canvas');cv.tabIndex=0;cv.setAttribute('role','application');cv.setAttribute('aria-label',`영상 ${d.videos.length.toLocaleString()}편을 방과 해로 펼친 그림. 화살표 글쇠로 점을 옮기고 엔터로 연다. 글로 읽으려면 목록 보기를 쓴다`);
  tip=el('div','tip');tip.hidden=true;live=el('p','hear');live.setAttribute('aria-live','polite');x=cv.getContext('2d');box.append(cv,tip,live);
  const many=d.works.length;host.replaceChildren(box,el('p','say',`점 하나가 영상 한 편이다. 점이 클수록 길다. ${phone()?'왼쪽에서 오른쪽으로':'위에서 아래로'} 갈수록 요즘 것이다. 큰 점은 먼저 볼 대표작이다.`+(many?` 영상이 없는 책과 글 ${many.toLocaleString()}건은 책꽂이와 목록에 있다.`:'')));
  const ys=base.map(v=>+v[7]).filter(Boolean);y0=min(...ys);y1=max(...ys);
  Q=base.map(v=>{const s=seed(v[0]);return{v,k:keyOf(v),r:.9+sqrt(max(v[13]/60,1))*.4,p:faces.get(v[0]),a:rnd(s),b:rnd(s+9e4)}});
  lay();
  cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||docked)return;const n=near(e,14);if(n!==hot){hot=n;ring();n<0?tip.hidden=true:show(e)}});
  cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!docked){hot=-1;tip.hidden=true;ring()}});
  cv.addEventListener('pointerdown',e=>touch=e.pointerType==='touch');
  cv.addEventListener('click',e=>{const t=touch,n=near(e,t?24:14);if(n<0){docked=false;tip.hidden=true;hot=-1;return ring()}hot=n;ring();if(t){docked=true;show(null)}else location.href=href(Q[n].v)});
  cv.addEventListener('keydown',keys);cv.addEventListener('blur',()=>{if(!docked){tip.hidden=true;hot=-1;ring()}})}
const href=v=>`/v/${v[0]}/`+(data.timed.has(v[0])?`?t=${data.timed.get(v[0])}`:'');
const lit=q=>!on||on.has(q.v[0]);

function lay(){const m=phone(),w=box.clientWidth,here=[1,2,3,4,5,0].filter(k=>Q.some(q=>q.k===k)),n=k=>Q.filter(q=>q.k===k).length,weigh=k=>sqrt(n(k))*(k?1:.62),all=here.reduce((s,k)=>s+weigh(k),0);
  const h=m?max(300,here.length*270):max(560,min(860,innerHeight-90)),d=min(2,devicePixelRatio||1);box.style.height=h+'px';cv.width=w*d;cv.height=h*d;x.setTransform(d,0,0,d,0,0);
  box.querySelectorAll('.nm,.lb,.yr,.ring').forEach(e=>e.remove());
  const L=m?h:w,least=m?150:min(150,w/here.length*.8),rest=L-least*here.length;let p=0;B=[];for(const k of here){const f=least+rest*weigh(k)/all;B[k]=[p,f];p+=f}
  const span=y1-y0+1,T0=m?14:132,T1=m?w-14:h-14;
  for(const q of Q){const b=B[q.k],t=T0+(T1-T0)*((+q.v[7]||y0)-y0+.08+.84*q.a)/span;q.x=m?t:b[0]+14+(b[1]-28)*q.b;q.y=m?b[0]+72+(b[1]-84)*q.b:t}
  for(const k of here){const e=el(k?here.length>1?'button':'div':LEFT.href?'a':'div','nm sh'+k);if(!k){dye(e,LEFT.colors);if(LEFT.href)e.href=LEFT.href}e.append(el('span','han',k?ROOMS[k-1]:LEFT.name),el('span','n',Q.filter(q=>q.k===k&&lit(q)).length.toLocaleString()+'편'));e.style.left=(m?0:B[k][0])+'px';e.style.top=(m?B[k][0]:0)+'px';e.style.width=(m?w:B[k][1])+'px';
    if(e.tagName==='BUTTON'){e.type='button';e.title=`${ROOMS[k-1]}만 크게 보기`;e.onclick=()=>env.stage(ROOMS[k-1])}box.append(e)}
  const step=m?5:span>12?5:2;for(let y=Math.ceil(y0/step)*step;y<=y1;y+=step){const e=el('span','yr',y),t=T0+(T1-T0)*(y-y0)/span;m?(e.style.left=min(w-40,t)+'px',e.style.top='54px'):(e.style.left='8px',e.style.top=t-9+'px');e.style.color=PAL[here[0]][1];box.append(e)}
  /* 대표작 이름: 자기 칸 안에서 서로 겹치지 않게 아래로 민다 */
  const put=[];for(const k of here){const b=B[k],g=Q.filter(q=>q.p&&q.k===k&&lit(q)).sort((a,c)=>m?a.x-c.x:a.y-c.y);let low=0;g.forEach((q,j)=>{
      if(m){q.y=b[0]+92+j*((b[1]-104)/g.length)}else q.x=b[0]+26;
      const a=el('a','lb sh'+k,q.p.title);a.href=href(q.v);a.style.maxWidth=(m?min(250,w*.62):max(96,min(260,b[1]-56)))+'px';box.append(a);
      if(!m){const H=a.offsetHeight;q.y=max(q.y,low+H/2);low=q.y+H/2+4;if(q.y+H/2>h-6)q.y=h-6-H/2}
      const W=a.offsetWidth,H=a.offsetHeight,X=m&&q.x+W+20>w?q.x-W-14:q.x+14;a.style.left=max(4,X)+'px';a.style.top=q.y-H/2+'px';put.push([max(4,X),q.y-H/2,W,H])})}
  Q.forEach(q=>q.u=!q.p&&put.some(o=>q.x>o[0]-q.r-2&&q.x<o[0]+o[2]+q.r&&q.y>o[1]-q.r&&q.y<o[1]+o[3]+q.r));
  const r=el('i','ring');r.hidden=true;box.append(r);dots()}
function dots(){const m=phone(),w=box.clientWidth,h=box.clientHeight;x.globalAlpha=1;x.clearRect(0,0,w,h);B.forEach((b,k)=>{if(!b)return;x.fillStyle=PAL[k][0];m?x.fillRect(0,b[0],w,b[1]+1):x.fillRect(b[0],0,b[1]+1,h)});
  for(const pass of[0,1])for(const q of Q){const l=lit(q);if(+l!==pass)continue;const big=q.p&&l;x.globalAlpha=on?(l?(q.u?.3:.95):.13):big?1:q.u?.13:.66;x.fillStyle=big||(on&&l)?PAL[q.k][3]:PAL[q.k][2];x.beginPath();x.arc(q.x,q.y,max(on&&l?2.4:0,q.r),0,7);x.fill();if(big){x.globalAlpha=1;x.strokeStyle=PAL[q.k][3];x.lineWidth=2;x.beginPath();x.arc(q.x,q.y,max(5,q.r)+4,0,7);x.stroke()}}}
function ring(){const r=box.querySelector('.ring'),q=Q[hot];r.hidden=!q;cv.style.cursor=q?'pointer':'default';if(!q)return;const s=q.r+5;r.style.cssText=`left:${q.x-s}px;top:${q.y-s}px;width:${s*2}px;height:${s*2}px;border-color:${PAL[q.k][3]}`}
function near(e,far){const r=cv.getBoundingClientRect(),a=e.clientX-r.left,b=e.clientY-r.top;let z=-1,d=far*far;Q.forEach((q,i)=>{if(!lit(q))return;const t=(q.x-a)**2+(q.y-b)**2;if(t<d){d=t;z=i}});return z}
const words=v=>[`${v[10]}, ${v[2]}, ${v[7]}년, ${long(v[13])}`+(v[5]!=='직접'?', 다른 사람이 만든 것':''),data.timed.has(v[0])?`${clock(data.timed.get(v[0]))}부터 함께 나옴`:''];
function show(e){const q=Q[hot],v=q.v,[one,two]=words(v);tip.replaceChildren(el('b','',v[1]),el('span','',one),...(two?[el('span','two',two)]:[]));tip.classList.toggle('dock',docked);
  if(docked){const p=el('p','act'),a=el('a','','열기'),c=el('button','','닫기');a.href=href(v);c.type='button';c.onclick=()=>{docked=false;tip.hidden=true;hot=-1;ring()};p.append(a,c);tip.append(p);tip.removeAttribute('style');tip.hidden=false;return}
  tip.hidden=false;const r=cv.getBoundingClientRect(),cx=e?e.clientX:r.left+q.x,cy=e?e.clientY:r.top+q.y;tip.style.left=max(10,min(innerWidth-tip.offsetWidth-10,cx+16))+'px';tip.style.top=max(10,min(innerHeight-tip.offsetHeight-10,cy+16))+'px'}
/* 글쇠: 때를 따라 앞뒤로(폰 모양에서는 좌우), 옆 방으로 */
function keys(e){if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='Escape'){hot=-1;tip.hidden=true;return ring()}if(e.key==='Enter'&&hot>=0){location.href=href(Q[hot].v);return}
  const m=phone(),fwd=m?'ArrowRight':'ArrowDown',back=m?'ArrowLeft':'ArrowUp',over=m?'ArrowDown':'ArrowRight',prev=m?'ArrowUp':'ArrowLeft';if(![fwd,back,over,prev,'Home','End'].includes(e.key))return;e.preventDefault();
  const t=q=>m?q.x:q.y,rooms=[1,2,3,4,5,0].filter(k=>Q.some(q=>q.k===k&&lit(q))),run=k=>Q.map((q,i)=>i).filter(i=>Q[i].k===k&&lit(Q[i])).sort((a,b)=>t(Q[a])-t(Q[b]));
  if(hot<0)hot=run(rooms[0])[0];else{const q=Q[hot];if(e.key===over||e.key===prev){const k=rooms[rooms.indexOf(q.k)+(e.key===over?1:-1)];if(k!=null)hot=run(k).reduce((a,b)=>Math.abs(t(Q[b])-t(q))<Math.abs(t(Q[a])-t(q))?b:a)}
    else{const l=run(q.k),i=l.indexOf(hot);hot=e.key==='Home'?l[0]:e.key==='End'?l[l.length-1]:l[max(0,min(l.length-1,i+(e.key===fwd?1:-1)))]}}
  const r=cv.getBoundingClientRect(),y=r.top+Q[hot].y;if(y<40||y>innerHeight-120)scrollBy(0,y-innerHeight/2);ring();show(null);const v=Q[hot].v;live.textContent=[v[1],...words(v)].filter(Boolean).join('. ')}
function clear(){if(host)host.replaceChildren();Q=[];hot=-1}
let w=innerWidth,wait;addEventListener('resize',()=>{if(!host||host.hidden||!Q.length||innerWidth===w)return;w=innerWidth;clearTimeout(wait);wait=setTimeout(()=>env.again(),120)});
addEventListener('scroll',()=>{if(tip&&!docked&&document.activeElement!==cv)tip.hidden=true},{passive:true});
(root.LibraryViews=root.LibraryViews||{}).sky={draw,clear};
})(window);
