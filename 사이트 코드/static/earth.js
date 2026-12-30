/* 지구 방. 깊이 하나(depth)로 움직인다: 0 지구 전체, 1 빙하, 2 바다, 3 지층, 4 대륙, 5 맨틀.
   처음에는 지구를 이루던 점이 흩어져 땅의 단면이 되고, 그다음은 같은 크기 그대로 카메라만 아래로 내려간다(확대하지 않는다).
   단면은 바다에 뜬 남극 빙붕을 위에서 아래로 자른 모양이다. 세로 1이 층 하나이고 실제 두께의 비율이 아니다. */
(()=>{
const {sin,cos,PI,hypot,abs,sqrt,min,max,floor,round}=Math,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd=23;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*Math.log(1-R()))*cos(2*PI*R());
const css=(e,n)=>getComputedStyle(e).getPropertyValue(n).trim(),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const WX=1.5;                                          // 단면의 가로. 세로 한 층이 1

/* ---- 층 다섯. 점 하나는 [가로, 세로, 진하기, 흰 점인가, 움직임] ---- */
const TOP=.4,SEA=TOP+.6/9,EDGE=.36;                    // 얼음의 9분의 1쯤만 물 위로 나온다
const roof=x=>TOP+.012*sin(5*x)-.03*max(0,x-.6),keel=x=>1+.035*sin(3.1*x+1)-.1*sm(.62,EDGE,x);
const ICE=[[.1,.425],[.17,.405],[.25,.43],[.27,.5],[.22,.68],[.15,.74],[.09,.6],[.07,.47]];   // 떨어져 나온 얼음
const within=(P,x,y)=>{let c=0;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!=(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
const inIce=(x,y)=>x>EDGE+.025*sin(y*31)+.012*sin(y*77)&&y>roof(x)&&y<keel(x)||within(ICE,x,y);
const ice=()=>{for(;;){const x=R()*WX,w=R();
  if(w<.05)return[x,R()*TOP,.25+.5*R(),0,1];                                                   // 내리는 눈
  if(w<.16){if(x<EDGE)continue;return[x,roof(x)+abs(G())*.006,.95,1,0]}                       // 얼음의 겉
  if(w<.22&&x<EDGE){return[x,SEA+G()*.003,.8,0,2]}                                             // 물결
  if(w<.26){const y=mix(TOP,.98,R());return[EDGE+.025*sin(y*31)+.012*sin(y*77)+abs(G())*.005,y,.95,1,0]}   // 얼음 벼랑
  const y=mix(TOP-.03,1.04,R());if(!inIce(x,y))continue;if(x<EDGE)return[x,y,.55+.4*R(),R()<.2,0];
  const t=(y-roof(x))/(keel(x)-roof(x)),n=Math.pow(max(0,t),.62)*19,d=abs(n-round(n));         // 해마다 쌓인 눈의 층. 아래로 갈수록 눌려 얇다
  if(d>.13&&R()<.8)continue;return[x,y,mix(.95,.4,t),d<.13&&R()<.12,0]}};
const floorY=x=>1.93+.022*sin(4.7*x+.8)+.012*sin(11*x);
const sea=()=>{for(;;){const x=R()*WX,w=R();
  if(w<.13)return[x,floorY(x)+abs(G())*.007,.9,0,0];
  let y=mix(SEA,1.92,R());if(inIce(x,y)||y>floorY(x))continue;
  if(w<.72){const k=round((y-1)*17)/17+.02*sin(7*x+y*9)+.012*sin(15*x);if(k<SEA||inIce(x,k)||k>floorY(x)-.02||sin(9*x+k*41)<-.25)continue;return[x,k,.35+.45*R(),0,3]}   // 물의 흐름
  return[x,y,.2+.45*R(),R()<.06,4]}};                                                           // 떠 있는 알갱이
const slip=(x,y)=>x>.98+.28*(y-2.45),bend=(x,y)=>y-2+.055*sin(4.2*x+.5)*(.35+1.2*(y-2))+(slip(x,y)?.065:0);
const AMMO=[.66,2.56,.062];                            // 조개 화석의 가운데와 크기
const strata=()=>{for(;;){const x=R()*WX,w=R();
  if(w<.035){const a=R()*6.2*PI,r=AMMO[2]*Math.pow(.86,(6.2*PI-a)/1.15);if(R()<.35){const b=round(a/.36)*.36,q=AMMO[2]*Math.pow(.86,(6.2*PI-b)/1.15)*mix(.62,1,R());return[AMMO[0]+q*cos(b),AMMO[1]+q*sin(b),.9,1,0]}return[AMMO[0]+r*cos(a),AMMO[1]+r*sin(a),1,1,0]}
  let y=mix(1.92,3,R());if(y<floorY(x)+.012||hypot(x-AMMO[0],y-AMMO[1])<AMMO[2]*1.25)continue;
  if(w<.06){return[.98+.28*(y-2.45)+G()*.0025,y,.95,1,0]}                                      // 어긋난 금(단층)
  const t=bend(x,y)*9.4,b=floor(t),f=t-b,kind=((b%5)+5)%5;
  if(f<.045)return[x,y,.95,R()<.2,0];
  if(kind==0){if(R()<.45)continue;return[x,y,.35+.5*R(),0,0]}                                 // 점: 모래
  if(kind==1){const r=f*5;if(abs(r-round(r))>.1||sin(x*70+round(r)*2.4)<-.1)continue;return[x,y,.8,0,0]}          // 토막 줄: 진흙
  if(kind==2){const r=f*3,row=floor(r),c=(x*13+row*.5)%1;if(r-row>.1&&c>.07)continue;return[x,y,.8,0,0]}          // 벽돌: 석회암
  if(kind==3){if(R()<.86)continue;return[x,y,.6,R()<.15,0]}
  if(R()<.12)continue;return[x,y,.6+.3*R(),0,0]}};                                              // 빽빽한 층: 석탄
const SEEDS=[];for(let i=0;i<13;i++)for(let j=0;j<9;j++)SEEDS.push([(i+.5+.8*(R()-.5))*WX/13,2.98+(j+.5+.8*(R()-.5))*1.06/9,R(),R()*PI]);
const crust=()=>{for(;;){const x=R()*WX,y=mix(3,4,R()),w=R();
  if(w<.06)return[x,3+.012*sin(9*x)+.007*sin(23*x)+abs(G())*.004,1,1,0];                        // 지층과 만나는 면
  if(w<.1)return[x,4+.014*sin(4*x)-abs(G())*.004,1,1,0];                                        // 지각의 바닥
  let a=9,b=9,c=null;for(const s of SEEDS){const d=hypot(x-s[0],(y-s[1])*1.15);if(d<a){b=a;a=d;c=s}else if(d<b)b=d}
  if(b-a<.011||y<3.02)continue;const l=(x*cos(c[3])+y*sin(c[3]))*62,g=abs(l-round(l));          // 알갱이마다 결의 방향이 다르다
  if(c[2]<.42){if(g>.16&&R()<.86)continue;return[x,y,.85,0,0]}                                 // 장석: 결이 보인다
  if(c[2]<.8){if(R()<.6)continue;return[x,y,.3+.3*R(),0,0]}                                    // 석영: 맑다
  if(R()<.1)continue;return[x,y,.75+.25*R(),R()<.35,0]}};                                       // 운모: 빽빽하다
const CW=.5,M0=4.03,MH=1.2,psi=(x,y)=>sin(PI*x/CW)*sin(PI*(y-M0)/MH);
const mantle=()=>{for(;;){const x=R()*WX,y=mix(M0,M0+MH,R()),v=abs(psi(x,y)),k=v*8,d=abs(k-round(k));if(k<.35||d>.12&&R()<.9)continue;return[x,y,.4+.5*R(),R()<.05,5]}};
const MAKE=[ice,sea,strata,crust,mantle];              // rooms.py의 LAYERS와 같은 차례
const COUNT=[[5500,4200,9000,9000,5200],[13000,8500,24000,24000,12000]];
/* 영상 점의 자리. 가로는 이름표를 비킨 칸 안의 비율이다 */
const HOME=[()=>[R(),mix(.52,.93,R())],()=>[R(),mix(1.1,1.84,R())],()=>[R(),mix(2.1,2.93,R())],()=>[R(),mix(3.08,3.93,R())],()=>[R(),mix(4.1,4.92,R())]];
const globe=()=>{const z=R()<.5?sin((floor(R()*11)-5)*PI/12):2*R()-1,a=R()<.4?floor(R()*18)*PI/9:2*PI*R(),q=sqrt(1-z*z);return[q*cos(a),z,q*sin(a)]};

const $=i=>document.getElementById(i),pic=$('pic'),cv=$('earth'),box=$('door'),sink=$('sink'),live=$('live'),tip=$('tip'),x=cv.getContext('2d');
const D=JSON.parse($('dots').textContent),tabs=[...pic.querySelectorAll('.layer')],N=tabs.length,small=()=>innerWidth<761;
const ink=css(cv,'--ink'),dust=css(cv,'--dust'),lit=css(cv,'--lit');
const P=MAKE.map((f,k)=>Array.from({length:COUNT[small()?0:1][k]},()=>({p:f(),g:k<2?globe():null,o:R()*2*PI})));
const V=D.map(([id,name,mins,mask])=>({id,name,mask,r:1.15+3.5*sqrt(min(mins,300)/300),g:globe(),at:HOME.map((f,k)=>mask>>k&1?f():null),x:0,y:0,a:0}));
let W=0,H=0,LH=1,XS=1,x0=0,cy=0,gx=0,gy=0,gr=1,vl=0,vr=1,rope=0,depth=0,from=0,goal=0,run=1,span=1,t0=0,clock=0,seen=true,hit=null,th=50,tb=0,tt=0;

const Y=y=>cy+(y-max(depth,1)+.5)*LH;                  // 단면의 세로 자리를 화면으로. 배율은 늘 같다
const ball=g=>{const a=clock*.09,c=cos(a),s=sin(a),X=g[0]*c+g[2]*s,Z=g[2]*c-g[0]*s,t=.32;return[gx+X*gr,gy-(g[1]*cos(t)-Z*sin(t))*gr,g[1]*sin(t)+Z*cos(t)]};
function drift(q){const p=q.p,m=p[4];if(!m)return p;
  if(m==1){const y=(p[1]+clock*.02*(1+p[2]))%TOP;return[p[0]+.012*sin(clock*.5+q.o),y]}
  if(m==2)return[p[0],p[1]+.004*sin(clock*1.3+p[0]*40)];
  if(m==3)return[p[0]+.02*sin(clock*.16+p[1]*9),p[1]+.004*sin(clock*.5+p[0]*12)];
  if(m==4)return[p[0]+.008*sin(clock*.3+q.o),p[1]+.012*sin(clock*.17+q.o)];return p}
/* 맨틀은 아주 천천히 돈다. 한 점은 같은 길을 따라간다 */
function flow(dt){const v=(a,b)=>[-sin(PI*a/CW)*cos(PI*(b-M0)/MH)*CW,cos(PI*a/CW)*sin(PI*(b-M0)/MH)*MH].map(n=>n*.045);
  for(const {p} of P[4]){const [a,b]=v(p[0],p[1]),[c,d]=v(p[0]+a*dt/2,p[1]+b*dt/2);p[0]+=c*dt;p[1]+=d*dt}}

function draw(){
  x.clearRect(0,0,W,H);const g=.72+min(H,innerHeight)/2400,e=sm(0,1,depth);
  for(let k=0;k<N;k++){if(depth<1&&k>1||Y(k+1.3)<0||Y(k-1)>H)continue;
    for(const q of P[k]){const p=drift(q);let X=x0+p[0]*XS,Z=Y(p[1]),a=q.p[2];
      if(e<1){const b=ball(q.g),late=min(1,max(0,e*1.5-q.o/(2*PI)*.5));X=mix(b[0],X,late);Z=mix(b[1],Z,late);a=mix(b[2]<0?.1:.35+.4*q.p[2],a,late)}
      if(Z<-3||Z>H+3||X<-3||X>W+3)continue;x.globalAlpha=a;x.fillStyle=q.p[3]?ink:dust;const s=1.7*g;x.fillRect(X-s/2,Z-s/2,s,s)}}
  /* 영상 점: 이 층을 말하는 영상만 함께 내려온다 */
  const d=max(0,min(N,depth)),lo=min(N-1,floor(d)),f=d-lo,t=sm(.1,.9,f),spot=(v,k)=>k==0?ball(v.g):v.at[k-1]&&[mix(vl,vr,v.at[k-1][0]),Y(v.at[k-1][1]),1];
  x.fillStyle=lit;for(const v of V){v.a=0;const A=spot(v,lo),B=f>0?spot(v,lo+1):null;if(!A&&!B)continue;
    const fa=lo==0&&A[2]<0?.12:1;let q,a;if(A&&B){q=[mix(A[0],B[0],t),mix(A[1],B[1],t)];a=mix(fa,1,t)}else if(A){q=A;a=fa*(1-sm(0,.7,f))}else{q=B;a=sm(.3,1,f)}
    if(a<.02||q[1]<-9||q[1]>H+9)continue;v.x=q[0];v.y=q[1];v.a=a;x.globalAlpha=a*.95;x.beginPath();x.arc(q[0],q[1],v.r*g*1.15*(v==hit?1.9:1),0,7);x.fill()}
  /* 내려 보낸 줄과 추 */
  const end=cy+LH*.2+(depth<1?(depth-1)*LH:0);if(depth>.02){x.globalAlpha=min(1,depth*1.5);x.strokeStyle=ink;x.lineWidth=1.5;x.beginPath();x.moveTo(rope,max(0,Y(roof((rope-x0)/XS))));x.lineTo(rope,end);x.stroke();x.fillStyle=ink;x.beginPath();x.moveTo(rope-6,end);x.lineTo(rope+6,end);x.lineTo(rope+4,end+15);x.lineTo(rope,end+22);x.lineTo(rope-4,end+15);x.fill()}
  x.globalAlpha=1;
  sink.hidden=!(goal>0&&goal<N&&abs(depth-goal)<.02);if(!sink.hidden){sink.style.left=cv.offsetLeft+rope+'px';sink.style.top=cv.offsetTop+end+28+'px'}
  /* 이름표: 층의 윗면에 붙어 있다가, 지나온 것은 위에 쌓이고 남은 것은 아래에 쌓인다 */
  tabs.forEach((b,i)=>{const w=depth<1?tb:Y(i)+cv.offsetTop+8,y=max(tt+i*th,min(tb-(N-i)*th,w));b.style.transform=`translateY(${y}px)`})}
function size(){const d=min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);
  const v=min(H,innerHeight);if(small()){LH=H*.96;cy=H/2;gx=W*.42;gy=H*.5;gr=min(W,H)*.38;vl=14;vr=W-132;rope=W*.36;th=tabs[0].offsetHeight+2;tt=6;tb=pic.clientHeight-6}
  else{LH=v*.84;cy=v/2;gx=W*.66;gy=v/2;gr=min(W*.24,v*.455);vl=W*.49;vr=W-tabs[0].offsetWidth-90;rope=W*.6;th=tabs[0].offsetHeight+4;tt=16;tb=min(box.clientHeight,innerHeight-cv.offsetTop-box.offsetTop)-64}
  const cliff=W*(small()?.1:.52);XS=max(LH,(W-cliff)/(WX-EDGE));x0=cliff-EDGE*XS;draw()}   // 얼음 벼랑은 늘 줄의 왼쪽에 선다
function step(t){requestAnimationFrame(step);if(!seen||document.hidden||t-t0<30)return;const dt=min(.06,(t-t0)/1000);t0=t;clock+=dt;
  if(run<1){run=min(1,run+dt/span);const e=run<.5?4*run**3:1-(2-2*run)**3/2;depth=mix(from,goal,e)}if(depth>N-1.6)flow(dt);draw()}

/* 고르기: 이름표, 큰 단추, 그림, 키보드, 주소가 모두 이 함수를 부른다. 움직이는 중에 불러도 거기서 새 곳으로 간다 */
function go(n,{push=true,tell=true,jump=false}={}){
  n=max(0,min(N,n));goal=n;hit=null;tip.style.opacity=0;box.classList.toggle('picked',n>0);
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i+1===n));document.querySelectorAll('[data-panel]').forEach(a=>a.classList.toggle('on',+a.dataset.panel===n-1));
  if(n>0&&n<N)sink.textContent=tabs[n].dataset.to+' 내려가기';
  if(CALM||jump){depth=n;run=1}else{from=depth;run=0;span=min(3.8,.9+.95*abs(n-depth))}
  const name=n?tabs[n-1].dataset.name:'';
  if(push)history.replaceState(null,'',n?'#'+encodeURIComponent(name):location.pathname);
  if(tell){live.textContent=n?`${name}, 대목 ${document.querySelectorAll('.part.on .says li').length}개가 나왔다`:'지구 전체로 돌아왔다';const far=!small()&&box.getBoundingClientRect().top<-40;if(n&&(small()||far))(far?box:pic).scrollIntoView({behavior:CALM?'auto':'smooth',block:'start'})}
  size()}
tabs.forEach((b,i)=>b.onclick=()=>go(goal===i+1?i:i+1));
/* 단추를 누르면 그 단추가 든 판이 사라지므로, 키보드의 자리는 이름표로 옮긴다 */
const keep=(e,n)=>{if(e.detail===0)(n?tabs[n-1]:document.querySelector('#intro .go')).focus({preventScroll:true})};
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{const n=+b.dataset.go;go(n);keep(e,n)}));
sink.onclick=()=>go(goal+1);
pic.addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(i<0||!d||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const n=max(1,min(N,i+1+d));tabs[n-1].focus({preventScroll:true});go(n)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&goal>0){const n=goal-1,inside=box.contains(document.activeElement);go(n);if(inside)keep({detail:0},n)}});
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},inPic=m=>small()||m[0]>W*.45;
const video=m=>{let b=null,d=8;for(const v of V){if(v.a<.6)continue;const n=hypot(v.x-m[0],v.y-m[1])-v.r;if(n<d){d=n;b=v}}return b};
let last=0;cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.timeStamp-last<40)return;last=e.timeStamp;const m=xy(e);hit=run<1||!goal||!inPic(m)?null:video(m);cv.style.cursor=hit||goal<N&&inPic(m)?'pointer':'';
  tip.style.opacity=hit?1:0;if(hit){tip.textContent=hit.name;tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'}if(CALM)draw()});
cv.addEventListener('pointerleave',()=>{hit=null;tip.style.opacity=0;if(CALM)draw()});
cv.addEventListener('click',e=>{const m=xy(e);if(!inPic(m))return;const v=e.pointerType==='touch'||run<1||!goal?null:video(m);if(v)location.href='/v/'+v.id+'/';else if(goal<N)go(goal+1)});
const fromHash=()=>{const n=decodeURIComponent(location.hash.slice(1)),i=tabs.findIndex(b=>b.dataset.name===n);if(i>=0){go(i+1,{push:false,tell:false,jump:true});if(!small())scrollTo(0,0)}else if(!n&&goal)go(0,{push:false,tell:false,jump:true})};
addEventListener('hashchange',fromHash);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(cv);
new ResizeObserver(()=>{if(W!==cv.clientWidth||H!==cv.clientHeight)size()}).observe(cv);document.fonts&&document.fonts.ready.then(size);
size();fromHash();if(!CALM)requestAnimationFrame(step);
})();
