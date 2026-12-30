/* 개념(/c/): 물음을 고르면 개념을 하나씩 건너간다(#물음/차례). 표의 칸을 누르면 그 자리에서 이어진 말이 열린다(#개념) */
(() => {
const {h, hear, josa} = Sheet, $ = (s, o = document) => o.querySelector(s), D = JSON.parse($('#data').textContent), {C, R, cues, paths} = D;   // C: 이름, 방, 풀이, 편수. R: 번호, 주어, 목적어, 목적어 칸의 말, 주어 칸의 말
const at = w => C.findIndex(c => c[0] === w), still = matchMedia('(prefers-reduced-motion:reduce)').matches, cHref = (i, p) => `/c/${encodeURIComponent(C[i][0])}/` + (p != null ? '#' + p : '');
const asks = $('#asks'), walk = $('#walk'), wall = $('#wall'), tile = i => $(`[data-i="${i}"]`, wall);
let dots, cur = -1;
const go = (p, s) => { location.hash = `${p + 1}/${s + 1}`; }, queue = (P, s) => {   // 창에 줄 대목들. 다음 개념은 늘 지금 자리(s)보다 앞에 있는 것이다
  const now = C[P.stops[Math.min(s, P.stops.length - 1)]][0], to = n => n < P.stops.length ? [C[P.stops[n]][0], C[P.stops[n]][1], `#${paths.indexOf(P) + 1}/${n + 1}`] : null;
  return [...P.rels.map((i, j) => { const n = Math.max(j, s) + 1; return {...cues[i], now, to: to(n), why: n > j + 1 && P.rels[n - 1] ? cues[P.rels[n - 1]].say : ''}; }), ...(P.last ? [{...P.last, now}] : [])];
};
asks.addEventListener('click', e => { const a = e.target.closest('.ask1'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); location.hash = a.dataset.go; });

function quiz(P) {   // 문장에서 다음 개념을 비워 둔다. 같은 말이 또 나오면 그 자리도 가린다
  return h('ol.recall', {}, P.rels.map((r, k) => { const w = C[P.stops[k + 1]][0], [a, ...z] = cues[r].say.split(w);
    const b = h('button', {type: 'button', 'aria-expanded': 'false', 'aria-label': '빈칸 열기', onclick: () => { b.textContent = w; b.setAttribute('aria-expanded', 'true'); b.removeAttribute('aria-label'); }}, '\u00a0');
    return h('li', {}, z.length ? [a, b, z.join('○○')] : [cues[r].say + ' 이 말로 이어지는 다음 개념은 ', b]); }));
}
function step(m) {
  const p = m ? m[1] - 1 : -1, P = paths[p]; asks.hidden = !!P; walk.hidden = !P; document.body.classList.toggle('walking', !!P); if (!P) { cur = -1; dots = null; walk.replaceChildren(); return; }
  const cs = P.stops, s = Math.max(0, Math.min(m[2] - 1, cs.length)), end = s === cs.length, c = cs[Math.min(s, cs.length - 1)], q = queue(P, s), first = cur < 0; walk.className = 'walk s' + C[c][1];
  const all = hear(q[0], q, 0); all.textContent = '대목만 이어 듣기';
  const bar = h('div.rhead.bar', {}, h('h2', {}, P.q), h('span.tools', {}, all, h('a', {href: '#asks'}, '다른 물음'))), nav = h('nav.stops', {'aria-label': '지나는 개념'}, cs.map((x, k) => h('button', {type: 'button', 'aria-current': k === s && 'step', onclick: () => go(p, k)}, C[x][0])), h('button', {type: 'button', 'aria-current': end && 'step', onclick: () => go(p, cs.length)}, '떠올려 보기'));
  if (end) { dots = null; walk.replaceChildren(bar, nav, h('div.scene', {}, h('div', {}, h('h2.big2', {tabindex: '-1', id: 'here'}, '떠올려 보기'), h('p', {}, '빈칸에 들어갈 개념을 먼저 말해 보고 눌러 확인한다.'), quiz(P)),
    h('div', {}, h('p.plain', {}, '다음에는'), h('ul.after2', {}, paths.map((x, k) => k !== p && h('li', {}, h('button', {type: 'button', onclick: () => go(k, 0)}, x.q))))))); }
  else {
    const k = s < cs.length - 1 ? s : P.last ? q.length - 1 : -1, link = q[k], keep = !first && dots && $('.scene .dots', walk), word = C[c][0];
    const right = h('div', {}, h('p.plain', {}, C[c][2]), 
      link && h('div.link', {}, h('p.say2', {}, link.say), hear(link, q, k), link.note && h('p.note2', {}, h('b', {}, '다른 설명도 있다. '), link.note + '. ', link.src && h('a', {href: link.src, rel: 'noopener'}, '근거'))),
      h('div.acts', {}, h('a.btn', {href: cHref(c, p + 1)}, `${word} 더 보기`), s ? h('button.btn', {type: 'button', onclick: () => go(p, s - 1)}, `앞: ${C[cs[s - 1]][0]}`) : null, h('button.btn.fill', {type: 'button', id: 'next', onclick: () => go(p, s + 1)}, s < cs.length - 1 ? `다음: ${C[cs[s + 1]][0]}` : '마지막: 떠올려 보기')));
    const box = keep || h('div.dots', {role: 'img', tabindex: '-1'}); box.setAttribute('aria-label', word);
    walk.replaceChildren(bar, nav, h('div.scene', {}, h('div', {}, h('h3.sr', {'aria-live': 'polite'}, word), box, h('p.who2', {}, `점 하나가 「${word}」${josa(word, '을', '를').slice(word.length)} 말하는 영상 한 편이다. 모두 ${C[c][3].toLocaleString()}편.`)), right));
    if (!keep) dots = new Dots(box); const d = dots; d.show(word).catch(() => { box.replaceChildren(h('h3', {}, word)); if (dots === d) dots = null; });   // 못 불러오면 글자로
  }
  if (first || walk.getBoundingClientRect().top < -40) scrollTo({top: 0, behavior: 'instant'}); if (!first) $('#next, #here')?.focus({preventScroll: true}); cur = p;
}

wall.addEventListener('click', e => { const t = e.target.closest('.tile'); if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const i = +t.dataset.i, on = t.classList.contains('on'); history.pushState(null, '', on ? location.pathname : '#' + encodeURIComponent(C[i][0])); show(); });
wall.querySelectorAll('.tile').forEach(t => { t.setAttribute('role', 'button'); t.setAttribute('aria-expanded', 'false'); t.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); t.click(); } }; });
function open(i) {
  $('.open1', wall)?.remove(); wall.querySelectorAll('.verb').forEach(x => x.remove()); wall.classList.toggle('picked', i >= 0);
  wall.querySelectorAll('.tile').forEach(t => { t.classList.remove('on', 'near'); t.setAttribute('aria-expanded', 'false'); }); if (i < 0) return;
  const [name, k, plain] = C[i], rs = R.filter(r => r[1] === i || r[2] === i), by = new Map(); rs.forEach(r => { const o = r[1] === i ? r[2] : r[1]; if (!by.has(o)) by.set(o, r[1] === i ? r[3] : r[4]); });
  for (const [o, say] of by) { tile(o).classList.add('near'); tile(o).append(h('span.verb', {}, say)); }
  const me = tile(i), q = rs.map(r => cues[r[0]]); me.classList.add('on'); me.setAttribute('aria-expanded', 'true');
  const line = [...me.parentNode.querySelectorAll('.tile')].filter(t => t.offsetTop === me.offsetTop).pop();   // 누른 칸이 있는 줄 바로 아래에 연다
  line.after(h('section.open1', {cls: 's' + k, 'aria-label': name}, h('div.rhead', {}, h('h3', {}, name), h('a.act', {href: cHref(i)}, '자세히 보기')), h('p.plain', {}, plain),
    q.length ? [h('ul.rels', {}, q.slice(0, 2).map((c, n) => h('li', {}, h('p', {}, c.say), hear(c, q, n)))), q.length > 2 && h('p.small', {}, `이어진 말 ${q.length}개 가운데 둘`)]
      : h('p.none', {}, '다른 개념과 이어지는 박사의 말을 아직 확인하지 못했다. 이 말을 하는 영상은 자세히 보기에 있다.')));
  const b = $('.open1', wall).getBoundingClientRect(), y = me.getBoundingClientRect().top; if (y < 0) scrollBy({top: y - 60}); else if (b.bottom > innerHeight) scrollBy({top: Math.min(b.bottom - innerHeight + 20, y - 60), behavior: still ? 'auto' : 'smooth'});
}
function show() { let w = ''; try { w = decodeURIComponent(location.hash.slice(1)); } catch {} step(w.match(/^(\d+)\/(\d+)$/)); open(at(w)); if (w === 'asks') history.replaceState(null, '', location.pathname); if (w === 'all') $('#all').scrollIntoView({behavior: 'instant'}); }   // 걷다가 표로 오면 물음 목록이 다시 펼쳐진 뒤에 내려간다
let was = innerWidth; addEventListener('resize', () => { if (innerWidth !== was) { was = innerWidth; const t = $('.tile.on', wall); if (t) open(+t.dataset.i); } });
addEventListener('hashchange', show); addEventListener('popstate', show); show();
})();
