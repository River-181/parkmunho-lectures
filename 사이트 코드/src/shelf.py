"""자료실의 책꽂이와 펼쳐 보기에 줄 것, 그리고 스크립트 없이 보는 목록. 책등을 나누고 그리는 일은 static/shelf.js가 한다."""
from pathlib import Path
from .rooms import Titles

OTHER = {'남': '다른 사람이 만든 것', '추천': '추천 도서 목록'}

# 방을 정하지 못한 영상을 꽂는 칸. 이름, 방으로 가는 링크, 색은 여기만 고치면 세 보기가 모두 바뀐다.
# href를 적으면 칸 이름이 그 방으로 가는 링크가 된다. colors는 바탕, 글씨, 점, 밝은 점.
LEFT = {'name': '곁방', 'part': '곁방에 있는', 'href': '/room/곁방/',
        'say': '다섯 방 가운데 아직 자리가 없는 영상이다. 한 강의에서도 자리를 정하지 못한 편은 여기에 따로 꽂았다.',
        'colors': ['#4b1a33', '#fff1ea', '#c98aa0', '#ffd9a0']}
NO_ROOM = {**LEFT, 'name': '아직 나누지 못함', 'href': ''}   # --rooms 없이 만들 때는 곁방 페이지가 없다

def covers(picks, titles: Titles) -> list:
    """표지로 보일 대표작. 방은 사람이 고른 방이다."""
    return [{'id': p['id'], 'room': p['stage'], 'title': titles(p['id'], p['title']), 'why': p['why'], 'draft': titles.draft(p['id'])} for p in picks]

def room_of(picks) -> dict:
    """대표작은 컴퓨터가 나눈 방이 아니라 고른 방에 둔다. 자료실의 세 보기와 거르기가 모두 이것을 따른다."""
    return {p['id']: p['stage'] for p in picks}

def plain_rows(rows) -> list:
    """list.json의 한 줄 -> 목록의 글. library.js의 workRow와 같은 말을 쓴다."""
    out = []
    for r in rows:
        wid, kind, title, outlet, year, _, owner, href, _, n, _, date, link = r
        meta = [kind, outlet, date or year or '날짜 모름', f'영상 {n}편' if n > 1 else '',
                ({'근거': '근거 보기', '찾기': '도서관에서 찾기'}.get(link, '원본 보기') if href else '링크 없음') if not n else '', OTHER.get(owner, '')]
        out.append({'title': title, 'href': href, 'meta': ' · '.join(x for x in meta if x), 'year': year})
    return out
