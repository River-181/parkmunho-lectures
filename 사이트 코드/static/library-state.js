/* 자료실의 상태와 주소. 화면을 건드리지 않아서 시험에서도 그대로 부른다 */
(root=>{
const VIEWS=['sky','shelf','list'],KEYS=['q','type','year','stage','length'],MARKS=['other','rec'];
const empty=()=>({q:'',type:'',year:'',stage:'',length:'',other:false,rec:false,open:''});
const narrowed=s=>KEYS.some(k=>s[k])||MARKS.some(k=>s[k]);
/* 보기를 적지 않은 주소: 아무 조건이 없으면 펼쳐 보기, 찾는 말이나 조건이 있으면 전부터 쓰던 대로 목록 */
const usual=s=>narrowed(s)?'list':'sky';
function toQuery(s){const p=new URLSearchParams();for(const k of KEYS)if(s[k])p.set(k,s[k]);for(const k of MARKS)if(s[k])p.set(k,'1');
  if(s.view&&s.view!==usual(s))p.set('view',s.view);if(s.view==='shelf'&&s.open)p.set('open',s.open);const t=p.toString();return t?'?'+t:''}
function fromQuery(text){const p=new URLSearchParams(text),s=empty();for(const k of KEYS)s[k]=(p.get(k)||'').trim();for(const k of MARKS)s[k]=p.get(k)==='1';
  s.view=VIEWS.includes(p.get('view'))?p.get('view'):usual(s);if(s.view==='shelf')s.open=p.get('open')||'';return s}
root.LibraryState={VIEWS,KEYS,MARKS,empty,narrowed,usual,toQuery,fromQuery};
if(typeof module!=='undefined')module.exports=root.LibraryState;
})(typeof window==='undefined'?globalThis:window);
