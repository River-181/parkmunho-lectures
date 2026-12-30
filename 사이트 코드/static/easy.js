// 간단히 보기: 제목에서 찾고, 고른 글자 크기를 기억한다. 스크립트가 꺼져도 찾기 말고는 다 된다
(() => {
  const root = document.documentElement, key = 'easy-size';
  let size = '1'; try { size = localStorage.getItem(key) || '1'; } catch {}
  root.dataset.size = size;
  const el = (tag, text, href) => { const x = document.createElement(tag); x.textContent = text; if (href) x.href = href; return x; };
  const part = (name, ...rest) => { const s = document.createElement('section'), d = document.createElement('div'); s.className = 'part'; d.append(...rest); s.append(el('h2', name), d); return s; };
  const row = (...parts) => { const li = document.createElement('li'); li.append(...parts); return li; };
  document.addEventListener('DOMContentLoaded', () => {
    const all = [...document.querySelectorAll('[data-size]')].filter(b => b.tagName === 'BUTTON');
    const mark = () => all.forEach(b => b.setAttribute('aria-pressed', b.dataset.size === root.dataset.size));
    document.querySelector('.size').hidden = false; mark();
    all.forEach(b => b.onclick = () => { root.dataset.size = b.dataset.size; try { localStorage.setItem(key, b.dataset.size); } catch {} mark(); });
    const box = document.querySelector('#found'), q = (new URLSearchParams(location.search).get('q') || '').trim();
    if (!box || !q) return;
    document.querySelector('#q').value = q; box.textContent = '찾는 중입니다.';
    const flat = s => s.toLowerCase().replace(/\s+/g, ''), words = q.split(/\s+/).map(flat);
    fetch('/easy/find.json').then(r => r.ok ? r.json() : Promise.reject()).then(D => {
      const cs = D.c.filter(c => words.some(w => flat(c) === w || (w.length > 1 && (flat(c).includes(w) || w.includes(flat(c))))));
      const vs = D.v.filter(v => { const t = flat(v[1]); return words.every(w => t.includes(w)); });
      box.replaceChildren();
      if (cs.length) { const ul = document.createElement('ul'); cs.forEach(c => ul.append(row(el('a', c, '/easy/c/' + encodeURIComponent(c) + '/')))); ul.className = 'names'; box.append(part('낱말', ul)); }
      if (vs.length) {
        const ul = document.createElement('ul'), more = el('button', '더 보기'); let n = 0;
        const add = () => { vs.slice(n, n += 50).forEach(v => { const li = row(el('a', v[1], 'https://www.youtube.com/watch?v=' + v[0]), el('small', [v[2], v[3]].filter(Boolean).join(', '))); li.className = 'vid'; ul.append(li); }); more.hidden = n >= vs.length; };
        more.type = 'button'; more.onclick = add; box.append(part(`제목에 든 영상 ${vs.length.toLocaleString()}편`, ul, more)); add();
      }
      if (!cs.length && !vs.length) box.append(el('p', `「${q}」이 든 제목을 찾지 못했습니다. 더 짧은 말로 찾아 보세요.`));
    }).catch(() => { box.textContent = '목록을 불러오지 못했습니다. 잠시 뒤에 다시 찾아 주세요.'; });
  });
})();
