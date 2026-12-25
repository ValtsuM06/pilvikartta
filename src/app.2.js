/* ---------- säämallit ---------- */
const newD=(t0,ML)=>({t0,ML,saved:Date.now(),raw:new Uint8Array(nP*NM*4*NT).fill(NA),meps:null,run:null,got:{}});
const rawAt=(i,m,v,h)=>D.raw[((i*NM+m)*4+v)*NT+h];
async function fetchOM(d,onp){
 const N=29,ids=MODELS.slice(OM0),jobs=[];for(let i=0;i<nP;i+=N)jobs.push(i);let done=0;const n0=jobs.length;
 const run=async()=>{while(jobs.length){const i=jobs.shift(),c=Array.from({length:Math.min(N,nP-i)},(_,k)=>i+k);
  const u='https://api.open-meteo.com/v1/forecast?latitude='+c.map(k=>PL[2*k])+'&longitude='+c.map(k=>PL[2*k+1])+'&hourly='+VARS+'&models='+ids.map(m=>m.id)+`&past_hours=${PAST}&forecast_hours=${HOURS}&timeformat=unixtime&timezone=GMT`;
  for(let k=0;;k++)try{let j=await get(u,'json',45000);if(!Array.isArray(j))j=[j];if(j.length!==c.length)throw Error('vajaa vastaus');
   j.forEach((L,q)=>ids.forEach((m,mi)=>VARS.forEach((v,vi)=>{const a=L.hourly[v+'_'+m.id];if(!a)return;L.hourly.time.forEach((t,ti)=>{const h=Math.round((t-d.t0)/3600)+PAST,x=a[ti];if(h>=0&&h<NT&&x!=null&&isFinite(x))d.raw[(((i+q)*NM+OM0+mi)*4+vi)*NT+h]=clamp(Math.round(x),0,100)})})));
   onp(++done/n0);break}catch(e){if(e.status===429||k>=2)throw e;await wait(1200*(k+1))}}};
 await Promise.all([run(),run()])}
// täyttää mallin välistä puuttuvat tunnit suoralla (osa ennusteista on harvemmin kuin tunnin välein)
function fillGaps(d,m){for(let i=0;i<nP;i++)for(let v=0;v<4;v++){const o=((i*NM+m)*4+v)*NT,r=d.raw;let p=-1;for(let h=0;h<NT;h++){if(r[o+h]===NA)continue;if(p>=0&&h-p>1&&h-p<=6)for(let k=p+1;k<h;k++)r[o+k]=Math.round(r[o+p]+(r[o+h]-r[o+p])*(k-p)/(h-p));p=h}}}
const mepsRaw=d=>{const n=d.ML.length/2;for(let i=0;i<nP;i++)for(let v=0;v<4;v++)for(let h=0;h<NT;h++)d.raw[(i*NM*4+v)*NT+h]=d.meps[(h*4+v)*n+i]};
const shiftM=(o,sh)=>{const n=o.ML.length/2,u=new Uint8Array(NT*4*n).fill(NA);u.set(o.meps.subarray(sh*4*n));return u};
async function fetchMeps(d,onp){
 // mallista tulee uusi ajo kolmen tunnin välein: tuore haku siirretään uuteen tuntiin lataamatta sitä uudelleen
 const o=D,sh=o?(d.t0-o.t0)/3600:-1;if(o&&o.meps&&o.ML===d.ML&&o.mAt&&Date.now()-o.mAt<95*6e4&&sh>=0&&sh<=2){d.meps=shiftM(o,sh);d.run=o.run;d.mAt=o.mAt;mepsRaw(d);return}
 const r=await W1('cover',{sid:'fmi::forecast::meps::surface::point::multipointcoverage',pars:CPAR,ll:d.ML,h0:d.t0-PAST*3600,NT,N:99,W:6},onp);if(r.part<.25)throw Error('MEPS puuttuu '+r.part.toFixed(2));
 d.meps=r.out;d.run=r.run;d.mAt=r.fail>.03?0:Date.now();mepsRaw(d)}
async function fetchEdited(d){
 let r=null;for(const pars of[CPAR,['TotalCloudCover']]){r=await W1('cover',{sid:'fmi::forecast::edited::weather::scandinavia::point::multipointcoverage',pars,ll:PL,h0:d.t0-PAST*3600,NT,N:58,W:2});if(r.part>.2){const np=pars.length;for(let i=0;i<nP;i++)for(let v=0;v<np;v++)for(let h=0;h<NT;h++)d.raw[((i*NM+1)*4+v)*NT+h]=r.out[(h*np+v)*nP+i];fillGaps(d,1);return}}throw Error('ei arvoja')}
let omT=0,saveT=0,obsAt=0;
// havainnot haetaan mallien välissäkin, jotta tuorein tunti korjaa ennustetta heti
const newObs=()=>{obsAt=Date.now();return fetchObs().then(o=>{if(o.length||!OBS.length)OBS=o;if(D)return rebuild()}).catch(e=>console.warn(e))};
const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{if(D)db.set('d',{t0:D.t0,saved:D.saved,raw:D.raw,meps:D.meps,run:D.run,mAt:D.mAt,got:D.got,ML:D.ML,v:4});if(D&&R&&R.t0===D.t0)db.set('r',{t0:R.t0,G:R.G,FL:R.FL})},400)};
// jos jokin lähde ei vastaa, sen edellinen haku siirretään uuteen tuntiin
function inherit(d,o,k){const sh=o?(d.t0-o.t0)/3600:-1;if(sh<0||sh>12)return false;
 if(k==='meps'){if(!o.meps||o.ML!==d.ML)return false;d.meps=shiftM(o,sh);d.run=o.run;d.mAt=o.mAt;mepsRaw(d);return true}
 const a=k==='edited'?1:OM0,b=k==='edited'?2:NM;let any=false;for(let i=0;i<nP;i++)for(let m=a;m<b;m++)for(let v=0;v<4;v++){const z=((i*NM+m)*4+v)*NT;for(let h=0;h+sh<NT;h++){const x=o.raw[z+h+sh];d.raw[z+h]=x;if(x!==NA)any=true}}return any}
let failN=0,retryAt=0;
function again2(d,n){if(d.got.om&&d.meps&&d.mAt||n>3)return;omT=setTimeout(async()=>{if(D!==d||busy)return;let ok=false;
  if(!d.got.om)await fetchOM(d,()=>{}).then(()=>{SRC.om=d.got.om=true;ok=true},()=>{});
  if(D===d&&!busy&&!(d.meps&&d.mAt))await fetchMeps(d,()=>{}).then(()=>{SRC.meps=d.got.meps=true;ok=true},()=>{});
  if(D!==d)return;if(ok){await rebuild().catch(e=>console.warn(e));save();showSrc()}again2(d,n+1)},70000*n)}
async function load(force){
 if(busy)return;busy=true;clearTimeout(omT);
 try{
  if(!D){const c=await db.get('d');if(c&&c.v===4&&Date.now()-c.saved<20*36e5&&c.raw.length===nP*NM*4*NT){D=c;setNow();const r=await db.get('r');if(!R&&r&&r.t0===c.t0&&r.G.length===E.C*4*HOURS&&r.FL.length===E.FW*E.FH*2*HOURS)showR(r);rebuild().catch(e=>console.warn(e));aurTables()}else say('Haetaan tarkkaa säämallia',.03)}
  const ap=loadAurora();loadDrive();
  const op=newObs();
  const fresh=D&&D.t0===hourNow()&&Date.now()-D.saved<TTL&&D.got.meps&&D.got.om;
  if(!fresh||force){
   const d=newD(hourNow(),D&&D.ML.length<=PTS.M.length+600?D.ML:PTS.M);
   const use=async()=>{if(D===d){await rebuild();return}const was=!D||follow,abs=D?D.t0/3600+shown:0;D=d;setNow();if(!was)cur=shown=clamp(half(abs-d.t0/3600),0,48);$('t').value=cur;aurTables();if(mode==='aur')aurMap();await rebuild()};
   let first=!D;const p={m:0,o:0};const pr=()=>{if(first)say('Haetaan tarkkaa säämallia',.05+.9*p.m)};pr();
   const old=D,step=(k,f)=>f.then(()=>{SRC[k]=true;d.got[k]=true;d.saved=Date.now()},e=>{SRC[k]=inherit(d,old,k)?'old':false;d.err=e;console.warn(k,e)});
   const jm=step('meps',fetchMeps(d,x=>{p.m=x;pr()})),je=step('edited',fetchEdited(d)),jo=step('om',fetchOM(d,()=>{}));
   // virallinen ennuste tulee ensin ja piirtyy heti, tarkka malli tarkentaa sen
   if(first){await Promise.race([jm,je]);if(d.got.edited&&!d.got.meps)await use();await jm;if(d.got.meps){await use();first=false;say('Täydennetään muilla malleilla',.96)}}
   await Promise.all([jm,je,jo]);
   if(!d.got.meps&&!d.got.edited&&!d.got.om)throw d.err||Error('ei malleja');failN=0;retryAt=0;
   await use();save();
   // muiden mallien tuntikiintiö voi täyttyä; yritetään hetken päästä uudelleen
   again2(d,1)}
  say('');await Promise.allSettled([ap,op]);showSrc()
 }catch(e){console.warn(e);retryAt=Date.now()+[2,5,15][Math.min(failN++,2)]*6e4;if(!D)$('besth').textContent='Ennustetta ei saatu';say(D?`Uusi haku ei onnistunut. Näytössä klo ${clock(D.saved)} haetut tiedot.`:'Säätietoja ei saatu haettua. Tarkista verkkoyhteys.',null,true)}
 finally{busy=false}}
const setNow=()=>{follow=true;cur=shown=nowH();$('t').value=cur};
/* ---------- oma ennuste ---------- */
function modelAt(lp,lm,m,h){const o=[0,0,0,0],w=[0,0,0,0],M=m===0&&D.meps,n=D.ML.length/2;
 for(const[i,k]of M?lm:lp)for(let v=0;v<4;v++){const x=M?D.meps[(h*4+v)*n+i]:rawAt(i,m,v,h);if(x!==NA){o[v]+=x*k/100;w[v]+=k}}return o.map((x,v)=>w[v]>.3?x/w[v]:null)}
const gap=(o,lo,hi)=>o<lo?o-lo:o>hi?o-hi:0;
// havainto osuu, jos se on alimman mitattavan pilven ja kokonaispilvisyyden välissä
const span=(s,x,hi)=>s.met?[x[1]!=null?Math.min(x[1],x[0]):x[0]*.5*(1-hi),x[0]]:[x[1]!=null&&x[2]!=null?Math.min(x[0],1-(1-x[1])*(1-x[2])):x[0]*(1-hi),x[0]];
const HK='pilvikartta-osuvuus';let HIST={};try{HIST=JSON.parse(localStorage.getItem(HK))||{}}catch(e){}
const zone=(lat,lon)=>lat<63.4?'e':lon<17+Math.max(lat-67,0)*2?'w':lat>68?'n':'s';
const prior=(m,z)=>{const q=HIST[MODELS[m].id+z];return q?(.3*25+q[0]*q[1])/(25+q[1]):.3};
function stationStats(){
 const st=[],top=clamp(Math.floor((Date.now()/1000-D.t0)/3600)+PAST,PAST,NT-1);
 for(const s of OBS){s.lp=s.lp||E.locate(MP,s.lat,s.lon);if(s.mm!==MM){s.lm=E.locate(MM,s.lat,s.lon);s.mm=MM}
  const err=Array(NM).fill(0),n=Array(NM).fill(0),rows=[],seen=new Set;
  for(const[t,o]of s.o){const h=Math.min(Math.round((t-D.t0)/3600)+PAST,top);if(h<0||seen.has(h))continue;seen.add(h);
   const v=MODELS.map((_,m)=>modelAt(s.lp,s.lm,m,h));let hs=0,hn=0;v.forEach(x=>{if(x[3]!=null){hs+=x[3];hn++}});const hi=hn?hs/hn:0,k=Math.exp(-(top-h)/5);
   v.forEach((x,m)=>{if(x[0]==null)return;const[a,b]=span(s,x,hi);err[m]+=k*Math.abs(gap(o,a,b));n[m]+=k});rows.push({h,o,v,hi})}
  if(rows.length)st.push({...s,rows,z:zone(s.lat,s.lon),n:s.n,err:err.map((e,m)=>n[m]>.2?e/n[m]:null)})}
 return st}
function weights(st,lat,lon,skip){const z=zone(lat,lon),K=[];let near=0;for(const s of st)if(s!==skip){const d=km(lat,lon,s.lat,s.lon)/130;if(d<3){const k=Math.exp(-d*d);K.push([s,k]);near+=k}}
 return MODELS.map((M,m)=>{let a=prior(m,z)*.8,b=.8;for(const[s,k]of K)if(s.err[m]!=null){a+=k*s.err[m];b+=k}return a/b})}
const mWeight=(m,sk,lead)=>MODELS[m].p*Math.exp(-(sk-.3)*Math.exp(-Math.max(lead,0)/14)/.08);
function mix(vals,sk,lead){const c=[0,0,0,0],s=[0,0,0,0],w=[];vals.forEach((x,m)=>{w[m]=x[0]==null?0:mWeight(m,sk[m],lead);for(let v=0;v<4;v++)if(x[v]!=null){c[v]+=w[m]*x[v];s[v]+=w[m]}});const r=c.map((x,v)=>s[v]?x/s[v]:null);return r[0]==null?null:{T:r[0],l:r[1]||0,m:r[2]||0,h:r[3]||0}}
const corr=(rs,lat,lon)=>{let a=0,b=.3;for(const s of rs){const k=Math.exp(-((km(lat,lon,s.lat,s.lon)/75)**2));a+=k*s.res;b+=k}return a/b};
let seq=0,rn=0;
async function rebuild(){
 if(!D)return;const d=D,my=++seq,nM=D.ML.length/2;
 if(!MM||MM.ref!==d.ML){MM=E.mesh(d.ML,true);MM.ref=d.ML;await W1('mesh',{P:PL,M:d.ML});if(my!==seq)return}
 ST=stationStats();lastObsH=ST.length?Math.max(...ST.map(s=>s.rows[0].h)):PAST;
 if(ST.length&&HIST.t!==d.t0&&d.got.om){HIST.t=d.t0;MODELS.forEach((M,m)=>{for(const z of'wnse'){let a=0,n=0;for(const s of ST)if(s.z===z&&s.err[m]!=null){a+=s.err[m];n++}if(!n)continue;const q=HIST[M.id+z]||[.3,0],k=Math.min(q[1]*.92,120);HIST[M.id+z]=[+((q[0]*k+a)/(k+n)).toFixed(4),+(k+n).toFixed(1)]}});try{localStorage.setItem(HK,JSON.stringify(HIST))}catch(e){}}
 const resOf=(s,skip)=>{const q=s.rows[0];if(q.h<lastObsH-2)return null;const r=mix(q.v,weights(ST,s.lat,s.lon,skip),0);if(!r)return null;const[a,b]=span(s,[r.T,r.l,r.m,r.h],r.h);return{g:gap(q.o,a,b),r,o:q.o}};
 for(const s of ST)s.res=resOf(s)?.g??null;RS=ST.filter(s=>s.res!=null);
 // tarkistus: jokainen asema ennustetaan ilman sen omia havaintoja
 let hit=0,n=0;for(const s of ST){const x=resOf(s,s);if(!x)continue;const T0=x.r.T,T=clamp(T0+corr(RS.filter(q=>q!==s),s.lat,s.lon),0,1),f=T0>.01?T/T0:1,[a,b]=span(s,[T,Math.min(x.r.l*f,1),Math.min(x.r.m*f,1)],x.r.h);n++;if(Math.abs(gap(x.o,a,b))<=.25)hit++}
 VER={n,hit,m:MODELS.map((M,m)=>{let a=0,b=0;for(const s of ST){const q=s.rows[0];if(q.h<lastObsH-2||q.v[m][0]==null)continue;b++;const[u,v]=span(s,q.v[m],q.hi);if(Math.abs(gap(q.o,u,v))<=.25)a++}return{n:M.n,hit:a,all:b}})};
 // painotetut summat harvaan verkkoon; tarkka malli yhdistetään ruutu kerrallaan taustasäikeessä
 const S=new Float32Array(HOURS*8*nP),mz=!!d.meps;
 for(let i=0;i<nP;i++){const sk=weights(ST,PL[2*i],PL[2*i+1]);let last=-1;for(let h=0;h<HOURS;h++){const H=h+PAST,lead=H-lastObsH;let any=false,q=new Float32Array(8),W=0,T=0;const vs=[];
   for(let m=0;m<NM;m++){const x=rawAt(i,m,0,H);if(x===NA)continue;const w=mWeight(m,sk[m],lead);any=true;W+=w;T+=w*x;vs.push([w,x]);if(m===0&&mz){q[6]=w;continue}q[4]+=w;q[0]+=w*x/100;const a=rawAt(i,m,1,H),b=rawAt(i,m,2,H),c=rawAt(i,m,3,H);if(a!==NA&&b!==NA&&c!==NA){q[5]+=w;q[1]+=w*a/100;q[2]+=w*b/100;q[3]+=w*c/100}}
   if(any){T/=W;let a=0;for(const[w,x]of vs)if((x>=50)===(T>=50))a+=w;q[7]=a/W;last=h}else if(last>=0)for(let k=0;k<8;k++)q[k]=S[(last*8+k)*nP+i];
   for(let k=0;k<8;k++)S[(h*8+k)*nP+i]=q[k]}}
 const r=await W1('blend',{q:{NF:HOURS,meps:mz?d.meps.slice(PAST*4*nM):null,S,res:RS.map(s=>[s.lat,s.lon,s.res]),lead:PAST-lastObsH}});
 if(my!==seq||D!==d)return;r.t0=d.t0;showR(r)}
function showR(r){R=r;R.n=++rn;texH=-1;
 if(mode==='sat'){satRange();si>12?showSat(si):satInfo()}paint();drawStations();ui();list();drawStrip(true)}
/* ---------- näkyvyys ---------- */
const sample=(lat,lon,h)=>E.at(R,lat,lon,h),open=s=>(1-s.l)*(1-s.m)*(1-.5*s.h);
// pilveä alle 10 % täysin kirkas, alle 40 % selkeä, alle 60 % melko selkeä; ilman korkeuksia loput ovat vain pilvistä
const CLR={full:1,clear:1,fair:1},hue=k=>!flat||CLR[k]?k:'cloud';
const kind=(T,l,m,h)=>T<.1?'full':T<.4?'clear':T<.6?'fair':l>=.4?'low':m>=.4?'mid':l>=m&&l>=h?'low':m>=h?'mid':'high';
// puolet yläpuolelta, puolet näkölinjalta pohjoiseen: pilven etäisyys riippuu sen korkeudesta ja revontulten korkeuskulmasta
function score(p,h){const key=AV+'|'+R.n,c=p.sc||(p.sc={k:key,v:{}});if(c.k!==key){c.k=key;c.v={}}const k=h*2;if(c.v[k])return c.v[k];
 const s=sample(p.lat,p.lon,h);if(s.nd)return c.v[k]={s,v:0,vis:0,see:0,dark:1,i:null,rank:-1,nd:true};const a=aur(p,h),e=clamp(a&&a.elev||25,10,75)*rad,t=1/Math.tan(e)/111.2,hi=71.3,L=sample(Math.min(p.lat+1.2*t,hi),p.lon,h).l,M=sample(Math.min(p.lat+5*t,hi),p.lon,h).m,H=sample(Math.min(p.lat+9*t,hi),p.lon,h).h;
 const vis=.5*open(s)+.5*(1-L)*(1-M)*(1-.5*H),ms=msAt(h),dark=clamp((-Aurora.sun(ms,p.lat,p.lon)-6)/6,0,1),i=a?a.index:null,moon=dark>0?clamp(Aurora.sky(ms,p.lat,p.lon,i??3)/dark,0,1):1,v=vis*dark,see=(1-Math.pow(1-vis,1.5))*dark; // revontulet näkyvät usein pilvien raoista, joten puoliksi pilvinen taivas on enemmän kuin puolikas mahdollisuus
 const r={s,v,vis,see,dark,i,rank:see*(.6+.4*moon)*(.78+.22*s.a)*(i==null?.8:(.5+.5*Math.min(i/5,1))*(.35+.65*Math.min(i/2,1)))};if(a!==undefined)c.v[k]=r;return r}
const word=x=>x<1?'hyvin heikko':x<2.5?'heikko':x<4.5?'kohtalainen':x<6.5?'hyvä':'erinomainen';
/* ---------- kartta ---------- */
const HERE=location.href.replace(/[^/]*([?#].*)?$/,''),FC=f=>({type:'FeatureCollection',features:f}),pt=(lon,lat,p)=>({type:'Feature',properties:p,geometry:{type:'Point',coordinates:[lon,lat]}});
const geoFC=FC(Object.entries(GEO).map(([k,v])=>({type:'Feature',properties:{k},geometry:{type:'MultiPolygon',coordinates:v.map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i],r[i+1]]);o.push(o[0]);return[o]})}})));
// kartta mahtuu ruudulle kokonaan, mutta sitä ei voi siirtää kauas alueen ulkopuolelle
const lim=()=>{const e=$('map'),r=clamp(e.clientWidth/(e.clientHeight||1),.4,5),x=Math.max(27,r*28);return[[18-x,47.5],[18+x,74.3]]};let map;
// jos pilvikerros ei käänny laitteen näytönohjaimella, sivu ladataan kerran uudelleen varakartalla
const noGl=()=>{try{return sessionStorage.getItem('pilvikartta-kevyt')}catch(e){return null}};
try{if(noGl())throw Error('varakartta');map=new maplibregl.Map({container:'map',style:mapStyle(HERE,geoFC),bounds:[[4.3,55.2],[31.7,71.3]],minZoom:1.2,maxZoom:16.5,maxBounds:lim(),dragRotate:false,pitchWithRotate:false,touchPitch:false,attributionControl:false,fadeDuration:120,renderWorldCopies:false,maxPitch:0,canvasContextAttributes:{antialias:false}})}catch(e){console.warn(e);$('map').textContent='';map=null}
const LITE=!map;if(LITE){map=LiteMap($('map'),geoFC,liteDraw);document.body.classList.add('lite')}
else{map.touchZoomRotate.disableRotation();map.keyboard.disableRotation();map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'<a href="https://www.ilmatieteenlaitos.fi/avoin-data">Ilmatieteen laitos</a>, <a href="https://open-meteo.com/">Open-Meteo</a>'}),'bottom-right');
map.on('error',e=>{console.warn('kartta',e.error&&e.error.message);if(e.sourceId==='ofm'&&map.getLayer('raja0')){map.setPaintProperty('raja0','line-opacity',.5);map.setLayerZoomRange('raja0',0,24)}});
// lähdemerkinnät aluksi kiinni, avautuvat painikkeesta
map.once('load',()=>document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));setTimeout(()=>document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'),4000)}
const marker=el=>{if(!LITE)return new maplibregl.Marker({element:el});const m={el,c:[0,0],setLngLat(c){m.c=c;return m},addTo(){map.mark(m,true);return m},remove(){map.mark(m,false);return m}};return m};
const B=E.B,box=(b)=>[...merc(b.n,b.w),...merc(b.s,b.e)],CB=box(B),AN={w:-12,e:50,s:52.6,n:75.8,nx:50,ny:46},AB=box(AN);
const c3=k=>COL[k].map(x=>x/255),zf=m=>clamp(1.06-(m.getZoom()-7)/6,.34,1);let ready=false,texH=-1,texG=0;
const cloudL=glLayer('pilvet',FSC,CB,['A','Z','F','M'],m=>!R||texH<0||!(mode==='cloud'||mode==='sat'&&si>12)?null:{g:texG,al:zf(m),grey:mode==='sat'?1:0,hatch:extra&&mode==='cloud'?9*(devicePixelRatio||1):0,sz:[E.GW,E.GH],flat_:flat?1:0,cS:c3('cloud'),cK:c3('full'),cC:c3('clear'),cN:c3('fair'),cH:c3('high'),cM:c3('mid'),cL:c3('low')});
const aurL=glLayer('revontulet',FSA,AB,['A','Z','F','I','J','M'],m=>mode!=='aur'||!amOK?null:{g:texG,gi:amG,veil:veil&&R&&texH>=0?1:0,al:zf(m),sz:[E.GW,E.GH],iz:[AN.nx,AN.ny],cb:CB});
function cloudTex(h){ // tuntien h0 ja h0+1 kentät näytönohjaimelle
 if(!R||!ready)return;const a=Math.min(Math.floor(h),47),g=h-a;texG=g;if(a!==texH){texH=a;const n=E.C*4,f=new Uint8Array(E.FW*E.FH*4),o=2*a*E.FW*E.FH;for(let i=0;i<E.FW*E.FH;i++){f[4*i]=clamp(Math.round(R.FL[o+2*i]*2+128),0,255);f[4*i+1]=clamp(Math.round(R.FL[o+2*i+1]*2+128),0,255)}
  for(const L of[cloudL,aurL]){L.set('A',E.GW,E.GH,R.G.subarray(a*n,(a+1)*n));L.set('Z',E.GW,E.GH,R.G.subarray((a+1)*n,(a+2)*n));L.set('F',E.FW,E.FH,f)}}}
function drawMask(){ // valitut maat; reuna häipyy rannikon yli, vesi piirtyy pilvien päälle
 if(!ready)return;const S=3,w=E.GW*S,h=E.GH*S,c=document.createElement('canvas');c.width=w;c.height=h;const m=c.getContext('2d',{willReadFrequently:true});m.fillStyle='#000';m.fillRect(0,0,w,h);m.fillStyle=m.strokeStyle='#fff';m.lineJoin='round';m.lineWidth=3*S;
 for(const k in GEO)if(on[k]){m.beginPath();for(const r of GEO[k]){for(let i=0;i<r.length;i+=2)m[i?'lineTo':'moveTo'](E.gx(r[i])*S,E.gy(r[i+1])*S);m.closePath()}m.fill('evenodd');m.stroke()}
 const off=Object.keys(GEO).filter(k=>!on[k]);if(off.length){m.fillStyle='#000';for(const k of off){m.beginPath();for(const r of GEO[k]){for(let i=0;i<r.length;i+=2)m[i?'lineTo':'moveTo'](E.gx(r[i])*S,E.gy(r[i+1])*S);m.closePath()}m.fill('evenodd')}}
 const d=m.getImageData(0,0,w,h);const a=new Float32Array(w*h),t=new Float32Array(w*h),R0=2;for(let i=0;i<w*h;i++)a[i]=d.data[4*i];
 for(let p=0;p<2;p++){for(let y=0;y<h;y++){let s=0;for(let x=-R0;x<=R0;x++)s+=a[y*w+clamp(x,0,w-1)];for(let x=0;x<w;x++){t[y*w+x]=s/(2*R0+1);s+=a[y*w+Math.min(x+R0+1,w-1)]-a[y*w+Math.max(x-R0,0)]}}for(let x=0;x<w;x++){let s=0;for(let y=-R0;y<=R0;y++)s+=t[clamp(y,0,h-1)*w+x];for(let y=0;y<h;y++){a[y*w+x]=s/(2*R0+1);s+=t[Math.min(y+R0+1,h-1)*w+x]-t[Math.max(y-R0,0)*w+x]}}}
 const u=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++)u[4*i]=a[i];cloudL.set('M',w,h,u);aurL.set('M',w,h,u);map.triggerRepaint()}
function square(n,fill,edge,w=2){const u=new Uint8Array(n*n*4),h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));for(let i=0;i<n*n;i++){const x=i%n,y=i/n|0,e=x<w||y<w||x>=n-w||y>=n-w;u.set([...h(e?edge:fill),255],4*i)}return{width:n,height:n,data:u}}
let start=()=>{
 for(const[k,...a]of[['oma',24,'#e3f2a0','#10181d',3],['piste',12,'#ffffff','#10181d',2],['as0',22,'#3cc28f','#ffffff',4],['as1',22,'#c9ccc6','#ffffff',4],['as2',22,'#4d5a62','#ffffff',4]])if(!map.hasImage(k))map.addImage(k,square(...a),{pixelRatio:2});
 if(!LITE)try{map.addLayer(cloudL,'vesi');map.addLayer(aurL,'vesi2')}catch(e){console.warn(e);try{sessionStorage.setItem('pilvikartta-kevyt','1');location.reload()}catch(x){}return}ready=true;texH=-1;amK='';regs();drawOwn();applyMode();paint();if(mode==='aur')aurMap()};if(!LITE)map.on('style.load',start);
const main=new Set(['Helsinki','Tukholma','Oslo','Rovaniemi','Tromssa','Oulu','Kiruna','Trondheim','Uumaja','Bergen']),mid=new Set(['Ivalo','Bodø','Kuopio','Tampere','Turku','Göteborg','Malmö','Östersund','Sundsvall','Stavanger','Visby','Joensuu','Vaasa']),big=new Set(['Jyväskylä','Lappeenranta','Pori','Mora','Karlstad','Kalmar','Gävle','Jönköping','Kristiansand','Ålesund','Lillehammer','Røros','Geilo','Kirkkoniemi','Alta','Luleå','Sodankylä','Kilpisjärvi','Kajaani','Kittilä','Kuusamo','Narvik','Hammerfest','Arvidsjaur','Mo i Rana']);
// lähde puuttuu hetken, jos puhelin on tyhjentänyt näytönohjaimen muistin
const put=(k,f)=>{if(ready&&(LITE||map.style))map.getSource(k)?.setData(f)};
function labels(){put('places',FC(PLACES.filter(p=>on[p.r]).map(p=>pt(p.lon,p.lat,{n:p.n,z:main.has(p.n)?0:mid.has(p.n)?3.6:big.has(p.n)?4.3:5.6}))))}
function drawStations(){if(!ready)return;const show=extra&&mode==='cloud'&&isNow(shown);put('stat',FC(!show?[]:OBS.filter(s=>!s.r||on[s.r]).map(s=>{const v=s.o[0][1];return pt(s.lon,s.lat,{i:v<=.4?'as0':v<=.65?'as1':'as2',t:`${s.n}: havainto klo ${clock(s.o[0][0]*1000)}, ${s.met?'alapilveä':'pilveä'} ${Math.round(v*100)} %`})})))}
const bounds=()=>{const b=new maplibregl.LngLatBounds;for(const k in on)if(on[k])for(const r of GEO[k])for(let i=0;i<r.length;i+=2)b.extend([r[i],r[i+1]]);return b};
const fitAll=q=>map.fitBounds(bounds(),{padding:{top:8,left:6,right:innerWidth<900?20:52,bottom:innerWidth<900?44:20},...q});
// pilvien ja revontulten piirto varakartalle samoin rajoin kuin näytönohjaimella
function liteDraw(g,w,h,un,P){const Q=3,nw=Math.ceil(w/Q),nh=Math.ceil(h/Q),c=document.createElement('canvas');c.width=nw;c.height=nh;const x=c.getContext('2d'),im=x.createImageData(nw,nh),d=im.data,sat=mode==='sat';if(sat&&si<=12||!R&&mode!=='aur')return;
 const hh=sat?satH:shown,lo=Array.from({length:nw},(_,i)=>un((i+.5)*Q,0).lng),la=Array.from({length:nh},(_,j)=>un(0,(j+.5)*Q).lat),A=amK===''?null:amK==='now'?[AM.now,AM.now]:[AM[amK],AM[amK+1]],y0=merc(AN.n,0)[1],y1=merc(AN.s,0)[1],mx=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),st=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},RP=[[13,33,41],[18,77,74],[33,140,107],[82,204,133],[199,237,143],[252,245,199]];
 let V=null;for(let pass=mode==='aur'&&veil&&R?0:1;pass<2;pass++){if(pass)d.fill(0);for(let j=0;j<nh;j++)for(let i=0;i<nw;i++){const o=(j*nw+i)*4,ins=la[j]>B.s&&la[j]<B.n&&lo[i]>B.w&&lo[i]<B.e,s=R&&ins&&(mode!=='aur'||!pass)?sample(la[j],lo[i],hh):null;let k,a;
  if(mode==='aur'){if(!A||!A[0])continue;const u=(lo[i]-AN.w)/(AN.e-AN.w)*AN.nx-.5,v=(merc(la[j],0)[1]-y0)/(y1-y0)*AN.ny-.5;if(u<0||v<0||u>AN.nx-1||v>AN.ny-1)continue;const p=u|0,q=v|0,f=u-p,e=v-q,t=z=>{const m=(X,Y)=>z[4*(Math.min(Y,AN.ny-1)*AN.nx+Math.min(X,AN.nx-1))];return(m(p,q)*(1-f)+m(p+1,q)*f)*(1-e)+(m(p,q+1)*(1-f)+m(p+1,q+1)*f)*e},X=mix1(t(A[0]),t(A[1]),amG)/25,n=Math.min(X/2|0,4);k=mx(RP[n],RP[n+1],X/2-n);a=.25+.65*st(.3,3,X);if(s){const T=st(.08,.92,1-(1-s.l)*(1-s.m)*(1-.6*s.h));k=mx(k,[33,42,48],T*.92);a=mix1(a,.94,T)}}
  else{if(!s)continue;if(s.nd){k=(i+j)%6<2?[86,96,104]:[52,60,66];a=.8}else if(sat){const y=s.l+s.m+s.h,v=y>.01?(s.h*.94+s.m*.8+s.l*.59)/y:.59,e=255*mix1(.24,v,s.T);k=[e,e,e+4];a=.93}else{k=COL[hue(kind(s.T,s.l,s.m,s.h))];a=(s.T<.1?.8:s.T<.6?.76:flat?.86:.62+.27*s.T)*mix1(flat?.9:.55,1,st(.45,.8,s.a));if(extra&&s.a<.65&&(i+j)%4===0)k=[13,20,26]}}
  d[o]=k[0];d[o+1]=k[1];d[o+2]=k[2];d[o+3]=a*255}
 if(!pass){V=document.createElement('canvas');V.width=nw;V.height=nh;V.getContext('2d').putImageData(im,0,0)}}
 x.putImageData(im,0,0);g.save();if(mode==='aur'){g.globalAlpha=.5}else{const p=new Path2D;for(const[k,q]of P)if(on[k])p.addPath(q);g.clip(p,'evenodd')}g.imageSmoothingQuality='high';g.drawImage(c,0,0,nw*Q,nh*Q);if(mode==='aur'){const p=new Path2D;for(const[k,q]of P)if(on[k])p.addPath(q);g.clip(p,'evenodd');g.globalAlpha=1;g.fillStyle=C.land;g.fillRect(0,0,w,h);if(V)g.drawImage(V,0,0,nw*Q,nh*Q);else g.drawImage(c,0,0,nw*Q,nh*Q)}g.restore()}
function paint(){if(!ready)return;const h=mode==='sat'?satH:shown;if(R)cloudTex(h);if(mode==='aur')aurPick();map.triggerRepaint()}
/* revontulikartta: indeksi hilassa, tunti kerrallaan taustalla */
const ALL=[];{const y0=merc(AN.n,0)[1],y1=merc(AN.s,0)[1];for(let j=0;j<AN.ny;j++){const y=y0+(j+.5)/AN.ny*(y1-y0),la=(2*Math.atan(Math.exp(Math.PI*(1-2*y)))-Math.PI/2)/rad;for(let i=0;i<AN.nx;i++)ALL.push(la,AN.w+(i+.5)/AN.nx*(AN.e-AN.w))}}
let AM={},amOK=false,amG=0,amK='',amRun=0;
const amTex=(r,o,lift)=>{const n=ALL.length/2,u=new Uint8Array(n*4);for(let i=0;i<n;i++){let x=r[2*(o*n+i)];if(x<0)x=0;if(lift)x=magLift(ALL[2*i],ALL[2*i+1],x);u[4*i]=clamp(x*25,0,255);u[4*i+3]=255}return u};
// tunnit pätevät vain sille ennusteelle ja havainnolle, josta ne laskettiin
function amSync(){const k=AV+':'+(D?D.t0:0);if(AM.key!==k){AM={key:k};amK='';amOK=false}}
function aurPick(){amSync();const h=shown,nw=!D||isNow(h),a=Math.min(Math.floor(h),47),I=nw?AM.now:AM[a],J=nw?AM.now:AM[a+1];if(!I||!J){amOK=!!amK&&(nw||kpAt(msAt(h))!=null);return}const k=nw?'now':a;if(amK!==k){amK=k;aurL.set('I',AN.nx,AN.ny,I);aurL.set('J',AN.nx,AN.ny,J)}amG=nw?0:h-a;amOK=true}
async function aurMap(force){
 const my=++amRun;if(force)AM={};amSync();const now=Date.now();
 if(!AM.now){const lv=live(now),k=kpAt(now);if(lv||k!=null){const r=await W2('view',{ll:ALL,ms:[now],kp:[k],ov:lv?OV.g:null});if(my!==amRun)return;AM.now=amTex(r,0,true);paint();legend()}}
 if(!D)return;const t0=D.t0,need=()=>{const c=Math.floor(shown);for(let i=0;i<HOURS;i++){const h=(c+i)%HOURS;if(!AM[h]&&kpAt(msAt(h))!=null)return h}return -1};
 for(let h;(h=need())>=0&&mode==='aur';){const r=await W2('view',{ll:ALL,ms:[msAt(h)],kp:[kpAt(msAt(h))]});if(my!==amRun||D.t0!==t0)return;AM[h]=amTex(r,0);const a=Math.floor(shown);if(h===a||h===a+1){amK='';paint()}}}
/* satelliitti: kuvat puolen tunnin välein viimeisten kuuden tunnin ajalta, sitten ennuste */
const SB={w:-9,e:46,s:53.4,n:73};let SF=[],si=12,satT=0,satH=0;
const satMax=()=>R?12+Math.round((48-nowH())*2)+1:12,satHour=i=>nowH()+(i-13)/2;
function satRange(){const m=satMax();$('st').max=m;$('satbar').querySelector('.track').style.background=`linear-gradient(90deg,#8d999e ${12.5/m*100}%,#0a0f13 0)`}
function satPos(){if(mode!=='sat')return;const a=map.project([SB.w,SB.n]),b=map.project([SB.e,SB.s]);for(const o of SF)o.el.style.transform=`translate(${a.x}px,${a.y}px) scale(${(b.x-a.x)/SW},${(b.y-a.y)/SHH})`}
const [mx0,my0]=merc(SB.n,SB.w),[mx1,my1]=merc(SB.s,SB.e),SW=1500,SHH=Math.round(SW*(my1-my0)/(mx1-mx0));
function loadSat(){
 const end=Math.floor((Date.now()-15*6e4)/18e5)*18e5;if(end===satT)return;satT=end;const Q=40075016.68557849,X=x=>Math.round((x-.5)*Q),Y=y=>Math.round((.5-y)*Q);$('sat').textContent='';
 SF=Array.from({length:13},(_,i)=>{const t=end-(12-i)*18e5,el=new Image(SW,SHH),o={t,ok:null,el};el.alt='';el.onload=()=>{o.ok=true;satInfo()};el.onerror=()=>{o.ok=false;if(SF[si]===o&&si>0)showSat(si-1);satInfo()};return o});
 // uusin kuva ensin
 for(const o of[...SF].reverse()){o.el.src=`https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=mtg_fd:ir105_hrfi&styles=&format=image/jpeg&srs=EPSG:3857&width=${SW}&height=${SHH}&bbox=${X(mx0)},${Y(my1)},${X(mx1)},${Y(my0)}&time=${new Date(o.t).toISOString()}`;$('sat').append(o.el)}
 const k=si>12?si:12;satRange();satPos();showSat(Math.min(k,satMax()))}
const satInfo=()=>{if(mode!=='sat'||!SF.length)return;if(si>12){$('when').innerHTML=`<span>Ennuste ${fD.format(msAt(satH))} klo ${clock(msAt(satH))}</span>`;return}const n=SF.filter(o=>o.ok!==null).length,bad=SF.every(o=>o.ok===false);
 $('when').innerHTML=`<span>${n<13?`Ladataan kuvia ${n}/13`:bad?'Kuvia ei saatu':`Satelliitti klo ${clock(SF[si].t)}`}</span>`;$('s0').textContent=`kuvat ${clock(SF[0].t)}–${clock(SF[12].t)}`;$('s1').textContent=R?`ennuste ${fW.format(msAt(48))} ${clock(msAt(48))} asti`:''};
function showSat(i){const m=satMax();if(i>m)i=m;const was=si;si=i;$('st').value=i;SF.forEach((o,k)=>o.el.classList.toggle('on',k===i));if(i>12){satH=satHour(i);paint()}if(i>12!==was>12){applyMode();legend()}satInfo();if(i<=12)map.triggerRepaint()}
function applyMode(){if(!ready)return;const s=mode==='sat'&&si<=12;$('sat').hidden=!s;if(LITE){map.clearBase=s;map.triggerRepaint();return}if(!map.style)return;for(const l of['pohja','metsa','vesi','joet'])map.setLayoutProperty(l,'visibility',s?'none':'visible');map.setLayoutProperty('vesi2','visibility',mode==='aur'?'visible':'none');map.setPaintProperty('vesi','fill-opacity',['match',['get','class'],'ocean',mode==='sat'?.35:1,.5])}
map.on('move',satPos);map.on('resize',()=>{if(!LITE)map.setMaxBounds(lim());satPos()});
/* tihennys: lähennetylle alueelle haetaan tarkan mallin lisäpisteet */
let refT=0,refBusy=false;
map.on('moveend',()=>{clearTimeout(refT);refT=setTimeout(refine,900);if(byHand)keepView()});let byHand=false,wheelAt=0;map.on('wheel',()=>{wheelAt=Date.now()});map.on('movestart',e=>{byHand=!!(e&&(e.originalEvent||e.own))||Date.now()-wheelAt<400});
// kartta avautuu seuraavalla kerralla siihen kohtaan, johon sen itse jätit
let VIEW=prefs.view||null;const viewNow=()=>{const c=map.getCenter();return{center:[+c.lng.toFixed(3),+c.lat.toFixed(3)],zoom:+map.getZoom().toFixed(2)}};
function keepView(){if(LITE)return;VIEW=viewNow();savePrefs()}
async function refine(){
 if(refBusy||busy||!D||!D.meps||!R||mode==='sat'||map.getZoom()<7.4||playing)return;const b=map.getBounds(),d=D;
 const w=km((b.getNorth()+b.getSouth())/2,b.getWest(),(b.getNorth()+b.getSouth())/2,b.getEast()),s=clamp(Math.max(w,(b.getNorth()-b.getSouth())*111)/12,4.2,12),add=[],ML=d.ML,n=ML.length/2;
 const near=(a,o)=>{const dl=s*.62/111.2;for(let i=0;i<n;i++)if(Math.abs(ML[2*i]-a)<dl&&km(a,o,ML[2*i],ML[2*i+1])<s*.62)return true;return false};
 for(let a=Math.max(b.getSouth(),55.2);a<Math.min(b.getNorth(),71.3);a+=s/111.2)for(let o=Math.max(b.getWest(),4.3);o<Math.min(b.getEast(),31.7);o+=s/111.2/Math.cos(a*rad)){const A=+a.toFixed(2),O=+o.toFixed(2);if(regionOf(A,O)&&!near(A,O))add.push(A,O)}
 if(add.length<16||add.length>396*2)return;refBusy=true;say('Tarkennetaan aluetta',.2);
 try{const r=await W1('cover',{sid:'fmi::forecast::meps::surface::point::multipointcoverage',pars:CPAR,ll:add,h0:d.t0-PAST*3600,NT,N:80,W:5},p=>say('Tarkennetaan aluetta',.2+.7*p));
  if(D!==d||r.part<.5)return;const k=add.length/2,u=new Uint8Array(NT*4*(n+k));for(let q=0;q<NT*4;q++){u.set(d.meps.subarray(q*n,(q+1)*n),q*(n+k));u.set(r.out.subarray(q*k,(q+1)*k),q*(n+k)+n)}d.ML=ML.concat(add);d.meps=u;await rebuild();save()}
 catch(e){console.warn(e)}finally{refBusy=false;if(!busy)say('')}}
