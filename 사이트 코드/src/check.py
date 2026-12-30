"""내보내기 전에 점검한다. 걸린 것을 글로 돌려준다. 비면 통과."""
import html, json, re, sqlite3, urllib.parse
from pathlib import Path
from .concepts import read_tsv
from .source import BAD_STATUS, BAD_WORKS, load, owner_of

HERE = Path(__file__).resolve().parent.parent
N = 20   # 자막에서 뽑는 글자 수

def bare(page: str) -> str:
    """표시를 모두 걷어 낸 글. 글 가운데 단추가 있어도 문장이 이어진다."""
    return html.unescape(re.sub(r'<[^>]*>', '', page))

def samples(lines, known: str) -> list:
    """이어지는 자막 줄에서 정해진 다섯 군데의 글 조각. 제목이나 챕터에도 있는 말은 뺀다."""
    text = ' '.join(s for _, s in lines)
    if len(text) < N: return []
    spots = [int((len(text) - N) * k / 5 + (len(text) - N) / 10) for k in range(5)]
    return [x for x in (text[i:i + N] for i in spots) if len(x.strip()) >= N - 2 and x not in known]

def barred(root: Path, exclude: set) -> set:
    """내보내면 안 되는 영상을 DB에서 따로 센다. source.load가 틀려도 여기서 걸린다."""
    c = sqlite3.connect(f'file:{root}/db/parkmunho.sqlite?mode=ro', uri=True)
    rows = c.execute("select l.video_id,l.\"일부공개\",l.alive,w.status,w.id from links l left join works w on w.id=l.work_id where l.video_id<>''").fetchall()
    c.close()
    p = root / 'raw/subs/_실패.tsv'
    failed = {l.split('\t')[0] for l in p.read_text(encoding='utf-8').splitlines()} - {''} if p.exists() else set()
    return exclude | failed | {v for v, unlisted, alive, status, w in rows if unlisted == 'Y' or alive == 'N' or w is None or status in BAD_STATUS or w in BAD_WORKS}

def check(out: Path, db: Path, root: Path, content: Path, loaded=None) -> list:
    bad = []
    exclude = {r['video_id'] for r in read_tsv(content / 'exclude.tsv')}
    works, videos = loaded or load(root, exclude)
    files = {p: p.read_text(encoding='utf-8') for p in sorted(out.rglob('*')) if p.is_file() and (p.suffix in ('.html', '.json', '.js', '.css') or p.name == 'llms.txt')}
    rel = lambda p: str(p.relative_to(out))
    odd = [rel(p) for p in sorted(out.rglob('*')) if p.is_file() and p not in files]
    if odd: bad.append(f'그림이나 모르는 파일이 있음: {odd[:3]}')
    pics = [rel(p) for p, t in files.items() if re.search(r'<img|<picture|<video|data:image|ytimg\.com', t)]
    if pics: bad.append(f'그림을 불러오는 곳이 있음: {pics[:3]}')

    # 내보내지 않는 영상
    c = sqlite3.connect(f'file:{root}/db/parkmunho.sqlite?mode=ro', uri=True)
    dead = {r[0] for r in c.execute("select video_id from links where video_id<>''")} - set(videos)
    c.close()
    dead |= barred(root, exclude)
    everything = '\n'.join(files.values())
    leaked = sorted(v for v in dead if v in everything or (out / 'v' / v).exists())
    if leaked: bad.append(f'내보내지 않는 영상(일부공개 등)이 섞임: {len(leaked)}편 {leaked[:3]}')

    # 확인하지 않은 것
    d = sqlite3.connect(f'file:{db}?mode=ro', uri=True)
    sure = {r[0] for r in d.execute('select name from things where checked=1')}
    plain = html.unescape(everything) + '\n' + '\n'.join(bare(t) for t in files.values() if 'class="w"' in t)   # 뜻 단추가 끼어든 글은 표시를 걷고도 본다
    lists = files.get(out / 'library/concepts.json', '') + files.get(out / 'library/pairs.json', '') + files.get(out / 'library/list.json', '') + files.get(out / 'library/videos.json', '')
    for name, why in d.execute('select name,plain from things where checked=0'):
        if f'"{name}"' in lists or f'"{name}|' in lists or f'|{name}"' in lists or f'/c/{name}/' in plain or (len(why) > 5 and why in plain): bad.append(f'확인 안 한 개념이 들어감: {name}')
    pages = {p.name for p in (out / 'c').iterdir() if p.is_dir()} if (out / 'c').exists() else set()
    if pages - sure: bad.append(f'확인 안 한 개념 페이지: {sorted(pages - sure)[:5]}')
    for p, text in files.items():
        if p.name == 'data.json' and p.parent.parent.name == 'v':
            try: names = {t[1] for t in json.loads(text)['things']}
            except (ValueError, KeyError): names = set()
            if names - sure: bad.append(f'확인 안 한 개념이 그래프에: {rel(p)}')
    for file, col in (('intro.tsv', '문장'), ('sections.tsv', '소제목'), ('sections.tsv', '내용'), ('sections.tsv', '설명'), ('overviews.tsv', '요약'), ('picks.tsv', '고른 까닭'), ('rooms.tsv', '한 줄'), ('parts.tsv', '하는 말'), ('words.tsv', '쉬운 풀이'), ('nexts.tsv', '까닭'),
                      ('paths.tsv', '물음'), ('paths.tsv', '한 줄'), ('sides.tsv', '한 줄'), ('courses.tsv', '한 줄'), ('lecture_says.tsv', '한 줄'), ('lecture_starts.tsv', '까닭')):
        for r in read_tsv(content / file):
            if not r.get('까닭 확인' if col == '고른 까닭' else '확인') and r.get(col) and r[col].split('{')[0] in plain: bad.append(f'확인 안 한 글이 들어감: {file} {r["_줄"]}째 줄')

    for r in read_tsv(content / 'titles.tsv'):   # 원래 제목에 같은 말이 있을 수 있어 큰 제목 자리만 본다
        if not r.get('확인') and f'>{r["다듬은 제목"]}</h1>' in html.unescape(files.get(out / 'v' / r['video_id'] / 'index.html', '')): bad.append(f'확인 안 한 제목이 들어감: {r["video_id"]}')

    def listing(name):
        try: return json.loads(files[out / 'library' / name])
        except (KeyError, ValueError): return None

    # 만든 이: DB의 역할과 목록, 영상 페이지의 표시가 같은가
    c = sqlite3.connect(f'file:{root}/db/parkmunho.sqlite?mode=ro', uri=True); role = {}
    for w, r in c.execute('select id,role from works'):
        try: role[w] = owner_of(r)
        except ValueError: pass
    of = dict(c.execute("select video_id,work_id from links where video_id<>''")); c.close()
    wrong = [r[0] for r in listing('list.json') or [] if role.get(r[0]) != r[6]] + [r[0] for r in listing('videos.json') or [] if role.get(of.get(r[0])) != r[5]]
    for v in videos:
        page = files.get(out / 'v' / v / 'index.html')
        if page and ('다른 사람이 만든 것' in page.split('id="player"')[0]) != (role.get(of.get(v)) != '직접'): wrong.append(v)
    if wrong: bad.append(f'만든 이 표시가 DB와 다름: {len(wrong)}곳 {wrong[:3]}')

    # 끊긴 안쪽 링크
    links = set()
    for p, text in files.items():
        if p.suffix == '.html': links |= set(re.findall(r'(?:href|src)="(/(?!/)[^"]*)"', text))
    links |= {r[7] for r in listing('list.json') or [] if r[7].startswith('/')}
    broken = []
    for url in links:
        path = urllib.parse.unquote(url.split('?')[0].split('#')[0])
        f = out / path.lstrip('/')
        if path.endswith('/'): f = f / 'index.html'
        if not f.is_file(): broken.append(url)
    if broken: bad.append(f'끊긴 링크 {len(broken)}개: {sorted(broken)[:5]}')

    # 수
    count = lambda sub: sum(1 for p in (out / sub).glob('*/index.html')) if (out / sub).exists() else 0
    nv = d.execute('select count(*) from videos').fetchone()[0]
    nw = sum(1 for w, n in d.execute('select work_id,count(*) from videos group by 1') if n > 1 and w in works)
    d.close()
    rows, vids = listing('list.json'), listing('videos.json')
    have = (nv, count('v'), count('w'), None if rows is None else len(rows), None if vids is None else len(vids))
    want = (len(videos), len(videos), nw, len(works), len(videos))
    if have != want: bad.append(f'수가 다름 (DB, 영상 페이지, 묶음 페이지, 목록, 영상 목록): {have} != {want}')

    # 자막 문장: 영상 페이지는 그 영상의 조각을, 함께 쓰는 파일은 모든 조각을 찾는다
    titles = '\n'.join([v.title for v in videos.values()] + [t for v in videos.values() for _, t in v.chapters])
    every, took, found = set(), 0, []
    for v in videos.values():
        ss = samples(v.lines, titles); took += len(ss); every.update(ss)
        # 함께 쓰는 파일: 고른 조각과 긴 줄의 첫머리. 그 영상 페이지: 긴 줄을 모두
        every.update(x[:N] for _, x in v.lines if len(x) >= N and x[:N] not in titles)
        own = files.get(out / 'v' / v.id / 'index.html', '') + files.get(out / 'v' / v.id / 'data.json', '')
        if 'class="w"' in own: own += '\n' + bare(own)
        win = {own[i:i + 15] for i in range(len(own) - 14)}   # 줄마다 찾지 않고 첫머리를 한 번에 견준다
        if any(s in own for s in ss) or any(len(x) >= 15 and x[:15] in win and x in own and x not in titles for _, x in v.lines): found.append(v.id)
    if not took and any(len(v.lines) > 2 for v in videos.values()): bad.append('자막 문장 점검이 조각을 하나도 뽑지 못함')
    for p, text in files.items():
        if p.parent.parent.name == 'v' or p.parent.name == 'static': continue
        if any(text[i:i + N] in every for i in range(len(text) - N + 1)): found.append(rel(p))
    if found: bad.append(f'자막 문장이 들어감: {len(found)}곳 {found[:3]}')

    # 우리가 쓴 글: 조회수, 긴 줄표
    ours = [p for sub in ('templates', 'static') for p in sorted((HERE / sub).iterdir())] + sorted(content.glob('*.tsv'))
    for p in ours:
        t = p.read_text(encoding='utf-8')
        if '\u2014' in t: bad.append(f'긴 줄표: {p.name}')
        if '조회수' in t: bad.append(f'조회수: {p.name}')
    if any('"views"' in t for t in files.values()): bad.append('조회수 칸이 결과에 있음')
    return bad
