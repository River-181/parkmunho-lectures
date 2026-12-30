#!/usr/bin/env python3
"""사이트를 만든다: 읽기 -> 내용 DB -> out.new/ -> 점검 -> 통과하면 out/ 과 바꾼다.
쓰기: python3 build.py            (확인 칸이 채워진 글만 실린다)
     python3 build.py --rooms    (방과 새 영상 페이지까지)
     python3 build.py --content <시험용 content> --out <다른 폴더>"""
import argparse, shutil, sys, time
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
from src import pages
from src.ask import render_ask
from src.check import check
from src.concepts import read_concepts, read_tsv
from src.content_db import build_db
from src.easy import render_easy
from src.forai import render_forai
from src.home import render_zoom
from src.ideas import Ideas, render_ideas, render_table
from src.lectures import read_lectures, render_lectures
from src.person import render_about, render_person
from src.rooms import ROOMS, render_room
from src.side import render_side
from src.source import load
from src.worldmap import render_map

def build(root: Path, content: Path, out: Path, db: Path, rooms: bool = False) -> int:
    pages.ENV.globals['rooms'] = rooms   # 켜야만 방과 새 영상 틀이 나온다
    t0 = time.time(); new = out.with_name(out.name + '.new'); old = out.with_name(out.name + '.old')
    try:
        cs = read_concepts(content / 'concepts.tsv')   # 잘못 적힌 줄은 여기서 멈춘다
        common = frozenset(c.name for c in cs if c.common)
        # 한 번 읽어 끝까지 쓴다. 만드는 동안 자막이 늘어도 수가 어긋나지 않는다
        works, videos = loaded = load(root, {r['video_id'] for r in read_tsv(content / 'exclude.tsv')})
        counts = build_db(root, content, db, loaded)
        shutil.rmtree(new, ignore_errors=True); new.mkdir(parents=True)
        site = pages.Site(db, works); site.common = common; site.captioned = sum(bool(v.lines) for v in videos.values())
        pages.copy_static(new)
        nv = pages.render_videos(db, works, new, videos, common, site=site, rooms=rooms, content=content, relations=HERE / 'ontology/relations.tsv')
        nw = pages.render_works(db, works, new, videos, site=site, content=content)
        if rooms:   # 개념과 강의의 새 페이지
            lectures = read_lectures(site, works, videos, content); ideas = Ideas(site, videos, works, content, HERE / 'ontology/relations.tsv', lectures)
        else: pages.render_series(db, works, new, videos, site=site)
        nr = pages.render_library(db, works, content, new, site=site, common=common)
        if rooms: nc = render_ideas(pages.page, pages.dump, pages.write, ideas, new); render_table(pages.page, pages.dump, ideas, new); render_lectures(pages.page, site, works, ideas, lectures, content, new)
        else: nc = pages.render_concepts(db, works, new, common=common, site=site, captioned=sum(bool(v.lines) for v in videos.values()))
        if rooms: render_zoom(pages.page, site, works, content, new, pages.picks_of(site, content), pages.concept_groups(site), pages.clock, root / 'raw/land/land.b64')
        else: pages.render_home(db, works, content, new, site=site)
        for st in ROOMS if rooms else (): render_room(pages.page, site, content, new, st)
        if rooms: render_ask(pages.dump, pages.write, ideas, lectures, videos, [c for c in cs if c.checked], new)
        if rooms: render_forai(pages.dump, pages.write, ideas, len(videos), new)
        if rooms: render_side(pages.page, site, works, videos, content, new)
        if rooms: render_person(pages.page, site, works, content, new, common); render_about(pages.page, site, works, content, new)
        if rooms: render_map(pages.page, pages.dump, site, content, new, HERE / 'ontology/relations.tsv', ideas.cues)
        if rooms: render_easy(pages.page, pages.dump, pages.write, ideas, works, lectures, pages.picks_of(site, content), content, new)   # 글과 링크만 있는 「간단히 보기」
        if rooms: pages.page(new, 'my/index.html', 'my.html')   # 담아 둔 것. 내용은 브라우저에 저장한 것으로 채운다
        bad = check(new, db, root, content, loaded)
    except (ValueError, OSError, KeyError) as e:
        print('멈춤:', e); shutil.rmtree(new, ignore_errors=True); return 1
    if bad:
        print('점검에 걸렸습니다. 이전 결과는 그대로입니다. 걸린 결과는', new); print('\n'.join(bad)); return 1
    shutil.rmtree(old, ignore_errors=True)
    if out.exists(): out.rename(old)
    new.rename(out); shutil.rmtree(old, ignore_errors=True)
    print(f'영상 {nv}편, 묶음 {nw}, 자료 {nr}건, 개념 {nc}개, 내용 DB {counts}, 자막 {sum(bool(v.lines) for v in videos.values())}편, {time.time() - t0:.0f}초')
    return 0

if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--root', type=Path, default=HERE)
    a.add_argument('--content', type=Path, default=HERE / 'content')
    a.add_argument('--out', type=Path, default=HERE / 'out')
    a.add_argument('--db', type=Path)
    a.add_argument('--rooms', action='store_true', help='방과 새 영상 페이지를 켠다 (기본은 끔)')
    x = a.parse_args()
    default = x.content.resolve() == (HERE / 'content').resolve()
    sys.exit(build(x.root, x.content, x.out.resolve(), x.db or (x.root / 'db/content.sqlite' if default else x.out.resolve().with_suffix('.sqlite')), x.rooms))
