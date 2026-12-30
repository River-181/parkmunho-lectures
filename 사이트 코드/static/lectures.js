/* 강의(/series/): 주소의 #강좌/회 를 펴고, 한 번에 한 회만 편다. 「들음」은 이 브라우저에만 남긴다 */
(() => {
const all = [...document.querySelectorAll('.hoe')], KEY = '들은 강', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }, heard = new Set(read());
document.querySelectorAll('.inside input').forEach(i => { i.checked = heard.has(i.value); i.onchange = () => { i.checked ? heard.add(i.value) : heard.delete(i.value); try { localStorage.setItem(KEY, JSON.stringify([...heard])); } catch {} }; });
const show = () => { let w = ''; try { w = decodeURIComponent(location.hash.slice(1)); } catch {} const it = w && document.getElementById(w); if (!it) return; if (it.matches('.hoe')) it.open = true; it.scrollIntoView({block: 'start', behavior: 'instant'}); };
/* 칸을 누르면 그 회를 펴고 그 강의 줄을 보여 준다(좁은 화면은 칸에 주제가 없다) */
let want = null;
const hit = d => { if (!want || !d.contains(want)) return; document.querySelectorAll('.inside li.hit').forEach(x => x.classList.remove('hit')); want.classList.add('hit'); want.scrollIntoView({block: 'center', behavior: 'instant'}); want = null; };
all.forEach(d => d.querySelectorAll('.cell[data-g]').forEach(c => c.addEventListener('click', e => { e.preventDefault(); want = d.querySelector(`.inside li[data-g="${c.dataset.g}"]`); if (d.open) hit(d); else d.open = true; })));
all.forEach(d => d.addEventListener('toggle', () => { const mine = '#' + d.id.split('/').map(encodeURIComponent).join('/');
  if (d.open) { all.forEach(o => o !== d && (o.open = false)); if (decodeURIComponent(location.hash) !== '#' + d.id) history.replaceState(null, '', mine); if (d.getBoundingClientRect().top < 0) d.scrollIntoView({block: 'start', behavior: 'instant'}); }
  else if (decodeURIComponent(location.hash) === '#' + d.id) history.replaceState(null, '', location.pathname);
  if (d.open) hit(d); }));
addEventListener('hashchange', show); show();
})();
