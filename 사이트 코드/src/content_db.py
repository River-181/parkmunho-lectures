"""내용 DB 네 표를 만든다. 언제든 지우고 다시 만들 수 있다."""
import collections, itertools, os, sqlite3
from multiprocessing import Pool
from pathlib import Path
from .source import load
from .concepts import read_concepts, read_tsv, find, strip_course

METHOD = '낱말 v1'
SCHEMA = '''
CREATE TABLE videos(video_id TEXT PRIMARY KEY, work_id TEXT, title TEXT, channel TEXT, url TEXT, held TEXT, uploaded TEXT, approx TEXT, sec INT, owner TEXT, stage TEXT);
CREATE TABLE things(id TEXT PRIMARY KEY, kind TEXT, name TEXT, stage TEXT, ord INT, plain TEXT, checked INT);
CREATE TABLE marks(id INTEGER PRIMARY KEY, video_id TEXT, start REAL, "end" REAL, kind TEXT, thing_id TEXT, text TEXT, body TEXT, source TEXT, method TEXT, checked INT, note TEXT DEFAULT '', note_src TEXT DEFAULT '');
CREATE TABLE ties(video_id TEXT, a TEXT, b TEXT, kind TEXT, n INT, sec REAL, method TEXT, checked INT, PRIMARY KEY(video_id,a,b,kind));
CREATE INDEX marks_v ON marks(video_id,start); CREATE INDEX marks_t ON marks(thing_id); CREATE INDEX ties_ab ON ties(a,b);
'''

def stage_of(title_hits: set, counts: dict, cs: list) -> str:
    """제목의 개념이 먼저. 없으면 언급이 10번 이상이고 전체의 40% 이상인 무대."""
    by = {c.id: c for c in cs}
    in_title = collections.Counter(by[i].stage for i in sorted(title_hits) if i in by)
    if in_title:
        return max(in_title, key=lambda s: (in_title[s], sum(n for i, n in counts.items() if i in by and by[i].stage == s)))
    said = collections.Counter()
    for i, n in counts.items():
        if i in by: said[by[i].stage] += n
    if not said: return ''
    s, n = said.most_common(1)[0]
    return s if n >= 10 and n >= .4 * sum(said.values()) else ''

def ties_of(hits: list) -> dict:
    """30초 칸에서 함께 나온 짝. 두 칸 이상인 것만 (횟수, 처음 함께 나온 초)."""
    bins = collections.defaultdict(dict)
    for t, c in sorted(hits):
        bins[int(t // 30)].setdefault(c, t)
    n, first = collections.Counter(), {}
    for k in sorted(bins):
        for a, b in itertools.combinations(sorted(bins[k]), 2):
            n[a, b] += 1
            first.setdefault((a, b), min(bins[k][a], bins[k][b]))
    return {p: (v, first[p]) for p, v in n.items() if v >= 2}

def moments(hits: list, limit: int = 8) -> list:
    """60초 안에 같은 개념이 세 번 이상 나온 때. 많은 때부터 고르고 120초 안은 건너뛴다."""
    by = collections.defaultdict(list)
    for t, c in sorted(hits): by[c].append(t)
    starts = collections.defaultdict(dict)   # 시작 초 -> {개념: 횟수}
    for c, ts in by.items():
        j = 0
        for i, t in enumerate(ts):
            while j < len(ts) and ts[j] < t + 60: j += 1
            if j - i >= 3: starts[t][c] = j - i
    hits_in = {}
    for t in starts:
        inside = collections.Counter(c for u, c in hits if t <= u < t + 60)
        hits_in[t] = {c: n for c, n in inside.items() if n >= 3}
    chosen = []
    for t in sorted(starts, key=lambda t: (-sum(hits_in[t].values()), t)):
        if len(chosen) == limit: break
        if all(abs(t - u) >= 120 for u in chosen): chosen.append(t)
    return [(t, sorted(hits_in[t], key=lambda c: (-hits_in[t][c], c))) for t in sorted(chosen)]

_CS: list = []
def _init(path):
    global _CS; _CS = read_concepts(Path(path))

def _one(job):
    vid, title, lines = job
    hits = [(t, c) for t, s in lines for c in sorted(find(strip_course(s), _CS))]
    scored = [c for c in _CS if c.checked and not c.common]
    ok = {c.id for c in scored}
    counts = collections.Counter(c for _, c in hits if c in ok)
    stage = stage_of(find(strip_course(title), scored), counts, scored)
    return vid, hits, find(strip_course(title), _CS), stage, ties_of([h for h in hits if h[1] in ok])

def build_db(root: Path, content: Path, out: Path, loaded=None) -> dict:
    exclude = {r['video_id'] for r in read_tsv(content / 'exclude.tsv')}
    works, videos = loaded or load(root, exclude)
    cs = read_concepts(content / 'concepts.tsv')
    sure = {tuple(sorted(('개념:' + r['개념1'], '개념:' + r['개념2']))) for r in read_tsv(content / 'ties.tsv') if r.get('확인')}
    jobs = [(v.id, v.title, v.lines) for v in videos.values()]
    if len(jobs) > 200:
        with Pool(initializer=_init, initargs=(str(content / 'concepts.tsv'),)) as p:
            done = p.map(_one, jobs, chunksize=20)
    else:
        _init(content / 'concepts.tsv'); done = [_one(j) for j in jobs]

    tmp = out.with_suffix('.tmp'); tmp.unlink(missing_ok=True); out.parent.mkdir(exist_ok=True)
    db = sqlite3.connect(tmp); db.executescript(SCHEMA)
    db.executemany('insert into things values(?,?,?,?,?,?,?)', [(c.id, '개념', c.name, c.stage, c.ord, c.plain, int(c.checked)) for c in cs])
    # 대표작은 컴퓨터가 나눈 방이 아니라 사람이 고른 방에 둔다. 여기서 정하면 모든 화면이 따른다
    chosen = {r['video_id']: r['무대'] for r in read_tsv(content / 'picks.tsv') if r.get('확인')}
    stages = {d[0]: chosen.get(d[0]) or d[3] for d in done}
    db.executemany('insert into videos values(?,?,?,?,?,?,?,?,?,?,?)',
                   [(v.id, v.work_id, v.title, v.channel, v.url, v.held, v.uploaded, v.approx, v.sec, v.owner, stages[v.id]) for v in videos.values()])
    mark = 'insert into marks(video_id,start,"end",kind,thing_id,text,source,method,checked,body) values(?,?,?,?,?,?,?,?,?,?)'
    for v in videos.values():
        db.executemany(mark, [(v.id, t, None, '챕터', None, name, '유튜브 챕터', '', 0, '') for t, name in v.chapters])
    for vid, hits, in_title, _, ties in done:
        db.executemany(mark, [(vid, None, None, '언급', c, '', '제목', METHOD, 0, '') for c in sorted(in_title)])
        src = '사람 자막' if videos[vid].sub == '사람' else '자동 자막'
        # 언급에는 자막 문장을 넣지 않는다
        db.executemany(mark, [(vid, t, None, '언급', c, '', src, METHOD, 0, '') for t, c in hits])
        db.executemany('insert into ties values(?,?,?,?,?,?,?,?)', [(vid, a, b, '함께 나옴', n, sec, METHOD, int((a, b) in sure)) for (a, b), (n, sec) in ties.items()])
    for r in read_tsv(content / 'sections.tsv'):
        if r['video_id'] in videos:
            db.execute(mark, (r['video_id'], float(r['초']), None, '정리', None, r['소제목'], 'content', '새로 씀', int(bool(r.get('확인'))), r['내용']))
            db.execute('update marks set note=?, note_src=? where id=last_insert_rowid()', (r.get('설명') or '', r.get('설명 출처') or ''))
    for r in read_tsv(content / 'overviews.tsv'):
        if r['video_id'] in videos:
            db.execute(mark, (r['video_id'], None, None, '요약', None, r['요약'], 'content', '새로 씀', int(bool(r.get('확인'))), ''))
    counts = {t: db.execute(f'select count(*) from {t}').fetchone()[0] for t in ('videos', 'things', 'marks', 'ties')}
    db.commit(); db.close(); os.replace(tmp, out)
    return counts
