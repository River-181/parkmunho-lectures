/* 전체 지도: 개념을 한 줄로 세우고, 확인된 관계만 실로 잇는다 */
(() => {
const $ = s => document.querySelector(s), D = JSON.parse($('#data').textContent), NS = 'http://www.w3.org/2000/svg';
const C = D.C.map(([w, g, n, plain], i) => ({w, g, n, plain, i})), N = C.length, E = D.R.map(([a, b, say, v, t, title, note, src, cue]) => ({a, b, say, v, t, title, note, src, cue}));
const adj = C.map(() => []); E.forEach(e => { adj[e.a].push([e.b, e]); adj[e.b].push([e.a, e]); });
const at = w => C.findIndex(c => c.w === w), top = Math.max(...C.map(c => c.n)), world = $('#world'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, a, p, x) => { const o = document.createElementNS(NS, t); for (const k in a) o.setAttribute(k, a[k]); if (x != null) o.textContent = x; if (p) p.append(o); return o; };
const mk = (t, c, x) => { const o = document.createElement(t); if (c) o.className = c; if (x != null) o.textContent = x; return o; };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const clock = s => { const h = s / 3600 | 0, m = (s % 3600) / 60 | 0, p = x => String(x).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(s % 60 | 0); };

/* 길 찾기: 먼저 의식 쪽으로만 가 보고, 없으면 거슬러서도 간다. 여기저기 붙는 개념은 덜 지난다 */
function find(s, t) {
  const back = s > t; if (back) [s, t] = [t, s];
  const run = ahead => {
    const d = Array(N).fill(Infinity), pv = [], done = new Set(); d[s] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i < N; i++) if (!done.has(i) && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
      if (u < 0) return null; if (u === t) break; done.add(u);
      for (const [v, e] of adj[u]) { if (ahead && v < u) continue; const c = d[u] + 1 + (v === t ? 0 : adj[v].length * .1); if (c < d[v]) { d[v] = c; pv[v] = [u, e]; } }
    }
    const r = []; for (let v = t; v !== s; v = pv[v][0]) r.unshift([pv[v][0], v, pv[v][1]]); return r;
  };
  const r = run(true) || run(false); return r && back ? r.reverse().map(([a, b, e]) => [b, a, e]) : r;
}
const edge = (a, b) => (adj[a].find(x => x[0] === b) || [])[1];
const opening = D.open.slice(1).map((b, k) => [D.open[k], b, edge(D.open[k], b)]);

let A = -1, Z = -1, path = null, tall, W, H, frame;
const pos = i => (i + .5) / N * (tall ? H : W), base = () => tall ? 104 : H - 128;
const rad = c => 3 + Math.sqrt(c.n / top) * (tall ? 7 : 6.5);
const xy = (u, h) => tall ? [base() + h, u] : [u, base() - h];
const lift = e => { const s = Math.abs(pos(e.a) - pos(e.b)); return Math.min(tall ? (W - base() - 14) * 1.33 : (base() - 64) * 1.33, s * (!tall ? .68 : W > 600 ? .62 : .32) + 16); };
const bez = e => { const p = pos(Math.min(e.a, e.b)), q = pos(Math.max(e.a, e.b)), h = lift(e); return [xy(p, 0), xy(p, h), xy(q, h), xy(q, 0)]; };
const dOf = e => { const [a, b, c, d] = bez(e); return `M${a}C${b} ${c} ${d}`; };

function draw() {
  tall = innerWidth < 1100; world.classList.toggle('tall', tall); W = world.clientWidth; H = world.clientHeight;
  const on = new Set(path ? path.flatMap(x => [x[0], x[1]]) : [A, Z, ...(Z < 0 && A >= 0 ? adj[A].map(x => x[0]) : [])]), lit = path ? path.map(x => x[2]) : Z < 0 && A >= 0 ? adj[A].map(x => x[1]) : [];
  const focus = document.activeElement?.dataset?.i, box = $('#line'); box.textContent = '';
  const s = el('svg', {width: W, height: H, role: 'group', 'aria-label': '우주에서 의식까지 한 줄로 세운 개념'}, box), defs = el('defs', {}, s);
  for (const id of ['ink', 'lit']) {   // 선이 방을 지날 때마다 그 방의 색으로 바뀐다
    const g = el('linearGradient', {id: 'g-' + id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: tall ? 0 : W, y2: tall ? H : 0}, defs); let k = 0;
    for (let r = 0; r < 5; r++) { const n = C.filter(c => c.g === r).length; for (const o of [k, k + n]) el('stop', {offset: o / N, class: `s${r + 1} stop-${id}`}, g); k += n; }
  }
  E.forEach(e => lit.includes(e) || el('path', {class: 'tie', d: dOf(e), stroke: 'url(#g-ink)'}, s));
  const [x1, y1] = xy(0, 0), [x2, y2] = xy(tall ? H : W, 0);
  el('path', {d: `M${x1} ${y1}L${x2} ${y2 + (tall ? 0 : .01)}`, stroke: 'url(#g-ink)', class: 'axis'}, s);
  lit.forEach(e => { const p = el('path', {class: 'tie on', d: dOf(e), stroke: 'url(#g-lit)'}, s);
    if (path && !still) { const n = p.getTotalLength(), k = path.findIndex(x => x[2] === e), rev = path[k][0] > path[k][1]; const an = p.animate([{strokeDasharray: n, strokeDashoffset: rev ? -n : n}, {strokeDasharray: n, strokeDashoffset: 0}], {duration: 420, delay: k * 380, fill: 'backwards', easing: 'ease-in-out'}); setTimeout(() => an.finish(), k * 380 + 600); } });
  C.forEach((c, i) => {
    const [x, y] = xy(pos(i), 0), o = on.has(i), end = i === A || i === Z, none = !adj[i].length;
    const g = el('g', {class: `dot s${c.g + 1}${o ? ' on' : ''}${end ? ' end' : ''}${none ? ' none' : ''}`, transform: `translate(${x},${y})`, tabindex: 0, role: 'button', 'data-i': i, 'aria-pressed': end, 'aria-label': `${c.w}, 이어진 개념 ${new Set(adj[i].map(x => x[0])).size}개`}, s);
    if (tall) el('rect', {x: -base(), y: -H / N / 2, width: base() + 16, height: H / N, class: 'hit'}, g); else el('rect', {x: -W / N / 2, y: -16, width: W / N, height: 140, class: 'hit'}, g);
    el('circle', {r: rad(c) * (o ? 1.2 : 1)}, g); el('title', {}, g, `${c.w}: ${c.plain}. 말하는 영상 ${c.n.toLocaleString()}편`);
    if (tall) el('text', {x: -20, y: 5.5, 'text-anchor': 'end'}, g, c.w);
    else if (/^[A-Z]/.test(c.w)) el('text', {transform: 'translate(5.5,20) rotate(90)', x: 0, y: 11, 'dominant-baseline': 'auto', class: 'latin'}, g, c.w);
    else [...c.w].forEach((ch, k) => el('text', {y: 32 + k * 16.5, 'text-anchor': 'middle'}, g, ch));
    const go = () => tap(i); g.onclick = go; g.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
  });
  if (focus != null) box.querySelector(`[data-i="${focus}"]`)?.focus({preventScroll: true});
  dust(lit);
}

/* 고른 실 둘레에 점을 뿌린다 */
function dust(lit) {
  cancelAnimationFrame(frame);
  const cv = $('#dust'), r = Math.min(devicePixelRatio || 1, 2), g = cv.getContext('2d'); cv.width = W * r; cv.height = H * r; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.scale(r, r);
  const cols = [1, 2, 3, 4, 5].map(k => getComputedStyle(document.querySelector('.room.s' + k)).getPropertyValue('--lt')); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, norm = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const P = []; lit.forEach((e, k) => { const [a, b, c, d] = bez(e), rev = path && path[k][0] > path[k][1], n = Math.min(520, 60 + Math.hypot(d[0] - a[0], d[1] - a[1]) * (path ? 1.5 : .5));
    for (let j = 0; j < n; j++) { const t = rnd(), u = 1 - t, f = i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i], sp = (path ? 26 : 12) * Math.sin(Math.PI * t) + 3;
      const x = f(0) + norm() * sp, y = f(1) + norm() * sp, i = Math.max(0, Math.min(N - 1, Math.floor((tall ? y / H : x / W) * N))); P.push([x, y, .5 + rnd() * rnd() * 1.9, cols[C[i].g], path ? k * 380 + (rev ? u : t) * 420 : 0]); } });
  const t0 = performance.now(), last = Math.max(0, ...P.map(p => p[4]));
  const step = now => { const T = still ? 1e9 : now - t0; g.clearRect(0, 0, W, H); for (const [x, y, q, col, when] of P) { if (T < when) continue; g.globalAlpha = Math.min(1, (T - when) / 300) * .8; g.fillStyle = col; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } if (T < last + 320) frame = requestAnimationFrame(step); };
  step(t0); 
}

function card(word, room, e) {
  const li = mk('li', 's' + (room + 1)); li.append(mk('h2', '', word), mk('p', 'what', e.say + '.'));
  if (e.note) { const p = mk('p', 'now'); p.append(mk('b', '', '알아 둘 점'), ' ' + e.note + '. '); if (e.src) { const a = mk('a', '', '근거'); a.href = e.src; a.rel = 'noopener'; p.append(a); } li.append(p); }
  const a = mk('a', 'src'); a.href = `/v/${e.v}/?t=${e.t}`; a.append(mk('b', '', clock(e.t)), ' ' + e.title); li.append(a); return li;
}
function tell() {
  const sum = $('#sum'), way = $('#way'); way.textContent = ''; way.className = path ? 'route' : 'near'; way.scrollLeft = 0;
  if (path) { sum.textContent = `이어진 말 ${path.length}개를 지난다`; way.style.setProperty('--k', path.length); path.forEach(([a, b, e]) => way.append(card(`${josa(C[a].w, '과', '와')} ${C[b].w}`, C[b].g, e))); }
  else if (Z >= 0) sum.textContent = `${josa(C[A].w, '과', '와')} ${C[Z].w} 사이에는 아직 확인된 길이 없다`;
  else if (!adj[A].length) sum.textContent = `${C[A].plain}. 아직 이어지지 않았다`;
  else { sum.textContent = `${C[A].plain}. 이어진 말 ${adj[A].length}개`; adj[A].slice().sort((x, y) => x[0] - y[0]).forEach(([v, e]) => way.append(card(C[v].w, C[v].g, e))); }
  const acts = mk('span', 'acts'); sum.replaceChildren(mk('b', '', sum.textContent), acts);   // 제목 하나, 오른쪽에 단추
  if (A >= 0) for (const i of Z < 0 ? [A] : [A, Z]) { const a = mk('a', '', `${C[i].w} 자세히 보기`); a.href = `/c/${encodeURIComponent(C[i].w)}/`; acts.append(a); }
  const n = queue().length; if (n > 1 && window.Sheet) { const b = mk('button', 'hear', '대목을 차례로 듣기'); b.type = 'button'; b.onclick = () => Sheet.play(queue(), 0, b); acts.append(b); }
}
/* 카드의 대목은 그 자리에서 창으로 연다. 앞뒤 대목은 지금 보이는 카드의 차례다 */
const queue = () => (path ? path.map(x => x[2]) : Z < 0 && A >= 0 ? adj[A].slice().sort((x, y) => x[0] - y[0]).map(x => x[1]) : []).map(e => e.cue).filter(Boolean);
$('#way').addEventListener('click', ev => { const a = ev.target.closest('a.src'), q = queue(); if (!a || !window.Sheet || q.length !== $('#way').children.length || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return; ev.preventDefault(); Sheet.play(q, [...$('#way').children].indexOf(a.closest('li')), a); });
function set(a, z, given) {
  A = a; Z = z === a ? -1 : z; path = Z < 0 ? null : given || find(A, Z);
  $('#a').value = C[A].w; $('#b').value = Z < 0 ? '' : C[Z].w; document.querySelectorAll('.other button').forEach(b => b.setAttribute('aria-pressed', at(b.dataset.a) === A && at(b.dataset.b) === Z));
  draw(); tell();
}
const mark = () => history.replaceState(null, '', '#' + encodeURIComponent(C[A].w) + (Z < 0 ? '' : '/' + encodeURIComponent(C[Z].w)));
const see = () => { if (tall) scrollTo({top: world.getBoundingClientRect().top + scrollY + pos(Z < 0 ? A : Math.min(A, Z)) - 150, behavior: still ? 'auto' : 'smooth'}); };   // 세로일 때는 고른 곳이 화면 밖에 있을 수 있다
const pick = (a, z) => { set(a, z); mark(); }, tap = i => Z >= 0 || i === A ? pick(i, -1) : pick(A, i);
$('#a').onchange = e => { pick(at(e.target.value), Z); see(); }; $('#b').onchange = e => { pick(A, at(e.target.value)); see(); };
document.querySelectorAll('.other button').forEach(b => b.onclick = () => { pick(at(b.dataset.a), at(b.dataset.b)); see(); });
function start() { const [a, b] = location.hash.slice(1).split('/').map(x => { try { return at(decodeURIComponent(x)); } catch { return -1; } }); if (a >= 0) { set(a, b >= 0 ? b : -1); see(); } else if (opening.length) set(D.open[0], D.open[D.open.length - 1], opening); else set(E[0].a, E[0].b); }
addEventListener('hashchange', start); let was = innerWidth; addEventListener('resize', () => { if (innerWidth !== was || !tall) { was = innerWidth; draw(); } });
start(); document.fonts?.ready.then(draw);
})();
