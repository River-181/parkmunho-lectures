/* 점 그림. 방의 문에서는 뇌 부위를 고르는 그림이고, 다른 곳에서는 방의 모양이다.
   뇌의 자리: 앞뒤 길이를 1로 놓고 [앞에서부터 u, 위에서부터 v]로 적었다. 출처는 README 「뇌 방」. */
(()=>{
const {sin,cos,PI,hypot,abs,sqrt,min,max,floor}=Math,CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
let sd=7;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*Math.log(1-R()))*cos(2*PI*R());
const css=(e,n)=>getComputedStyle(e).getPropertyValue(n).trim();
const smooth=(P,closed,n=12)=>{const o=[],L=P.length;for(let i=0;i<(closed?L:L-1);i++)for(let k=0;k<n;k++){const g=j=>closed?P[(j+L)%L]:P[min(L-1,max(0,j))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),t=k/n;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}if(!closed)o.push(P[L-1]);return o};
const toLine=(L,x,y,closed)=>{let m=9;for(let i=closed?0:1;i<L.length;i++){const a=L[(i-1+L.length)%L.length],b=L[i],dx=b[0]-a[0],dy=b[1]-a[1],t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=min(m,hypot(x-a[0]-t*dx,y-a[1]-t*dy))}return m};
const within=(P,x,y)=>{let c=0;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!=(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};

/* ---- 뇌 ---- */
const EDGE=smooth([[0,.32],[.02,.22],[.09,.115],[.207,.04],[.356,.006],[.505,0],[.633,.013],[.783,.066],[.889,.158],[.974,.264],[1,.36],[.99,.445],[.964,.484],[.9,.5],[.804,.516],[.676,.548],[.548,.572],[.441,.615],[.367,.622],[.292,.584],[.254,.535],[.19,.535],[.1,.525],[.036,.47],[.009,.4]],true,6);
const SYLVIAN=smooth([[.25,.53],[.275,.435],[.356,.371],[.441,.318],[.565,.281]]),CENTRAL=smooth([[.565,.005],[.488,.094],[.473,.2],[.426,.307]]);
const CALLOSUM=smooth([[.255,.33],[.225,.29],[.265,.24],[.36,.207],[.47,.2],[.58,.225],[.65,.28],[.665,.325]]);
const STEM=smooth([[.5,.375],[.5,.42],[.478,.47],[.472,.515],[.495,.57],[.522,.62],[.535,.68],[.545,.74]]),STEMR=v=>v<.44?.05:v<.56?.05+.026*sin((v-.44)/.12*PI):v<.6?.048:.048-.02*min(1,(v-.6)/.1);
const HIPPO=smooth([[.415,.53],[.45,.545],[.52,.528],[.59,.49],[.645,.43],[.668,.375]]);
const fo=(x,y,z)=>sin(10.5*x+2.1*sin(6*y+2*z)+1.1*sin(13*y))+sin(9.5*y+2.1*sin(5*z+6*x)+1.1*sin(12*x))+.7*sin(9*z+2*sin(5*x+4*y));
const fold=(x,y,z)=>{const h=.004,v=fo(x,y,z);return abs(v)/(hypot(fo(x+h,y,z)-v,fo(x,y+h,z)-v,fo(x,y,z+h)-v)/h+1.2)};
const P3=(u,v,x)=>[(u-.5)*2,(.34-v)*2,x*2];           // 화면 가로, 세로, 보는 쪽(왼쪽이 +)
const dome=d=>.385*sqrt(1-(1-min(1,d/.27))**2);       // 가장자리에서 멀수록 볼록하다
const cortex=lit=>{for(;;){const u=R(),v=R()*.63;if(!within(EDGE,u,v))continue;const d=toLine(EDGE,u,v,true),s=R()<.5?1:-1,x=dome(d);
  if(!lit){const sy=toLine(SYLVIAN,u,v),ce=toLine(CENTRAL,u,v);if(sy<.006)continue;const groove=sy<.013||ce<.006,f=fold(u*2.1,v*2.1,x*2.1*s+(s>0?0:3));if(!groove&&f>.0085&&d>.007&&R()<.9)continue}
  return P3(u,v,s*(x+.004))}};
const inBall=()=>{for(;;){const a=[R()*2-1,R()*2-1,R()*2-1];if(hypot(...a)<1)return a}};
const thalamus=()=>{const [a,b,c]=inBall(),s=R()<.5?1:-1,k=.8+.2*a;return P3(.487+a*.078-b*.01,.325+b*.048*k+a*.012,s*(.062+c*.042*k))};
const along=(L,t)=>{const i=min(L.length-2,floor(t*(L.length-1))),k=t*(L.length-1)-i;return[0,1].map(j=>L[i][j]+(L[i+1][j]-L[i][j])*k)};
const hippo=()=>{const t=R(),[u,v]=along(HIPPO,t),[a,b,c]=inBall(),r=.03-.017*t,s=R()<.5?1:-1;return P3(u+a*r,v+b*r*.85,s*(.15+.02*sin(t*PI)-.035*t+c*r))};
const cereb=lit=>{for(;;){let [a,b,c]=inBall();const n=hypot(a,b,c);if(!lit&&n<.8&&R()<.72)continue;if(b<-.1&&a<-.55)continue;const u=.715+a*.175,v=.555+b*.125,x=c*.29;if(!lit&&abs(sin((b*1.05+a*a*.34)*15+c))>.36&&R()<.86)continue;return P3(u,v,x)}};
const stem=lit=>{const t=R(),[u,v]=along(STEM,t),r=STEMR(v),[a,b,c]=inBall(),e=!lit&&R()<.45?.98/hypot(a,c):1;return P3(u+a*r*e,v+b*.012,c*r*1.15*e)};
const callosum=()=>{const [u,v]=along(CALLOSUM,R());return P3(u+G()*.006,v+G()*.007,G()*.02)};
const REGION=[cortex,thalamus,hippo,cereb,stem];       // rooms.py의 PARTS와 같은 차례
const MARK=[[.17,.085],[.487,.29],[.45,.55],[.84,.6],[.54,.72]];  // 이름표 선이 닿는 곳
const TAG={wide:[[.08,-.06],[.6,-.11],[.27,.76],[.97,.76],[.6,.87]],slim:[[.13,-.09],[.66,-.1],[.2,.76],[.9,.78],[.53,.89]]};

function door(){
  const pic=document.getElementById('pic'),cv=document.getElementById('brain'),box=document.getElementById('door'),live=document.getElementById('live'),tip=document.getElementById('tip');
  const x=cv.getContext('2d'),D=JSON.parse(document.getElementById('dots').textContent),spots=[...pic.querySelectorAll('.spot')];
  const ink=css(cv,'--ink'),dust=css(cv,'--dust'),bg=css(cv,'--bg');
  const small=()=>innerWidth<761;
  const P=[];const add=(k,n)=>{for(let i=0;i<n;i++)P.push([...REGION[k](false),k,R()])};
  add(0,small()?12000:23000);add(1,900);add(2,1000);add(3,2100);add(4,1100);for(let i=0;i<420;i++)P.push([...callosum(),5,R()]);
  /* 점 하나가 영상 한 편. 말하는 곳에 두고, 여러 곳이면 자료가 적은 곳에 */
  const FIRST=[3,4,2,1,0],V=D.map(([id,name,mins,mask])=>{const k=FIRST.find(k=>mask>>k&1)??0,p=REGION[k](true);return{id,name,mask,r:1.15+3.5*sqrt(min(mins,300)/300),home:p,at:[...p],from:p,to:p,on:1,want:1}});
  let W=0,H=0,S=1,ox=0,oy=0,yaw=0,tilt=0,sel=-1,hov=-1,open=CALM?1:0,moveT=1,t0=0,seen=true,hit=null,clock=0;
  const cam=5.2;
  const proj=p=>{const a=p[0]*cos(yaw)+p[2]*sin(yaw),z=p[2]*cos(yaw)-p[0]*sin(yaw),b=p[1]*cos(tilt)-z*sin(tilt)*.5,q=cam/(cam-z);return[ox+a*q*S,oy-b*q*S,z]};
  function size(){const d=min(2,devicePixelRatio||1);W=pic.clientWidth;H=pic.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);S=min(W/(small()?2.32:2.42),H/2.2);ox=W/2;oy=H/2+(small()?.0:.02)*S;
    const T=small()?TAG.slim:TAG.wide;spots.forEach(b=>{const k=+b.dataset.part,p=P3(...T[k],0);b.style.left=min(W-b.offsetWidth/2-4,max(b.offsetWidth/2+4,ox+p[0]*S))+'px';b.style.top=min(H-b.offsetHeight/2,max(b.offsetHeight/2,oy-p[1]*S))+'px'});draw()}
  function draw(){
    x.clearRect(0,0,W,H);const e=open*open*(3-2*open),g=.7+S/900,act=sel>=0?sel:-1;
    /* 가루: 가까운 쪽 겉은 열리면서 옅어진다 */
    for(const p of P){const k=p[3],near=p[2]>0,q=proj(k==0&&near?[p[0],p[1],p[2]+e*.25]:p);let a;
      if(k==0){a=near?.85-.42*e:.4+.24*e;if(act==0)a=near?.75:.6;else if(act>0)a*=.45;else if(hov==0)a+=.2}
      else if(k==5)a=act<0?.4*e:.16;
      else{const inner=k<3;a=inner?.95*e:.8;if(act>=0)a=act==k?1:inner?.2:.28;if(hov==k)a=1}
      const on=k==act||k==hov&&k>0;x.globalAlpha=max(0,min(1,a*(.55+.45*p[4])));x.fillStyle=act<0&&(on||k>0&&k<5)?ink:dust;const s=(k==0?1.05:1.05)*(on?1.5:1)*g;x.fillRect(q[0]-s/2,q[1]-s/2,s*1.15,s*1.15)}
    /* 영상 점 */
    x.fillStyle=ink;for(const v of V){const q=proj(v.at);v.sx=q[0];v.sy=q[1];x.globalAlpha=(v.on)*(act<0&&q[2]<-.05?.62:.96);const r=v.r*g*(v==hit?1.8:1);x.beginPath();x.arc(q[0],q[1],act>=0&&v.want==1?r+.5:r,0,7);x.fill();if(act>=0&&v.want==1){x.strokeStyle=bg;x.lineWidth=1.1;x.stroke()}}
    /* 이름표 선 */
    x.strokeStyle=ink;x.lineWidth=1.25;for(const b of spots){const k=+b.dataset.part,[u,v]=MARK[k],q=proj(P3(u,v,k==2?.15:0)),bx=b.offsetLeft,by=b.offsetTop,dx=q[0]-bx,dy=q[1]-by,hh=b.offsetHeight/2,f=min(1,hh/abs(dy||1));x.globalAlpha=act<0||act==k?.85:.3;x.beginPath();x.moveTo(bx+dx*f*.5,by+Math.sign(dy)*hh);x.lineTo(q[0],q[1]);x.stroke();x.beginPath();x.arc(q[0],q[1],3.4,0,7);x.fillStyle=bg;x.fill();x.stroke();x.fillStyle=ink}
    x.globalAlpha=1}
  function step(t){requestAnimationFrame(step);if(!seen||document.hidden||t-t0<30)return;const dt=min(.06,(t-t0)/1000);t0=t;clock+=dt;
    if(clock>.9&&open<1)open=min(1,open+dt/1.6);
    if(moveT<1){moveT=min(1,moveT+dt/.95);const e=1-(1-moveT)**3;for(const v of V){for(let i=0;i<3;i++)v.at[i]=v.from[i]+(v.to[i]-v.from[i])*e;v.on+=(v.want-v.on)*min(1,e*1.2)}}
    yaw=.13*sin(clock*.3);draw()}
  /* 고르기: 그림과 이름표가 같은 함수를 부른다 */
  function pick(k,push=true,tell=true){
    sel=k;hov=-1;hit=null;box.classList.toggle('picked',k>=0);spots.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.part===k));
    document.querySelectorAll('[data-panel]').forEach(a=>a.classList.toggle('on',+a.dataset.panel===k));
    for(const v of V){const has=k<0||v.mask>>k&1;v.from=[...v.at];v.want=has?1:.07;v.to=k<0?v.home:has?REGION[k](true):v.home}
    if(k>=0)open=max(open,.999);
    if(CALM){for(const v of V){v.at=[...v.to];v.on=v.want}moveT=1}else moveT=0;
    const b=spots.find(b=>+b.dataset.part===k),name=b&&b.dataset.name;
    if(push)history.replaceState(null,'',k<0?location.pathname:'#'+encodeURIComponent(name));
    if(tell){live.textContent=k<0?'뇌 전체로 돌아왔다':`${name}, 대목 ${document.querySelectorAll('.part.on .says li').length}개가 나왔다`;if(small()&&k>=0)pic.scrollIntoView({behavior:CALM?'auto':'smooth',block:'start'})}
    draw()}
  spots.forEach(b=>{const k=+b.dataset.part;b.onclick=()=>pick(sel===k?-1:k);b.onmouseenter=b.onfocus=()=>{hov=k;draw()};b.onmouseleave=b.onblur=()=>{hov=-1;draw()}});
  document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{const was=spots.find(s=>+s.dataset.part===sel);pick(-1);was&&was.focus({preventScroll:true})});
  pic.addEventListener('keydown',e=>{const i=spots.indexOf(document.activeElement),d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(i<0||!d||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();const b=spots[max(0,min(spots.length-1,i+d))];b.focus({preventScroll:true});if(+b.dataset.part!==sel)pick(+b.dataset.part)});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&sel>=0){const was=spots.find(s=>+s.dataset.part===sel);pick(-1);was.focus({preventScroll:true})}});
  /* 누른 자리가 어느 곳인가: 속에 있는 곳부터 본다 */
  const find=(mx,my,far)=>{const best=Array(5).fill(1e9);for(const p of P){if(p[3]>4)continue;const q=proj(p),d=hypot(q[0]-mx,q[1]-my);if(d<best[p[3]])best[p[3]]=d}
    const inner=[2,1,4,3].filter(k=>best[k]<far).sort((a,b)=>best[a]-best[b]);if(inner.length)return inner.find(k=>k==2||k==1)??inner[0];return best[0]<far*1.6?0:-1};
  const video=(mx,my)=>{if(sel<0)return null;let b=null,d=8;for(const v of V){if(!(v.mask>>sel&1))continue;const m=hypot(v.sx-mx,v.sy-my)-v.r;if(m<d){d=m;b=v}}return b};
  const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  let last=0;cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.timeStamp-last<40)return;last=e.timeStamp;const m=xy(e);hit=video(...m);const k=hit?-1:find(...m,7);if(k!==hov){hov=k;spots.forEach(b=>b.classList.toggle('hov',+b.dataset.part===k))}cv.classList.toggle('hot',!!hit||k>=0);
    tip.style.opacity=hit?1:0;if(hit){tip.textContent=hit.name;tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'}if(CALM)draw()});
  cv.addEventListener('pointerleave',()=>{hov=-1;hit=null;tip.style.opacity=0;spots.forEach(b=>b.classList.remove('hov'));if(CALM)draw()});
  cv.addEventListener('click',e=>{const m=xy(e),touch=e.pointerType==='touch',v=touch?null:video(...m);if(v){location.href='/v/'+v.id+'/';return}const k=find(...m,touch?15:9);if(k>=0&&k!==sel)pick(k);else if(k<0&&sel>=0)pick(-1)});
  const fromHash=()=>{const n=decodeURIComponent(location.hash.slice(1)),b=spots.find(b=>b.dataset.name===n);if(b){open=1;clock=9;pick(+b.dataset.part,false,false);if(!small())scrollTo(0,0)}else if(!n&&sel>=0)pick(-1,false,false)};
  addEventListener('hashchange',fromHash);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(cv);
  let w=0;new ResizeObserver(()=>{if(W!==pic.clientWidth||H!==pic.clientHeight||!w){w=1;size()}}).observe(pic);document.fonts&&document.fonts.ready.then(size);
  size();fromHash();if(!CALM)requestAnimationFrame(step);
}

/* ---- 방의 모양 (멈춘 그림) ---- */
const F=[[-.2,-1.32],[-.2,-1.05],[-.25,-.9],[-.44,-.83],[-.6,-.78],[-.67,-.69],[-.67,-.6],[-.625,-.535],[-.655,-.49],[-.69,-.45],[-.645,-.405],[-.71,-.36],[-.685,-.285],[-.7,-.25],[-.8,-.235],[-.865,-.185],[-.83,-.1],[-.745,.05],[-.69,.15],[-.715,.23],[-.735,.36],[-.7,.58],[-.57,.8],[-.32,.98],[.02,1.05],[.38,.98],[.66,.74],[.79,.4],[.76,.05],[.64,-.23],[.53,-.45],[.52,-.75],[.63,-1.05],[.86,-1.32]],HEAD=smooth(F,false,24);
const galaxy=()=>{if(R()<.2){const r=abs(G())*.17,a=2*PI*R();return[r*cos(a),G()*.075,r*sin(a)]}const r=.12+1.45*Math.pow(R(),.72),arm=(R()*2|0)*PI+(R()<.25?PI/2:0),a=arm+Math.log(r/.1)*2.35+G()*.21/(.45+r*.6);return[r*cos(a),G()*.035*(1.3-r*.5),r*sin(a)]};
const globe=()=>{const z=R()<.5?sin((floor(R()*11)-5)*PI/12):2*R()-1,a=R()<.4?floor(R()*18)*PI/9:2*PI*R(),q=sqrt(1-z*z);return[q*cos(a),z,q*sin(a)]};
const dna=()=>{const u=(R()*2-1)*1.75,a=u*4.1,w=R(),st=R()<.5?0:2.45;if(w<.66)return[.47*cos(a+st)+G()*.013,u+G()*.013,.47*sin(a+st)];const v=Math.round(u*9)/9,b=v*4.1,m=R();return[.47*(cos(b)*(1-m)+cos(b+2.45)*m),v+G()*.012,.47*(sin(b)*(1-m)+sin(b+2.45)*m)]};
const profile=()=>{const w=R();if(w<.45){const p=HEAD[R()*HEAD.length|0],g=R()<.7?.007:.03;return[p[0]+G()*g,p[1]+G()*g,0]}const[a,b,c]=galaxy(),u=a*.41,v=c*.41*.72+b*.5;return[.03+u*.913+v*.408,.42-u*.408+v*.913,0]};
const whole=()=>{const k=R();return k<.74?cortex(false):k<.79?thalamus():k<.84?hippo():k<.93?cereb(false):stem(false)};
const SHAPE=[null,[galaxy,.6,1.02,0],[globe,1,.32,.3],[dna,.62,0,.3],[whole,.92,0,0],[profile,.8,0,0]];
function still(cv){const k=+cv.dataset.shape,[make,s,tilt,turn]=SHAPE[k],x=cv.getContext('2d'),N=k==4?9000:6500,P=Array.from({length:N},(_,i)=>[make(),i<N*.05,R()]);
  const draw=()=>{const d=min(2,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;if(!W)return;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);const S=min(W/2.2,H/2.2)*s,ink=css(cv,'--on')||css(cv,'--ink'),dust=[,'#8b7fe0','#9be0f0','#9ad9b4','#9c3350','#6f7fc0'][k];
    for(const[p,lit,r]of P){const Y=p[1]*cos(tilt)-p[2]*sin(tilt),z=p[1]*sin(tilt)+p[2]*cos(tilt),X=k==3?p[0]*cos(turn)+Y*sin(turn):p[0],Z=k==3?Y*cos(turn)-p[0]*sin(turn):Y;if(k==2&&z<0)continue;x.globalAlpha=lit?.9:.45+.4*r;x.fillStyle=lit?ink:dust;if(lit){x.beginPath();x.arc(W/2+X*S,H/2-Z*S,1+r*r*2.6,0,7);x.fill()}else x.fillRect(W/2+X*S,H/2-Z*S,1.3,1.3)}};
  draw();new ResizeObserver(draw).observe(cv)}
if(document.getElementById('brain'))door();
document.querySelectorAll('canvas[data-shape]').forEach(still);
})();
