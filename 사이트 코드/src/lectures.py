"""강의(/series/): 강좌마다 한 줄이 한 회, 한 칸이 한 강. build.py --rooms 일 때만 쓴다.

강의 주제와 방은 content/lectures.tsv에 사람이 읽을 수 있게 적어 둔 것이다. 자막의 낱말 수로 주제를 정하지 않는다.
주제는 영상 제목에서 가져오고, 제목과 내용이 다른 강만 자막을 읽고 고쳐 적는다. 그때는 「제목의 주제」 칸에 제목의 말을 남긴다."""
import collections, re
from pathlib import Path
from .concepts import STAGES, read_concepts, read_tsv, strip_course

LEFT_OUT = re.compile(r'천뇌82|요약|UHD_TCA')          # 같은 강의를 줄여 올린 것
VAGUE = {'생각', '의미', '느낌'}                        # 주제에 들어 있어도 그 개념을 다룬 강이 아니다
NOT_THIS = re.compile(r'타?원운동|시상하부|피질 아래')   # 글자는 같아도 그 개념이 아닌 말

def topic_concepts(topic: str, cs: list) -> list:
    t = NOT_THIS.sub('', strip_course(topic))
    return [c.name for c in cs if c.checked and c.name not in VAGUE and c.pattern.search(t)]

def who(mark: str) -> str:
    """확인 칸을 본 이"""
    w = mark.split()[0]
    return '사람' if w[0].isdigit() else w

def checked_line(gangs: list, say_by: str) -> str:
    """회마다 적는 안내: 주제가 어디서 왔고 누가 맞춰 봤나. AI의 검토와 사람의 확인을 섞지 않는다"""
    n, fixed = len(gangs), sum(bool(g['was']) for g in gangs); by = collections.Counter(g['by'] for g in gangs); g = by['AI'] + by['사람']
    out = ['강의 주제는 영상 제목에서 가져왔다.' if not fixed else f'강의 주제는 영상 제목에서 가져왔고, 제목과 내용이 다른 {fixed}강은 자막을 보고 고쳐 적었다.']
    if by['사람'] < n: out.append('주제와 색은 모두 AI가 자막과 맞춰 봤다.' if g == n else f'주제와 색은 {n}강 가운데 {g}강을 AI가 자막과 맞춰 봤다.' if g else '주제와 색은 아직 자막과 맞춰 보지 못했다.')
    if say_by and say_by != '사람': out.append('소개 글은 이 사이트가 썼고 AI가 검토했다.' if say_by == 'AI' else '소개 글은 이 사이트가 썼고 아직 검토하지 못했다.')
    if by['사람'] < n or say_by not in ('', '사람'): out.append('사람은 아직 확인하지 않았다.')
    return ' '.join(out)

def whole(s, wid, videos) -> list:
    """한 강을 통째로 찍은 것 한 벌. 다시 올린 것, 요약, 짧은 조각은 더하지 않는다."""
    from .pages import part_of
    vs = [v for v in s.work_videos(wid, videos) if not LEFT_OUT.search(v.title)]
    own = [v for v in vs if v.channel == '박문호 TV'] or vs
    full, one = [v for v in own if part_of(v) == 0], [v for v in own if part_of(v) == 1]; sec = lambda q: sum(v.sec or 0 for v in q)
    return one[:1] if one and sec(one[:1]) > sec(full) else full or one[:1] or [v for v in own if part_of(v) == 2]

def read_lectures(s, works, videos, content: Path) -> list:
    """[{강좌, 회, 해, 한 줄, gangs, slots, rest, hours}] 표에 없는 회는 gangs가 비고, 나뉜 영상만 센다."""
    ok = lambda f: [r for r in read_tsv(content / f) if r.get('확인')]
    cs = read_concepts(content / 'concepts.tsv'); table, year = collections.defaultdict(dict), {}
    for r in ok('lectures.tsv'):
        if r['방'] not in STAGES: raise ValueError(f"lectures.tsv {r['_줄']}째 줄: 방은 {', '.join(STAGES)} 가운데 하나다: {r['방']!r}")
        table[r['강좌'], int(r['회'])][int(r['강'])] = r; year[r['강좌'], int(r['회'])] = r['해']
    says = {(r['강좌'], int(r['회'])): (r['한 줄'], who(r['확인'])) for r in ok('lecture_says.tsv')}
    out = []
    for name, hoes in s.lectures(videos).items():
        for h, items in hoes.items():
            got, key, gangs = dict(items), (name, h), []
            for g, r in sorted(table.get(key, {}).items()):
                vs = whole(s, got[g], videos) if g in got else []
                if vs: gangs.append({'day': min((v.held for v in vs if len(v.held or '') == 10), default=''), 'g': g, 'topic': r['주제'], 'was': r.get('제목의 주제') or '', 'by': who(r['확인']), 'stage': r['방'], 'k': STAGES.index(r['방']) + 1, 'sec': sum(v.sec or 0 for v in vs), 'vids': [v.id for v in vs], 'concepts': topic_concepts(r['주제'], cs)})
            used = {g['g'] for g in gangs}
            rest = [{'wid': w, 'n': len(s.work_videos(w, videos)), 'label': f'{g}강' if g != 99 else ''} for g, w in items if g not in used]
            held = sorted({v.held[:4] for _, w in items for v in s.work_videos(w, videos) if v.held})
            top = max(used, default=0)
            out.append({'course': name, 'hoe': h, 'year': year.get(key) or (held or [''])[0], 'say': says.get(key, ('', ''))[0], 'checked': checked_line(gangs, says.get(key, ('', ''))[1]) if gangs else '', 'gangs': gangs, 'slots': [next((g for g in gangs if g['g'] == k), None) for k in range(1, top + 1)],
                        'rest': [r for r in rest if r['n']], 'clips': sum(r['n'] for r in rest), 'hours': round(sum(g['sec'] for g in gangs) / 3600)})
    return out

def cues_of(I, g) -> list:
    n, on = len(g['vids']), I.onward([c for c in g['concepts'] if c in I.tied] or g['concepts'][:1], stage=g['stage'])
    return [{**I.cue(v, 0, f"{g['g']}강 {g['topic']}" + (f'. 한 강을 {n}편으로 나눠 올린 것의 {k}편이다.' if n > 1 else '.'), ours=False, part=True), 'next': on} for k, v in enumerate(g['vids'], 1)]

def render_lectures(page, s, works, I, lectures: list, content: Path, out: Path) -> int:
    from .pages import length_text, target
    ok = lambda f: [r for r in read_tsv(content / f) if r.get('확인')]
    about, full = {r['강좌']: r['한 줄'] for r in ok('courses.tsv')}, [l for l in lectures if l['gangs']]
    for l in lectures:
        for g in l['gangs']: g['cues'] = cues_of(I, g); g['len'] = length_text(g['sec'])
        for r in l['rest']: r['href'] = target(works[r['wid']], s.by_work[r['wid']])
    find = {(l['course'], l['hoe']): l for l in full}
    starts = [{'name': r['이름'], 'why': r['까닭'], 'l': find[r['강좌'], int(r['회'])]} for r in ok('lecture_starts.tsv') if (r['강좌'], int(r['회'])) in find]
    names = list(dict.fromkeys(l['course'] for l in lectures))
    checks = collections.defaultdict(lambda: collections.defaultdict(list))   # 같은 말을 하는 회끼리 묶는다
    for l in full: checks[l['checked']][l['course']].append(str(l['hoe']))
    checks = [(text, list(by.items())) for text, by in checks.items()]
    page(out, 'series/index.html', 'room_lectures.html', menu='강의', here=None, k=0, checks=checks, starts=starts, courses=[(n, about.get(n, ''), [l for l in lectures if l['course'] == n]) for n in names], nhoe=len(full), ngang=sum(len(l['gangs']) for l in full), of=I.k)
    return sum(len(l['gangs']) for l in full)
