"""영상 한 편 페이지에만 주는 것: 모르는 말 풀이, 점으로 그린 시간 그림, 지도로 가는 길. build.py --rooms 일 때만 쓴다."""
import collections, html, math, re
from pathlib import Path
from markupsafe import Markup
from .concepts import STAGES, read_tsv

# 말 바로 뒤에 올 수 있는 것. 「시상하부」 속의 「시상」을 풀지 않으려고 한글이 이어지면 이 가운데 하나여야 한다
TAIL = r'(?![A-Za-z0-9])(?=[^가-힣]|$|은|는|이|가|을|를|에|의|와|과|로|으로|도|만|까지|부터|라|보다|처럼|들|마다|나|며)'
BINS, ROWS = 64, 9   # 시간 그림의 칸 수, 한 칸에 쌓는 점의 최대 수

class Words:
    """words.tsv의 말과 뜻. 뜻이 빈 말은 개념 목록의 뜻을 쓴다. 둘 다 확인된 것만."""
    def __init__(self, content: Path, things: dict):
        by = {t['name']: t for t in things.values()}; self.of = {}; self.by_gemini = set()
        for r in read_tsv(content / 'words.tsv'):
            w, say = r['말'], r.get('쉬운 풀이', '')
            if say and w in by: raise ValueError(f'개념에 있는 말은 개념의 뜻을 쓴다: {w}')
            if say and r.get('확인'): self.of[w] = {'say': say, 'thing': '', 'by': r['확인'].split()[0]}
            elif not say and w in by: self.of[w] = {'say': by[w]['plain'], 'thing': w, 'by': ''}
        names = sorted(self.of, key=lambda w: (-len(w), w))
        self.find = re.compile(r'(?<![가-힣A-Za-z])(' + '|'.join(map(re.escape, names)) + ')' + TAIL) if names else None

    def mark(self, text: str, seen: set, used: dict) -> Markup:
        """글을 안전하게 바꾸고, seen에 없던 말에만 뜻 단추를 단다. 쓴 말은 used에 차례대로 담는다."""
        if not self.find: return Markup(html.escape(text))
        out, at = [], 0
        for m in self.find.finditer(text):
            w = m[1]
            if w in seen: continue
            seen.add(w); used.setdefault(w, self.of[w]); out += [html.escape(text[at:m.start()]), f'<button type="button" class="w" data-w="{html.escape(w)}">{html.escape(w)}</button>']; at = m.end()
        return Markup(''.join([*out, html.escape(text[at:])]))

def picture(hits, rows, sec, things, common, most=6):
    """개념을 말한 때를 점으로 쌓은 그림. 가로는 영상의 시간이고, 점 하나가 per번이다. 셀 것이 적으면 None."""
    hits = [(t, c) for t, c in hits if things[c]['name'] not in common and sec and t < sec]
    n = collections.Counter(c for _, c in hits)
    top = [c for c, x in sorted(n.items(), key=lambda p: (-p[1], things[p[0]]['ord'])) if x >= 3][:most]
    if len(hits) < 12 or not top: return None
    bins = collections.defaultdict(list)
    for t, c in hits: bins[min(BINS - 1, int(t * BINS / sec))].append(c)
    per = math.ceil(max(map(len, bins.values())) / ROWS)
    rank = {c: k for k, c in enumerate(top)}; paths = collections.defaultdict(list); tall = 0
    for b, cs in sorted(bins.items()):
        cs.sort(key=lambda c: rank.get(c, most))
        for y, c in enumerate(cs[::per]):   # 같은 개념끼리 모아 놓고 per번마다 점 하나
            paths[rank.get(c, most)].append(f'M{b * 10 + 5} {-y * 10 - 5}h0'); tall = max(tall, y + 1)
    first = {}
    for t, c in hits: first.setdefault(c, int(t))
    starts = [r[0] for r in rows]
    return {'w': BINS * 10, 'h': tall * 10, 'per': per, 'total': len(hits), 'dots': [(k, ''.join(p)) for k, p in sorted(paths.items())],
            'words': [(k, things[c]['name'], n[c], first[c]) for c, k in rank.items()],
            'cuts': [(t, round(BINS * 10 * t / sec, 1), round(BINS * 10 * ((starts[k + 1] if k + 1 < len(starts) else sec) - t) / sec, 1)) for k, t in enumerate(starts) if t < sec]}

def concepts(ids, hits, rows, sec, things, most=6, spots=3):
    """이 영상의 개념: 뜻, 나온 횟수, 많이 나온 대목. 토막(시작, 이름)이 있으면 토막으로, 없으면 1분 30초씩 끊어 때만 고른다."""
    out = []
    for c in ids[:most]:
        at = [t for t, x in hits if x == c]; n = collections.Counter()
        for t in at:
            if rows: n[max((r[0] for r in rows if r[0] <= t), default=None)] += 1
            else: n[int(t // 90)] += 1
        n.pop(None, None); best = sorted(sorted(n, key=lambda k: (-n[k], k))[:spots]); name = dict((r[0], r[1]) for r in rows)
        out.append({'name': things[c]['name'], 'say': things[c]['plain'], 'n': len(at), 'stage': f"s{STAGES.index(things[c]['stage']) + 1}",
                    'spots': [(k, name[k]) for k in best] if rows else [(next(int(t) for t in at if t // 90 == k), '') for k in best]})
    return out

class Map:
    """확인된 관계 위의 길. static/map.js의 find와 같은 셈이라 지도를 열면 같은 길이 나온다."""
    def __init__(self, things: dict, rels: list):
        self.names = [t['name'] for t in sorted(things.values(), key=lambda t: t['ord'])]
        self.stage = {t['name']: t['stage'] for t in things.values()}; self.at = {w: i for i, w in enumerate(self.names)}
        self.rels = [r for r in rels if r['a'] in self.at and r['b'] in self.at]; self.adj = [[] for _ in self.names]
        for r in self.rels: a, b = self.at[r['a']], self.at[r['b']]; self.adj[a].append(b); self.adj[b].append(a)

    def way(self, start: str, end: str) -> list:
        s, t = self.at.get(start, -1), self.at.get(end, -1)
        if s < 0 or t < 0 or s == t: return []
        back = s > t
        if back: s, t = t, s
        for ahead in (True, False):
            cost, prev, done = {s: 0}, {}, set()
            while True:
                u = min((i for i in cost if i not in done), key=lambda i: (cost[i], i), default=None)
                if u is None or u == t: break
                done.add(u)
                for v in self.adj[u]:
                    if ahead and v < u: continue
                    c = cost[u] + 1 + (0 if v == t else len(self.adj[v]) * .1)
                    if c < cost.get(v, math.inf): cost[v] = c; prev[v] = u
            if u is None: continue
            path = [t]
            while path[-1] != s: path.append(prev[path[-1]])
            return [self.names[i] for i in (path if back else path[::-1])]
        return []

    def about(self, names: list, most=2) -> dict:
        """많이 말한 차례로 받은 개념에서 우주(우주 개념이면 의식)까지의 길과, 그 개념을 잇는 확인된 문장."""
        for w in names:
            if self.stage.get(w) == '우주': path = self.way(w, '의식')
            else: path = self.way('별', w)
            if len(path) < 2: continue
            here = set(names); ties = [r for r in self.rels if r['a'] in here and r['b'] in here]
            ties.sort(key=lambda r: (w not in (r['a'], r['b']), max(names.index(r['a']), names.index(r['b'])), r['id']))
            return {'word': w, 'from': path[0], 'to': path[-1], 'path': [(x, f's{STAGES.index(self.stage[x]) + 1}') for x in path], 'ties': ties[:most], 'gemini': any(r['by'] == 'AI' for r in self.rels)}
        return {}
