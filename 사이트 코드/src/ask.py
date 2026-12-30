"""자료실 찾기에 얹는 답: 물음을 알아듣고 확인된 문장, 개념, 강의로 잇는 데 쓸 것. build.py --rooms 일 때만 만든다.

자막 색인(words.json)은 문장을 싣지 않는다. 말마다 편수와 많아야 세 곳의 때뿐이다.
제목에 한 번이라도 나온 말만 넣어서 사람 이름 같은 뜻밖의 말이 드러나지 않게 하고,
1분 반마다 가리키는 말 수를 묶어서 모아 읽어도 자막을 되살릴 수 없게 한다."""
import collections, re
from pathlib import Path
from .concepts import strip_course

JOSA = sorted('은 는 이 가 을 를 의 에 도 와 과 로 으로 에서 에게 이나 나 만 부터 까지 라는 이라는 입니다 이다 이고 하고 보다 처럼 한테 인데 이라고 라고 들이 들을 들은 들의'.split(), key=len, reverse=True)
CASE = {'은', '는', '이', '가', '을', '를', '의', '에', '와', '과', '로', '으로', '도'}   # 이 가운데 셋 이상이 붙는 말만 이름씨로 본다
SKIP = {'조회수', '박문호', '박사님', '박사', '선생님', '안에서', '한가지', '이해하'}   # 내용을 가리키지 않는 말
TOKEN = re.compile('[가-힣]{2,}')
CELL, PLACES, PER_CELL, WORKS, COMMON = 90, 3, 4, 3, .2   # 한 칸의 초, 말마다 때, 칸마다 말, 적어도 나온 묶음, 너무 흔한 말의 몫

def stems(w: str) -> list:
    return [(w, '')] + [(w[:-len(j)], j) for j in JOSA if w.endswith(j) and len(w) - len(j) >= 2]

def word_index(videos, concepts) -> dict:
    """{말: [영상 편수, (video_id, 초), ...]}. 개념 규칙에 걸리는 말은 개념 쪽이 답하므로 뺀다."""
    from_titles = {s for v in videos.values() for w in TOKEN.findall(strip_course(v.title)) for s, _ in stems(w)}
    known = {s for s in from_titles - SKIP if not any(c.pattern.search(s) for c in concepts)}
    memo, joined, seen, spots = {}, collections.defaultdict(collections.Counter), collections.defaultdict(set), collections.defaultdict(list)
    own = [v for v in videos.values() if v.owner == '직접' and v.lines]
    for v in own:
        cells, first, josa = collections.defaultdict(collections.Counter), {}, set()
        for t, text in v.lines:
            b = int(t // CELL)
            for w in TOKEN.findall(text):
                got = memo.get(w)
                if got is None: got = memo[w] = [(s, j) for s, j in stems(w) if s in known]
                for s, j in got: cells[s][b] += 1; first.setdefault((s, b), int(t)); josa.add((s, j))
        for s, j in josa:
            if j in CASE: joined[s][j] += 1
        for s, c in cells.items():
            seen[s].add(v.id); b, n = min(c.items(), key=lambda x: (-x[1], x[0]))
            if n > 1: spots[s].append((-n, v.id, first[s, b], b))
    out, full = {}, collections.Counter()
    for s in sorted(spots):
        if len({videos[v].work_id for v in seen[s]}) < WORKS or len(seen[s]) > COMMON * len(own) or sum(n > 1 for n in joined[s].values()) < 3: continue
        used, places = set(), []
        for _, v, t, b in sorted(spots[s]):
            if videos[v].work_id in used or full[v, b] >= PER_CELL: continue
            used.add(videos[v].work_id); full[v, b] += 1; places.append((v, t))
            if len(places) == PLACES: break
        if places: out[s] = [len(seen[s]), *places]
    return out

def render_ask(dump, write, I, lectures, videos, concepts, out: Path) -> int:
    from .pages import date_of, length_text
    data = {'C': [[t['name'], I.k[t['name']], t['plain']] for t in I.things], 'cues': I.cues, 'R': [[r['id'], I.at[r['a']], I.at[r['b']], r['rel']] for r in I.rels],
            'three': {t['name']: I.three(t['name']) for t in I.things if t['name'] in I.parts}, 'paths': [p['q'] for p in I.paths], 'tied': sorted(I.at[x] for x in I.tied),
            'sides': [{'q': x['q'], 'on': x['on'], 'say': x['say'], 'rows': [[w, c] for w, c in x['rows']], 'ids': x['ids']} for x in I.sides],
            'lec': [[l['course'], l['hoe'], l['year'], g['g'], g['topic'], length_text(g['sec']), g['concepts']] for l in lectures for g in l['gangs']]}
    write(out, 'library/ask.json', dump(data))
    words = word_index(videos, concepts); ids = sorted({v for x in words.values() for v, _ in x[1:]}); at = {v: k for k, v in enumerate(ids)}
    write(out, 'library/words.json', dump({'v': [[v, *date_of(videos[v])] for v in ids], 'w': {s: [x[0], *(n for v, t in x[1:] for n in (at[v], t))] for s, x in words.items()}}))
    return len(words)
