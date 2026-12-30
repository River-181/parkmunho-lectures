"""표 셋(types, relations_vocab, relations)에서 그래프를 만들고 규칙을 검사한다.
쓰기: uv run --with rdflib --with pyshacl python ontology/build.py [--draft]
--draft 는 아직 확인하지 않은 관계도 넣는다. 결과는 ontology/out/ (자막은 넣지 않는다)."""
import csv, sys
from collections import deque
from pathlib import Path
from rdflib import Graph, Literal, Namespace, URIRef, BNode
from rdflib.collection import Collection
from rdflib.namespace import DCTERMS, OWL, PROV, RDF, RDFS, SH, SKOS, XSD

HERE = Path(__file__).resolve().parent
PM = Namespace('https://example.org/parkmunho/ontology#')   # 사이트 주소가 정해지면 바꾼다
ID = Namespace('https://example.org/parkmunho/id/')
OBO = Namespace('http://purl.obolibrary.org/obo/')
LIVE = ('관계', '다른 개념')

def table(path): return list(csv.DictReader(path.read_text(encoding='utf-8').splitlines(), delimiter='\t', quoting=csv.QUOTE_NONE))

def read(here=HERE):
    types = {r['영어']: r for r in table(here / 'types.tsv')}
    kind = {c: t for t, r in types.items() for c in r['개념'].split()}
    vocab = {r['관계']: r for r in table(here / 'relations_vocab.tsv')}
    return types, kind, vocab, table(here / 'relations.tsv')

def node(name): return ID['concept/' + name]

def schema(g, types, vocab):
    g.bind('pm', PM); g.bind('id', ID); g.bind('skos', SKOS); g.bind('prov', PROV); g.bind('obo', OBO); g.bind('sh', SH); g.bind('dct', DCTERMS)
    head = URIRef(str(PM).rstrip('#')); g.add((head, RDF.type, OWL.Ontology)); g.add((head, DCTERMS.title, Literal('박문호 강의 온톨로지', lang='ko')))
    g.add((PM.Claim, RDF.type, OWL.Class)); g.add((PM.Claim, RDFS.subClassOf, PROV.Entity))
    g.add((PM.Claim, RDFS.comment, Literal('박문호 박사가 이 영상의 이때 이렇게 말했다는 기록. 과학적으로 맞다는 판정이 아니다.', lang='ko')))
    for t, r in types.items():
        g.add((PM[t], RDF.type, OWL.Class)); g.add((PM[t], RDFS.label, Literal(r['종류'], lang='ko'))); g.add((PM[t], RDFS.comment, Literal(r['뜻'], lang='ko')))
    for r in vocab.values():
        p = PM[r['영어']]; g.add((p, RDF.type, OWL.ObjectProperty)); g.add((p, RDFS.label, Literal(r['관계'], lang='ko')))
        g.add((p, SKOS.definition, Literal(r['뜻'], lang='ko'))); g.add((p, SKOS.scopeNote, Literal(r['이럴 때는 쓰지 않는다'], lang='ko')))
        if r['방향 없음']: g.add((p, RDF.type, OWL.SymmetricProperty))
        if r['비슷한 공개 관계']:   # 같다고 하지 않고 가깝다고만 적는다
            pre, name = r['비슷한 공개 관계'].split(':'); g.add((p, SKOS.closeMatch, {'obo': OBO, 'skos': SKOS}[pre][name]))

def shapes(types, vocab):
    """관계마다 주어와 목적어의 종류를 SHACL 규칙으로 만든다."""
    g = Graph(); by = {r['종류']: t for t, r in types.items()}
    def any_of(shape, names):
        opts = []
        for n in names:
            b = BNode(); g.add((b, SH['class'], PM[by[n]])); opts.append(b)
        lst = BNode(); Collection(g, lst, opts); g.add((shape, SH['or'], lst))
    for r in vocab.values():
        for col, target in (('주어가 될 수 있는 종류', SH.targetSubjectsOf), ('목적어가 될 수 있는 종류', SH.targetObjectsOf)):
            if r[col] == '*': continue
            s = PM[f'{r["영어"]}-{"subject" if "주어" in col else "object"}']
            g.add((s, RDF.type, SH.NodeShape)); g.add((s, target, PM[r['영어']])); any_of(s, r[col].split(','))
    c = PM['Claim-shape']; g.add((c, RDF.type, SH.NodeShape)); g.add((c, SH.targetClass, PM.Claim))
    for path in (RDF.subject, RDF.predicate, RDF.object, PM.sentence, PROV.hadPrimarySource, PM.atSecond, PM.review):
        b = BNode(); g.add((c, SH.property, b)); g.add((b, SH.path, path)); g.add((b, SH.minCount, Literal(1))); g.add((b, SH.maxCount, Literal(1)))
    return g

def build(types, kind, vocab, rows, draft=False):
    g = Graph(); schema(g, types, vocab)
    for c, t in kind.items():
        g.add((node(c), RDF.type, SKOS.Concept)); g.add((node(c), RDF.type, PM[t])); g.add((node(c), SKOS.prefLabel, Literal(c, lang='ko')))
    for r in rows:
        if r['상태'] not in LIVE or not (draft or r['확인']): continue
        for c in (r['주어'], r['목적어']):
            if c not in kind: raise ValueError(f'{r["번호"]}번: 목록에 없는 개념 {c}')
        s, p, o, c = node(r['주어']), PM[vocab[r['관계']]['영어']], node(r['목적어']), ID['claim/' + r['번호']]
        g.add((s, p, o)); g.add((c, RDF.type, PM.Claim)); g.add((c, RDF.type, RDF.Statement))
        g.add((c, RDF.subject, s)); g.add((c, RDF.predicate, p)); g.add((c, RDF.object, o)); g.add((c, PM.sentence, Literal(r['문장'], lang='ko')))
        g.add((c, PROV.hadPrimarySource, URIRef(f'https://www.youtube.com/watch?v={r["video_id"]}&t={r["초"]}s'))); g.add((c, PM.atSecond, Literal(int(r['초']))))
        g.add((c, PM.review, Literal(r['확인'] or '확인 전', lang='ko')))
        if r['물음']: g.add((c, SKOS.editorialNote, Literal(r['물음'], lang='ko')))
    return g

def check(g, sh):
    import pyshacl
    ok, _, text = pyshacl.validate(g, shacl_graph=sh, inference='none'); return ok, text

def path(rows, a, b, both=False):
    """a에서 b까지 가장 짧은 길. both면 화살표를 거슬러도 간다."""
    near = {}
    for r in rows:
        if r['상태'] not in LIVE: continue
        near.setdefault(r['주어'], []).append((r['목적어'], r, True))
        if both: near.setdefault(r['목적어'], []).append((r['주어'], r, False))
    came, todo = {a: None}, deque([a])
    while todo:
        x = todo.popleft()
        if x == b: break
        for y, r, fwd in near.get(x, []):
            if y not in came: came[y] = (x, r, fwd); todo.append(y)
    if b not in came: return None
    out = []
    while came[b]: x, r, fwd = came[b]; out.append(r); b = x
    return out[::-1]

if __name__ == '__main__':
    draft = '--draft' in sys.argv; types, kind, vocab, rows = read(); g = build(types, kind, vocab, rows, draft); sh = shapes(types, vocab)
    ok, text = check(g, sh)
    if not ok: sys.exit(text)
    out = HERE / 'out'; out.mkdir(exist_ok=True); name = 'draft' if draft else 'graph'
    g.serialize(out / f'{name}.ttl', 'turtle'); g.serialize(out / f'{name}.jsonld', 'json-ld'); sh.serialize(out / 'shapes.ttl', 'turtle')
    print('규칙 통과. 관계 기록', len(list(g.subjects(RDF.type, PM.Claim))), '개, 트리플', len(g), '개')
    for q in sorted((HERE / 'questions').glob('*.rq')):
        t = q.read_text(encoding='utf-8'); print('\n' + t.splitlines()[0].lstrip('# ')); [print('  ', ' | '.join(str(x) for x in r)) for r in g.query(t)]
    if draft:
        for both in (False, True):
            p = path(rows, '별', '의식', both); print('\n별에서 의식까지', '(거슬러도 됨)' if both else '(화살표 방향만)'); print('   길이 없다' if p is None else '\n'.join(f'   {r["주어"]} → {r["관계"]} → {r["목적어"]}: {r["문장"]}' for r in p))
