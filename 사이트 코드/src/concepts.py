"""개념 목록(content/concepts.tsv)을 읽고 글에서 찾는다."""
import re
from dataclasses import dataclass
from pathlib import Path

STAGES = ['우주', '지구', '생명', '뇌', '의식']
# 강좌 이름은 개념이 아니다 (scripts/map_draft.py의 규칙)
COURSE = re.compile(r'137\s*억?\s*년?\s*우주의?\s*진화|우주의?\s*진화|별의\s*진화|특별한\s*뇌과학|뇌과학|학습\s*탐사|빅\s*히스토리|\[?책\s*소개\]?')

@dataclass
class Concept:
    id: str; name: str; stage: str; ord: int; pattern: 're.Pattern'; checked: bool
    plain: str = ''
    common: bool = False   # 흔한 말: 찾기에는 쓰고 무대, 그래프, 대목 고르기에서는 뺀다

def read_tsv(path: Path) -> list[dict]:
    """첫 줄이 칸 이름인 TSV. 줄 번호를 '_줄'에 담는다."""
    if not path.exists(): return []
    rows = path.read_text(encoding='utf-8-sig').splitlines()
    if not rows: return []
    head = rows[0].split('\t')
    out = []
    for n, line in enumerate(rows[1:], 2):
        if not line.strip() or line.startswith('#'): continue
        cells = line.split('\t')
        out.append({**{h: (cells[i].strip() if i < len(cells) else '') for i, h in enumerate(head)}, '_줄': n})
    return out

def read_concepts(path: Path) -> list[Concept]:
    out, seen = [], set()
    for r in read_tsv(path):
        where = f'{path.name} {r["_줄"]}째 줄'
        name = r.get('이름', '')
        if not name or '/' in name or name in seen: raise ValueError(f'{where}: 이름이 비었거나 겹치거나 / 가 있다: {name!r}')
        seen.add(name)
        if r.get('무대') not in STAGES: raise ValueError(f'{where}: 무대는 {", ".join(STAGES)} 가운데 하나다: {r.get("무대")!r}')
        try:
            pat = re.compile(r.get('낱말 규칙') or re.escape(name), re.I); order = int(r.get('차례') or 0)
        except (re.error, ValueError) as e:
            raise ValueError(f'{where}: 낱말 규칙이나 차례가 잘못되었다: {e}')
        out.append(Concept('개념:' + name, name, r['무대'], order, pat, bool(r.get('확인')), r.get('쉬운 풀이', ''), bool(r.get('흔함'))))
    return sorted(out, key=lambda c: c.ord)

def strip_course(title: str) -> str:
    return COURSE.sub('', title)

def find(text: str, cs: list) -> set:
    return {c.id for c in cs if c.pattern.search(text)}
