# Laskee mallipisteet valmiiksi: P = harva verkko muille malleille, M = tiheä verkko 2,5 km:n mallille
import json,math,re
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
from shapely.prepared import prep
G=json.load(open('geo.json'))
land=unary_union([unary_union([Polygon(list(zip(r[::2],r[1::2]))).buffer(0) for r in v]) for v in G.values()])
sx=math.cos(math.radians(67.5));from shapely.affinity import scale
lk=scale(land,sx*111.2,111.2,origin=(0,0));near=prep(lk.buffer(38));on=prep(lk.buffer(2.5))
src=open('places.part',encoding='utf8').read();PL=[]
for r,s in re.findall(r"\.\.\.P\('(\w\w)','([^']+)'\)",src):
    for x in s.split(';'):n,a,o=x.split(',');PL.append((float(a),float(o),n))
assert len(PL)==101,len(PL)
km=lambda a,b:math.hypot((a[1]-b[1])*math.cos(math.radians((a[0]+b[0])/2)),a[0]-b[0])*111.2
def lattice(s,test,la0=63.4,la1=71.3):
    out=[];a=la0;i=0
    while a<la1:
        st=s/111.2/math.cos(math.radians(a));o=9.7+(st/2 if i%2 else 0)
        while o<31.75:
            if test(Point(o*sx*111.2,a*111.2)):out.append((round(a,2),round(o,2)))
            o+=st
        a+=s*.866/111.2;i+=1
    return out
P=[]
for a,o,n in PL:
    if all(km((a,o),p)>=46 for p in P):P.append((a,o))
nt=len(P)
for d in(74,66,60):
    for q in lattice(18,on.contains):
        if all(km(q,p)>=d for p in P):P.append(q)
# reunapisteet merelle ja naapurimaihin, jotta reuna ei perustu yhteen pisteeseen
M=list(P)
for a,o,n in PL:
    if all(km((a,o),p)>=5 for p in M):M.append((a,o))
base=len(M)
for q in lattice(16.2,on.contains):
    if all(km(q,p)>=8.5 for p in M[:base]):M.append(q)
nl=len(M)
for q in lattice(32,lambda p:near.contains(p) and not on.contains(p)):
    if all(km(q,p)>=17 for p in M):M.append(q)
print('P',len(P),'(paikkoja',nt,') M',len(M),'maalla',nl,'pyyntöjä',math.ceil(len(M)/99))
json.dump({'P':len(P),'M':[round(x,2) for m in M for x in m]},open('points.json','w'),separators=(',',':'))
