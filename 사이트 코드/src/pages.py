"""내용 DB에서 HTML과 JSON을 만든다. 자막 문장은 어디에도 넣지 않는다."""
import collections, datetime, difflib, json, math, re, shutil, sqlite3
from pathlib import Path
from jinja2 import Environment, FileSystemLoader
from markupsafe import Markup, escape
from .concepts import STAGES, read_concepts, read_tsv
from .content_db import moments
from . import rooms as R
from . import shelf as SH
from . import watch as W

HERE = Path(__file__).resolve().parent.parent
ENV = Environment(loader=FileSystemLoader(HERE / 'templates'), autoescape=True, trim_blocks=True, lstrip_blocks=True)
ENV.globals['dump'] = lambda x: dump(x)   # 대목 창에 줄 것을 data-cue에 적는다
# 화면에 쓰는 종류 이름 (DB의 말을 바로 알기 어려운 것만)
TYPE_LABEL = {'본인 영상': '박자세 채널 영상', '본인 강의': '박자세 강의', '제3자 편집': '남이 편집한 영상', '클립 묶음': '짧은 영상 묶음', '학습탐사': '학습 답사', '모음': '영상 묶음'}
STAGE_CLASS = dict(zip(STAGES, ['s1', 's2', 's3', 's4', 's5']))

def clock(s) -> str:
    s = int(s); h, m, s = s // 3600, s % 3600 // 60, s % 60
    return f'{h}:{m:02}:{s:02}' if h else f'{m}:{s:02}'

def cite_time(s) -> str:
    s = int(s); h, m, s = s // 3600, s % 3600 // 60, s % 60
    return ' '.join(x for x in (f'{h}시간' if h else '', f'{m}분' if m else '', f'{s}초' if s or not (h or m) else '') if x)

def length_text(sec) -> str:
    if not sec: return '길이 모름'
    h, m = sec // 3600, sec % 3600 // 60
    return ' '.join(x for x in (f'{h}시간' if h else '', f'{m}분' if m else '') if x) or f'{sec}초'

def day(when: str) -> str:
    """2019-03-05 -> 2019년 3월 5일. 어림한 것(2018년쯤)은 그대로 둔다"""
    p = when.split('-')
    return ' '.join(f'{int(x)}{u}' for x, u in zip(p, '년월일')) if all(x.isdigit() for x in p) else when

def soft(word: str) -> Markup:   # 좁은 칸에서 긴 낱말이 한 글자만 떨어지지 않게 끊을 자리를 준다
    return Markup(str(escape(word)).replace('미토콘드리아', '미토콘<wbr>드리아'))
ENV.filters.update(day=day, soft=soft)

def length_group(sec) -> str:
    if not sec: return ''
    return '30분 안' if sec <= 1800 else '1시간쯤' if sec <= 5400 else '길게'

def date_of(v):   # (화면에 쓸 날짜, 무슨 날인지)
    if v.held: return v.held, '강의한 날' if len(v.held) > 4 else '강의한 해'
    if v.uploaded: return v.uploaded, '올린 날'
    if v.approx: return v.approx + '년쯤', '올린 날'
    return '', ''

def cite_head(v) -> str:
    """출처 글의 시각 앞부분. 남이 만든 영상에는 '박문호,'를 붙이지 않는다."""
    d = f'{v.held}{"" if len(v.held) > 4 else "년"} 강의' if v.held else f'{v.uploaded} 올림' if v.uploaded else f'{v.approx}년쯤 올림' if v.approx else ''
    return ('박문호, ' if v.owner == '직접' else '') + f'「{v.title}」, {v.channel}, ' + (d + ', ' if d else '')

def cite(v, sec: int) -> str:
    return cite_head(v) + (f'{cite_time(sec)}, https://youtu.be/{v.id}?t={int(sec)}' if sec else f'https://youtu.be/{v.id}')

def graph_ok(things, ties) -> bool:
    return len(things) >= 5 and len(ties) >= 4

def _num(title):
    m = re.match(r'\s*(\d+)\s*[.\s\-_)]', title) or re.search(r'강\s*-\s*(\d+)', title) or re.search(r'강.*[_\s]0?(\d{1,2})(?:\.mp4)?\s*$', title, re.I) or re.search(r'(\d+)\s*부', title)
    return int(m.group(1)) if m and int(m.group(1)) < 100 else None

def duplicates(vids) -> dict:
    """같은 묶음에서 다른 채널에 다시 올라온 같은 영상 -> 남길 영상. 길이가 3초 안으로 같아야 하고, 짧은 것은 제목 번호도 같아야 한다."""
    known = sorted((v for v in vids if v.sec), key=lambda v: (v.sec, v.id))
    rank = lambda v: (v.channel != '박문호 TV', not v.held, v.order, v.id)
    plain, pairs = (lambda t: re.sub(r'[\W_]+', '', t).lower()), []
    for i, a in enumerate(known):
        for b in known[i + 1:]:
            if b.sec - a.sec > 3: break
            if a.channel == b.channel: continue
            x, y = _num(a.title), _num(b.title)
            if x is not None and y is not None and x != y: continue   # 반으로 나눈 강의의 다른 쪽
            if a.sec < 600 and (x is None or y is None or difflib.SequenceMatcher(None, plain(a.title), plain(b.title)).ratio() < .8): continue
            pairs.append((b.sec - a.sec, a, b))
    out = {}
    for _, a, b in sorted(pairs, key=lambda p: (p[0], p[1].id, p[2].id)):   # 길이가 가장 가까운 짝부터
        if a.id in out or b.id in out: continue
        keep, drop = sorted((a, b), key=rank)
        out[drop.id] = keep.id
    return {d: out.get(k, k) for d, k in out.items()}

PARTS = ['강의', '하나로 이은 통합편', '짧게 자른 조각']

def part_of(v) -> int:
    """긴 강의 0, 통합편 1, 30분보다 짧은 조각 2. 강의 묶음에서만 나눈다."""
    if not v.ep[0]: return 0
    return 2 if v.sec and v.sec < 1800 else 1 if '통합' in v.title else 0

def episode_order(vids):
    """(회, 강), 강의와 통합편과 조각으로 묶고, 그 안은 제목 번호. 번호가 많이 겹치거나 없으면 올린 날, 재생목록 차례."""
    groups = collections.defaultdict(list)
    for v in vids: groups[v.ep, part_of(v)].append(v)
    out = []
    for key in sorted(groups):
        ep, g = key[0], groups[key]; nums = [_num(v.title) for v in g]; real = [n for n in nums if n is not None]
        if real and len(set(real)) >= .9 * len(real) and len(real) >= min(len(g) - 1, .9 * len(g)):
            g = sorted(g, key=lambda v: (_num(v.title) or 0, -v.order))
        elif ep[0]:   # 강의 재생목록은 최신이 앞이다
            g = sorted(g, key=lambda v: -v.order)
        else:
            g = sorted(g, key=lambda v: (v.uploaded or v.approx or '9999', -v.order))
        out += g
    return out

class Site:
    """내용 DB를 한 번 읽어 둔 것."""
    def __init__(self, db: Path, works: dict):
        c = sqlite3.connect(f'file:{db}?mode=ro', uri=True); c.row_factory = sqlite3.Row
        self.works = works; self.common = frozenset(); self.captioned = 0
        self.things = {r['id']: dict(r) for r in c.execute('select * from things where checked=1')}
        self.scored = self.things   # 그래프와 대목에 쓰는 개념. render 쪽에서 흔한 말을 뺀다
        from .source import Video
        self.videos = {r['video_id']: r for r in c.execute('select * from videos')}
        self.chapters, self.sections, self.overview, self._mo = collections.defaultdict(list), collections.defaultdict(list), {}, {}
        self.hits, self.title_hits = collections.defaultdict(list), collections.defaultdict(set)
        for r in c.execute('select * from marks order by video_id,start,id'):
            v, k = r['video_id'], r['kind']
            if k == '챕터': self.chapters[v].append((int(r['start']), r['text']))
            elif k == '정리':
                if r['checked']: self.sections[v].append((int(r['start']), r['text'], r['body'], r['note'], r['note_src'].split()))
            elif k == '요약':
                if r['checked']: self.overview[v] = r['text']
            elif r['thing_id'] in self.things:
                if r['source'] == '제목': self.title_hits[v].add(r['thing_id'])
                else: self.hits[v].append((r['start'], r['thing_id']))
        self.by_work = collections.defaultdict(list)
        for v in self.videos.values(): self.by_work[v['work_id']].append(v['video_id'])
        # 다른 채널에 다시 올라온 같은 영상은 찾기와 차례에서 접는다
        self.dup = {}
        for w, ids in self.by_work.items():
            if w in works and works[w].type == '본인 강의' and len(ids) > 1: self.dup.update(duplicates([self.video(i) for i in ids]))
        # 방, 첫 화면, 자료실이 함께 쓰는 「세는 영상」: 다시 올라온 것과 다른 사람이 만든 것은 뺀다
        self.shown = {v for v, r in self.videos.items() if r['owner'] == '직접' and v not in self.dup}
        self.ties = collections.defaultdict(list)
        for r in c.execute('select * from ties'):
            if r['a'] in self.things and r['b'] in self.things:
                self.ties[r['video_id']].append((r['a'], r['b'], r['n'], r['sec'], r['checked']))
        c.close()
        self.counts = {v: collections.Counter(c for _, c in h) for v, h in self.hits.items()}
        # 영상이 다루는 개념: 세 번 이상 나왔거나 제목에 있는 것
        self.about = {v: {i for i, n in self.counts.get(v, {}).items() if n >= 3} | self.title_hits.get(v, set()) for v in self.videos}
        self.by_concept = collections.defaultdict(list)
        for v, ids in self.about.items():
            if v in self.shown:
                for i in ids: self.by_concept[i].append(v)
        # 영상마다 개념의 무게: 나온 횟수, 제목에 있으면 더 크게
        self.vec = {}
        for v, ids in self.about.items():
            cnt = self.counts.get(v, {}); top = max(cnt.values(), default=1)
            self.vec[v] = {i: cnt.get(i, 0) + (top if i in self.title_hits.get(v, ()) else 0) for i in ids}
        self.norm = {v: math.sqrt(sum(x * x for x in d.values())) or 1 for v, d in self.vec.items()}

    def moments_of(self, vid, common=frozenset()):
        """영상 페이지에 보일 (초, 개념 여섯까지). 다른 페이지의 때도 여기서 고른다."""
        if vid not in self._mo:
            self._mo[vid] = []
            if not self.sections.get(vid) and not self.chapters.get(vid):
                hits = [h for h in self.hits.get(vid, []) if self.things[h[1]]['name'] not in common]
                for t, _ in moments(hits):
                    inside = collections.Counter(c for u, c in hits if t <= u < t + 90)
                    self._mo[vid].append((int(t), sorted(inside, key=lambda c: (-inside[c], c))[:6]))
        return self._mo[vid]

    def stages_of(self, vid):
        """이 영상에서 많이 말한 방부터. 흔한 말은 빼고, 열 번 이상이고 넷 가운데 하나 이상인 방만."""
        n = collections.Counter()
        for c, x in self.counts.get(vid, {}).items():
            if self.things[c]['name'] not in self.common: n[self.things[c]['stage']] += x
        return [st for st, x in n.most_common() if x >= 10 and x >= .25 * sum(n.values())]

    def lectures(self, loaded):
        """강좌 -> 회 -> [(강, 묶음 id)]."""
        tree = collections.defaultdict(lambda: collections.defaultdict(list))
        for wid, ids in self.by_work.items():
            w = self.works.get(wid)
            if not w or w.type != '본인 강의': continue
            hoe, gang = (collections.Counter(loaded[i].ep[k] for i in ids).most_common(1)[0][0] for k in (0, 1))
            if hoe: tree[w.program or '그 밖의 강의'][hoe].append((gang or 99, wid))
        return {p: {h: sorted(x) for h, x in sorted(d.items())} for p, d in sorted(tree.items())}

    def video(self, vid):
        from .source import Video
        r, w = self.videos[vid], self.works.get(self.videos[vid]['work_id'])
        return Video(r['video_id'], r['work_id'], r['title'], r['channel'], r['url'], r['held'], r['uploaded'], r['approx'], r['sec'], r['owner'])

    def work_videos(self, wid, loaded):
        return episode_order([loaded[v] for v in self.by_work.get(wid, []) if v in loaded and v not in self.dup])

    def names(self, ids):
        return [self.things[i]['name'] for i in sorted(ids, key=lambda i: self.things[i]['ord'])]

    def card(self, vid):
        v = self.video(vid); d, what = date_of(v)
        return {'id': vid, 'title': v.title, 'channel': v.channel, 'date': d, 'what': what, 'length': length_text(v.sec), 'owner': v.owner}

def write(out: Path, rel: str, text: str):
    p = out / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text, encoding='utf-8')

def dump(x) -> str:
    return json.dumps(x, ensure_ascii=False, separators=(',', ':'))

def page(out, rel, template, **kw):
    if ENV.globals.get('rooms'): kw = {'here': False if kw.get('k') else None, 'k': 0, **kw}   # k가 없으면 방에 속하지 않는 페이지
    write(out, rel, ENV.get_template(template).render(stages=STAGES, stage_class=STAGE_CLASS, clock=clock, room_link=R.room_link, room_of=R.ROOM_OF, kind=lambda t: TYPE_LABEL.get(t, t), **kw))

def copy_static(out: Path):
    shutil.copytree(HERE / 'static', out / 'static', dirs_exist_ok=True)

def _day(s):
    try: return datetime.date.fromisoformat(s[:10]).toordinal()
    except (ValueError, TypeError): return None

def new_video(s, v, sections, chapters, hits, same_scores, series, near, common, titles, picked={}, said={}, extra=None):
    """새 영상 틀에만 주는 것: 방, 다듬은 제목, 토막, 말 풀이, 시간 그림, 지도로 가는 길, 다음에 볼 것."""
    x = extra or Extra(None, s)
    stage = s.videos[v.id]['stage'] or picked.get(v.id)   # 자막이 없어 못 나눈 대표작은 고른 방으로
    card = lambda o: {**s.card(o), 'stage': s.videos[o]['stage'], 'neat': titles(o, s.videos[o]['title'])}
    ids = {i for i, t in s.things.items() if t['name'] in common}
    chaps = [(t, end, name, [(s.things[c]['name'], n, first) for c, n, first in words]) for t, end, name, words in R.chapter_words(chapters, hits, v.sec, ids)]
    # 다음에 볼 것: 같은 강의의 다음 편, 같은 개념, 옆방으로 하나씩
    nxt, used = [], {v.id}
    hand = x.nexts.get(v.id)   # 사람이 고른 다음 영상이 있으면 맨 앞에
    if hand and hand['다음'] in s.videos: used.add(hand['다음']); nxt.append(('이어서 볼 것', {**card(hand['다음']), 't': int(hand['초'] or 0)}, hand['까닭']))
    if series and series['next'] and series['next']['id'] not in used: nxt.append(('같은 묶음의 다음 편', card(series['next']['id']), ''))
    elif near and near[1] and near[1]['id'] not in used: nxt.append((f'다음 강 ({near[1]["label"]})', card(near[1]['id']), ''))
    used |= {c['id'] for _, c, _ in nxt}
    pick = lambda ok: next((o for o in same_scores if o not in used and ok(o)), None)
    o = pick(lambda o: not stage or s.videos[o]['stage'] == stage) or pick(lambda o: True)
    shared = lambda o: ', '.join(s.names(s.about[v.id] & s.about[o])[:4])
    if o: used.add(o); nxt.append(('같은 개념을 말하는 영상', card(o), '둘 다 말하는 것: ' + shared(o)))
    if stage:
        for other in reversed(R.neighbours(stage)):
            o = pick(lambda o: s.videos[o]['stage'] == other)
            if o: nxt.append(('옆방 ' + R.josa(other, '으로', '로'), card(o), '둘 다 말하는 것: ' + shared(o))); break
    many = [i for i, n in sorted(s.counts.get(v.id, {}).items(), key=lambda p: (-p[1], s.things[p[0]]['ord'])) if n >= 3 and s.things[i]['name'] not in common]
    many += sorted(s.title_hits.get(v.id, set()) - set(many), key=lambda i: s.things[i]['ord'])
    used_words, parts = {}, []
    for t, head, body, note, srcs in sections:
        seen = set()   # 토막마다 처음 나온 말에만
        parts.append((t, head, x.words.mark(body, seen, used_words), x.words.mark(note, seen, used_words) if note else '', srcs))
    why = x.why.get(v.id, ('', ''))
    return dict(parts=parts, words=used_words, why=why[0], why_by=why[1], top=', '.join([*(names := [s.things[i]['name'] for i in many[:3]])[:-1], *(R.josa(w, '이다', '다') for w in names[-1:])]),
                about=W.concepts(many, hits, [(t, h) for t, h, *_ in sections] or [(t, name) for t, _, name, _ in chaps], v.sec, s.things),
                pic=W.picture(hits, sections or chapters, v.sec, s.things, common), road=x.map.about([s.things[i]['name'] for i in many]) if x.map else {},
                said=[] if sections else said.get(v.id, []), stage=stage, k=STAGES.index(stage) + 1 if stage else 6, neat=titles(v.id, v.title), draft_title=titles.draft(v.id), chaps=chaps,
                bead=R.beads(sections or chaps, v.sec), nxt=nxt, nosub=not v.lines, room=R.room_link(stage) if stage else '',
                also=[x for x in s.stages_of(v.id) if x != stage][:2])

def brief(v, date, x, overview='') -> str:
    """링크를 보냈을 때 보일 한 줄: 고른 까닭, 없으면 요약의 첫 문장, 없으면 나온 개념. 그 뒤에 누가 언제 올린 몇 분짜리인지"""
    first = re.split(r'(?<=[다요]\.)\s', overview.strip())[0]
    say = x['why'] or first or (f"{'가장 많이 나온 개념은' if x['about'][0]['n'] else '제목에 나온 개념은'} {x['top']}." if x['about'] and x['top'] else '')
    return ' '.join(p for p in (say, ', '.join(w for w in ('박문호 박사의 영상' if v.owner == '직접' else '다른 사람이 만든 영상', v.channel, date if '쯤' in date else date[:4] and date[:4] + '년', length_text(v.sec)) if w) + '.') if p)

class Extra:
    """영상 페이지에 더하는 글: 말 풀이, 고른 까닭, 사람이 고른 다음 영상, 확인된 관계. 확인 칸이 빈 것은 읽지 않는다."""
    def __init__(self, content, s, relations=None):
        content = content or Path('/dev/null')
        self.words = W.Words(content, s.things)
        self.why = {r['video_id']: (r['고른 까닭'], r['까닭 확인'].split()[0]) for r in read_tsv(content / 'picks.tsv') if r.get('확인') and r.get('까닭 확인')}
        self.nexts = {r['video_id']: r for r in read_tsv(content / 'nexts.tsv') if r.get('확인')}
        self.map = None
        if relations:
            from .worldmap import relations as read
            self.map = W.Map(s.things, read(relations))

def render_videos(db: Path, works: dict, out: Path, loaded=None, common=frozenset(), site=None, rooms=False, content=None, relations=None) -> int:
    titles = R.Titles(content) if rooms else None
    picked = {r['video_id']: r['무대'] for r in read_tsv(content / 'picks.tsv') if r.get('확인')} if rooms else {}
    said = R.said_in(content) if rooms else {}
    s = site or Site(db, works)
    more = Extra(content, s, relations) if rooms else None
    loaded = loaded or {v: s.video(v) for v in s.videos}
    ordered = {w: s.work_videos(w, loaded) for w, v in s.by_work.items() if len(v) > 1}
    near = {}   # 묶음 -> (앞 강, 다음 강)
    for hoes in s.lectures(loaded).values():
        for items in hoes.values():
            line = [x for x in items if x[0] != 99]
            step = lambda k: {'label': f'{line[k][0]}강', 'id': s.work_videos(line[k][1], loaded)[0].id} if 0 <= k < len(line) else None
            for k, (_, w) in enumerate(line): near[w] = (step(k - 1), step(k + 1))
    dated = sorted((_day(w.date), w.id) for w in works.values() if w.owner == '직접' and w.precision == 'day' and _day(w.date))
    for vid in sorted(s.videos):
        v = loaded[vid]; d, what = date_of(v)
        hits = [h for h in s.hits.get(vid, []) if s.things[h[1]]['name'] not in common]
        counts = collections.Counter(c for _, c in hits)
        nodes = sorted((i for i, n in counts.items() if n >= 3), key=lambda i: s.things[i]['ord'])
        edges = [t for t in s.ties.get(vid, []) if t[0] in nodes and t[1] in nodes]
        graph = graph_ok(nodes, edges)
        sections, chapters = s.sections.get(vid, []), s.chapters.get(vid, [])
        mo = [(t, [s.things[c]['name'] for c in ids]) for t, ids in s.moments_of(vid, common)]

        mine = s.about[vid]
        nv = s.norm.get(vid, 1)
        dot = collections.Counter()
        for i in sorted(mine):
            for o in s.by_concept[i]:
                r = s.videos[o]
                if r['owner'] == '직접' and r['work_id'] != v.work_id and o not in s.dup and (r['sec'] or 999) >= 180:
                    dot[o] += s.vec[vid][i] * s.vec[o][i]
        need = min(3, len(mine))
        score = {o: n / (nv * s.norm[o]) * min(1, len(s.about[o]) / need) for o, n in dot.items()}
        same, used = [], set()
        for o in sorted(score, key=lambda o: (-score[o], o)):
            w, key = s.videos[o]['work_id'], re.sub(r'[\W_]+', '', s.videos[o]['title'])[:20]
            if w in used or key in used: continue
            used.update((w, key)); same.append({**s.card(o), 'shared': s.names(mine & s.about[o])[:4]})
            if len(same) == 6: break

        around = []
        day = _day(v.held or v.uploaded)
        if day:
            close = sorted((abs(o - day), i) for o, i in dated if abs(o - day) <= 60 and i != v.work_id)[:4]
            around = [{'w': works[i], 'href': target(works[i], s.by_work.get(i, []))} for _, i in close]

        series = None
        if v.work_id in ordered and v.work_id in works and vid not in s.dup:
            seq = [x.id for x in ordered[v.work_id]]; k = seq.index(vid)
            series = {'w': works[v.work_id], 'k': k + 1, 'n': len(seq),
                      'prev': s.card(seq[k - 1]) if k else None, 'next': s.card(seq[k + 1]) if k + 1 < len(seq) else None}
        same_video = [s.card(s.dup[vid])] if vid in s.dup else [s.card(d) for d in sorted(s.dup) if s.dup[d] == vid]
        extra = {}
        if rooms:
            order = sorted(score, key=lambda o: (-score[o], o))
            extra = new_video(s, v, sections, chapters, s.hits.get(vid, []), order, series, near.get(v.work_id), common, titles, picked, said, more)
            by = reviewers(content, vid)
            extra['trial'] = R.TRIAL in by
            extra['gemini'] = 'AI' in by or any(w['by'] == 'AI' for w in extra['words'].values())
            # 토막 글 밖에 있는 글도 AI만 검토했으면 어느 글인지 알린다
            hand = more.nexts.get(vid)
            extra['only_gemini'] = [w for w, on in (('제목 아래 한 줄', extra['why_by'] == 'AI'), ('방에서 고른 대목', any(x[3] for x in extra['said'])), ('다음에 볼 것을 고른 까닭', hand and hand['확인'].startswith('AI') and hand['다음'] in s.videos)) if on]
            what_new = [w for w, on in (('큰 제목', extra['draft_title']), ('방에서 고른 대목', any(x[2] for x in extra['said'])), ('요약과 내용 글', extra['trial']), ('고른 까닭', extra['why_by'] == R.TRIAL)) if on]
            extra['unsure'] = bool(what_new); extra['unsure_say'] = ', '.join(what_new) + ': 사람이 아직 확인하지 않았다.'
            same = [{**c, 'neat': titles(c['id'], c['title'])} for c in same]
            extra['brief'] = brief(v, d, extra, s.overview.get(vid, ''))
        page(out, f'v/{vid}/index.html', 'room_video.html' if rooms else 'video.html', **extra, v=v, date=d, what=what, length=length_text(v.sec),
             sections=sections, overview=s.overview.get(vid, ''), near=near.get(v.work_id), copies=same_video, folded=vid in s.dup, chapters=chapters, moments=mo, graph=graph,
             concepts=s.names(nodes or mine), same=same, around=around, series=series,
             cite=cite(v, 0), head=cite_head(v))
        times = [[int(t), '언급', c, ''] for t, c in hits if c in nodes]
        write(out, f'v/{vid}/data.json', dump({
            'video': {'id': vid, 'title': v.title},
            'things': [[i, s.things[i]['name'], s.things[i]['stage'], s.things[i]['ord'], counts[i]] for i in nodes] if graph else [],
            'marks': times if graph else [],
            'ties': [[a, b, n, int(sec), ck] for a, b, n, sec, ck in edges] if graph else []}))
    return len(s.videos)

_BY = {}
def reviewers(content, vid) -> set:
    """이 영상의 요약과 내용 글을 확인한 이. '시험'은 확인 전(미리보기), 'AI'는 AI만 검토한 것."""
    if content not in _BY:
        _BY[content] = collections.defaultdict(set)
        for f in ('sections.tsv', 'overviews.tsv'):
            for r in read_tsv(content / f):
                if r.get('확인'): _BY[content][r['video_id']].add(r['확인'].split()[0])
    return _BY[content].get(vid, set())

def target(work, vids) -> str:
    if len(vids) == 1: return f'/v/{vids[0]}/'
    if len(vids) > 1: return f'/w/{work.id}/'
    return work.link

def render_series(db: Path, works: dict, out: Path, loaded=None, site=None) -> int:
    """박자세 강의를 강좌, 회, 강의 차례로."""
    s = site or Site(db, works)
    loaded = loaded or {v: s.video(v) for v in s.videos}
    courses = []
    for name, hoes in s.lectures(loaded).items():
        rows = []
        for h, items in hoes.items():
            held = sorted({loaded[i].held[:4] for _, w in items for i in s.by_work[w] if loaded[i].held})
            rows.append({'hoe': h, 'years': '' if not held else held[0] if len(held) == 1 else f'{held[0]}~{held[-1]}',
                         'items': [{'label': f'{g}강' if g != 99 else '강 번호 없는 영상', 'href': target(works[w], s.by_work[w]), 'n': len(s.work_videos(w, loaded))} for g, w in items]})
        courses.append((name, rows))
    page(out, 'series/index.html', 'series.html', courses=courses)
    return sum(len(r['items']) for _, rows in courses for r in rows)

def render_works(db: Path, works: dict, out: Path, loaded=None, site=None, content=None) -> int:
    s = site or Site(db, works); titles = R.Titles(content)
    loaded = loaded or {v: s.video(v) for v in s.videos}
    n = 0
    for wid, ids in sorted(s.by_work.items()):
        if len(ids) < 2 or wid not in works: continue
        eps = []
        for i, v in enumerate(s.work_videos(wid, loaded), 1):   # 편 번호는 영상 페이지의 '몇 번째'와 같다
            eps.append({**s.card(v.id), 'neat': titles(v.id, v.title), 'n': i, 'part': part_of(v), 'concepts': s.names(s.about[v.id])[:4]})
        groups = [(PARTS[k], [e for e in eps if e['part'] == k]) for k in range(3)]
        page(out, f'w/{wid}/index.html', 'work.html', w=works[wid], eps=eps, groups=[g for g in groups if g[1]], folded=len(ids) - len(eps))
        n += 1
    return n

def _year(w, ids, s):
    held = [s.videos[i]['held'][:4] for i in ids if s.videos[i]['held']]
    if held: return min(held)
    if w.date: return w.date[:4]
    years = [d[:4] for d in ((s.videos[i]['held'] or s.videos[i]['uploaded'] or s.videos[i]['approx']) for i in ids) if d]
    return min(years, default='')

def picks_of(s: Site, content: Path):
    out = []
    for r in read_tsv(content / 'picks.tsv'):
        vid = r['video_id']
        if r.get('확인') and vid in s.videos:
            v = s.video(vid)
            out.append({**s.card(vid), 'stage': r['무대'], 'why': r.get('고른 까닭', '') if r.get('까닭 확인') else '', 'group': length_group(v.sec),
                        'concepts': s.names(s.about[vid])[:4], 'order': int(r['차례'])})
    return sorted(out, key=lambda p: p['order'])

def concept_groups(s: Site):
    return [(st, sorted((t for t in s.things.values() if t['stage'] == st), key=lambda t: t['ord'])) for st in STAGES]

def render_library(db: Path, works: dict, content: Path, out: Path, site=None, common=frozenset()) -> int:
    s = site or Site(db, works)
    picks, titles = picks_of(s, content), R.Titles(content)
    room = SH.room_of(picks)
    rows = []
    for w in works.values():
        ids = s.by_work.get(w.id, [])
        about = set().union(*(s.about[i] for i in ids)) if ids else set()
        stage = collections.Counter(room.get(i) or s.videos[i]['stage'] for i in ids if s.videos[i]['stage']).most_common(1)
        rows.append([w.id, TYPE_LABEL.get(w.type, w.type), w.title, w.outlet, _year(w, ids, s), stage[0][0] if stage else '', w.owner,
                     target(w, ids), s.names(about) if len(ids) < 2 else [], len(ids),
                     '|'.join(sorted({length_group(s.videos[i]['sec']) for i in ids} - {''})), w.date, w.link_kind if not ids else ''])
    rows.sort(key=lambda r: (r[4] != '', r[11] or r[4], r[0]), reverse=True)
    vids = []
    for vid, r in sorted(s.videos.items()):
        w = works.get(r['work_id'])
        d = r['held'] or r['uploaded'] or r['approx']
        neat = titles(vid, r['title'])
        vids.append([vid, r['title'], r['channel'], room.get(vid) or r['stage'], s.names(s.about[vid]), r['owner'],
                     r['work_id'] if len(s.by_work[r['work_id']]) > 1 else '', d[:4], length_group(r['sec']),
                     length_text(r['sec']), TYPE_LABEL.get(w.type, w.type) if w else '', w.title if w else '', int(vid in s.dup),
                     r['sec'] or 0, neat if neat != r['title'] else ''])
    vids.sort(key=lambda v: (v[5] != '직접', not v[4], v[0]))
    pairs = collections.defaultdict(list)
    for vid, ties in s.ties.items():
        if vid in s.dup: continue
        mo = s.moments_of(vid, common)
        for a, b, n, sec, _ in ties:
            sec = next((t for t, ids in mo if a in ids and b in ids), sec)   # 영상 페이지에 보이는 때가 있으면 그것으로
            x, y = sorted((s.things[a]['name'], s.things[b]['name']))
            pairs[f'{x}|{y}'].append((n, vid, int(sec)))
    pats = {c.name: c.pattern.pattern for c in read_concepts(content / 'concepts.tsv')}
    write(out, 'library/list.json', dump(rows))
    write(out, 'library/videos.json', dump(vids))
    write(out, 'library/pairs.json', dump({k: [[v, t] for _, v, t in sorted(x, key=lambda p: (-p[0], p[1]))] for k, x in pairs.items()}))
    write(out, 'library/concepts.json', dump([[t['name'], pats[t['name']]] for t in sorted(s.things.values(), key=lambda t: t['ord'])]))
    types = collections.Counter(r[1] for r in rows)
    first = SH.plain_rows([r for r in rows if r[6] == '직접'][:100])
    page(out, 'library/all/index.html', 'library_all.html', menu='자료실', rows=SH.plain_rows(rows))
    page(out, 'library/index.html', 'library.html', menu='자료실', picks=picks, groups=concept_groups(s), types=types.most_common(),
         years=sorted({r[4] for r in rows if r[4]}, reverse=True), total=len(rows), nvideos=len(vids),
         others=sum(r[6] == '남' for r in rows), lists=sum(r[6] == '추천' for r in rows),
         unknown=sum(not r[4] for r in rows), first=first, covers=SH.covers(picks, titles), left=SH.LEFT if ENV.globals.get('rooms') else SH.NO_ROOM, folded=len(s.dup), hidden=sum(v[5] != '직접' and not v[12] for v in vids))
    return len(rows)

def render_concepts(db: Path, works: dict, out: Path, loaded=None, common=frozenset(), site=None, captioned=0) -> int:
    s = site or Site(db, works)
    together = collections.defaultdict(collections.Counter)
    for vid, ties in s.ties.items():
        if vid in s.dup or s.videos[vid]['owner'] != '직접': continue   # 누르면 나오는 찾기의 기본 화면과 같은 수
        for a, b, *_ in ties: together[a][b] += 1; together[b][a] += 1
    captioned = captioned or len(s.hits)
    for cid, t in sorted(s.things.items()):
        score = lambda v: (s.counts.get(v, {}).get(cid, 0) + (20 if cid in s.title_hits.get(v, ()) else 0))
        top, used = [], set()
        for vid in sorted((v for v in s.by_concept.get(cid, []) if s.videos[v]['owner'] == '직접'), key=lambda v: (-score(v), v)):
            w = s.videos[vid]['work_id']
            if w in used: continue
            used.add(w)
            hits = [h for h in s.hits.get(vid, []) if h[1] == cid]
            times = [x for x, ids in s.moments_of(vid, common) if cid in ids][:4] or [int(x) for x, _ in moments(hits, limit=4)] or ([int(hits[0][0])] if hits else [])
            top.append({**s.card(vid), 'times': times, 'n': len(hits)})
            if len(top) == 10: break
        short, used = [], set()
        for vid in sorted((v for v in s.by_concept.get(cid, []) if s.videos[v]['owner'] == '직접' and 180 <= (s.videos[v]['sec'] or 0) <= 1800), key=lambda v: (-score(v), v)):
            key = re.sub(r'[\W_]+', '', s.videos[vid]['title'])[:20]
            if key in used: continue
            used.add(key); short.append(s.card(vid))
            if len(short) == 5: break
        friends = [{'name': s.things[o]['name'], 'n': n} for o, n in together[cid].most_common(8)]
        page(out, f'c/{t["name"]}/index.html', 'concept.html', t=t, top=top, short=short, friends=friends,
             total=len(s.by_concept.get(cid, [])), captioned=captioned, common=t['name'] in common)
    page(out, 'c/index.html', 'concepts.html', groups=concept_groups(s))
    return len(s.things)

def intro_of(s, content: Path) -> list:
    """소개 글. {편수}와 {시간}은 다시 올린 것을 뺀, 박사가 직접 말하는 영상을 만들 때마다 센다."""
    secs = [r['sec'] or 0 for v, r in s.videos.items() if r['owner'] == '직접' and v not in s.dup]
    fill = lambda t: t.replace('{편수}', f'{len(secs):,}').replace('{시간}', f'{sum(secs) // 3600:,}')
    return [(fill(r['문장']), r.get('출처', ''), r.get('주소', '')) for r in read_tsv(content / 'intro.tsv') if r.get('확인')]

def render_home(db: Path, works: dict, content: Path, out: Path, site=None) -> None:
    s = site or Site(db, works)
    intro = intro_of(s, content)
    picks = picks_of(s, content)
    mine = [w for w in works.values() if w.owner == '직접']
    page(out, 'index.html', 'home.html', intro=intro, groups=concept_groups(s),
         lengths=[(g, [p for p in picks if p['group'] == g]) for g in ('30분 안', '1시간쯤', '길게')],
         kinds=[(k, sum(w.type == k for w in mine)) for k in ('책', '논문', '특허')],
         nvideos=len(s.videos), nworks=len(works))
