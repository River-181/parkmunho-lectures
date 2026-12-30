/* 자료실의 답: 물음을 알아듣고 확인된 문장, 개념, 강의로 잇는다. 찾기와 세 보기는 library.js가 하던 그대로이고, 그 위에 얹기만 한다 */
(() => {
const box = document.querySelector('#answers'); if (!box) return;
const {h, hear, josa} = Sheet, got = {}, get = f => got[f] ||= fetch('/library/' + f).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { delete got[f]; throw e; });
const VERBS = [[/저장|남아|남는|보관/, ['저장한다', '에서 일어난다']], [/만들|생기|생겨|나왔/, ['만든다', '에서 생겨났다']], [/바꾸|바뀌|영향/, ['바꾼다']], [/어디/, ['저장한다', '에 있다', '에서 일어난다']], [/왜|무엇으로|필요/, ['쓴다', '이룬다', '바꾼다']]];
const ASKING = /\?\s*$|(^|\s)(왜|어디|어떻게|무엇|뭐|언제|누가|얼마나)/;
const ROOMS = ['우주', '지구', '생명', '뇌', '의식'];
const url = w => `/c/${encodeURIComponent(w)}/`, tail = (w, a, b) => josa(w, a, b).slice(w.length), same = (a, b) => a.v === b.v && Math.abs(a.t - b.t) < 60;
const part = (title, note, ...kids) => h('section', {}, h('h2', {}, title), note && h('p.meta', {}, note), ...kids);
const three = (q, head) => h('ul.three', {}, q.map((c, k) => h('li', {}, head && head(k), h(head ? 'p' : 'p.t2', {}, c.say), hear(c, q, k), c.note && h('p.note2', {}, h('b', {}, '다른 설명도 있다. '), c.note + '.'))));

/* 자막에 있는 말: 편수와 그 말이 몰린 곳 셋 */
function spoken(W, word, vids, D) {
  const x = W.w[word]; if (!x) return null; const by = new Map(vids.map(v => [v[0], v])), q = [];
  for (let i = 1; i < x.length; i += 2) { const [id, when, what] = W.v[x[i]], v = by.get(id); if (!v) continue; const [, title, ch, stage, names, owner, , , , len, , , , , neat] = v, own = owner === '직접';
    q.push({v: id, t: x[i + 1], title: neat || title, ch, when, what, len, own: +own, next: D.C.filter(c => ROOMS[c[1] - 1] === stage).sort((a, b) => names.includes(b[0]) - names.includes(a[0])).slice(0, 1).map(([w, k, say]) => [w, k, say.replace(/\.?$/, '.'), 0]), say: `「${word}」${tail(word, '이', '가')} 몰려 나오는 대목`, head: (own ? '박문호, ' : '') + `「${title}」, ${ch}, ` + (when ? (/^강의/.test(what) ? when + (when.length > 4 ? '' : '년') + ' 강의' : when + ' 올림') + ', ' : '')}); }
  return q.length ? part(`「${word}」${tail(word, '이', '가')} 많이 나오는 대목`, `박사가 말한 영상 ${x[0].toLocaleString()}편의 자막에 이 말이 있다. 그 말이 몰린 곳부터 연다.`, h('ul.three', {}, q.map((c, k) => h('li', {}, h('p.t2', {}, c.title), hear(c, q, k), h('p.meta', {}, [c.ch, /쯤/.test(c.when) ? c.when : c.when.slice(0, 4)].filter(Boolean).join(', ')))))) : null;
}
async function answer({text, concepts, words, empty, vids}) {
  const D = await get('ask.json'), out = [], at = w => D.C.findIndex(c => c[0] === w), hit = concepts.map(at).filter(i => i >= 0), asked = VERBS.filter(([r]) => r.test(text)).flatMap(x => x[1]);
  const side = D.sides.find(s => concepts.includes(s.on[0]) && /저장|어디/.test(text));
  const rs = D.R.filter(r => hit.length > 1 ? hit.includes(r[1]) && hit.includes(r[2]) : hit.includes(r[1]) || hit.includes(r[2])).map(r => [r, (asked.includes(r[3]) ? 2 : 0) + (hit.includes(r[1]) ? 1 : 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const fits = !ASKING.test(text) || rs.some(([, n]) => n >= 2), names = concepts.slice(0, 2).map(w => `「${w}」`).join(', ');   // 물음의 움직임말과 맞는 관계가 있는가
  const said = side ? side.rows.map(r => r[1]) : rs.map(([r]) => D.cues[r[0]]);
  if (side) out.push(part('박사는 세 가지로 설명한다', side.say + ' 이 풀이와 아래 문장은 이 사이트가 썼고 AI가 검토했다. 사람은 아직 확인하지 않았다.', three(said, k => h('p.big', {}, side.rows[k][0]))));
  else if (rs.length) out.push(part(`${names}에 대한 박사의 설명`, (fits ? '' : '물음에 바로 맞는 대목은 찾지 못해서, 이 말이 나오는 설명을 보인다. ') + '이 사이트가 줄여 쓴 문장이고 AI가 검토했다. 사람은 아직 확인하지 않았다. 눌러서 박사의 말로 듣는다.', three(said)));
  if (hit.length) { const near = side ? side.on.slice(0, 5).map(at) : hit.slice(0, 4), [a, b] = hit;
    out.push(part('개념', '', h('div.cc', {}, near.map(i => h('a', {cls: 's' + D.C[i][1], href: url(D.C[i][0])}, h('b', {}, D.C[i][0]), D.C[i][2]))), b != null && D.tied.includes(a) && D.tied.includes(b) && h('p', {}, h('a', {href: `/map/#${encodeURIComponent(D.C[a][0])}/${encodeURIComponent(D.C[b][0])}`}, `${D.C[a][0]}에서 ${D.C[b][0]}까지 지도에서 보기`)))); }
  const more = hit.length === 1 ? (D.three[concepts[0]] || []).filter(c => !said.some(x => same(x, c))) : [];
  if (more.length) out.push(part('이 말을 설명하는 대목', '', h('ul.lines', {}, more.map((c, k) => h('li', {}, h('span', {}, h('b', {}, c.say), ' ', h('span.meta', {}, c.title)), hear(c, more, k))))));
  const all = D.lec.filter(l => l[6].some(c => concepts.includes(c))), les = all.filter(l => concepts.every(c => l[6].includes(c)));
  const show = (les.length ? les : all).slice(0, 4);
  if (show.length) out.push(part('강의', '', h('ul.lines', {}, show.map(l => h('li', {}, h('a', {href: `/series/#${encodeURIComponent(l[0])}/${l[1]}`}, `${l[0]} 제${l[1]}회 ${l[3]}강, ${l[4]}`), h('span.meta', {}, `${l[2]}년, ${l[5]}`))))));
  if (words.length && !hit.length) { const W = await get('words.json').catch(() => null); if (W) for (const w of words.slice(0, 2)) { const s = spoken(W, w, vids, D); if (s) out.push(s); } }
  if (!out.length && empty && D.paths.length) out.push(part('이런 물음에서 시작할 수도 있다', '', h('ul.lines', {}, D.paths.map((q, k) => h('li', {}, h('a', {href: `/c/#${k + 1}/1`}, q))))));
  return out;
}
let last = '', turn = 0;
document.addEventListener('asked', async e => {
  const d = e.detail, key = JSON.stringify([d.text, d.view, d.empty]); if (key === last) return; last = key; const my = ++turn;   // 조건만 바꾼 것이면 답은 그대로 둔다
  if (!d.text) { box.hidden = true; box.replaceChildren(); return; }
  let out = []; try { out = await answer(d); } catch (x) { console.error(x); last = ''; } if (my !== turn) return;
  box.replaceChildren(...out); box.hidden = !out.length; box.classList.toggle('short', d.view !== 'list' && out.length > 1);   // 책꽂이와 펼쳐 보기에서는 첫 답만 보여 그림을 밀지 않는다
  if (box.classList.contains('short')) box.append(h('button.all', {type: 'button', onclick: b => { box.classList.remove('short'); b.currentTarget.remove(); }}, '답 더 보기'));
});
})();
