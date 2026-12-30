/* 의식 방. 때 하나(hour)로 움직인다: 24시간 둘레를 해와 달이 돌고, 사람은 밤에 눕고 아침에 일어나며, 머릿속이 때마다 바뀐다.
   0 하루 전체(머릿속 은하), 1 잠, 2 꿈, 3 의식, 4 감정, 5 언어, 6 자아. 자아 다음은 다시 잠이다. 때와 뇌파의 출처는 README 「의식 방」. */
(()=>{
const {sin,cos,PI,hypot,abs,sqrt,min,max,floor}=Math,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd=41;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*Math.log(1-R()))*cos(2*PI*R());
const css=(e,n)=>getComputedStyle(e).getPropertyValue(n).trim(),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const smooth=(P,n=24)=>{const o=[],L=P.length;for(let i=0;i<L-1;i++)for(let k=0;k<n;k++){const g=j=>P[min(L-1,max(0,j))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),t=k/n;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}o.push(P[L-1]);return o};

/* ---- 옆모습. 첫 화면과 옆방 문의 옆모습(brain.js)과 같은 선이고, 누구를 보고 그린 것이 아니다. 위가 +, 얼굴은 왼쪽 ---- */
const HEAD=smooth([[-.2,-1.32],[-.2,-1.05],[-.25,-.9],[-.44,-.83],[-.6,-.78],[-.67,-.69],[-.67,-.6],[-.625,-.535],[-.655,-.49],[-.69,-.45],[-.645,-.405],[-.71,-.36],[-.685,-.285],[-.7,-.25],[-.8,-.235],[-.865,-.185],[-.83,-.1],[-.745,.05],[-.69,.15],[-.715,.23],[-.735,.36],[-.7,.58],[-.57,.8],[-.32,.98],[.02,1.05],[.38,.98],[.66,.74],[.79,.4],[.76,.05],[.64,-.23],[.53,-.45],[.52,-.75],[.63,-1.05],[.86,-1.32]]);
const EAR=smooth([[.06,.0],[.1,.12],[.2,.16],[.28,.08],[.26,-.06],[.18,-.16],[.14,-.27],[.07,-.27],[.06,-.18]],12),EAR2=smooth([[.12,.02],[.18,.08],[.22,.02],[.17,-.07],[.13,-.13]],12);
const LIDUP=smooth([[-.62,.055],[-.575,.095],[-.5,.085],[-.43,.03]],10),LIDDOWN=smooth([[-.62,.055],[-.585,.0],[-.52,-.012],[-.43,.03]],10),BROW=smooth([[-.67,.2],[-.6,.255],[-.5,.255],[-.4,.215]],10);
const on=L=>L[min(L.length-1,R()*L.length|0)],near=(L,g)=>{const p=on(L);return[p[0]+G()*g,p[1]+G()*g]};
const BC=[.03,.44],BA=.6,BB=.46,inBrain=()=>{const a=2*PI*R(),r=sqrt(R());return[BC[0]+BA*r*cos(a),BC[1]+BB*r*sin(a)]};

const $=i=>document.getElementById(i),pic=$('pic'),cv=$('mind'),box=$('door'),live=$('live'),tip=$('tip'),x=cv.getContext('2d');
const D=JSON.parse($('dots').textContent),tabs=[...pic.querySelectorAll('.hour')],N=tabs.length,small=()=>innerWidth<761;
const ink=css(cv,'--ink'),dust=css(cv,'--dust'),lit=css(cv,'--lit');
const HOURS=[22,1,5,7,12,16,22];                       // 0은 하루 전체. 그다음은 rooms.py의 HOURS와 같은 차례
const M=small()?4200:7600;

/* ---- 머릿속 일곱. 점 i가 때 t에 [가로, 세로, 진하기, 잉크인가]로 있는다 ---- */
const S=Array.from({length:M},(_,i)=>({a:R(),b:R(),c:R(),g:G(),h:G(),e:inBrain(),o:R()}));
const GX=S.map(s=>{if(s.a<.2){return[abs(s.g)*.17,2*PI*s.b,s.h*.06]}const r=.12+1.4*Math.pow(s.b,.72),arm=(s.c*2|0)*PI+(s.o<.25?PI/2:0);return[r,arm+Math.log(r/.1)*2.35+s.g*.21/(.45+r*.6),s.h*.03*(1.3-r*.5)]});
const swirl=(r,a,z,t)=>{a+=t*.05;const u=r*cos(a)*.41,v=r*sin(a)*.3+z*.5;return[BC[0]+u*.913+v*.408,BC[1]-u*.408+v*.913]};
const galaxy=(s,i,t)=>{const g=GX[i];return[...swirl(g[0],g[1],g[2],t),.55+.45*s.c,g[0]<.3]};
const waves=(s,i,t)=>{const k=floor(s.a*9),y0=(k-4)/4.6,w=sqrt(max(0,1-y0*y0))*.99,u=2*s.b-1,X=BC[0]+BA*w*u,env=1-u*u;   // 느리고 큰 물결이 다 같이 움직인다
  return[X,BC[1]+BB*y0+.06*env*sin(X*7.5-t*1.5)+s.g*.0045,.55+.45*s.c,s.o<.55]};
/* 꿈의 장면: 까닭 없이 이어지는 배, 새, 집, 물고기. 화면에서는 늘 바로 서 있다 */
const seg=(...P)=>P.slice(1).map((p,i)=>[P[i],p]),arc=(cx,cy,rx,ry,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const q=mix(a,b,i/n);return[cx+rx*cos(q),cy+ry*sin(q)]});
const SCENE=[[...seg([-.42,-.1],[-.28,-.27],[.28,-.27],[.42,-.1],[-.42,-.1]),...seg([-.02,-.1],[-.02,.33],[.3,-.02],[-.02,-.02]),...seg([-.06,.28],[-.3,-.02],[-.06,-.02]),...seg(...Array.from({length:21},(_,i)=>[-.5+i*.05,-.33+.022*sin(i*1.5)]))],
  [...seg(...arc(-.25,-.02,.25,.19,0,PI)),...seg(...arc(.25,-.02,.25,.19,0,PI)),...seg(...arc(-.27,-.05,.27,.09,0,PI)),...seg(...arc(.27,-.05,.27,.09,0,PI)),...seg(...arc(0,-.03,.05,.12,0,2*PI))],
  [...seg([-.27,-.3],[-.27,.05],[0,.32],[.27,.05],[.27,-.3],[-.27,-.3]),...seg([-.07,-.3],[-.07,-.08],[.07,-.08],[.07,-.3]),...seg([-.36,-.03],[0,.32],[.36,-.03]),...seg([.12,.2],[.12,.33],[.19,.33],[.19,.13])],
  [...seg(...arc(-.06,0,.3,.17,0,2*PI,26)),...seg([.23,0],[.45,.18],[.4,0],[.45,-.18],[.23,0]),...seg(...arc(-.24,.04,.02,.02,0,2*PI,6)),...seg([-.1,.165],[.02,.29],[.09,.15])]];
const LEN=SCENE.map(P=>{let n=0;return P.map(([a,b])=>n+=hypot(a[0]-b[0],a[1]-b[1]))});
const inScene=(k,q,s)=>{const L=LEN[k],d=q*L[L.length-1];let i=L.findIndex(v=>v>=d);if(i<0)i=L.length-1;const [a,b]=SCENE[k][i],t=(L[i]-d)/(hypot(a[0]-b[0],a[1]-b[1])||1);return[mix(b[0],a[0],t)+s.g*.006,mix(b[1],a[1],t)+s.h*.006]};
const dream=(s,i,t,lie)=>{const T=3.6,k=floor(t/T)%4,f=t/T%1,e=sm(.0,.3,f-s.o*.12),p=inScene((k+3)%4,s.a,s),q=inScene(k,s.a,s),X=mix(p[0],q[0],e),Y=mix(p[1],q[1],e),w=sin(e*PI)*.12,a=lie*PI/2,u=X+w*s.g,v=Y+w*s.h;
  if(s.c<.3)return[...s.e,.22+.3*s.b,0];return[BC[0]+u*cos(a)-v*sin(a),BC[1]+u*sin(a)+v*cos(a),.95,1]};
const NODE=Array.from({length:34},inBrain),LINK=[];NODE.forEach((a,i)=>NODE.map((b,j)=>[hypot(a[0]-b[0],a[1]-b[1]),j]).sort((p,q)=>p[0]-q[0]).slice(1,4).forEach(([,j])=>LINK.push([i,j])));for(let i=0;i<14;i++)LINK.push([R()*34|0,R()*34|0]);
const HIT=[-.22,.66];                                   // 건드린 한 곳. 거기서 온 머리로 퍼진다
const awake=(s,i,t)=>{let p;if(s.a<.6){const [m,n]=LINK[s.b*LINK.length|0],q=s.c;p=[mix(NODE[m][0],NODE[n][0],q)+s.g*.004,mix(NODE[m][1],NODE[n][1],q)+s.h*.004]}else if(s.a<.8){const n=NODE[s.b*34|0];p=[n[0]+s.g*.014,n[1]+s.h*.014]}else p=s.e;
  const d=hypot(p[0]-HIT[0],p[1]-HIT[1]),w=t%3.2*.55,hot=Math.exp(-(((d-w)/.09)**2));return[p[0],p[1],min(1,(s.a<.8?.6:.4)+hot),hot>.3||s.a>.6&&s.a<.8]};
const beat=t=>{const f=t*1.1%1;return Math.exp(-(((f-.12)/.05)**2))+.6*Math.exp(-(((f-.34)/.06)**2))};
const feel=(s,i,t)=>{const u=(s.a+t*.09)%1,k=floor(s.b*13),sp=(k-6)/6,h=u*2.25-1.3,open=sm(-.75,.55,h),top=BC[1]+BB*sqrt(max(0,1-sp*sp*.86));   // 목에서 올라와 머리에서 갈라진다
  const X=mix(.16+sp*.24,BC[0]+sp*BA*.95,open)+s.g*.012+.02*sin(h*9+k),Y=min(h,top*1.0)+(h>top?s.h*.03:0),p=beat(t-(h+1.3)*.45);return[X,Y,min(1,.4+.35*s.c+.6*p),p>.35]};
let GLYPH=[];const word=()=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d',{willReadFrequently:true});g.font='700 140px Hahmlet,AppleMyungjo,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('말',80,84);const d=g.getImageData(0,0,160,160).data;GLYPH=[];for(let j=0;j<160;j+=2)for(let i=0;i<160;i+=2)if(d[(j*160+i)*4+3]>128)GLYPH.push([(i-80)/160,(84-j)/160])};word();
const LIPS=[-.68,-.43];
const speak=(s,i,t)=>{if(s.a<.5){const p=GLYPH[s.b*GLYPH.length|0]||[0,0];return[BC[0]+p[0]*.86+s.g*.004,BC[1]+p[1]*.86+s.h*.004,.9,1]}if(s.a<.62)return[...s.e,.3,0];
  const k=floor(s.b*5),f=(k+t*.55)%5/5,r=.07+f*.72,a=PI+(s.c-.5)*1.25;return[LIPS[0]+r*cos(a)+s.g*.006,LIPS[1]+r*sin(a)+s.h*.006,(1-f)*1.1,1]};
const NEST=[.47,.47*.47,.47**3],self=(s,i,t)=>{const k=s.a<.5?0:s.a<.8?1:2,z=NEST[k],p=HEAD[s.b*HEAD.length|0],g=s.c<.75?.006:.022;let c=[.05,.5];for(let j=0;j<k;j++)c=[c[0]+NEST[j]*.06,c[1]+NEST[j]*.45];
  if(s.o>.9)return[...s.e,.25,0];return[c[0]+p[0]*z+s.g*g*(k?.7:1),c[1]+p[1]*z+s.h*g*(k?.7:1),.9-.1*k,s.c<.75]};
const MAKE=[galaxy,waves,dream,awake,feel,speak,self];

/* ---- 얼굴의 점과 둘레의 점 ---- */
const FACE=[];const put=(n,f)=>{for(let i=0;i<n;i++)FACE.push([...f(),R()])},k1=small()?.6:1;
put(3600*k1,()=>[...near(HEAD,R()<.75?.0055:.02),1]);put(330*k1,()=>[...near(EAR,.005),.8]);put(130*k1,()=>[...near(EAR2,.005),.6]);put(120*k1,()=>[...near(BROW,.007),.8]);
const EYE=Array.from({length:floor(330*k1)},()=>({u:R(),k:R(),g:G()*.004,h:G()*.004,a:2*PI*R(),r:sqrt(R())}));
/* 잠의 깊이. [밤 11시부터 지난 시간, 깊이 0~3, 렘수면인가]. 깊은 잠은 앞에, 렘수면은 뒤에 많다. 흔한 모양을 어림했다 */
const SLEEP=[[0,.6],[.25,1.6],[.5,3],[1.3,1.6],[1.45,.8,1],[1.6,1.6],[2,3],[2.75,1.6],[2.95,.8,1],[3.3,1.6],[3.8,2.4],[4.1,1.6],[4.5,.8,1],[5.05,1.6],[5.9,.8,1],[6.55,1.6],[7.1,.8,1],[7.85,.2],[8,0]];
const depthAt=h=>{let k=0;while(k<SLEEP.length-1&&SLEEP[k+1][0]<=h)k++;return SLEEP[k]};
const RING=Array.from({length:small()?1900:3800},()=>{const w=R(),j=G();if(w<.4)return[24*R(),1+j*.004,.9,1];if(w<.62){const h=floor(R()*24);return[h+G()*.012,1-R()*(h%6?.03:.065),.95,1]}
  const h=R()*8,d=depthAt(h),deep=.045+.036*d[1];return R()<.5?[23+h,1-deep+j*.0035,.95,d[2]?1:0]:[23+h,1-.03-R()*max(0,deep-.03),d[2]?.75:.4,d[2]?1:0]});
const V=D.map(([id,name,mins,mask])=>({id,name,mask,r:1.2+3.4*sqrt(min(mins,300)/300),gal:[.1+1.35*Math.pow(R(),.7),2*PI*R(),G()*.03],u:G(),w:R(),on:0,q:R(),x:0,y:0,a:0}));
V.forEach(v=>{const r=v.gal[0];v.gal[1]=(R()*2|0)*PI+Math.log(r/.1)*2.35+G()*.24/(.45+r*.6)});

let W=0,H=0,gx=0,gy=0,gr=1,hs=1,hour=22,from=22,to=22,goal=0,prev=0,run=1,span=1,t0=0,clock=0,seen=true,hit=null,spots=[];
const at=(h,r)=>{const a=h/24*2*PI;return[gx-sin(a)*r*gr,gy+cos(a)*r*gr]};   // 맨 아래가 자정, 왼쪽이 아침 6시, 맨 위가 정오
const lying=h=>{h=(h%24+24)%24;return h>12?sm(22.5,24.3,h):h<2?1:1-sm(5.6,6.9,h)};
/* 하늘의 색. 방의 옅은 하늘색을 지키면서 때마다 조금씩 바뀐다 */
const SKY=[[0,[186,196,236]],[4,[196,196,238]],[6,[240,205,208]],[7.5,[253,222,196]],[10,[208,232,250]],[13,[196,229,252]],[16.5,[214,232,244]],[18.5,[250,208,186]],[20,[222,196,222]],[22,[196,200,236]],[24,[186,196,236]]];
const sky=h=>{h=(h%24+24)%24;let k=0;while(SKY[k+1][0]<h)k++;const [a,p]=SKY[k],[b,q]=SKY[k+1],t=(h-a)/(b-a);return p.map((v,i)=>Math.round(mix(v,q[i],t)))};

function draw(){
  x.clearRect(0,0,W,H);const g=.74+gr/900,lie=lying(hour),th=lie*PI/2,e=run,cth=cos(th),sth=sin(th);
  const put2=(a,b)=>{const X=(a-.0)*hs,Y=-(b+.06)*hs;return[gx+X*cth-Y*sth+lie*gr*.02,gy+X*sth+Y*cth+lie*gr*.06]};
  const c=sky(hour),f=x.createRadialGradient(gx,gy,gr*.2,gx,gy,gr);f.addColorStop(0,`rgba(${c},.95)`);f.addColorStop(.82,`rgba(${c},.85)`);f.addColorStop(1,`rgba(${c},.62)`);x.globalAlpha=1;x.fillStyle=f;x.beginPath();x.arc(gx,gy,gr,0,7);x.fill();
  /* 둘레 */
  const s1=1.55*g;for(const p of RING){const q=at(p[0],p[1]);x.globalAlpha=p[2];x.fillStyle=p[3]?ink:dust;x.fillRect(q[0]-s1/2,q[1]-s1/2,s1,s1)}
  /* 머릿속: 앞의 모습에서 다음 모습으로 옮겨 간다 */
  const A=MAKE[prev],B=MAKE[goal],s2=1.6*g;for(let i=0;i<M;i++){const s=S[i];let p;if(e<1){const k=sm(0,1,min(1,max(0,e*1.35-s.o*.35))),a=A(s,i,clock,lie),b=B(s,i,clock,lie);p=[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k),k<.5?a[3]:b[3]]}else p=B(s,i,clock,lie);
    const q=put2(p[0],p[1]);x.globalAlpha=max(0,min(1,p[2]));x.fillStyle=p[3]?ink:dust;x.fillRect(q[0]-s2/2,q[1]-s2/2,s2,s2)}
  /* 옆모습. 목은 아래로 갈수록 옅어진다 */
  const s3=1.75*g;x.fillStyle=ink;for(const p of FACE){const q=put2(p[0],p[1]);x.globalAlpha=(.5+.5*p[3])*p[2]*sm(-1.32,-.95,p[1]);x.fillRect(q[0]-s3/2,q[1]-s3/2,s3,s3)}
  /* 눈: 밤에는 감기고, 꿈에서는 눈꺼풀 밑에서 움직인다 */
  const open=1-sm(.25,.8,lie),look=goal==2||prev==2&&e<1?.03*sin(clock*7)*(sin(clock*1.1)>-.4):0;
  for(const p of EYE){let a,b;if(p.k<.42){[a,b]=LIDDOWN[p.u*LIDDOWN.length|0]}else if(p.k<.84){const i=p.u*LIDUP.length|0,l=LIDUP[i],m=LIDDOWN[i];a=mix(m[0],l[0],open);b=mix(m[1],l[1],open)}else if(open>.5){a=-.572+.022*p.r*cos(p.a);b=.045+.034*p.r*sin(p.a)}else if(goal==2){a=-.525+look+.026*p.r*cos(p.a);b=.018+.016*p.r*sin(p.a)}else[a,b]=LIDDOWN[p.u*LIDDOWN.length|0]
    const q=put2(a+p.g,b+p.h);x.globalAlpha=.95;x.fillRect(q[0]-s3/2,q[1]-s3/2,s3,s3)}
  /* 해와 달 */
  const m=at(hour,1),day=sm(5.5,7,(hour%24+24)%24)*(1-sm(17.5,19,(hour%24+24)%24)),mr=gr*.052;if(goal==0||run<1){x.globalAlpha=1;x.fillStyle=css(cv,'--bg');x.beginPath();x.arc(m[0],m[1],mr*1.35,0,7);x.fill();x.fillStyle=ink;x.beginPath();x.arc(m[0],m[1],mr,0,7);x.fill();if(day<1){x.fillStyle=css(cv,'--bg');x.beginPath();x.arc(m[0]+mr*mix(.42,2.6,day),m[1]-mr*mix(.2,1.4,day),mr*.86,0,7);x.save();x.beginPath();x.arc(m[0],m[1],mr*1.02,0,7);x.clip();x.beginPath();x.arc(m[0]+mr*mix(.42,2.6,day),m[1]-mr*mix(.2,1.4,day),mr*.86,0,7);x.fill();x.restore()}}
  /* 영상 점: 처음에는 머릿속 은하, 때를 고르면 둘레의 그때로 모인다 */
  x.fillStyle=lit;const ease=sm(0,1,e);for(let i=0;i<V.length;i++){const v=V[i],P=k=>k?(v.mask>>k-1&1?[...spots[k-1][i],1]:null):[...put2(...swirl(...v.gal,clock)),1],a=P(prev),b=P(goal);v.a=0;if(!a&&!b)continue;
    const q=a&&b?[mix(a[0],b[0],ease),mix(a[1],b[1],ease),1]:a?[a[0],a[1],1-sm(0,.5,e)]:[b[0],b[1],sm(.5,1,e)];if(q[2]<.02)continue;v.x=q[0];v.y=q[1];v.a=q[2];x.globalAlpha=q[2]*.92;x.beginPath();x.arc(q[0],q[1],v.r*g*(v==hit?1.9:1),0,7);x.fill()}
  x.globalAlpha=1}

/* 영상 점이 모이는 자리: 그때를 가운데로 둘레를 따라 늘어선다. 이름표와 서로를 비킨다 */
function place(){const g=.74+gr/900,B=tabs.map(b=>[b._x-cv.offsetLeft-5,b._y-cv.offsetTop-5,b.offsetWidth+10,b.offsetHeight+10]);let k0=sd;sd=77;
  spots=tabs.map((b,k)=>{const L=V.map(()=>[0,0]),put=[],wide=min(4.2,.9+V.filter(v=>v.mask>>k&1).length*.012);
    V.map((v,i)=>i).filter(i=>V[i].mask>>k&1).sort((i,j)=>V[j].r-V[i].r).forEach(i=>{const r=V[i].r*g;let best=null;for(let n=0;n<70;n++){const s=1+n/50,p=at(HOURS[k+1]+(R()+R()-1)*wide*s,1+(R()+R()-1)*.115);if(B.some(q=>p[0]>q[0]-r&&p[0]<q[0]+q[2]+r&&p[1]>q[1]-r&&p[1]<q[1]+q[3]+r)||p[0]>W-r-2)continue;best=p;if(!put.some(q=>hypot(q[0]-p[0],q[1]-p[1])<q[2]+r+.8))break}
      best=best||at(HOURS[k+1]+wide,1);put.push([...best,r]);L[i]=best});return L});sd=k0}
function size(){const d=min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);
  if(small()){gr=W*.375;gx=W/2;gy=H/2}else{const v=min(H,innerHeight);gr=min(W*.215,v*.385,(v-216)/1.97);gx=W*.745;gy=max(v*.52,gr+136)}/* 136: 맨 위 이름표가 머리(101px)에, (v-200)/1.97: 맨 아래 이름표가 아래의 두 줄에 닿지 않게 */hs=gr*.66;
  tabs.forEach((b,k)=>{const p=at(HOURS[k+1],1);b._x=max(4,min(W-b.offsetWidth-4,p[0]-b.offsetWidth/2))+cv.offsetLeft;b._y=p[1]-b.offsetHeight/2+cv.offsetTop;b.style.transform=`translate(${b._x}px,${b._y}px)`});place();draw()}
function step(t){requestAnimationFrame(step);if(!seen||document.hidden||t-t0<30)return;const dt=min(.06,(t-t0)/1000);t0=t;clock+=dt;
  if(run<1){run=min(1,run+dt/span);const e=run<.5?4*run**3:1-(2-2*run)**3/2;hour=mix(from,to,e);if(run>=1){hour=to=(to%24+24)%24;prev=goal}}draw()}

/* 고르기: 이름표, 큰 단추, 그림, 키보드, 주소가 모두 이 함수를 부른다 */
function go(n,{push=true,tell=true,jump=false}={}){
  n=max(0,min(N,n));if(run<1)prev=run>.5?goal:prev;goal=n;hit=null;tip.style.opacity=0;box.classList.toggle('picked',n>0);
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i+1===n));document.querySelectorAll('[data-panel]').forEach(a=>a.classList.toggle('on',+a.dataset.panel===n-1));
  from=hour;let d=((HOURS[n]-hour)%24+36)%24-12;to=hour+d;   // 가까운 쪽으로 돈다
  if(CALM||jump){hour=(to%24+24)%24;to=hour;run=1;prev=n}else{run=0;span=min(3.4,1.5+abs(d)*.16)}
  const name=n?tabs[n-1].dataset.name:'';
  if(push)history.replaceState(null,'',n?'#'+encodeURIComponent(name):location.pathname);
  if(tell){live.textContent=n?`${name}, 대목 ${document.querySelectorAll('.part.on .says li').length}개가 나왔다`:'하루 전체로 돌아왔다';const far=!small()&&box.getBoundingClientRect().top<-40;if(n&&(small()||far))(far?box:pic).scrollIntoView({behavior:CALM?'auto':'smooth',block:'start'})}
  size()}
const next=()=>goal===N?1:goal+1;
tabs.forEach((b,i)=>b.onclick=()=>go(goal===i+1?0:i+1));
/* 단추를 누르면 그 단추가 든 판이 사라지므로, 키보드의 자리는 이름표로 옮긴다 */
const keep=(e,n)=>{if(e.detail===0)(n?tabs[n-1]:document.querySelector('#intro .go')).focus({preventScroll:true})};
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{const n=+b.dataset.go;go(n);keep(e,n)}));
pic.addEventListener('keydown',e=>{const i=tabs.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(i<0||!d||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const n=(i+d+N)%N;tabs[n].focus({preventScroll:true});go(n+1)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&goal>0){const n=goal-1,inside=box.contains(document.activeElement);go(n);if(inside)keep({detail:0},n)}});
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},inPic=m=>hypot(m[0]-gx,m[1]-gy)<gr*1.12;
const video=m=>{let b=null,d=8;for(const v of V){if(v.a<.6)continue;const n=hypot(v.x-m[0],v.y-m[1])-v.r;if(n<d){d=n;b=v}}return b};
let last=0;cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.timeStamp-last<40)return;last=e.timeStamp;const m=xy(e);hit=run<1||!goal||!inPic(m)?null:video(m);cv.style.cursor=hit||inPic(m)?'pointer':'';
  tip.style.opacity=hit?1:0;if(hit){tip.textContent=hit.name;tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'}if(CALM)draw()});
cv.addEventListener('pointerleave',()=>{hit=null;tip.style.opacity=0;if(CALM)draw()});
cv.addEventListener('click',e=>{const m=xy(e);if(!inPic(m))return;const v=e.pointerType==='touch'||run<1||!goal?null:video(m);if(v)location.href='/v/'+v.id+'/';else go(next())});
const fromHash=()=>{const n=decodeURIComponent(location.hash.slice(1)),i=tabs.findIndex(b=>b.dataset.name===n);if(i>=0){go(i+1,{push:false,tell:false,jump:true});if(!small())scrollTo(0,0)}else if(!n&&goal)go(0,{push:false,tell:false,jump:true})};
addEventListener('hashchange',fromHash);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(cv);
new ResizeObserver(()=>{if(W!==cv.clientWidth||H!==cv.clientHeight)size()}).observe(cv);document.fonts&&Promise.all([document.fonts.ready,document.fonts.load('700 140px Hahmlet','말')]).then(()=>{word();size()},size);
size();fromHash();if(!CALM)requestAnimationFrame(step);
})();
