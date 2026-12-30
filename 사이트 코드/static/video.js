(()=>{
const NEW=document.documentElement.classList.contains('js'); // 새 틀(방의 색)인가
const art=document.querySelector('[data-video]'); if(!art) return;
const id=art.dataset.video, frame=document.getElementById('player'), citeP=document.getElementById('cite');
const asked=new URLSearchParams(location.search).get('t'),start=+asked||0,came=asked!==null&&start>=0; // ?t=0도 때를 주고 온 것이다
let player=null, ready=false, failed=false;
const tm=s=>{const h=s/3600|0,m=s%3600/60|0,x=s%60;return [h&&h+'시간',m&&m+'분',(x||!(h||m))&&x+'초'].filter(Boolean).join(' ')};
const clock=s=>{const h=s/3600|0,m=s%3600/60|0,x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x};
const cite=s=>art.dataset.head+(s?tm(s)+', https://youtu.be/'+id+'?t='+s:'https://youtu.be/'+id);
const link=s=>{document.getElementById('yt').href='https://youtu.be/'+id+(s?'?t='+s:'')};
if(came){const a=document.getElementById('arrive');a.textContent=(start?tm(start)+'부터':'처음부터')+' 시작한다';a.hidden=false;frame.src+='&start='+start;citeP.textContent=cite(start);link(start)}
const tag=document.createElement('script');tag.src='https://www.youtube.com/iframe_api';document.head.append(tag);
window.onYouTubeIframeAPIReady=()=>{player=new YT.Player('player',{events:{onReady:()=>ready=true,onError:()=>{ready=false;failed=true}}})};
// 도착한 때나 누른 때가 들어 있는 대목을 표시하고, 접힌 글이면 펼친다
const mark=(s,open)=>{let hit=null;document.querySelectorAll('ol.times .t').forEach(b=>{const li=b.closest('li');li.classList.remove('now');if(!b.closest('.said')&&+b.dataset.t<=s)hit=li});
  const said=document.querySelector(`.said .t[data-t="${s}"]`);if(said)hit=said.closest('li'); // 방에서 고른 말로 왔으면 그 말을
  document.querySelectorAll('.beads button').forEach((b,i,all)=>b.classList.toggle('now',+b.dataset.t<=s&&(i+1===all.length||+all[i+1].dataset.t>s)));
  document.querySelectorAll('.cut').forEach((b,i,all)=>b.classList.toggle('now',+b.dataset.cut<=s&&(i+1===all.length||+all[i+1].dataset.cut>s)));
  if(hit){hit.classList.add('now');const d=hit.querySelector('details');if(d&&open)d.open=true}};
if(came){mark(start,true);if(NEW&&document.querySelector('.parts')){const f=document.querySelector('.parts details'),n=document.querySelector('.parts li.now details');if(f&&n&&f!==n)f.open=false}}
const un=document.getElementById('unfold');
if(un)un.onclick=()=>{const all=[...document.querySelectorAll('.parts details')],open=all.some(d=>!d.open);all.forEach(d=>d.open=open);un.textContent=open?'모두 접기':'모두 펼치기'};
function go(s){mark(s,true);document.getElementById('arrive')&&(document.getElementById('arrive').hidden=true);citeP.textContent=cite(s);link(s);
  if(ready&&player.seekTo){player.seekTo(s,true);player.playVideo();frame.scrollIntoView({behavior:'smooth',block:'nearest'})}
  else if(NEW&&!failed)frame.src='https://www.youtube-nocookie.com/embed/'+id+'?enablejsapi=1&autoplay=1&start='+s; // 아직 준비 전이면 밖으로 내보내지 않는다
  else window.open('https://youtu.be/'+id+'?t='+s,'_blank','noopener')}
// 시간 그림: 누르면 그때로, 말을 고르면 그 말의 점만 밝게, 보는 동안 지금 자리를 따라간다
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const n=b.dataset.pick;document.querySelectorAll('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x===b));document.querySelectorAll('.idea').forEach(d=>d.classList.toggle('on',d.dataset.idea===n));document.querySelectorAll('.dot').forEach(d=>d.classList.toggle('on',d.dataset.word===n))});
const ties=document.querySelector('.ties');if(ties)ties.addEventListener('toggle',()=>dispatchEvent(new Event('resize'))); // 펼 때 폭을 다시 잰다
const pic=document.querySelector('.pic-time');
if(pic){const svg=pic.querySelector('svg'),sec=+pic.dataset.sec,head=pic.querySelector('.playhead'),W=svg.viewBox.baseVal.width,step=sec/(W/10);
  const at=e=>{const r=svg.getBoundingClientRect(),b=Math.min(W/10-1,Math.max(0,(e.clientX-r.left)/r.width*W/10|0)),t=b*step;const cut=[...pic.querySelectorAll('.cut')].map(c=>+c.dataset.cut).find(c=>c>=t&&c<t+step);return cut??Math.floor(t)};
  const line=s=>{head.removeAttribute('hidden');head.setAttribute('transform',`translate(${Math.min(W,s/sec*W)},0)`)};
  svg.addEventListener('click',e=>{const s=at(e);go(s);line(s)});svg.addEventListener('pointermove',e=>{const c=clock(at(e));if(pic.dataset.at!==c){pic.dataset.at=c;svg.querySelector('title').textContent=c+'부터 보기'}});
  if(came)line(start);
  setInterval(()=>{if(ready&&player.getPlayerState&&player.getPlayerState()===1){const s=player.getCurrentTime();line(s);mark(s,false)}},1000)}
// 모르는 말: 누른 문단 바로 아래에 뜻을 펴고, 닫으면 누른 말로 돌아온다
const words=document.getElementById('words');
if(words){let on=null,note=null;
  const shut=back=>{if(!on)return;note.remove();on.setAttribute('aria-expanded','false');if(back)on.focus({preventScroll:true});on=note=null};
  document.querySelectorAll('.w').forEach(b=>b.setAttribute('aria-expanded','false'));
  document.addEventListener('click',e=>{const b=e.target.closest('.w');
    if(b){const same=b===on;shut(false);if(same)return;
      const from=[...words.children].find(x=>x.dataset.of===b.dataset.w);note=document.createElement('div');note.className='gloss';note.setAttribute('role','status');
      const w=document.createElement('b');w.textContent=b.dataset.w+': ';note.append(w,...[...from.querySelector('dd').childNodes].map(n=>n.cloneNode(true)));
      const x=document.createElement('button');x.type='button';x.textContent='닫기';x.onclick=()=>shut(true);note.append(x);b.closest('p').after(note);b.setAttribute('aria-expanded','true');on=b;return}
    // 뜻에서 다른 페이지로 갔다가 뒤로 오면 읽던 토막이 열려 있게
    if(e.target.closest('.gloss a')){const t=e.target.closest('li').querySelector('.t').dataset.t,u=new URL(location);u.searchParams.set('t',t);history.replaceState(history.state,'',u)}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')shut(true)})}
function copy(text,btn){const done=()=>{const o=btn.textContent;btn.textContent='복사됨';setTimeout(()=>btn.textContent=o,1200)};
  const old=()=>{const a=document.createElement('textarea');a.value=text;document.body.append(a);a.select();document.execCommand('copy');a.remove();done()};
  navigator.clipboard?navigator.clipboard.writeText(text).then(done,old):old()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-t]'),c=e.target.closest('[data-c]');
  if(t)go(+t.dataset.t);
  if(c){citeP.textContent=cite(+c.dataset.c);copy(cite(+c.dataset.c),c)}
  if(e.target.id==='copy')copy(citeP.textContent,e.target)});

const box=document.getElementById('graph'); if(!box) return;
const COLORS=NEW?{우주:'#15113d',지구:'#07364f',생명:'#1c6350',뇌:'#eab5a6',의식:'#e6edf7'}:{우주:'#4a3fb5',지구:'#38a3d8',생명:'#14693f',뇌:'#ee6a8c',의식:'#a86400'};
const NS='http://www.w3.org/2000/svg';
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p&&p.append(e);return e};
fetch('data.json').then(r=>r.json()).then(d=>{
  if(!d.things.length)return;
  let picked=NEW?d.things.reduce((a,b)=>b[4]>a[4]?b:a)[0]:null; // 새 틀은 가장 많이 나온 개념을 펴 놓는다
  const draw=()=>{
    const n=d.things.length, row=46, W=Math.min(box.clientWidth||600,760), H=n*row+10, x=110;
    box.textContent='';
    const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:'group','aria-label':'이 영상에 나온 개념'},box);
    const pos=Object.fromEntries(d.things.map((t,i)=>[t[0],i*row+28]));
    const max=Math.max(...d.things.map(t=>t[4])), paths=[];
    for(const [a,b,,,sure] of d.ties){
      const y1=pos[a],y2=pos[b],bulge=Math.min(W-x-20,28+Math.abs(y2-y1)*.75);
      paths.push([el('path',{d:`M${x} ${y1}C${x+bulge} ${y1} ${x+bulge} ${y2} ${x} ${y2}`,'stroke-width':sure?3:1,class:sure?'sure':''},svg),a,b])}
    const nodes={};
    for(const [tid,name,stage,,count] of d.things){
      const g=el('g',{class:'node',tabindex:0,role:'button','aria-label':`${name}, ${count}번`},svg);
      el('rect',{x:0,y:pos[tid]-20,width:x+20,height:40,fill:'transparent'},g);
      el('text',{x:x-22,y:pos[tid]+5,'text-anchor':'end'},g).textContent=name;
      el('circle',{cx:x,cy:pos[tid],r:5+11*Math.sqrt(count/max),fill:COLORS[stage]},g);
      nodes[tid]=g;
      const pick=()=>{picked=picked===tid?null:tid;show()};
      g.addEventListener('click',pick);
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}})}
    const show=()=>{
      const near=new Set([picked]);
      for(const [p,a,b] of paths){const on=!picked||a===picked||b===picked;p.classList.toggle('off',!on);if(picked&&on)near.add(a).add(b)}
      for(const k in nodes){nodes[k].classList.toggle('on',k===picked);nodes[k].classList.toggle('off',!!picked&&!near.has(k))}
      const out=document.getElementById('picked');out.textContent='';
      if(!picked)return;
      const t=d.things.find(x=>x[0]===picked), h=document.createElement('p');h.textContent=`「${t[1]}」이 나온 때 `;
      const a=document.createElement('a');a.href='/c/'+encodeURIComponent(t[1])+'/';a.textContent='다른 영상에서 보기';h.append(a);out.append(h);
      let last=-60;
      for(const m of d.marks)if(m[2]===picked&&m[0]-last>=30){last=m[0];const b=document.createElement('button');b.className='t';b.dataset.t=m[0];b.textContent=clock(m[0]);out.append(b)}};
    show()};
  draw();let w=box.clientWidth;addEventListener('resize',()=>{if(box.clientWidth!==w){w=box.clientWidth;draw()}})});
})();
