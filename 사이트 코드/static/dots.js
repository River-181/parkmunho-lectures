/* 점으로 쓴 글자: 점 하나가 그 말을 하는 영상 한 편. 길수록 크다. 다른 말로 바뀌면 같은 점들이 다시 모인다 */
window.Dots = (() => {
  const {h, play, josa} = Sheet, still = matchMedia('(prefers-reduced-motion:reduce)').matches, got = {};
  const load = w => got[w] ||= fetch(`/c/${encodeURIComponent(w)}/data.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { delete got[w]; throw e; });
  const long = s => { if (!s) return ''; const H = s / 3600 | 0, m = (s % 3600) / 60 | 0; return H ? `${H}시간` + (m ? ` ${m}분` : '') : m ? m + '분' : s + '초'; };
  /* data.json의 한 줄: 영상, 제목, 채널, 날, 무슨 날, 초, 때, 직접 한 것인가, 원래 제목, 그 무렵 나온 개념 */
  const cue = (D, [v, title, ch, when, what, sec, t, own, full, near]) => ({v, t, title, ch, when, what, own, len: long(sec), say: `「${D.name}」${josa(D.name, '을', '를').slice(D.name.length)} 말하는 영상`, next: D.next, near: near.map(i => [D.names[i], D.stages[i]]),
    head: (own ? '박문호, ' : '') + `「${full || title}」, ${ch}, ` + (when ? (/^강의/.test(what) ? when + (when.length > 4 ? '' : '년') + ' 강의' : when + ' 올림') + ', ' : '')});
  return class {
    constructor(box) {
      this.box = box; this.cv = h('canvas', {'aria-hidden': 'true'}); box.prepend(this.cv); this.p = []; let w = 0;
      new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; if (this.D) this.draw(true); } }).observe(box);
      const hit = e => { const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = null, m = 14; for (const q of this.p) { const d = Math.hypot(q.x - x, q.y - y) - q.r; if (d < m) { m = d; b = q; } } return b; };
      const tip = h('div', {id: 'tip2', hidden: true}); box.append(tip);
      this.cv.onpointermove = e => { if (e.pointerType === 'touch') return; const q = hit(e); tip.hidden = !q; this.cv.style.cursor = q ? 'pointer' : 'default'; if (q) { const [, t, , when, , , , own] = q.row; tip.textContent = [t, /쯤/.test(when) ? when : when.slice(0, 4), !own && '다른 사람이 만든 영상'].filter(Boolean).join(', '); tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - 330)) + 'px'; tip.style.top = e.clientY + 16 + 'px'; } };
      this.cv.onpointerleave = () => tip.hidden = true;
      this.cv.onclick = e => { const q = hit(e); if (q) { tip.hidden = true; play([cue(this.D, q.row)], 0, document.activeElement === document.body ? this.box : document.activeElement); } };
    }
    async show(word) { this.word = word; const [D] = await Promise.all([load(word), document.fonts.load('700 100px Hahmlet', word).catch(() => 0)]); if (this.word === word) { this.D = D; this.draw(); } }
    draw(now) {
      const cv = this.cv, W = cv.clientWidth, H = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2), g = cv.getContext('2d'), D = this.D, lines = D.cut; if (!W || !H) return;
      cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
      const o = document.createElement('canvas'); o.width = W; o.height = H; const q = o.getContext('2d', {willReadFrequently: true}), font = s => `700 ${s}px Hahmlet, serif`;
      q.font = font(100); q.letterSpacing = '-5px'; const m = Math.max(...lines.map(l => q.measureText(l).width)), size = Math.min(H * .92 / lines.length, W / m * 93);
      const write = c => { c.font = font(size); c.letterSpacing = -size * .05 + 'px'; c.textBaseline = 'middle'; lines.forEach((l, n) => c.fillText(l, W * .018, H * .52 + (n - (lines.length - 1) / 2) * size * .98)); }; write(q);
      const px = q.getImageData(0, 0, W, H).data, on = []; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 140) on.push([x, y]);
      let seed = 11 + D.names.indexOf(D.name); const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const raw = D.rows.map(v => Math.sqrt(Math.min(v[5] || 300, 16000)) + 14), area = raw.reduce((s, x) => s + x * x, 0) * Math.PI, k = Math.min(Math.sqrt(on.length * 4 * .74 / (area || 1)), size * .062 / 80), next = [], old = this.p;
      if (on.length) raw.map((_, j) => j).sort((a, b) => raw[b] - raw[a]).forEach((j, n) => { let best, far = -1e9;   // 아홉 곳을 견줘 가장 빈 데에 놓는다
        for (let c = 0; c < 9; c++) { const s = on[rnd() * on.length | 0]; let d = 1e9; for (let z = Math.max(0, next.length - 260); z < next.length; z++) { const e = next[z], f = Math.hypot(e.x - s[0], e.y - s[1]) - e.r; if (f < d) d = f; } if (d > far) { far = d; best = s; } }
        next.push({x: best[0], y: best[1], r: Math.max(1.4, raw[j] * k), row: D.rows[j], a: old.length ? old[n % old.length] : {x: W * rnd(), y: H * rnd(), r: 0}}); });
      this.p = next; const css = getComputedStyle(this.box), ink = css.getPropertyValue('--ink'), lit = css.getPropertyValue('--lt') || css.getPropertyValue('--lit') || ink, t0 = performance.now(); cancelAnimationFrame(this.f);
      const step = T => { const u = now || still ? 1 : Math.max(0, Math.min(1, (T - t0) / 900)), e = 1 - (1 - u) ** 3; g.clearRect(0, 0, W, H); g.globalAlpha = .2 * e; g.fillStyle = ink; write(g);
        g.globalAlpha = .92; next.forEach((p, n) => { g.fillStyle = n % 5 ? ink : lit; g.beginPath(); g.arc(p.a.x + (p.x - p.a.x) * e, p.a.y + (p.y - p.a.y) * e, p.a.r + (p.r - p.a.r) * e, 0, 7); g.fill(); }); if (u < 1) this.f = requestAnimationFrame(step); };
      next.forEach(p => p.a = {x: p.a.x, y: p.a.y, r: p.a.r}); step(now || still ? 1e12 : t0); setTimeout(() => { if (this.p === next) step(t0 + 1e6); }, 1000);
    }
  };
})();
