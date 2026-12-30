"""「박문호는 어떤 사람인가」(/person/)와 「이 사이트는」(/about/). --rooms일 때만 만든다.
수는 만들 때마다 센다. 사실은 내용 DB와 content/에 근거가 있는 것만 적고, 근거가 빠지면 그 줄은 나오지 않는다."""
import collections, re
from pathlib import Path
from .concepts import STAGES, read_tsv
from .pages import clock, intro_of, length_text, picks_of, target
from .rooms import TRIAL, Titles

SIDE = '곁방'
ROOMS = [*STAGES, SIDE]
# 네 시기로 나눈 해는 이 사이트의 제안이다
PERIODS = [(0, 2006, '1993~2006'), (2007, 2012, '2007~2012'), (2013, 2019, '2013~2019'), (2020, 9999, '2020~')]
OUTSIDE = {'방송', '라디오', '팟캐스트', '강연', '인터뷰'}   # 재방송은 같은 것이라 뺀다
WROTE = {'논문', '특허', '학위 논문', '기고'}
DATED = {'day', 'month', 'year'}   # 게시일은 올린 날이고 approx는 어림이라 한 해로 적지 않는다

def rows(content: Path, name: str) -> list:
    return read_tsv(content / name) if (content / name).exists() else []

def who(mark: str) -> str:
    """확인 칸을 본 이."""
    m = (mark or '').strip()
    if re.match(r'\d{4}-|사람', m): return '사람'
    return next((x for x in ('AI',) if m.startswith(x)), '확인 전')

def mine(s) -> dict:
    """박사가 직접 말하는 영상. 다시 올린 것은 뺀다."""
    return {v: r for v, r in s.videos.items() if r['owner'] == '직접' and v not in s.dup}

def years(s, works: dict) -> list:
    """해마다 [그해에 한 것]과 [유튜브에 올라온 영상]. 둘은 날짜의 뜻이 달라 따로 센다."""
    got = collections.defaultdict(lambda: {'books': [], 'out': 0, 'wrote': 0, 'held': 0, 'up': collections.Counter(), 'rough': 0})
    for w in works.values():
        y = w.date[:4]
        if w.owner != '직접' or w.precision not in DATED or not y.isdigit(): continue
        if w.type == '책': got[int(y)]['books'].append(w.title)
        elif w.type in OUTSIDE: got[int(y)]['out'] += 1
        elif w.type in WROTE: got[int(y)]['wrote'] += 1
    for r in mine(s).values():
        if r['held']: got[int(r['held'][:4])]['held'] += 1
        y = (r['uploaded'] or r['approx'] or '')[:4]
        if not y.isdigit(): continue
        got[int(y)]['up'][r['stage'] or SIDE] += 1
        if not r['uploaded']: got[int(y)]['rough'] += 1
    if not got: return []
    top = max((sum(g['up'].values()) for g in got.values()), default=0) or 1
    out = []
    for y in range(min(got), max(got) + 1):
        g = got[y]; n = sum(g['up'].values())
        out.append({'y': y, **{k: g[k] for k in ('books', 'out', 'wrote', 'held', 'rough')}, 'n': n,
                    'bar': [(ROOMS.index(st) + 1, st, g['up'][st], round(g['up'][st] / top * 100, 2)) for st in ROOMS if g['up'][st]]})
    return out

def periods(table: list) -> list:
    out = []
    for a, b, name in PERIODS:
        rs = [r for r in table if a <= r['y'] <= b]
        if rs: out.append({'name': name, 'rows': rs, 'books': sum(len(r['books']) for r in rs), 'out': sum(r['out'] for r in rs),
                           'wrote': sum(r['wrote'] for r in rs), 'n': sum(r['n'] for r in rs)})
    return out

def link_of(s, w) -> tuple:
    """(근거 주소, 누르는 말). 영상이 있으면 그 영상 페이지."""
    ids = s.by_work.get(w.id, [])
    href = target(w, ids)
    return href, '영상 보기' if ids else {'근거': '근거 보기', '찾기': '도서관에서 찾기'}.get(w.link_kind, '원본 보기') if href else ''

def path(s, works: dict, intro: list) -> list:
    """걸어온 길 [(때, 문장, 근거 [(말, 주소)])]."""
    out = []
    def fact(when, say, ids=()):
        ev = []   # 도서관 찾기 주소는 근거가 아니다
        for w in (works[i] for i in ids if i in works and works[i].link_kind != '찾기'):
            href, label = link_of(s, w)
            if href: ev.append((f'{w.outlet} 기사' if w.type == '기사' else label, href))
        if ev: out.append((when, say, ev))
    said = lambda k: (intro[k][0], [(intro[k][1], intro[k][2])] if intro[k][1] else []) if k in intro else None
    if said(1): out.append(('1987~2018', *said(1)))
    fact('1993', '텍사스 A&M 대학에 석사 논문을 냈다. 인화인듐 반도체의 전극에 관한 것이다.', ['thesis-1993'])
    for kind, unit, word in (('논문', '편', '학술 논문'), ('특허', '건', '특허의 발명자')):
        ws = sorted((w for w in works.values() if w.type == kind and w.owner == '직접' and w.date[:4].isdigit()), key=lambda w: w.date)
        if ws:
            a, b = ws[0].date[:4], ws[-1].date[:4]
            out.append((a if a == b else f'{a}~{b}', f'{word} {len(ws)}{unit}이 자료실에 있다.' if kind == '논문' else f'{word}로 오른 것 {len(ws)}{unit}이 자료실에 있다.', [('자료실에서 보기', f'/library/?type={kind}')]))
    fact('2007', '불교TV에서 뇌를 주제로 특강을 했다.', ['art-160e9cdf89'])
    fact('2008', '책 『뇌, 생각의 출현』을 냈다.', ['art-7bbdbcbdc8'])
    if said(3): out.append(('2010~', *said(3)))
    fact('2015', '그가 강의하는 모임 박자세(박문호의 자연과학 세상)가 유미과학문화상을 받았다.', ['art-a8c3a2a793', 'art-a277113ebf'])
    fact('2017', '박자세의 서호주 학습탐사에서 현장 강의를 했다.', ['waus-field-2017'])
    return sorted(out, key=lambda x: x[0][:4])

def books(s, works: dict, content: Path) -> tuple:
    """(저서, 박자세 이름으로 낸 책). 개정판은 같은 책으로 묶는다."""
    room = {r['책']: r['방'] for r in rows(content, 'books.tsv') if r.get('확인')}
    got = {}
    for w in sorted((w for w in works.values() if w.type == '책' and w.owner == '직접'), key=lambda w: (w.date, w.id)):
        name = re.sub(r'\s*\((초판|개정판)\)', '', w.title)
        href, label = link_of(s, w)
        b = got.setdefault(name, {'title': name, 'eds': [], 'own': w.role.startswith('저'), 'room': 0})
        st = room.get(w.title) or room.get(name)
        if st in STAGES: b['room'] = STAGES.index(st) + 1
        b['eds'].append({'year': w.date[:4], 'ed': '개정판' if '개정판' in w.title else '', 'href': href, 'label': label})
    return [b for b in got.values() if b['own']], [b for b in got.values() if not b['own']]

def top_concepts(s, common, most=12) -> list:
    """흔한 말을 뺀 개념 가운데 많이 다루는 것. 수는 /c/이름/ 에 적힌 수와 같다."""
    got = [(len(s.by_concept.get(t['id'], [])), t) for t in s.things.values() if t['name'] not in common]
    got = sorted((x for x in got if x[0]), key=lambda x: (-x[0], x[1]['ord']))[:most]
    return [{'name': t['name'], 'n': n, 'k': STAGES.index(t['stage']) + 1, 'w': round(n / got[0][0] * 100, 1)} for n, t in got]

def starts(s, content: Path) -> list:
    """처음이면: 대표작 첫 편, 짧은 대표작, 강의 한 회."""
    picks, titles = picks_of(s, content), Titles(content)
    out, seen = [], set()
    for head, p in (('한 편만 본다면', picks[0] if picks else None), ('짧게 본다면', next((p for p in picks if p['group'] == '30분 안'), None))):
        if p and p['id'] not in seen:
            seen.add(p['id'])
            out.append({'head': head, 'title': titles(p['id'], p['title']), 'why': p['why'], 'meta': p['length'], 'href': f"/v/{p['id']}/"})
    l = next((r for r in rows(content, 'lecture_starts.tsv') if r.get('확인')), None)
    if l: out.append({'head': '강의를 처음부터', 'title': f"{l['강좌']} 제{l['회']}회", 'why': l['까닭'], 'meta': '', 'href': f"/series/#{l['강좌']}/{l['회']}"})
    return out

def render_person(page, s, works: dict, content: Path, out: Path, common=frozenset()) -> None:
    ok = [r for r in rows(content, 'intro.tsv') if r.get('확인')]
    intro = {int(r['차례']): x for r, x in zip(ok, intro_of(s, content))}
    own, group = books(s, works, content)
    table = years(s, works)
    everyone = mine(s)
    essays = sorted((w for w in works.values() if w.type == '기고' and w.owner == '직접'), key=lambda w: w.date)
    page(out, 'person/index.html', 'person.html', menu='박문호', here=None, k=0, path=path(s, works, intro), periods=periods(table), rooms_=ROOMS,
         hatched=any(r['rough'] * 2 > r['n'] > 0 for r in table), nodate=sum(not (r['uploaded'] or r['approx']) for r in everyone.values()), rough=sum(r['rough'] for r in table), nmine=len(everyone),
         intro2=intro.get(2), own=own, group=group, top=top_concepts(s, common), starts=starts(s, content),
         essays=[{'date': w.date[:7], 'title': w.title, 'outlet': w.outlet, 'href': link_of(s, w)[0]} for w in essays])

# 누가 확인했는지 셀 글: 이름, 파일, 확인 칸, 글이 든 칸
CHECKED = [('영상의 대목마다 쓴 글', ['sections.tsv'], '확인', '내용'), ('방에서 고른 대목', ['parts.tsv'], '확인', '하는 말'),
           ('대표작을 고른 까닭', ['picks.tsv'], '까닭 확인', '고른 까닭'), ('개념의 쉬운 풀이', ['concepts.tsv'], '확인', '쉬운 풀이'),
           ('강의의 회와 강 설명', ['lectures.tsv', 'lecture_says.tsv'], '확인', ''), ('다듬은 영상 제목', ['titles.tsv'], '확인', '다듬은 제목')]
WHO = ['사람', 'AI', '확인 전']

def tally(content: Path) -> list:
    out = []
    for name, files, col, text in CHECKED:
        n = collections.Counter(who(r.get(col)) for f in files for r in rows(content, f) if not text or r.get(text))
        if n: out.append((name, [n[w] for w in WHO]))
    return out

def render_about(page, s, works: dict, content: Path, out: Path) -> None:
    everyone = mine(s)
    stage = collections.Counter(r['stage'] or SIDE for v, r in s.videos.items() if v in s.shown)
    own = {re.sub(r'\s*\((초판|개정판)\)', '', w.title) for w in works.values() if w.type == '책' and w.role.startswith('저')}
    page(out, 'about/index.html', 'about.html', nvideos=len(s.videos), ndup=len(s.dup), nmine=len(everyone),
         hours=sum(r['sec'] or 0 for r in everyone.values()) // 3600, captioned=s.captioned, nworks=len(works), nbooks=len(own),
         nconcepts=len(s.things), stage=[(i + 1, st, stage[st]) for i, st in enumerate(ROOMS)], who=WHO, tally=tally(content))
