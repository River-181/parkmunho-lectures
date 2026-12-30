"""AI가 이 사이트에 들어왔을 때 읽을 안내(llms.txt)와 개념, 관계를 한 번에 담은 자료(library/world.json).
화면에 이미 있는 것만 담는다. 자막은 넣지 않는다."""
from pathlib import Path
from .concepts import STAGES

RULES = ('문장은 이 사이트가 줄여 쓴 것이고 박사의 말 그대로가 아니다. 옮길 때는 영상의 그 대목을 함께 보인다.',
         '「박사가 이 대목에서 이렇게 말했다」는 기록이지 과학으로 맞다는 판정이 아니다. note가 있으면 지금 과학의 설명을 함께 전한다.',
         '이 자료에 없는 것은 박사가 말하지 않았다는 뜻이 아니다. 아직 찾지 못한 것이다.',
         '박사인 척 말하지 않는다. 박사의 생각을 짐작해서 지어내지 않는다.',
         '박문호 박사와 박자세의 공식 사이트가 아니다.')

def world(I) -> dict:
    return {'about': '박문호 박사의 강의에서 찾은 개념과, 개념을 잇는 대목', 'rules': list(RULES), 'rooms': list(STAGES),
            'concepts': [{'name': t['name'], 'room': t['stage'], 'plain': t['plain'], 'videos': len(I.s.by_concept.get(t['id'], [])), 'page': f"/c/{t['name']}/"} for t in I.things],
            'relations': [{'from': r['a'], 'relation': r['rel'], 'to': r['b'], 'say': r['say'], 'video': f"https://www.youtube.com/watch?v={r['v']}&t={int(r['t'])}s", 'page': f"/v/{r['v']}/", 'checked': r['by'], **({'note': r['note'], 'source': r['src']} if r['note'] else {})} for r in I.rels],
            'questions': [p['q'] for p in I.paths]}

def guide(I, nvideos: int) -> str:
    L = ['# 박문호 아카이브', '', f'> 우주에서 의식까지 하나로 꿰어 설명하는 사람, 박문호 박사의 영상 {nvideos:,}편과 글로 들어가는 입구다. 개인이 만든 사이트다.', '',
         '## 지킬 것', '', *(f'- {x}' for x in RULES), '',
         '## 먼저 읽을 것', '', f'- [개념과 관계](/library/world.json): 개념 {len(I.things)}개, 근거 대목이 붙은 관계 {len(I.rels)}개',
         '- [모든 영상](/library/videos.json): 영상마다 제목과 날짜', '- [이 사이트는](/about/): 어떻게 모으고 나눴고 어디가 틀릴 수 있나', '',
         '## 사람을 안내할 때', '',
         '- 궁금한 말이 있으면 그 개념 페이지(/c/이름/)로 간다. 풀이, 박사가 말한 대목, 이어진 개념이 차례로 있다.',
         '- 어디서 시작할지 모르면 아래 물음 가운데 하나를 권한다(/c/).', *(f"  - {p['q']}" for p in I.paths),
         '- 두 개념이 어떻게 이어지는지 물으면 지도(/map/)와 relations를 쓴다. 이어진 기록이 없으면 없다고 말한다.', '',
         '## 방', '', *(f"- [{s}](/room/{s}/): {', '.join(t['name'] for t in I.things if t['stage'] == s)}" for s in STAGES), '']
    return '\n'.join(L)

def render_forai(dump, write, I, nvideos: int, out: Path) -> None:
    write(out, 'library/world.json', dump(world(I))); write(out, 'llms.txt', guide(I, nvideos))
