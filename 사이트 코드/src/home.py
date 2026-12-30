"""첫 화면(--rooms). 우주에서 의식까지 좁혀 오는 여섯 장면과, 아래의 고르는 자리들."""
import json
from pathlib import Path
from .concepts import STAGES, read_tsv
from .pages import intro_of
from .rooms import ROOM_OF, TRIAL, Titles, josa, room_link

FIRST = {'지구': ('EwKZ40-HbW0', 7553)}   # 대표작에 고른 대목이 없는 방에서 먼저 보일 것
ONE = ('2cXGk7udOCE', 3477)   # 「잠깐」에 놓는 대목. parts.tsv에서 확인한 것 가운데 내용 글까지 있는 영상

def moments_of(rows, picks, stage):
    """방마다 한 대목: 대표작에서 고른 대목이 먼저, 없으면 그 방의 첫 대목, 그것도 없으면 대표작 한 편."""
    mine = [r for r in rows if r['방'] == stage]
    chosen = {p['id'] for p in picks}
    return next((r for r in mine if (r['video_id'], int(r['초'])) == FIRST.get(stage) or r['video_id'] in chosen), mine[0] if mine else None)

def render_zoom(page, s, works, content: Path, out: Path, picks, groups, clock, land: Path) -> int:
    titles = Titles(content); ok = lambda name: [r for r in read_tsv(content / name) if r.get('확인')]
    lines = {r['방']: r for r in ok('rooms.tsv')}
    rows = [r for r in ok('parts.tsv') if r['video_id'] in s.videos]
    ids = sorted(v for v, r in s.videos.items() if r['stage'] in STAGES and v in s.shown)
    dots = [[STAGES.index(s.videos[v]['stage']) + 1, round((s.videos[v]['sec'] or 0) / 60), v, titles(v, s.videos[v]['title'])] for v in ids]
    marks = [r['확인'] for r in lines.values()]
    def moment(r):
        marks.append(r['확인']); return {'say': r['하는 말'], 'href': f"/v/{r['video_id']}/?t={int(r['초'])}", 'how': f"{clock(int(r['초']))}부터 듣기, {titles(r['video_id'], s.videos[r['video_id']]['title'])}"}
    scenes = []
    for k, st in enumerate(STAGES, 1):
        r = moments_of(rows, picks, st); p = next((p for p in picks if p['stage'] == st and p['why']), None)
        m = moment(r) if r else p and {'say': p['why'], 'href': f"/v/{p['id']}/", 'how': f"{p['length']}, {titles(p['id'], p['title'])}"}
        after = STAGES[k] if k < len(STAGES) else ''
        scenes.append({'k': k, 'stage': st, 'say': lines.get(st, {}).get('한 줄', ''), 'n': sum(d[0] == k for d in dots), 'moment': m, 'ready': st in ROOM_OF, 'href': room_link(st),
                       'next': josa(after, '으로', '로') if after else '이제 볼 것 고르기'})
    times = []
    r = next((r for r in rows if (r['video_id'], int(r['초'])) == ONE), None)
    if r: m = moment(r); times.append({'group': '잠깐', 'say': m['say'], 'href': m['href'], 'stage': r['방'], 'meta': m['how']})
    for g in ('30분 안', '1시간쯤', '길게'):
        p = next((p for p in picks if p['group'] == g), None)
        if p: times.append({'group': g, 'say': p['why'] or titles(p['id'], p['title']), 'href': f"/v/{p['id']}/", 'stage': p['stage'], 'meta': f"{p['length']}, {titles(p['id'], p['title'])}"})
    intro = ok('intro.tsv'); marks += [r['확인'] for r in intro]
    marks += [r.get('까닭 확인') for r in read_tsv(content / 'picks.tsv') if r.get('확인')]
    mine = [w for w in works.values() if w.owner == '직접']
    page(out, 'index.html', 'home_zoom.html', k=0, here=None, scenes=scenes, times=times, npicks=len(picks), groups=groups, ndots=len(dots), videos=len(s.videos), nworks=len(works),
         intro=intro_of(s, content), nconcepts=sum(len(ts) for _, ts in groups), kinds=[(n, sum(w.type == n for w in mine)) for n in ('논문', '특허')],
         unsure=TRIAL in marks, unsure_say='이 화면의 글 가운데 사람이 아직 확인하지 않은 것이 있다.')
    (out / 'static').mkdir(exist_ok=True)
    (out / 'static/home.json').write_text(json.dumps({'dots': dots, 'land': land.read_text().strip() if land.exists() else ''}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    return len(dots)
