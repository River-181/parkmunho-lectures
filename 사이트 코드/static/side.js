/* 곁방. 물건 다섯(갈래), 뒤쪽의 문 다섯(갈 방), 떠다니는 먼지(모름). 밝은 점 하나가 영상 한 편이고,
   흐린 점은 다른 방처럼 모양(물건, 문)을 그린다. 문과 그 앞의 영상 점은 갈 방의 색이다.
   고르면 그 물건이 그림 가득 커지고, 커진 점을 누르면 그 영상으로 간다. 0 방 전체, 1~5 갈래, 6 갈 곳, 7 모름.
   점의 넷째 값은 side.py의 THINGS + 다섯 방 + 모름의 차례(0~4, 5~9, 10). */
(()=>{
const {sin,cos,PI,hypot,abs,sqrt,min,max}=Math,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd=23;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const $=i=>document.getElementById(i),pic=$('pic'),cv=$('side'),box=$('door'),live=$('live'),tip=$('tip'),x=cv.getContext('2d');
const css=n=>getComputedStyle(cv).getPropertyValue(n).trim(),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,v)=>{v=max(0,min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
const ink=css('--ink'),dust=css('--dust'),lit=css('--lit'),small=()=>innerWidth<761;
const tabs=[...pic.querySelectorAll('.thing')],N=tabs.length;
/* 갈 방의 색. 곁방의 짙은 자주 바탕에서 보이는 것으로 골랐다(우주 보라, 지구 하늘, 생명 초록, 뇌 살구, 의식 흰 파랑) */
const ROOMS=['우주','지구','생명','뇌','의식'],HUE=['#a294f2','#5fcbec','#7fdca4','#f0a893','#e6edf7'];

/* ---- 물건. 0~1 네모 안에 그리고 아래가 1이다. fill: 점이 담기는 곳, line: 윤곽 ---- */
const arc=(cx,cy,rx,ry,a=0,b=2*PI,n=36)=>Array.from({length:n+1},(_,i)=>{const q=mix(a,b,i/n);return[cx+rx*cos(q),cy+ry*sin(q)]});
const rect=(a,b,c,d,r=.03)=>[...arc(c-r,b+r,r,r,-PI/2,0,5),...arc(c-r,d-r,r,r,0,PI/2,5),...arc(a+r,d-r,r,r,PI/2,PI,5),...arc(a+r,b+r,r,r,PI,PI*1.5,5)].concat([[c-r,b]]);
const pot=[...arc(.5,.13,.37,.05,PI,0,18),...Array.from({length:21},(_,i)=>{const t=i/20;return[.5+.37*Math.pow(1-t,.55)*(1+.12*sin(t*PI)),.13+.84*t]}),...Array.from({length:21},(_,i)=>{const t=1-i/20;return[.5-.37*Math.pow(1-t,.55)*(1+.12*sin(t*PI)),.13+.84*t]})];
const wave=(y,w,n)=>Array.from({length:n*2+1},(_,i)=>[.5-w+w*i/n,y+(i%2?.045:0)]);
const stone=[[.5,.9,.4,.075],[.47,.745,.31,.075],[.53,.595,.235,.07],[.48,.455,.165,.065],[.51,.335,.1,.05]].map(s=>arc(...s));
const flame=[[.5,.05],[.545,.13],[.575,.2],[.55,.265],[.5,.285],[.45,.265],[.425,.2],[.46,.13],[.5,.05]];
const THING=[
 {fill:[rect(.2,.27,.8,.95,.1),rect(.14,.12,.86,.245,.06)],line:[rect(.2,.27,.8,.95,.1),rect(.14,.12,.86,.245,.06),rect(.3,.62,.7,.87,.05),[[.2,.5],[.8,.5]],[[.35,.27],[.35,.56]],[[.65,.27],[.65,.56]],arc(.2,.67,.09,.2,PI/2,PI*1.5,14),arc(.8,.67,.09,.2,-PI/2,PI/2,14),arc(.5,.12,.1,.07,PI,2*PI,12)]},
 {fill:[pot],line:[pot,arc(.5,.13,.37,.05,0,PI,18),wave(.24,.36,9),wave(.33,.355,9),wave(.42,.335,9)]},
 {fill:[rect(.08,.8,.88,.95,.025),rect(.16,.645,.94,.79,.025),rect(.1,.49,.82,.635,.025),flame,rect(.4,.3,.6,.48,.05)],line:[rect(.08,.8,.88,.95,.025),rect(.16,.645,.94,.79,.025),rect(.1,.49,.82,.635,.025),flame,rect(.4,.3,.6,.48,.05),[[.14,.8],[.14,.95]],[[.88,.645],[.88,.79]],[[.16,.49],[.16,.635]]]},
 {along:[[[.24,.24],[.5,.24],[.5,.46],[.24,.46],[.24,.24]],[[.68,.18],[.68,.52]],[[.68,.35],[.8,.35]],[[.28,.6],[.7,.6],[.7,.71],[.28,.71],[.28,.83],[.74,.83]]],line:[rect(.08,.1,.92,.93,.02),rect(.03,.05,.97,.12,.03),rect(.03,.91,.97,.98,.03)]},
 {fill:stone,line:stone}];
const inside=(P,a,b)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(P[i][1]>b!==P[j][1]>b&&a<(P[j][0]-P[i][0])*(b-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};

/* 문: 둥근 머리를 인 문틀. 영상 점은 이 안에 담긴다 */
const ARCH=[[0,1],...arc(.5,.26,.5,.26,PI,2*PI,24),[1,1]];
/* ---- 흐린 점: 선을 따라 촘촘히, 속은 성기게. 0~1 네모 안의 자리를 한 번만 셈한다 ---- */
const along=(P,step)=>{const o=[];let rest=0;for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,d]=P[i],L=hypot(c-a,d-b);let t=rest;for(;t<L;t+=step)o.push([mix(a,c,t/L)+(R()-.5)*.008,mix(b,d,t/L)+(R()-.5)*.008]);rest=t-L}return o};
const cloud=(fill,n)=>{const o=[];for(let i=0;o.length<n&&i<n*20;i++){const a=R(),b=R();if(fill.some(P=>inside(P,a,b)))o.push([a,b])}return o};
const EDGE=THING.map(t=>t.line.flatMap(P=>along(P,.006))),MIST=THING.map(t=>t.fill?cloud(t.fill,240):[]),FRAME=along(ARCH,.006),HAZE=cloud([ARCH],160);
/* 큰 네모에서는 다 찍고, 작은 네모에서는 점이 뭉쳐 선이 되지 않게 덜어 낸다 */
const specks=(P,b,size,gap,a)=>{const n=max(1,Math.round(gap/(.006*max(b[2],b[3]*.6))));x.globalAlpha=a;for(let i=0;i<P.length;i+=n)x.fillRect(b[0]+P[i][0]*b[2]-size/2,b[1]+P[i][1]*b[3]-size/2,size,size)};

/* ---- 영상 점 ---- */
const V=JSON.parse($('dots').textContent).map(([id,name,mins,g])=>({id,name,r:1.15+sqrt(min(mins,400))*.2,g,s:g<5?g+1:g<10?6:7,p:R()*7,a:0}));
const COUNT=HUE.map((_,k)=>V.filter(v=>v.g===k+5).length),MOST=max(1,...COUNT);
/* 점의 자리를 물건 안의 0~1로 정한다. 큰 점부터, 되도록 서로 떨어지게 */
const settle=(L,pick,tries)=>{const put=[];L.sort((a,b)=>b.r-a.r);for(const v of L){let best=null,far=-1;for(let n=0;n<tries;n++){const q=pick(),d=put.reduce((m,o)=>min(m,hypot(o[0]-q[0],o[1]-q[1])-o[2]-v.r*.0024),9);if(d>far){far=d;best=q}if(d>.03)break}
  v.u=best;put.push([...best,v.r*.0024])}};
THING.forEach((t,k)=>{const L=V.filter(v=>v.g===k);
  if(t.along){const S=t.along.flatMap(P=>P.slice(1).map((q,i)=>[P[i],q])),D=S.map(([a,b])=>hypot(a[0]-b[0],a[1]-b[1])),all=D.reduce((a,b)=>a+b,0);
    L.sort((a,b)=>a.p-b.p).forEach((v,i)=>{let d=(i+.5)/L.length*all,j=0;while(j<D.length-1&&d>D[j])d-=D[j++];const [a,b]=S[j],q=d/D[j];v.u=[mix(a[0],b[0],q)+(R()-.5)*.022,mix(a[1],b[1],q)+(R()-.5)*.022]});return}
  settle(L,()=>{for(;;){const a=R(),b=R();if(t.fill.some(P=>inside(P,a,b)&&[[.02,0],[-.02,0],[0,.02],[0,-.02]].every(([c,d])=>inside(P,a+c,b+d))))return[a,b]}},26)});
HUE.forEach((_,k)=>{const top=1-.86*COUNT[k]/MOST;settle(V.filter(v=>v.g===k+5),()=>{for(;;){const a=.06+.88*R(),b=mix(top,.975,R());if(inside(ARCH,a,b))return[a,b]}},9)});
V.filter(v=>v.g===10).forEach(v=>v.u=[R(),R()]);

let W=0,H=0,goal=0,prev=0,run=1,t0=0,clock=0,hit=null,seen=true,HOME=[],BIG=[],TOP=0,FOOT=0;
/* 물건 하나하나의 네모 [왼쪽, 위, 너비, 높이]. 방 전체일 때와 고른 때 */
function boxes(){const lb=small()?44:58,top=small()?42:58,wide=W*.96,cw=wide/5,th=min(cw*1.04,(H-top-lb)*.42),gap=small()?30:64,gh=min(cw*(small()?1.5:1.85),H-top-lb-th-gap-8);TOP=max(0,(H-lb-th-gap-gh-top-8)/2);
  const gy=top+TOP,ty=gy+gh+gap;FOOT=ty+th+6;
  HOME=[...THING.map((_,k)=>[W*.02+cw*(k+.5)-th/2,ty,th,th]),...HUE.map((_,k)=>[W*.02+cw*(k+.12),gy,cw*.76,gh]),[W*.02,gy+gh+4,wide,gap-8]];
  const up=small()?54:70,s=min(W*.94,H-up-lb-12),bx=(W-s)/2,by=up+(H-up-lb-s)/2;
  BIG=[...THING.map(()=>[bx,by,s,s]),...HUE.map((_,k)=>[W*.02+cw*(k+.06),up,cw*.88,H-up-lb-8]),[W*.03,up,W*.94,H-up-lb-8]]}
const show=(state,s)=>state===0||state===s?1:0;
/* 물건 g가 지금 있는 네모와 진하기 */
function now(g,e){const s=g<5?g+1:g<10?6:7,A=prev===s?BIG[g]:HOME[g],B=goal===s?BIG[g]:HOME[g],a=show(prev,s),b=show(goal,s);
  return{b:A.map((v,i)=>mix(v,B[i],e)),a:a&&b?1:a?1-sm(0,.45,e):b?sm(.5,1,e):0,z:mix(prev===s?1:0,goal===s?1:0,e)}}
function path(P,b){x.beginPath();P.forEach(([u,v],i)=>x[i?'lineTo':'moveTo'](b[0]+u*b[2],b[1]+v*b[3]))}
function draw(){const e=run<.5?4*run**3:1-(2-2*run)**3/2,at=Array.from({length:11},(_,g)=>now(g,e)),fit=small()?.72:min(1,W/820);x.clearRect(0,0,W,H);x.lineJoin=x.lineCap='round';
  /* 문: 갈 방의 색 점으로 그린 문틀. 문에서 위로 흩어지는 점은 그 방으로 이어진다는 뜻이다 */
  HUE.forEach((c,k)=>{const o=at[k+5];if(o.a<.02)return;const[bx,by,bw,bh]=o.b;x.fillStyle=c;specks(FRAME,o.b,mix(1.8,2.4,o.z),3.4,o.a*.95);specks(HAZE,o.b,1.4,3,o.a*.4);
    for(let i=0;i<46;i++){const q=(i*.618+(CALM?0:clock*.05))%1,spread=(((i*37)%23)/23-.5)*bw*(.7-.55*q);x.globalAlpha=o.a*.75*(1-q);x.fillRect(bx+bw/2+spread-1,by-q*min(by-4,bh*.3),1.8,1.8)}});
  /* 바닥: 문과 물건 사이에 흩어진 금 */
  if(at[5].a>.02&&at[5].z<.98){const g=HOME[5],l=HOME[9],y0=g[1]+g[3],y1=l[1]+l[3];x.fillStyle=dust;x.globalAlpha=at[5].a*(1-at[5].z)*.6;for(let i=0;i<W;i+=7)x.fillRect(i,mix(y0,y1,i/W),1.6,1.6)}
  THING.forEach((t,k)=>{const o=at[k];if(o.a<.02)return;x.fillStyle=dust;specks(EDGE[k],o.b,mix(1.6,2.4,o.z),3.2,o.a*.9);specks(MIST[k],o.b,mix(1.1,1.8,o.z),2.4,o.a*.4);
    if(k===2){const [bx,by,bw,bh]=o.b,q=CALM?1:1+.05*sin(clock*5)+.03*sin(clock*11.3),r=max(0,bw*.42*q),h=x.createRadialGradient(bx+bw*.5,by+bh*.2,0,bx+bw*.5,by+bh*.2,r);h.addColorStop(0,lit+'55');h.addColorStop(1,lit+'00');x.globalAlpha=o.a;x.fillStyle=h;x.beginPath();x.arc(bx+bw*.5,by+bh*.2,r,0,7);x.fill()}});
  for(const v of V){const o=at[v.g],[bx,by,bw,bh]=o.b;v.a=o.a;if(o.a<.02)continue;let u=v.u[0],w=v.u[1];
    if(v.g===10){u=(u+clock*.004*(1+sin(v.p))+1)%1;w=max(0,min(1,w+.05*sin(clock*.35+v.p*3)))}
    v.x=bx+u*bw;v.y=by+w*bh;v.q=v.r*fit*(v.g<5?mix(.82,2.1,o.z):v.g<10?mix(.62,1.25,o.z):mix(.8,1.5,o.z));
    x.globalAlpha=o.a*(v.g===10?mix(.5,.7,o.z):.94);x.fillStyle=v.g<5?lit:v.g<10?HUE[v.g-5]:dust;x.beginPath();x.arc(v.x,v.y,v===hit?v.q+3:v.q,0,7);x.fill()}
  /* 문패: 갈 방의 이름. 점에 가리지 않게 맨 나중에 그린다 */
  HUE.forEach((c,k)=>{const o=at[k+5];if(o.a<.02)return;const[bx,by,bw,bh]=o.b,f=small()?14:o.z>.5?22:18,w=f*(ROOMS[k].length+1),h=f*1.7,cy=by+min(bh*.22,bw*.45);x.globalAlpha=o.a;x.fillStyle=css('--bg');x.fillRect(bx+bw/2-w/2,cy-h/2,w,h);
    x.fillStyle=c;x.font=`700 ${f}px Hahmlet,serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(ROOMS[k],bx+bw/2,cy+f*.04)});
  x.globalAlpha=1}
function size(){const d=min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);boxes();
  tabs.forEach((b,k)=>{const w=b.offsetWidth,o=HOME[k];let X=k<5?o[0]+o[2]/2-w/2:k===5?W*.02:W-w-W*.02,Y=k<5?(goal?H-b.offsetHeight-2:FOOT):goal?8:TOP;if(k===5&&!goal&&!small())Y=max(0,HOME[5][1]-b.offsetHeight-14);if(k===6&&!goal&&!small())Y=HOME[10][1]+HOME[10][3]/2-b.offsetHeight/2;
    b.style.transform=`translate(${max(0,min(W-w,X))}px,${Y}px)`});draw()}
function step(t){requestAnimationFrame(step);if(!seen||document.hidden||t-t0<30)return;const dt=min(.25,(t-t0)/1000);t0=t;clock+=dt;if(run<1){run=min(1,run+dt/1.1);if(run>=1)prev=goal}draw()}

/* 고르기: 이름표, 큰 단추, 그림, 키보드, 주소가 모두 이 함수를 부른다 */
function go(n,{push=true,tell=true,jump=false}={}){
  n=max(0,min(N,n));if(run<1)prev=run>.5?goal:prev;goal=n;hit=null;tip.style.opacity=0;box.classList.toggle('picked',n>0);
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i+1===n));document.querySelectorAll('[data-panel]').forEach(a=>a.classList.toggle('on',+a.dataset.panel===n-1));
  if(CALM||jump||prev===n){run=1;prev=n}else run=0;
  if(push)history.replaceState(null,'',n?'#'+encodeURIComponent(tabs[n-1].dataset.name):location.pathname);
  if(tell){live.textContent=n?`${tabs[n-1].querySelector('span').textContent}, ${tabs[n-1].querySelector('small').textContent}이 나왔다`:'방 전체로 돌아왔다';const far=!small()&&box.getBoundingClientRect().top<-40;if(n&&(small()||far))(far?box:pic).scrollIntoView({behavior:CALM?'auto':'smooth',block:'start'})}
  size()}
tabs.forEach((b,i)=>b.onclick=()=>go(goal===i+1?0:i+1));
/* 단추를 누르면 그 단추가 든 판이 사라지므로, 키보드의 자리는 이름표로 옮긴다 */
const keep=(e,n)=>{if(e.detail===0)(n?tabs[n-1]:document.querySelector('#intro .go')).focus({preventScroll:true})};
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{const n=+b.dataset.go;go(n);keep(e,n)}));
pic.addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(i<0||!d||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const n=(i+d+N)%N;tabs[n].focus({preventScroll:true});go(n+1)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&goal>0){const inside=box.contains(document.activeElement);go(0);if(inside)keep({detail:0},0)}});
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const video=m=>{let b=null,d=8;for(const v of V){if(v.a<.6)continue;const n=hypot(v.x-m[0],v.y-m[1])-v.q;if(n<d){d=n;b=v}}return b};
const thing=m=>{const i=HOME.findIndex(b=>m[0]>=b[0]&&m[0]<=b[0]+b[2]&&m[1]>=b[1]&&m[1]<=b[1]+b[3]);return i<0?0:i<5?i+1:i<10?6:7};
let last=0;cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.timeStamp-last<40)return;last=e.timeStamp;const m=xy(e);hit=run<1||!goal?null:video(m);cv.style.cursor=hit||!goal&&thing(m)?'pointer':'';
  tip.style.opacity=hit?1:0;if(hit){tip.textContent=hit.name;tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'}if(CALM)draw()});
cv.addEventListener('pointerleave',()=>{hit=null;tip.style.opacity=0;if(CALM)draw()});
cv.addEventListener('click',e=>{const m=xy(e);if(!goal){const n=thing(m);if(n)go(n);return}const v=e.pointerType==='touch'||run<1?null:video(m);if(v)location.href='/v/'+v.id+'/'});
/* 주소의 이름이 물건이면 그 물건을, 아래 목록이면 그 목록을 연다 */
const fromHash=()=>{const n=decodeURIComponent(location.hash.slice(1)),i=tabs.findIndex(b=>b.dataset.name===n),d=n&&$(n);if(i>=0){go(i+1,{push:false,tell:false,jump:true});if(!small())scrollTo(0,0)}else if(d&&d.tagName==='DETAILS'){d.open=true;d.scrollIntoView()}else if(!n&&goal)go(0,{push:false,tell:false,jump:true})};
addEventListener('hashchange',fromHash);document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{const d=$(decodeURIComponent(a.hash.slice(1)));if(d&&d.tagName==='DETAILS')d.open=true}));
new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(cv);
new ResizeObserver(()=>{if(W!==cv.clientWidth||H!==cv.clientHeight)size()}).observe(cv);document.fonts&&Promise.all([document.fonts.ready,document.fonts.load('700 20px Hahmlet','우주지구생명뇌의식')]).then(size,size);
size();fromHash();if(!CALM)requestAnimationFrame(step);
})();
