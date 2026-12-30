/* 대목을 그 자리에서 여는 창. 「듣기」는 모두 영상 페이지로 가는 링크이고, 이 글이 있으면 창으로 연다.
   줄: <a class="hear" href="/v/영상/?t=초" data-cue='{...}'>. 가까운 [data-queue] 안의 것들이 앞뒤 대목이 된다 */
window.Sheet = (() => {
  const h = (tag, a = {}, ...kids) => {
    const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' ');
    for (const k in a) if (a[k] === false || a[k] == null) continue; else if (k.startsWith('on')) e[k] = a[k]; else if (k === 'cls') e.className += ' ' + a[k]; else e.setAttribute(k, a[k] === true ? '' : a[k]);
    e.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '')); return e;
  };
  const $ = (s, o = document) => o.querySelector(s), two = x => String(x).padStart(2, '0');
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const clock = s => { const H = s / 3600 | 0, m = (s % 3600) / 60 | 0; return (H ? H + ':' + two(m) : m) + ':' + two(s % 60 | 0); };
  const said = s => { const H = s / 3600 | 0, m = (s % 3600) / 60 | 0, r = s % 60 | 0; return [H && H + '시간', m && m + '분', (r || !(H || m)) && r + '초'].filter(Boolean).join(' '); };   // 출처 글의 때
  const cues = new WeakMap(), of = a => { if (!cues.has(a) && a.dataset.cue) cues.set(a, JSON.parse(a.dataset.cue)); return cues.get(a); };
  let from;
  /* 대목 다음에 갈 개념 하나. 보고 있던 개념과 이어진 대목이면 그 다른 쪽, 물음을 걷는 중이면 다음 개념, 아니면 만들 때 골라 둔 것 */
  const here = () => { try { return decodeURIComponent((location.pathname.match(/^\/c\/([^/]+)/) || [, location.hash.slice(1)])[1]); } catch { return ''; } };
  function onward(c) {
    const P = c.now || here(), i = c.now ? -1 : (c.ends || []).findIndex(x => x[0] === P), href = w => `/c/${encodeURIComponent(w)}/`; let t, line, to;
    if (c.to) { t = c.to; to = t[2]; line = c.why || '위 문장으로 이어지는 개념이다.'; }
    else if (i >= 0) { t = c.ends[1 - i]; line = `위 문장이 「${P}」${josa(P, '과', '와').slice(P.length)} 「${t[0]}」${josa(t[0], '을', '를').slice(t[0].length)} 잇는다.`; }
    else if ((t = (c.next || []).find(x => x[0] !== P))) line = t[2];
    if (!t) return h('div.onto', {}, h('a', {href: '/c/'}, h('b', {}, '개념에서 물음 고르기')));
    const tied = c.to || i >= 0 || t[3];
    return h('div.onto', {}, h('p.meta', {}, tied ? '이어진 다음 개념' : '같은 방의 다른 개념'), h('a', {cls: 's' + t[1], href: to || href(t[0])}, h('b', {}, t[0]), h('span', {}, line)));
  }

  function play(q, k = 0, opener) {
    if (opener) from = opener; const c = q[k];
    let d = $('#sheet'); if (!d) { d = h('dialog', {id: 'sheet', 'aria-label': '대목 듣기'}); document.body.append(d); }
    const url = `https://youtu.be/${c.v}` + (c.t ? `?t=${c.t}` : ''), quote = c.head + (c.t ? said(c.t) + ', ' : '') + url;
    const copy = h('button', {type: 'button', onclick: async () => { let ok = true; try { await navigator.clipboard.writeText(quote); } catch { ok = false; } copy.textContent = ok ? '복사했다' : '아래 글을 골라 복사한다'; $('.quote', d)?.remove(); $('.acts', d).after(h('p.quote', {}, quote)); }}, '출처 복사');
    d.replaceChildren(h('div.sh', {}, h('p', {}, c.t ? `${clock(c.t)}부터` : '처음부터'), h('button', {type: 'button', onclick: shut}, '닫고 보던 곳으로')),
      h('div.vid', {}, h('iframe', {src: `https://www.youtube-nocookie.com/embed/${c.v}?start=${c.t}&autoplay=1&rel=0`, title: c.title, allow: 'autoplay; encrypted-media; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin'})),
      h('div.in', {}, c.say && h('p.w', {}, c.say), c.ours && h('p.meta', {}, '이 문장은 박사의 설명을 이 사이트가 줄여 쓴 것이다.'), c.note && h('p.note2', {}, h('b', {}, '다른 설명도 있다. '), c.note + '. ', c.src && h('a', {href: c.src, rel: 'noopener', target: '_blank'}, '근거')),
        h('p.meta', {}, [c.title, c.ch, c.when && `${c.when} ${c.what}`, c.len && '전체 ' + c.len, !c.own && '다른 사람이 만든 영상'].filter(Boolean).join(', ')),
        onward(c),
        c.near?.length ? h('div.near', {}, h('p.meta', {}, '이 무렵 함께 나온 개념'), h('div.chips2', {}, c.near.map(([w, r]) => h('a', {cls: 's' + r, href: `/c/${encodeURIComponent(w)}/`}, w)))) : null,
        h('div.acts', {}, copy, h('a', {href: `/v/${c.v}/` + (c.t ? `?t=${c.t}` : '')}, '이 영상의 페이지'), h('a', {href: url, target: '_blank', rel: 'noopener'}, '유튜브에서 열기')),
        q.length > 1 ? h('div.q2', {}, h('button', {type: 'button', disabled: !k, onclick: () => play(q, k - 1)}, c.part ? '앞 편' : '앞 대목'), h('span', {}, `${q.length}개 가운데 ${k + 1}번째`), h('button', {type: 'button', disabled: k === q.length - 1, onclick: () => play(q, k + 1)}, c.part ? '다음 편' : '다음 대목')) : null));
    if (!d.open) d.show(); d.scrollTop = 0; $('button', d).focus({preventScroll: true});
  }
  function shut() { const d = $('#sheet'); if (!d?.open) return; d.close(); d.replaceChildren(); if (from?.isConnected) from.focus({preventScroll: true}); }
  /* 다른 글이 만든 줄도 같은 모습으로 */
  function hear(c, q, k = 0) { const a = h('a.hear', {href: `/v/${c.v}/` + (c.t ? `?t=${c.t}` : '')}, h('b', {}, c.t ? clock(c.t) + '부터' : '처음부터'), ' 듣기', c.len ? h('small', {}, c.len + ' 영상') : null); cues.set(a, c); if (q) a._q = [q, k]; return a; }

  document.addEventListener('click', e => {
    const a = e.target.closest?.('a.hear'); if (!a || !of(a) || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); if (a._q) return play(...a._q, a);
    const all = [...(a.closest('[data-queue]') || a.parentNode).querySelectorAll('a.hear')].filter(of); play(all.map(of), all.indexOf(a), a);
  });
  document.addEventListener('keydown', e => e.key === 'Escape' && $('#sheet')?.open && shut());
  addEventListener('hashchange', shut);
  return {play, shut, hear, h, josa, clock};
})();
