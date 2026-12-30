/* 자료실의 책꽂이. 책 한 권이 영상 한 편이나 여러 편짜리 한 질이다.
   앞쪽은 셈만 하는 함수라 시험에서도 부르고, 뒤쪽이 화면에 그린다. 보이는 자리의 책만 그린다. */
(root=>{
const ROOMS=['우주','지구','생명','뇌','의식'];
const KINDS=['강의','방송과 출연','책 소개','박자세 채널','짧은 영상','그 밖'];
const KIND_OF={'박자세 강의':0,'강연':0,'모임 발표':0,'학습 답사':0,'방송':1,'재방송':1,'유튜브 출연':1,'인터뷰':1,'팟캐스트':1,'라디오':1,'책 소개':2,'박자세 채널 영상':3,'영상 묶음':3,'짧은 영상 묶음':4};
/* 방을 정하지 못한 칸. 이름, 색, 링크는 src/shelf.py의 LEFT 한 곳에서 정해 화면에 실어 보낸다 */
const page=root.document&&root.document.getElementById('left'),LEFT=page?JSON.parse(page.textContent):{name:'none',part:'none',href:'',say:'',colors:['#0a0b22','#f3f1ff','#8389d6','#fff0bd']};
const OWN=['책','학위 논문','논문','특허','기고'];   // 직접 쓴 것
const SHELVES=[...ROOMS.map((name,i)=>({key:name,name,k:i+1})),{key:'own',name:'직접 쓴 책과 글',k:0},{key:'none',name:LEFT.name,href:LEFT.href,colors:LEFT.colors,k:0},{key:'text',name:'영상이 없는 기록',k:0}];
const kindOf=t=>KIND_OF[t]??5;

/* 두께는 셋, 키는 둘이다. 두께는 길이(1시간 안, 10시간 안, 그보다 긴 것), 키는 영상과 글을 가른다. 해는 책등 아래에 적는다 */
const thick=sec=>sec<3600?48:sec<=36000?60:76,VIDEO=312,TEXT=264;

/* 한 칸 안에서 책을 묶는 이름표. 되풀이되는 두 강좌가 먼저, 다음은 종류 차례. 회와 강은 묶음 번호(own-137-17-04)에서 읽는다 */
const COURSES={137:'137억 년 우주의 진화',nb:'특별한 뇌과학'};
function course(id){const m=/^own-(137|nb)-(\d+)(?:-(\d+|x))?/.exec(id||'');return m&&{name:COURSES[m[1]],order:m[1]==='137'?0:1,no:+m[2],sub:+m[3]||0}}
/* 묶음 번호가 없어도 박자세 강의의 제목에 강좌와 회가 적혀 있으면 그 자리에 꽂는다 */
function named(t,type){const m=type==='박자세 강의'&&/(?:^|\s)제?\s*(\d+)\s*회\s*(137억|특별한\s*뇌)/.exec(t);if(!m)return null;const n=m[2]==='137억',k=/(\d+)\s*강/.exec(t.slice(m.index+m[0].length));return{name:COURSES[n?137:'nb'],order:n?0:1,no:+m[1],sub:k?+k[1]:0}}
const group=b=>{if(b.text)return b.type;return b.course?b.course.name:b.kind?KINDS[b.kind]:'다른 강의'};
const order=b=>b.text?rank(b):b.course?b.course.order:2+b.kind;

/* 고른 영상과 글을 칸마다 꽂을 책으로 바꾼다. 같은 묶음의 영상은 방마다 한 질이고, 찾는 동안에는 한 편씩 푼다 */
function books(videos,works,{covers=[],loose=false,timed=new Map(),whole=new Map(),last=2026}={}){
  const out=new Map(SHELVES.map(s=>[s.key,{...s,books:[],videos:0}])),face=new Map(covers.map((c,i)=>[c.id,{...c,i}])),sets=new Map;
  for(const v of videos){const s=out.get(ROOMS.includes(v[3])?v[3]:'none');s.videos++;
    const c=face.get(v[0]);
    if(!c&&!loose&&v[6]){const key=s.key+'|'+v[6];if(!sets.has(key))sets.set(key,[s,[]]);sets.get(key)[1].push(v);continue}
    s.books.push(single(v,c,timed,last))}
  for(const[s,list]of sets.values()){if(list.length===1){s.books.push(single(list[0],null,timed,last));continue}
    const v=list[0],sec=list.reduce((n,x)=>n+x[13],0),year=list.reduce((y,x)=>x[7]>y?x[7]:y,'');
    s.books.push({id:v[6],n:list.length,all:whole.get(v[6])||list.length,href:`/w/${v[6]}/`,title:v[11],full:v[11],kind:kindOf(v[10]),type:v[10],from:v[2],year,sec,owner:v[5],course:course(v[6]),w:thick(sec),h:VIDEO})}
  for(const r of works){const own=r[6]==='직접'&&OWN.includes(r[1]),s=out.get(own?'own':'text');
    s.books.push({id:r[0],text:true,href:r[7],title:r[2],full:r[2],kind:-1,type:r[1],from:r[3],year:r[4],sec:0,owner:r[6],w:own&&r[1]==='책'?60:48,h:own&&r[1]==='책'?VIDEO:TEXT,link:r[12]})}
  const by=(a,b)=>(a.cover?a.cover.i:99)-(b.cover?b.cover.i:99)||order(a)-order(b)||(group(a)<group(b)?-1:group(a)>group(b)?1:0)
    ||(a.course&&b.course?b.course.no-a.course.no||(a.course.sub||99)-(b.course.sub||99):0)||(b.year>a.year?1:b.year<a.year?-1:0)||b.sec-a.sec||(a.id<b.id?-1:1);
  for(const s of out.values()){s.books.sort(by);for(const b of s.books)b.group=b.cover?'':group(b)}
  return[...out.values()].filter(s=>s.books.length)}
const rank=b=>{const i=OWN.indexOf(b.type);return i<0?9:i};
const single=(v,cover,timed,last)=>({id:v[0],n:1,all:1,at:timed.get(v[0]),href:`/v/${v[0]}/`+(timed.has(v[0])?`?t=${timed.get(v[0])}`:''),title:cover?cover.title:v[14]||v[1],full:v[1],kind:kindOf(v[10]),type:v[10],from:v[2],year:v[7],sec:v[13],owner:v[5],set:v[6]?v[11]:'',cover,course:cover?null:course(v[6])||(v[6]?null:named(v[14]||v[1],v[10])),w:thick(v[13]),h:VIDEO});

/* 자리: 한 줄로 길게(wrap=0) 또는 너비에 맞춰 여러 줄로 */
const LABEL=30;   // 이름표가 앉는 높이
function layout(list,{wrap=0,face=[236,344],gap=2,row=400,k=1}={}){
  let x=0,y=0,right=0,now='',from=0,label=0;const signs=[],at=list.map((b,i)=>{const w=b.cover?face[0]:b.w,h=b.cover?face[1]:Math.round(b.h*k),room=w+(b.cover?10:gap),fresh=(b.group||'')!==now;
    if(fresh){if(i)x=Math.max(x+(now?24:14),now&&label?from+label+16:0);now=b.group||'';label=[...now].length*15+44}
    if(wrap&&x&&x+(fresh&&now?Math.max(w,label):w)>wrap){x=0;y+=row;if(!fresh)label=0}   // 다음 줄에는 이름표가 없으니 자리를 비우지 않는다
    if(fresh&&now){from=x;signs.push({x,y,i,name:now})}
    const p={x,y,w,h};x+=room;right=Math.max(right,x,now&&label?from+label:0);return p});
  signs.forEach((s,i)=>s.n=(signs[i+1]?signs[i+1].i:list.length)-s.i);
  return{at,signs,width:right,height:y+row,row}}

/* 책등의 글: 한글과 세 자리까지의 수, 느낌표는 바로 세우고, 긴 수와 영문은 눕힌다.
   본문 글꼴은 세로로 세우면 한 글자가 1.45칸을 차지해 벌어진다. 그래서 바로 선 한글만 당기고, 눕힌 글자는 당기지 않는다(함께 당기면 겹친다).
   H2O나 Fe2+처럼 영문과 수가 붙은 말, 1~5처럼 이어진 수는 한 덩어리로 눕힌다 */
const tidy=t=>t.replace(/["“”'‘’「」『』<>《》〈〉]/g,'').replace(/[,;]\s*/g,' ').replace(/\s*[|│｜ㅣ/_]+\s*/g,' ').replace(/\s*\((?:강 번호|회 번호|\d{4}|\d+\s*시간)[^)]*\)/g,'').replace(/\.(?:avi|mp4)\b/gi,'').replace(/([가-힣])\.(?=\s|$)/g,'$1').replace(/^(\d+)[.\-]\s*/,'$1 ').replace(/\.{2,}|…/g,' ').replace(/\s+/g,' ').trim()||t;
const pieces=t=>(t.match(/[가-힣ㄱ-ㅎ一-鿿]+|[\d+~.\-]*[A-Za-z][A-Za-z\d+~.\-]*|\d+(?:[.,~\-]\d+)*|[!?]+|\s+|[^가-힣ㄱ-ㅎ一-鿿\d!?\s]+/g)||[]).map(p=>[p,/^[가-힣ㄱ-ㅎ一-鿿]/.test(p)?'up':/^\d{1,3}$/.test(p)||/^[!?]{1,2}$/.test(p)?'one':'']);

/* 강좌 책은 이름표와 머리 칸이 이름과 회를 말하므로 책등에는 강과 남은 제목만 적는다 */
const short=b=>{const t=tidy(b.title);if(!b.course)return t;const rest=b.n>1?'':t.replace(/제?\s*\d+\s*(?:회|기|차)(?:\s*\d{4}\s*년[\s\d월일]*)?/g,' ').replace(/137억\s*년(?:의|\s)*\s*우주(?:의|와)?\s*(?:진화|생명)?|특별한\s*뇌\s*과학/g,' ').replace(/(?:^|\s)\d+\s*강/g,' ').replace(/\s+/g,' ').replace(/특뇌/g,' ').replace(/^(?!\s*\d+\s*부)[\s\d.~:·-]*(?:년(?=\s))?[\s.~:·-]*/,'').trim();
  return[b.course.sub?b.course.sub+'강':b.n>1?'강의 모음':'',rest].filter(Boolean).join(' ')||t};
/* 길이는 한글 한 글자를 1로 센다. 낱말 단위로 줄을 나누고, 자리가 모자라면 …로 줄인다 */
const span=t=>pieces(t).reduce((n,[x,how])=>n+(how==='up'?[...x].length+.2:how==='one'?1.15:/^\s/.test(x)?.32:[...x].length*.6+.1),0);
function fit(text,room,most){const lines=[''];let full=true;
  for(const w of text.split(' ')){const now=lines[lines.length-1],next=now?now+' '+w:w;
    if(span(next)<=room){lines[lines.length-1]=next;continue}
    if(lines.length<most&&now&&span(w)<=room){lines.push(w);continue}
    let part=now?now+' ':'';const c=[...w];while(c.length&&span(part+c[0])<=room)part+=c.shift();lines[lines.length-1]=part.trimEnd();
    while(c.length&&lines.length<most){let more='';while(c.length&&span(more+c[0])<=room)more+=c.shift();if(!more)break;lines.push(more)}
    if(c.length){full=false;break}}
  if(!full){let end=[...lines[lines.length-1]];while(end.length>1&&span(end.join('')+'…')>room)end.pop();lines[lines.length-1]=end.join('').replace(/[\s(\[\-~:·]+$/,'')+'…'}
  return lines}

const long=sec=>{const m=Math.round(sec/60),h=m/60|0;return!sec?'길이 모름':m<1?'1분 안':h?`${h.toLocaleString()}시간${m%60?` ${m%60}분`:''}`:`${m}분`};
const clock=s=>{const h=s/3600|0,m=s%3600/60|0,x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
function about(b,shelf){const other=b.owner==='남'?'다른 사람이 만든 것':b.owner==='추천'?'추천 도서 목록':'';
  if(b.text)return[[b.type,b.from,b.year||'날짜 모름',other].filter(Boolean).join(', '),b.href?({근거:'근거 보기',찾기:'도서관에서 찾기'}[b.link]||'원본 보기'):'링크 없음'];
  if(b.n>1)return[`${b.type}, ${b.from}, ${b.year}년`+(other?', '+other:''),(b.all>b.n?`모두 ${b.all}편짜리에서 ${shelf.k?`${shelf.name}에 드는`:LEFT.part} ${b.n}편, `:`${b.n}편 한 질, `)+`합쳐서 ${long(b.sec)}`];
  return[[b.type,b.from,b.year&&b.year+'년',long(b.sec),other].filter(Boolean).join(', '),b.at!=null?`${clock(b.at)}부터 함께 나옴`:b.cover&&b.cover.why?b.cover.why:b.set?`묶음: ${b.set}`:'']}

/* 색: 방마다 자기 색에서 여섯을 만든다. 글자색은 더 잘 보이는 쪽을 고른다 */
const PAL=[['#0a0b22','#f3f1ff','#8389d6','#fff0bd'],['#15113d','#f6f0ff','#8b7fe0','#ffd27a'],['#07364f','#ecfaff','#9be0f0','#ffe29a'],['#1c6350','#f2fff4','#9ad9b4','#fff3a8'],['#eab5a6','#3d0c22','#9c3350','#4a0632'],['#e6edf7','#16184a','#6f7fc0','#a51f17']];
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),hex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const p=rgb(a),q=rgb(b);return hex(p.map((v,i)=>v+(q[i]-v)*t))};
const lum=h=>{const[r,g,b]=rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
/* 책등의 색: 방의 색에서 고른 진한 것과 밝은 것, 그리고 책 소개에만 쓰는 노랑이나 붉은색 하나. 차례는 KINDS와 같다 */
const SPINE=[['#e8dfc8','#5a4f9a','#e0b456','#2f5f7f','#b9b6da','#6d4a5e'],['#4b3fae','#e4defa','#e9b44c','#2f6f9f','#8a4f9e','#c9c4b4'],['#17648a','#d5edf4','#e8b94f','#1f7a6c','#3f5a9c','#c6cbbd'],['#1f7050','#ddf0de','#e6c655','#4f6b25','#1d6b78','#cdc9ae'],['#a23a52','#f6d9cd','#e9a94f','#8c4a2f','#7a3f78','#d4bfb6'],['#3f519f','#e3e9f7','#b23a30','#2c6f86','#6a4f9c','#c3c5d2'],['#85355a','#f2d8d0','#dca65a','#6d4a86','#8f4b3c','#cbbab4']];
const read=x=>['#ffffff','#fff7e6','#0a0b22','#1b1026'].sort((p,q)=>contrast(x,q)-contrast(x,p))[0];
function tints(k,own){return SPINE[own&&own[0]==='#4b1a33'?6:k].map(x=>[x,read(x)])}

/* 칸이 자기 색을 따로 가지면 그 색을 입힌다 */
const dye=(e,c)=>{if(c)['--sb','--si','--sd','--sl'].forEach((n,i)=>e.style.setProperty(n,c[i]));return e};
const pure={LEFT,dye,ROOMS,KINDS,SHELVES,PAL,books,layout,tidy,short,course,fit,span,pieces,thick,about,long,clock,tints,contrast,kindOf};
root.Shelf=pure;
if(typeof module!=='undefined'){module.exports=pure;return}

/* ---- 화면 ---- */
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const phone=()=>innerWidth<761,calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let host,card,drawn=[],env,watch,last=null,touch=false;
const faces=new Map;

/* 뽑아 본 책: 마우스나 글쇠로 가리키면 옆에, 손가락으로 누르면 아래에 */
function show(b,shelf,node,docked){const[one,two]=about(b,shelf);card.replaceChildren(el('b','',b.full),el('span','',one),...(two?[el('span','two',two)]:[]));card.classList.toggle('dock',!!docked);
  if(docked){const row=el('p','act');if(b.href){const a=el('a','',b.n>1?'이 묶음 열기':'열기');a.href=b.href;row.append(a)}const x=el('button','','닫기');x.type='button';x.onclick=()=>{hide();node.focus({preventScroll:true})};row.append(x);card.append(row);card.removeAttribute('style')}
  card.hidden=false;card.setAttribute('aria-hidden',docked?'false':'true');
  if(!docked){const r=node.getBoundingClientRect(),w=card.offsetWidth,h=card.offsetHeight;let x=r.right+10;if(x+w>innerWidth-10)x=r.left-w-10;x=Math.max(10,Math.min(innerWidth-w-10,x));card.style.left=x+'px';card.style.top=Math.max(10,Math.min(innerHeight-h-10,r.top+6))+'px'}
  if(last&&last!==node)last.classList.remove('out');last=node;node.classList.add('out')}
function hide(){if(card)card.hidden=true;if(last)last.classList.remove('out');last=null}

function bookNode(s,i){const b=s.books[i],p=s.place.at[i],li=el('li'),a=el('a',b.cover?'cover':'sp'+(b.n>1?' set':''));
  li.style.cssText=`left:${p.x}px;top:${p.y+s.place.row-p.h}px;width:${p.w}px;height:${p.h}px`;li.setAttribute('aria-setsize',s.books.length);li.setAttribute('aria-posinset',i+1);
  if(b.href)a.href=b.href;else{a.setAttribute('role','link');a.setAttribute('aria-disabled','true')}
  a.tabIndex=i===s.cur?0:-1;a.dataset.i=i;const[one,two]=about(b,s);a.setAttribute('aria-label',[b.full,one,two].filter(Boolean).join('. '));
  if(b.cover)a.append(faceOf(b,s.k,p),el('strong','',b.title),el('span','',`${b.from}, ${long(b.sec)}`));
  else{const[bg,fg]=s.tint[s.toneOf(b)],top=el('span','top'),fs=p.h<240?14:16;a.style.backgroundColor=bg;a.style.color=fg;a.classList.toggle('thin',p.w<56);a.classList.toggle('dark',fg!=='#ffffff'&&fg!=='#fff7e6');
    if(b.course)top.append(b.course.no,el('small','','회'));else a.classList.add('plain');
    const room=(p.h-(b.course?48:18)-32-14)/(fs*1.12),t=el('span','name');t.style.fontSize=fs+'px';
    fit(short(b),room,2).forEach((line,j)=>{if(j)t.append(el('br'));for(const[x,how]of pieces(line))t.append(how?el(how==='up'?'span':'i','',x):x)});
    a.append(top,t,el('em','',b.n>1?b.n+'편':b.year||''))}
  li.append(a);return li}

/* 보이는 자리와 그 둘레만 그린다. 지금 고른 책은 늘 남겨 글쇠가 끊기지 않게 한다 */
function paint(s){if(!s.near)return;const need=new Set([s.cur]),{at}=s.place;let a,z,over;
  if(s.wrap){const top=s.ul.getBoundingClientRect().top;a=-top-500;z=-top+innerHeight+500;over=p=>p.y+s.place.row>a&&p.y<z}
  else{a=s.run.scrollLeft-700;z=s.run.scrollLeft+s.run.clientWidth+700;over=p=>p.x+p.w>a&&p.x<z}
  at.forEach((p,i)=>{if(over(p))need.add(i)});
  for(const[i,n]of s.nodes)if(!need.has(i)){n.remove();s.nodes.delete(i)}
  const fresh=[...need].filter(i=>!s.nodes.has(i)&&s.books[i]).sort((x,y)=>x-y);
  for(const i of fresh){const n=bookNode(s,i);s.nodes.set(i,n);const after=[...s.nodes.keys()].filter(j=>j>i).sort((x,y)=>x-y)[0];s.ul.insertBefore(n,after==null?null:s.nodes.get(after))}
  if(s.back){s.back.disabled=s.run.scrollLeft<4;s.fore.disabled=s.run.scrollLeft+s.run.clientWidth>s.place.width-4}}
function setCur(s,i){const old=s.nodes.get(s.cur);if(old)old.firstChild.tabIndex=-1;s.cur=i;const n=s.nodes.get(i);if(n)n.firstChild.tabIndex=0}
function go(s,i){i=Math.max(0,Math.min(s.books.length-1,i));setCur(s,i);const p=s.place.at[i];
  if(s.wrap){const y=s.ul.getBoundingClientRect().top+p.y;if(y<20)scrollBy(0,y-20);else if(y+s.place.row>innerHeight)scrollBy(0,y+s.place.row-innerHeight+20)}
  else{const x=s.run.scrollLeft,w=s.run.clientWidth-s.pad*2;if(p.x<x)s.run.scrollLeft=p.x;else if(p.x+p.w>x+w)s.run.scrollLeft=p.x+p.w-w}
  if(!s.wrap){const r=s.run.getBoundingClientRect();if(r.top<20)scrollBy(0,r.top-20);else if(r.bottom>innerHeight)scrollBy(0,r.bottom-innerHeight+10)}
  paint(s);s.nodes.get(i).firstChild.focus({preventScroll:true})}
/* 글쇠로 고른 책은 화면이 움직여도 설명을 붙여 둔다 */
function settle(){const a=document.activeElement,s=drawn.find(x=>x.ul.contains(a));if(s&&a.matches(':focus-visible')&&!card.classList.contains('dock'))show(s.books[+a.dataset.i],s,a);else hide()}
function keys(s,e){const at=s.place.at,i=s.cur;let to=null;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='ArrowRight')to=i+1;else if(e.key==='ArrowLeft')to=i-1;else if(e.key==='Home')to=0;else if(e.key==='End')to=at.length-1;
  else if(e.key==='PageDown'&&!s.wrap)to=i+10;else if(e.key==='PageUp'&&!s.wrap)to=i-10;
  else if(s.wrap&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const y=at[i].y+(e.key==='ArrowDown'?1:-1)*s.place.row,x=at[i].x+at[i].w/2;let best=1e9;at.forEach((p,j)=>{if(p.y===y){const d=Math.abs(p.x+p.w/2-x);if(d<best){best=d;to=j}}})}
  else if(e.key==='Escape')return hide();
  if(to==null)return;e.preventDefault();go(s,to)}

function shelfNode(s,open,solo){const box=el('section','shelf sh'+s.k+(s.key==='none'?' none':''));dye(box,s.colors);box.setAttribute('aria-label',s.name);
  const hd=el('div','hd'),h=el('h2','',s.href?null:s.name),n=el('p','n');
  if(s.href){const a=el('a','',s.name);a.href=s.href;h.append(a)}
  n.textContent=s.books[0].text||!s.videos?`책과 글 ${s.books.length.toLocaleString()}건`:`영상 ${s.videos.toLocaleString()}편`+(s.books.length<s.videos?`, 책으로는 ${s.books.length.toLocaleString()}권`:'');
  hd.append(h,n);
  const act=el('div','act');s.run=el('div','run'+(s.wrap?' wrap':''));s.ul=el('ul');s.ul.style.height=s.place.height+'px';s.ul.setAttribute('aria-label',`${s.name}. 왼쪽과 오른쪽 글쇠로 책을 고른다`);
  s.ul.style.setProperty('--rh',s.place.row+'px');
  if(s.long){const step=d=>s.run.scrollBy({left:d*s.run.clientWidth*.8,behavior:calm()?'auto':'smooth'});
    s.back=el('button','ar','←');s.fore=el('button','ar','→');[s.back,s.fore].forEach((b,i)=>{b.type='button';b.setAttribute('aria-label',`${s.name} 칸 ${i?'오른쪽':'왼쪽'}으로 넘기기`);b.onclick=()=>step(i?1:-1)});act.append(s.back,s.fore)}
  if(!s.wrap)s.ul.style.width=s.place.width+'px';
  if(!solo&&(open||s.long)){const b=el('button','all',open?'한 줄로 접기':'이 칸 모두 펼치기');b.type='button';b.setAttribute('aria-expanded',open);b.onclick=()=>{env.open(open?'':s.key);const now=drawn.find(x=>x.key===s.key),t=now&&now.box.querySelector('.all');if(t)t.focus({preventScroll:true})};act.append(b)}
  hd.append(act);box.append(hd);
  if(s.key==='none')box.append(el('p','say',LEFT.say+(env.unsorted?' '+env.unsorted:'')));
  for(const g of s.place.signs){const li=el('li','sign'),c=el('i');li.style.cssText=`left:${g.x}px;top:${g.y+s.place.row-Math.max(...s.books.slice(g.i,g.i+g.n).map((_,j)=>s.place.at[g.i+j]).filter(p=>p.y===g.y).map(p=>p.h))-LABEL}px`;li.setAttribute('role','presentation');c.style.background=s.tint[s.toneOf(s.books[g.i])][0];li.append(c,g.name,el('small','',g.n+'권'));s.ul.append(li)}
  s.run.append(s.ul);box.append(s.run);s.box=box;
  let tick=0;s.run.addEventListener('scroll',()=>{if(!card.classList.contains('dock'))settle();if(tick)return;tick=requestAnimationFrame(()=>{tick=0;if(!s.ul.contains(document.activeElement)){const i=s.place.at.findIndex(p=>p.x>=s.run.scrollLeft-1);if(i>=0)setCur(s,i)}paint(s)})},{passive:true});
  s.ul.addEventListener('keydown',e=>keys(s,e));
  const of=e=>{const a=e.target.closest('a[data-i]');return a&&[a,+a.dataset.i]};
  s.ul.addEventListener('pointerover',e=>{const x=of(e);if(x&&e.pointerType==='mouse')show(s.books[x[1]],s,x[0])});
  s.ul.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!card.classList.contains('dock'))hide()});
  s.ul.addEventListener('focusin',e=>{const x=of(e);if(x){setCur(s,x[1]);if(x[0].matches(':focus-visible'))show(s.books[x[1]],s,x[0])}});
  s.ul.addEventListener('focusout',()=>{if(!card.classList.contains('dock'))hide()});
  s.ul.addEventListener('pointerdown',e=>touch=e.pointerType==='touch');
  s.ul.addEventListener('click',e=>{const x=of(e);if(!x)return;const b=s.books[x[1]];if(!b.href)e.preventDefault();if(touch&&!b.cover){e.preventDefault();setCur(s,x[1]);show(b,s,x[0],true)}touch=false});
  return box}

function measure(s,open,solo){const m=phone();s.pad=parseFloat(getComputedStyle(document.body).getPropertyValue('--sidepx'))||(m?20:Math.max(40,(document.documentElement.clientWidth-1360)/2));s.room=innerWidth-s.pad*2;s.wrap=open||solo;const face=m?[172,260]:[236,340];
  s.place=layout(s.books,{wrap:s.wrap?host.clientWidth-s.pad*2:0,face,row:Math.max(...s.books.map(b=>b.cover?face[1]:Math.round(b.h*(m?.8:1))+LABEL))+14,k:m?.8:1});s.long=!s.wrap&&s.place.width>s.room}

function draw(where,data,ctx){host=where;env=ctx;clear();
  if(!card){card=el('div');card.id='pulled';card.hidden=true;document.body.append(card);addEventListener('keydown',e=>e.key==='Escape'&&hide());
    addEventListener('scroll',()=>{if(host.hidden)return;if(!card.hidden&&!card.classList.contains('dock'))settle();if(!clear.t)clear.t=requestAnimationFrame(()=>{clear.t=0;drawn.forEach(s=>s.wrap&&paint(s))})},{passive:true});
    let w=innerWidth;addEventListener('resize',()=>{if(host.hidden||innerWidth===w)return;w=innerWidth;clearTimeout(clear.r);clear.r=setTimeout(()=>env.again(),120)})}
  const list=books(data.videos,data.works,{covers:ctx.covers,loose:data.searching,timed:data.timed,whole:ctx.whole,last:ctx.last}),solo=list.length===1;
  const jump=el('nav','jump');jump.setAttribute('aria-label','칸으로 가기');
  const frag=[];for(const s of list){s.nodes=new Map;s.cur=0;s.near=false;const types=[...new Set(s.books.filter(b=>b.text).map(b=>b.type))];
    s.toneOf=b=>b.text?types.indexOf(b.type)%6:b.kind;s.tint=tints(s.k,s.colors);
    measure(s,ctx.opened===s.key,solo);const box=shelfNode(s,ctx.opened===s.key,solo);frag.push(box);
    if(!solo){const b=dye(el('button','sh'+s.k,s.name),s.colors);b.type='button';b.append(el('small','',s.videos?s.videos.toLocaleString()+'편':s.books.length.toLocaleString()+'건'));b.onclick=()=>box.scrollIntoView({behavior:calm()?'auto':'smooth'});jump.append(b)}}
  drawn=list;host.replaceChildren(...(solo?[]:[jump]),...frag);
  watch=new IntersectionObserver(es=>es.forEach(e=>{const s=drawn.find(x=>x.box===e.target);if(!s)return;s.near=e.isIntersecting;if(s.near)paint(s)}),{rootMargin:'500px 0px'});
  drawn.forEach(s=>{watch.observe(s.box);if(s.box.getBoundingClientRect().top<innerHeight+500){s.near=true;paint(s)}})}
function clear(){hide();if(watch)watch.disconnect();watch=null;drawn=[];if(host)host.replaceChildren()}
const reach=key=>{const s=drawn.find(x=>x.key===key);if(s)s.box.scrollIntoView({block:'start'})};

/* 표지의 점 그림. 모양은 첫 화면(home.js)과 같고 여기서는 한 번만 찍는다 */
const{sin,cos,PI,hypot,abs,sqrt,min,max,log,pow}=Math;
let sd=7;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},G=()=>sqrt(-2*log(1-R()))*cos(6.2832*R());
const gal=()=>{if(R()<.2){const r=abs(G())*.17,a=6.283*R();return[r*cos(a),G()*.075,r*sin(a)]}const r=.12+1.45*pow(R(),.72),arm=(R()*2|0)*PI+(R()<.25?PI/2:0),a=arm+log(r/.1)*2.35+G()*.21/(.45+r*.6);return[r*cos(a)+G()*.02,G()*.035*(1.3-r*.5),r*sin(a)+G()*.02]};
let LAND=null;const isLand=(la,lo)=>{const y=min(179,max(0,90-la|0)),x=((lo+180|0)+360)%360,i=y*360+x;return LAND.charCodeAt(i>>3)>>(7-i%8)&1};
const earth=lit=>{for(;;){const z=2*R()-1,a=6.283*R(),la=Math.asin(z)*57.3,lo=a*57.3-180;if(LAND&&!isLand(la,lo)&&(lit||R()<.955))continue;const q=sqrt(1-z*z);return[-1.05*q*cos(a),1.05*z,1.05*q*sin(a)]}};
const dna=()=>{const u=(R()*2-1)*1.75,a=u*4.1,st=R()<.5?0:2.45;if(R()<.66){const g=.028;return[.47*cos(a+st)+G()*g,u+G()*g,.47*sin(a+st)+G()*g]}const v=Math.round(u*9)/9,b=v*4.1,m=R();return[.47*(cos(b)*(1-m)+cos(b+2.45)*m)+G()*.008,v+G()*.012,.47*(sin(b)*(1-m)+sin(b+2.45)*m)+G()*.008]};
const fo=(x,y,z)=>sin(10.5*x+2.1*sin(6*y+2*z)+1.1*sin(13*y))+sin(9.5*y+2.1*sin(5*z+6*x)+1.1*sin(12*x))+.7*sin(9*z+2*sin(5*x+4*y)),fold=(x,y,z)=>{const h=.004,v=fo(x,y,z);return abs(v)/(hypot(fo(x+h,y,z)-v,fo(x,y+h,z)-v,fo(x,y,z+h)-v)/h+1.2)};
const brain=lit=>{for(;;){const w=R(),u=sqrt(R())*.995,v=6.283*R(),p=u*cos(v),q=u*sin(v),r=sqrt(1-u*u);if(w<.7){let x=p*1.12,y=q*.8+.18,z=r*.72;if(y<-.12)y=-.12+(y+.12)*.35;x+=.05*q;const f=fold(x,y,z);if(!lit&&f>.0085&&R()<.9)continue;const k=1+.035*min(f*14,1.2);return[x*k,y*k,z*k]}
  if(w<.83){const x=-.17+p*.62,y=-.28+q*.27-.12*p*p,z=.4+r*.27;if(fold(x,y,z)>.008&&!lit&&R()<.88)continue;return[x,y,z]}
  if(w<.96){const x=.68+p*.4,y=-.36+q*.27;if(!lit&&sin(y*70+x*12)<.55&&R()<.93)continue;return[x,y,r*.62]}
  const t=R(),a=6.283*R(),d=.13-.03*t;return[.3+.13*t+d*cos(a),-.4-.62*t,d*sin(a)]}};
const F=[[-.2,-1.32],[-.2,-1.05],[-.25,-.9],[-.44,-.83],[-.6,-.78],[-.67,-.69],[-.67,-.6],[-.625,-.535],[-.655,-.49],[-.69,-.45],[-.645,-.405],[-.71,-.36],[-.685,-.285],[-.7,-.25],[-.8,-.235],[-.865,-.185],[-.83,-.1],[-.745,.05],[-.69,.15],[-.715,.23],[-.735,.36],[-.7,.58],[-.57,.8],[-.32,.98],[.02,1.05],[.38,.98],[.66,.74],[.79,.4],[.76,.05],[.64,-.23],[.53,-.45],[.52,-.75],[.63,-1.05],[.86,-1.32]],P=[];
for(let i=0;i<F.length-1;i++)for(let k=0;k<24;k++){const t=k/24,a=F[max(0,i-1)],b=F[i],c=F[i+1],d=F[min(F.length-1,i+2)];P.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}
const inside=(x,y)=>{let c=0;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>y)!=(P[j][1]>y)&&x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
const head=lit=>{const w=R();if(!lit&&w<.42){const p=P[R()*P.length|0],g=R()<.7?.007:.035;return[p[0]+abs(G())*g*(p[0]<.1?1:-1),p[1]+G()*g*.6,0]}if(!lit&&w<.62)for(;;){const x=R()*1.8-.95,y=R()*2.4-1.32;if(inside(x,y)&&y>-1&&R()<.1+.9*(y+1.1)/2.2)return[x,y,0]}
  const[a,b,c]=gal(),x=a*.41,y=c*.41*.72+b*.5,t=-.42;return[.03+x*cos(t)-y*sin(t),.42+x*sin(t)+y*cos(t),0]};
const SHAPE=[null,gal,earth,dna,brain,head],VIEW=[0,[.2,1.02,1.12],[2.95,.32,.98],[.9,0,.8],[.42,.12,.98],[0,0,.86]];
function faceOf(b,k,p){const id=`${b.id}|${p.w}`;if(faces.has(id))return faces.get(id);const cv=el('canvas');cv.setAttribute('aria-hidden','true');faces.set(id,cv);const d=min(2,devicePixelRatio||1);cv.width=p.w*d;cv.height=p.h*d;
  const paintFace=()=>{const x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,p.w,p.h);sd=11+b.cover.i;const[,,dust,lit]=PAL[k],[yaw,tilt,s]=VIEW[k],turn=yaw+(b.cover.i%3-1)*.35*(k===5?0:k===2?.7:1),u=p.w*[.5,.46,.44,.4,.44,.44][k]*s*(p.h/340>.9?1:.9),ca=cos(turn),sa=sin(turn),ct=cos(tilt),st=sin(tilt),r=k===3?-.42:0,cr=cos(r),sr=sin(r);
    x.globalCompositeOperation=k<4?'lighter':'source-over';for(let i=0;i<5200;i++){const L=i>4800,[a,y,c]=SHAPE[k](L),X=ca*a+sa*c,Z=-sa*a+ca*c,Y=ct*y-st*Z,z=st*y+ct*Z;if((k===2||k===4)&&z<-.1)continue;const q=4.6/(4.6-z),m=R(),g=L?.7+m*m*2.2:.5+.45*m;x.globalAlpha=L?.95:.5+.35*m;x.fillStyle=L?lit:dust;x.beginPath();x.arc(p.w*.5+(X*cr-Y*sr)*q*u,p.h*.62-(X*sr+Y*cr)*q*u,g,0,7);x.fill()}};
  if(k===2&&!LAND)fetch('/static/home.json').then(r=>r.json()).then(j=>{LAND=j.land&&atob(j.land)}).catch(()=>{}).then(paintFace);else paintFace();return cv}

(root.LibraryViews=root.LibraryViews||{}).shelf={draw,clear,reach};
})(typeof window==='undefined'?globalThis:window);
