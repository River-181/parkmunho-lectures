"""방과 새 영상 페이지에 줄 것. build.py --rooms 일 때만 쓴다."""
import collections, json, re
from functools import partial
from pathlib import Path
from .concepts import STAGES, read_tsv

TRIAL = '시험'   # 시험 화면에서 확인 칸에 넣는 말. 화면에 「확인 전」이라고 적는다
PARTS = ['대뇌피질', '시상', '해마', '소뇌', '뇌간']   # 뇌 그림에서 누를 수 있는 곳(brain.js와 같은 차례)
SCALES = ['은하', '별', '원자', '전자']   # 우주 방에서 좁혀 가는 차례(space.js와 같은 차례)
LAYERS = ['빙하', '바다', '지층', '대륙', '맨틀']   # 지구 방에서 내려가는 차례(earth.js와 같은 차례)
ORGANS = ['DNA', 'RNA', '단백질', '미토콘드리아', 'ATP']   # 생명 방에서 따라가는 차례(life.js와 같은 차례)
HOURS = ['잠', '꿈', '의식', '감정', '언어', '자아']   # 의식 방의 하루 차례(mind.js와 같은 차례)
ROOMS = {'우주': ('room_space.html', SCALES), '지구': ('room_earth.html', LAYERS), '생명': ('room_life.html', ORGANS), '뇌': ('room_brain.html', PARTS), '의식': ('room_mind.html', HOURS)}   # 방마다 틀, 그림에서 누를 것
ROOM_OF = {st: f'/room/{st}/' for st in ROOMS}
EMOJI = re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D]')
TAIL = re.compile(r'\s*(?:[|│｜/_]|\bl\b)\s*(?:#?\s*박문호|방송대|YTN|뇌과학자|AI\b).*$')
UNTITLED = re.compile(r'^<?\s*untitled chapter', re.I)

def tidy_file_name(t: str) -> str:
    """파일 이름처럼 적힌 제목을 읽기 좋게: 밑줄, 붙여 쓴 날짜, 조각 번호, 짝이 없는 괄호를 고친다. 번호는 버리지 않는다(조각끼리 헷갈린다)."""
    m = re.fullmatch(r'SD[VC][_ ]?(\d+)', t)
    if m: return f'수강생이 찍은 강의 토막 {m[1]}'   # 카메라가 붙인 이름뿐이다
    if t.startswith('#'):   # 해시태그만 늘어놓은 제목
        words = [w.strip() for w in t.split('#') if w.strip() and w.strip() != '박문호']
        if words: return ', '.join(words)
    t = re.sub(r'_\d{3,4}P$', '', t, flags=re.I)                                          # 화질
    t = re.sub(r'(?<!\d)((?:19|20)\d\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)', lambda m: f' {m[1]}.{int(m[2])}.{int(m[3])} ', t)
    t = re.sub(r'(?<=[가-힣])(?=SD[VC][_ ]?\d)|(?<=\bSD[VC])_', ' ', t)
    t = re.sub(r'^(\d{1,2})\.(?=[^\d\s.]|\d+(?:가지|탄당|α|년|-))', r'\1. ', t)                # 앞 번호. 7.5억년 같은 소수는 그대로
    t = re.sub(r'_\s*#?0*(\d{1,3})\s*\((.*)\)$', r'(\2) (\1)', t)                          # 지층의 차이_4(임진계, 남포)
    t = re.sub(r'\s*_\s*#?0*(\d{1,3})$', r' (\1)', t); t = re.sub(r'\s*_\s*0*(\d{1,3})(?=_)', r' (\1)', t)
    t = re.sub(r'(?<=[회차])\s*_\s*|\s*_\s*(?=\(|제?\s?\d+강)', ' ', t)
    t = re.sub(r'\s*_[\s_]*', ', ', t)
    if t.count(')') == t.count('(') + 1: t = re.sub(r'(?<=\d강)(?=[가-힣][^()]*\))', '(', t, count=1)   # 10강별, 돌)
    if t.count(')') == t.count('(') + 1 and t.endswith(')'): t = t[:-1]
    elif t.count('(') == t.count(')') + 1 and t.endswith(')'): t += ')'
    if '[' not in t: t = re.sub(r'\s*\]\s*', ', ', t)
    return re.sub(r'\(\s+', '(', re.sub(r'\s+([),])', r'\1', re.sub(r'\s+', ' ', t))).strip(' ,_-')

def neat_title(title: str) -> str:
    """유튜브 제목에서 해시태그, 그림 글자, 묶음표 광고를 덜어 내고 파일 이름 꼴을 푼다. 남는 것이 너무 짧으면 원래 제목."""
    t = EMOJI.sub(' ', title)
    t = re.sub(r'^\s*박문호\s*박사님?_', '', re.sub(r'\.(?:avi|mp4|wmv|mov|mkv|flv|f4v)\s*$', '', t, flags=re.I))   # 파일 이름을 그대로 올린 제목
    t = re.sub(r'\[([^\]]*)_\s*(\d+)\s*\]\s*', r'\1 (\2), ', t)   # 조각 번호가 든 묶음표는 남긴다
    t = re.sub(r'\[[^\]]*\]|【[^】]*】', ' ', t)
    t = re.sub(r'\((?:[^()]*박문호[^()]*|[^()]*통합본[^()]*|풀\s*(?:영상|버전))\)', ' ', t)
    t = re.sub(r'(?:^|(?<=\s))#\S+', ' ', TAIL.sub('', t))
    t = re.sub(r'\s+', ' ', t).strip(' -|/_,·│')
    first = re.split(r'\s*[|│｜ㅣ]\s*', t)[0]   # 광고 문장을 막대로 이어 붙인 제목은 첫 문장만
    t = first if len(t) > 45 and len(first) >= 10 else t
    return tidy_file_name(t if len(re.sub(r'\W', '', t)) >= 4 else title.strip())

def josa(word: str, a: str, b: str) -> str:
    """받침이 있으면 a, 없으면 b를 붙인다. josa('시상', '을', '를') -> '시상을'"""
    c = ord(word[-1]) - 0xAC00
    if a == '으로' and c % 28 == 8: return word + b   # ㄹ받침 뒤는 「로」: 별로, 오늘로
    return word + (a if 0 <= c < 11172 and c % 28 else b)

def titles_of(content: Path) -> dict:
    return {r['video_id']: (r['다듬은 제목'], r['확인'] == TRIAL) for r in read_tsv(content / 'titles.tsv') if r.get('확인')}

def said_in(content: Path) -> dict:
    """방에서 고른 대목을 영상마다: {video_id: [(초, 하는 말, 확인 전인가, AI만 검토했나)]}"""
    out = collections.defaultdict(dict)
    for r in read_tsv(content / 'parts.tsv'):
        if r.get('확인'): out[r['video_id']][int(r['초'])] = (r['하는 말'], r['확인'] == TRIAL, r['확인'].startswith('AI'))
    return {v: [(t, *x) for t, x in sorted(m.items())] for v, m in out.items()}

class Titles:
    def __init__(self, content=None): self.hand = titles_of(content) if content else {}
    def __call__(self, vid, title): return self.hand[vid][0] if vid in self.hand else neat_title(title)
    def draft(self, vid): return vid in self.hand and self.hand[vid][1]

def chapter_words(chapters, hits, sec, common_ids=frozenset(), least=3, most=5):
    """[(시작, 끝, 이름, [(개념, 횟수, 처음 나온 초)])]. 이름 없는 챕터는 뺀다."""
    out = []
    for k, (t, name) in enumerate(chapters):
        end = chapters[k + 1][0] if k + 1 < len(chapters) else max(sec or 0, t)
        if UNTITLED.match(name): continue
        n, first = collections.Counter(), {}
        for u, c in hits:
            if t <= u < end and c not in common_ids: n[c] += 1; first.setdefault(c, int(u))
        out.append((t, end, name, [(c, x, first[c]) for c, x in sorted(n.items(), key=lambda p: (-p[1], p[0])) if x >= least][:most]))
    return out

def beads(rows, sec):
    """영상 길이를 한 줄로 놓은 토막들. [(시작, 폭 %)]"""
    if not sec or len(rows) < 2: return []
    starts = [r[0] for r in rows]
    return [(t, round(100 * ((starts[k + 1] if k + 1 < len(starts) else sec) - t) / sec, 2)) for k, t in enumerate(starts) if t < sec]

def neighbours(stage):
    """(앞 방, 다음 방). 의식 다음은 다시 우주."""
    k = STAGES.index(stage); return STAGES[k - 1], STAGES[(k + 1) % len(STAGES)]

def room_link(stage): return ROOM_OF.get(stage, f'/library/?stage={stage}')

def bridge(s, a, b):
    """두 방의 낱말이 가장 고르게 많이 나오는 직접 한 영상."""
    best = None
    for v, counts in s.counts.items():
        r = s.videos[v]
        if v in s.dup or r['owner'] != '직접' or r['stage'] not in (a, b) or not 600 <= (r['sec'] or 0) <= 7200: continue
        n = collections.Counter()
        for c, x in counts.items():
            if s.things[c]['name'] not in s.common: n[s.things[c]['stage']] += x
        score = (min(n[a], n[b]) / max(1, sum(n.values())), min(n[a], n[b]), v)
        if min(n[a], n[b]) >= 20 and (best is None or score > best[0]): best = (score, v, n[a], n[b])
    return best and best[1:]

def render_room(page, s, content: Path, out: Path, stage='뇌'):
    template, names = ROOMS[stage]
    titles = Titles(content)
    def card(v): return {**s.card(v), 'neat': titles(v, s.videos[v]['title']), 'draft': titles.draft(v), 'year': (s.card(v)['date'] or '')[:4]}
    ids = sorted(v for v, r in s.videos.items() if r['stage'] == stage and v in s.shown)
    by_name = {t['name']: t for t in s.things.values()}
    rows = [r for r in read_tsv(content / 'parts.tsv') if r['방'] == stage and r.get('확인') and r['video_id'] in s.videos]
    said = lambda name: [{**card(r['video_id']), 't': int(r['초']), 'say': r['하는 말'], 'trial': r['확인'] == TRIAL} for r in rows if r['부위'] == name]
    parts = []
    for k, name in enumerate(names):
        if name not in by_name: continue
        t = by_name[name]
        parts.append({'k': k, 'name': name, 'plain': t['plain'], 'obj': josa(name, '을', '를'), 'to': josa(name, '으로', '로'), 'n': len(s.by_concept[t['id']]), 'here': sum(t['id'] in s.about[v] for v in ids), 'moments': said(name)})
    dots = []
    for v in ids:
        mask = sum(1 << p['k'] for p in parts if by_name[p['name']]['id'] in s.about[v])
        dots.append([v, titles(v, s.videos[v]['title']), round((s.videos[v]['sec'] or 0) / 60), mask])
    lines = {r['방']: (r['한 줄'], r['확인'] == TRIAL) for r in read_tsv(content / 'rooms.tsv') if r.get('확인')}
    say = lines.get(stage, ('', False))
    picks = []
    for r in read_tsv(content / 'picks.tsv'):
        if r['무대'] == stage and r.get('확인') and r['video_id'] in s.videos:
            picks.append({**card(r['video_id']), 'why': r['고른 까닭'] if r.get('까닭 확인') else '', 'trial': r.get('까닭 확인') == TRIAL})
    path = [{**t, 'n': len(s.by_concept[t['id']])} for t in sorted(s.things.values(), key=lambda t: t['ord']) if t['stage'] == stage]
    top = max((p['n'] for p in path), default=1) or 1
    for p in path: p['r'] = round((p['n'] / top) ** .5, 3)
    doors = []
    for o, way in zip(neighbours(stage), ('앞 방', '다음 방')):
        b = bridge(s, stage, o)
        doors.append({'stage': o, 'k': STAGES.index(o) + 1, 'way': way, 'ready': o in ROOM_OF, 'href': room_link(o), 'n': sum(r['stage'] == o and v in s.shown for v, r in s.videos.items()),
                      'say': lines.get(o), 'bridge': card(b[0]) if b else None})
    # 확인 전인 글이 하나라도 있으면 화면 위에 한 번만 알린다
    study = said('공부법')   # 뇌 방에만 있다
    moments = [m for p in parts for m in p['moments']] + study
    next_new = [d['stage'] for d in doors if d['say'] and d['say'][1] or d['bridge'] and d['bridge']['draft']]
    unsure = say[1] or any(m['trial'] or m['draft'] for m in moments + picks) or bool(study and lines.get('공부법', ('', False))[1])
    if any(r['확인'].startswith('AI') for r in rows): page = partial(page, gemini=True)   # AI만 검토한 글이 있으면 틀이 알린다
    page(out, f'room/{stage}/index.html', template, here=True, stage=stage, k=STAGES.index(stage) + 1, say=say, total=len(ids), parts=parts, unsure=unsure or bool(next_new), unsure_say='' if unsure else f"옆방 {', '.join(next_new)}로 가는 문의 글은 사람이 아직 확인하지 않았다.", study=study, study_say=lines.get('공부법'),
         picks=picks, path=path, doors=doors, dots=json.dumps(dots, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'),
         captioned=s.captioned, videos=len(s.videos), study_links=[p for p in path if p['name'] in ('기억', '학습')])
    return len(ids)
