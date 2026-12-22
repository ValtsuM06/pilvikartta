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
let DEP=0,OV=null,GW=null,DR={};
let D=null;      // {t0,saved,pts:[{lat,lon}],raw:Uint8Array[pt][model][var][time]}
let OBS=[],AUR={},F=null,VER=null,tri=null;
let cur=0,shown=0,mode='cloud',extra=false,sel=null,playing=false,busy=false;
const on={fi:true,se:true,no:true};
let prefs={};try{prefs=JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){}
const savePrefs=()=>{try{localStorage.setItem(PKEY,JSON.stringify({on,base:$('base').value,drv:$('drv').value,dep:DEP}))}catch(e){}};
if(prefs.on)for(const k in on)on[k]=prefs.on[k]!==false;
if(!on.fi&&!on.se&&!on.no)on.fi=true;
let sayT=0;const hint=t=>{say(t);sayT=setTimeout(()=>say(''),6000)};
const say=(t,p,retry)=>{clearTimeout(sayT);const m=$('msg');m.hidden=!t;if(!t)return;m.firstElementChild.textContent=t;$('bar').hidden=p==null;$('bar').firstElementChild.style.width=(p||0)*100+'%';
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
 const u='https://services.swpc.noaa.gov/';
 const[k,m,s,g]=await Promise.allSettled([get(u+'products/noaa-planetary-k-index-forecast.json'),get(u+'products/summary/solar-wind-mag-field.json'),get(u+'products/summary/solar-wind-speed.json'),get(u+'text/aurora-nowcast-hemi-power.txt','text')]);
 const a={};
 if(k.status==='fulfilled'&&Array.isArray(k.value))a.kp=k.value.map(x=>Array.isArray(x)?[x[0],x[1]]:[x.time_tag,x.kp]).map(([t,v])=>[Date.parse(String(t).replace(' ','T').replace(/Z?$/,'Z'))/1000,parseFloat(v)]).filter(x=>isFinite(x[0])&&isFinite(x[1]));
 const f=x=>x.status==='fulfilled'?(Array.isArray(x.value)?x.value[0]:x.value)||{}:{};
 const n=v=>v==null||!isFinite(+v)?null:+v;a.bz=n(f(m).bz_gsm);a.v=n(f(s).proton_speed);
 GW=null;if(g.status==='fulfilled'){const l=g.value.trim().split('\n').filter(x=>/^\d{4}-/.test(x)).pop();if(l)GW=n(l.trim().split(/\s+/)[2])}
 return a}
async function fetchOvation(){
 const j=await get('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json'),g=new Float32Array(360*181);
 for(const[o,a,v]of j.coordinates)if(isFinite(o)&&isFinite(a)&&isFinite(v))g[(a+90)*360+((o%360)+360)%360]=v;
 OV={g,t:Date.parse(j['Forecast Time'])}}
let ovAt=0;
async function loadAurora(){
 ovAt=Date.now();
 await Promise.allSettled([fetchAurora().then(a=>{AUR=a}),fetchOvation()]);
 drawAur();if(mode==='aur')paintAur();drawStations();if(F)list()}
// ajoajat lähtöpaikasta, tallennetaan puhelimeen; ilman verkkoa arvio linnuntiestä
try{DR=JSON.parse(localStorage.getItem('pilvikartta-ajo'))||{}}catch(e){}
const drive=(b,p)=>{const r=DR[b.n]&&DR[b.n][p.n];if(b===p)return{h:0,km:0,ok:true};if(r)return{h:r[0]/60,km:r[1],ok:true};const d=km(b.lat,b.lon,p.lat,p.lon)*1.33;return{h:d/72,km:d,ok:false}};
async function loadDrive(){
 const b=PLACES.find(p=>p.n===$('base').value);if(DR[b.n])return;
 const l=PLACES.filter(p=>p!==b).sort((x,y)=>km(b.lat,b.lon,x.lat,x.lon)-km(b.lat,b.lon,y.lat,y.lon)).slice(0,98);
 try{const j=await get('https://router.project-osrm.org/table/v1/driving/'+[b,...l].map(p=>p.lon+','+p.lat).join(';')+'?sources=0&annotations=duration,distance'),o={};
  l.forEach((p,i)=>{const t=j.durations[0][i+1],d=j.distances[0][i+1];if(t!=null&&d!=null)o[p.n]=[Math.round(t/60),Math.round(d/1000)]});DR[b.n]=o;try{localStorage.setItem('pilvikartta-ajo',JSON.stringify(DR))}catch(e){}
  if(F)list()}catch(e){console.warn(e)}}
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
  if(!D){const c=restore();if(c){D=c;cur=shown=nowH();$('t').value=cur;rebuild(true)}}
  const fresh=D&&!D.partial&&D.t0===hourNow()&&Date.now()-D.saved<TTL;
  if(!D)say('Haetaan havaintoja sääasemilta',.05);
  const ap=loadAurora();loadDrive();
  OBS=await fetchObs();
  if(D)rebuild();
  if(!fresh||force){
   const t0=hourNow(),pts=choosePts();say('Haetaan kahdeksan säämallia',.1);
   const raw=await fetchModels(pts,t0,p=>say('Haetaan kahdeksan säämallia',.1+.9*p),D&&!D.partial?null:(q,u)=>{D={t0,saved:Date.now(),pts:q,raw:u,partial:true};cur=shown=nowH();$('t').value=cur;rebuild(true)});
   const was=D&&isNow(cur),keep=shown+(D?D.t0:t0)/3600;D={t0,saved:Date.now(),pts,raw};store();rebuild(true);setT(was||!shown?nowH():clamp(half(keep-t0/3600),0,48),true)}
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
let ST=[],RS=[],lastObsH=PAST;
function blendAt(loc,lat,lon,h,sk){ // h indeksinä mukaan lukien menneet tunnit
 const r=mix(MODELS.map((_,m)=>modelAt(loc,m,h)),sk,h-lastObsH);if(!r)return null;
 fit(r,r.T+corr(RS,lat,lon)*Math.exp(-Math.max(h-lastObsH,0)/2.5));const g=agree(r);r.a=g.a;r.n=g.n;r.all=g.all;return r}
function blendT(loc,lat,lon,h,sk){const a=Math.floor(h),g=h-a,r=blendAt(loc,lat,lon,a,sk);if(!g||!r)return r;const z=blendAt(loc,lat,lon,a+1,sk);if(!z)return r;r.T+=(z.T-r.T)*g;r.vals=r.vals.map((v,m)=>v[0]==null?v:z.vals[m][0]==null?v:[v[0]+(z.vals[m][0]-v[0])*g]);return r}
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
 if(mode==='sat'){satRange();if(si>12)showSat(si);else satInfo()}
 paint();drawStations();ui();list()}
const half=x=>Math.round(x*2)/2;
// "nyt" on kuluva puolituntinen
const nowH=()=>D?clamp(Math.floor((Date.now()/1000-D.t0)/1800)/2,0,48):0,isNow=h=>half(h)===nowH();
const sample=(loc,h)=>{const o={T:0,l:0,m:0,h:0,a:0},a=Math.floor(h),g=h-a,A=F[a],Z=F[Math.min(a+1,48)];for(const[i,k]of loc)for(const q in o)o[q]+=(A[q][i]+(Z[q][i]-A[q][i])*g)*k;return o};
const vis=s=>(1-s.l)*(1-s.m)*(1-.5*s.h);
const msAt=h=>(D.t0+h*3600)*1000;
const score=(p,h)=>{const s=sample(p.loc,h),v=.7*vis(s)+.3*vis(sample(p.locN,h)),d=darkF(sunEl(msAt(h),p.lat,p.lon));return{s,v:v*d,dark:d,rank:v*d*(.75+.25*s.a)}};
/* ---------- revontulet ---------- */
const kpAt=ms=>{const k=AUR.kp;if(!k||!k.length)return null;const t=ms/1000-5400;if(t<k[0][0]-5400||t>k[k.length-1][0]+5400)return null;for(let i=0;i<k.length-1;i++)if(t>=k[i][0]&&t<k[i+1][0])return k[i][1]+(k[i+1][1]-k[i][1])*(t-k[i][0])/(k[i+1][0]-k[i][0]);return t<k[0][0]?k[0][1]:k[k.length-1][1]};
// etäisyys (astetta) revontuliovaalin eteläreunasta; reuna NOAA:n Kp-taulukosta, siirtyy pohjoiseen pois keskiyöstä
const edge=(lat,lon,ms,kp)=>{const mlt=(ms/36e5)%24+2.5+(lon-19)/15;return lat-2.95-.055*(lon-19)-(66.5-2.05*kp+3.5*(1-Math.cos(mlt/12*Math.PI)))};
const amp=kp=>clamp(.15+.15*kp,0,1);
const ovAtP=(lat,lon)=>{const a=Math.floor(lat),o=Math.floor(lon),u=lat-a,v=lon-o,g=(x,y)=>OV.g[(x+90)*360+((y%360)+360)%360];return(g(a,o)*(1-v)+g(a,o+1)*v)*(1-u)+(g(a+1,o)*(1-v)+g(a+1,o+1)*v)*u};
const live=ms=>OV&&Math.abs(ms-Date.now())<36e5&&Math.abs(OV.t-Date.now())<3*36e5;
function aurIdx(lat,lon,ms){ // 0–10, null jos ennustetta ei ole
 const k=kpAt(ms);if(k==null)return null;const e=edge(lat,lon,ms,k);let x=10*amp(k)*(e>=0?1-clamp((e-8)/10,0,.4):clamp(1+e/5,0,1));
 if(live(ms)){let m=0;for(let q=0;q<=4;q++)m=Math.max(m,Math.sqrt(ovAtP(lat+q,lon)/100)*(1-q*.12));x=(x+10*m)/2}
 return clamp(x,0,10)}
const word=x=>x<2?'hyvin heikko':x<4?'heikko':x<6?'kohtalainen':x<8?'hyvä':'erinomainen';
const AB={w:-20,e:62,s:57,n:77},AW=330,AY=my(AB.n),AH=Math.round((AY-my(AB.s))/((AB.e-AB.w)*rad)*AW),ac=document.createElement('canvas');ac.width=AW;ac.height=AH;const ax=ac.getContext('2d'),ai=ax.createImageData(AW,AH);
const aLat=Array.from({length:AH},(_,y)=>(2*Math.atan(Math.exp(AY-(y+.5)/AH*(AY-my(AB.s))))-Math.PI/2)/rad),aLon=Array.from({length:AW},(_,x)=>AB.w+(x+.5)/AW*(AB.e-AB.w));
function paintAur(){
 const ms=D&&!isNow(shown)?msAt(shown):Date.now(),k=kpAt(ms),lv=live(ms),d=ai.data;d.fill(0);
 if(lv||k!=null)for(let y=0;y<AH;y++)for(let x=0;x<AW;x++){let s;if(lv)s=Math.sqrt(ovAtP(aLat[y],aLon[x])/100);else{const e=edge(aLat[y],aLon[x],ms,k),z=(e-3.5)/3.3;s=amp(k)*Math.exp(-z*z)}
  if(s<.04)continue;const o=(y*AW+x)*4,q=clamp((s-.35)/.55,0,1);d[o]=53+q*185;d[o+1]=199+q*46;d[o+2]=143+q*20;d[o+3]=clamp((s-.04)*300,0,225)}
 ax.putImageData(ai,0,0);
 $('legend').innerHTML=`<li class="ramp"><b style="background:linear-gradient(90deg,rgba(53,199,143,.1),#35c78f 45%,#eef5a3)"></b><span>heikko</span><span>voimakas</span></li><li class="src">${lv?'Tilanne nyt, NOAA OVATION':k!=null?`Ennuste, Kp ${fi(k)}`:'Ei ennustetta tälle ajalle'}</li>`}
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
 if(mode==='aur'){paintAur();return}
 const gs=mode==='sat';if(!F||!RX||!(mode==='cloud'||gs&&si>12))return;const sh=gs?satH:shown;
 const h0=Math.floor(sh),h1=Math.min(h0+1,48),g=sh-h0,A=F[h0],Bf=F[h1],N=D.pts.length,b={};
 for(const k of['T','l','m','h','a']){const o=b[k]=new Float32Array(N),u=A[k],v=Bf[k];for(let i=0;i<N;i++)o[i]=u[i]+(v[i]-u[i])*g}
 const{n,I,K,pos}=RX,d=img.data;d.fill(0);
 for(let q=0,z=0;q<n;q++,z+=3){const i=I[z],j=I[z+1],k=I[z+2],u=K[z],v=K[z+1],w=K[z+2],
  T=b.T[i]*u+b.T[j]*v+b.T[k]*w,l=b.l[i]*u+b.l[j]*v+b.l[k]*w,m=b.m[i]*u+b.m[j]*v+b.m[k]*w,h=b.h[i]*u+b.h[j]*v+b.h[k]*w,a=b.a[i]*u+b.a[j]*v+b.a[k]*w,
  o=pos[q]*4;
  if(gs){const y=l+m+h,b=y>.01?(h*240+m*205+l*150)/y:150,e=66+(b-66)*T;d[o]=d[o+1]=e;d[o+2]=e+4;d[o+3]=235;continue}
  const c=COL[kind(T,l,m,h)],x=pos[q]%W,y=pos[q]/W|0,hatch=extra&&a<.65&&(x+y)%7<2;
  d[o]=hatch?16:c[0];d[o+1]=hatch?23:c[1];d[o+2]=hatch?28:c[2];d[o+3]=(T<.4?185:150+70*T)*clamp((a-.4)/.4,.5,1)}
 lx.putImageData(img,0,0);
 cx.globalCompositeOperation='copy';cx.imageSmoothingEnabled=true;cx.drawImage(lo,0,0,W*S,H*S);cx.globalCompositeOperation='destination-in';cx.drawImage(mask,0,0);cx.globalCompositeOperation='source-over'}
/* ---------- kartta ---------- */
const map=L.map('map',{zoomControl:false,minZoom:3.25,maxZoom:17,maxBounds:[[61,0],[74.5,44]],zoomSnap:.25,attributionControl:true});
map.attributionControl.setPrefix(false);L.control.zoom({position:'topright',zoomInTitle:'Lähennä',zoomOutTitle:'Loitonna'}).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{className:'base',maxZoom:17,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://open-meteo.com/">Open-Meteo</a>',referrerPolicy:'strict-origin-when-cross-origin'}).addTo(map);
const layer=(c,b,o)=>new(L.ImageOverlay.extend({_initImage(){this._image=c;c.classList.add('leaflet-image-layer');if(this._zoomAnimated)c.classList.add('leaflet-zoom-animated');c.onselectstart=c.onmousemove=()=>false}}))('',b,{opacity:o});
const cloud=layer(cv,[[B.s,B.w],[B.n,B.e]],.78).addTo(map),aurL=layer(ac,[[AB.s,AB.w],[AB.n,AB.e]],.85);
// satelliitti: kuvat puolen tunnin välein viimeisen kuuden tunnin ajalta
const SB=[[60,0],[73,42]],satG=L.layerGroup();let SF=[],si=12,satT=0,satH=0;
// kuvien 0–12 jälkeen aikajana jatkuu ennusteella puolen tunnin välein
const satMax=()=>F?12+Math.round((48-nowH())*2)+1:12,satHour=i=>nowH()+(i-13)/2;
function satRange(){const m=satMax();$('st').max=m;$('satbar').querySelector('.track').style.background=`linear-gradient(90deg,#8d999e ${12.5/m*100}%,#0a0f13 0)`}
function loadSat(){
 const end=Math.floor((Date.now()-15*6e4)/18e5)*18e5;if(end===satT)return;satT=end;satG.clearLayers();
 const pr=L.CRS.EPSG3857,a=pr.project(L.latLng(SB[0])),b=pr.project(L.latLng(SB[1])),w=1000,hh=Math.round(w*(b.y-a.y)/(b.x-a.x));
 SF=Array.from({length:13},(_,i)=>{const t=end-(12-i)*18e5,o={t,ok:null};
  o.l=L.imageOverlay(`https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=mtg_fd:ir105_hrfi&styles=&format=image/jpeg&srs=EPSG:3857&width=${w}&height=${hh}&bbox=${[a.x,a.y,b.x,b.y].map(Math.round)}&time=${new Date(t).toISOString()}`,SB,{opacity:0,className:'sf',attribution:'© EUMETSAT'});
  o.l.on('load',()=>{o.ok=true;satInfo()}).on('error',()=>{o.ok=false;if(SF[si]===o&&si>0)showSat(si-1);satInfo()});satG.addLayer(o.l);return o});
 const k=si>12?si:12;satRange();showSat(Math.min(k,satMax()))}
const satInfo=()=>{if(mode!=='sat'||!SF.length)return;if(si>12){$('when').innerHTML=`<span>Ennuste ${fD.format(msAt(satH))} klo ${clock(msAt(satH))}</span>`;return}const n=SF.filter(o=>o.ok!==null).length,bad=SF.every(o=>o.ok===false);
 $('when').innerHTML=`<span>${n<13?`Ladataan kuvia ${n}/13`:bad?'Kuvia ei saatu':`Satelliitti klo ${clock(SF[si].t)}`}</span>`;$('s0').textContent=`kuvat ${clock(SF[0].t)}–${clock(SF[12].t)}`;$('s1').textContent=F?`ennuste ${fW.format(msAt(48))} ${clock(msAt(48))} asti`:''};
function showSat(i){const m=satMax();if(i>m)i=m;const was=si;si=i;$('st').value=i;SF.forEach((o,k)=>o.l.setOpacity(k===i?.88:0));
 if(i>12){satH=satHour(i);if(!near()&&!map.hasLayer(cloud))cloud.addTo(map);paint()}else if(mode==='sat')map.removeLayer(cloud);satInfo();if(i<=12||was<=12)drawStations()}
const rings=[];for(const k in GEO)rings.push(L.polygon(GEO[k].map(r=>{const o=[];for(let i=0;i<r.length;i+=2)o.push([r[i+1],r[i]]);return o}),{color:'#eef0ea',weight:.8,opacity:.45,fill:false,interactive:false}).addTo(map));
const stG=L.layerGroup().addTo(map),labG=L.layerGroup().addTo(map);let pin=null;
const main=new Set(['Rovaniemi','Oulu','Kiruna','Tromssa','Ivalo','Bodø','Uumaja']),big=new Set(['Rovaniemi','Kiruna','Tromssa','Ivalo','Alta','Luleå','Bodø','Sodankylä','Kirkkoniemi','Kilpisjärvi','Oulu','Kajaani','Uumaja','Namsos']);
function labels(){labG.clearLayers();const z=map.getZoom();for(const p of PLACES)if(on[p.r]&&(big.has(p.n)&&(z>=4.5||z>=3.5&&main.has(p.n))||z>=7.25))L.circleMarker([p.lat,p.lon],{radius:2.5,color:'#fff',weight:0,fillOpacity:1,fillColor:'#fff',interactive:false}).bindTooltip(p.n,{permanent:true,direction:'right',className:'lab',offset:[2,0]}).addTo(labG)}
function drawStations(){stG.clearLayers();if(mode==='sat'&&si!==12)return;
 if(mode==='aur')return;
if(mode==='cloud'&&(!extra||!isNow(shown)))return;
 for(const s of OBS){const r=regionOf(s.lat,s.lon);if(r&&!on[r])continue;const v=s.o[0][1],c=v<=.25?'#35c78f':v<=.65?'#c9ccc6':'#59646b';
  L.marker([s.lat,s.lon],{icon:L.divIcon({className:'',iconSize:[11,11],html:`<div style="width:11px;height:11px;background:${c};border:2px solid #fff"></div>`}),keyboard:false}).bindTooltip(`${esc(s.n)}: havainto klo ${clock(s.o[0][0]*1000)}, pilveä ${Math.round(v*100)} %`).addTo(stG)}}
const fitAll=()=>{const b=L.latLngBounds([]);rings.forEach((r,i)=>{if(on[Object.keys(GEO)[i]])b.extend(r.getBounds())});map.fitBounds(b,{paddingTopLeft:[4,4],paddingBottomRight:[4,innerWidth<900?26:4]})};
const near=()=>map.getZoom()>12;let wasNear=false;
map.on('zoomend',()=>{if(near()!==wasNear){wasNear=near();const l=mode==='cloud'||mode==='sat'&&si>12?cloud:mode==='aur'?aurL:null;if(l)near()?map.removeLayer(l):l.addTo(map);$('map').classList.toggle('close',near());if(!busy&&mode!=='sat')hint(near()?'Lähikartta. Pilvet tulevat takaisin, kun loitonnat.':'')}labels();fineBtn();drawOwn()});map.on('moveend',()=>fineBtn());
map.on('click',e=>{if(!D)return;let b=null,bd=26;for(const p of PLACES)if(on[p.r]){const q=map.latLngToContainerPoint([p.lat,p.lon]).distanceTo(e.containerPoint);if(q<bd){bd=q;b=p}}
 if(OWN.v){let o=null,od=Math.min(bd+4,24);for(const x of OWN.l){const q=map.latLngToContainerPoint([x[0],x[1]]).distanceTo(e.containerPoint);if(q<od){od=q;o=x}}if(o)b=ownPt(o)}
 const{lat,lng}=e.latlng;if(!b){if(!regionOf(lat,lng))return;b={n:'Valittu kohta',lat,lon:lng,r:regionOf(lat,lng)};b.loc=locate(lat,lng);b.locN=locate(Math.min(lat+.32,71.2),lng)}pick(b)});
function setFull(v){document.body.classList.toggle('full',v);$('full').setAttribute('aria-pressed',v);$('full').textContent=v?'Pienennä':'Suurenna';map.invalidateSize()}
$('full').onclick=()=>setFull(!document.body.classList.contains('full'));
/* omat katselupaikat: tallessa vain tässä laitteessa */
const OK='pilvikartta-omat',ownG=L.layerGroup().addTo(map);let OWN={v:true,l:[]};
try{const o=JSON.parse(localStorage.getItem(OK));if(o&&Array.isArray(o.l))OWN=o}catch(e){}
const okC=(a,o)=>typeof a==='number'&&typeof o==='number'&&a>=54&&a<=72&&o>=0&&o<=45;
function parseList(t){
 const out=[],seen=new Set,add=(a,o,n,x)=>{if(!okC(a,o))return;const k=a.toFixed(5)+','+o.toFixed(5);if(seen.has(k))return;seen.add(k);out.push([+a.toFixed(5),+o.toFixed(5),String(n||'').slice(0,120),String(x||'').slice(0,400)])};
 let j=null;try{j=JSON.parse(t.replace(/^\uFEFF?\s*\)\]\}'/,''))}catch(e){}
 if(j){
  if(Array.isArray(j.features)){for(const f of j.features){const c=f.geometry&&f.geometry.coordinates,p=f.properties||{};if(c)add(+c[1],+c[0],p.name||p.Title||(p.location||{}).name,p.description||p.Comment)}return out}
  // Google Mapsin lista: kohde = [.., [.. [null,null,lat,lon] ..], nimi, muistiinpano]
  const coord=(x,d)=>{if(!Array.isArray(x)||d>4)return null;if(x.length>=4&&x[0]==null&&x[1]==null&&okC(x[2],x[3]))return[x[2],x[3]];for(const y of x){const c=coord(y,d+1);if(c)return c}return null};
  const walk=x=>{if(!Array.isArray(x))return;if(Array.isArray(x[1])&&(typeof x[2]==='string'||x[2]===null)){const c=coord(x[1],0);if(c){add(c[0],c[1],x[2],typeof x[3]==='string'?x[3]:'');return}}if(x.length>=4&&x[0]==null&&x[1]==null&&okC(x[2],x[3])){add(x[2],x[3]);return}x.forEach(walk)};
  walk(j);return out}
 if(/<kml/i.test(t)){const d=new DOMParser().parseFromString(t,'text/xml'),g=(e,n)=>e.getElementsByTagNameNS('*',n)[0]?.textContent.trim()||'';for(const e of d.getElementsByTagNameNS('*','Placemark')){const c=g(e,'coordinates').split(/[\s,]+/).map(Number);add(c[1],c[0],g(e,'name'),g(e,'description'))}return out}
 for(const l of t.split(/\r?\n/)){const m=l.match(/(-?\d{2}\.\d{3,})\s*[,;| ]\s*(-?\d{1,2}\.\d{3,})/);if(m)add(+m[1],+m[2],l.split(/[,;|]/)[0].replace(/[\d."]+/g,'').trim())}
 return out}
const ownPt=([lat,lon,n,x])=>{let b=null,d=1e9;for(const p of PLACES){const q=km(lat,lon,p.lat,p.lon);if(q<d){d=q;b=p}}const t=`${Math.round(d)} km, ${b.n}`;return{lat,lon,x,own:true,near:t,n:!n||/^(lisätty merkki|dropped pin|pudotettu)/i.test(n)?`Katselupaikka, ${t}`:n,r:b.r}};
function drawOwn(){
 ownG.clearLayers();const n=OWN.l.length,z=map.getZoom(),q=z<6?6:z<8?9:13;
 $('ownT').hidden=!n;$('ownT').setAttribute('aria-pressed',OWN.v);$('ownV').checked=OWN.v;$('ownC').hidden=$('ownX').hidden=!n;$('ownK').hidden=!!n;
 $('ownS').textContent=n?`${n} paikkaa tallennettu. Paina paikkaa kartalla, niin näet sen pilvet ja ajoreitin.`:'Katselupaikat ovat lukittu lista. Avaa se saamallasi linkillä.';
 if(OWN.v)for(const o of OWN.l)L.marker([o[0],o[1]],{icon:L.divIcon({className:'own',iconSize:[q,q]}),keyboard:false}).on('click',()=>{if(F)pick(ownPt(o))}).addTo(ownG)}
const saveOwn=()=>{try{localStorage.setItem(OK,JSON.stringify(OWN));return true}catch(e){return false}};
const showOwn=v=>{OWN.v=v;saveOwn();drawOwn()};
$('ownT').onclick=()=>showOwn(!OWN.v);$('ownV').onchange=e=>showOwn(e.target.checked);
$('ownX').onclick=()=>{if($('ownX').dataset.sure){OWN={v:true,l:[]};saveOwn();drawOwn();delete $('ownX').dataset.sure;$('ownX').textContent='Poista tästä laitteesta';if(location.hash)history.replaceState(null,'',location.pathname+location.search)}else{$('ownX').dataset.sure=1;$('ownX').textContent='Vahvista poisto'}};
$('ownF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let l=[];try{l=parseList(await f.text())}catch(x){console.warn(x)}
 if(!l.length){$('ownS').textContent='Tiedostosta ei löytynyt paikkoja. Tarkista, että valitsit oikean tiedoston.';return}
 OWN={v:true,l};const ok=saveOwn();drawOwn();if(!ok)$('ownS').textContent=`${l.length} paikkaa näkyy kartalla, mutta niitä ei voitu tallentaa tähän selaimeen.`};
// lista on julkisella sivulla vain salattuna; avain kulkee linkissä #-merkin jälkeen eikä lähde palvelimelle
async function unlock(t,quiet){
 const m=String(t).trim().match(/(?:^|#|=)([\w-]{22})$/);if(!m){if(!quiet)$('ownS').textContent='Linkki ei kelpaa. Tarkista, että kopioit sen kokonaan.';return false}
 try{const b=Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0)),r=await fetch('paikat.bin',{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);const d=new Uint8Array(await r.arrayBuffer()),k=await crypto.subtle.importKey('raw',b,'AES-GCM',false,['decrypt']);
  const l=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},k,d.slice(12))));OWN={v:OWN.l.length?OWN.v:true,l};saveOwn();drawOwn();if(location.hash.slice(1)!==m[1])history.replaceState(null,'','#'+m[1]);return true}
 catch(e){console.warn(e);if(!OWN.l.length)$('ownS').textContent=e.name==='OperationError'?'Avain ei avaa listaa.':'Listaa ei saatu ladattua. Tarkista verkkoyhteys ja yritä uudelleen.';return false}}
$('ownO').onclick=()=>unlock($('ownP').value);$('ownP').onkeydown=e=>{if(e.key==='Enter')unlock(e.target.value)};
addEventListener('hashchange',()=>{if(location.hash.length===23)unlock(location.hash)});
/* tarkennus */
let fineN=0;
const fineBtn=()=>{$('fine').hidden=!(D&&map.getZoom()<=11&&!D.partial&&mode==='cloud'&&map.getZoom()>=7.5&&finePts().length>5)};
function finePts(){const b=map.getBounds(),o=[],step=Math.max((b.getNorth()-b.getSouth())/7,.05),sl=Math.max((b.getEast()-b.getWest())/7,.12);
 for(let a=b.getSouth()+step/2;a<b.getNorth();a+=step)for(let l=b.getWest()+sl/2;l<b.getEast();l+=sl)if(regionOf(a,l)&&D.pts.every(p=>km(a,l,p.lat,p.lon)>step*111*.45))o.push({lat:+a.toFixed(3),lon:+l.toFixed(3)});return o}
$('fine').onclick=async()=>{if(busy||!D)return;busy=true;$('fine').hidden=true;const add=finePts(),d=D;try{say('Tarkennetaan aluetta',.1);const raw=await fetchModels(add,d.t0,p=>say('Tarkennetaan aluetta',p));
  const u=new Uint8Array(d.raw.length+raw.length);u.set(d.raw);u.set(raw,d.raw.length);D={...d,pts:[...d.pts,...add],raw:u};if(D.pts.length<420)store();say('');rebuild(true);if(sel)pick(sel,true)}catch(e){console.warn(e);say('Tarkennus ei onnistunut. Kokeile hetken päästä uudelleen.')}finally{busy=false;fineBtn()}};
/* ---------- käyttöliittymä ---------- */
const fmt=o=>new Intl.DateTimeFormat('fi-FI',{timeZone:'Europe/Helsinki',...o}),fC=fmt({hour:'2-digit',minute:'2-digit'}),fD=fmt({weekday:'short',day:'numeric',month:'numeric'}),fW=fmt({weekday:'short'});
const clock=ms=>fC.format(ms), pct=x=>Math.round(x*100)+' %';
const rgb=k=>`rgb(${COL[k]})`;
let raf=0;
function setT(h,now){cur=h;$('t').value=half(h);cancelAnimationFrame(raf);const a=shown,t=performance.now(),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(now||still){shown=h;paint();drawStations();ui();return}
 const f=n=>{const k=clamp((n-t)/260,0,1);shown=a+(h-a)*(1-(1-k)**2);paint();if(k<1)raf=requestAnimationFrame(f);else{shown=h;drawStations()}};raf=requestAnimationFrame(f);ui()}
$('t').oninput=e=>{stop();setT(+e.target.value)};
const stop=()=>{playing=false;$('play').textContent='Toista'};
// toisto kiertää kehää ja pysähtyy hetkeksi uusimpaan kuvaan; lataamattomat kuvat ohitetaan
let satTimer=0;
function satPlay(){clearTimeout(satTimer);if(!playing||mode!=='sat')return;const n=satMax()+1;let i=si;for(let k=0;k<n;k++){i=(i+1)%n;if(i>12||SF[i].ok)break}showSat(i);satTimer=setTimeout(satPlay,i===12||i===n-1?1200:i>12?190:420)}
$('st').oninput=e=>{stop();showSat(+e.target.value)};
$('play').onclick=()=>{if(playing){stop();if(mode!=='sat')setT(half(shown));return}if(mode!=='sat'&&!F)return;playing=true;$('play').textContent='Pysäytä';if(mode==='sat'){satPlay();return}cancelAnimationFrame(raf);if(cur>=48){shown=cur=nowH()}let last=performance.now(),was=-1;stG.clearLayers();
 const f=n=>{if(!playing)return;shown=Math.min(shown+Math.min(n-last,100)/650,48);last=n;paint();const r=half(shown);if(r!==was){was=cur=r;$('t').value=r;ui()}if(shown>=48)stop();else requestAnimationFrame(f)};requestAnimationFrame(f)};
const press=(g,a,v)=>{for(const b of $(g).children)b.setAttribute('aria-pressed',b.dataset[a]===v)};
const clouds=()=>[['clear','Selkeä','pilveä alle 40 %'],['high','Yläpilvi','yli 8 km'],['mid','Keskipilvi','3–8 km'],['low','Alapilvi','alle 3 km']].map(([k,n,x])=>`<li style="border-color:${rgb(k)}">${n}<small>${x}</small></li>`).join('');
$('legend').innerHTML=clouds();
function setMode(m){if(m===mode)return;mode=m;press('modes','m',m);stop();$('satbar').hidden=m!=='sat';$('fcbar').hidden=m==='sat';
 for(const[k,l]of[['cloud',cloud],['aur',aurL],['sat',satG]])if(k!==m)map.removeLayer(l);
 if(m==='sat'||!near())(m==='sat'?satG:m==='aur'?aurL:cloud).addTo(map);
 $('legend').hidden=m==='sat';if(m==='cloud')$('legend').innerHTML=clouds();if(m==='aur'&&Date.now()-ovAt>6e5)loadAurora();paint();
 if(!busy)hint(m==='sat'?'Vaalea on korkeaa pilveä. Uusimman kuvan jälkeen alkaa ennuste.':'');if(m==='sat'){satT=0;si=12;loadSat()}else{ui()}drawStations();fineBtn()}
$('modes').onclick=e=>{const m=e.target.dataset.m;if(!m)return;setMode(m);if(m==='aur')view('aurora');else if(m==='cloud'&&!document.querySelector('[data-view=aurora]').hidden)view('places')};
$('regions').onclick=e=>{const r=e.target.dataset.r;if(!r)return;const n=Object.values(on).filter(Boolean).length;if(on[r]&&n===3){for(const k in on)on[k]=k===r}else if(on[r]&&n===1){for(const k in on)on[k]=true}else on[r]=!on[r];
 regs();fitAll();ui();list();savePrefs()};
function regs(){for(const b of $('regions').children)b.setAttribute('aria-pressed',on[b.dataset.r]);drawMask();paint();labels();drawStations()}
$('extra').onchange=e=>{extra=e.target.checked;if(mode!=='cloud')setMode('cloud');paint();drawStations()};
function view(v){press('views','v',v);for(const x of document.querySelectorAll('[data-view]'))x.hidden=x.dataset.view!==v;document.querySelector('main').scrollTop=0;if(v==='aurora')drawAur()}
$('views').onclick=e=>{const v=e.target.dataset.v;if(!v)return;view(v);if(v==='aurora')setMode('aur');else if(mode==='aur')setMode('cloud')};
const base=$('base');base.innerHTML=[['fi','Suomi'],['se','Ruotsi'],['no','Norja']].map(([r,n])=>`<optgroup label="${n}">${PLACES.filter(p=>p.r===r).map(p=>`<option>${p.n}</option>`).join('')}</optgroup>`).join('');
base.value=PLACES.some(p=>p.n===prefs.base)?prefs.base:'Rovaniemi';if(prefs.drv)$('drv').value=prefs.drv;if(!$('drv').value)$('drv').value='3';
// lähtöaika: seuraava kerta, kun kello on valittu (Suomen aikaa)
const mins=ms=>{const[a,b]=clock(ms).split('.');return a*60+ +b};
const depFrom=v=>{const[a,b]=v.split(':').map(Number),now=Math.floor(Date.now()/6e4)*6e4;let d=a*60+b-mins(now);if(d<-10)d+=1440;return now+d*6e4};
const setDep=ms=>{DEP=ms;$('dep').value=clock(ms).replace('.',':')};
{const m=mins(Date.now());setDep(prefs.dep>Date.now()-6e5&&prefs.dep<Date.now()+864e5?prefs.dep:m>=1080||m<240?Math.ceil(Date.now()/9e5)*9e5:depFrom('18:00'))}
$('dep').onchange=e=>{if(!e.target.value){setDep(DEP);return}DEP=depFrom(e.target.value);list();savePrefs()};
base.onchange=()=>{loadDrive();list();drawAur();savePrefs()};$('drv').onchange=()=>{list();savePrefs()};
const dur=h=>{const m=Math.round(h*12)*5;return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`};
// taivas ja revontulet kahden tunnin ajan perilletulosta
function trip(p,b,dep){const w=drive(b,p),arr=dep+w.h*36e5,x=(arr-msAt(0))/36e5;if(x<-.5||x>46)return null;let v=0,rank=0,s,h=half(Math.max(x,0));
 for(let i=0;i<5;i++){const q=score(p,Math.min(h+i/2,48)),a=aurIdx(p.lat,p.lon,msAt(h+i/2));v+=q.v/5;rank+=q.rank*(a==null?.8:.55+.45*Math.min(a/5,1))/5;if(!i)s=q.s}
 return{p,w,arr,h,v,s,rank:rank-.035*w.h,a:aurIdx(p.lat,p.lon,arr)}}
const trips=(dep)=>{const b=PLACES.find(p=>p.n===base.value),m=+$('drv').value;return PLACES.filter(p=>on[p.r]).map(p=>trip(p,b,dep)).filter(x=>x&&x.w.h<=m+.05).sort((x,y)=>y.rank-x.rank)};
function list(){
 if(!F)return;if(DEP<Date.now()-36e5)setDep(Math.ceil(Date.now()/9e5)*9e5);
 const l=trips(DEP).slice(0,6),top=l[0],good=top&&top.v>=.35;
 $('besth').textContent=good?`Paras paikka: ${top.p.n}`:'Ei hyvää paikkaa';
 // etsitään samalla, olisiko jokin muu lähtöaika seuraavan vuorokauden aikana selvästi parempi
 let alt=null;for(let i=0;i<48;i++){const d=Math.ceil(Date.now()/18e5)*18e5+i*18e5,x=trips(d)[0];if(x&&(!alt||x.rank>alt.x.rank+.01))alt={d,x}}
 const day=fD.format(DEP)===fD.format(Date.now())?'tänään':'huomenna',P=$('plan');
 P.textContent=good?`Lähdet ${day} klo ${clock(DEP)} ja olet perillä noin klo ${clock(top.arr)}. Taivaasta on silloin vapaana ${pct(top.v)}.`:`Lähtö ${day} klo ${clock(DEP)}: taivas on perillä pilvinen tai liian valoisa.`;
 if(alt&&alt.x.v>=.35&&(!top||alt.x.rank>top.rank+.08)){const b=document.createElement('button');b.textContent=`Parempi lähtöaika: klo ${clock(alt.d)}, ${alt.x.p.n} ${pct(alt.x.v)}`;b.onclick=()=>{setDep(alt.d);list();savePrefs()};P.append(' ',b)}
 $('list').innerHTML=l.map((x,i)=>{const k=kind(x.s.T,x.s.l,x.s.m,x.s.h);return`<li><button data-i="${i}"><u style="background:${rgb(k)}"></u><b>${x.p.n}</b><em>${pct(x.v)}</em><span>perillä ${clock(x.arr)}, ${NAMES[k]}${x.s.a<.65?', epävarma':''}</span><span>${x.w.h?`${x.w.ok?'':'noin '}${dur(x.w.h)}, ${Math.round(x.w.km)} km`:'lähtöpaikka'}</span></button></li>`}).join('');
 for(const e of $('list').querySelectorAll('button'))e.onclick=()=>{const x=l[e.dataset.i];stop();setT(x.h);pick(x.p);map.setView([x.p.lat,x.p.lon],Math.max(map.getZoom(),7.5))};
 $('note').textContent=!l.length?'Tällä ajoajalla ei ole paikkoja valituilla alueilla. Pidennä ajoaikaa.':'Prosentti on vapaan taivaan osuus kahden tunnin ajalta perilletulosta.'}
const fi=(x,d=1)=>x.toLocaleString('fi-FI',{maximumFractionDigits:d});
function drawAur(){
 const p=PLACES.find(q=>q.n===base.value),h=half(cur),nw=!D||isNow(h),ms=nw?Date.now():msAt(h),x=aurIdx(p.lat,p.lon,ms),k=kpAt(ms);
 $('aurh').textContent=`${p.n} klo ${clock(ms)}`;
 const e=k==null?0:edge(p.lat,p.lon,ms,k),el=sunEl(ms,p.lat,p.lon);
 $('aurt').innerHTML=x==null?'Kp-ennustetta ei ole tälle ajalle.':`<span class="big">${fi(x)}</span>/ 10, ${word(x)}. ${x<1?'Revontulia tuskin näkyy.':e>=0?'Revontulet voivat näkyä korkealla taivaalla.':e>-4?'Revontulet jäävät todennäköisesti matalalle pohjoiseen.':'Revontulia tuskin näkyy näin etelässä.'}${el>-6?' Nyt on liian valoisaa.'.replace('Nyt',nw?'Nyt':'Silloin'):el>-12?' Taivas on vielä hämärä.':''}`;
 const kn=kpAt(Date.now()),o=OV&&live(Date.now())?ovAtP(p.lat,p.lon):null,row=(v,n,t)=>`<div><dt>${v}</dt><dd>${n}<small>${t}</small></dd></div>`;
 $('idx').innerHTML=[
  kn==null?'':row('Kp '+fi(kn),'Koko maapallon aktiivisuus',kn<3?'Rauhallista. Pohjoisessa näkyy silti usein revontulia.':kn<5?'Vilkasta. Revontulet ulottuvat etelämmäs.':'Geomagneettinen myrsky. Revontulia voi näkyä koko Suomessa.'),
  o==null?'':row(fi(o,0)+' %','Todennäköisyys paikan yläpuolella','NOAA:n malli noin tunnin päähän.'),
  AUR.bz==null?'':row(fi(AUR.bz)+' nT','Aurinkotuulen Bz',AUR.bz<=-5?'Selvästi miinuksella: vahvistaa revontulia lähituntien aikana.':AUR.bz<0?'Hieman miinuksella: auttaa vähän.':'Ei miinuksella: ei vahvista revontulia nyt.'),
  AUR.v==null?'':row(fi(AUR.v,0),'Aurinkotuulen nopeus, km/s',AUR.v<400?'Hidas.':AUR.v<550?'Tavallista nopeampi.':'Nopea: hyvä merkki.'),
  GW==null?'':row(fi(GW,0)+' GW','Revontulien kokonaisteho',GW<20?'Heikko.':GW<50?'Kohtalainen.':'Voimakas.')].join('')||'<div><dd>Tietoja ei saatu haettua.</dd></div>';
 const c=$('kp'),w=c.clientWidth,H=120,q=devicePixelRatio||1;if(!w||!D)return;c.width=w*q;c.height=H*q;const g=c.getContext('2d');g.scale(q,q);const L0=22,NB=97,bw=(w-L0)/NB,y=v=>96-v*8.6;
 g.font='13px "Alegreya Sans",Optima,sans-serif';g.strokeStyle='#33424d';g.fillStyle='#a9b6bb';for(const v of[0,5,10]){g.beginPath();g.moveTo(L0,y(v)+.5);g.lineTo(w,y(v)+.5);g.stroke();g.fillText(v,2,y(v)+4)}
 for(let n=0;n<NB;n++){const i=n/2,v=aurIdx(p.lat,p.lon,msAt(i)),dk=darkF(sunEl(msAt(i),p.lat,p.lon)),X=L0+n*bw;if(v!=null){g.fillStyle=dk<.3?'#46555f':v>=6?'#eef5a3':'#35c78f';g.fillRect(X+.4,y(v),Math.max(bw-.8,1),y(0)-y(v))}
  if(i===h){g.fillStyle='#fff';g.fillRect(X+bw/2-1,8,2,88)}
  const t=clock(msAt(i)).slice(0,2);if(n%2===0&&+t%6===0&&i>0&&i<47){g.textAlign='center';g.fillStyle=t==='00'?'#eef0ea':'#a9b6bb';g.fillText(t==='00'?fW.format(msAt(i)):t,X+bw/2,113);g.textAlign='start'}}}
$('kp').onclick=e=>{const r=e.target.getBoundingClientRect();stop();setT(clamp(Math.floor((e.clientX-r.left-22)/(r.width-22)*97),0,96)/2)};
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
function pick(p,quiet){if(!quiet&&document.body.classList.contains('full')){setFull(false);map.setView([p.lat,p.lon],map.getZoom(),{animate:false})}sel=p;p.loc=locate(p.lat,p.lon);p.locN=locate(Math.min(p.lat+.32,71.2),p.lon);if(pin)pin.remove();$('home').hidden=true;pin=L.marker([p.lat,p.lon],{icon:L.divIcon({className:'pin'}),interactive:false,zIndexOffset:900}).addTo(map);spot();drawAur();if(!quiet)document.querySelector('main').scrollTop=0}
function spot(){
 const e=$('spot');e.hidden=!sel||!F;if(e.hidden)return;const p=sel,h=half(cur),x=score(p,h),r=blendT(p.loc,p.lat,p.lon,h+PAST,weights(ST,p.lat,p.lon)),s=x.s,ix=aurIdx(p.lat,p.lon,isNow(h)?Date.now():msAt(h));
 let bh=0,bv=-1;for(let i=nowH();i<=48;i+=.5){const v=score(p,i).v;if(v>bv+.005){bv=v;bh=i}}
 let near=null,nd=60;for(const o of OBS){const d=km(p.lat,p.lon,o.lat,o.lon);if(d<nd){nd=d;near=o}}
 const nr=p.own||!OWN.v?[]:OWN.l.map(o=>[o,km(p.lat,p.lon,o[0],o[1])]).filter(o=>o[1]<40).sort((a,b)=>a[1]-b[1]).slice(0,4).map(o=>[ownPt(o[0]),o[1]]);
 e.innerHTML=`<div class="sh"><h2>${esc(p.n)}</h2><button id="cl">Takaisin</button></div>
${p.own?`<p class="dim">${p.n.startsWith('Katselupaikka')?'':esc(p.near)+'. '}${esc(p.x||'')}</p>`:''}<p>Klo ${clock(msAt(h))} ${x.dark<.05?'on liian valoisaa revontulille.':`taivaasta on vapaana <b>${pct(x.v)}</b>${s.a<.65?', mutta mallit ovat eri mieltä':''}.`}${ix==null?'':` Revontuli-indeksi on ${fi(ix)}/10 (${word(ix)}).`}</p>
<canvas id="sky" role="img" aria-label="Alapilvi ${pct(s.l)}, keskipilvi ${pct(s.m)}, yläpilvi ${pct(s.h)}"></canvas>
<p>${bv>.3?`Paras hetki on ${fW.format(msAt(bh))} klo ${clock(msAt(bh))}, näkyvissä ${pct(bv)}.`:'Seuraavan kahden vuorokauden aikana ei ole selvästi hyvää hetkeä.'}${near?` Lähin havainto (${esc(near.n)}) klo ${clock(near.o[0][0]*1000)}: pilveä ${pct(near.o[0][1])}.`:''}</p>
<a class="go" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(4)},${p.lon.toFixed(4)}">Ajoreitti</a>${nr.length?`<h2 class="sub">Omat paikat lähellä</h2><ul class="near">${nr.map((o,i)=>`<li><button data-o="${i}"><span>${esc(o[0].n.startsWith('Katselupaikka')?'Katselupaikka '+(i+1):o[0].n)}</span><span class="dim">${Math.round(o[1])} km</span></button></li>`).join('')}</ul>`:''}
<details style="margin-top:16px"><summary>Pilvisyys malleittain</summary><div class="models">${r?`<span class="me">Oma ennuste</span><span class="tr"><i style="width:${r.T*100}%"></i></span><span>${pct(r.T)}</span>`+MODELS.map((m,i)=>r.vals[i][0]==null?'':`<span>${m.n}</span><span class="tr"><i style="width:${r.vals[i][0]*100}%"></i></span><span>${pct(r.vals[i][0])}</span>`).join(''):''}</div></details>`;
 for(const q of e.querySelectorAll('[data-o]'))q.onclick=()=>{const o=nr[q.dataset.o][0];pick(o);map.setView([o.lat,o.lon],Math.max(map.getZoom(),10))};
 $('cl').onclick=()=>{sel=null;pin?.remove();$('home').hidden=false;spot();drawAur()};
 // taivaan poikkileikkaus: korkeus pystyssä, 48 tuntia vaakana
 const c=$('sky'),w=c.clientWidth,H2=150,q=devicePixelRatio||1;c.width=w*q;c.height=H2*q;const g=c.getContext('2d');g.scale(q,q);const L0=52,bw=(w-L0)/97,yk=k=>126-k*10;
 for(let n=0;n<97;n++){const i=n/2,z=sample(p.loc,i),d=darkF(sunEl(msAt(i),p.lat,p.lon)),X=L0+n*bw;g.fillStyle=d>.5?'#0a0f13':'#3b4b56';g.fillRect(X,0,bw+.6,126);
  for(const[k,a,b]of[['l',0,3],['m',3,8],['h',8,12]]){g.globalAlpha=clamp(z[k],0,1);g.fillStyle=rgb({l:'low',m:'mid',h:'high'}[k]);g.fillRect(X,yk(b)+1,bw+.6,(b-a)*10-2)}g.globalAlpha=1;
  if(z.T<.2){g.fillStyle=rgb('clear');g.fillRect(X,123,bw+.6,3)}}
 g.fillStyle='#a9b6bb';g.font='14px "Alegreya Sans",Optima,sans-serif';for(const k of[3,8])g.fillText(k+' km',4,yk(k)+5);g.fillText('0 km',4,126);g.fillText('12 km',4,14);
 for(let i=0;i<HOURS;i++){const t=clock(msAt(i));if(/^(00|06|12|18)/.test(t)&&L0+2*i*bw<w-16)g.fillText(+t.slice(0,2),L0+2*i*bw-3,144)}
 g.fillStyle='#fff';g.fillRect(L0+2*h*bw+bw/2-1,0,2,126)}
function ui(){if(!F)return;const h=half(cur),ms=msAt(h);if(mode!=='sat')$('when').innerHTML=`<span>${isNow(h)?'Nyt, ':''}${fD.format(ms)} klo ${clock(ms)}</span>`;drawAur();drawVer();drawStrip();spot();fineBtn()}
/* ---------- käynnistys ---------- */
regs();fitAll();labels();drawOwn();if(location.hash.length===23)unlock(location.hash,true);load();
new ResizeObserver(()=>{map.invalidateSize();if(F){drawStrip();spot();drawAur()}}).observe($('mapbox'));
document.fonts?.ready.then(()=>{if(F){drawStrip();spot()}});
let lastNow=0;const again=()=>{if(mode==='sat'&&!playing&&document.visibilityState==='visible')loadSat();if(D&&!playing){const n=nowH();if(n!==lastNow){const f=half(cur)===lastNow;lastNow=n;if(f&&n<=1)setT(n);else ui()}}if(document.visibilityState!=='visible'||playing||!D)return;if(D.partial||D.t0!==hourNow()||Date.now()-D.saved>TTL)load();else if(Date.now()-ovAt>6e5)loadAurora()};
document.addEventListener('visibilitychange',again);setInterval(again,6e4);addEventListener('online',()=>load());
}
