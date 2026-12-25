'use strict';
{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,rad=Math.PI/180;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* ---------- vakiot ---------- */
// p: lähtöpaino ennen havaintovertailua (oma arvio mallin tarkkuudesta alueella)
const MODELS=[{id:'meps',n:'MEPS 2,5 km',p:1.5},{id:'edited',n:'Ilmatieteen laitos',p:1.2},
 {id:'ecmwf_ifs',n:'ECMWF',p:1},{id:'icon_eu',n:'DWD ICON',p:.9},{id:'ukmo_global_deterministic_10km',n:'UK Met Office',p:.9},
 {id:'meteofrance_arpege_europe',n:'Météo-France',p:.75},{id:'dmi_harmonie_arome_europe',n:'DMI Harmonie',p:.9},{id:'gfs_global',n:'NOAA GFS',p:.55}];
const OM0=2,VARS=['cloud_cover','cloud_cover_low','cloud_cover_mid','cloud_cover_high'],CPAR=['TotalCloudCover','LowCloudCover','MediumCloudCover','HighCloudCover'];
const PAST=12,HOURS=49,NT=PAST+HOURS,NM=MODELS.length,NA=255,TTL=65*60e3,PKEY='pilvikartta-v1-p';
const NAMES={full:'täysin kirkasta',clear:'selkeää',fair:'melko selkeää',high:'yläpilveä',mid:'keskipilveä',low:'alapilveä',cloud:'pilvistä'};
/*PLACES*/
const ICAO='ENTC 69.683 18.919 Tromssa;ENAT 69.976 23.372 Alta;ENKR 69.726 29.891 Kirkkoniemi;ENNA 70.069 24.973 Lakselv;ENHF 70.680 23.669 Hammerfest;ENHV 71.010 25.984 Honningsvåg;ENMH 71.030 27.827 Mehamn;ENBV 70.872 29.034 Berlevåg;ENBS 70.600 29.693 Båtsfjord;ENVD 70.065 29.845 Vesisaari;ENSS 70.355 31.045 Vuoreija;ENSR 69.787 20.959 Sørkjosen;ENDU 69.056 18.540 Bardufoss;ENEV 68.491 16.678 Evenes;ENAN 69.295 16.139 Andenes;ENSK 68.579 15.033 Stokmarknes;ENSH 68.243 14.669 Svolvær;ENLK 68.152 13.609 Leknes;ENBO 67.269 14.365 Bodø;ENRA 66.364 14.301 Mo i Rana;ENST 65.957 12.469 Sandnessjøen;ENMS 65.784 13.215 Mosjøen;ENBN 65.461 12.217 Brønnøysund;ENRM 64.838 11.146 Rørvik;ENNM 64.472 11.579 Namsos;ENOL 63.699 9.604 Ørland;ENVA 63.458 10.924 Trondheim;ENKB 63.112 7.825 Kristiansund;ENML 62.745 7.263 Molde;ENRO 62.578 11.342 Røros;ENAL 62.560 6.111 Ålesund;ENOV 62.180 6.074 Ørsta;ENSD 61.830 6.106 Sandane;ENFL 61.584 5.025 Florø;ENBL 61.391 5.757 Førde;ENSG 61.156 7.138 Sogndal;ENBR 60.293 5.218 Bergen;ENGM 60.194 11.100 Oslo, Gardermoen;ENSO 59.792 5.341 Stord;ENHD 59.345 5.208 Haugesund;ENTO 59.187 10.259 Sandefjord;ENZV 58.877 5.638 Stavanger;ENCN 58.204 8.085 Kristiansand'.split(';').map(x=>{const[i,a,o,...n]=x.split(' ');return{i,lat:+a,lon:+o,n:n.join(' ')}});
/* ---------- apu ---------- */
const E=Engine(Delaunator),km=(a,b,c,d)=>Math.hypot((d-b)*Math.cos((a+c)/2*rad),c-a)*111.2;
const inRing=(r,x,y)=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c};
const regionOf=(lat,lon)=>{for(const k in GEO){let c=false;for(const r of GEO[k])if(inRing(r,lon,lat))c=!c;if(c)return k}return null};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),mix1=(a,b,k)=>a+(b-a)*k;
const get=async(u,type='json',ms=25000)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;throw e}return await r[type]()}finally{clearTimeout(t)}};
const db={o:null,open(){return this.o||(this.o=new Promise((k,e)=>{const r=indexedDB.open('pilvikartta',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>k(r.result);r.onerror=()=>e(r.error)}))},
 async get(k){try{const d=await this.open();return await new Promise(r=>{const q=d.transaction('s').objectStore('s').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)})}catch(e){return null}},
 async set(k,v){try{const d=await this.open();await new Promise(r=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=t.onerror=t.onabort=r})}catch(e){}}};
try{localStorage.removeItem('pilvikartta-v2')}catch(e){}
// taustasäikeet: toinen hakee ja yhdistää pilvet, toinen laskee revontulet
const wsrc=URL.createObjectURL(new Blob([$('dl').textContent,'\n',$('eng').textContent,'\n',$('aus').textContent,'\nworkerMain();const _m=onmessage;onmessage=e=>{const q=e.data;if(q.t!=="view")return _m(e);const g=q.ov,ov=g?(a,o)=>{const i=Math.floor(a),j=Math.floor(o),u=a-i,v=o-j,f=(x,y)=>g[(x+90)*360+((y%360)+360)%360];return(f(i,j)*(1-v)+f(i,j+1)*v)*(1-u)+(f(i+1,j)*(1-v)+f(i+1,j+1)*v)*u}:null,n=q.ll.length/2,r=new Float32Array(q.ms.length*n*2);q.ms.forEach((m,h)=>{for(let i=0;i<n;i++){const x=q.kp[h]==null&&!ov?null:Aurora.view(q.ll[2*i],q.ll[2*i+1],m,q.kp[h],ov?{ov}:undefined),z=2*(h*n+i);r[z]=x?x.index:-1;r[z+1]=x?x.elev:0}});postMessage({id:q.id,r},[r.buffer])}'],{type:'text/javascript'}));
const mkW=()=>{const w=new Worker(wsrc),P=new Map;let n=0;w.onmessage=e=>{const m=e.data,q=P.get(m.id);if(!q)return;if(m.p!=null){q.p&&q.p(m.p);return}P.delete(m.id);m.e?q.e(Error(m.e)):q.k(m.r)};w.onerror=e=>{for(const q of P.values())q.e(Error(e.message));P.clear()};
 return(t,o,p,tr)=>new Promise((k,e)=>{const id=++n;P.set(id,{k,e,p});w.postMessage({...o,t,id},tr||[])})};
const W1=mkW(),W2=mkW();
/* ---------- tila ---------- */
const nP=PTS.P,PL=PTS.M.slice(0,2*nP);let MP=E.mesh(PL,true),MM=null;
let DEP=0,OV=null,D=null,R=null,OBS=[],AUR={kp:null,wind:null,mag:[],bz:null,v:null},VER=null,ST=[],RS=[],lastObsH=PAST,AV=0;
let cur=0,shown=0,mode='cloud',extra=false,sel=null,playing=false,busy=false,follow=true,veil=true,flat=false,kindL='t',GPS=null;const SRC={};
const on={fi:true,se:true,no:true};
let prefs={};try{prefs=JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){}
const savePrefs=()=>{try{localStorage.setItem(PKEY,JSON.stringify({on,base:$('base').value,drv:$('drv').value,dep:DEP,veil,kindL,flat,view:VIEW}))}catch(e){}};
if(prefs.on)for(const k in on)on[k]=prefs.on[k]!==false;if(!on.fi&&!on.se&&!on.no)on.fi=true;if(prefs.veil===false)veil=false;flat=prefs.flat===true;
let sayT=0;const say=(t,p,retry)=>{clearTimeout(sayT);const m=$('msg');m.hidden=!t;if(!t)return;m.firstElementChild.textContent=t;$('bar').hidden=p==null;$('bar').firstElementChild.style.width=(p||0)*100+'%';
 if(retry){const b=document.createElement('button');b.textContent='Yritä uudelleen';b.onclick=()=>load(true);m.firstElementChild.append(b)}};
const hint=(t,ms=6000)=>{say(t);sayT=setTimeout(()=>say(''),ms)};
const fmt=o=>new Intl.DateTimeFormat('fi-FI',{timeZone:'Europe/Helsinki',...o}),fC=fmt({hour:'2-digit',minute:'2-digit'}),fD=fmt({weekday:'short',day:'numeric',month:'numeric'}),fW=fmt({weekday:'short'});
const clock=ms=>fC.format(ms),pct=x=>Math.round(x*100)+'\u00a0%',fi=(x,d=1)=>x.toLocaleString('fi-FI',{maximumFractionDigits:d}),rgb=k=>`rgb(${COL[k]})`;
/* ---------- havainnot ---------- */
const hourNow=()=>Math.floor(Date.now()/36e5)*3600,iso=s=>new Date(s*1000).toISOString().slice(0,19)+'Z';
async function fetchObs(){
 const h=hourNow(),m=new Map,add=(lat,lon,n,t,v,met)=>{if(!isFinite(v)||!isFinite(lat)||!isFinite(lon)||lat<54.9||lon<4||lon>31.9)return;const k=lat.toFixed(3)+lon.toFixed(3);if(!m.has(k))m.set(k,{lat,lon,n,met,o:[]});m.get(k).o.push([t,v])};
 const fmi=get(`https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::observations::weather::simple&bbox=19,59.4,31.8,70.2&parameters=n_man&timestep=60&starttime=${iso(h-PAST*3600)}&endtime=${iso(h)}`,'text').then(x=>{
  const d=new DOMParser().parseFromString(x,'text/xml'),g=(e,n)=>e.getElementsByTagNameNS('*',n)[0]?.textContent.trim()||'';let n=0;
  for(const e of d.getElementsByTagNameNS('*','BsWfsElement')){const[a,o]=g(e,'pos').split(/\s+/).map(Number),v=parseFloat(g(e,'ParameterValue'));if(v>=0&&v<=9){add(a,o,'',Date.parse(g(e,'Time'))/1000,Math.min(v,8)/8);n++}}if(!n)throw Error('tyhjä')});
 const smhi=get('https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/16/station-set/all/period/latest-hour/data.json').then(j=>{
  for(const s of j.station||[])for(const v of s.value||[]){const x=parseFloat(v.value);if(x>=0&&x<=113)add(+s.latitude,+s.longitude,String(s.name).replace(/ (A|Aut)$/,''),v.date/1000,Math.min(x,100)/100)}});
 // lentokentän säähavainto kertoo vain noin 3–4 km:n alapuoliset pilvet
 const met=Promise.allSettled([0,1,2,3,4].map(i=>get('https://api.met.no/weatherapi/tafmetar/1.0/metar.txt?icao='+ICAO.filter((_,k)=>k%5===i).map(a=>a.i),'text').then(x=>{let n=0;
  for(const l of x.split('\n')){const q=l.match(/\b(EN[A-Z]{2}) (\d\d)(\d\d)(\d\d)Z (.*)/);if(!q)continue;const a=ICAO.find(z=>z.i===q[1]);if(!a)continue;const c=q[5].split(/ (?:TEMPO|BECMG|NOSIG|RMK)\b/)[0];
   const now=new Date,t=Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-(+q[2]>now.getUTCDate()?1:0),+q[2],+q[3],+q[4])/1000;if(t<h-PAST*3600-1200||t>h+3600)continue;
   let v=-1;for(const z of c.matchAll(/\b(FEW|SCT|BKN|OVC|VV)(\d{3})/g))v=Math.max(v,{FEW:.19,SCT:.44,BKN:.75,OVC:1,VV:1}[z[1]]);if(v<0&&/\b(CAVOK|NSC|NCD|SKC|CLR)\b/.test(c))v=0;if(v<0)continue;
   add(a.lat,a.lon,a.n,t,v,true);n++}return n}))).then(r=>{if(!r.some(x=>x.status==='fulfilled'&&x.value))throw Error('tyhjä')});
 const r=await Promise.allSettled([fmi,smhi,met]);['hav-fi','hav-se','hav-no'].forEach((k,i)=>SRC[k]=r[i].status==='fulfilled');
 const l=[...m.values()].filter(s=>s.o.some(o=>o[0]>=h-3*3600));
 for(const s of l){s.o.sort((a,b)=>b[0]-a[0]);s.r=regionOf(s.lat,s.lon);if(!s.n){let b=1e9;for(const p of PLACES){const d=km(s.lat,s.lon,p.lat,p.lon);if(d<b){b=d;s.n=p.n+(d>4?', '+Math.round(d)+' km':'')}}}}
 return l}
/* ---------- revontulien lähtötiedot ---------- */
let ovAt=0;
async function loadAurora(){
 ovAt=Date.now();const u='https://services.swpc.noaa.gov/',num=v=>v==null||!isFinite(+v)?null:+v,now=Date.now(),S=k=>[()=>{SRC[k]=true},e=>{SRC[k]=false;console.warn(k,e)}];
 const jobs=[
  get(u+'products/noaa-planetary-k-index-forecast.json').then(k=>{const l=k.map(x=>Array.isArray(x)?[x[0],x[1]]:[x.time_tag,x.kp]).map(([t,v])=>[Date.parse(String(t).replace(' ','T').replace(/Z?$/,'Z'))/1000,parseFloat(v)]).filter(x=>isFinite(x[0])&&isFinite(x[1]));if(!l.length)throw Error('tyhjä');AUR.kp=l}).then(...S('kp')),
  get(u+'products/geospace/propagated-solar-wind-1-hour.json').then(j=>{const s=Aurora.parseWind(j),l=s[s.length-1];AUR.wind=Aurora.wind(s,now);if(!l)throw Error('tyhjä');const q=s.slice(-10),m=k=>{const v=q.map(x=>x[k]).filter(isFinite);return v.length?v.reduce((a,b)=>a+b)/v.length:null};AUR.bz=m('bz');AUR.v=m('v');AUR.wt=l.t}).then(...S('tuuli')),
  OV&&Date.now()-OV.at<14*6e4?null:get(u+'json/ovation_aurora_latest.json').then(j=>{const g=new Float32Array(360*181);for(const[o,a,v]of j.coordinates)if(isFinite(o)&&isFinite(a)&&isFinite(v))g[(a+90)*360+((o%360)+360)%360]=v;OV={g,t:Date.parse(j['Forecast Time']),at:Date.now()}}).then(...S('ovation')),
  get(`https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::observations::magnetometer::simple&bbox=19,57,31,70.5&parameters=MAGNX_PT10S_AVG,MAGNY_PT10S_AVG,MAGNZ_PT10S_AVG&starttime=${iso(now/1000-1080)}&endtime=${iso(now/1000)}`,'text').then(x=>{const m=new Map,re=/<gml:pos>\s*([\d.]+)\s+([\d.]+)[\s\S]*?<BsWfs:Time>([^<]+)<[\s\S]*?ParameterName>MAGN([XYZ])[^<]*<[\s\S]*?ParameterValue>([^<]+)</g;let q;
   while(q=re.exec(x)){const v=parseFloat(q[5]);if(!isFinite(v))continue;const k=q[1]+q[2]+q[3];let r=m.get(k);if(!r)m.set(k,r={lat:+q[1],lon:+q[2],t:Date.parse(q[3]),x:NaN,y:NaN,z:NaN});r[q[4].toLowerCase()]=v}
   const l=Aurora.mag([...m.values()],now).filter(s=>s.lat>59.8);if(!l.length)throw Error('tyhjä');AUR.mag=l.sort((a,b)=>b.lat-a.lat)}).then(...S('mag'))];
 await Promise.allSettled(jobs);AV++;aurTables();drawAur();if(mode==='aur')aurMap(true);if(R)list()}
const kpNoaa=ms=>{const k=AUR.kp;if(!k||!k.length)return null;const t=ms/1000-5400;if(t<k[0][0]-5400||t>k[k.length-1][0]+5400)return null;for(let i=0;i<k.length-1;i++)if(t>=k[i][0]&&t<k[i+1][0])return k[i][1]+(k[i+1][1]-k[i][1])*(t-k[i][0])/(k[i+1][0]-k[i][0]);return t<k[0][0]?k[0][1]:k[k.length-1][1]};
// lähitunneille mitattu aurinkotuuli, pidemmälle NOAA:n ennuste
// vanhentunut mittaus ei saa jäädä voimaan, vaikka uusi haku epäonnistuisi
const windOk=()=>AUR.wind&&isFinite(AUR.wind.kp)&&Date.now()-AUR.wt<18e5,mags=()=>AUR.mag.filter(s=>s.r!=null&&Date.now()-s.t<18e5);
const kpAt=ms=>{const a=kpNoaa(ms),w=AUR.wind;if(!windOk())return a;const lead=(ms-Date.now())/36e5;if(lead<-1)return a;const k=.75*Math.exp(-Math.max(lead-1,0)/1.6);return a==null?(lead<2?w.kp:null):a+(w.kp-a)*k};
const live=ms=>OV&&Math.abs(ms-Date.now())<27e5&&Math.abs(OV.t-Date.now())<54e5;
const ovAtP=(lat,lon)=>{const a=Math.floor(lat),o=Math.floor(lon),u=lat-a,v=lon-o,g=(x,y)=>OV.g[(x+90)*360+((y%360)+360)%360];return(g(a,o)*(1-v)+g(a,o+1)*v)*(1-u)+(g(a+1,o)*(1-v)+g(a+1,o+1)*v)*u};
// mitattu magneettinen häiriö lähellä nostaa nykyhetken indeksiä
function magLift(lat,lon,i){let b=i;for(const s of mags()){if(!s.level)continue;const d=Math.abs(Aurora.maglat(lat,lon)-Aurora.maglat(s.lat,s.lon));const f=clamp(1.5-d/1.6,0,1);b=Math.max(b,i+((s.level===2?7.2:4.6)-i)*f)}return b}
function aurNow(lat,lon,ms=Date.now()){const k=kpAt(ms),l=live(ms);if(k==null&&!l)return null;const v=Aurora.view(lat,lon,ms,k,l?{ov:ovAtP}:undefined);return v&&{...v,index:magLift(lat,lon,v.index)}}
const msAt=h=>(D.t0+h*3600)*1000,half=x=>Math.round(x*2)/2,nowH=()=>D?clamp(Math.floor((Date.now()/1000-D.t0)/1800)/2,0,48):0,isNow=h=>half(h)===nowH();
// {index, elev} paikassa p hetkellä h; paikkakuntien taulukot lasketaan taustalla
function aur(p,h){const c=p.av&&p.avv===AV+':'+D.t0?p.av:null;if(isNow(h)){if(p.nv&&p.nvv===AV&&Date.now()-p.nvt<3e5)return p.nv;p.nvv=AV;p.nvt=Date.now();return p.nv=aurNow(p.lat,p.lon)}
 if(c){const a=Math.floor(h),b=Math.min(a+1,48),g=h-a;if(c[2*a]<0||c[2*b]<0)return null;return{index:c[2*a]+(c[2*b]-c[2*a])*g,elev:c[2*(g<.5?a:b)+1]}}
 if(PLACES.includes(p))return undefined;const key=AV+':'+D.t0;if(p.oa?.k!==key)p.oa={k:key,v:{}};if(!(h in p.oa.v))p.oa.v[h]=Aurora.view(p.lat,p.lon,msAt(h),kpAt(msAt(h)));return p.oa.v[h]}
let tabK='';async function aurTables(){if(!D)return;const key=AV+':'+D.t0;if(tabK===key)return;tabK=key;const ms=Array.from({length:HOURS},(_,h)=>msAt(h)),r=await W2('view',{ll:PLACES.flatMap(p=>[p.lat,p.lon]),ms,kp:ms.map(kpAt)});if(key!==AV+':'+D.t0)return;
 const n=PLACES.length;PLACES.forEach((p,i)=>{p.av=new Float32Array(2*HOURS);p.avv=key;for(let h=0;h<HOURS;h++){p.av[2*h]=r[2*(h*n+i)];p.av[2*h+1]=r[2*(h*n+i)+1]}});if(R){list();drawStrip(true);drawAur()}}
/* ---------- ajoajat ---------- */
let DR={};try{localStorage.removeItem('pilvikartta-ajo');DR=JSON.parse(localStorage.getItem('pilvikartta-ajo2'))||{}}catch(e){}
const bkey=b=>b.gps?`gps ${b.lat.toFixed(2)},${b.lon.toFixed(2)}`:b.n;
const drive=(b,p)=>{if(b===p)return{h:0,km:0,ok:true};const t=DR[bkey(b)],r=t&&t[p.n];if(r)return{h:r[0]/60,km:r[1],ok:true};
 if(p.own&&t){let q=null,d=1e9;for(const x of PLACES){const e=km(p.lat,p.lon,x.lat,x.lon);if(e<d&&(t[x.n]||x===b)){d=e;q=x}}if(q&&d<60){const s=t[q.n]||[0,0],e=d*1.35;return{h:s[0]/60+e/62,km:s[1]+e,ok:false}}}
 const d=km(b.lat,b.lon,p.lat,p.lon)*1.33;return{h:d/72,km:d,ok:false}};
async function loadDrive(){
 const b=baseP();if(!b||DR[bkey(b)])return;const l=PLACES.filter(p=>p!==b).sort((x,y)=>km(b.lat,b.lon,x.lat,x.lon)-km(b.lat,b.lon,y.lat,y.lon)).slice(0,98),q=[b,...l].map(p=>p.lon.toFixed(3)+','+p.lat.toFixed(3)).join(';')+'?sources=0&annotations=duration,distance';
 for(const s of['https://router.project-osrm.org/table/v1/driving/','https://routing.openstreetmap.de/routed-car/table/v1/driving/'])try{const j=await get(s+q),o={};
  l.forEach((p,i)=>{const t=j.durations[0][i+1],d=j.distances[0][i+1];if(t!=null&&d!=null)o[p.n]=[Math.round(t/60),Math.round(d/1000)]});if(b.gps)for(const k in DR)if(k.startsWith('gps'))delete DR[k];DR[bkey(b)]=o;try{localStorage.setItem('pilvikartta-ajo2',JSON.stringify(DR))}catch(e){}SRC.ajo=true;if(R){list();drawStrip(true)}return}catch(e){SRC.ajo=false;console.warn(e)}}
