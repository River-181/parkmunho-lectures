/* 첫 화면: 같은 점들이 별 무리, 은하, 지구, DNA, 뇌, 사람 옆모습으로 다시 모인다.
   내리는 만큼 장면이 바뀌고, 글은 HTML에 있어서 이 파일이 없어도 읽힌다. */
(async()=>{
const zoom=document.getElementById('zoom'),stage=zoom.querySelector('.stage'),cv=stage.querySelector('canvas'),tip=document.getElementById('tip'),scenes=[...zoom.querySelectorAll('.scene')],next=document.getElementById('next'),root=document.documentElement,LAST=scenes.length-1;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,narrow=()=>innerWidth<761,{sin,cos,PI,hypot,abs,exp,sqrt,min,max}=Math;
/* 장면: 바탕과 점의 색은 palette.css와 같다 */
const T=[
{bg:'0a0b22',dust:'8389d6',lit:'fff0bd',add:1,rot:.035,tilt:.25,fade:0,s:1.25},
{bg:'15113d',dust:'8b7fe0',lit:'ffd27a',add:1,rot:.06,tilt:1.02,fade:0,s:1.12},
{bg:'07364f',dust:'9be0f0',lit:'ffe29a',add:.8,rot:.11,tilt:.32,fade:1,s:.98},
{bg:'1c6350',dust:'9ad9b4',lit:'fff3a8',add:.55,rot:.3,tilt:0,fade:.45,s:.88},
{bg:'eab5a6',dust:'9c3350',lit:'4a0632',add:0,rot:0,tilt:.12,fade:1,s:1.02},
{bg:'e6edf7',dust:'6f7fc0',lit:'a51f17',add:0,rot:0,tilt:0,fade:0,s:.98}];

/* 글과 자리. 장면 여섯이 같은 폭(STEP)을 쓰고, 단추와 글쇠와 주소는 모두 그 폭의 가운데에 선다 */
let want=0,cur=0,from=0,to=0,t=1,marked=-1,shown=-1,aim=null,idleUrl=0;
const topbar=document.querySelector('.head'),start=document.getElementById('start');
const step=()=>stage.clientHeight*.7,pinEnd=()=>zoom.offsetTop+zoom.offsetHeight-stage.clientHeight;
const stopOf=k=>zoom.offsetTop+(k?(k+.5)*step():0);
const at=()=>max(0,min(LAST,Math.floor((scrollY-zoom.offsetTop)/step())));
/* 셋으로 나눠 옮긴다: 자리 표시는 바로, 이름과 색은 중간에, 나머지 글은 점이 자리 잡은 뒤에 */
function mark(k){if(k===marked)return;marked=k;next.textContent=scenes[k].dataset.next;
  document.querySelectorAll('.rooms a:not(.aside)').forEach((a,i)=>{a.classList.toggle('seen',i+1<k);i+1===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')})}
function show(k){mark(k);if(k===shown)return;shown=k;root.classList.remove('k0','k1','k2','k3','k4','k5');root.classList.add('k'+k);
  scenes.forEach((s,i)=>{s.classList.toggle('on',i===k);s.classList.remove('settled')})}
const settle=()=>scenes[shown]?.classList.add('settled');
const glide=()=>still?'instant':'smooth';
const jump=k=>{aim=k;mark(k);scrollTo({top:stopOf(k),behavior:glide()})};
const toList=()=>{aim=null;start.scrollIntoView({behavior:glide()})};
const forward=()=>{const k=aim??at();k<LAST?jump(k+1):toList()};
const back=()=>{const k=aim??(scrollY>pinEnd()+2?LAST+1:at());jump(max(0,k-1))};
root.classList.add('live');next.hidden=false;next.onclick=forward;
/* 머리는 무대가 풀리면 무대와 함께 올라간다 */
function leave(){const over=scrollY-pinEnd(),gone=over>topbar.offsetHeight;root.classList.toggle('past',gone);topbar.style.transform=over>0&&!gone?`translateY(${-over}px)`:''}
/* 멈춘 장면을 주소에 적어 둔다. 방에 갔다가 뒤로 오면 같은 장면이다. 목록을 쌓지는 않는다 */
function remember(){const past=scrollY>pinEnd()+2,name=!past&&scenes[at()].dataset.name,old=decodeURIComponent(location.hash.slice(1));
  if(name){if(old!==name)history.replaceState(history.state,'','#'+name)}else if(scenes.some(s=>s.dataset.name===old))history.replaceState(history.state,'',location.pathname+location.search)}
const onScroll=()=>{want=at();if(want===aim)aim=null;leave();clearTimeout(idleUrl);idleUrl=setTimeout(remember,250)};
addEventListener('scroll',onScroll,{passive:true});
['wheel','touchstart'].forEach(n=>addEventListener(n,()=>aim=null,{passive:true}));
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.target.closest?.('input,textarea,select'))return;
  const space=e.key===' ';if(space&&e.target.closest?.('button,a,summary'))return;
  const down=e.key==='PageDown'||e.key==='ArrowDown'||space&&!e.shiftKey,up=e.key==='PageUp'||e.key==='ArrowUp'||space&&e.shiftKey;
  const dir=down&&scrollY<pinEnd()-2?forward:up&&scrollY<=start.offsetTop+2&&scrollY>0?back:null;if(!dir)return;e.preventDefault();if(!e.repeat)dir()   /* 누르고 있어도 한 장면씩 */});
const plain=()=>{root.classList.add('flat');const f=()=>{show(at());settle()};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);onScroll();f()};   // 점을 못 그리면 바탕색과 글만 바꾼다
scenes.forEach(s=>{s.dataset.name=s.id;s.removeAttribute('id')});   // 브라우저가 겹쳐 놓은 글로 스스로 내려가지 않게
const byHash=()=>{const k=scenes.findIndex(s=>s.dataset.name&&s.dataset.name===decodeURIComponent(location.hash.slice(1)));if(k>0)scrollTo({top:stopOf(k),behavior:'instant'})};addEventListener('hashchange',byHash);byHash();
onScroll();cur=from=to=want;show(cur);settle();
const gl=cv.getContext('webgl',{antialias:false,alpha:false});if(!gl)return plain();
let data;try{data=await(await fetch('/static/home.json')).json()}catch(e){return plain()}
const D=data.dots,LAND=data.land&&atob(data.land);

let sd=7;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*Math.log(1-R()))*cos(6.2832*R());
const L=D.length,N=L+(narrow()?15000:30000);
/* 모양 여섯 */
const nodes=[...Array(34)].map(()=>{const r=2.6*Math.cbrt(R()),a=6.283*R(),z=2*R()-1,q=sqrt(1-z*z);return{p:[r*q*cos(a),r*z*.72,r*q*sin(a)],tx:R()*2.4-1.2,tz:R()*2.4-1.2,s:.14+.24*R()*R()}});
/* 별 무리: 흩어진 별 사이에 작은 은하들 */
const far=()=>{if(R()<.3){return[G()*1.5,G()*.95,G()*1.1]}const n=nodes[R()*nodes.length|0],r=Math.pow(R(),.6),a=(R()*2|0)*PI+r*3.6+G()*.35,x=r*cos(a)*n.s,y=G()*.012,z=r*sin(a)*n.s,c=cos(n.tx),d=sin(n.tx),e=cos(n.tz),f=sin(n.tz),y1=y*c-z*d,z1=y*d+z*c;return[n.p[0]+x*e-y1*f,n.p[1]+x*f+y1*e,n.p[2]+z1]};
const gal=k=>{if(R()<.2){const r=abs(G())*.17;const a=6.283*R();return[r*cos(a),G()*.075,r*sin(a)]}const r=.12+1.45*Math.pow(R(),.72),arm=(R()*2|0)*PI+(R()<.25?PI/2:0),a=arm+Math.log(r/.1)*2.35+G()*.21/(.45+r*.6);return[r*cos(a)+G()*.02,G()*.035*(1.3-r*.5),r*sin(a)+G()*.02]};
const globe=()=>{const z=R()<.5?sin(((R()*11|0)-5)*PI/12):2*R()-1,a=R()<.4?(R()*18|0)*PI/9:2*PI*R(),q=sqrt(1-z*z);return[1.05*q*cos(a),1.05*z,1.05*q*sin(a)]};
const isLand=(la,lo)=>{const y=min(179,max(0,90-la|0)),x=((lo+180|0)+360)%360,i=y*360+x;return LAND.charCodeAt(i>>3)>>(7-i%8)&1};
const earth=lit=>{if(!LAND)return globe();for(let k=0;;k++){const z=2*R()-1,a=6.283*R(),la=Math.asin(z)*57.3,lo=a*57.3-180;if(!isLand(la,lo)&&(lit||R()<.955))continue;const q=sqrt(1-z*z),r=1.05+(lit?.012:0);return[-r*q*cos(a),r*z,r*q*sin(a)]}};
const dna=()=>{const u=(R()*2-1)*1.75,a=u*4.1,w=R(),st=R()<.5?0:2.45;if(w<.66){const g=.028;return tl([.47*cos(a+st)+G()*g,u+G()*g,.47*sin(a+st)+G()*g])}const v=Math.round(u*9)/9,b=v*4.1,m=R();return tl([.47*(cos(b)*(1-m)+cos(b+2.45)*m)+G()*.008,v+G()*.012,.47*(sin(b)*(1-m)+sin(b+2.45)*m)+G()*.008])},tl=p=>p;
const fo=(x,y,z)=>sin(10.5*x+2.1*sin(6*y+2*z)+1.1*sin(13*y))+sin(9.5*y+2.1*sin(5*z+6*x)+1.1*sin(12*x))+.7*sin(9*z+2*sin(5*x+4*y)),
fold=(x,y,z)=>{const h=.004,v=fo(x,y,z);return abs(v)/(hypot(fo(x+h,y,z)-v,fo(x,y+h,z)-v,fo(x,y,z+h)-v)/h+1.2)};/* 골까지의 거리 */
const sph=()=>{const z=2*R()-1,a=6.283*R(),q=sqrt(1-z*z);return[q*cos(a),z,q*sin(a)]};
const brain=lit=>{for(;;){const w=R();let[p,q,r]=sph();if(R()<.8){const u=sqrt(R())*.995,v=6.283*R();p=u*cos(v);q=u*sin(v);r=sqrt(1-u*u)}if(w<.7){let x=p*1.12,y=q*.8+.18,z=r*.72;if(y<-.12)y=-.12+(y+.12)*.35;x+=.05*q;if(abs(z)<.035)continue;const f=abs(fold(x,y,z));if(!lit&&f>.0085&&R()<.9)continue;const k=1+.035*min(f*14,1.2);return[x*k,y*k,z*k]}
if(w<.83){const s=R()<.2?-1:1,x=-.17+p*.62,y=-.28+q*.27-.12*p*p,z=s*.4+r*.27;if(abs(fold(x,y,z))> .008&&!lit&&R()<.88)continue;return[x,y,z]}
if(w<.96){const x=.68+p*.4,y=-.36+q*.27,z=r*.62;if(!lit&&sin(y*70+x*12)<.55&&R()<.93)continue;return[x,y,z]}
const t=R(),a=6.283*R(),d=.13-.03*t;return[.3+.13*t+d*cos(a),-.4-.62*t,d*sin(a)]}};
const F=[[-.2,-1.32],[-.2,-1.05],[-.25,-.9],[-.44,-.83],[-.6,-.78],[-.67,-.69],[-.67,-.6],[-.625,-.535],[-.655,-.49],[-.69,-.45],[-.645,-.405],[-.71,-.36],[-.685,-.285],[-.7,-.25],[-.8,-.235],[-.865,-.185],[-.83,-.1],[-.745,.05],[-.69,.15],[-.715,.23],[-.735,.36],[-.7,.58],[-.57,.8],[-.32,.98],[.02,1.05],[.38,.98],[.66,.74],[.79,.4],[.76,.05],[.64,-.23],[.53,-.45],[.52,-.75],[.63,-1.05],[.86,-1.32]],P=[];
for(let i=0;i<F.length-1;i++)for(let k=0;k<24;k++){const t=k/24,a=F[max(0,i-1)],b=F[i],c=F[i+1],d=F[min(F.length-1,i+2)];P.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}
const CL=[0];P.forEach((p,i)=>i&&CL.push(CL[i-1]+hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])));
const inside=(x,y)=>{let c=0;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!=(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
const head=lit=>{const w=R();if(!lit&&w<.42){const q=R()*CL[CL.length-1];let i=CL.findIndex(v=>v>=q);const p=P[i];if(p[1]<-.85&&R()<(-.85-p[1])*2.6)return head();const g=R()<.7?.007:.035;return[p[0]+abs(G())*g*(p[0]<.1?1:-1),p[1]+G()*g*.6,G()*.05]}
if(!lit&&w<.62)for(;;){const x=R()*1.8-.95,y=R()*2.4-1.32;if(inside(x,y)&&y>-1&&R()<.1+.9*(y+1.1)/2.2)return[x,y,G()*.18]}
const[a,b,c]=gal();const x=a*.41,y=c*.41*.72+b*.5;const t=-.42;return[.03+x*cos(t)-y*sin(t),.42+x*sin(t)+y*cos(t),b*.6]};
const make=[far,gal,earth,dna,brain,head];
/* 점의 자리는 쓸 때 만든다. 먼저 보이는 장면부터 */
const POS=[],BUF=[];
const spot=k=>{if(POS[k])return POS[k];const f=make[k],o=new Float32Array(N*3);for(let i=0;i<N;i++)o.set(f(i<L&&(D[i][0]===k||k===LAST)),i*3);const b=BUF[k]=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,o,gl.STATIC_DRAW);return POS[k]=o};
const M=new Float32Array(N*4);for(let i=0;i<N;i++){const d=i<L&&D[i];M.set([d?d[0]:-1,d?min(1,sqrt(d[1]/240)):R(),R(),R()],i*4)}   // 점 크기는 영상 길이(4시간이면 가장 크다)

/* 그리기 */
const U={},pr=gl.createProgram(),sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)};
sh(gl.VERTEX_SHADER,`attribute vec3 A,B;attribute vec4 M;uniform mat3 RA,RB;uniform vec2 res,ctr;uniform vec4 st;uniform vec2 sc,fd;uniform float t,dpr,unit,time,wide;uniform vec3 dA,dB,lA,lB;varying vec4 col;varying float L;
float on(float g,float s){return g<0.?0.:(s<.5?.5:(abs(g-s)<.5?1.:0.));}
void main(){
float g=st.y,o=M.w,sw=.5;   /* 은하는 가운데부터 감기고, DNA는 아래에서 자라고, 뇌는 앞에서 뒤로, 옆모습은 위에서 아래로 */
if(g>.5&&g<1.5){o=length(B.xz)/1.6;sw=1.2;}else if(g>1.5&&g<2.5){sw=.7;}else if(g>2.5&&g<3.5){o=(B.y+1.8)/3.6;sw=.35;}else if(g>3.5&&g<4.5){o=(B.x+1.2)/2.4;sw=.22;}else if(g>4.5){o=(1.2-B.y)/2.5;sw=.18;}
o=mix(M.w,clamp(o,0.,1.),.75);float e=clamp(t*1.55-o*.55,0.,1.);e=e*e*e*(e*(e*6.-15.)+10.);vec3 a=RA*A*sc.x,b=RB*B*sc.y;float w=sin(e*3.14159);float an=w*sw*(.7+M.z*.6);vec3 p=mix(a*(1.+1.5*e),b,e);p.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*p.xz;p*=1.+w*.16*(M.z-.3);
float cam=4.6,k=cam/(cam-p.z);vec2 q=ctr+p.xy*k*unit;gl_Position=vec4(q/res*2.-1.,0.,1.);if(cam-p.z<.5)gl_Position=vec4(9.);
L=mix(on(M.x,st.x),on(M.x,st.y),e);float dust=step(M.x,-.5);float f=mix(mix(1.,smoothstep(-.35,.55,a.z),fd.x),mix(1.,smoothstep(-.35,.55,b.z),fd.y),e);
float tw=.82+.18*sin(time*(1.+M.z*2.)+M.w*40.);float u=unit/330.;gl_PointSize=dpr*k*mix(1.1+.9*M.z,(3.2+M.y*M.y*8.5)*2.1*max(.72,u)*(M.x>3.5&&M.x<4.5?.85:1.),L);
col=vec4(mix(mix(dA,dB,e),mix(lA,lB,e),L),mix(mix(.6,.8,dust)*(.55+.45*M.z),tw,L)*f);vec2 v=q/res;col.a*=wide>.5?mix(.1,1.,max(smoothstep(.36,.52,v.x),smoothstep(.8,.95,v.y))):mix(.1,1.,smoothstep(.45,.57,v.y));col.a*=1.-.92*smoothstep(.875,.925,v.y);}`);
sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec4 col;varying float L;uniform float add;void main(){float d=length(gl_PointCoord-.5)*2.;float core=1.-smoothstep(.38,.48,d),halo=(1.-smoothstep(.2,1.,d));halo*=halo*mix(.14,.42,add);float a=col.a*mix(1.-smoothstep(.7,1.,d),max(core,halo),smoothstep(0.,.35,L));gl_FragColor=vec4(col.rgb*a,a*(1.-add*.85));}`);
gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return plain();gl.useProgram(pr);
const loc=n=>{const l=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(l);return l},A=loc('A'),B=loc('B'),lm=loc('M'),mb=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,mb);gl.bufferData(gl.ARRAY_BUFFER,M,gl.STATIC_DRAW);gl.vertexAttribPointer(lm,4,gl.FLOAT,false,0,0);
const bind=()=>{spot(from);spot(to);gl.bindBuffer(gl.ARRAY_BUFFER,BUF[from]);gl.vertexAttribPointer(A,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,BUF[to]);gl.vertexAttribPointer(B,3,gl.FLOAT,false,0,0)};
'RA RB res ctr st sc fd t dpr unit time wide dA dB lA lB add'.split(' ').forEach(n=>U[n]=gl.getUniformLocation(pr,n));gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
const rgb=h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
let W,H,dpr,unit,ctr,clock=0,last=0,intro=still?1:0,mx=0,my=0,sx=0,sy=0,seen=true;
function size(){dpr=min(2,devicePixelRatio||1);W=cv.width=stage.clientWidth*dpr;H=cv.height=stage.clientHeight*dpr;const m=narrow();unit=m?min(W*.40,H*.2):min(W*.265,H*.37);ctr=m?[W*.5,H*.7]:[W*.695,H*.49];gl.viewport(0,0,W,H);draw()}
const mid=k=>k===0&&!narrow()?[W*.66,H*.49]:ctr;
function rot(k){const s=T[k];let y=clock*s.rot+sx*.22,x=s.tilt+sy*.12,z=0;if(k==2)y=2.42+sin(clock*.13)*.45+sx*.3;if(k==3)z=-.42;if(k==4)y=.42+sin(clock*.25)*.22+sx*.3;if(k==5){y=sin(clock*.22)*.12+sx*.2}
const a=cos(y),b=sin(y),c=cos(x),d=sin(x),e=cos(z),f=sin(z);/* Rz*Rx*Ry, 열 우선 */const m=[[a,0,b],[d*b,c,-d*a],[-c*b,d,c*a]];const r=[m[0].map((v,i)=>e*v-f*m[1][i]),m[0].map((v,i)=>f*v+e*m[1][i]),m[2]];return[r[0][0],r[1][0],r[2][0],r[0][1],r[1][1],r[2][1],r[0][2],r[1][2],r[2][2]]}
function draw(){const a=T[from],b=T[to],e=t*t*(3-2*t),g=.82+.18*(1-Math.pow(1-intro,4));gl.clearColor(...mix(rgb(a.bg),rgb(b.bg),e),1);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniformMatrix3fv(U.RA,false,rot(from));gl.uniformMatrix3fv(U.RB,false,rot(to));gl.uniform2f(U.res,W,H);gl.uniform2fv(U.ctr,mix(mid(from),mid(to),e));gl.uniform4f(U.st,from,to,0,0);gl.uniform2f(U.sc,a.s*g,b.s*(from===to?g:1));gl.uniform2f(U.fd,a.fade,b.fade);gl.uniform1f(U.t,t);gl.uniform1f(U.dpr,dpr);gl.uniform1f(U.unit,unit);gl.uniform1f(U.time,clock);gl.uniform1f(U.wide,narrow()?0:1);
  [['dA',a.dust],['dB',b.dust],['lA',a.lit],['lB',b.lit]].forEach(([n,c])=>gl.uniform3fv(U[n],rgb(c)));gl.uniform1f(U.add,a.add+(b.add-a.add)*e);gl.drawArrays(gl.POINTS,0,N)}
function begin(){from=cur;to=cur=want;t=0;hit=-1;tip.style.opacity=0;shown=-1;scenes.forEach(s=>s.classList.remove('on','settled'));mark(cur);bind()}
/* 빨리 내리면 지금 모이는 것을 서둘러 끝내고, 마지막에 멈춘 장면으로 바로 간다 */
function frame(now){requestAnimationFrame(frame);const dt=min(.1,(now-last)/1000);last=now;if(!seen&&t===1&&want===cur)return;
  if(t===1&&want!==cur)begin();
  if(t<1){t=still?1:min(1,t+dt/(want===cur?1.25:.5));if(want===cur){if(t>=.5)show(cur);if(t>=.88)settle()}}
  else if(want===cur&&shown!==cur){show(cur);settle()}
  if(!still){clock+=dt;if(intro<1)intro=min(1,intro+dt/2.2)}sx+=(mx-sx)*.05;sy+=(my-sy)*.05;draw()}

/* 점 고르기: 점을 누르면 그 영상, 빈 곳을 누르면 다음 장면 */
let hit=-1;
function pick(x,y){if(t<1)return-1;const m=rot(cur),s=T[cur].s,c=mid(cur),p=POS[cur];let best=-1,bd=13*13;for(let i=0;i<L;i++){if(cur&&D[i][0]!==cur)continue;const a=p[i*3],b=p[i*3+1],d=p[i*3+2],X=(m[0]*a+m[3]*b+m[6]*d)*s,Y=(m[1]*a+m[4]*b+m[7]*d)*s,Z=(m[2]*a+m[5]*b+m[8]*d)*s;if(T[cur].fade>.4&&Z<.05)continue;const k=4.6/(4.6-Z),dx=(c[0]+X*k*unit)/dpr-x,dy=(H-c[1]-Y*k*unit)/dpr-y,q=dx*dx+dy*dy;if(q<bd){bd=q;best=i}}return best}
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
let tick=0;stage.addEventListener('pointermove',e=>{mx=still?0:e.clientX/innerWidth*2-1;my=still?0:e.clientY/innerHeight*2-1;if(e.pointerType!=='mouse'||e.timeStamp-tick<40)return;tick=e.timeStamp;hit=e.target===cv?pick(...xy(e)):-1;tip.style.opacity=hit<0?0:1;if(hit<0)return;tip.textContent=D[hit][3];tip.style.left=min(innerWidth-340,e.clientX+16)+'px';tip.style.top=min(innerHeight-90,e.clientY+16)+'px'});
stage.addEventListener('pointerleave',()=>{hit=-1;tip.style.opacity=0});
cv.addEventListener('click',e=>{const h=e.pointerType==='touch'?-1:pick(...xy(e));h<0?forward():location.href='/v/'+D[h][2]+'/'});
cv.addEventListener('webglcontextlost',plain);
bind();size();new ResizeObserver(()=>{onScroll();size()}).observe(stage);new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(stage);
root.classList.add('drawn');requestAnimationFrame(frame);
let k=0;const idle=()=>{while(k<=LAST&&POS[k])k++;if(k<=LAST){spot(k);if(t===1)bind();setTimeout(idle,60)}};setTimeout(idle,still?0:2400);
})();
