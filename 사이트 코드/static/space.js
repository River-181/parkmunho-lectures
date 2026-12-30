/* 우주 방. 깊이 하나(depth)로 움직인다: 0 문, 1 은하, 2 별, 3 원자, 4 전자.
   들어갈 때는 지금 그림의 한 점(AIM)으로 다가가 나머지가 화면 밖으로 흩어지고, 그 점에서 다음 그림이 커진다. 나올 때는 같은 식을 거꾸로 읽는다. */
(()=>{
const {sin,cos,PI,hypot,abs,sqrt,min,max,log,floor}=Math,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd=11;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*log(1-R()))*cos(2*PI*R());
const css=(e,n)=>getComputedStyle(e).getPropertyValue(n).trim(),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const ball=()=>{const z=2*R()-1,a=2*PI*R(),q=sqrt(1-z*z);return[q*cos(a),q*sin(a),z]};

/* ---- 그림 넷. lit이면 영상 점의 자리 ---- */
const galaxy=lit=>{if(R()<(lit?.16:.2)){const r=abs(G())*(lit?.24:.17),a=2*PI*R();return[r*cos(a),G()*.06,r*sin(a)]}
  const r=.12+1.45*Math.pow(R(),.72),arm=(R()*2|0)*PI+(R()<.25?PI/2:0),a=arm+log(r/.1)*2.35+G()*.21/(.45+r*.6);return[r*cos(a)+G()*.02,G()*.035*(1.3-r*.5),r*sin(a)+G()*.02]};
const CELL=[...Array(230)].map(ball),grain=p=>{let a=9,b=9;for(const c of CELL){const d=hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]);if(d<a){b=a;a=d}else if(d<b)b=d}return b-a};   // 0이면 알갱이 무늬의 골
const LOOP=[[2.35,.06,.22],[.62,.08,.17],[-.75,.05,.2],[4.1,.07,.14]];
const star=lit=>{const w=R();
  if(lit){const p=ball(),r=.8*Math.pow(R(),.55);return p.map(v=>v*r)}
  if(w<.74)for(;;){const p=ball();if(grain(p)<.045&&R()<.95)continue;return p.map(v=>v*.95)}                       // 겉
  if(w<.86){const p=ball(),r=.05+.17*abs(G());return p.map(v=>v*r)}                                              // 수소가 타는 가운데
  if(w<.95){const p=ball(),r=.96+abs(G())*.06;return p.map(v=>v*r)}                                              // 바깥 기체
  const [a,h,s]=LOOP[R()*LOOP.length|0],t=PI*R(),k=.94+h*sin(t)*1.25+G()*.008,u=a+s*cos(t)*.7+G()*.008;return[k*cos(u),k*sin(u),G()*.02]};
const gamma=n=>{let s=0;for(let i=0;i<n;i++)s-=log(1-R());return s};
const atom=lit=>{for(;;){const r=.185*gamma(3);if(r>1.25||lit&&(r<.24||r>1.05))continue;return ball().map(v=>v*r)}};             // 수소 1s: r²e^(-2r)
const electron=lit=>{for(;;){const p=ball();if(R()*.25>(p[0]*p[1])**2)continue;const r=.105*gamma(7);if(r>(lit?1.08:1.35))continue;return p.map(v=>v*r)}};   // 수소 3d: r⁶e^(-2r/3)·(xy)²
const MAKE=[galaxy,star,atom,electron];                // rooms.py의 SCALES와 같은 차례
const AIM=[[.416,0,.171],[-.3,.36,.82],[0,0,0]];       // 다음으로 들어가는 점: 나선 팔의 별 하나, 별의 겉, 원자의 가운데
const COUNT=[[17000,21000,7500,12000],[8000,11000,4200,6500]];
const K=30;                                            // 한 단계 들어갈 때 화면에서 커지는 정도. 실제 비율이 아니다

const $=i=>document.getElementById(i),pic=$('pic'),cv=$('space'),box=$('door'),dive=$('dive'),mark=$('mark'),ladder=$('ladder'),live=$('live'),tip=$('tip'),x=cv.getContext('2d');
const D=JSON.parse($('dots').textContent),rungs=[...ladder.querySelectorAll('.rung')],small=()=>innerWidth<761;
const ink=css(cv,'--ink'),dust=css(cv,'--dust'),lit=css(cv,'--lit');
const P=MAKE.map((f,k)=>Array.from({length:COUNT[small()?1:0][k]},()=>{const p=f(false);p.push(.35+.65*R(),k==0&&hypot(p[0],p[2])<.16||k==1&&hypot(p[0],p[1],p[2])<.5||R()<.05);return p}));
const V=D.map(([id,name,mins,mask])=>({id,name,mask,r:1.15+3.5*sqrt(min(mins,300)/300),at:MAKE.map((f,k)=>{if(k&&!(mask>>k&1))return null;let p;do p=f(true);while(!k&&mask&1&&(hypot(p[0],p[2])<.3||hypot(p[0],p[2])>.95||p[0]<-.6));return p}),x:0,y:0,a:0}));
let W=0,H=0,S=1,ox=0,oy=0,depth=0,from=0,goal=0,run=1,span=1,t0=0,clock=0,seen=true,hit=null;

/* 그림 k를 도는 쪽으로 돌린다 */
const turn=(k,p)=>{const y=k==0?.05*sin(clock*.22):k==1?.16*sin(clock*.2):k==2?clock*.12:.5*sin(clock*.25),t=k==0?mix(1.02,1.33,sm(0,1,depth)):k==1?.1:k==3?.12:0,c=cos(y),s=sin(y),X=p[0]*c+p[2]*s,Z=p[2]*c-p[0]*s;return[X,p[1]*cos(t)-Z*sin(t),p[1]*sin(t)+Z*cos(t)]};
const base=k=>k==0?mix(1.04,1.3,sm(0,1,depth)):1;
/* 그림 k가 지금 놓인 자리와 크기. 안 보이면 null */
function place(k){const f=depth-(k+1),b=base(k);
  if(f<=0&&k>0){const g=1+f;if(g<=0)return null;const a=turn(k-1,AIM[k-1]),n=(1-sm(0,.8,g))*base(k-1);return{s:b*K**f,cx:a[0]*n,cy:a[1]*n,o:[0,0,0],a:sm(.04,.62,g)}}
  if(f<=0)return{s:b,cx:0,cy:0,o:[0,0,0],a:1};
  if(f>=1||k>2)return null;const o=turn(k,AIM[k]),n=(1-sm(0,.8,f))*b;return{s:b*K**f,cx:o[0]*n,cy:o[1]*n,o,a:1-sm(.3,.92,f)}}
const cam=4.6;
const put=(L,v,s=L.s)=>{const z=cam-(v[2]-L.o[2])*s;if(z<.5)return null;const q=cam/z;return[ox+(L.cx+(v[0]-L.o[0])*s)*q*S,oy-(L.cy+(v[1]-L.o[1])*s)*q*S,q,v[2]]};

function draw(){
  x.clearRect(0,0,W,H);const g=.72+S/900,pack=MAKE.map((_,k)=>place(k));
  x.globalCompositeOperation='lighter';
  P.forEach((pts,k)=>{const L=pack[k];if(!L)return;
    for(const p of pts){const q=put(L,turn(k,p));if(!q||q[0]<-4||q[0]>W+4||q[1]<-4||q[1]>H+4)continue;
      let a=p[3]*L.a*(k==0?.85:k==1?(q[3]<0?.12:1):k==2?.8:.8);if(k==1&&p[4])a*=.8;
      x.globalAlpha=min(1,a);x.fillStyle=p[4]?ink:dust;const s=(k==0?1.25:k==1?1.5:1.2)*g*min(2.2,q[2]);x.fillRect(q[0]-s/2,q[1]-s/2,s,s)}});
  x.globalCompositeOperation='source-over';
  /* 원자핵: 보이게 크게 그린다 */
  const N=pack[2];if(N){const q=put(N,[0,0,0]);if(q){x.globalAlpha=N.a;x.fillStyle=ink;x.beginPath();x.arc(q[0],q[1],min(60,4.6*g*max(.25,min(6,N.s))),0,7);x.fill()}}
  /* 영상 점: 이 단계를 말하는 영상만 다음 그림으로 옮겨 가 모인다 */
  const lo=max(0,min(2,floor(depth)-1)),hi=lo+1,f=max(0,min(1,depth-1-lo)),e=sm(.12,.88,f),A=pack[lo],B=pack[hi],one=sm(0,1,depth);
  x.fillStyle=lit;for(const v of V){v.a=0;let q=null,al=0;const inA=!lo||v.at[lo],inB=v.at[hi],la=lo?1:v.mask&1?1:mix(1,.1,one);
    if(inA&&inB&&f>0&&f<1){const a=A&&put(A,turn(lo,v.at[lo]),base(lo)*K**(f*.3)),b=B&&put(B,turn(hi,v.at[hi]));q=a&&b?[mix(a[0],b[0],e),mix(a[1],b[1],e)]:b||a;al=mix(la,1,e)}
    else if(inA&&f<1){q=A&&put(A,turn(lo,v.at[lo]));al=la*(A?A.a:0)}
    else if(inB&&f>0){q=B&&put(B,turn(hi,v.at[hi]));al=B?B.a:0}
    if(!q||al<.02)continue;v.x=q[0];v.y=q[1];v.a=al;x.globalAlpha=al*.95;const r=v.r*g*(v==hit?1.9:1)*(v.mask&1?1+.7*one*(1-sm(1,1.6,depth)):1);x.beginPath();x.arc(q[0],q[1],r,0,7);x.fill()}
  x.globalAlpha=1;
  /* 들어갈 자리의 고리 */
  const at=goal,ready=at>0&&at<4&&abs(depth-goal)<.02;dive.hidden=!ready;
  if(ready){const L=pack[at-1],q=put(L,turn(at-1,AIM[at-1]));dive.style.left=q[0]+cv.offsetLeft+'px';dive.style.top=q[1]+cv.offsetTop+'px';if(at===1){x.fillStyle=ink;x.beginPath();x.arc(q[0],q[1],3.4*g,0,7);x.fill()}}
  /* 자의 바늘 */
  const c=rungs.map(b=>small()?b.offsetLeft:b.offsetTop),d=max(1,depth)-1,i=min(2,floor(d)),m=mix(c[i],c[i+1],d-i);
  mark.style.transform=small()?`translateX(${m}px)`:`translateY(${m}px)`;mark.style.opacity=min(1,depth)}
function size(){const d=min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);
  if(small()){S=min(W/2.25,H/2.25);ox=W/2;oy=H/2}else{const v=min(H,innerHeight);const n=W<1001;S=min(W*(n?.205:.25),(v-90)*.41);ox=W*(n?.635:.655);oy=v/2+34}draw()}
function step(t){requestAnimationFrame(step);if(!seen||document.hidden||t-t0<30)return;const dt=min(.06,(t-t0)/1000);t0=t;clock+=dt;
  if(run<1){run=min(1,run+dt/span);const e=run<.5?4*run**3:1-(2-2*run)**3/2;depth=mix(from,goal,e)}draw()}

/* 고르기: 자, 큰 단추, 그림, 키보드, 주소가 모두 이 함수를 부른다. 움직이는 중에 불러도 거기서 새 곳으로 간다 */
function go(n,{push=true,tell=true,jump=false}={}){
  n=max(0,min(4,n));goal=n;hit=null;tip.style.opacity=0;box.classList.toggle('picked',n>0);
  rungs.forEach((b,i)=>b.setAttribute('aria-pressed',i+1===n));document.querySelectorAll('[data-panel]').forEach(a=>a.classList.toggle('on',+a.dataset.panel===n-1));
  if(n>0&&n<4)dive.textContent=rungs[n].dataset.to+' 들어가기';
  if(CALM||jump){depth=n;run=1}else{from=depth;run=0;span=min(3.4,.55+1.05*abs(n-depth))}
  const name=n?rungs[n-1].dataset.name:'';
  if(push)history.replaceState(null,'',n?'#'+encodeURIComponent(name):location.pathname);
  if(tell){live.textContent=n?`${name}, 대목 ${document.querySelectorAll('.part.on .says li').length}개가 나왔다`:'우주 전체로 돌아왔다';if(small()&&n)pic.scrollIntoView({behavior:CALM?'auto':'smooth',block:'start'})}
  draw()}
rungs.forEach((b,i)=>b.onclick=()=>go(goal===i+1?i:i+1));
/* 단추를 누르면 그 단추가 든 판이 사라지므로, 키보드의 자리는 자로 옮긴다 */
const keep=(e,n)=>{if(e.detail===0)(n?rungs[n-1]:document.querySelector('#intro .go')).focus({preventScroll:true})};
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{const n=+b.dataset.go;go(n);keep(e,n)}));
dive.onclick=()=>go(goal+1);
ladder.addEventListener('keydown',e=>{const i=rungs.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(i<0||!d||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const n=max(1,min(4,i+1+d));rungs[n-1].focus({preventScroll:true});go(n)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&goal>0){const n=goal-1,inside=box.contains(document.activeElement);go(n);if(inside)keep({detail:0},n)}});
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},inPic=m=>small()||m[0]>W*.45;
const video=m=>{let b=null,d=8;for(const v of V){if(v.a<.6)continue;const n=hypot(v.x-m[0],v.y-m[1])-v.r;if(n<d){d=n;b=v}}return b};
let last=0;cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.timeStamp-last<40)return;last=e.timeStamp;const m=xy(e);hit=run<1||!goal||!inPic(m)?null:video(m);cv.style.cursor=hit?'pointer':goal<4&&inPic(m)?'zoom-in':'';
  tip.style.opacity=hit?1:0;if(hit){tip.textContent=hit.name;tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'}if(CALM)draw()});
cv.addEventListener('pointerleave',()=>{hit=null;tip.style.opacity=0;if(CALM)draw()});
cv.addEventListener('click',e=>{const m=xy(e);if(!inPic(m))return;const v=e.pointerType==='touch'||run<1||!goal?null:video(m);if(v)location.href='/v/'+v.id+'/';else if(goal<4)go(goal+1)});
const fromHash=()=>{const n=decodeURIComponent(location.hash.slice(1)),i=rungs.findIndex(b=>b.dataset.name===n);if(i>=0){go(i+1,{push:false,tell:false,jump:true});if(!small())scrollTo(0,0)}else if(!n&&goal)go(0,{push:false,tell:false,jump:true})};
addEventListener('hashchange',fromHash);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(cv);
new ResizeObserver(()=>{if(W!==cv.clientWidth||H!==cv.clientHeight)size()}).observe(cv);document.fonts&&document.fonts.ready.then(size);
size();fromHash();if(!CALM)requestAnimationFrame(step);
})();
