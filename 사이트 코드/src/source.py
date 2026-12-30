"""작품 DB와 자막 원본을 읽고, 내보내지 않을 것을 거른다. 읽기만 한다."""
import datetime, gzip, json, re, sqlite3, urllib.parse
from dataclasses import dataclass, field
from pathlib import Path

BAD_STATUS = {'예고', '미확인', '단서'}
BAD_WORKS = set()   # 따로 뺄 작품 번호
OTHER = {'모임 참여자', '언급이나 인용', '소개나 편집', '서평이나 책 소개', '행사 소식', '방송 소식', '수상'}
MINE = {'강의', '출연', '인터뷰이', '저자', '필자', '발명자'}

@dataclass
class Video:
    id: str; work_id: str; title: str; channel: str; url: str
    held: str = ''; uploaded: str = ''; approx: str = ''
    sec: 'int | None' = None; owner: str = '직접'
    chapters: list = field(default_factory=list); lines: list = field(default_factory=list)
    sub: str = ''            # 자막 종류: '', '자동', '사람'
    ep: tuple = (0, 0)       # (회, 강)
    order: int = 0           # DB에 들어온 차례(재생목록 차례)

@dataclass
class Work:
    id: str; type: str; title: str; program: str; outlet: str; date: str; precision: str
    role: str; owner: str; link: str = ''; link_kind: str = ''

def owner_of(role: str) -> str:
    if role == '추천': return '추천'
    if role in MINE or role.startswith('저서') or role.startswith('박자세 이름으로 낸'): return '직접'
    if role in OTHER or role.startswith('감수'): return '남'
    raise ValueError(f'처음 보는 역할: {role!r}')

def gone_ids(root: Path) -> set:
    p = root / 'raw/subs/_실패.tsv'
    return {l.split('\t')[0] for l in p.read_text(encoding='utf-8').splitlines() if l} if p.exists() else set()

def _int(x):
    try: return int(float(x))
    except (TypeError, ValueError): return None

def _date(s):   # '20251225' -> '2025-12-25'
    return f'{s[:4]}-{s[4:6]}-{s[6:8]}' if s and len(s) == 8 and s.isdigit() else ''

TITLE_DATE = re.compile(r'\((20\d\d)(?:[.년]\s*(\d{1,2})[.월]\s*(\d{1,2})\.?일?)?\)')

def held_in_title(title: str) -> str:
    """박자세 강의 제목에 적힌 강의한 날이나 해: '(2011)', '(2025.11.23)', '(2025년 6월 29일)'."""
    m = TITLE_DATE.search(title)
    if not m: return ''
    if not m[2]: return m[1]
    try: return datetime.date(int(m[1]), int(m[2]), int(m[3])).isoformat()
    except ValueError: return ''

def find_book(title: str) -> str:   # 주소가 없는 책은 국립중앙도서관에서 찾게 한다
    return 'https://www.nl.go.kr/NL/contents/search.do?kwd=' + urllib.parse.quote('박문호 ' + re.sub(r'\s*\(.*?\)', '', title))

def load(root: Path, exclude: set = frozenset()):
    db = sqlite3.connect(f'file:{root}/db/parkmunho.sqlite?mode=ro', uri=True)
    db.row_factory = sqlite3.Row
    wrows = {r['id']: r for r in db.execute('select * from works')}
    keep = {i for i, r in wrows.items() if r['status'] not in BAD_STATUS and i not in BAD_WORKS}
    owners = {i: owner_of(wrows[i]['role']) for i in keep}
    links = list(db.execute('select rowid as n,* from links order by rowid'))
    dead = gone_ids(root) | set(exclude)
    dead |= {l['video_id'] for l in links if l['video_id'] and (l['일부공개'] == 'Y' or l['alive'] == 'N' or l['work_id'] not in keep)}
    hidden = lambda url: any(v in url for v in dead)   # 근거 주소로 새는 것도 막는다

    videos, had_video, plain = {}, set(), {}
    for l in links:
        w, vid = l['work_id'], l['video_id']
        if vid: had_video.add(w)
        if w not in keep: continue
        if not vid:
            if l['url'] and l['alive'] != 'N' and not hidden(l['url']): plain.setdefault(w, l['url'])
            continue
        if vid in dead: continue
        f = root / f'raw/subs/{vid}.json.gz'
        d = json.loads(gzip.open(f, 'rt', encoding='utf-8').read()) if f.exists() else {}
        own = l['구분'] == '본인 채널'
        exact = l['date_exact'] or ''
        # 외부 영상의 date_exact는 올린 날과 같았다(490편 가운데 467편). 강의한 날로 적지 않는다.
        # 어림 날짜는 1년 폭의 창이다. 정확한 날을 아는 1,985편으로 재면 끝 해가 98.6% 맞고 첫 해는 1.4%만 맞는다.
        uploaded = _date(d.get('date')) or ('' if own else exact)
        v = Video(vid, w, l['title'], l['uploader'] or '', 'https://www.youtube.com/watch?v=' + vid,
                  held=(exact or (held_in_title(l['title']) if wrows[w]['type'] == '본인 강의' else '')) if own else '', uploaded=uploaded,
                  approx='' if uploaded else (l['date_to'] or '')[:4],
                  sec=_int(d.get('sec')) or _int(l['seconds']), owner=owners[w],
                  chapters=[(int(a), b) for a, b in d.get('chapters') or []],
                  lines=[(ms / 1000, s) for ms, s in d.get('lines') or []],
                  sub=d.get('kind') or '', ep=(_int(l['회']) or 0, _int(l['강']) or 0), order=l['n'])
        videos[vid] = v

    evidence = {}
    for r in db.execute('select work_id,url from evidence order by rowid'):
        if r['url'] and not hidden(r['url']): evidence.setdefault(r['work_id'], r['url'])

    with_video = {v.work_id for v in videos.values()}
    works = {}
    for i in sorted(keep):
        r = wrows[i]
        link, kind = (plain[i], '원본') if i in plain else (evidence[i], '근거') if i in evidence else (find_book(r['title']), '찾기') if r['type'] == '책' and i not in had_video else ('', '')
        # 영상이 모두 빠진 작품은 따로 볼 주소가 있을 때만 남긴다
        if i in had_video and i not in with_video and (not link or 'youtu' in link): continue
        works[i] = Work(i, r['type'], r['title'], r['program'] or '', r['outlet'] or '', r['date'] or '',
                        r['precision'] or '', r['role'], owners[i], link, kind)
    db.close()
    return works, videos
