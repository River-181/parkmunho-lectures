"""곁방: 다섯 방 가운데 아직 자리가 없는 영상을 나눈다.

자리가 없다는 것은 content_db.stage_of()가 빈칸을 준 것이고, 여기서 그 값을 바꾸지 않는다.
개념 규칙이 늘어 stage가 생기면 다음에 만들 때 그 영상은 저절로 그 방으로 간다.
"""
import json, re
from collections import Counter, defaultdict
from pathlib import Path

from .concepts import STAGES, read_tsv
from .rooms import TRIAL, Titles, josa

NAME = '곁방'
HREF = f'/room/{NAME}/'
UNKNOWN = '모름'
THINGS = ['길', '역사', '공부', '말과 글씨', '종교와 철학']   # 갈래의 차례. side.js가 그리는 물건과 같은 차례
LEAST = 5         # 자막으로 정하려면 그 갈래의 낱말이 적어도 이만큼
SHARE = .5        # 그리고 모든 갈래 낱말의 이만큼
# 강의 이름과 채널 이름은 내용이 아니라서 제목에서 뺀다
NAMES = re.compile(r'137\s*억?\s*년?\s*우주의?\s*진화?|특별한\s*뇌과학|천문우주\S*\s*뇌과학\s*모임'
                   r'|박문호(?:의|박사의)?\s*자연과학\s*세상|자연과학세상|박문호\s*(?:박사)?(?:님)?|뇌\s?과학자|제?\s*\d*차?\s*천뇌(?:모임)?|#(?:박문호|뇌과학|공부|과학|유명인|월말)\S*')

# 내용은 모르지만 강의 이름이 방을 말해 주는 것. 근거가 약해서 맨 끝에만 쓴다
COURSE = re.compile(r'특별한\s*뇌과학')


class Sorter:
    def __init__(self, content):
        self.rules = [(r['이름'], r['종류'], re.compile(r['제목 규칙'], re.I),
                       re.compile(r['자막 규칙'], re.I) if r['자막 규칙'] else None)
                      for r in read_tsv(Path(content) / 'side.tsv')]
        self.branches = list(dict.fromkeys(n for n, k, _, _ in self.rules if k == '갈래'))

    def by_title(self, title):
        t = NAMES.sub(' ', title)
        for name, _, rule, _ in self.rules:
            m = rule.search(t)
            if m:
                return name, m.group()
        return None

    def by_words(self, text):
        n = Counter()
        for name, _, _, rule in self.rules:
            if rule:
                n[name] += len(rule.findall(text))
        if not n:
            return None
        name, k = n.most_common(1)[0]
        total = sum(n.values())
        if k >= LEAST and k >= SHARE * total:
            return name, f'{k}/{total}'
        return None


def siblings(videos):
    """강의 묶음마다(짧은 조각을 모은 묶음은 주제가 제각각이라 뺀다), 이미 방이 정해진 형제가 한 방에 몰려 있으면 그 방."""
    n = defaultdict(Counter)
    for v in videos:
        if v['work'] and v['stage'] and v['wtype'] == '본인 강의':
            n[v['work']][v['stage']] += 1
    out = {}
    for w, c in n.items():
        st, k = c.most_common(1)[0]
        if k >= 5 and k >= .7 * sum(c.values()):
            out[w] = (st, f'{k}/{sum(c.values())}')
    return out


def sort_side(videos, sorter, text_of):
    """videos: id, title, work, stage를 가진 것 모두. 돌려주는 것: {id: (이름, 근거 종류, 근거)}"""
    near = siblings(videos)
    out = {}
    for v in videos:
        if v['stage']:
            continue
        hit = sorter.by_title(v['title'])
        if hit:
            out[v['id']] = (hit[0], '제목', hit[1])
            continue
        hit = sorter.by_words(text_of(v))
        if hit:
            out[v['id']] = (hit[0], '자막', hit[1])
            continue
        hit = near.get(v['work'])
        if not hit and COURSE.search(v['title']):
            hit = ('뇌', '강의 이름')
        out[v['id']] = (hit[0], '묶음', hit[1]) if hit else (UNKNOWN, '', '')
    return out


def reason(name, kind, why):
    """후보마다 화면에 적는 근거 한마디. 자막의 말은 옮기지 않고 센 것만 적는다."""
    if kind == '제목': return f'제목의 「{why}」'
    if kind == '자막': k, n = why.split('/'); return f'자막에 나온 방 낱말 {n}번 가운데 {k}번이 {name}'
    if '/' in why: k, n = why.split('/'); return f'같은 강의의 나뉜 {n}편 가운데 {k}편이 {name}'
    return '강의 이름뿐이라 약한 근거'

def render_side(page, s, works, videos, content: Path, out: Path):
    """자리가 없는 영상의 방. 돌려주는 것: 화면에 실은 영상 [(id, 갈래나 방이나 모름, 근거 종류, 근거 한마디)]"""
    titles, sorter = Titles(content), Sorter(content)
    if sorter.branches and set(sorter.branches) != set(THINGS): raise ValueError(f'side.tsv의 갈래가 그림과 다릅니다: {sorter.branches}')
    kind = lambda w: works[w].type if w in works else ''
    all_ = [{'id': v, 'title': r['title'], 'work': r['work_id'], 'stage': r['stage'], 'wtype': kind(r['work_id'])} for v, r in sorted(s.videos.items())]
    got = {v: g for v, g in sort_side(all_, sorter, lambda v: ' '.join(t for _, t in videos[v['id']].lines)).items() if v in s.shown}
    sec = lambda v: s.videos[v]['sec'] or 0
    def card(v): return {**s.card(v), 'neat': titles(v, s.videos[v]['title']), 'draft': titles.draft(v), 'year': (s.card(v)['date'] or '')[:4]}
    def bunch(name):
        ids = sorted((v for v in got if got[v][0] == name), key=lambda v: (-sec(v), v))
        return {'name': name, 'n': len(ids), 'hours': round(sum(map(sec, ids)) / 3600), 'list': [{**card(v), 'why': reason(*got[v]) if name in STAGES else ''} for v in ids]}
    rows = [r for r in read_tsv(content / 'parts.tsv') if r['방'] == NAME and r.get('확인') and r['video_id'] in s.videos]
    moments = lambda name: [{**card(r['video_id']), 't': int(r['초']), 'say': r['하는 말'], 'trial': r['확인'] == TRIAL} for r in rows if r['부위'] == name]
    things = [{**bunch(n), 'k': k, 'moments': moments(n)} for k, n in enumerate(THINGS)]
    wait = [{**bunch(n), 'k': k, 'href': f'/room/{n}/', 'to': josa(n, '으로', '로')} for k, n in enumerate(STAGES, 1)]
    lost = bunch(UNKNOWN); lost['mute'] = sum(not videos[x['id']].lines for x in lost['list'])
    order = THINGS + STAGES + [UNKNOWN]
    dots = [[v, titles(v, s.videos[v]['title']), round(sec(v) / 60), order.index(g[0])] for v, g in got.items()]
    line = next((r for r in read_tsv(content / 'rooms.tsv') if r['방'] == NAME and r.get('확인')), None)
    marks = [r['확인'] for r in rows] + ([line['확인']] if line else [])
    page(out, f'room/{NAME}/index.html', 'room_side.html', here=True, k=6, stage=NAME, say=line['한 줄'] if line else '', things=things, wait=wait, lost=lost, total=len(got), nwait=sum(w['n'] for w in wait), nthing=sum(t['n'] for t in things),
         folded=sum(1 for v, r in s.videos.items() if not r['stage'] and v in s.dup), unsure=TRIAL in marks or any(m['draft'] for t in things for m in t['moments']), gemini=any(m.startswith('AI') for m in marks),
         dots=json.dumps(dots, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c'))
    return [(v, g[0], g[1], reason(*g) if g[0] in STAGES else g[2]) for v, g in got.items()]
