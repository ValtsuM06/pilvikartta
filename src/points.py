# Laskee mallipisteet valmiiksi: P = harva verkko muille malleille, M = tiheä verkko 2,5 km:n mallille
import json,math,re
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
from shapely.prepared import prep
G=json.load(open('geo.json'))
land=unary_union([unary_union([Polygon(list(zip(r[::2],r[1::2]))).buffer(0) for r in v]) for v in G.values()])
from shapely.affinity import scale
# kaksi vyöhykettä: pohjoinen tiheämpi (revontulialue), etelä harvempi; kartta tihentää pisteitä lähennettäessä
LAT=63.4
src=open('places.part',encoding='utf8').read();PL=[]
for r,s in re.findall(r"\.\.\.P\('(\w\w)','([^']+)'\)",src):
    for x in s.split(';'):n,a,o=x.split(',');PL.append((float(a),float(o),n))
km=lambda a,b:math.hypot((a[1]-b[1])*math.cos(math.radians((a[0]+b[0])/2)),a[0]-b[0])*111.2
def zone(la0,la1):
    sx=math.cos(math.radians((la0+la1)/2));lk=scale(land,sx*111.2,111.2,origin=(0,0));near=prep(lk.buffer(38));on=prep(lk.buffer(2.5))
    def lattice(s,test):
        out=[];a=la0;i=0
        while a<la1:
            st=s/111.2/math.cos(math.radians(a));o=4.1+(st/2 if i%2 else 0)
            while o<31.9:
                if test(Point(o*sx*111.2,a*111.2)):out.append((round(a,2),round(o,2)))
                o+=st
            a+=s*.866/111.2;i+=1
        return out
    return lattice,on.contains,lambda p:near.contains(p) and not on.contains(p)
far=lambda q,L,d:all(abs(q[0]-p[0])*111.2>=d or km(q,p)>=d for p in L)
Z=[(zone(LAT,71.3),46,(74,66,60),16.2,32),(zone(55.0,LAT),84,(120,105,92),21.5,42)]
P=[]
for k,((lat,on,ring),dp,fill,_,_) in enumerate(Z):
    for a,o,n in PL:
        if (a<LAT)==bool(k) and far((a,o),P,dp):P.append((a,o))
    for d in fill:
        for q in lat(18,on):
            if far(q,P,d):P.append(q)
M=list(P)
for a,o,n in PL:
    if far((a,o),M,5):M.append((a,o))
base=list(M)
for (lat,on,ring),_,_,s,_ in Z:
    for q in lat(s,on):
        if far(q,base,s*.52):M.append(q)
nl=len(M)
for (lat,on,ring),_,_,_,s in Z:
    for q in lat(s,ring):
        if far(q,M,s*.53):M.append(q)
print('P',len(P),'M',len(M),'maalla',nl,'pyyntöjä',math.ceil(len(M)/99),'pohjoisessa',sum(m[0]>=LAT for m in M))
json.dump({'P':len(P),'M':[round(x,2) for m in M for x in m]},open('points.json','w'),separators=(',',':'))
