"""전체 지도: 확인된 관계만으로 개념을 우주에서 의식까지 한 줄에 꿴다. build.py --rooms 일 때만 만든다."""
import re
from pathlib import Path
from .concepts import STAGES, read_tsv
from .rooms import Titles, josa

LIVE = ('관계', '다른 개념')   # relations.tsv에서 뜻을 붙인 상태
OPENING = ['별', '원자', '산소', '바다', '세포', '신경세포', '기억', '의식']   # 처음 보여 줄 길. 다섯 방을 모두 지나는 것을 사람이 골랐다
OTHERS = [('은하', '꿈'), ('빙하', '잠'), ('수소', '기억'), ('식물', '감정')]

def relations(path: Path) -> list:
    """확인된 관계만. 자막에서 온 칸은 없고, 문장은 이 사이트가 쓴 것이다."""
    out = []
    for r in read_tsv(path):
        if r['상태'] not in LIVE or not r.get('확인'): continue
        note, _, src = (r.get('물음') or '').partition(' 근거 ')
        if src and not re.fullmatch(r'https://\S+', src): raise ValueError(f"관계 {r['번호']}의 근거가 주소가 아니다: {src}")
        out.append({'id': int(r['번호']), 'a': r['주어'], 'b': r['목적어'], 'rel': r.get('관계', ''), 'say': r['문장'], 'v': r['video_id'], 't': int(r['초']), 'note': note.rstrip('.'), 'src': src, 'by': r['확인'].split()[0]})
    return out

def render_map(page, dump, s, content: Path, out: Path, path: Path, cues=None) -> int:
    """cues는 관계 번호마다 창에 보일 것(ideas.Ideas.cues). 없으면 대목은 영상 페이지로 간다"""
    things = sorted(s.things.values(), key=lambda t: t['ord'])
    at = {t['name']: k for k, t in enumerate(things)}; titles = Titles(content); rels = relations(path)
    for r in rels:
        if r['a'] not in at or r['b'] not in at: raise ValueError(f"관계 {r['id']}의 개념이 없다: {r['a']}, {r['b']}")
        if r['v'] not in s.videos: raise ValueError(f"관계 {r['id']}의 영상이 없다: {r['v']}")
        r['title'] = titles(r['v'], s.videos[r['v']]['title'])
    tied = {at[x] for r in rels for x in (r['a'], r['b'])}
    pairs = {frozenset((r['a'], r['b'])) for r in rels}
    opening = [at[x] for x in OPENING] if all(frozenset(p) in pairs for p in zip(OPENING, OPENING[1:])) else []
    data = {'C': [[t['name'], STAGES.index(t['stage']), len(s.by_concept[t['id']]), t['plain']] for t in things],
            'R': [[at[r['a']], at[r['b']], r['say'], r['v'], r['t'], r['title'], r['note'], r['src'], *([cues[r['id']]] if cues else [])] for r in rels], 'open': opening}
    bands = [{'stage': st, 'k': k + 1, 'names': [t['name'] for t in things if t['stage'] == st]} for k, st in enumerate(STAGES)]
    gemini = any(r['by'] == 'AI' for r in rels)
    page(out, 'map/index.html', 'map.html', k=0, here=None, menu='개념', bands=bands, n=len(things), tied=len(tied), rels=sorted(rels, key=lambda r: (min(at[r['a']], at[r['b']]), r['id'])),
         others=[p for p in OTHERS if at.get(p[0]) in tied and at.get(p[1]) in tied], josa=josa, data=dump(data).replace('<', '\\u003c'),
         unsure=gemini, unsure_say='개념을 잇는 문장은 AI가 자막과 맞춰 검토했고, 사람이 하나씩 확인한 것은 아니다.')
    return len(rels)
