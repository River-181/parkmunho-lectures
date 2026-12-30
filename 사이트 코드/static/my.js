/* 다시 왔을 때 이어서 보기. 담은 대목과 마지막으로 보던 곳을 이 브라우저(localStorage)에만 남긴다. 서버는 없다.
   영상(video.js 뒤)과 개념(sheet.js 뒤) 페이지에는 「담기」를 달고, /my/에서는 모아 보여 준다. 저장한 글은 textContent로만 넣는다 */
(() => {
const PICKS = '담은 대목', LAST = '보던 영상';
const h = (tag, a = {}, ...kids) => { const [t, ...cl] = tag.split('.'), e = document.createElement(t); if (cl.length) e.className = cl.join(' ');
  for (const k in a) if (k.startsWith('on')) e[k] = a[k]; else e.setAttribute(k, a[k]); e.append(...kids.filter(x => x != null && x !== '')); return e; };
/* 저장된 글은 믿지 않는다: 주소와 모양 이름이 되는 값은 꼴을 본다 */
const fine = x => x && typeof x.v === 'string' && /^[\w-]{1,20}$/.test(x.v) && Number.isInteger(x.t) && x.t >= 0;
const clean = x => ({v: x.v, t: x.t, k: x.k >= 1 && x.k <= 6 ? x.k | 0 : 6, title: String(x.title || ''), say: String(x.say || ''), memo: String(x.memo || ''), how: x.how === 'play' ? 'play' : 'press', at: +x.at || 0});
const readable = () => { try { localStorage.getItem(PICKS); return true; } catch { return false; } };
const get = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const set = (key, x) => { try { x == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(x)); return true; } catch { return false; } };
const picks = () => { const x = get(PICKS); return Array.isArray(x) ? x.filter(fine).map(clean) : []; };
const last = () => { const x = get(LAST); return fine(x) ? clean(x) : null; };
const same = (a, b) => a.v === b.v && a.t === b.t;
const clock = s => { const H = s / 3600 | 0, m = s % 3600 / 60 | 0, x = String(s % 60).padStart(2, '0'); return H ? H + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
const href = x => `/v/${x.v}/` + (x.t ? `?t=${x.t}` : '');
const room = +(document.documentElement.className.match(/\bk([1-6])\b/) || [0, 6])[1];
const remember = (v, t, title, k, how) => set(LAST, {v, t, k, title, how, at: Date.now()});
if (!readable()) { const box = document.getElementById('my'); if (box) box.append(h('section.block', {}, h('p', {}, '이 브라우저가 저장을 막아 두어 담거나 다시 볼 수 없다. 사이트 데이터 저장을 허용하면 된다.'), ways())); return; }

/* 담기 단추. 같은 영상의 같은 때는 한 대목이다 */
const buttons = [];
function paint() { const all = picks(); for (const [b, x] of buttons) { const on = all.some(p => same(p, x)); b.classList.toggle('on', on); b.firstChild.textContent = on ? '담음' : '담기'; } }
function button(x, under) {
  const b = h('button.my-add', {type: 'button'}, h('span', {}, '담기'), h('span.sr', {}, ` ${clock(x.t)} ${x.say}`));
  b.onclick = () => {
    document.querySelectorAll('.my-said').forEach(n => n.remove());
    const all = picks(), had = all.find(p => same(p, x)), say = (...kids) => { const p = h('p.my-said', {role: 'status'}, ...kids), open = under.querySelector(':scope>details[open]>summary'); open ? open.after(p) : under.append(p); }, go = h('a', {href: '/my/'}, '담은 곳 보기');
    if (had && had.memo) return say('메모를 적어 둔 대목이다. 빼는 것은 담은 곳에서 한다. ', go);
    if (!set(PICKS, had ? all.filter(p => !same(p, x)) : [...all, {...x, at: Date.now()}])) return say('저장하지 못했다. 브라우저가 저장을 막고 있다.');
    paint(); if (!had) say('이 브라우저에 담았다. ', go);
  };
  buttons.push([b, x]); return b;
}

/* 영상 한 편 */
const art = document.querySelector('article[data-video]');
if (art) {
  const v = art.dataset.video, title = art.querySelector('h1').textContent.trim();
  const words = li => { const hd = li.querySelector('summary>span, .hd'); if (!hd) return ''; const a = [...hd.querySelectorAll('a')]; return a.length ? a.map(x => x.textContent).join(', ') : hd.textContent.trim(); };
  document.querySelectorAll('ol.times>li').forEach(li => { const t = li.querySelector(':scope>.t'); if (!t) return; li.classList.add('my-row'); li.append(button({v, t: +t.dataset.t, k: room, title, say: words(li)}, li)); });
  /* 보던 곳. 재생창이 때를 알려 주면 그 때를, 아니면 누른 때를 남긴다. 페이지를 열기만 한 것은 남기지 않는다 */
  const asked = new URLSearchParams(location.search).get('t');
  const was = last();   // 같은 영상에서 실제로 재생한 때는 주소의 때(이어 보기 링크, 새로 고침)가 덮지 않는다
  if (/^\d+$/.test(asked || '') && !(was && was.v === v && was.how === 'play')) remember(v, +asked, title, room, 'press');
  document.addEventListener('click', e => { if (!e.target.closest('[data-t], .pic-time svg')) return;
    remember(v, +(new URL(document.getElementById('yt').href).searchParams.get('t') || 0), title, room, 'press'); });   // video.js가 먼저 이 주소를 고쳐 둔다
  let played = false, wrote = -1;   // 멈춰 둔 창이 같은 때를 거듭 써서 다른 창의 기록을 덮거나, 지운 기록을 되살리지 않게
  const now = () => { try { const p = window.YT.get('player'), s = p.getPlayerState(); if (s === 1) played = true; if (!played || (s !== 1 && s !== 2)) return;
    const t = Math.floor(p.getCurrentTime()); if (t !== wrote) { wrote = t; remember(v, t, title, room, 'play'); } } catch {} };
  setInterval(now, 5000); addEventListener('pagehide', now);
}

/* 개념: 이어진 개념과 먼저 들을 대목의 「듣기」 옆에 */
document.querySelectorAll('.ties2 a.hear, .picks3 a.hear').forEach(a => {
  let c; try { c = JSON.parse(a.dataset.cue); } catch { return; }
  const line = h('div.my-line'); a.before(line);
  line.append(a, button({v: c.v, t: c.t | 0, k: room, title: c.title, say: c.say || ''}, line));
});
/* 대목 창(sheet.js)에서 들은 것: 창 안의 재생창은 때를 알려 주지 않으므로 연 대목의 때를 남긴다 */
if (document.querySelector('.hear')) document.addEventListener('click', e => {
  if (!e.target.closest('a.hear, #sheet .q2 button')) return;
  const f = document.querySelector('#sheet[open] iframe'); if (!f) return;
  const u = new URL(f.src); remember(u.pathname.split('/').pop(), +u.searchParams.get('start') || 0, f.title, room, 'press');
});

if (buttons.length) { paint(); addEventListener('storage', paint); addEventListener('pageshow', paint); }

/* /my/ */
function ways() { return h('p.my-ways', {}, h('a.act', {href: '/c/'}, '개념에서 고르기'), h('a.act', {href: '/library/'}, '자료실에서 영상 고르기')); }
const box = document.getElementById('my'); if (!box) return;
const head = (text, ...side) => h('div.rhead', {}, h('h2', {tabindex: '-1'}, text), ...side);
/* 담은 것은 영상마다 묶는다. 방금 담은 영상이 위, 영상 안에서는 때 차례 */
const groups = all => { const m = new Map(); for (const p of [...all].sort((a, b) => b.at - a.at)) (m.get(p.v) || m.set(p.v, []).get(p.v)).push(p); return [...m.values()].map(g => g.sort((a, b) => a.t - b.t)); };
const asText = () => '박문호 아카이브에서 담은 대목. 대목의 말은 이 사이트가 쓴 안내이고 박문호 박사의 말 그대로가 아니다.\n\n' + groups(picks()).map(g =>
  g[0].title + '\n' + g.map(p => `- ${clock(p.t)} ${p.say}\n  https://youtu.be/${p.v}${p.t ? '?t=' + p.t : ''}` + (p.memo.trim() ? '\n  메모: ' + p.memo.trim().replace(/\n/g, '\n  ') : '')).join('\n')).join('\n\n');
function row(p) {
  const memo = h('textarea', {rows: '1', maxlength: '1000', placeholder: '한 줄 메모', 'aria-label': `${clock(p.t)} 대목의 메모`}); memo.value = p.memo;
  const note = h('p.my-said', {role: 'status'});
  memo.oninput = () => { note.textContent = set(PICKS, picks().map(x => same(x, p) ? {...x, memo: memo.value} : x)) ? '' : '저장하지 못했다. 이 메모는 페이지를 닫으면 사라진다.'; };
  const li = h(`li.s${p.k}`, {}), off = h('button.my-off', {type: 'button'}, '빼기', h('span.sr', {}, ` ${clock(p.t)} ${p.say}`));
  off.onclick = () => {
    const was = picks().find(x => same(x, p)) || p;
    if (!set(PICKS, picks().filter(x => !same(x, p)))) { note.textContent = '저장하지 못해 빼지 못했다.'; return; }
    const back = h('button.act', {type: 'button'}, '되돌리기'), gone = h(`li.gone.s${p.k}`, {role: 'status'}, h('span', {}, `${clock(p.t)} 대목을 뺐다.`), back);
    back.onclick = () => { if (!set(PICKS, [...picks().filter(x => !same(x, p)), was])) return; const again = row(was); gone.replaceWith(again); empty(); again.querySelector('.my-off').focus(); };
    const sec = li.closest('section'), empty = () => { const none = !picks().length; sec.querySelector('.my-none').hidden = !none; sec.querySelector('.rhead .act').hidden = none; };   // 다 뺐으면 다음에 할 일을 알려 준다
    li.replaceWith(gone); back.focus(); empty();
  };
  li.append(h('a.my-at', {href: href(p)}, clock(p.t)), h('p.hd', {}, p.say), off, memo, note);
  return li;
}
const top1 = h('div'), rest = h('div'); box.append(top1, rest);
/* 이어 볼 곳은 따로 그린다. 다른 창에서 영상을 트는 동안에도 여기서 쓰던 메모 칸은 그대로 있어야 한다 */
function resume() {
  const l = last(); top1.replaceChildren();
  if (l) top1.append(h('section.block', {}, head('이어 보기', h('button.my-off', {type: 'button', onclick: () => { set(LAST, null); resume(); }}, '이 기록 지우기')),
    h(`a.my-last.s${l.k}`, {href: href(l)}, h('b', {}, l.title), h('span', {}, l.how === 'play' ? `${clock(l.t)}쯤까지 재생했다` : l.t ? `마지막으로 누른 대목은 ${clock(l.t)}` : '처음부터 눌렀다'))));
}
function draw() {
  const all = picks(); resume(); rest.replaceChildren();
  if (!all.length) { rest.append(h('section.block', {}, head('담은 대목'), h('p.my-empty', {}, '영상이나 개념 페이지에서 대목 옆의 「담기」를 누르면 여기에 모인다.'), ways())); return; }
  const out = h('div'), copy = h('button.act', {type: 'button'}, '글로 복사');
  copy.onclick = async () => { const text = asText();
    try { await navigator.clipboard.writeText(text); out.replaceChildren(h('p.my-said', {role: 'status'}, '복사했다.')); }
    catch { const a = h('textarea.my-all', {readonly: '', rows: '8', 'aria-label': '담은 대목 글'}); a.value = text; out.replaceChildren(h('p.my-said', {role: 'status'}, '아래 글을 골라 복사한다.'), a); a.select(); } };
  rest.append(h('section.block', {}, head('담은 대목', copy), out, h('p.small.my-ours', {}, '대목의 말은 이 사이트가 쓴 안내다. 박문호 박사의 말 그대로가 아니다.'),
    h('ul.my-list', {}, ...groups(all).map(g => h('li', {}, h('h3', {}, h('a', {href: `/v/${g[0].v}/`}, g[0].title)), h('ol', {}, ...g.map(row))))), h('div.my-none', {hidden: ''}, h('p.my-empty', {}, '담은 대목을 모두 뺐다. 다시 담으려면 대목 옆의 「담기」를 누르면 된다.'), ways())));
}
draw();
addEventListener('storage', e => e.key === LAST ? resume() : rest.contains(document.activeElement) && document.activeElement.matches('textarea') || draw());
addEventListener('pageshow', e => e.persisted && draw());
})();
