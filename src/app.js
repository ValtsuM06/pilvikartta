'use strict';
{
const $=i=>document.getElementById(i), clamp=(x,a,b)=>x<a?a:x>b?b:x, rad=Math.PI/180;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* ---------- vakiot ---------- */
// prior: lähtöpaino ennen havaintovertailua (oma arvio mallin tarkkuudesta alueella)
const MODELS=[
 {id:'ecmwf_ifs',n:'ECMWF',p:1},{id:'metno_nordic',n:'MET Norway',p:1,totalOnly:true},
 {id:'icon_eu',n:'DWD ICON',p:.9},{id:'ukmo_global_deterministic_10km',n:'UK Met Office',p:.9},
 {id:'meteofrance_arpege_europe',n:'Météo-France',p:.8},{id:'dmi_harmonie_arome_europe',n:'DMI Harmonie',p:1},
 {id:'gfs_global',n:'NOAA GFS',p:.6},{id:'gem_global',n:'Kanada GEM',p:.5}];
const VARS=['cloud_cover','cloud_cover_low','cloud_cover_mid','cloud_cover_high'];
const PAST=3,HOURS=49,NT=PAST+HOURS,NM=MODELS.length,NV=4,NA=255;
const TTL=45*60e3,KEY='pilvikartta-v2',PKEY='pilvikartta-v1-p',MAXPTS=175;
const COL={clear:[53,199,143],near:[95,200,155],high:[156,152,234],mid:[230,189,88],low:[220,107,74]};
const NAMES={clear:'selkeää',near:'lähes selkeää',high:'yläpilveä',mid:'keskipilveä',low:'alapilveä'};
const P=(r,s)=>s.split(';').map(x=>{const[n,a,o]=x.split(',');return{n,lat:+a,lon:+o,r}});
const PLACES=[
...P('fi','Rovaniemi,66.50,25.73;Kemi,65.74,24.56;Tornio,65.85,24.15;Ylitornio,66.32,23.67;Pello,66.77,23.97;Kolari,67.33,23.79;Äkäslompolo,67.60,24.16;Muonio,67.96,23.68;Kittilä,67.65,24.91;Levi,67.80,24.81;Pallas,68.05,24.06;Hetta,68.38,23.63;Karesuvanto,68.45,22.48;Kilpisjärvi,69.05,20.79;Sodankylä,67.42,26.59;Luosto,67.13,26.90;Pyhätunturi,67.02,27.22;Kemijärvi,66.71,27.43;Salla,66.83,28.67;Savukoski,67.29,28.16;Posio,66.11,28.17;Ranua,65.93,26.52;Vuotso,68.09,27.13;Saariselkä,68.42,27.41;Ivalo,68.66,27.54;Inari,68.91,27.03;Sevettijärvi,69.51,28.60;Utsjoki,69.91,27.03;Nuorgam,70.08,27.88;Kuusamo,65.96,29.18;Iso-Syöte,65.62,27.60;Taivalkoski,65.57,28.24;Pudasjärvi,65.36,26.99;Oulu,65.01,25.47;Suomussalmi,64.88,28.91;Raahe,64.68,24.48;Kajaani,64.23,27.73;Kuhmo,64.13,29.52;Ylivieska,64.07,24.54;Kokkola,63.84,23.13'),
...P('se','Kiruna,67.86,20.23;Abisko,68.35,18.83;Riksgränsen,68.43,18.13;Nikkaluokta,67.85,19.01;Vittangi,67.68,21.63;Pajala,67.21,23.37;Gällivare,67.13,20.66;Porjus,66.95,19.82;Kvikkjokk,66.95,17.72;Jokkmokk,66.61,19.83;Övertorneå,66.39,23.65;Överkalix,66.33,22.84;Arjeplog,66.05,17.89;Ammarnäs,65.96,16.21;Boden,65.83,21.69;Älvsbyn,65.68,21.00;Arvidsjaur,65.59,19.17;Luleå,65.58,22.15;Tärnaby,65.71,15.26;Piteå,65.32,21.48;Storuman,65.10,17.11;Skellefteå,64.75,20.95;Vilhelmina,64.62,16.66;Lycksele,64.60,18.67;Strömsund,63.85,15.55;Uumaja,63.83,20.26'),
...P('no','Tromssa,69.65,18.96;Skibotn,69.39,20.27;Lyngseidet,69.58,20.22;Storslett,69.77,21.03;Skjervøy,70.03,20.97;Alta,69.97,23.27;Kautokeino,69.01,23.04;Karasjok,69.47,25.51;Lakselv,70.05,24.97;Hammerfest,70.66,23.68;Honningsvåg,70.98,25.97;Mehamn,71.04,27.85;Berlevåg,70.86,29.09;Tana bru,70.20,28.19;Vesisaari,70.07,29.75;Vuoreija,70.37,31.11;Kirkkoniemi,69.73,30.05;Bardufoss,69.06,18.54;Finnsnes,69.23,17.98;Narvik,68.44,17.43;Harstad,68.80,16.54;Andenes,69.32,16.12;Sortland,68.69,15.42;Lødingen,68.41,15.99;Svolvær,68.23,14.57;Leknes,68.15,13.61;Bodø,67.28,14.40;Fauske,67.26,15.39;Mo i Rana,66.31,14.14;Sandnessjøen,66.02,12.63;Mosjøen,65.84,13.19;Brønnøysund,65.47,12.21;Rørvik,64.86,11.24;Namsos,64.47,11.50;Steinkjer,64.01,11.50')];
/* ---------- geometria ---------- */
const km=(a,b,c,d)=>{const x=(d-b)*Math.cos((a+c)/2*rad),y=c-a;return Math.hypot(x,y)*111.2};
const my=lat=>Math.log(Math.tan(Math.PI/4+lat*rad/2));
const B={w:9.6,e:31.8,s:63.3,n:71.4},W=560,Y0=my(B.n),SC=W/((B.e-B.w)*rad),H=Math.round((Y0-my(B.s))*SC);
const px=lon=>(lon-B.w)*rad*SC, py=lat=>(Y0-my(lat))*SC;
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c};
const regionOf=(lat,lon)=>{for(const k in GEO){let c=false;for(const r of GEO[k])if(inRing(r,lon,lat))c=!c;if(c)return k}return null};
const sunEl=(ms,lat,lon)=>{const d=ms/864e5+2440587.5-2451545,g=(357.529+.98560028*d)*rad,q=280.459+.98564736*d,L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=23.439*rad,
 ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),de=Math.asin(Math.sin(e)*Math.sin(L)),st=((18.697374558+24.06570982441908*d)*15+lon)*rad;
 return Math.asin(Math.sin(lat*rad)*Math.sin(de)+Math.cos(lat*rad)*Math.cos(de)*Math.cos(st-ra))/rad};
const darkF=el=>clamp((-el-6)/6,0,1);
/* ---------- tila ---------- */
let D=null;      // {t0,saved,pts:[{lat,lon}],raw:Uint8Array[pt][model][var][time]}
let OBS=[],AUR={},F=null,VER=null,tri=null;
let cur=0,shown=0,mode='cloud',span='night',extra=false,sel=null,playing=false,busy=false;
const on={fi:true,se:true,no:true};
let prefs={};try{prefs=JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){}
const savePrefs=()=>{try{localStorage.setItem(PKEY,JSON.stringify({on,base:$('base').value,rad:$('rad').value}))}catch(e){}};
if(prefs.on)for(const k in on)on[k]=prefs.on[k]!==false;
if(!on.fi&&!on.se&&!on.no)on.fi=true;
const say=(t,p,retry)=>{const m=$('msg');m.hidden=!t;if(!t)return;m.firstElementChild.textContent=t;$('bar').hidden=p==null;$('bar').firstElementChild.style.width=(p||0)*100+'%';
 if(retry){const b=document.createElement('button');b.textContent='Yritä uudelleen';b.onclick=()=>load(true);m.firstElementChild.append(b)}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const get=async(u,type='json',ms=25000)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;throw e}return await r[type]()}finally{clearTimeout(t)}};
/* ---------- haku ---------- */
const hourNow=()=>Math.floor(Date.now()/36e5)*3600;
async function fetchObs(){
 const h=hourNow(),iso=s=>new Date(s*1000).toISOString().slice(0,19)+'Z',m=new Map;
 const add=(lat,lon,n,t,v)=>{if(!isFinite(v)||!isFinite(lat)||!isFinite(lon)||lat<63.5||lon<9.6)return;const k=lat.toFixed(3)+lon.toFixed(3);if(!m.has(k))m.set(k,{lat,lon,n,o:[]});m.get(k).o.push([t,v])};
 const fmi=get(`https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::observations::weather::simple&bbox=20,63.5,31.6,70.2&parameters=n_man&timestep=60&starttime=${iso(h-PAST*3600)}&endtime=${iso(h)}`,'text').then(x=>{
  const d=new DOMParser().parseFromString(x,'text/xml'),g=(e,n)=>e.getElementsByTagNameNS('*',n)[0]?.textContent.trim()||'';
  for(const e of d.getElementsByTagNameNS('*','BsWfsElement')){const[a,o]=g(e,'pos').split(/\s+/).map(Number),v=parseFloat(g(e,'ParameterValue'));if(v>=0&&v<=9)add(a,o,'',Date.parse(g(e,'Time'))/1000,Math.min(v,8)/8)}});
 const smhi=get('https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/16/station-set/all/period/latest-hour/data.json').then(j=>{
  for(const s of j.station||[])for(const v of s.value||[]){const x=parseFloat(v.value);if(x>=0&&x<=113)add(+s.latitude,+s.longitude,String(s.name).replace(/ (A|Aut)$/,''),v.date/1000,Math.min(x,100)/100)}});
 const r=await Promise.allSettled([fmi,smhi]);
 const l=[...m.values()].filter(s=>s.o.some(o=>o[0]>=h-PAST*3600));
 for(const s of l){s.o.sort((a,b)=>b[0]-a[0]);if(!s.n){let b=1e9;for(const p of PLACES){const d=km(s.lat,s.lon,p.lat,p.lon);if(d<b){b=d;s.n=p.n+(d>4?', '+Math.round(d)+' km':'')}}}}
 l.src={fmi:r[0].status==='fulfilled',smhi:r[1].status==='fulfilled'};
 return l}
async function fetchAurora(){
 const u='https://services.swpc.noaa.gov/products/';
 const[k,m,s]=await Promise.allSettled([get(u+'noaa-planetary-k-index-forecast.json'),get(u+'summary/solar-wind-mag-field.json'),get(u+'summary/solar-wind-speed.json')]);
 const a={};
 if(k.status==='fulfilled'&&Array.isArray(k.value))a.kp=k.value.map(x=>Array.isArray(x)?[x[0],x[1]]:[x.time_tag,x.kp]).map(([t,v])=>[Date.parse(String(t).replace(' ','T').replace(/Z?$/,'Z'))/1000,parseFloat(v)]).filter(x=>isFinite(x[0])&&isFinite(x[1]));
 const f=x=>x.status==='fulfilled'?(Array.isArray(x.value)?x.value[0]:x.value)||{}:{};
 const n=v=>v==null||!isFinite(+v)?null:+v;a.bz=n(f(m).bz_gsm);a.v=n(f(s).proton_speed);return a}
function choosePts(){
 const pts=[],far=(a,o,d)=>pts.every(p=>km(a,o,p.lat,p.lon)>=d),add=(a,o)=>pts.push({lat:+a.toFixed(3),lon:+o.toFixed(3)});
 for(const s of OBS)if(far(s.lat,s.lon,32)&&regionOf(s.lat,s.lon))add(s.lat,s.lon);
 for(const p of PLACES)if(far(p.lat,p.lon,24))add(p.lat,p.lon);
 for(const d of[60,52,46,40])for(let a=63.6;a<71.2;a+=.18)for(let o=10;o<31.6;o+=.45)if(pts.length<MAXPTS&&far(a,o,d)&&regionOf(a,o))add(a,o);
 const n=Math.ceil(pts.length/35),r=[];pts.sort((a,b)=>Math.round(a.lat-b.lat)||a.lon-b.lon);for(let i=0;i<n;i++)for(let j=i;j<pts.length;j+=n)r.push(pts[j]);return r}
async function fetchModels(pts,t0,onp,part){
 const ok=[];
 const raw=new Uint8Array(pts.length*NM*NV*NT).fill(NA),N=35;let done=0;
 const jobs=[];for(let i=0;i<pts.length;i+=N)jobs.push(i);
 const run=async i=>{const c=pts.slice(i,i+N);
  const u='https://api.open-meteo.com/v1/forecast?latitude='+c.map(p=>p.lat)+'&longitude='+c.map(p=>p.lon)+'&hourly='+VARS+'&models='+MODELS.map(m=>m.id)+`&past_hours=${PAST}&forecast_hours=${HOURS}&timeformat=unixtime&timezone=GMT`;
  for(let k=0;;k++)try{let j=await get(u,'json',45000);if(!Array.isArray(j))j=[j];if(j.length!==c.length)throw Error('vajaa vastaus');
   j.forEach((L,q)=>MODELS.forEach((m,mi)=>VARS.forEach((v,vi)=>{const a=L.hourly[v+'_'+m.id];if(!a)return;L.hourly.time.forEach((t,ti)=>{const h=Math.round((t-t0)/3600)+PAST,x=a[ti];if(h>=0&&h<NT&&x!=null&&isFinite(x))raw[(((i+q)*NM+mi)*NV+vi)*NT+h]=clamp(Math.round(x),0,100)})})));
   ok.push(i);onp(++done/jobs.length);return}
  catch(e){if(k>=3)throw e;if(e.status===429){if(part&&ok.length){const q=ok.flatMap(i=>pts.slice(i,i+N).map((_,k)=>i+k)),L=NM*NV*NT,u=new Uint8Array(q.length*L);q.forEach((a,b)=>u.set(raw.subarray(a*L,(a+1)*L),b*L));part(q.map(a=>({...pts[a]})),u);part=null}for(let s=61;s>0;s--){say(`${D&&D.partial?'Näytössä karkea ennuste. Tarkka':'Säädata rajoittaa hakuja. Ennuste'} valmistuu noin ${s} sekunnin päästä.`,done/jobs.length);await wait(1000)}}else await wait(1200*(k+1))}};
 const q=[...jobs],w=async()=>{while(q.length)await run(q.shift())};await Promise.all([w(),w(),w()]);
 if(raw.every(x=>x===NA))throw Error('tyhjä vastaus');
 return raw}
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify({t0:D.t0,saved:D.saved,pts:D.pts,raw:b64(D.raw)}))}catch(e){try{localStorage.removeItem(KEY)}catch(_){}}};
const restore=()=>{try{const j=JSON.parse(localStorage.getItem(KEY));if(!j)return null;const s=atob(j.raw),u=Uint8Array.from(s,c=>c.charCodeAt(0));if(u.length!==j.pts.length*NM*NV*NT||Date.now()-j.saved>20*36e5)return null;return{...j,raw:u}}catch(e){return null}};
async function load(force){
 if(busy)return;busy=true;
 try{
  if(!D){const c=restore();if(c){D=c;rebuild(true)}}
  const fresh=D&&!D.partial&&Date.now()-D.saved<TTL;
  if(!D)say('Haetaan havaintoja sääasemilta',.05);
  const ap=fetchAurora().then(a=>{AUR=a;drawAur()}).catch(()=>{});
  OBS=await fetchObs();
  if(D)rebuild();
  if(!fresh||force){
   const t0=hourNow(),pts=choosePts();say('Haetaan kahdeksan säämallia',.1);
   const raw=await fetchModels(pts,t0,p=>say('Haetaan kahdeksan säämallia',.1+.9*p),D&&!D.partial?null:(q,u)=>{D={t0,saved:Date.now(),pts:q,raw:u,partial:true};rebuild(true)});
   const keep=shown+(D?D.t0:t0)/3600;D={t0,saved:Date.now(),pts,raw};store();rebuild(true);if(shown)setT(clamp(Math.round(keep-t0/3600),0,48),true)}
  say('');await ap
 }catch(e){console.warn(e);say(D?`Uusin haku ei onnistunut. Näytössä klo ${clock(D.saved)} haetut tiedot.`:'Säätietoja ei saatu haettua. Tarkista verkkoyhteys.',null,true)}
 finally{busy=false}}
/* ---------- oma ennuste ---------- */
const rawAt=(i,m,v,h)=>D.raw[((i*NM+m)*NV+v)*NT+h];
// interpolointi pisteisiin: kolmioverkko, reunan ulkopuolella lähin piste
function locate(lat,lon){
 const x=px(lon),y=py(lat),p=D.pts;let best=-1,bd=1e9;
 for(let i=0;i<p.length;i++){const d=(p[i].x-x)**2+(p[i].y-y)**2;if(d<bd){bd=d;best=i}}
 if(bd<.02)return[[best,1]];
 const T=tri.triangles;for(let k=0;k<T.length;k+=3){const a=p[T[k]],b=p[T[k+1]],c=p[T[k+2]],d=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(!d)continue;
  const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/d,v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/d;if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)return[[T[k],u],[T[k+1],v],[T[k+2],1-u-v]]}
 return[[best,1]]}
function modelAt(loc,m,h){const o=[0,0,0,0],w=[0,0,0,0];for(const[i,k]of loc)for(let v=0;v<4;v++){const x=rawAt(i,m,v,h);if(x!==NA){o[v]+=x*k/100;w[v]+=k}}
 return o.map((x,v)=>w[v]>.3?x/w[v]:null)}
// havainto osuu, jos se on [ala+keski, kaikki] välissä: asemien mittarit eivät näe kaikkea yläpilveä
const gap=(o,lo,hi)=>o<lo?o-lo:o>hi?o-hi:0;
function stationStats(){
 const st=[];
 for(const s of OBS){const loc=locate(s.lat,s.lon);if(km(s.lat,s.lon,D.pts[loc[0][0]].lat,D.pts[loc[0][0]].lon)>90)continue;
  const err=Array(NM).fill(0),n=Array(NM).fill(0),rows=[];
  for(const[t,o]of s.o){const h=Math.round((t-D.t0)/3600)+PAST;if(h<0||h>=NT)continue;
   const v=MODELS.map((_,m)=>modelAt(loc,m,h));let hs=0,hn=0;v.forEach(x=>{if(x[3]!=null){hs+=x[3];hn++}});const hi=hn?hs/hn:0;
   v.forEach((x,m)=>{if(x[0]==null)return;const lo=x[1]!=null&&x[2]!=null?Math.min(x[0],1-(1-x[1])*(1-x[2])):x[0]*(1-hi);err[m]+=Math.abs(gap(o,lo,x[0]));n[m]++});rows.push({h,o,v})}
  if(rows.length)st.push({...s,rows,err:err.map((e,m)=>n[m]?e/n[m]:null)})}
 return st}
function weights(st,lat,lon,skip){
 return MODELS.map((M,m)=>{let a=.35*.7,b=.7;for(const s of st)if(s!==skip&&s.err[m]!=null){const k=Math.exp(-((km(lat,lon,s.lat,s.lon)/120)**2));a+=k*s.err[m];b+=k}return a/b})}
// yhdistää mallit; sk = mallien paikallinen virhe, lead = tuntia havainnoista
function mix(vals,sk,lead){
 const f=Math.exp(-Math.max(lead,0)/9),c=[0,0,0,0],s=[0,0,0,0],w=[];
 vals.forEach((x,m)=>{w[m]=x[0]==null?0:MODELS[m].p*Math.exp(-(sk[m]-.35)*f/.15);for(let v=0;v<4;v++)if(x[v]!=null){c[v]+=w[m]*x[v];s[v]+=w[m]}});
 const r=c.map((x,v)=>s[v]?x/s[v]:null);if(r[0]==null)return null;
 return{T:r[0],l:r[1]||0,m:r[2]||0,h:r[3]||0,w,vals}}
// sovittaa kerrokset kokonaispilvisyyteen niin, että satunnaispeitto täsmää
function fit(r,T){T=clamp(T,0,1);const t=Math.min(T,.995),c=1-(1-r.l)*(1-r.m)*(1-r.h);
 if(t<.005){r.l=r.m=r.h=0}else if(c<.02){r.l=t;r.m=r.h=0}
 else{const k=Math.log(1-t)/Math.log(1-Math.min(c,.995)),g=x=>1-Math.pow(1-Math.min(x,.995),k);r.l=g(r.l);r.m=g(r.m);r.h=g(r.h)}r.T=T;return r}
function residuals(st,skip){return st.filter(s=>s!==skip&&s.res!=null)}
const corr=(rs,lat,lon)=>{let a=0,b=.5;for(const s of rs){const k=Math.exp(-((km(lat,lon,s.lat,s.lon)/45)**2));a+=k*s.res;b+=k}return a/b};
const agree=(r)=>{const side=r.T>=.5;let a=0,b=0,n=0,all=0;r.w.forEach((w,m)=>{if(!w)return;const s=(r.vals[m][0]>=.5)===side;b+=w;all++;if(s){a+=w;n++}});return{a:b?a/b:0,n,all}};
let first=true,ST=[],RS=[],lastObsH=PAST;
function blendAt(loc,lat,lon,h,sk){ // h indeksinä mukaan lukien menneet tunnit
 const r=mix(MODELS.map((_,m)=>modelAt(loc,m,h)),sk,h-lastObsH);if(!r)return null;
 fit(r,r.T+corr(RS,lat,lon)*Math.exp(-Math.max(h-lastObsH,0)/2.5));const g=agree(r);r.a=g.a;r.n=g.n;r.all=g.all;return r}
function rebuild(geo){
 if(!D)return;
 for(const p of D.pts){p.x=px(p.lon);p.y=py(p.lat)}
 tri=Delaunator.from(D.pts,p=>p.x,p=>p.y);
 ST=stationStats();lastObsH=ST.length?Math.max(...ST.map(s=>s.rows[0].h)):PAST;
 const resOf=(s,skip)=>{const sk=weights(ST,s.lat,s.lon,skip),q=s.rows[0],r=mix(q.v,sk,0);if(!r)return null;const lo=Math.min(r.T,1-(1-r.l)*(1-r.m));return{g:gap(q.o,lo,r.T),r,o:q.o}};
 for(const s of ST)s.res=resOf(s)?.g??null;
 RS=residuals(ST);
 // tarkistus: jokainen asema ennustetaan ilman sen omaa havaintoa
 let hit=0,n=0;for(const s of ST){const x=resOf(s,s);if(!x)continue;const T=x.r.T+corr(residuals(ST,s),s.lat,s.lon),lo=Math.min(T,1-(1-x.r.l)*(1-x.r.m));n++;if(Math.abs(gap(x.o,lo,T))<=.25)hit++}
 VER={n,hit,m:MODELS.map((M,m)=>{let a=0,b=0;for(const s of ST){const q=s.rows[0],x=q.v[m];if(x[0]==null)continue;const hs=q.v.filter(z=>z[3]!=null).map(z=>z[3]),hi=hs.length?hs.reduce((p,c)=>p+c)/hs.length:0;
  const lo=x[1]!=null&&x[2]!=null?Math.min(x[0],1-(1-x[1])*(1-x[2])):x[0]*(1-hi);b++;if(Math.abs(gap(q.o,lo,x[0]))<=.25)a++}return{n:M.n,hit:a,all:b}})};
 // kentät
 const N=D.pts.length;F=Array.from({length:HOURS},()=>({T:new Float32Array(N),l:new Float32Array(N),m:new Float32Array(N),h:new Float32Array(N),a:new Float32Array(N)}));
 D.pts.forEach((p,i)=>{const sk=weights(ST,p.lat,p.lon),loc=[[i,1]];let last=null;for(let h=0;h<HOURS;h++){const r=blendAt(loc,p.lat,p.lon,h+PAST,sk)||last;if(!r)continue;last=r;const f=F[h];f.T[i]=r.T;f.l[i]=r.l;f.m[i]=r.m;f.h[i]=r.h;f.a[i]=r.a}});
 for(const p of PLACES){p.loc=locate(p.lat,p.lon);p.locN=locate(Math.min(p.lat+.32,71.2),p.lon);p.tl=null}
 if(geo||!RX)raster();
 if(first){first=false;const b=PLACES.find(q=>q.n===$('base').value);if(darkF(sunEl(msAt(0),b.lat,b.lon))>=.05){span='hour';$('span').value=span}}
 paint();drawStations();ui()}
const sample=(loc,h)=>{const f=F[h],o={T:0,l:0,m:0,h:0,a:0};for(const[i,k]of loc)for(const q in o)o[q]+=f[q][i]*k;return o};
const vis=s=>(1-s.l)*(1-s.m)*(1-.5*s.h);
const msAt=h=>(D.t0+h*3600)*1000;
const score=(p,h)=>{const s=sample(p.loc,h),v=.7*vis(s)+.3*vis(sample(p.locN,h)),d=darkF(sunEl(msAt(h),p.lat,p.lon));return{s,v:v*d,dark:d,rank:v*d*(.75+.25*s.a)}};
/* ---------- karttakuva ---------- */
const S=2,cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const cx=cv.getContext('2d');
const lo=document.createElement('canvas');lo.width=W;lo.height=H;const lx=lo.getContext('2d'),img=lx.createImageData(W,H),mask=document.createElement('canvas');mask.width=W*S;mask.height=H*S;
let RX=null;
function drawMask(){const m=mask.getContext('2d');m.clearRect(0,0,mask.width,mask.height);m.fillStyle='#fff';
 for(const k in GEO)if(on[k]){m.beginPath();for(const r of GEO[k]){for(let i=0;i<r.length;i+=2)m[i?'lineTo':'moveTo'](px(r[i])*S,py(r[i+1])*S);m.closePath()}m.fill('evenodd')}}
function raster(){ // jokaiselle kuvapisteelle kolme lähdepistettä ja painot
 const m=document.createElement('canvas');m.width=W;m.height=H;const c=m.getContext('2d');c.fillStyle=c.strokeStyle='#fff';c.lineWidth=5;c.lineJoin='round';
 for(const k in GEO){c.beginPath();for(const r of GEO[k]){for(let i=0;i<r.length;i+=2)c[i?'lineTo':'moveTo'](px(r[i]),py(r[i+1]));c.closePath()}c.fill('evenodd');c.stroke()}
 const a=c.getImageData(0,0,W,H).data,idx=new Int32Array(W*H).fill(-1),p=D.pts,T=tri.triangles,TI=new Int32Array(W*H).fill(-1);
 for(let k=0;k<T.length;k+=3){const A=p[T[k]],C=p[T[k+1]],E=p[T[k+2]],x0=Math.max(0,Math.floor(Math.min(A.x,C.x,E.x))),x1=Math.min(W-1,Math.ceil(Math.max(A.x,C.x,E.x))),y0=Math.max(0,Math.floor(Math.min(A.y,C.y,E.y))),y1=Math.min(H-1,Math.ceil(Math.max(A.y,C.y,E.y))),d=(C.y-E.y)*(A.x-E.x)+(E.x-C.x)*(A.y-E.y);if(!d)continue;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((C.y-E.y)*(x-E.x)+(E.x-C.x)*(y-E.y))/d,v=((E.y-A.y)*(x-E.x)+(A.x-E.x)*(y-E.y))/d;if(u>=-1e-4&&v>=-1e-4&&u+v<=1.0001)TI[y*W+x]=k}}
 let n=0;for(let i=0;i<W*H;i++)if(a[i*4+3]>0)idx[i]=n++;
 const I=new Uint16Array(n*3),K=new Float32Array(n*3),pos=new Uint32Array(n);
 for(let i=0;i<W*H;i++){const q=idx[i];if(q<0)continue;pos[q]=i;const x=i%W,y=i/W|0,k=TI[i];
  if(k>=0){const A=p[T[k]],C=p[T[k+1]],E=p[T[k+2]],d=(C.y-E.y)*(A.x-E.x)+(E.x-C.x)*(A.y-E.y),u=((C.y-E.y)*(x-E.x)+(E.x-C.x)*(y-E.y))/d,v=((E.y-A.y)*(x-E.x)+(A.x-E.x)*(y-E.y))/d;I[q*3]=T[k];I[q*3+1]=T[k+1];I[q*3+2]=T[k+2];K[q*3]=u;K[q*3+1]=v;K[q*3+2]=1-u-v}
  else{let b=0,bd=1e9;for(let j=0;j<p.length;j++){const e=(p[j].x-x)**2+(p[j].y-y)**2;if(e<bd){bd=e;b=j}}I[q*3]=I[q*3+1]=I[q*3+2]=b;K[q*3]=1}}
 RX={n,I,K,pos}}
const kind=(T,l,m,h)=>T<.2?'clear':T<.4?'near':l>=.4?'low':m>=.4?'mid':l>=m&&l>=h?'low':m>=h?'mid':'high';
function paint(){
 if(!F||!RX||mode!=='cloud')return;
 const h0=Math.floor(shown),h1=Math.min(h0+1,48),g=shown-h0,A=F[h0],Bf=F[h1],N=D.pts.length,b={};
 for(const k of['T','l','m','h','a']){const o=b[k]=new Float32Array(N),u=A[k],v=Bf[k];for(let i=0;i<N;i++)o[i]=u[i]+(v[i]-u[i])*g}
 const{n,I,K,pos}=RX,d=img.data;d.fill(0);
 for(let q=0,z=0;q<n;q++,z+=3){const i=I[z],j=I[z+1],k=I[z+2],u=K[z],v=K[z+1],w=K[z+2],
  T=b.T[i]*u+b.T[j]*v+b.T[k]*w,l=b.l[i]*u+b.l[j]*v+b.l[k]*w,m=b.m[i]*u+b.m[j]*v+b.m[k]*w,h=b.h[i]*u+b.h[j]*v+b.h[k]*w,a=b.a[i]*u+b.a[j]*v+b.a[k]*w,
  c=COL[kind(T,l,m,h)],o=pos[q]*4,x=pos[q]%W,y=pos[q]/W|0,hatch=extra&&a<.65&&(x+y)%7<2;
  d[o]=hatch?16:c[0];d[o+1]=hatch?23:c[1];d[o+2]=hatch?28:c[2];d[o+3]=(T<.4?185:150+70*T)*clamp((a-.4)/.4,.5,1)}
 lx.putImageData(img,0,0);
 cx.globalCompositeOperation='copy';cx.imageSmoothingEnabled=true;cx.drawImage(lo,0,0,W*S,H*S);cx.globalCompositeOperation='destination-in';cx.drawImage(mask,0,0);cx.globalCompositeOperation='source-over'}
/* ---------- kartta ---------- */
const map=L.map('map',{zoomControl:false,minZoom:3.25,maxZoom:12,maxBounds:[[61,0],[74.5,44]],zoomSnap:.25,attributionControl:true});
map.attributionControl.setPrefix(false);L.control.zoom({position:'topright',zoomInTitle:'Lähennä',zoomOutTitle:'Loitonna'}).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{className:'base',maxZoom:12,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://open-meteo.com/">Open-Meteo</a>',referrerPolicy:'strict-origin-when-cross-origin'}).addTo(map);
const CanvasLayer=L.ImageOverlay.extend({_initImage(){this._image=cv;cv.classList.add('leaflet-image-layer');if(this._zoomAnimated)cv.classList.add('leaflet-zoom-animated');cv.onselectstart=cv.onmousemove=()=>false}});
const cloud=new CanvasLayer('',[[B.s,B.w],[B.n,B.e]],{opacity:.78}).addTo(map);
const sat=L.tileLayer.wms('https://view.eumetsat.int/geoserver/wms',{layers:'mtg_fd:ir105_hrfi',format:'image/png',transparent:true,version:'1.1.1',opacity:.85,attribution:'© EUMETSAT'});
const rings=[];for(const k in GEO)rings.push(L.polygon(GEO[k].map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i+1],r[i]]);return o}),{color:'#eef0ea',weight:.8,opacity:.45,fill:false,interactive:false}).addTo(map));
const stG=L.layerGroup().addTo(map),labG=L.layerGroup().addTo(map);let pin=null;
const main=new Set(['Rovaniemi','Oulu','Kiruna','Tromssa','Ivalo','Bodø','Uumaja']),big=new Set(['Rovaniemi','Kiruna','Tromssa','Ivalo','Alta','Luleå','Bodø','Sodankylä','Kirkkoniemi','Kilpisjärvi','Oulu','Kajaani','Uumaja','Namsos']);
function labels(){labG.clearLayers();const z=map.getZoom();for(const p of PLACES)if(on[p.r]&&(big.has(p.n)&&(z>=4.5||z>=3.5&&main.has(p.n))||z>=7.25))L.circleMarker([p.lat,p.lon],{radius:2.5,color:'#fff',weight:0,fillOpacity:1,fillColor:'#fff',interactive:false}).bindTooltip(p.n,{permanent:true,direction:'right',className:'lab',offset:[2,0]}).addTo(labG)}
function drawStations(){stG.clearLayers();if(mode==='cloud'&&(!extra||Math.round(shown)>0))return;
 for(const s of OBS){const r=regionOf(s.lat,s.lon);if(r&&!on[r])continue;const v=s.o[0][1],c=v<=.25?'#35c78f':v<=.65?'#c9ccc6':'#59646b';
  L.marker([s.lat,s.lon],{icon:L.divIcon({className:'',iconSize:[11,11],html:`<div style="width:11px;height:11px;background:${c};border:2px solid #fff"></div>`}),keyboard:false}).bindTooltip(`${esc(s.n)}: havainto klo ${clock(s.o[0][0]*1000)}, pilveä ${Math.round(v*100)} %`).addTo(stG)}}
const fitAll=()=>{const b=L.latLngBounds([]);rings.forEach((r,i)=>{if(on[Object.keys(GEO)[i]])b.extend(r.getBounds())});map.fitBounds(b,{paddingTopLeft:[4,4],paddingBottomRight:[4,innerWidth<900?26:4]})};
map.on('zoomend',()=>{labels();fineBtn()});map.on('moveend',()=>fineBtn());
map.on('click',e=>{if(!D)return;let b=null,bd=26;for(const p of PLACES)if(on[p.r]){const q=map.latLngToContainerPoint([p.lat,p.lon]).distanceTo(e.containerPoint);if(q<bd){bd=q;b=p}}
 const{lat,lng}=e.latlng;if(!b){if(!regionOf(lat,lng))return;b={n:'Valittu kohta',lat,lon:lng,r:regionOf(lat,lng)};b.loc=locate(lat,lng);b.locN=locate(Math.min(lat+.32,71.2),lng)}pick(b)});
/* tarkennus */
let fineN=0;
const fineBtn=()=>{$('fine').hidden=!(D&&!D.partial&&mode==='cloud'&&map.getZoom()>=7.5&&finePts().length>5)};
function finePts(){const b=map.getBounds(),o=[],step=Math.max((b.getNorth()-b.getSouth())/7,.05),sl=Math.max((b.getEast()-b.getWest())/7,.12);
 for(let a=b.getSouth()+step/2;a<b.getNorth();a+=step)for(let l=b.getWest()+sl/2;l<b.getEast();l+=sl)if(regionOf(a,l)&&D.pts.every(p=>km(a,l,p.lat,p.lon)>step*111*.45))o.push({lat:+a.toFixed(3),lon:+l.toFixed(3)});return o}
$('fine').onclick=async()=>{if(busy||!D)return;busy=true;$('fine').hidden=true;const add=finePts(),d=D;try{say('Tarkennetaan aluetta',.1);const raw=await fetchModels(add,d.t0,p=>say('Tarkennetaan aluetta',p));
  const u=new Uint8Array(d.raw.length+raw.length);u.set(d.raw);u.set(raw,d.raw.length);D={...d,pts:[...d.pts,...add],raw:u};if(D.pts.length<420)store();say('');rebuild(true);if(sel)pick(sel,true)}catch(e){console.warn(e);say('Tarkennus ei onnistunut. Kokeile hetken päästä uudelleen.')}finally{busy=false;fineBtn()}};
/* ---------- käyttöliittymä ---------- */
const fmt=o=>new Intl.DateTimeFormat('fi-FI',{timeZone:'Europe/Helsinki',...o}),fC=fmt({hour:'2-digit',minute:'2-digit'}),fD=fmt({weekday:'short',day:'numeric',month:'numeric'}),fW=fmt({weekday:'short'});
const clock=ms=>fC.format(ms), pct=x=>Math.round(x*100)+' %';
const rgb=k=>`rgb(${COL[k]})`;
$('legend').innerHTML=[['clear','Selkeä','pilveä alle 40 %'],['high','Yläpilvi','yli 8 km'],['mid','Keskipilvi','3–8 km'],['low','Alapilvi','alle 3 km']].map(([k,n,x])=>`<li style="border-color:${rgb(k)}">${n}<small>${x}</small></li>`).join('');
let raf=0;
function setT(h,now){cur=h;$('t').value=Math.round(h);cancelAnimationFrame(raf);const a=shown,t=performance.now(),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(now||still){shown=h;paint();drawStations();ui();return}
 const f=n=>{const k=clamp((n-t)/260,0,1);shown=a+(h-a)*(1-(1-k)**2);paint();if(k<1)raf=requestAnimationFrame(f);else{shown=h;drawStations()}};raf=requestAnimationFrame(f);ui()}
$('t').oninput=e=>{stop();setT(+e.target.value)};
const stop=()=>{playing=false;$('play').textContent='Toista'};
$('play').onclick=()=>{if(playing){stop();setT(Math.round(shown));return}if(!F)return;if(mode!=='cloud')setMode('cloud');playing=true;$('play').textContent='Pysäytä';cancelAnimationFrame(raf);if(cur>=48){shown=cur=0}let last=performance.now(),was=-1;stG.clearLayers();
 const f=n=>{if(!playing)return;shown=Math.min(shown+Math.min(n-last,100)/650,48);last=n;paint();const r=Math.round(shown);if(r!==was){was=cur=r;$('t').value=r;ui()}if(shown>=48)stop();else requestAnimationFrame(f)};requestAnimationFrame(f)};
const press=(g,a,v)=>{for(const b of $(g).children)b.setAttribute('aria-pressed',b.dataset[a]===v)};
function setMode(m){mode=m;press('modes','m',m);if(m==='sat'){stop();map.removeLayer(cloud);sat.setParams({_t:Math.floor(Date.now()/6e5)});sat.addTo(map)}else{map.removeLayer(sat);cloud.addTo(map);paint()}
 $('legend').hidden=m==='sat';say(m==='sat'?'Vaalea on korkeaa pilveä. Matala pilvi erottuu huonosti, katso myös asemien neliöt.':'');drawStations();fineBtn()}
$('modes').onclick=e=>{const m=e.target.dataset.m;if(m)setMode(m)};
$('regions').onclick=e=>{const r=e.target.dataset.r;if(!r)return;const n=Object.values(on).filter(Boolean).length;if(on[r]&&n===3){for(const k in on)on[k]=k===r}else if(on[r]&&n===1){for(const k in on)on[k]=true}else on[r]=!on[r];
 regs();fitAll();ui();savePrefs()};
function regs(){for(const b of $('regions').children)b.setAttribute('aria-pressed',on[b.dataset.r]);drawMask();paint();labels();drawStations()}
$('span').onchange=e=>{span=e.target.value;list()};
$('extra').onchange=e=>{extra=e.target.checked;if(mode!=='cloud')setMode('cloud');paint();drawStations()};
$('views').onclick=e=>{const v=e.target.dataset.v;if(!v)return;press('views','v',v);for(const x of document.querySelectorAll('[data-view]'))x.hidden=x.dataset.view!==v;document.querySelector('main').scrollTop=0};
const base=$('base');base.innerHTML=[['fi','Suomi'],['se','Ruotsi'],['no','Norja']].map(([r,n])=>`<optgroup label="${n}">${PLACES.filter(p=>p.r===r).map(p=>`<option>${p.n}</option>`).join('')}</optgroup>`).join('');
base.value=PLACES.some(p=>p.n===prefs.base)?prefs.base:'Rovaniemi';if(prefs.rad)$('rad').value=prefs.rad;if(!$('rad').value)$('rad').value='200';
base.onchange=$('rad').onchange=()=>{list();savePrefs()};
// seuraavan yön tunnit: ensimmäinen yhtenäinen jakso klo 17–06
const nightH=()=>{const o=[];for(let h=0;h<HOURS;h++){const c=+clock(msAt(h)).slice(0,2),n=c>=17||c<6;if(n)o.push(h);else if(o.length)break}return o};
function list(){
 if(!F)return;const h=Math.round(cur),b=PLACES.find(p=>p.n===base.value),R=+$('rad').value,N=nightH();
 let l=PLACES.filter(p=>on[p.r]).map(p=>({p,d:km(b.lat,b.lon,p.lat,p.lon)})).filter(x=>!R||x.d<=R);
 for(const x of l){if(span==='hour')Object.assign(x,score(x.p,h),{h});else{x.rank=-1;for(const q of N){if(!N.includes(q+1)&&N.length>1)continue;const a=score(x.p,q),c=N.length>1?score(x.p,q+1):a,r=(a.rank+c.rank)/2;if(r>x.rank)Object.assign(x,a,{h:q,rank:r,v:(a.v+c.v)/2})}}}
 l=l.sort((a,c)=>c.rank-a.rank).slice(0,6);
 const top=l[0],lit=span==='hour'&&l.length&&l.every(x=>x.dark<.05);
 $('besth').textContent=!l.length||lit||top.v<.35?'Ei hyvää paikkaa':`Paras paikka: ${top.p.n}`;
 $('list').innerHTML=l.map((x,i)=>{const k=kind(x.s.T,x.s.l,x.s.m,x.s.h);return`<li><button data-i="${i}"><u style="background:${rgb(k)}"></u><b>${x.p.n}</b><em>${pct(x.v)}</em><span>${span==='night'?`klo ${clock(msAt(x.h)).slice(0,2)}–${clock(msAt(Math.min(x.h+2,48))).slice(0,2)}, `:''}${NAMES[k]}${x.s.a<.65?', epävarma':''}</span><span>${Math.round(x.d)} km</span></button></li>`}).join('');
 for(const e of $('list').querySelectorAll('button'))e.onclick=()=>{const x=l[e.dataset.i];if(x.h!==Math.round(cur)){stop();setT(x.h)}pick(x.p);map.setView([x.p.lat,x.p.lon],Math.max(map.getZoom(),7.5))};
 $('note').textContent=!l.length?'Säteellä ei ole paikkoja valituilla alueilla. Suurenna sädettä.':lit?'Tähän aikaan on liian valoisaa. Siirrä aikaa iltaan tai valitse ensi yö.':top.v<.35?'Mikään paikka ei näytä nyt hyvältä. Kokeile toista aikaa tai laajempaa aluetta.':'Prosentti kertoo, kuinka suuri osa taivaasta on vapaana. Matka on linnuntietä.'}
const kpAt=ms=>{if(!AUR.kp)return null;const s=ms/1000;let r=null;for(const[t,v]of AUR.kp)if(t<=s&&s<t+10800)r=v;return r};
const fi=(x,d=1)=>x.toLocaleString('fi-FI',{maximumFractionDigits:d});
function drawAur(){
 const p=PLACES.find(q=>q.n===base.value),ms=D?msAt(Math.round(cur)):Date.now(),k=kpAt(ms);
 $('aur').innerHTML=[[k==null?'–':fi(k),'Kp klo '+clock(ms)],[AUR.bz==null?'–':fi(AUR.bz)+' nT','Bz nyt'],[AUR.v==null?'–':fi(AUR.v,0)+' km/s','aurinkotuuli nyt']].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
 // revontuliovaalin eteläreuna NOAA:n Kp-taulukon mukaan, magneettinen leveys täällä noin maantieteellinen − 3°
 let t='Kp-ennustetta ei ole tälle ajalle.';
 if(k!=null){const d=p.lat-3-(66.5-2.05*k);t=d>=0?'Revontulia voi näkyä korkealla taivaalla.':d>-4?'Revontulet jäävät todennäköisesti matalalle pohjoiseen.':'Revontulet ovat epätodennäköisiä.';const e=sunEl(ms,p.lat,p.lon);if(e>-6)t+=' Tähän aikaan on kuitenkin liian valoisaa.';else if(e>-12)t+=' Taivas on vielä hämärä.'}
 if(AUR.bz!=null&&AUR.bz<=-5)t+=' Bz on selvästi miinuksella, mikä vahvistaa revontulia lähituntien aikana.';
 $('aurh').textContent=`Revontulet, ${p.n} klo ${clock(ms)}`;$('aurt').textContent=t}
function drawVer(){
 if(!VER||!VER.n){$('ver').innerHTML='<p class="dim">Sääasemien havaintoja ei saatu, joten kaikki mallit ovat lähtöpainoillaan.</p>';return}
 const r=VER.m.filter(x=>x.all).map(x=>({...x,q:x.hit/x.all})).sort((a,b)=>b.q-a.q),row=(n,q,me)=>`<span${me?' class="me"':''}>${n}</span><span class="tr"><i style="width:${q*100}%"></i></span><span>${pct(q)}</span>`;
 $('ver').innerHTML=`<p class="dim">Osuus asemista, joilla pilvisyys oli oikein 25 prosenttiyksikön tarkkuudella. Vertailussa ${VER.n} asemaa.</p><div class="models">${row('Oma ennuste',VER.hit/VER.n,1)}${r.map(x=>row(x.n,x.q)).join('')}</div><p class="dim">Säämallit haettu klo ${clock(D.saved)}.</p>${OBS.src&&!(OBS.src.fmi&&OBS.src.smhi)?`<p class="dim">${OBS.src.fmi?'Ruotsin':'Suomen'} havainnot puuttuvat nyt.</p>`:''}`}
function drawStrip(){
 const c=$('strip'),w=c.clientWidth,h=36,r=devicePixelRatio||1;if(!w)return;c.width=w*r;c.height=h*r;const g=c.getContext('2d');g.scale(r,r);
 const l=PLACES.filter(p=>on[p.r]),x=i=>2+(w-4)*i/48,b=(w-4)/48;
 for(let i=0;i<48;i++){const d=l.reduce((a,p)=>a+darkF(sunEl(msAt(i)+18e5,p.lat,p.lon)),0)/l.length,m=(u,v)=>Math.round(u+(v-u)*d);g.fillStyle=`rgb(${m(122,10)},${m(144,15)},${m(154,20)})`;g.fillRect(x(i),4,b+.6,12)}
 g.font='13px "Alegreya Sans",Optima,sans-serif';g.textAlign='center';
 for(let i=0;i<HOURS;i++){const t=clock(msAt(i)).slice(0,2);if(+t%6||i<2||i>46)continue;g.fillStyle=t==='00'?'#eef0ea':'#a9b6bb';g.fillText(t==='00'?fW.format(msAt(i)):t,x(i),31)}}
function pick(p,quiet){sel=p;p.loc=locate(p.lat,p.lon);p.locN=locate(Math.min(p.lat+.32,71.2),p.lon);if(pin)pin.remove();$('home').hidden=true;pin=L.marker([p.lat,p.lon],{icon:L.divIcon({className:'pin'}),interactive:false,zIndexOffset:900}).addTo(map);spot();drawAur();if(!quiet)document.querySelector('main').scrollTop=0}
function spot(){
 const e=$('spot');e.hidden=!sel||!F;if(e.hidden)return;const p=sel,h=Math.round(cur),x=score(p,h),r=blendAt(p.loc,p.lat,p.lon,h+PAST,weights(ST,p.lat,p.lon)),s=x.s;
 let bh=0,bv=-1;for(let i=0;i<HOURS;i++){const v=score(p,i).v;if(v>bv+.005){bv=v;bh=i}}
 let near=null,nd=60;for(const o of OBS){const d=km(p.lat,p.lon,o.lat,o.lon);if(d<nd){nd=d;near=o}}
 e.innerHTML=`<div class="sh"><h2>${esc(p.n)}</h2><button id="cl">Takaisin</button></div>
<p>Klo ${clock(msAt(h))} ${x.dark<.05?'on liian valoisaa revontulille.':`taivaasta on vapaana <b>${pct(x.v)}</b>${s.a<.65?', mutta mallit ovat eri mieltä':''}.`}</p>
<canvas id="sky" role="img" aria-label="Alapilvi ${pct(s.l)}, keskipilvi ${pct(s.m)}, yläpilvi ${pct(s.h)}"></canvas>
<p>${bv>.3?`Paras hetki on ${fW.format(msAt(bh))} klo ${clock(msAt(bh))}, näkyvissä ${pct(bv)}.`:'Seuraavan kahden vuorokauden aikana ei ole selvästi hyvää hetkeä.'}${near?` Lähin havainto (${esc(near.n)}) klo ${clock(near.o[0][0]*1000)}: pilveä ${pct(near.o[0][1])}.`:''}</p>
<a class="go" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(4)},${p.lon.toFixed(4)}">Ajoreitti</a>
<details style="margin-top:16px"><summary>Pilvisyys malleittain</summary><div class="models">${r?`<span class="me">Oma ennuste</span><span class="tr"><i style="width:${r.T*100}%"></i></span><span>${pct(r.T)}</span>`+MODELS.map((m,i)=>r.vals[i][0]==null?'':`<span>${m.n}</span><span class="tr"><i style="width:${r.vals[i][0]*100}%"></i></span><span>${pct(r.vals[i][0])}</span>`).join(''):''}</div></details>`;
 $('cl').onclick=()=>{sel=null;pin?.remove();$('home').hidden=false;spot()};
 // taivaan poikkileikkaus: korkeus pystyssä, 48 tuntia vaakana
 const c=$('sky'),w=c.clientWidth,H2=150,q=devicePixelRatio||1;c.width=w*q;c.height=H2*q;const g=c.getContext('2d');g.scale(q,q);const L0=52,bw=(w-L0)/HOURS,yk=k=>126-k*10;
 for(let i=0;i<HOURS;i++){const z=sample(p.loc,i),d=darkF(sunEl(msAt(i),p.lat,p.lon)),X=L0+i*bw;g.fillStyle=d>.5?'#0a0f13':'#3b4b56';g.fillRect(X,0,bw+.6,126);
  for(const[k,a,b]of[['l',0,3],['m',3,8],['h',8,12]]){g.globalAlpha=clamp(z[k],0,1);g.fillStyle=rgb({l:'low',m:'mid',h:'high'}[k]);g.fillRect(X,yk(b)+1,bw+.6,(b-a)*10-2)}g.globalAlpha=1;
  if(z.T<.2){g.fillStyle=rgb('clear');g.fillRect(X,123,bw+.6,3)}}
 g.fillStyle='#a9b6bb';g.font='14px "Alegreya Sans",Optima,sans-serif';for(const k of[3,8])g.fillText(k+' km',4,yk(k)+5);g.fillText('0 km',4,126);g.fillText('12 km',4,14);
 for(let i=0;i<HOURS;i++){const t=clock(msAt(i));if(/^(00|06|12|18)/.test(t)&&L0+i*bw<w-16)g.fillText(+t.slice(0,2),L0+i*bw-3,144)}
 g.fillStyle='#fff';g.fillRect(L0+h*bw+bw/2-1,0,2,126)}
function ui(){if(!F)return;const h=Math.round(cur),ms=msAt(h);$('when').innerHTML=`<span>${h===0?'Nyt, ':''}${fD.format(ms)} klo ${clock(ms)}</span>`;list();drawAur();drawVer();drawStrip();spot();fineBtn()}
/* ---------- käynnistys ---------- */
regs();fitAll();labels();load();
new ResizeObserver(()=>{map.invalidateSize();if(F){drawStrip();spot()}}).observe($('mapbox'));
document.fonts?.ready.then(()=>{if(F){drawStrip();spot()}});
const again=()=>{if(document.visibilityState!=='visible'||playing||!D)return;if(D.partial||Date.now()-D.saved>TTL)load()};
document.addEventListener('visibilitychange',again);setInterval(again,6e4);addEventListener('online',()=>load());
}
