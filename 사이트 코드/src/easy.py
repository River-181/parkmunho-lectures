"""간단히 보기(/easy/): 글과 링크만 있는 판. 그림도 움직임도 없다. 누르면 유튜브의 그 대목이 바로 열린다.
새로 쓴 설명은 없고, 이미 확인을 거친 풀이와 문장만 다시 쓴다. build.py --rooms 일 때만 쓴다."""
import collections
from pathlib import Path
from .concepts import STAGES
from .pages import day
from .person import books

def tube(v: str, t: int = 0) -> str: return f'https://www.youtube.com/watch?v={v}' + (f'&t={int(t)}s' if t else '')

def spoken(sec) -> str:
    """귀로 듣는 말처럼 적은 때: 1시간 2분 3초"""
    s = int(sec); h, m, s = s // 3600, s % 3600 // 60, s % 60
    return ' '.join(x for x in (f'{h}시간' if h else '', f'{m}분' if m else '', f'{s}초' if s else '') if x) or '처음'

def short(n: str) -> str: return n.replace(' 0분', '')   # 2시간 0분 -> 2시간

def by_year(I) -> list:
    """[(해 또는 '', [(달, [영상])])]. 새 해가 먼저, 해를 모르는 것은 끝. 다시 올라온 것과 남이 만든 것은 뺀다"""
    tree = collections.defaultdict(lambda: collections.defaultdict(list))
    for v in sorted(I.s.shown):   # 날짜와 제목이 같은 영상의 차례가 만들 때마다 바뀌지 않게
        w = I.card(v)['when']; y = w[:4] if w[:4].isdigit() else ''
        tree[y][int(w[5:7]) if len(w) >= 7 and w[5:7].isdigit() else 0].append(I.card(v))
    return [(y, [(m, sorted(vs, key=lambda c: (c['when'], c['title']))) for m, vs in sorted(ms.items(), key=lambda x: (x[0] == 0, x[0]))]) for y, ms in sorted(tree.items(), key=lambda x: x[0], reverse=True)]

def render_easy(page, dump, write, I, works, lectures, picks, content: Path, out: Path) -> int:
    s, kw = I.s, {'tube': tube, 'spoken': spoken, 'day': day, 'short': short}
    full = [l for l in lectures if l['gangs']]
    for n, l in enumerate(full, 1): l['easy'] = f'/easy/l/{n}/'
    years = by_year(I); own, _ = books(s, works, content)
    page(out, 'easy/index.html', 'easy_home.html', picks=[{**p, 'title': I.card(p['id'])['title']} for p in picks if p['why']][:3], rooms=[(st, [t['name'] for t in I.things if t['stage'] == st]) for st in STAGES],
         courses=[(c, [l for l in full if l['course'] == c]) for c in dict.fromkeys(l['course'] for l in full)], years=[(y, sum(len(vs) for _, vs in ms)) for y, ms in years], books=own, total=len(s.shown), **kw)
    for t in I.things:
        three = I.three(t['name']); seen = {c['v'] for c in three}
        page(out, f"easy/c/{t['name']}/index.html", 'easy_concept.html', t=t, three=three, most=[c for c in I.most(t, 13) if c['v'] not in seen][:10], lecs=[(l, g) for l in full for g in l['gangs'] if t['name'] in g['concepts']],
             mates=[x['name'] for x in I.things if x['stage'] == t['stage']], **kw)
    for l in full: page(out, l['easy'].strip('/') + '/index.html', 'easy_lecture.html', l=l, **kw)
    for y, ms in years: page(out, f"easy/y/{y or 'unknown'}/index.html", 'easy_year.html', y=y, months=ms, n=sum(len(vs) for _, vs in ms), years=[x for x, _ in years], **kw)
    page(out, 'easy/find/index.html', 'easy_find.html', **kw)
    write(out, 'easy/find.json', dump({'c': [t['name'] for t in I.things], 'v': [[c['v'], c['title'], day(c['when']) + (' 올림' if c['when'] and '올린' in c['what'] else ''), short(c['len'])] for _, ms in years for _, vs in ms for c in vs]}))
    return len(I.things) + len(full) + len(years) + 2
