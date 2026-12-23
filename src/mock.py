import json,math,time,datetime as dt,urllib.parse as U,re
import numpy as np
now=int(time.time())//3600*3600
rng=np.random.default_rng(7)
N1=rng.random((3,64,64))
def vn(n,x,y):
    x=np.asarray(x,float);y=np.asarray(y,float);i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);g=lambda a,b:n[b%64,a%64]
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
def field(la,lo,t): # t sekunteina; palauttaa kokonais-, ala-, keski- ja yläpilven 0..100
    la=np.asarray(la,float);lo=np.asarray(lo,float);h=(t-now)/3600.;X=lo*43.5;Y=la*111.2;out=[]
    for k,(s,vx,vy,b) in enumerate(((150,30,8,.50),(190,42,12,.56),(260,60,10,.52))):
        x=(X-vx*h)/s+k*9;y=(Y-vy*h)/s+k*5;f=.6*vn(N1[k],x,y)+.27*vn(N1[k],x*2.3+11,y*2.3)+.13*vn(N1[k],x*5+3,y*5+7);out.append(np.clip((f-b)*4.6+.3,0,1))
    l,m,hh=out;T=1-(1-l)*(1-m)*(1-hh);return [np.round(100*v,1) for v in(T,l,m,hh)]
iso=lambda t:dt.datetime.fromtimestamp(t,dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
A={'access-control-allow-origin':'*'}
class Mock:
    h=0 # tuntien siirto kellon hyppytestiin
    now=property(lambda s:(now+int(s.h*3600))//3600*3600)
    T=property(lambda s:time.time()+s.h*3600)
    def __init__(s,**o):s.o=o;s.log={'meps':0,'ed':0,'om':0,'pts':0,'n429':0}
    def fmi(s,r):
        q=U.parse_qs(U.urlparse(r.request.url).query);sid=q['storedquery_id'][0];p=lambda k:dt.datetime.strptime(q[k][0],'%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=dt.timezone.utc).timestamp()
        if 'meps' in sid or('edited' in sid and 'multipoint' in sid):
            if s.o.get('nomeps') and 'meps' in sid or s.o.get('noed') and 'edited' in sid:return r.fulfill(status=503,body='x',headers=A)
            if s.o.get('drop') and 'meps' in sid and float(q['latlon'][0].split(',')[0])*100%10<s.o['drop']:return r.fulfill(status=503,body='x',headers=A)
            ll=[tuple(map(float,x.split(','))) for x in q['latlon']];assert len(ll)<=99;s.log['meps' if 'meps' in sid else 'ed']+=1;s.log['pts']+=len(ll);ts=np.arange(p('starttime'),p('endtime')+1,3600);np_=q['parameters'][0].split(',')
            pos=[];dat=[];sh=0 if 'meps' in sid else .15
            for a,o in sorted(ll):
                F=field(np.full(len(ts),a+sh),np.full(len(ts),o+sh),ts)
                for i,t in enumerate(ts):
                    pos.append(f'                {a:.5f} {o:.5f}  {int(t)}');nan=t<s.now-5*3600 and 'meps' in sid
                    dat.append('                '+' '.join('NaN' if nan else str(F[{'TotalCloudCover':0,'LowCloudCover':1,'MediumCloudCover':2,'HighCloudCover':3}[k]][i]) for k in np_)+' ')
            b=f'<x><gml:TimeInstant gml:id="analysis-time-1-1"> <gml:timePosition>{iso(s.now-5*3600)}</gml:timePosition><gmlcov:positions>\n'+'\n'.join(pos)+'\n </gmlcov:positions><gml:doubleOrNilReasonTupleList>\n'+'\n'.join(dat)+'\n </gml:doubleOrNilReasonTupleList></x>'
            return r.fulfill(body=b,content_type='text/xml',headers=A)
        if 'magnet' in sid:
            e=''
            for a,o,am in((69.76,27.01,60),(69.02,20.79,190),(68.56,27.29,90),(68.02,23.53,60),(67.37,26.63,40),(66.9,24.08,30),(65.90,26.41,20),(64.52,27.23,12)):
                for i in range(108):
                    t=int(s.T)//10*10-i*10
                    for c in 'XYZ':e+=f'<wfs:member><BsWfs:BsWfsElement><BsWfs:Location><gml:Point><gml:pos>{a} {o} </gml:pos></gml:Point></BsWfs:Location><BsWfs:Time>{iso(t)}</BsWfs:Time><BsWfs:ParameterName>MAGN{c}_PT10S_AVG</BsWfs:ParameterName><BsWfs:ParameterValue>{-60+am*.3*math.sin(i/9+ord(c)):.1f}</BsWfs:ParameterValue></BsWfs:BsWfsElement></wfs:member>'
            return r.fulfill(body=e,content_type='text/xml',headers=A)
        e=''
        if 'edited' in sid:
            for i in range(49):
                for k,v in(('Temperature',-12.4+i*.1),('WindSpeedMS',4.2)):e+=f'<BsWfs:BsWfsElement><BsWfs:Time>{iso(s.now+i*3600)}</BsWfs:Time><BsWfs:ParameterName>{k}</BsWfs:ParameterName><BsWfs:ParameterValue>{v}</BsWfs:ParameterValue></BsWfs:BsWfsElement>'
            return r.fulfill(body=e,content_type='text/xml',headers=A)
        if s.o.get('noobs'):return r.fulfill(status=500,body='',headers=A)
        for a,o in[(65.79,24.58),(65.977,26.368),(66.53,24.65),(66.498,25.709),(66.579,26.011),(67.367,26.629),(66.817,28.688),(68.6,27.4),(69.05,20.8),(68.4,23.6),(67.7,24.9),(65.01,25.47),(64.28,27.67),(60.32,24.96),(61.41,23.6),(62.4,25.67),(60.1,19.9)]:
            for t in range(s.now-12*3600,s.now+1,3600):e+=f'<wfs:member><BsWfs:BsWfsElement><BsWfs:Location><gml:Point><gml:pos>{a} {o} </gml:pos></gml:Point></BsWfs:Location><BsWfs:Time>{iso(t)}</BsWfs:Time><BsWfs:ParameterName>n_man</BsWfs:ParameterName><BsWfs:ParameterValue>{"NaN" if a==68.6 and t==s.now else round(float(field(a,o,t)[0])/12.5)}</BsWfs:ParameterValue></BsWfs:BsWfsElement></wfs:member>'
        r.fulfill(body=f'<wfs:FeatureCollection xmlns:wfs="w" xmlns:gml="g" xmlns:BsWfs="b">{e}</wfs:FeatureCollection>',content_type='text/xml',headers=A)
    def om(s,r):
        q=U.parse_qs(U.urlparse(r.request.url).query);la=list(map(float,q['latitude'][0].split(',')));lo=list(map(float,q['longitude'][0].split(',')));s.log['om']+=1;s.log['pts']+=len(la)
        if s.o.get('om429'):s.log['n429']+=1;return r.fulfill(status=429,json={'error':True},headers=A)
        ts=np.array([s.now+(i-12)*3600 for i in range(61)]);out=[]
        for a,o in zip(la,lo):
            h={'time':ts.tolist()}
            for mi,m in enumerate(q['models'][0].split(',')):
                if m.startswith('dmi') and a>66.6:continue
                F=field(np.full(61,a+.12*mi),np.full(61,o+.3*mi),ts)
                for k,v in zip(('cloud_cover','cloud_cover_low','cloud_cover_mid','cloud_cover_high'),F):h[f'{k}_{m}']=[round(float(x)) for x in v]
            out.append({'latitude':a,'longitude':o,'hourly':h})
        r.fulfill(json=out if len(out)>1 else out[0],headers=A)
    def smhi(s,r):
        if s.o.get('noobs'):return r.abort()
        r.fulfill(json={'station':[{'name':n,'latitude':a,'longitude':o,'value':[{'date':s.now*1000,'value':str(round(float(field(a,o,s.now)[0])))}] if n!='Boden' else []} for n,a,o in[('Abisko Aut',68.35,18.82),('Pajala A',67.2,23.39),('Boden',65.8,21.6),('Arjeplog A',66.05,17.84),('Nattavaara A',66.75,20.92),('Malung A',60.6,13.7),('Malmö A',55.57,13.07),('Visby Flygplats',57.66,18.34),('Göteborg A',57.72,11.99)]]},headers=A)
    def met(s,r):
        if s.o.get('noobs'):return r.abort()
        ic=U.parse_qs(U.urlparse(r.request.url).query)['icao'][0].split(',');P={'ENTC':(69.683,18.919),'ENAT':(69.976,23.372),'ENBO':(67.269,14.365),'ENKR':(69.726,29.891),'ENRA':(66.364,14.301),'ENGM':(60.194,11.1),'ENBR':(60.293,5.218),'ENZV':(58.877,5.638)};b=''
        for i in ic:
            if i in P:
                for t in range(s.now-12*3600-600,int(s.T)+1,1800):
                    l=float(field(*P[i],t)[1]);c='NSC' if l<10 else 'FEW020' if l<30 else 'SCT025' if l<55 else 'BKN018' if l<90 else 'OVC012';b+=f'{i} {dt.datetime.fromtimestamp(t,dt.timezone.utc).strftime("%d%H%M")}Z 20007KT 9999 {c} M02/M05 Q1007 TEMPO BKN010 RMK WIND 2600FT 26006KT=\n'
        r.fulfill(body=b,content_type='text/plain',headers=A)
    def noaa(s,r):
        if s.o.get('nowind') and 'propagated' in r.request.url:return r.fulfill(status=500,body='',headers=A)
        u=r.request.url
        if 'k-index' in u:j=[{'time_tag':iso((s.now//10800+i)*10800)[:-1],'kp':2.33+(i%4)*.67,'observed':'predicted'} for i in range(-3,24)]
        elif 'propagated' in u:j=[["time_tag","speed","density","temperature","bx","by","bz","bt","vx","vy","vz","propagated_time_tag"]]+[[iso(s.T-3600+60*i),420.5,6.1,57833.0,-3.6,2.4,-4.2,6.2,-419,-7,33,iso(s.T+60*i-600)] for i in range(60)]
        elif 'ovation' in u:j={'Forecast Time':iso(s.T+1800),'coordinates':[[o,a,round(30*math.exp(-((a-69)/2.5)**2))] for o in range(360) for a in range(-90,91)]}
        else:return r.abort()
        r.fulfill(json=j,headers=A)
    def osrm(s,r):
        c=[tuple(map(float,x.split(','))) for x in r.request.url.split('driving/')[1].split('?')[0].split(';')];assert len(c)<=100
        d=[math.hypot((a[0]-c[0][0])*44,(a[1]-c[0][1])*111)*1.3 for a in c];r.fulfill(json={'code':'Ok','durations':[[x*50 for x in d]],'distances':[[x*1000 for x in d]]},headers=A)
    def cams(s,r):
        r.fulfill(json={'features':[{'geometry':{'coordinates':[o,a,0]},'properties':{'name':n,'presets':[{'id':'C1','inCollection':True}]}} for n,a,o in(('vt4_Rovaniemi_Saarenkylä',66.52,25.8),('vt21_Muonio',67.9,23.7),('kt79_Kittilä',67.6,24.9),('vt4_Ivalo',68.6,27.5))]},headers=A)
    def attach(s,g):
        g.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://localhost','data:','blob:')) else r.abort());s.sat=[]
        g.route('**/view.eumetsat.int/**',lambda r:(s.sat.append(r.request.url),r.fulfill(path='tile.png'))[1]);g.route('**/weathercam.digitraffic.fi/**',lambda r:r.fulfill(path='tile.png'))
        if s.o.get('offline'):return
        g.route('**/tiles.openfreemap.org/**',lambda r:r.fulfill(status=302,headers={'location':'http://localhost:8770/','access-control-allow-origin':'*'}))
        for p,f in(('**/opendata.fmi.fi/**',s.fmi),('**/api.open-meteo.com/**',s.om),('**/opendata-download-metobs.smhi.se/**',s.smhi),('**/api.met.no/**',s.met),('**/services.swpc.noaa.gov/**',s.noaa),('**/router.project-osrm.org/**',s.osrm),('**/tie.digitraffic.fi/**',s.cams)):g.route(p,f)
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
PH=dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='fi-FI',timezone_id='Europe/Helsinki');DE=dict(viewport={'width':1360,'height':860},locale='fi-FI',timezone_id='Europe/Helsinki')
