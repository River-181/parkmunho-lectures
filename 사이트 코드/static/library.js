(()=>{
const $=s=>document.querySelector(s), STEP=100;
const F={type:$('#f-type'),year:$('#f-year'),stage:$('#f-stage'),length:$('#f-length'),other:$('#f-other'),rec:$('#f-rec')};
const q=$('#q'), norm=s=>s.toLowerCase().replace(/\s+/g,'');
const get=u=>fetch(u).then(r=>r.json());
const STOP=new Set('왜 어떻게 무엇 무엇인가 뭐 뭔가 뭔지 는 은 무슨 대해 대한 관한 영상 설명 강의 꾸는가 꾸는지 무엇일까 일까'.split(' '));
let byId=new Map(),rows=[],vids=[],pairs={},concepts=[],limit=STEP,found=STEP;
/* 보기 셋. 거르고 찾는 일은 여기서 한 번만 하고, 보기는 그 결과를 받아 그리기만 한다 */
const S=window.LibraryState,SWITCH=$('#ways'),VIEWS=window.LibraryViews||{},covers=JSON.parse($('#covers')?$('#covers').textContent:'[]');
let view='list',open='',whole=new Map(),last=2026;
const el=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const k in attrs)k==='class'?e.className=attrs[k]:e.setAttribute(k,attrs[k]);e.append(...kids.filter(Boolean));return e};
const link=(href,text,cls='t-link')=>href?el('a',{href,class:cls},text):el('span',{class:cls},text);
const clock=s=>{const h=s/3600|0,m=s%3600/60|0,x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x};

const shown=owner=>F.type.value!==''||(owner==='남'?F.other.checked:owner==='추천'?!!(F.rec&&F.rec.checked):true);
function fits(type,year,stage,length){
  return (!F.type.value||type===F.type.value)&&(!F.year.value||(F.year.value==='?'?!year:year===F.year.value))
    &&(!F.stage.value||(F.stage.value==='?'?!stage:stage===F.stage.value))&&(!F.length.value||length.split('|').includes(F.length.value))}
const pass=(type,year,stage,length,owner)=>shown(owner)&&fits(type,year,stage,length);

/* 한 줄: 방의 색, 종류, 제목, 낸 곳, 날짜, 길이. 열마다 한 가지만 적는다. 해는 묶음의 제목으로 한 번만 적는다 */
const neat=id=>{const v=byId.get(id);return v&&(v[14]||v[1])};
// 「274회줌(1217)책소개-제목」처럼 앞에 붙은 모임 번호는 떼어 작은 글로 옮긴다. 원래 제목은 영상 페이지에 그대로 있다
const MEET=/^(\d+)회\s*줌\s*(?:\([\d.\s]*\))?\s*[-_]?\s*(?:\[?책\s*소개\]?)?\s*[-_:]?\s*/;
// 제목 끝의 해시태그와 통째로 감싼 따옴표도 뺀다. 다 빼고 남는 것이 없으면 그대로 둔다
const bare=t=>{const x=t.replace(/(?:\s+#\S+)+\s*$/,'').replace(/^[-–:\s]+/,'').replace(/^["“'‘]([^"“”'‘’]+)["”'’]$/,'$1').trim();return x||t};
const KS=['우주','지구','생명','뇌','의식'];
function row({href,title:full,kind,room,from,date,about=[],size='',owner,out},...more){const m=MEET.exec(full),cut=m&&full.slice(m[0].length)||full,title=bare(cut);if(m&&cut!==full)about=[m[1]+'회 줌 모임',...about];
  const k=KS.indexOf(room)+1,bar=el('span',{class:'b'+(k?' s'+k:'')});if(k){bar.title=room+'의 방';bar.append(el('span',{class:'sr'},room+'의 방'))}
  return el('li',{class:'row'},bar,el('span',{class:'k'},kind),el('div',{},link(href,title),out?el('small',{},out):null,about.length?el('small',{},about.join(', ')):null,...more),
    el('span',{class:'f'},from+(owner?', '+owner:'')),el('span',{class:'d'},date),el('span',{class:'z'},size))}
const day=d=>{const m=/^\d{4}-(\d\d)-(\d\d)/.exec(d||'');return m?`${+m[1]}.${+m[2]}`:''};
const whose=o=>o==='남'?'다른 사람이 만든 것':o==='추천'?'추천 도서 목록':'';
function workRow(r){
  const [id,type,title,outlet,year,stage,owner,href,names,n,length,date,kind]=r,vid=n===1&&/^\/v\/([^/]+)/.exec(href),v=vid&&byId.get(vid[1]);
  return row({href,title:v?neat(vid[1]):title,kind:type,room:v?v[3]:stage,from:outlet,date:day(date),about:names.slice(0,3),size:n>1?`${n}편`:v?v[9]:'',owner:whose(owner),out:n||v?'':href?({근거:'근거 ↗',찾기:'도서관 ↗'}[kind]||'↗'):'링크 없음'})}

function videoRow(v,time){
  const [id,title,channel,stage,names,owner,work,year,,length,type,wtitle]=v;
  return row({href:`/v/${id}/`+(time!=null?`?t=${time}`:''),title:v[14]||title,kind:type,room:stage,from:channel,date:year||'',about:names.slice(0,3),size:length,owner:whose(owner==='직접'?'':owner)},
    work?el('small',{},'여러 편 묶음: ',link(`/w/${work}/`,wtitle,'')):null,time!=null?el('small',{class:'jumps'},link(`/v/${id}/?t=${time}`,`${clock(time)}부터 함께 나옴`,'')):null)}
/* 새것부터 놓인 자료를 해마다 묶는다. 옆의 수는 그 해에 고른 것 모두다 */
function byYear(items,all){const out=[],n=new Map;for(const r of all)n.set(r[4],(n.get(r[4])||0)+1);let now;for(const r of items){const y=r[4]||'날짜 모름';if(y!==now){now=y;out.push(el('li',{class:'yearhead'},el('h3',{},r[4]?y+'년':y),el('span',{},n.get(r[4]).toLocaleString()+'건')))}out.push(workRow(r))}return out}

/* 물음의 끝말(저장되나, 만들어질까)은 찾을 말이 아니다. 다른 말이 남을 때만 뺀다 */
const ASKS=/^(왜|어디\S*|언제|누가|무엇\S*|무얼|뭐\S*|뭘|어떻게|어떤|얼마나)$/;
function plain(text){const x=text.trim().split(/\s+/).filter(Boolean),ask=/\?$/.test(text.trim())||x.some(w=>ASKS.test(w));if(!ask)return text;
  const y=x.filter((w,i)=>!ASKS.test(w)&&!(i&&i===x.length-1&&/(나|나요|까|까요|가|가요|니|지|죠|냐)\??$/.test(w)));return y.length?y.join(' '):text}
/* 답을 얹는 글(ask.js)에 찾은 것을 알린다 */
const tell=(text,empty,ws=[])=>document.dispatchEvent(new CustomEvent('asked',{detail:{text,empty,view,concepts:text?hitConcepts(text):[],words:ws,vids}}));
function words(text){return text.trim().split(/\s+/).map(w=>{const m=w.replace(/[?!.,]/g,'');if(STOP.has(m))return '';const s=m.replace(/(은|는|이|가|을|를|의|에|와|과|로|란|이란)$/,'');return STOP.has(s)?'':norm(s.length?s:m)}).filter(Boolean).concat(text.trim()&&text.trim().split(/\s+/).every(w=>STOP.has(w))?text.trim().split(/\s+/).map(norm):[])}
function hitConcepts(text){return concepts.filter(([name,re])=>new RegExp(re,'i').test(text)).map(c=>c[0])}

function search(){
  const text=q.value.trim(), on=!!text, asList=view==='list';
  $('#found').hidden=!on; $('#all').hidden=on||!asList; if($('#picks'))$('#picks').hidden=!asList||on||!!(F.type.value||F.year.value||F.stage.value||F.length.value);
  $('#results').hidden=!asList;
  if(!on){tell('',false);return list()}
  let ws=words(text);const cs=hitConcepts(text);
  const hay=v=>norm(v[1]+' '+v[2]+' '+v[4].join(' ')+' '+v[11]);
  const vpool=vids.filter(v=>!v[12]&&pass(v[10],v[7],v[3],v[8],v[5]));
  const wpool=rows.filter(r=>!r[9]&&pass(r[1],r[4],r[5],r[10],r[6]));
  const whay=r=>norm(r[2]+' '+r[3]+' '+r[1]);
  const has=(h,all)=>ws.length&&(all?ws.every(w=>h.includes(w)):ws.some(w=>h.includes(w)));
  // 적은 그대로 맞는 제목이 없을 때만 물음의 끝말을 뺀다
  if(!vpool.some(x=>has(hay(x),true))&&!wpool.some(x=>has(whay(x),true)))ws=words(plain(text));
  let all=true, v=vpool.filter(x=>has(hay(x),true)||(cs.length>1&&cs.every(c=>x[4].includes(c)))), w=wpool.filter(x=>has(whay(x),true));
  // 다른 사람이 만든 것 가운데 꼭 맞는 것이 가려져 있으면 알린다
  const away=vids.filter(x=>!x[12]&&!shown(x[5])&&fits(x[10],x[7],x[3],x[8])&&has(hay(x),true)).length+rows.filter(r=>!r[9]&&!shown(r[6])&&fits(r[1],r[4],r[5],r[10])&&has(whay(r),true)).length;
  const note=$('#hidden-ones');note.hidden=!away;note.textContent='';
  if(away){const b=el('button',{type:'button'},'함께 보기');b.addEventListener('click',()=>{F.other.checked=true;if(F.rec)F.rec.checked=true;change()});note.append(`다른 사람이 만든 것이나 추천 도서에 ${away.toLocaleString()}건 더 있습니다. `,b)}
  if(!v.length&&!w.length&&!away){all=false;v=vpool.filter(x=>has(hay(x),false)||cs.some(c=>x[4].includes(c)));w=wpool.filter(x=>has(whay(x),false))}
  const title=x=>norm(x[1]); v.sort((a,b)=>(ws.filter(k=>title(b).includes(k)).length-ws.filter(k=>title(a).includes(k)).length)||((a[5]!=='직접')-(b[5]!=='직접')));
  // 개념 둘을 함께 찾으면 함께 나온 영상을 먼저, 몇 분인지까지
  let timed=new Map(),together=0;
  if(cs.length===2){const key=[...cs].sort().join('|');timed=new Map(pairs[key]||[]);
    const order=[...timed.keys()], by=new Map(vpool.map(x=>[x[0],x]));
    const first=order.map(i=>by.get(i)).filter(Boolean);
    together=first.length;
    v=[...first,...v.filter(x=>!timed.has(x[0]))]}
  const hints=$('#hints');hints.textContent='';
  if(cs.length)hints.append(el('p',{class:'chips'},'개념 설명과 영상 보기 ',...cs.map(c=>link(`/c/${encodeURIComponent(c)}/`,c,''))));
  if(cs.length===2)hints.append(el('p',{class:'note'},together?`「${cs[0]}」와 「${cs[1]}」이 가까이 함께 나온 영상 ${together}편${asList?'을 맨 위에 놓고 몇 분인지 적었습니다.':`은 ${view==='shelf'?'책':'점'}을 가리키면 몇 분부터인지 나옵니다.`}`:'두 말이 가까이 함께 나온 영상은 아직 찾지 못했습니다.'));
  const items=[...w.map(r=>()=>workRow(r)),...v.map(x=>()=>videoRow(x,timed.get(x[0])))];
  if(w.length>5&&v.length){items.splice(0,items.length,...v.map(x=>()=>videoRow(x,timed.get(x[0]))),...w.map(r=>()=>workRow(r)))}
  $('#empty-word').textContent=`「${text}」`;$('#loosen').hidden=!narrowed();$('#loosen').style.display=narrowed()?'':'none';
  $('#count').textContent=items.length?`${cs.length||!SWITCH?'영상 모두':'제목이나 채널에 이 말이 있는 영상'} ${v.length.toLocaleString()}편`+(w.length?`, 글과 책 ${w.length}건`:'')+(all?'':' (낱말 가운데 일부만 맞는 것)'):'';
  $('#results').replaceChildren(...(asList?items.slice(0,found).map(f=>f()):[]));
  $('#more').hidden=!asList||items.length<=found;
  $('#no-result').hidden=!!(items.length||away);tell(text,!(items.length||away),ws);
  picture({videos:v,works:w,timed,searching:true})}

function list(){
  const x=rows.filter(r=>pass(r[1],r[4],r[5],r[10],r[6]));
  if(view!=='list')return picture({videos:vids.filter(v=>!v[12]&&pass(v[10],v[7],v[3],v[8],v[5])),works:x.filter(r=>!r[9]),timed:new Map(),searching:false});
  picture(null);
  $('#all-count').textContent=x.length?`${x.length.toLocaleString()}건, 새것부터`:'이 조건에 맞는 것이 없습니다. 위에서 조건을 하나 풀어 보세요.';
  $('#rows').replaceChildren(...byYear(x.slice(0,limit),x));
  $('#all-more').hidden=x.length<=limit}

/* 책꽂이나 펼쳐 보기에 넘긴다. 목록이면 둘 다 비운다 */
function picture(data){for(const k of ['sky','shelf']){const box=$('#'+k);if(!box)continue;const mine=data&&view===k;box.hidden=!mine;if(!mine){VIEWS[k].clear();continue}
    $('#nothing').hidden=data.searching||!!(data.videos.length+data.works.length);
    const lost=vids.filter(v=>!v[3]),again=lost.filter(v=>v[12]).length,other=lost.filter(v=>!v[12]&&!shown(v[5])).length;
    const unsorted=data.searching||narrowed()?'':`모두 ${lost.length.toLocaleString()}편인데 다시 올라온 ${again.toLocaleString()}편은 접었${other?`고, 다른 사람이 만든 ${other.toLocaleString()}편은 위에서 켜야 보인`:''}다.`;
    VIEWS[k].draw(box,data,{unsorted,covers,whole,last,opened:open,again:search,view:show,stage:s=>{F.stage.value=s;wear();change()},
      open:key=>{const was=open;open=key;remember();search();VIEWS.shelf.reach(key||was)},
      base:vids.filter(v=>!v[12]&&shown(v[5])&&(!F.stage.value||(F.stage.value==='?'?!v[3]:v[3]===F.stage.value)))})}
  if(!data&&$('#nothing'))$('#nothing').hidden=true;
  document.querySelectorAll('.for').forEach(e=>e.hidden=e.dataset.for!==view)}

const narrowed=()=>['type','year','stage','length'].some(k=>F[k].value);
const state=()=>({q:q.value.trim(),type:F.type.value,year:F.year.value,stage:F.stage.value,length:F.length.value,other:F.other.checked,rec:!!(F.rec&&F.rec.checked),view:SWITCH?view:'',open});
function remember(push){const u=location.pathname+S.toQuery(state());if(u!==location.pathname+location.search)history[push?'pushState':'replaceState'](null,'',u)}
function recall(){const s=S.fromQuery(location.search);q.value=s.q;for(const k of ['type','year','stage','length'])F[k].value=s[k];for(const k of ['type','year','stage','length'])if(F[k].selectedIndex<0)F[k].value='';
  F.other.checked=s.other;if(F.rec)F.rec.checked=s.rec;view=SWITCH?s.view:'list';open=s.open;mark();wear()}
const mark=()=>{if(SWITCH)SWITCH.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.value===view));document.body.dataset.view=view};
function show(v){if(v===view)return;view=v;mark();remember(true);search()}
if(SWITCH)SWITCH.addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.value)});
addEventListener('popstate',()=>{recall();limit=found=STEP;search()});
document.querySelectorAll('.loosen').forEach(b=>b.addEventListener('click',()=>{for(const k of ['type','year','stage','length'])F[k].value='';wear();change()}));
// 방을 골라 놓은 자료실은 그 방의 색을 입는다 (방을 켠 사이트에서만)
const wear=()=>{const sift=$('#sift');if(sift){const n=['type','year','stage','length'].filter(k=>F[k].value).length+(F.other.checked?1:0)+(F.rec&&F.rec.checked?1:0);sift.querySelector('summary span').textContent=n?`거르기 (${n}개 고름)`:'거르기';if(n)sift.classList.add('on');else sift.classList.remove('on')}
  const h=document.documentElement;if('rooms' in h.dataset){const k=['우주','지구','생명','뇌','의식'].indexOf(F.stage.value)+1;h.classList.remove('k0','k1','k2','k3','k4','k5');h.classList.add('k'+k)}};
F.stage.addEventListener('change',wear);
const change=()=>{wear();limit=found=STEP;open='';remember();search()};
let timer;q.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(change,150)});
$('#search').addEventListener('submit',e=>{e.preventDefault();change()});
Object.values(F).forEach(f=>f&&f.addEventListener('change',change));
$('#more').addEventListener('click',()=>{found+=STEP;search()});
$('#all-more').addEventListener('click',()=>{limit+=STEP;search()});

recall();
Promise.all(['list.json','videos.json','pairs.json','concepts.json'].map(u=>get('/library/'+u))).then(([a,b,c,d])=>{
  [rows,vids,pairs,concepts]=[a,b,c,d];byId=new Map(vids.map(v=>[v[0],v]));
  for(const v of vids)if(!v[12]){if(v[6])whole.set(v[6],(whole.get(v[6])||0)+1);if(+v[7]>last)last=+v[7]}
  document.body.classList.add('ready');search();if(open&&view==='shelf')VIEWS.shelf.reach(open)}).catch(e=>{console.error(e);$('#broken').hidden=false});
})();
