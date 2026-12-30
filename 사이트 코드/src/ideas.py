"""개념 하나의 페이지(/c/이름/)와 개념(/c/), 그리고 대목을 그 자리에서 여는 창에 줄 것. build.py --rooms 일 때만 쓴다.

박사의 말은 옮기지 않는다. 싣는 것은 제목, 때, 확인된 관계의 새로 쓴 문장뿐이다."""
import collections, re
from pathlib import Path
from .concepts import STAGES, read_concepts, read_tsv
from .rooms import TRIAL, Titles, josa
from .worldmap import relations

# 좁은 자리와 점 글자에서 두 줄로 끊는 곳
CUT = {'양자역학': 2, '신경세포': 2, '대뇌피질': 2, '척추동물': 2, '신경전달물질': 2, '미토콘드리아': 3, '주기율표': 2, '엔트로피': 2}
BOTH = ('결합한다', '주고받는다')   # 방향이 없는 관계
SPAN = 90   # 대목을 고를 때 한 번에 보는 초

UNSURE = '대목의 문장은 AI가 자막과 맞춰 검토했다. 물음과 차례는 이 사이트가 정했고, 물음의 소개 글도 AI가 검토했다. 사람이 하나씩 확인한 것은 아니다.'

def tail(word: str, verb: str) -> str:
    """관계 이름을 말에 붙인다: 기억을 만든다, 세포에 있다, 산소와 결합한다, 별의 한 갈래다"""
    if verb.startswith('에'): return word + verb
    if verb in BOTH: return josa(word, '과', '와') + ' ' + verb
    if verb == '한 갈래다': return word + '의 한 갈래다'
    return josa(word, '을', '를') + ' ' + verb

def in_tile(word: str, verb: str, subject: bool) -> str:
    """표에서 이어진 칸에 적을 짧은 말. 칸에 그 개념의 이름이 이미 있으니 되도록 이름은 다시 적지 않는다.
    칸이 주어면 「만든다」, 「여기에 있다」, 목적어면 「기억을 만든다」. 긴 이름은 「이것을」로 받는다"""
    if verb in BOTH: return '서로 ' + verb if verb != '주고받는다' else verb
    if not subject: return tail(word if len(word) < (3 if verb.startswith('에') else 4) else '이것', verb)   # 「시냅스에서」는 좁은 칸에서 낱말이 끊긴다
    return '여기' + verb if verb.startswith('에') else '이것의 ' + verb if verb == '한 갈래다' else verb

def cut(word: str) -> list:
    return [word[:CUT[word]], word[CUT[word]:]] if word in CUT else [word]

def tidy(title: str) -> str:
    t = re.sub(r'\s+', ' ', re.sub(r'#\S+', '', title)).strip(' -_/|')
    return (t if len(t) < 90 else t[:88] + '…') or title.strip() or '제목 없는 영상'

class Ideas:
    def __init__(self, s, videos, works, content: Path, rel_path: Path, lectures=None):
        from .pages import cite_head, date_of, length_text
        self.s, self.videos, self.content = s, videos, content; self._head, self._date, self._len = cite_head, date_of, length_text
        self.things = sorted(s.things.values(), key=lambda t: t['ord']); self.at = {t['name']: i for i, t in enumerate(self.things)}
        self.k = {t['name']: STAGES.index(t['stage']) + 1 for t in self.things}
        self.titles, self.lectures, self._v = Titles(content), lectures or [], {}
        ok = lambda f: [r for r in read_tsv(content / f) if r.get('확인')]
        self.rels = relations(rel_path) if self.things else []
        for r in self.rels:
            if r['a'] not in self.at or r['b'] not in self.at: raise ValueError(f"관계 {r['id']}의 개념이 없다: {r['a']}, {r['b']}")
            if r['v'] not in s.videos: raise ValueError(f"관계 {r['id']}의 영상이 없다: {r['v']}")
        self.cues = {r['id']: self.cue(r['v'], r['t'], r['say'] + '.', note=r['note'], src=r['src']) for r in self.rels}
        self.tied = {x for r in self.rels for x in (r['a'], r['b'])}
        self.marks = {r['by'] for r in self.rels}
        self.parts = collections.defaultdict(list)   # 방에서 고른 대목
        for r in ok('parts.tsv'):
            if r['부위'] in self.at and r['video_id'] in s.videos:
                self.parts[r['부위']].append(self.cue(r['video_id'], self.snap(r['video_id'], int(r['초'])), r['하는 말'].rstrip('.') + '.')); self.marks.add(r['확인'].split()[0])
        pairs = {frozenset((r['a'], r['b'])): r for r in reversed(self.rels)}   # 짝마다 번호가 앞선 것
        self.paths = []
        for r in ok('paths.tsv'):
            names = r['개념'].split(',')
            for a, b in zip(names, names[1:]):
                if frozenset((a, b)) not in pairs: raise ValueError(f"길 「{r['물음']}」: {a}, {b} 사이에 확인된 관계가 없다")
            self.paths.append({'q': r['물음'], 'one': r['한 줄'], 'stops': names, 'rels': [pairs[frozenset(p)]['id'] for p in zip(names, names[1:])]})
        for r in self.rels: self.cues[r['id']].update(ends=[[x, self.k[x]] for x in (r['a'], r['b'])], next=self.onward([r['b'], r['a']], {r['a'], r['b']}, 2))
        for name, cs in self.parts.items():
            for c in cs: c['next'] = self.onward([name])
        self.sides = []
        for r in ok('sides.tsv'):
            ids = [int(x) for x in r['관계'].split(',')]
            if not set(ids) <= set(self.cues): raise ValueError(f"나란히 놓기 「{r['물음']}」: 확인된 관계가 아니다: {ids}")
            self.sides.append({'q': r['물음'], 'on': r['개념'].split(','), 'say': r['한 줄'], 'rows': [(w, self.cues[i]) for w, i in zip(r['이름'].split(','), ids)], 'ids': ids})
        room = {r['책']: r['방'] for r in ok('books.tsv')}
        self.unsure = bool(self.marks & {'AI', TRIAL}) or bool(self.paths)
        self.books = sorted(({'title': w.title, 'outlet': w.outlet, 'year': w.date[:4], 'href': w.link, 'room': room.get(w.title, '')} for w in works.values() if w.type == '책' and w.owner == '직접'), key=lambda b: (b['year'], b['title']))

    def snap(self, v, t):
        """같은 영상의 같은 말은 한 때로 맞춘다. 다른 대목처럼 보이지 않게"""
        return next((r['t'] for r in self.rels if r['v'] == v and abs(r['t'] - t) <= 45), t)

    def card(self, v):
        if v not in self._v:
            x = self.videos[v]; d, what = self._date(x)
            self._v[v] = {'v': v, 'title': tidy(self.titles(v, x.title)), 'ch': x.channel, 'when': d, 'what': what, 'len': self._len(x.sec) if x.sec else '', 'head': self._head(x), 'own': int(x.owner == '직접')}
        return self._v[v]

    def near(self, v, t, most=5):
        """그 대목부터 3분 안에 나온 개념"""
        n = collections.Counter(self.at[self.s.things[c]['name']] for u, c in self.s.hits.get(v, []) if t - 5 <= u < t + 180 and self.s.things[c]['name'] not in self.s.common)
        return [i for i, _ in sorted(n.items(), key=lambda p: (-p[1], p[0]))[:most]]

    def cue(self, v, t, say, note='', src='', ours=True, part=False):
        """대목 하나. ours는 이 사이트가 쓴 문장이라는 표시, part는 한 강을 나눈 편이라는 표시"""
        x = {**self.card(v), 't': t, 'say': say, 'near': [[self.things[i]['name'], self.k[self.things[i]['name']]] for i in self.near(v, t)]}
        for key, val in (('note', note), ('src', src), ('ours', int(ours)), ('part', int(part))):
            if val: x[key] = val
        return x

    def onward(self, bases, skip=(), most=1, stage=''):
        """대목 다음에 갈 개념: [이름, 방, 한 줄, 확인된 관계인가]. 물음의 길에서 다음 것, 그다음 확인된 관계로 이어진 것(되도록 의식 쪽으로).
        관계가 하나도 없으면 억지로 잇지 않고 같은 방의 다른 개념을 풀이와 함께 준다"""
        skip, out = {*skip, *bases}, {}
        for x in bases:
            for p in self.paths:
                for i, (a, b) in enumerate(zip(p['stops'], p['stops'][1:])):
                    if a == x: out.setdefault(b, self.cues[p['rels'][i]]['say'])
        for x in bases:
            near = [(r['b'] if r['a'] == x else r['a'], r['id']) for r in self.rels if x in (r['a'], r['b'])]
            for y, n in sorted(near, key=lambda q: self.at[q[0]] < self.at[x]): out.setdefault(y, self.cues[n]['say'])
        got = [[y, self.k[y], say, 1] for y, say in out.items() if y not in skip][:most]
        if got: return got
        i, stage = (self.at[bases[0]], self.things[self.at[bases[0]]]['stage']) if bases else (-1, stage)
        room = sorted((t for t in self.things if t['stage'] == stage and t['name'] not in skip), key=lambda t: (t['name'] not in self.tied, self.at[t['name']] < i))
        return [[t['name'], self.k[t['name']], t['plain'].rstrip('.') + '.', 0] for t in room[:most]]

    def peak(self, v, cid):
        """그 말이 가장 몰린 1분 반의 첫마디"""
        n, first = collections.Counter(), {}
        for t, c in self.s.hits.get(v, []):
            if c == cid: b = int(t // SPAN); n[b] += 1; first.setdefault(b, t)
        return max(0, int(first[max(n, key=lambda b: (n[b], -b))]) - 2) if n else 0

    def rows(self, t):
        """점마다 줄 것: 영상, 제목, 채널, 날, 무슨 날, 초, 그 말이 몰린 때, 직접 한 것인가, 원래 제목, 그 무렵 나온 개념"""
        out = []
        for v in sorted(self.s.by_concept.get(t['id'], [])):
            x, c, at = self.videos[v], self.card(v), self.peak(v, t['id'])
            out.append([v, c['title'], c['ch'], c['when'], c['what'], x.sec or 0, at, c['own'], x.title if x.title != c['title'] else '', self.near(v, at, 4)])
        return out

    def does(self, name, me):
        """주어일 때와 목적어일 때를 나눠 같은 관계끼리 묶는다"""
        g = collections.OrderedDict()
        for r in self.rels:
            if r['a' if me else 'b'] == name: g.setdefault(r['rel'], []).append(r)
        out = []
        for verb, rs in g.items():
            who = list(dict.fromkeys(r['b' if me else 'a'] for r in rs)); last = who[-1]
            rest = tail(last, verb)[len(last):] if me else josa(last, '이', '가')[len(last):] + ' ' + tail(name, verb)
            out.append({'who': who, 'rest': rest, 'cues': [self.cues[r['id']] for r in rs]})
        return out

    def three(self, name):
        """먼저 들을 대목 셋: 방에서 고른 것, 모자라면 관계의 대목. 같은 자리는 한 번만"""
        out = []
        for c in self.parts.get(name, []) + [self.cues[r['id']] for r in self.rels if name in (r['a'], r['b'])]:
            if not any(c['v'] == o['v'] and abs(c['t'] - o['t']) < 60 for o in out): out.append(c)
        return out[:3]

    def most(self, t, limit=10, named=False):
        """이 말을 많이 하는 영상. named면 제목에 든 것만. 한 묶음에서 하나"""
        s, cid = self.s, t['id']; score = lambda v: s.counts.get(v, {}).get(cid, 0) + (20 if cid in s.title_hits.get(v, ()) else 0)
        out, used = [], set()
        for v in sorted((v for v in s.by_concept.get(cid, []) if s.videos[v]['owner'] == '직접' and (not named or cid in s.title_hits.get(v, ()))), key=lambda v: (-score(v), v)):
            w = s.videos[v]['work_id']
            if w in used: continue
            used.add(w); out.append({**self.cue(v, self.peak(v, cid), '', ours=False), 'next': self.onward([t['name']])})
            if len(out) == limit: break
        return out

FEW_YEARS = 3   # 이 말이 나온 해가 이보다 적으면 해마다 견주지 않는다

def by_year(I: Ideas, t: dict):
    """강의한 해마다: 그 해의 영상 가운데 몇 편에서 이 말을 다뤘나. 올린 해는 강의한 해와 달라 섞지 않는다.
    박사가 직접 한 것만, 다시 올린 것은 빼고, 분모와 분자 모두 자막이 있는 영상이다(자막이 없으면 셀 수 없다)."""
    s, cid = I.s, t['id']; base, got, undated = collections.Counter(), collections.defaultdict(list), 0
    mute = 0   # 제목에는 있지만 자막이 없어 못 센 것
    for v in s.shown:
        y, said = I.videos[v].held[:4], cid in s.about[v]
        if not I.videos[v].lines: mute += said; continue
        if not y: undated += said; continue
        base[int(y)] += 1
        if said: got[int(y)].append(v)
    if not base: return None
    if len(got) < FEW_YEARS: return {'few': len(got), 'cols': []}
    score = lambda v: s.counts.get(v, {}).get(cid, 0) + (20 if cid in s.title_hits.get(v, ()) else 0)   # most()와 같은 셈
    cols, gap = [], []
    for y in range(min(base), max(base) + 1):
        if y not in base: gap.append(y); continue
        if gap: cols.append({'gap': gap}); gap = []
        rank = sorted(got[y], key=lambda v: (-score(v), v))
        first, works = [], set()
        for v in rank:   # 한 묶음에서 하나씩, 셋이 안 차면 같은 묶음에서 채운다
            if s.videos[v]['work_id'] not in works: works.add(s.videos[v]['work_id']); first.append(v)
        best = sorted((first + [v for v in rank if v not in first])[:3], key=rank.index)
        cols.append({'y': y, 'n': len(got[y]), 'of': base[y], 'pct': round(len(got[y]) * 100 / base[y]), 
                     'best': [({**I.cue(v, I.peak(v, cid), '', ours=False), 'next': I.onward([t['name']])}, s.counts.get(v, {}).get(cid, 0)) for v in best]})
    open_ = max((c['n'], c['y']) for c in cols if c.get('n'))[1]   # 가장 여러 편에서 말한 해를 열어 둔다. 몫으로 고르면 영상이 적은 해가 뽑힌다
    top = next(x for x in (10, 25, 50, 100) if x >= max(c.get('pct', 0) for c in cols))   # 막대 칸의 맨 위. 드물게 말한 개념도 해마다 견줄 수 있게
    return {'few': 0, 'cols': cols, 'top': top, 'open': open_, 'undated': undated, 'mute': mute, 'grid': ' '.join('minmax(0,.92fr)' if 'gap' in c else 'minmax(0,1fr)' for c in cols)}

def render_ideas(page, dump, write, I: Ideas, out: Path) -> int:
    """개념마다 한 페이지와, 점으로 쓴 글자에 줄 data.json"""
    s, names = I.s, [t['name'] for t in I.things]
    for t in I.things:
        name, k = t['name'], I.k[t['name']]; ids = s.by_concept.get(t['id'], [])
        routes = []
        for p, x in enumerate(I.paths, 1):
            if name in x['stops']:
                j = x['stops'].index(name); routes.append({'p': p, 'q': x['q'], 'step': j + 1, 'prev': x['stops'][j - 1] if j else '', 'next': x['stops'][j + 1] if j + 1 < len(x['stops']) else ''})
        three, go = I.three(name), I.onward([name])
        lecs = [(l, g) for l in I.lectures for g in l['gangs'] if name in g['concepts']]
        page(out, f'c/{name}/index.html', 'room_concept.html', menu='개념', here=False, stage=t['stage'], k=k, t=t, total=len(ids), routes=routes, three=three, named=[] if three else I.most(t, 6, True) or I.most(t, 6),
             in_title=bool(not three and I.most(t, 1, True)), sides=[x for x in I.sides if name in x['on']], years=by_year(I, t), me=I.does(name, True), it=I.does(name, False), tied=name in I.tied, lecs=lecs, books=[b for b in I.books if b['room'] == t['stage']],
             mates=[(o['name'], cut(o['name'])) for o in I.things if o['stage'] == t['stage']], of=I.k, cut=cut, loose=sum(not s.videos[v]['stage'] for v in ids), top=I.most(t), go=go[0] if go else None, brief=f"{t['plain'].rstrip('.')}. 박문호 아카이브에서 이 말을 하는 영상 {len(ids):,}편과 그 말이 나오는 때를 본다.", josa=josa, length_text=I._len, dump=dump, unsure=I.unsure and name in I.tied, unsure_say=UNSURE)
        write(out, f'c/{name}/data.json', dump({'name': name, 'cut': cut(name), 'names': names, 'stages': [I.k[n] for n in names], 'rows': I.rows(t), 'next': go}))
    return len(I.things)

def render_table(page, dump, I: Ideas, out: Path) -> None:
    """개념(/c/): 물음에서 걷기와 개념 표. 개수는 자료에서 센다"""
    near = []   # 관계마다 (번호, 주어, 목적어, 목적어 칸에 적을 말, 주어 칸에 적을 말)
    for r in I.rels: near.append([r['id'], I.at[r['a']], I.at[r['b']], in_tile(r['b'], r['rel'], False), in_tile(r['a'], r['rel'], True)])
    data = {'C': [[t['name'], I.k[t['name']], t['plain'], len(I.s.by_concept.get(t['id'], []))] for t in I.things], 'cues': I.cues, 'R': near,
            'paths': [{'q': p['q'], 'stops': [I.at[n] for n in p['stops']], 'rels': p['rels'], 'last': (I.parts.get(p['stops'][-1]) or [None])[0]} for p in I.paths]}
    wall = [(st, [(I.at[t['name']], t, cut(t['name']), t['name'] in I.tied) for t in I.things if t['stage'] == st]) for st in STAGES]
    page(out, 'c/index.html', 'room_concepts.html', menu='개념', here=None, k=0, paths=I.paths, of=I.k, cut=cut, wall=wall, n=len(I.things), walked=len({n for p in I.paths for n in p['stops']}), josa=josa, unsure=I.unsure, unsure_say=UNSURE,
         data=dump(data).replace('<', '\\u003c'))
