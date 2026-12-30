/* 생명 방. 카메라 하나가 세포 한 장 위를 날아다닌다: 0 DNA 나선, 1 세포 전체, 2 DNA, 3 RNA, 4 단백질, 5 미토콘드리아, 6 ATP.
   그림마다 세포 안의 자리(at)와 크기(s)가 있다. 가까이 가면 그 그림이 드러나고, 멀어지면 세포가 드러난다. 크기의 비율은 실제가 아니다.
   그림 안의 좌표는 오른쪽이 +x, 아래가 +y, 보는 사람 쪽이 +z다. */
(()=>{
const {sin,cos,PI,hypot,abs,sqrt,min,max,floor,log,exp}=Math,TAU=2*PI,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd=31;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*log(1-R()))*cos(TAU*R());
const css=(e,n)=>getComputedStyle(e).getPropertyValue(n).trim(),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},pick=a=>a[R()*a.length|0];
const $=i=>document.getElementById(i),pic=$('pic'),cv=$('life'),box=$('door'),follow=$('follow'),live=$('live'),tip=$('tip'),x=cv.getContext('2d');
const D=JSON.parse($('dots').textContent),tabs=[...pic.querySelectorAll('.organ')],small=()=>innerWidth<761,LAST=tabs.length+1;
const ink=css(cv,'--ink'),dust=css(cv,'--dust'),lit=css(cv,'--lit'),FEW=small()?.5:1;
let clock=0;

/* 꺾은 줄을 따라 고르게 찍기 */
const line=P=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hypot(...P[i].map((v,k)=>v-P[i-1][k])));const all=L[L.length-1];
  return{all,at(d){d=max(0,min(all-1e-6,d));let a=0,b=L.length-1;while(b-a>1){const m=a+b>>1;L[m]<=d?a=m:b=m}const t=(d-L[a])/(L[b]-L[a]||1);return P[a].map((v,k)=>mix(v,P[b][k],t))}}};
const curve=(K,n=24)=>{const o=[];for(let i=0;i<K.length-1;i++){const p=[K[max(0,i-1)],K[i],K[i+1],K[min(K.length-1,i+2)]];for(let j=0;j<n;j++){const t=j/n;o.push(K[0].map((_,k)=>.5*(2*p[1][k]+(p[2][k]-p[0][k])*t+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*t*t+(3*p[1][k]-p[0][k]-3*p[2][k]+p[3][k])*t**3)))}}o.push(K[K.length-1]);return o};

/* ---- 0 DNA 나선. 오른쪽으로 감긴다: 앞쪽 가닥이 오른쪽 위로 올라간다. 한 바퀴에 짝 열 개 반 ---- */
const HR=.43,HP=1.46,strand=(u,st)=>{const a=u*TAU/HP+st;return[HR*sin(a),-u,HR*cos(a)]};
const helix=lit=>{const u=(R()*2-1)*(lit?1.5:1.75),st=R()<.5?0:2.45;if(R()<(lit?.6:.62)){const p=strand(u,st);return[p[0]+G()*.012,p[1]+G()*.012,p[2]+G()*.012,.5+.5*R(),R()<.05]}
  const v=Math.round(u*10.5/HP)*HP/10.5,a=strand(v,0),b=strand(v,2.45),m=R();return[mix(a[0],b[0],m),-v+G()*.007,mix(a[2],b[2],m),.35+.4*R(),abs(m-.5)<.03]};
const spin=(p,w,t)=>{const c=cos(w),s=sin(w),X=p[0]*c+p[2]*s,Z=p[2]*c-p[0]*s;return[X*cos(t)-p[1]*sin(t),X*sin(t)+p[1]*cos(t),Z]};

/* ---- 1 세포. 동물 세포 하나를 자른 모양 ---- */
const NUC=[-.3,0],NR=.42,rim=a=>1+.05*sin(3*a+1)+.03*sin(5*a+.4),edge=(a,k=1)=>[1.2*rim(a)*k*cos(a),1.02*rim(a)*k*sin(a)];
const MITO={at:[.66,.47],s:.27,t:-.32},OTHERS=[[.78,-.12,.9,.13],[-.55,.72,.2,.13],[.12,-.78,-.25,.14],[-.98,-.2,1.35,.12],[.16,.8,.15,.11],[-.62,-.68,-.7,.12]];
const inside=(p,k=.93)=>{const a=Math.atan2(p[1]/1.02,p[0]/1.2);return hypot(p[0]/1.2,p[1]/1.02)<rim(a)*k};
const TANGLE=(()=>{const o=[];for(let i=0;i<13;i++){let a=TAU*R(),p=[NUC[0]+.3*G()*.6,NUC[1]+.3*G()*.6],P=[];for(let j=0;j<150;j++){a+=G()*.42;const q=[p[0]+.013*cos(a),p[1]+.013*sin(a)];if(hypot(q[0]-NUC[0],q[1]-NUC[1])>NR*.92){a+=2.2;continue}P.push(p=q)}if(P.length>9)o.push(line(P))}return o})();
const BUBBLE=Array.from({length:26},()=>{for(;;){const p=edge(TAU*R(),.35+.6*R());if(hypot(p[0]-NUC[0],p[1]-NUC[1])>.66&&hypot(p[0]-.66,p[1]-.47)>.36&&!OTHERS.some(o=>hypot(p[0]-o[0],p[1]-o[1])<.2))return[...p,.015+.022*R()]}});
const cell=()=>{for(;;){const w=R(),a=TAU*R();
  if(w<.17){const p=edge(a,(R()<.5?1:.975)+G()*.0025);return[...p,0,.7+.3*R(),R()<.12]}                    // 겉막 두 겹
  if(w<.27){if(((a*20/TAU)%1)<.2)continue;const r=NR*(R()<.5?1:.95)+G()*.0025;return[NUC[0]+r*cos(a),NUC[1]+r*sin(a),0,.95,R()<.25]}   // 핵막과 구멍
  if(w<.41){const c=pick(TANGLE),p=c.at(R()*c.all);return[p[0]+G()*.004,p[1]+G()*.004,0,.75,R()<.1]}       // 핵 속의 DNA
  if(w<.45){const r=.1*sqrt(R());return[NUC[0]+.12+r*cos(a),NUC[1]+.15+r*sin(a),0,.9,0]}                    // 핵소체
  if(w<.6){const k=R()*5|0,b=mix(1.75,4.7,R()),r=NR+.055+k*.05+.013*sin(b*9+k*2);if(sin(b*5+k*2.3)<-.72)continue;const p=[NUC[0]+r*cos(b),NUC[1]+r*sin(b)*1.05];if(!inside(p,.95))continue;const rib=R()<.22;return[p[0]+G()*.003+(rib?.011*cos(b):0),p[1]+G()*.003+(rib?.011*sin(b):0),0,rib?1:.6,rib]}   // 소포체와 리보솜
  if(w<.66){const k=R()*5|0,b=mix(-.75,.75,R()),r=.2+k*.036;return[.24+r*cos(b-.75),-.36+r*sin(b-.75)+G()*.003,0,.85,0]}   // 골지체
  if(w<.8){const o=pick(OTHERS),c=o[3],m=capsule(R,.16);const X=m[0]*c,Y=m[1]*c;return[o[0]+X*cos(o[2])-Y*sin(o[2]),o[1]+X*sin(o[2])+Y*cos(o[2]),0,.85,R()<.08]}
  if(w<.85){const b=pick(BUBBLE);return[b[0]+b[2]*cos(a),b[1]+b[2]*sin(a),0,.8,0]}
  const p=edge(a,sqrt(R())*.96);if(hypot(p[0]-NUC[0],p[1]-NUC[1])<NR+.02||hypot(p[0]-.66,p[1]-.47)<.25)continue;return[...p,0,.15+.4*R(),R()<.05,1]}};

/* ---- 5 미토콘드리아. 겉막, 안쪽 막과 주름, 안쪽 막 안의 DNA 고리 ---- */
const ML=1.06,MH=.54,cap=(u,k)=>{const h=MH*k,l=ML-MH,A=2*l,B=PI*h,all=2*A+2*B;let d=((u%1)+1)%1*all;if(d<A)return[-l+d,-h];d-=A;if(d<B)return[l+h*sin(d/h),-h*cos(d/h)];d-=B;if(d<A)return[l-d,h];d-=A;return[-l-h*sin(d/h),h*cos(d/h)]};
const FOLD=[[-.72,-1,.62],[-.5,1,.68],[-.28,-1,.74],[-.05,1,.66],[.17,-1,.7],[.39,1,.72],[.6,-1,.66],[.8,1,.5]];   // 가로 자리, 위(-1)에서 내려오나 아래(1)에서 올라오나, 길이
const IH=MH*.89,FW=.036,wave=(f,y)=>f[0]+.018*sin(y*11+f[0]*9);
const wallY=(f)=>{const l=ML-MH,e=max(0,abs(f[0])-l);return sqrt(max(.02,IH*IH-e*e))};
const FOLDS=FOLD.map(f=>{const h=wallY(f),y0=f[1]*h,y1=y0-f[1]*f[2]*2*h*.8,P=[],n=22;for(let i=0;i<=n;i++){const y=mix(y0,y1,i/n);P.push([wave(f,y)-FW,y])}for(let i=1;i<8;i++){const a=PI*i/8;P.push([wave(f,y1)-FW*cos(a),y1-f[1]*FW*sin(a)])}for(let i=n;i>=0;i--){const y=mix(y0,y1,i/n);P.push([wave(f,y)+FW,y])}return{f,y0,y1,tip:[wave(f,y1),y1-f[1]*FW],L:line(P)}});
const inFold=(p,m=.05)=>FOLDS.some(o=>abs(p[0]-wave(o.f,p[1]))<FW+m&&(p[1]-o.y1)*o.f[1]>-FW-m);
function capsule(R,far){for(;;){const w=R();if(w<.42){const p=cap(R(),1);return p}
  if(w<.62){const p=cap(R(),.89);if(inFold(p,-.004))continue;return p}const o=FOLDS[R()*FOLDS.length|0];return o.L.at(R()*o.L.all).slice()}}
const LOOPS=[[-.61,.05,.05],[.06,-.1,.055],[.5,.02,.05]];
const mito=()=>{for(;;){const w=R();
  if(w<.24){const p=cap(R(),1);return[p[0]+G()*.004,p[1]+G()*.004,0,.95,R()<.12]}
  if(w<.35){const p=cap(R(),.89);if(inFold(p,-.004))continue;return[p[0]+G()*.004,p[1]+G()*.004,0,1,R()<.2]}
  if(w<.8){const o=pick(FOLDS),d=R()*o.L.all,p=o.L.at(d);const knob=R()<.3,s=p[0]>wave(o.f,p[1])?1:-1;return[p[0]+(knob?s*.017:0)+G()*.0035,p[1]+G()*.0035,0,knob?.8:1,R()<.12]}   // 주름과 거기 박힌 효소
  if(w<.84){const l=pick(LOOPS),a=TAU*R(),r=l[2]*(1+.18*sin(3*a));return[l[0]+r*cos(a),l[1]+r*sin(a),0,1,1]}
  const p=[(2*R()-1)*ML,(2*R()-1)*IH];if(hypot(max(0,abs(p[0])-(ML-MH)),p[1])>IH*.96||inFold(p,.01))continue;return[...p,0,.2+.4*R(),0,1]}};
const inMito=()=>{for(;;){const p=[(2*R()-1)*ML,(2*R()-1)*IH];if(hypot(max(0,abs(p[0])-(ML-MH)),p[1])<IH*.92&&!inFold(p,.035))return p}};
const lean=p=>{const c=cos(MITO.t),s=sin(MITO.t);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]||0]};

/* ---- 2 DNA. 히스톤 실패에 왼쪽으로 1.67바퀴 감긴 실. 실은 그 자체가 두 가닥 나선이다 ---- */
const SPOOL=[[-1.15,-.98,.5],[.1,-.62,-.45],[-.52,.32,.6],[.66,.86,-.35]],CR=.31;
const spoolAt=(c,a,h)=>{const t=c[2],X=CR*sin(a);return[c[0]+X*cos(t)+h*sin(t),c[1]+h*cos(t)-X*sin(t),CR*cos(a)]};
const THREAD=(()=>{const K=[[-2.3,-1.25,0],[-1.8,-1.3,.1]];for(const c of SPOOL)for(let i=0;i<=20;i++){const f=i/20,a=(f-.5)*1.67*TAU;K.push(spoolAt(c,a,(f-.5)*.46))}   // 앞쪽 실이 오른쪽 아래로 내려간다: 왼쪽 감김
  K.push([1.3,1.18,.1],[2.4,1.3,0]);let P=curve(K,6);for(let k=0;k<4;k++)P=P.map((p,i)=>i&&i<P.length-1?p.map((v,j)=>(P[i-1][j]+2*v+P[i+1][j])/4):p);return line(P)})();
const TR=.062,TP=.24,round2=(d,ang,r)=>{const p=THREAD.at(d),q=THREAD.at(d+.01),v=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=hypot(...v)||1,t=v.map(k=>k/n);let u=[t[1],-t[0],0],m=hypot(...u);if(m<.05){u=[1,0,0];m=1}u=u.map(k=>k/m);const w=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];return p.map((k,i)=>k+r*(cos(ang)*u[i]+sin(ang)*w[i]))};
const wound=lit=>{if(!lit&&R()<.17){const c=pick(SPOOL),a=TAU*R(),h=(R()-.5)*.56,r=.21*sqrt(R()),t=c[2],X=r*sin(a);return[c[0]+X*cos(t)+h*sin(t),c[1]+h*cos(t)-X*sin(t),r*cos(a)-.02,.3+.3*R(),0]}
  const d=R()*THREAD.all,st=R()<.5?0:2.45;if(lit||R()<.7)return[...round2(d,-d*TAU/TP+st,TR*(lit?1.15:1)).map(v=>v+G()*.004),.65+.35*R(),R()<.05];
  const b=Math.round(d*10.5/TP)*TP/10.5,p=round2(b,-b*TAU/TP,TR),q=round2(b,-b*TAU/TP+2.45,TR),m=R();return[...p.map((v,i)=>mix(v,q[i],m)),.5,0]};

/* ---- 3 RNA. 왼쪽이 핵 속이다. 아래에서는 DNA를 옮겨 적고, 다 적은 RNA는 핵막의 구멍을 나간다 ---- */
const WALL=.2,wx=y=>WALL-.045*y*y,POL=[-.62,.72];
const MADE=line(curve([[-.5,.5],[-.34,.28],[-.52,.12],[-.72,.24],[-.92,.06],[-.78,-.12]])),OUT=line(curve([[-1.02,-.62],[-.78,-.4],[-.5,-.56],[-.24,-.24],[.02,-.06],[.3,.02],[.52,-.2],[.78,-.12],[.86,.16],[1.12,.24]]));
const open=X=>.1+.075*exp(-(((X-POL[0])/.17)**2)),barrel=(X,st)=>{const o=exp(-(((X-POL[0])/.19)**2)),a=X*TAU/.46+st;return[mix(sin(a)*.1,st?-.13:.13,o),mix(cos(a)*.1,0,o)]};
const rna=()=>{for(;;){const w=R();
  if(w<.27){const y=(2*R()-1)*1.75,in2=R()<.5;if(abs(y)<.2)continue;return[wx(y)+(in2?-.05:.05)+G()*.006,y,0,.95,R()<.1]}       // 핵막 두 겹
  if(w<.37){const s=R()<.5?-1:1,a=TAU*R(),r=sqrt(R()),k=R()*3|0;return[wx(.2)+(k-1)*.1+r*.055*cos(a),s*(.215+(k==1?0:.03))+r*.07*sin(a),0,.95,R()<.3]}   // 구멍을 두른 단백질
  if(w<.4){const X=mix(.14,.62,R()),k=floor(R()*4),y=(k-1.5)*.13+.05*sin(X*14+k);if(X<.27)continue;return[X,y*(1-(X-.27)*.5),0,.35,0]}   // 구멍 바깥으로 늘어진 실
  if(w<.66){const X=mix(-2.4,.06,R()),st=R()<.5?0:2.45;if(R()<.66){const b=barrel(X,st);return[X,POL[1]+b[0]+G()*.004,b[1],.75+.25*R(),R()<.05]}const v=Math.round(X*23)/23;if(abs(v-POL[0])<.2)continue;const p=barrel(v,0),q=barrel(v,2.45),m=R();return[v,POL[1]+mix(p[0],q[0],m),mix(p[1],q[1],m),.5,0]}
  if(w<.76){const a=TAU*R(),r=.27*(R()<.6?1:sqrt(R()))*(1+.1*sin(3*a+1));return[POL[0]+r*1.15*cos(a),POL[1]-.03+r*sin(a)*.95,0,.5+.3*R(),R()<.05]}           // 옮겨 적는 효소
  const X=(2*R()-1)*2.4,y=(2*R()-1)*1.7;if(abs(X-wx(y))<.1||X<0&&R()<.35)continue;return[X,y,0,.15+.35*R(),R()<.05,1]}};
/* RNA 두 줄은 계속 움직이므로 따로 둔다: [줄, 자리, 이빨 쪽인가] */
const RNA=Array.from({length:1500*FEW|0},()=>{const L=R()<.3?MADE:OUT;return[L,R()*L.all,R()<.45?R()*.07:0,R()]});
const onRna=(L,d,h,go)=>{const g=go?((clock*.02)%.05):0,e=min(L.all-.02,d+g),p=L.at(e),q=L.at(e+.012),n=hypot(q[0]-p[0],q[1]-p[1])||1,b=.02*sin(clock*.8+d*5);return[p[0]-(q[1]-p[1])/n*(h+b),p[1]+(q[0]-p[0])/n*(h+b),0]};

/* ---- 4 단백질. 리보솜이 RNA를 읽고, 이어진 아미노산이 위로 나와 접힌다 ---- */
const TAPE=line(curve([[-2.4,.62],[-1.6,.46],[-.9,.56],[-.45,.47],[0,.45],[.45,.47],[.9,.38],[1.6,.52],[2.4,.4]])),CHAIN=line(curve([[.02,.32],[.0,.05],[-.03,-.22],[.06,-.44],[.24,-.5],[.3,-.68],[.5,-.7]]));
const lump=(cx,cy,rx,ry,k,s)=>{const a=TAU*R(),e=1+k*sin(3*a+s)+k*.7*sin(5*a+s*2),r=R()<.42?1-abs(G())*.02:sqrt(R());return[cx+rx*r*e*cos(a),cy+ry*r*e*sin(a),0]};
const ballOf=(n,r)=>{let p=[0,0,0];const o=[];for(let i=0;i<n;i++){for(;;){const z=2*R()-1,a=TAU*R(),q=sqrt(1-z*z),t=[p[0]+.085*q*cos(a),p[1]+.085*q*sin(a),p[2]+.085*z];if(hypot(...t)<r){p=t;break}}o.push(p)}return o};
const FOLDED=[[.78,-.86,.27,ballOf(90,.27)],[-.78,-.62,.22,ballOf(70,.22)]].map(b=>({c:b,L:line(curve(b[3],4))}));
const turned=(b,p)=>{const w=clock*.16+b.c[0]*3,c=cos(w),s=sin(w);return[b.c[0]+p[0]*c+p[2]*s,b.c[1]+p[1]+.015*sin(clock*.6+b.c[0]),p[2]*c-p[0]*s]};
const ribo=()=>{for(;;){const w=R();
  if(w<.36){const p=lump(0,0,.5,.4,.05,1);if(abs(p[0]-CHAIN.at(max(0,.32-p[1]))[0])<.045&&p[1]<.3||p[1]>.4)continue;return[...p,.5+.45*R(),R()<.1]}     // 큰 덩어리. 가운데에 나가는 길
  if(w<.52){const p=lump(0,.62,.42,.17,.05,2);if(p[1]<.5)continue;return[...p,.6+.4*R(),R()<.06]}                                                      // 작은 덩어리
  if(w<.56){const s=pick([-.1,.1]),t=R();return t<.6?[s+G()*.01,mix(.42,.2,t/.6),0,1,1]:[s+(t-.6)*.2*(s<0?-1:1),.2+G()*.01,0,1,1]}                        // 아미노산을 나르는 RNA
  if(w<.72){const b=pick(FOLDED);return[...b.L.at(R()*b.L.all).map(v=>v+G()*.006),.8,0,b==FOLDED[0]?2:3]}                                               // 접힌 단백질
  if(w<.77){const p=CHAIN.at(R()*CHAIN.all);return[p[0]+G()*.006,p[1]+G()*.006,0,.9,0]}
  const p=[(2*R()-1)*2.4,(2*R()-1)*1.7];if(hypot(p[0]/.55,(p[1]-.15)/.72)<1)continue;return[...p,0,.15+.35*R(),R()<.05,1]}};
const TAPES=Array.from({length:1100*FEW|0},()=>[R()*(TAPE.all-.1),R()<.5?0:R()*.085]);

/* ---- 6 ATP. 위가 안쪽 막의 안, 아래가 두 막 사이. 양성자가 아래에서 위로 지나가며 바퀴를 돌린다 ---- */
const MT=.3,MB=.62,SYN=[0,1.62,-1.75],head=(c)=>{const k=R()*6|0,a=k*PI/3,b=ballSkin();return[c+.215*sin(a)+b[0]*.185,-.47+b[1]*.27,.215*cos(a)+b[2]*.185,a]};
function ballSkin(){const z=2*R()-1,a=TAU*R(),q=sqrt(1-z*z),r=R()<.75?1:Math.cbrt(R());return[r*q*cos(a),r*z,r*q*sin(a)]}
const clear=X=>SYN.every(c=>abs(X-c)>.25)&&abs(X+.88)>.27;
const motor=()=>{for(;;){const w=R();
  if(w<.3){const X=(2*R()-1)*2.5;if(!clear(X))continue;const n=Math.round(X/.058)*.058,up=R()<.5;if(R()<.5){const a=TAU*R();return[n+.023*cos(a),(up?MT:MB)+.023*sin(a),0,1,R()<.08]}return[n+(R()<.5?-.011:.011)+.004*sin(n*90),up?mix(MT+.03,.455,R()):mix(MB-.03,.465,R()),0,.5,0]}   // 막
  if(w<.56){const c=R()<.74?0:pick([1.62,-1.75]),h=head(c);return[h[0],h[1],h[2],h[2]<0?.3:.55+.4*R(),R()<.06]}                                          // 머리: 돌지 않는다
  if(w<.72){const c=R()<.74?0:pick([1.62,-1.75]),k=R()*8|0,b=ballSkin();return[c,mix(MT-.05,MB+.05,R()),0,.95,k==0,4,k*TAU/8+b[0]*.33,.165+b[2]*.05]}        // 도는 바퀴 (사람은 여덟 조각). 한 조각을 희게
  if(w<.78){const c=R()<.74?0:pick([1.62,-1.75]),y=mix(-.5,MT-.03,R());return[c,y,0,1,1,4,y*3+G()*.25,.04+.02*R()]}                                        // 굽은 축
  if(w<.82){const c=R()<.74?0:pick([1.62,-1.75]),y=mix(-.74,MB,R());return[c+.31+.1*sm(-.1,-.5,y)-.06*sm(-.55,-.75,y)+G()*.012,y,0,.9,0]}                 // 붙잡는 기둥
  if(w<.9){const p=lump(-.88,.4,.24,.32,.07,.5);return[...p,.5+.4*R(),R()<.05]}                                                                          // 양성자를 퍼내는 단백질
  const X=(2*R()-1)*2.5,y=(2*R()-1)*1.7;if(y>MT-.05&&y<MB+.05||y<0&&hypot(X/.45,(y+.47)/.35)<1)continue;return[X,y,0,.15+.3*R(),0,1]}};
const PROTON=Array.from({length:230*FEW|0},()=>[(2*R()-1)*2.2,mix(MB+.1,1.5,Math.pow(R(),1.3)),R()*TAU]),PASS=[...Array(7)].map((_,i)=>i/7);
const wheel=()=>clock*.75;                              // 위(안쪽)에서 보면 시계 반대로 돈다. 앞쪽이 오른쪽으로 간다
const passing=f=>{if(f<.2)return[-.094,mix(1.05,.5,f/.2),.1];if(f<.8){const b=-.45+(f-.2)/.6*(TAU-.9);return[.19*sin(b),mix(.5,.42,(f-.2)/.6),.19*cos(b)]}return[mix(-.13,-.3,(f-.8)/.2),mix(.42,-.02,(f-.8)/.2),.1]};

/* ---- 그림 일곱의 자리와 크기. tabs(rooms.py의 ORGANS)와 같은 차례 ---- */
const tipAt=(()=>{const p=lean(FOLDS[5].tip);return[MITO.at[0]+p[0]*MITO.s,MITO.at[1]+p[1]*MITO.s]})();
const SCENE=[{make:helix,n:7500,at:[-.47,.1],s:.03},{make:cell,n:19000,at:[0,0],s:1},{make:wound,n:12500,at:[-.24,-.16],s:.03},{make:rna,n:10500,at:[NUC[0]+NR-.006,0],s:.03},{make:ribo,n:10500,at:[.3,.3],s:.03},{make:mito,n:15000,at:MITO.at,s:MITO.s},{make:motor,n:13000,at:tipAt,s:.016}];
const VIEW=SCENE.map((c,k)=>({x:c.at[0],y:c.at[1],l:log(k==1?(small()?1.22:.99):k==5?.3:c.s)}));
SCENE.forEach(c=>c.P=Array.from({length:c.n*FEW|0},()=>c.make(false)));
/* 어느 점이 지금 어디 있나. 그림 안의 좌표로 */
const wander=(p,o)=>[p[0]+.012*sin(clock*.4+o),p[1]+.012*sin(clock*.33+o*2),p[2]];
const POS=[p=>spin(p,clock*.22,.3),p=>p[5]?[p[0]+.006*sin(clock*.4+p[1]*40),p[1]+.006*sin(clock*.3+p[0]*40),0]:p,p=>p,
  p=>p[5]?wander(p,p[3]*40):p,p=>p[5]==1?wander(p,p[3]*40):p[5]?turned(FOLDED[p[5]-2],p):p,p=>lean(p[5]?wander(p,p[3]*40):p),
  p=>p[5]==4?[p[0]+p[7]*sin(p[6]+wheel()),p[1],p[7]*cos(p[6]+wheel())]:p[5]?wander(p,p[3]*40):p];
/* 영상 점의 자리: 나선, 세포질, 감긴 실, RNA의 구슬, 아미노산 구슬, 안쪽 막의 안, 만들어진 ATP */
const HOME=[()=>helix(true),()=>{for(;;){const p=edge(TAU*R(),sqrt(R())*.9);if(hypot(p[0]-NUC[0],p[1]-NUC[1])>NR+.03&&hypot(p[0]-.66,p[1]-.47)>.27)return p}},()=>{for(;;){const p=wound(true);if(abs(p[0])<1.35)return p}},
  ()=>{const L=R()<.25?MADE:OUT;return[L,R()*(L.all-.06)]},()=>{if(R()<.3)return[0,CHAIN.at(R()*CHAIN.all)];const b=R()<.6?1:2;return[b,pick(FOLDED[b-1].c[3])]},inMito,
  ()=>{const a=mix(-.95*PI,-.05*PI,R()),r=mix(.55,1.35,sqrt(R()));return[r*cos(a),-.36+r*sin(a)*.72,R()*TAU]}];
const VPOS=[POS[0],p=>wander(p,p[0]*30),p=>p,p=>onRna(p[0],p[1],0,true),p=>p[0]?turned(FOLDED[p[0]-1],p[1]):p[1],p=>lean(wander(p,p[0]*30)),p=>[p[0]+.03*sin(clock*.3+p[2]),p[1]+.03*sin(clock*.24+p[2]*2),0]];
const V=D.map(([id,name,mins,mask])=>({id,name,mask,r:1.05+3.1*sqrt(min(mins,300)/300),at:HOME.map((f,k)=>k<2||mask>>k-2&1?f():null),x:0,y:0,a:0,wx:0,wy:0,wa:0}));

let W=0,H=0,S=1,ox=0,oy=0,goal=0,run=1,span=1,t0=0,seen=true,hit=null,cam={...VIEW[0]},A=cam,B=cam,lift=0,sum=null,th=50,tt=0,shown=0;
const X=w=>ox+(w-cam.x)*S/exp(cam.l),Y=w=>oy+(w-cam.y)*S/exp(cam.l);
/* 날아가는 길: 멀면 한 번 물러나 세포를 보인 뒤 다시 다가간다. 화면에서 지나가는 빠르기가 고르도록 자리를 맞춘다 */
function fly(){A={...cam};B=VIEW[goal];const d=hypot(B.x-A.x,B.y-A.y),top=max(A.l,B.l);lift=d>1e-4?max(0,log(d/1.5)-(A.l+B.l)/2):0;if(top>log(d/3||1e-9))lift=0;
  sum=[0];for(let i=1;i<=60;i++)sum.push(sum[i-1]+exp(level((i-.5)/60)));const all=sum[60];sum=sum.map(v=>v/all)}
const level=t=>mix(A.l,B.l,t)+lift*4*t*(1-t);
function place(t){const i=min(59,floor(t*60)),w=mix(sum[i],sum[i+1],t*60-i);cam={x:mix(A.x,B.x,w),y:mix(A.y,B.y,w),l:level(t)}}
/* 그림 k가 지금 얼마나 보이나 */
const vis=k=>{const s=log(SCENE[k].s),l=cam.l;if(k==1)return sm(log(.035),log(.2),l);if(k==5)return sm(s-2.4,s-1,l);return 1-sm(s+.9,s+2.3,l)};

function draw(){
  x.clearRect(0,0,W,H);const g=.72+min(H,innerHeight)/2400,z=S/exp(cam.l),ease=run<1?run:1;
  const put=(k,p)=>[X(SCENE[k].at[0])+p[0]*SCENE[k].s*z,Y(SCENE[k].at[1])+p[1]*SCENE[k].s*z];
  const near=SCENE.map((c,k)=>{const a=vis(k);if(a<.02)return 0;const u=2.7*c.s*z,px=X(c.at[0]),py=Y(c.at[1]);return px<-u||px>W+u||py<-u||py>H+u?0:a});
  SCENE.forEach((c,k)=>{const al=near[k];if(!al)return;const s=(k==1||k==5?1.55:1.7)*g,few=min(1,max(.12,c.s*z/S*1.4)),n=k==1?c.P.length:c.P.length*few|0;
    for(let i=0;i<n;i++){const p=c.P[i],q=POS[k](p),px=X(c.at[0])+q[0]*c.s*z,py=Y(c.at[1])+q[1]*c.s*z;if(px<-3||px>W+3||py<-3||py>H+3)continue;
      let a=p[3]*al;if(k==0)a*=q[2]<0?mix(.3,.62,1+q[2]/HR):1;else if(k==2)a*=q[2]<-.05?.2:1;else if(k==3||k==4)a*=q[2]<0?.6:1;else if(k==6&&p[5]==4)a*=q[2]<0?.35:1;
      x.globalAlpha=a;x.fillStyle=p[4]?ink:dust;x.fillRect(px-s/2,py-s/2,s,s)}});
  /* RNA와 양성자는 흰 점으로 따로 그린다 */
  x.fillStyle=ink;const dot=(k,p,s,a)=>{const q=put(k,p);x.globalAlpha=a*near[k];x.fillRect(q[0]-s/2,q[1]-s/2,s,s)};
  if(near[3])for(const r of RNA)dot(3,onRna(r[0],r[1],r[2]?-r[2]:0,true),1.8*g,r[2]?.7:1);
  if(near[4])for(const r of TAPES){const d=(r[0]+clock*.03)%(TAPE.all-.1),p=TAPE.at(d);dot(4,[p[0],p[1]-r[1]],1.8*g,r[1]?.6:1)}
  if(near[6]){const c=(p,r)=>{const q=put(6,p);x.globalAlpha=near[6]*(p[2]<0?.35:1);x.beginPath();x.arc(q[0],q[1],r*g,0,7);x.fill()};
    for(const p of PROTON)c([p[0]+.03*sin(clock*.7+p[2]),p[1]+.03*sin(clock*.55+p[2]*2),.1],1.7);for(const f of PASS)c(passing((f+clock*.06)%1),2.9)}
  /* 영상 점: 이 그림을 말하는 영상만 함께 온다 */
  const e=sm(.25,.95,ease);x.fillStyle=lit;
  for(const v of V){const h=v.at[goal];v.a=0;let px,py,a;const back=run<1&&v.wa>.02;
    if(h){const p=VPOS[goal](h),c=SCENE[goal],wx=c.at[0]+p[0]*c.s,wy=c.at[1]+p[1]*c.s,dim=goal==0&&p[2]<0?.5:1;px=X(wx);py=Y(wy);a=dim;if(run<1){if(back){px=mix(X(v.wx),px,e);py=mix(Y(v.wy),py,e);a=mix(v.wa,dim,e)}else a=dim*sm(.45,1,ease)}}
    else if(back){px=X(v.wx);py=Y(v.wy);a=v.wa*(1-sm(0,.45,ease))}else continue;
    if(a<.02||px<-9||px>W+9||py<-9||py>H+9)continue;v.x=px;v.y=py;v.a=a;x.globalAlpha=a*.95;x.beginPath();x.arc(px,py,v.r*g*(goal==1?.85:goal>1?1.12:1)*(v==hit?1.9:1),0,7);x.fill()}
  /* 이름표: 세포 전체에서는 제자리에 붙고, 다른 때는 오른쪽에 차례로 선다 */
  const wide=(small()?pic:box).clientWidth,want=goal==1?1:0;shown=run<1?mix(shown,want,min(1,.13)):want;const o=sm(0,1,shown);
  tabs.forEach((b,i)=>{const w=b.offsetWidth,q=PIN[small()?1:0][i],sx=cv.offsetLeft+X(q[0])-w/2,sy=cv.offsetTop+Y(q[1])-b.offsetHeight/2,cx=wide-w-edgeR,cy=tt+i*th,far=goal==1?sm(-1.2,-.25,cam.l):o;
    const lim=(v,a,b)=>max(a,min(b,v)),k=o*far,tx=mix(cx,lim(sx,small()?2:0,wide-w-(small()?2:10)),k),ty=mix(cy,sy,k);b.style.transform=`translate(${tx}px,${ty}px)`;
    if(k>.9){const s=q[2]?q.slice(2):null;if(!s)return;const ax=tx+w/2-cv.offsetLeft,ay=ty+b.offsetHeight/2-cv.offsetTop;x.globalAlpha=(k-.9)*10;x.strokeStyle=ink;x.lineWidth=1.4;x.beginPath();x.moveTo(ax,ay);x.lineTo(X(s[0]),Y(s[1]));x.stroke();x.fillStyle=ink;x.beginPath();x.arc(X(s[0]),Y(s[1]),3.6,0,7);x.fill()}});
  x.globalAlpha=1;follow.hidden=!(goal>1&&goal<LAST&&run>=1)}
/* 세포 위 이름표의 자리와 가리키는 곳 [이름표 가로, 세로, 가리키는 가로, 세로] */
const mt=q=>{const p=lean(q);return[MITO.at[0]+p[0]*MITO.s,MITO.at[1]+p[1]*MITO.s]};
const PIN=[[[-.38,-.1],[.42,-.17,NUC[0]+NR,0],[-.12,.68,.02,.44],[.98,.1,...mt([.35,-.5])],[.78,.88,...tipAt]],[[-.36,-.1],[.42,-.32,NUC[0]+NR,0],[-.2,.72,.02,.44],[.72,.08,...mt([.1,-.5])],[.72,.94,...tipAt]]];
let edgeR=0;
function size(){const d=min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);
  if(small()){S=W/2.5;ox=W*(goal==1?.5:.41);oy=H/2;th=tabs[0].offsetHeight+3;tt=8;edgeR=8}
  else{const v=min(H,innerHeight);S=min(W*.225,(v-60)*.4);ox=W*(goal==1?.7:W<1001?.63:.655);oy=v/2+10;th=(tabs[0]?tabs[0].offsetHeight:46)+8;tt=max(60,v*.16);edgeR=parseFloat(getComputedStyle(box).paddingRight)||24}
  follow.style.left=cv.offsetLeft+ox+'px';follow.style.top=cv.offsetTop+(small()?H-48:min(H,innerHeight)-86)+'px';draw()}
function step(t){requestAnimationFrame(step);if(!seen||document.hidden||t-t0<30)return;const dt=min(.06,(t-t0)/1000);t0=t;clock+=dt;
  if(run<1){run=min(1,run+dt/span);place(run<.5?4*run**3:1-(2-2*run)**3/2);const w=W*(small()?(goal==1?.5:.41):goal==1?.7:W<1001?.63:.655);ox=mix(ox,w,run<1?.12:1)}draw()}

/* 고르기: 이름표, 큰 단추, 그림, 키보드, 주소가 모두 이 함수를 부른다. 날아가는 중에 불러도 거기서 새 곳으로 간다 */
const NAME=n=>n==0?'':n==1?'세포':tabs[n-2].dataset.name;
function go(n,{push=true,tell=true,jump=false}={}){
  n=max(0,min(LAST,n));for(const v of V){v.wx=cam.x+(v.x-ox)*exp(cam.l)/S;v.wy=cam.y+(v.y-oy)*exp(cam.l)/S;v.wa=v.a}
  const old=ox;goal=n;hit=null;tip.style.opacity=0;box.classList.toggle('picked',n>0);box.classList.toggle('all',n===1);
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i+2===n));document.querySelectorAll('[data-panel]').forEach(a=>a.classList.toggle('on',+a.dataset.panel===n-1));
  if(n>1&&n<LAST)follow.textContent=tabs[n-1].dataset.to+' 따라가기';
  if(CALM||jump){cam={...VIEW[n]};run=1;shown=n==1?1:0}else{fly();run=0;span=min(3.6,1.5+.35*(abs(A.l-B.l)+2*lift))}
  const name=NAME(n);
  if(push)history.replaceState(null,'',n?'#'+encodeURIComponent(name):location.pathname);
  if(tell){live.textContent=n>1?`${name}, 대목 ${document.querySelectorAll('.part.on .says li').length}개가 나왔다`:n?'세포 전체가 나왔다':'DNA 그림으로 돌아왔다';const far=!small()&&box.getBoundingClientRect().top<-40;if(n&&(small()||far))(far?box:pic).scrollIntoView({behavior:CALM?'auto':'smooth',block:'start'})}
  size();if(run<1){ox=old;draw()}}
tabs.forEach((b,i)=>b.onclick=()=>go(goal===i+2?1:i+2));
/* 단추를 누르면 그 단추가 든 판이 사라지므로, 키보드의 자리는 이름표로 옮긴다 */
const keep=(e,n)=>{if(e.detail===0)(n>1?tabs[n-2]:n?document.querySelector('[data-panel="0"] .go'):document.querySelector('#intro .go')).focus({preventScroll:true})};
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{const n=+b.dataset.go;go(n);keep(e,n)}));
follow.onclick=()=>go(goal+1);
pic.addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(i<0||!d||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const n=max(2,min(LAST,i+2+d));tabs[n-2].focus({preventScroll:true});go(n)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&goal>0){const n=goal>1?1:0,inside=box.contains(document.activeElement);go(n);if(inside)keep({detail:0},n)}});
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},inPic=m=>small()||m[0]>W*.45;
const video=m=>{let b=null,d=8;for(const v of V){if(v.a<.6)continue;const n=hypot(v.x-m[0],v.y-m[1])-v.r;if(n<d){d=n;b=v}}return b};
let last=0;cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.timeStamp-last<40)return;last=e.timeStamp;const m=xy(e);hit=run<1||!goal||!inPic(m)?null:video(m);cv.style.cursor=hit||goal<LAST&&inPic(m)?'pointer':'';
  tip.style.opacity=hit?1:0;if(hit){tip.textContent=hit.name;tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'}if(CALM)draw()});
cv.addEventListener('pointerleave',()=>{hit=null;tip.style.opacity=0;if(CALM)draw()});
cv.addEventListener('click',e=>{const m=xy(e);if(!inPic(m))return;const v=e.pointerType==='touch'||run<1||!goal?null:video(m);if(v)location.href='/v/'+v.id+'/';else if(goal<LAST)go(goal+1)});
const fromHash=()=>{const h=decodeURIComponent(location.hash.slice(1)),i=h==='세포'?1:tabs.findIndex(b=>b.dataset.name===h)+2;if(i>1||h==='세포'){go(i,{push:false,tell:false,jump:true});if(!small())scrollTo(0,0)}else if(!h&&goal)go(0,{push:false,tell:false,jump:true})};
addEventListener('hashchange',fromHash);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(cv);
new ResizeObserver(()=>{if(W!==cv.clientWidth||H!==cv.clientHeight)size()}).observe(cv);document.fonts&&document.fonts.ready.then(size);
size();fromHash();if(!CALM)requestAnimationFrame(step);
})();
