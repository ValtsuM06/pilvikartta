/* ---------- kartan käyttö ---------- */
const mk=(cls)=>{const e=document.createElement('div');e.className=cls;return e};let pin=null,gps=null;
map.on('click',e=>{if(!R)return;const q=(l,d)=>map.getLayer(l)?map.queryRenderedFeatures([[e.point.x-d,e.point.y-d],[e.point.x+d,e.point.y+d]],{layers:[l]}):[],P2=c=>map.project([c[1],c[0]]).dist(e.point);
 if(extra&&mode==='cloud'){const s=q('asemat',12)[0];if(s){hint(s.properties.t);return}}
 let b=null,bd=26;for(const p of PLACES)if(on[p.r]){const d=P2([p.lat,p.lon]);if(d<bd){bd=d;b=p}}
 if(OWN.v){let o=null,od=Math.min(map.getZoom()<6.5?bd-3:bd+4,24);for(const x of OWN.l){const d=P2(x);if(d<od){od=d;o=x}}if(o)b=ownPt(o)}
 const{lat,lng}=e.lngLat;if(!b){const r=regionOf(lat,lng);if(!r)return;let v=null;const f=q('kylat',16)[0]||q('tunturit',14)[0];if(f)v=f.properties['name:fi']||f.properties['name:latin']||f.properties.name;b={n:v||'Valittu kohta',lat,lon:lng,r}}pick(b)});
map.on('mousemove',e=>{map.getCanvas().style.cursor=OWN.v&&map.getLayer('omat')&&map.queryRenderedFeatures(e.point,{layers:['omat']}).length?'pointer':''});
function setFull(v){document.body.classList.toggle('full',v);$('full').setAttribute('aria-pressed',v);$('full').setAttribute('aria-label',v?'Pienennä kartta':'Suurenna kartta');$('full').querySelector('path').setAttribute('d',v?'M8 2v6H2M12 18v-6h6':'M2 8V2h6M18 12v6h-6');map.resize()}
$('full').onclick=()=>setFull(!document.body.classList.contains('full'));$('zin').onclick=()=>map.zoomIn({},{own:true});$('zout').onclick=()=>map.zoomOut({},{own:true});
// oma sijainti haetaan vain painalluksesta
const locate=()=>new Promise((k,e)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>k(p.coords),e,{enableHighAccuracy:true,timeout:15000,maximumAge:6e4}):e(Error('ei tukea')));
async function useGps(go){try{const c=await locate();GPS={n:'Oma sijainti',lat:c.latitude,lon:c.longitude,gps:true,r:regionOf(c.latitude,c.longitude)};if(!gps)gps=marker(mk('gps'));gps.setLngLat([GPS.lon,GPS.lat]).addTo(map);$('loc').classList.add('on');if(go)map.easeTo({center:[GPS.lon,GPS.lat],zoom:Math.max(map.getZoom(),8)});return GPS}
 catch(e){hint(e.code===1?'Sijainnin käyttö on estetty. Salli se selaimen asetuksista.':'Sijaintia ei saatu.');return null}}
$('loc').onclick=()=>useGps(true);
/* omat katselupaikat: tallessa vain tässä laitteessa */
const OK='pilvikartta-omat';let OWN={v:true,l:[]};
try{const o=JSON.parse(localStorage.getItem(OK));if(o&&Array.isArray(o.l))OWN=o}catch(e){}
/*PARSE*/
const OPT=new Map,ownPt=o=>{const k=o[0]+','+o[1];if(OPT.has(k))return OPT.get(k);const[lat,lon,n,x]=o;let b=null,d=1e9;for(const p of PLACES){const q=km(lat,lon,p.lat,p.lon);if(q<d){d=q;b=p}}const t=`${Math.round(d)} km, ${b.n}`,gen=!n||/^(lisätty merkki|dropped pin|pudotettu)/i.test(n),p={lat,lon,x,own:true,gen,near:t,n:gen?`Katselupaikka, ${t}`:n,r:b.r};OPT.set(k,p);return p};
function drawOwn(){
 const n=OWN.l.length;$('ownT').hidden=!n;$('ownT').setAttribute('aria-pressed',OWN.v);$('ownV').checked=OWN.v;$('ownC').hidden=$('ownX').hidden=!n;$('ownK').hidden=!!n;$('kind').hidden=!n;if(!n&&kindL==='o')kindL='t';
 $('ownS').textContent=n?`${n} paikkaa tallennettu. Paina paikkaa kartalla, niin näet sen taivaan ja ajoreitin.`:'Katselupaikat ovat lukittu lista. Avaa se saamallasi linkillä.';
 put('own',FC(OWN.v?OWN.l.map(o=>pt(o[1],o[0],{})):[]))}
const saveOwn=()=>{try{localStorage.setItem(OK,JSON.stringify(OWN));return true}catch(e){return false}},showOwn=v=>{OWN.v=v;saveOwn();drawOwn()};
$('ownT').onclick=()=>showOwn(!OWN.v);$('ownV').onchange=e=>showOwn(e.target.checked);
$('ownX').onclick=()=>{if($('ownX').dataset.sure){OWN={v:true,l:[]};saveOwn();drawOwn();list();delete $('ownX').dataset.sure;$('ownX').textContent='Poista tästä laitteesta';if(location.hash)history.replaceState(null,'',location.pathname+location.search)}else{$('ownX').dataset.sure=1;$('ownX').textContent='Vahvista poisto'}};
$('ownF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let l=[];try{l=parseList(await f.text())}catch(x){console.warn(x)}
 if(!l.length){$('ownS').textContent='Tiedostosta ei löytynyt paikkoja. Tarkista, että valitsit oikean tiedoston.';return}
 OWN={v:true,l};const ok=saveOwn();drawOwn();list();if(!ok)$('ownS').textContent=`${l.length} paikkaa näkyy kartalla, mutta niitä ei voitu tallentaa tähän selaimeen.`};
// lista on julkisella sivulla vain salattuna; avain kulkee linkissä #-merkin jälkeen eikä lähde palvelimelle
async function unlock(t,quiet){
 const m=String(t).trim().match(/(?:^|#|=)([\w-]{22})$/);if(!m){if(!quiet)$('ownS').textContent='Linkki ei kelpaa. Tarkista, että kopioit sen kokonaan.';return false}
 try{const b=Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0)),r=await fetch('paikat.bin',{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);const d=new Uint8Array(await r.arrayBuffer()),k=await crypto.subtle.importKey('raw',b,'AES-GCM',false,['decrypt']);
  const l=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},k,d.slice(12))));OWN={v:OWN.l.length?OWN.v:true,l};saveOwn();drawOwn();if(location.hash.slice(1)!==m[1])history.replaceState(null,'','#'+m[1]);return true}
 catch(e){console.warn(e);if(!OWN.l.length)$('ownS').textContent=e.name==='OperationError'?'Avain ei avaa listaa.':'Listaa ei saatu ladattua. Tarkista verkkoyhteys ja yritä uudelleen.';return false}}
$('ownO').onclick=()=>unlock($('ownP').value);$('ownP').onkeydown=e=>{if(e.key==='Enter')unlock(e.target.value)};
addEventListener('hashchange',()=>{if(location.hash.length===23)unlock(location.hash)});
/* ---------- aika ---------- */
let raf=0,satTimer=0;const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function setT(h,now){cur=h;follow=isNow(h);$('t').value=half(h);cancelAnimationFrame(raf);const a=shown,t=performance.now();
 if(now||still()||!ready){shown=h;paint();drawStations();ui();return}
 const f=n=>{const k=clamp((n-t)/280,0,1);shown=a+(h-a)*(1-(1-k)**2);paint();if(k<1)raf=requestAnimationFrame(f);else{shown=h;paint();drawStations()}};raf=requestAnimationFrame(f);ui()}
$('t').oninput=e=>{stop();setT(+e.target.value)};
// iPhone siirtää liukua vain ohuesta kahvasta, joten koko aikajana kuuntelee sormea itse
for(const[b,i]of[['fcbar','t'],['satbar','st']]){const w=$(b),r=$(i);let on=false;const go=e=>{const q=(b==='fcbar'?$('strip'):w.querySelector('.track')).getBoundingClientRect(),s=+r.step,v=clamp(Math.round((+r.min+clamp((e.clientX-q.left)/q.width,0,1)*(r.max-r.min))/s)*s,+r.min,+r.max);if(v!==+r.value){r.value=v;r.dispatchEvent(new Event('input'))}};
 w.addEventListener('pointerdown',e=>{if(e.button)return;on=true;try{w.setPointerCapture(e.pointerId)}catch(x){}r.focus({preventScroll:true});go(e);e.preventDefault()});w.addEventListener('pointermove',e=>{if(on)go(e)});for(const t of['pointerup','pointercancel','lostpointercapture'])w.addEventListener(t,()=>{on=false})}
const stop=()=>{playing=false;$('play').textContent='Toista'};
function satPlay(){clearTimeout(satTimer);if(!playing||mode!=='sat')return;const n=satMax()+1;let i=si;for(let k=0;k<n;k++){i=(i+1)%n;if(i>12||SF[i].ok)break}showSat(i);satTimer=setTimeout(satPlay,i===12||i===n-1?1200:i>12?170:380)}
$('st').oninput=e=>{stop();showSat(+e.target.value)};
$('play').onclick=()=>{if(playing){stop();if(mode!=='sat')setT(half(shown));return}if(mode!=='sat'&&!R)return;playing=true;$('play').textContent='Pysäytä';if(mode==='sat'){satPlay();return}cancelAnimationFrame(raf);follow=false;if(cur>=48){shown=cur=nowH()}let last=performance.now(),was=-1;drawStations();
 const f=n=>{if(!playing)return;shown=Math.min(shown+Math.min(n-last,100)/560,48);last=n;paint();const r=half(shown);if(r!==was){was=cur=r;$('t').value=r;ui(true)}if(shown>=48){stop();ui()}else requestAnimationFrame(f)};requestAnimationFrame(f)};
/* ---------- valinnat ---------- */
const press=(g,a,v)=>{for(const b of $(g).children)b.setAttribute('aria-pressed',b.dataset[a]===v)};
function legend(){const L=$('legend');
 if(mode==='cloud'){L.innerHTML=[[['full','Täysin kirkas','pilveä alle 10 %'],['clear','Selkeä','10–40 %'],['fair','Melko selkeä','40–60 %']],flat?[['cloud','Pilvinen','yli 60 %']]:[['high','Yläpilvi','yli 8 km'],['mid','Keskipilvi','3–8 km'],['low','Alapilvi','alle 3 km']]].map((r,i)=>`<div class="row">${r.map(([k,n,x])=>`<div class="c" style="border-color:${rgb(k)}">${n} <small>${x}</small></div>`).join('')}${i?'':`<button id="flat">${flat?'Näytä':'Piilota'}<br>korkeudet</button>`}</div>`).join('');
  $('flat').onclick=()=>{flat=!flat;legend();$('flat').focus({preventScroll:true});paint();list();savePrefs()};return}
 if(mode==='aur'){const ms=D&&!isNow(shown)?msAt(half(cur)):Date.now(),k=kpAt(ms);L.innerHTML=`<div class="ramp"><i></i><div><span>${k==null&&!live(ms)?'Ei ennustetta tälle ajalle':'Revontuli-indeksi 0–10'}</span><button id="veil">${veil?'Piilota pilvet':'Näytä pilvet'}</button></div></div>`;$('veil').onclick=()=>{veil=!veil;legend();paint();savePrefs()};return}
 L.innerHTML=`<div class="one">${si<=12?'Lämpökuva: mitä vaaleampi, sitä korkeampi pilvi.':'Kuvien jälkeen jatkuu oma ennuste.'}</div>`}
function setMode(m){if(m===mode)return;mode=m;press('modes','m',m);stop();$('satbar').hidden=m!=='sat';$('fcbar').hidden=m==='sat';si=12;applyMode();legend();
 if(m==='aur'){if(Date.now()-ovAt>6e5)loadAurora();aurMap()}else amRun++;paint();if(m==='sat'){satT=0;loadSat()}else ui();drawStations()}
$('modes').onclick=e=>{const m=e.target.dataset.m;if(!m)return;setMode(m);if(m==='aur')view('aurora');else if(m==='cloud'&&!document.querySelector('[data-view=aurora]').hidden)view('places')};
$('regions').onclick=e=>{const r=e.target.dataset.r;if(!r)return;const n=Object.values(on).filter(Boolean).length;if(on[r]&&n===3){for(const k in on)on[k]=k===r}else if(on[r]&&n===1){for(const k in on)on[k]=true}else on[r]=!on[r];
 VIEW=null;regs();fitAll({duration:still()?0:700});ui();list();drawStrip(true);savePrefs()};
function regs(){for(const b of $('regions').children)b.setAttribute('aria-pressed',on[b.dataset.r]);drawMask();labels();drawStations()}
$('extra').onchange=e=>{extra=e.target.checked;if(mode!=='cloud')setMode('cloud');if(extra&&D&&!isNow(cur)){stop();setT(nowH())}paint();drawStations()};
function view(v){press('views','v',v);for(const x of document.querySelectorAll('[data-view]'))x.hidden=x.dataset.view!==v;document.querySelector('main').scrollTop=0;if(v==='aurora')drawAur();if(v==='places')hero()}
$('views').onclick=e=>{const v=e.target.dataset.v;if(!v)return;view(v);if(v==='aurora')setMode('aur');else if(mode==='aur')setMode('cloud')};
$('kind').onclick=e=>{const k=e.target.dataset.k;if(!k)return;kindL=k;list();savePrefs()};
const base=$('base');base.innerHTML='<option>Oma sijainti</option>'+[['fi','Suomi'],['se','Ruotsi'],['no','Norja']].map(([r,n])=>`<optgroup label="${n}">${PLACES.filter(p=>p.r===r).sort((a,b)=>a.n.localeCompare(b.n,'fi')).map(p=>`<option>${p.n}</option>`).join('')}</optgroup>`).join('');
base.value=PLACES.some(p=>p.n===prefs.base)?prefs.base:'Rovaniemi';let lastBase=base.value;if(prefs.drv)$('drv').value=prefs.drv;if(!$('drv').value)$('drv').value='3';
function baseP(){return base.value==='Oma sijainti'&&GPS?GPS:PLACES.find(p=>p.n===base.value)||PLACES.find(p=>p.n===lastBase)}
// lähtöaika: seuraava kerta, kun kello on valittu (Suomen aikaa)
const mins=ms=>{const[a,b]=clock(ms).split('.');return a*60+ +b},depFrom=v=>{const[a,b]=v.split(':').map(Number),now=Math.floor(Date.now()/6e4)*6e4;let d=a*60+b-mins(now);if(d<-10)d+=1440;return now+d*6e4};
const setDep=ms=>{DEP=ms;$('dep').value=clock(ms).replace('.',':')};
{const m=mins(Date.now());setDep(prefs.dep>Date.now()-6e5&&prefs.dep<Date.now()+864e5?prefs.dep:m>=1080||m<240?Math.ceil(Date.now()/9e5)*9e5:depFrom('18:00'))}
$('dep').onchange=e=>{if(!e.target.value){setDep(DEP);return}DEP=depFrom(e.target.value);list();savePrefs()};
base.onchange=async()=>{if(base.value==='Oma sijainti'&&!await useGps(false)){base.value=lastBase;return}lastBase=base.value;loadDrive();list();drawStrip(true);drawAur();savePrefs()};$('drv').onchange=()=>{list();drawStrip(true);savePrefs()};
const dur=h=>{const m=Math.round(h*12)*5;return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`};
/* ---------- parhaat paikat ---------- */
// taivas ja revontulet kahden tunnin ajan perilletulosta
function trip(p,b,dep){const w=drive(b,p),arr=dep+w.h*36e5,x=(arr-msAt(0))/36e5;if(x<-.5||x>46)return null;let v=0,rank=0,a=0,na=0,s;const h=half(Math.max(x,0)),q=[];
 for(let i=0;i<5;i++){const z=score(p,Math.min(h+i/2,48));v+=z.v/5;rank+=z.rank/5;if(z.i!=null){a+=z.i;na++}if(!i)s=z.s;q.push(z)}return{p,w,arr,h,v,s,q,rank:rank-.035*w.h,a:na?a/na:null}}
const trips=(dep,l)=>{const b=baseP(),m=+$('drv').value;return(l||PLACES.filter(p=>on[p.r])).filter(p=>drive(b,p).h<=m+.05).map(p=>trip(p,b,dep)).filter(x=>x&&!x.q.some(z=>z.nd)).sort((x,y)=>y.rank-x.rank)};
let TOP=null;
function list(){
 if(!R)return;if(DEP<Date.now()-36e5)setDep(Math.ceil(Date.now()/9e5)*9e5);press('kind','k',kindL);const own=kindL==='o'&&OWN.l.length;
 let l=trips(DEP,own?OWN.l.map(ownPt).filter(p=>on[p.r]):null);if(own){const u=[];for(const x of l){if(u.length>=8)break;if(u.every(y=>km(x.p.lat,x.p.lon,y.p.lat,y.p.lon)>4))u.push(x)}l=u}l=l.slice(0,own?8:6);
 const top=l[0],good=top&&top.v>=.35;TOP=top;
 const past=DEP<Date.now()-6e4;$('besth').textContent=!top?'Ei paikkoja listattavaksi':good?(top.p.gen?`Paras katselupaikka: ${top.p.near}`:`Paras paikka: ${top.p.n}`):'Ei hyvää paikkaa';
 // etsitään samalla, olisiko jokin muu lähtöaika seuraavan vuorokauden aikana selvästi parempi
 let alt=null;for(let i=0;i<48;i++){const d=Math.ceil(Date.now()/18e5)*18e5+i*18e5,x=trips(d)[0];if(x&&(!alt||x.rank>alt.x.rank+.01))alt={d,x}}
 const day=fD.format(DEP)===fD.format(Date.now())?'tänään':'huomenna',P=$('plan');
 const gone=PLACES.filter(p=>on[p.r]&&score(p,clamp(half((DEP-msAt(0))/36e5),0,48)).nd).length/PLACES.filter(p=>on[p.r]).length;P.textContent=!top?(R&&PLACES.every(p=>score(p,nowH()).nd)?'Pilviennustetta ei saatu tälle ajalle.':'Yhtään paikkaa ei ole tämän ajoajan päässä valituilla alueilla. Pidennä ajoaikaa tai valitse useampi maa.'):good?`${past?'Lähdit':'Lähdet '+day} klo ${clock(DEP)} ja olet perillä noin klo ${clock(top.arr)}. Taivaasta on vapaana ${pct(top.v)}${top.a==null?'.':`, revontuli-indeksi on ${fi(top.a)}/10.`}`:`Lähtö ${day} klo ${clock(DEP)}: taivas on perillä pilvinen tai liian valoisa.`;
 // kun mitään hyvää ei ole ajomatkan päässä, kerrotaan missä koko alueella on selkeintä seuraavan vuorokauden aikana
 if(!good&&!(alt&&alt.x.v>=.35)){let q=null;const b0=baseP();for(const p of PLACES)if(on[p.r])for(let i=nowH();i<=Math.min(nowH()+30,48);i++){const z=score(p,i);if(z.v>=.35&&(!q||z.rank>q.z.rank+.02))q={p,z,i}}if(q){const w=drive(b0,q.p),b=document.createElement('button');b.textContent=`Paras koko alueella: ${q.p.n}, ${fW.format(msAt(q.i))} klo ${clock(msAt(q.i))}, ${pct(q.z.v)}${w.h?`, ajomatka ${dur(w.h)}`:''}`;b.onclick=()=>{stop();setT(q.i);back=back||viewNow();pick(q.p);map.easeTo({center:[q.p.lon,q.p.lat],zoom:Math.max(map.getZoom(),7),duration:still()?0:700})};P.append(' ',b)}else P.append(' Selkeää ei ole odotettavissa missään alueella seuraavaan 30 tuntiin.')}
 if(alt&&alt.x.v>=.35&&(!top||alt.x.rank>top.rank+.08)){const b=document.createElement('button');b.textContent=`Parempi lähtöaika: klo ${clock(alt.d)}, ${alt.x.p.n} ${pct(alt.x.v)}`;b.onclick=()=>{setDep(alt.d);list();savePrefs()};P.append(' ',b)}
 if(gone>.15&&top)P.append(' Ennusteesta puuttuu nyt osa, joten vertailu on vajaa. Haku yritetään pian uudelleen.');
 $('list').innerHTML=l.map((x,i)=>{const k=kind(x.s.T,x.s.l,x.s.m,x.s.h);return`<li><button data-i="${i}"><b>${esc(x.p.gen?x.p.near:x.p.n)}</b><em>${pct(x.v)}</em><span>perillä ${clock(x.arr)}, ${NAMES[hue(k)]}${x.s.a<.65?', epävarma':''}</span><span>${x.w.h?`${x.w.ok?'':'noin '}${dur(x.w.h)}, ${Math.round(x.w.km)} km`:'lähtöpaikka'}</span><u>${x.q.map(z=>`<i style="background:${rgb(hue(kind(z.s.T,z.s.l,z.s.m,z.s.h)))};opacity:${.35+.65*z.dark}"></i>`).join('')}</u></button></li>`}).join('');
 for(const e of $('list').querySelectorAll('button'))e.onclick=()=>{const x=l[e.dataset.i];stop();setT(x.h);back=back||viewNow();pick(x.p);map.easeTo({center:[x.p.lon,x.p.lat],zoom:Math.max(map.getZoom(),x.p.own?9:7),duration:still()?0:700})};
 $('note').textContent=!l.length?'':`Prosentti on vapaan taivaan osuus, ja hämärä pienentää sitä. Väripalkki näyttää taivaan kahden tunnin ajalta perilletulosta. Aikajanan vihreä käyrä kertoo, milloin mahdollisuudet ovat parhaat valitulla ajoajalla.${own?' Ajoajat ovat arvioita lähimmän paikkakunnan kautta.':''}`;hero()}
const skyQ=(p,h,ms)=>{const a=aur(p,h);return{lat:p.lat,lon:p.lon,at:(la,lo)=>sample(Math.min(la,71.3),lo,h),sun:Aurora.sun(ms,p.lat,p.lon),index:a?a.index:0,elev:a?a.elev:10,seed:Math.round(p.lat*50+p.lon*70),t:h}};
function hero(){const f=$('heroF');if(!R||!TOP||$('home').hidden||document.querySelector('[data-view=places]').hidden){f.hidden=!TOP;return}f.hidden=false;const x=TOP,h=x.h,ms=msAt(h);Taivas.draw($('hero'),skyQ(x.p,h,ms));$('hero').setAttribute('aria-label','Piirros taivaasta pohjoiseen');$('heroC').textContent=`Arvio näkymästä pohjoiseen perille tullessasi klo ${clock(x.arr)}`}
/* ---------- revontulinäkymä ---------- */
const CH=128;
function drawAur(){
 if(document.querySelector('[data-view=aurora]').hidden&&$('aurt').textContent)return;const p=sel||baseP(),h=half(cur),nw=!D||isNow(h),ms=nw?Date.now():msAt(h),v=D&&!nw?aur(p,h):aurNow(p.lat,p.lon),x=v?v.index:null;
 $('aurh').textContent=`${p.n} klo ${clock(ms)}`;const el=Aurora.sun(ms,p.lat,p.lon),mo=Aurora.moon(ms,p.lat,p.lon);
 $('aurt').innerHTML=x==null?(v===undefined?'Lasketaan.':'Revontuliennustetta ei ole tälle ajalle.'):`<span class="big">${fi(x)}</span>/ 10, ${word(x)}. ${x<1?'Revontulia tuskin näkyy.':v.elev>=60?'Kirkkain kohta on lähes suoraan yläpuolella.':v.elev>=30?`Kirkkain kohta on noin ${Math.round(v.elev/5)*5}° korkeudella pohjoisessa.`:`Revontulet jäävät matalalle, noin ${Math.round(v.elev)}° korkeudelle. Valitse paikka, josta näkee esteettä pohjoiseen.`}${el>-6?` ${nw?'Nyt':'Silloin'} on liian valoisaa.`:el>-11?' Taivas on vielä hämärä.':''}`;
 const wk=windOk()?AUR.wind:null,kn=kpNoaa(Date.now()),row=(v,n,t)=>`<div><dt>${v}</dt><dd>${n}<small>${t}</small></dd></div>`;
 $('idx').innerHTML=[wk==null?'':row('Kp '+fi(wk.kp),'Aurinkotuulen ennuste seuraavaksi tunniksi',wk.kp<2?'Rauhallista.':wk.kp<3.5?'Pohjoisessa hyvät mahdollisuudet.':wk.kp<5?'Vilkasta. Revontulet ulottuvat etelämmäs.':'Myrsky. Revontulia voi näkyä koko Suomessa.'),
  wk==null||AUR.bz==null?'':row(fi(AUR.bz)+' nT','Aurinkotuulen magneettikenttä (Bz)',AUR.bz<=-5?'Selvästi miinuksella: vahvistaa revontulia.':AUR.bz<0?'Hieman miinuksella: auttaa vähän.':'Plussalla: ei vahvista revontulia nyt.'),
  wk==null||AUR.v==null?'':row(fi(AUR.v,0),'Aurinkotuulen nopeus, km/s',AUR.v<400?'Hidas.':AUR.v<550?'Tavallista nopeampi.':'Nopea: hyvä merkki.'),
  kn==null?'':row('Kp '+fi(kn),'NOAA:n ennuste tälle hetkelle','Koko maapallon arvio kolmen tunnin jaksoissa.'),
  row(mo.alt<0?'Ei kuuta':Math.round(mo.illum*100)+' %',mo.alt<0?'Kuu on horisontin alapuolella':'Kuusta valaistuna',mo.alt<0?'Taivas on tältä osin pimeä.':mo.illum>.6&&mo.alt>10?'Kirkas kuu himmentää heikkoja revontulia.':'Ei juuri haittaa.')].join('');
 const M=mags();$('mag').innerHTML=!M.length?'<p class="dim">Magnetometrien mittauksia ei saatu.</p>':`<p>${(m=>m.some(s=>s.level===2)?'Voimakas häiriö: revontulia on todennäköisesti taivaalla juuri nyt.':m.some(s=>s.level===1)?'Häiriötä mitattu: revontulia voi näkyä pohjoisessa.':'Rauhallista. Mittarit eivät näytä merkittävää häiriötä.')(M)}</p><div class="bars">${M.map(s=>`<span>${esc(s.name||'Masi')}</span><span class="tr"><i class="${s.level===2?'y':s.level===1?'g':''}" style="width:${clamp(s.r/s.hi*100,1,100)}%"></i><s style="left:${s.lo/s.hi*100}%"></s></span><span>${Math.round(s.r)}</span>`).join('')}</div><p class="dim">Ilmatieteen laitoksen magnetometrit, klo ${clock(Math.max(...M.map(s=>s.t||0)))}. Kun palkki ylittää pystyviivan, revontulet ovat mahdollisia sillä alueella. Täysi palkki tarkoittaa todennäköisiä.</p>`;
 const c=$('kp'),w=c.clientWidth,q=devicePixelRatio||1;if(!w||!D)return;c.width=w*q;c.height=CH*q;const g=c.getContext('2d');g.scale(q,q);const L0=22,NB=97,bw=(w-L0)/NB,y=v=>104-v*9.4;
 g.font='13px "Alegreya Sans",Optima,sans-serif';g.strokeStyle='#2f3e48';g.fillStyle='#a9b6bb';for(const v of[0,5,10]){g.beginPath();g.moveTo(L0,Math.round(y(v))+.5);g.lineTo(w,Math.round(y(v))+.5);g.stroke();g.fillText(v,2,y(v)+4)}
 const s0=nowH();for(let n=0;n<NB;n++){const i=n/2,a=i<s0?null:aur(p,i),dk=Aurora.sky(msAt(i),p.lat,p.lon,10),X=L0+n*bw;if(a){g.fillStyle=dk<.3?'#3b4a54':a.index>=6?'#e3f2a0':a.index>=2.5?'#3cc28f':'#2b7f67';g.fillRect(X+.4,y(a.index),Math.max(bw-.8,1),y(0)-y(a.index))}
  if(i===h){g.fillStyle='#fff';g.fillRect(X+bw/2-1,6,2,98)}
  const t=clock(msAt(i)).slice(0,2);if(n%2===0&&+t%6===0&&i>0&&i<47){g.textAlign='center';g.fillStyle=t==='00'?'#eef0ea':'#a9b6bb';g.fillText(t==='00'?fW.format(msAt(i)):t,X+bw/2,121);g.textAlign='start'}}}
$('kp').onclick=e=>{const r=e.target.getBoundingClientRect();stop();setT(clamp(Math.floor((e.clientX-r.left-22)/(r.width-22)*97),0,96)/2)};
/* ---------- tarkkuus ---------- */
function drawVer(){
 if(!VER||!VER.n){$('ver').innerHTML='<p class="dim">Pilvihavaintoja ei saatu, joten kaikki mallit ovat lähtöpainoillaan.</p>';return}
 const r=VER.m.filter(x=>x.all).map(x=>({...x,q:x.hit/x.all})).sort((a,b)=>b.q-a.q),row=(n,q,me)=>`<span${me?' class="me"':''}>${n}</span><span class="tr"><i style="width:${q*100}%"></i></span><span>${pct(q)}</span>`;
 $('ver').innerHTML=`<p class="dim">Osuus havaintopaikoista, joilla pilvisyys oli oikein 25 prosenttiyksikön tarkkuudella. Vertailussa ${VER.n} sääasemaa ja lentokenttää. Oma ennuste on laskettu jokaiselle paikalle ilman sen omaa havaintoa.</p><div class="bars">${row('Oma ennuste',VER.hit/VER.n,1)}${r.map(x=>row(x.n,x.q)).join('')}</div>${D.run?`<p class="dim">Tarkan mallin laskenta alkoi klo ${clock(D.run)}. Kaikki haettu klo ${clock(D.saved)}.</p>`:''}`}
function showSrc(){const N={meps:'MEPS 2,5 km',edited:'Ilmatieteen laitoksen ennuste',om:'Kuusi muuta säämallia','hav-fi':'Havainnot, Suomi','hav-se':'Havainnot, Ruotsi','hav-no':'Lentokentät, Norja',mag:'Magnetometrit',tuuli:'Aurinkotuuli',ovation:'NOAA OVATION',kp:'NOAA:n Kp-ennuste',ajo:'Ajoajat'};
 $('src').innerHTML=`<div class="bars">${Object.entries(N).filter(([k])=>k in SRC).map(([k,n])=>`<span>${n}</span><span></span><span${SRC[k]===true?' class="dim"':''}>${SRC[k]===true?'käytössä':SRC[k]==='old'?'aiempi haku':'ei saatu nyt'}</span>`).join('')}</div>`}
/* ---------- aikajana: paras mahdollisuus ajomatkan päässä ---------- */
let CHN=null;
function chances(){const b=baseP(),m=+$('drv').value,l=PLACES.filter(p=>on[p.r]&&drive(b,p).h<=m+.05);CHN=new Float32Array(97);const s=nowH()*2;for(let i=s;i<97;i++){let v=0;for(const p of l){const z=score(p,i/2);v=Math.max(v,z.see*(z.i==null?.5:.25+.75*Math.min(z.i/5,1)))}CHN[i]=v}}
function drawStrip(re){
 const c=$('strip'),w=c.clientWidth,h=64,r=devicePixelRatio||1;if(!w||!D)return;if((re||!CHN)&&R)chances();c.width=w*r;c.height=h*r;const g=c.getContext('2d');g.scale(r,r);const b=baseP(),x=i=>1.5+(w-3)*i/48,bw=(w-3)/96,y0=44;
 for(let i=0;i<97;i++){const el=Aurora.sun(msAt(i/2),b.lat,b.lon),d=clamp((-el-3)/9,0,1),m=(u,v)=>Math.round(u+(v-u)*d);g.fillStyle=`rgb(${m(92,12)},${m(116,19)},${m(128,25)})`;g.fillRect(x(i/2)-bw/2,0,bw+.6,y0)}
 if(CHN){g.beginPath();g.moveTo(x(0),y0);for(let i=0;i<97;i++)g.lineTo(x(i/2),y0-CHN[i]*(y0-5));g.lineTo(x(48),y0);g.closePath();const q=g.createLinearGradient(0,0,0,y0);q.addColorStop(0,'#e3f2a0');q.addColorStop(.45,'#3cc28f');q.addColorStop(1,'#1f6d59');g.fillStyle=q;g.fill()}
 g.font='13px "Alegreya Sans",Optima,sans-serif';g.textAlign='center';for(let i=0;i<HOURS;i++){const t=clock(msAt(i)).slice(0,2);if(+t%6||i<2||i>46)continue;g.fillStyle=t==='00'?'#eef0ea':'#a9b6bb';g.fillText(t==='00'?fW.format(msAt(i)):t,x(i),59);g.fillRect(x(i)-.5,y0,1,3)}}
/* ---------- valittu paikka ---------- */
function pick(p,quiet){if(!quiet&&document.body.classList.contains('full'))setFull(false);sel=p;p.sc=null;if(pin)pin.remove();$('home').hidden=true;pin=marker(mk('pin')).setLngLat([p.lon,p.lat]).addTo(map);spot();if(!quiet)document.querySelector('main').scrollTop=0;extras(p)}
let back=null;const close=()=>{if(back){const v=back;back=null;map.easeTo({...v,duration:still()?0:600})}sel=null;pin?.remove();pin=null;$('home').hidden=false;$('spot').hidden=true;hero();drawAur()};
const WX=new Map;let CAMS=null;
// omasta paikasta lähetetään sääpalveluun vain noin viiden kilometrin tarkkuus
const wxKey=p=>{const d=p.own?1:2;return p.lat.toFixed(d)+','+p.lon.toFixed(d)};
async function extras(p){const key=wxKey(p),t0=hourNow();
 if(!WX.has(key)||WX.get(key).t0!==t0){WX.set(key,{t0,v:null});get(`https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::forecast::edited::weather::scandinavia::point::simple&latlon=${key}&parameters=Temperature,WindSpeedMS&timestep=60&starttime=${iso(t0)}&endtime=${iso(t0+48*3600)}`,'text').then(x=>{const v={},re=/<BsWfs:Time>([^<]+)<[\s\S]*?ParameterName>(\w+)<[\s\S]*?ParameterValue>([^<]+)</g;let q;while(q=re.exec(x)){const h=Math.round(Date.parse(q[1])/36e5),n=parseFloat(q[3]);if(isFinite(n))(v[h]=v[h]||{})[q[2]]=n}if(Object.keys(v).length){WX.set(key,{t0,v});if(sel===p)wxLine(p)}}).catch(e=>console.warn(e))}
 if(p.r==='fi'){try{CAMS=CAMS||get('https://tie.digitraffic.fi/api/weathercam/v1/stations').then(j=>j.features.map(f=>({n:f.properties.name,lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0],p:(f.properties.presets||[]).filter(q=>q.inCollection!==false).map(q=>q.id)})).filter(c=>c.p.length));const c=(await CAMS).map(c=>[c,km(p.lat,p.lon,c.lat,c.lon)]).filter(c=>c[1]<45).sort((a,b)=>a[1]-b[1]).slice(0,2);p.cams=c;if(sel===p)camBox(p)}catch(e){CAMS=null;console.warn(e)}}}
function wxLine(p){const e=$('wx'),q=WX.get(wxKey(p));if(!e||!q||!q.v)return;const x=q.v[Math.round(msAt(half(cur))/36e5)];if(!x||x.Temperature==null){e.textContent='';return}const T=x.Temperature,v=x.WindSpeedMS,s=v==null?'':`, tuulta ${Math.round(v)} m/s`,f=v>1.3&&T<8?13.12+.6215*T-13.956*v**.16+.48669*T*v**.16:null,neg=n=>String(Math.round(n)).replace('-','−');e.textContent=`Lämpötila ${neg(T)} °C${s}.${f!=null&&f<T-2?` Tuntuu kuin ${neg(f)} °C.`:''}`}
function camBox(p){const e=$('cams');if(!e||!p.cams||!p.cams.length)return;const t=Math.floor(Date.now()/3e5);e.innerHTML=`<h2 class="sub">Kelikamerat lähellä</h2><div class="cams">${p.cams.map(([c,d])=>`<a href="https://weathercam.digitraffic.fi/${c.p[0]}.jpg" target="_blank" rel="noopener"><img loading="lazy" alt="Kelikamera, ${esc(c.n)}" src="https://weathercam.digitraffic.fi/${c.p[0]}.jpg?t=${t}"><span>${esc(c.n.replace(/_/g,' ').replace(/^(vt|kt|st|yt)(\d+)/i,'Tie $2'))}, ${Math.round(d)} km</span></a>`).join('')}</div>`}
function spot(light){
 const e=$('spot');e.hidden=!sel||!R;if(e.hidden)return;const p=sel,h=half(cur),x=score(p,h),s=x.s,a=aur(p,h),ix=a?a.index:null,ms=isNow(h)?Date.now():msAt(h);
 if(light&&$('sky')){Taivas.draw($('sky'),skyQ(p,h,ms));$('skyC').textContent=`Arvio näkymästä pohjoiseen klo ${clock(ms)}`;return}
 let bh=0,bv=-1,br=-1;for(let i=nowH();i<=48;i+=.5){const z=score(p,i);if(z.rank>br+.005){br=z.rank;bv=z.v;bh=i}}
 let near=null,nd=60;for(const o of OBS){const d=km(p.lat,p.lon,o.lat,o.lon);if(d<nd){nd=d;near=o}}
 const lp=E.locate(MP,p.lat,p.lon),lm=MM?E.locate(MM,p.lat,p.lon):lp,f=Math.floor(h),vals=MODELS.map((_,m)=>{const A=modelAt(lp,lm,m,f+PAST)[0],Z=modelAt(lp,lm,m,Math.min(f+1,48)+PAST)[0];return A==null?null:Z==null?A:mix1(A,Z,h-f)});
 const nr=p.own||!OWN.v?[]:OWN.l.map(o=>[o,km(p.lat,p.lon,o[0],o[1])]).filter(o=>o[1]<40).sort((a,b)=>a[1]-b[1]).slice(0,4).map(o=>[ownPt(o[0]),o[1]]),w=drive(baseP(),p),open=e.querySelector('details')?.open;
 e.innerHTML=`<div class="sh"><h2>${esc(p.n)}</h2><button id="cl">Takaisin</button></div>
${p.own?`<p class="dim">${p.gen?'':esc(p.near)+'. '}${esc(p.x||'')}</p>`:''}<figure><canvas id="sky" class="sky" role="img" aria-label="Piirros taivaasta pohjoiseen"></canvas><figcaption id="skyC">Arvio näkymästä pohjoiseen klo ${clock(ms)}</figcaption></figure>
<p>${x.nd?`Pilvitietoa ei ole ajalle klo ${clock(ms)}.`:x.dark<.05?`Klo ${clock(ms)} on liian valoisaa revontulille. Taivaasta on vapaana <b>${pct(x.vis)}</b>.`:`Klo ${clock(ms)} taivaasta on vapaana <b>${pct(x.vis)}</b>${s.a<.65?', mutta mallit ovat eri mieltä':''}.`}${ix==null?'':` Revontuli-indeksi on <b>${fi(ix)}</b>/10, ${word(ix)}.`}</p>
<p>${bv>.3?`Paras hetki on ${fW.format(msAt(bh))} klo ${clock(msAt(bh))}, taivaasta vapaana ${pct(bv)}.`:'Seuraavan kahden vuorokauden aikana ei ole selvästi hyvää hetkeä.'}${near?` Lähin havainto (${esc(near.n)}) klo ${clock(near.o[0][0]*1000)}: ${near.met?'alapilveä':'pilveä'} ${pct(near.o[0][1])}.`:''}</p>
<p id="wx"></p><p><a class="go" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(5)},${p.lon.toFixed(5)}">Ajoreitti</a>${w.h>.02?` <span class="dim">&nbsp;${w.ok?'':'noin '}${dur(w.h)}, ${Math.round(w.km)} km</span>`:''}</p>
<h2 class="sub">Pilvet kahden vuorokauden ajalta</h2><canvas id="sky2" role="img" aria-label="Alapilvi ${pct(s.l)}, keskipilvi ${pct(s.m)}, yläpilvi ${pct(s.h)}"></canvas>
<div id="cams"></div>${nr.length?`<h2 class="sub">Omat paikat lähellä</h2><ul class="near">${nr.map((o,i)=>`<li><button data-o="${i}"><span>${esc(o[0].gen?'Katselupaikka '+(i+1):o[0].n)}</span><span class="dim">${Math.round(o[1])} km</span></button></li>`).join('')}</ul>`:''}
<details style="margin-top:16px"${open?' open':''}><summary>Pilvisyys malleittain</summary><div class="bars"><span class="me">Oma ennuste</span><span class="tr"><i style="width:${s.T*100}%"></i></span><span>${pct(s.T)}</span>${MODELS.map((m,i)=>vals[i]==null?'':`<span>${m.n}</span><span class="tr"><i style="width:${vals[i]*100}%"></i></span><span>${pct(vals[i])}</span>`).join('')}</div></details>`;
 for(const q of e.querySelectorAll('[data-o]'))q.onclick=()=>{const o=nr[q.dataset.o][0];pick(o);map.easeTo({center:[o.lon,o.lat],zoom:Math.max(map.getZoom(),10)})};
 $('cl').onclick=close;Taivas.draw($('sky'),skyQ(p,h,ms));wxLine(p);camBox(p);
 // poikkileikkaus: korkeus pystyssä, 48 tuntia vaakana
 const c=$('sky2'),W=c.clientWidth,H2=152,q=devicePixelRatio||1;c.width=W*q;c.height=H2*q;const g=c.getContext('2d');g.scale(q,q);const L0=48,bw=(W-L0)/97,yk=k=>128-k*10.2;
 for(let n=0;n<97;n++){const i=n/2,z=sample(p.lat,p.lon,i),d=clamp((-Aurora.sun(msAt(i),p.lat,p.lon)-3)/9,0,1),X=L0+n*bw,m=(u,v)=>Math.round(u+(v-u)*d);g.fillStyle=`rgb(${m(62,12)},${m(80,19)},${m(91,25)})`;g.fillRect(X,0,bw+.6,128);
  for(const[k,a,b]of[['l',0,3],['m',3,8],['h',8,12]]){g.globalAlpha=clamp(z[k],0,1);g.fillStyle=rgb({l:'low',m:'mid',h:'high'}[k]);g.fillRect(X,yk(b)+1,bw+.6,(b-a)*10.2-2)}g.globalAlpha=1;{const q=kind(z.T,z.l,z.m,z.h);if(!z.nd&&CLR[q]){g.fillStyle=rgb(q);g.fillRect(X,124,bw+.6,4)}}}
 g.fillStyle='#a9b6bb';g.font='13.5px "Alegreya Sans",Optima,sans-serif';for(const k of[3,8])g.fillText(k+' km',2,yk(k)+5);g.fillText('0 km',2,128);g.fillText('12 km',2,14);
 g.textAlign='center';for(let i=0;i<HOURS;i++){const t=clock(msAt(i)).slice(0,2);if(+t%6===0&&L0+2*i*bw<W-14&&i>0){g.fillStyle=t==='00'?'#eef0ea':'#a9b6bb';g.fillText(t==='00'?fW.format(msAt(i)):t,L0+2*i*bw,146)}}
 g.fillStyle='#fff';g.fillRect(L0+2*h*bw+bw/2-1,0,2,128)}
let uiT=0;
function ui(light){if(!R)return;const h=half(cur),ms=msAt(h);if(mode!=='sat')$('when').innerHTML=`<span>${isNow(h)?'Nyt, ':''}${fD.format(ms)} klo ${clock(ms)}</span>`;
 clearTimeout(uiT);const slow=()=>{if(mode==='aur')legend();drawAur();if(sel)spot()};if(light){if(sel)spot(true);return}if(sel)spot(true);uiT=setTimeout(slow,sel||mode==='aur'?90:0);if(!light)drawVer()}
/* ---------- käynnistys ---------- */
for(const b of $('regions').children)b.setAttribute('aria-pressed',on[b.dataset.r]);legend();if(!LITE)map.resize();if(LITE)start();if(VIEW&&!LITE)map.jumpTo(VIEW);else fitAll({duration:0});drawOwn();if(location.hash.length===23)unlock(location.hash,true);load();
new ResizeObserver(()=>{map.resize();if(R){drawStrip();if(sel)spot();else hero();drawAur()}}).observe($('mapbox'));
document.fonts?.ready.then(()=>{if(R){drawStrip();if(sel)spot()}});
let lastNow=0;const again=()=>{if(mode==='sat'&&!playing&&document.visibilityState==='visible')loadSat();if(D&&!playing){const n=nowH();if(n!==lastNow){lastNow=n;if(follow)setT(n,true);else ui()}}if(document.visibilityState!=='visible'||playing||!D||Date.now()<retryAt)return;if(D.t0!==hourNow()||Date.now()-D.saved>TTL)load();else{if(Date.now()-ovAt>(mode==='aur'?3e5:6e5))loadAurora();if(!busy&&Date.now()-obsAt>12*6e4)newObs()}};
document.addEventListener('visibilitychange',again);setInterval(again,6e4);addEventListener('online',()=>load());
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
window.PK={map,get R(){return R},get D(){return D},get VER(){return VER},get SRC(){return SRC},get AUR(){return AUR},OBS:()=>OBS,score,PLACES,E,dg:{MODELS,span,gap,km,stats:stationStats}};
}
