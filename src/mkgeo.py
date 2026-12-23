# Suomen, Ruotsin ja Manner-Norjan rajat Natural Earth -aineistosta (public domain), yksinkertaistettuna niin että yhteiset rajat täsmäävät
import json,shapely
from shapely.geometry import shape,box,Polygon,MultiPolygon
from shapely.ops import unary_union
F=json.load(open(__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'ne_10m_admin_0_countries.geojson'))['features']
win=box(4,54.9,32,71.6);K={'FIN':'fi','ALD':'fi','SWE':'se','NOR':'no'};g={}
for f in F:
    k=K.get(f['properties']['ADM0_A3'])
    if k:g[k]=unary_union([g[k],shape(f['geometry']).intersection(win)]) if k in g else shape(f['geometry']).intersection(win)
ks=['fi','se','no'];C=shapely.coverage_simplify([g[k] for k in ks],.011,simplify_boundary=True)
out={}
for k,p in zip(ks,C):
    parts=[q for q in(p.geoms if hasattr(p,'geoms') else [p]) if q.geom_type=='Polygon']
    parts=[q for q in parts if q.area*111.2**2*__import__('math').cos(__import__('math').radians(q.centroid.y))>9]
    out[k]=[[round(c,3) for xy in list(q.exterior.coords)[:-1] for c in xy] for q in sorted(parts,key=lambda q:-q.area)]
    print(k,len(out[k]),sum(len(r)//2 for r in out[k]),[round(x,2) for x in p.bounds])
json.dump(out,open('geo.json','w'),separators=(',',':'))
