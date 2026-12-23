'use strict';
/* Tietolähteiden tila: hakee pienen näytteen jokaisesta lähteestä selaimessa ja kertoo, toimiiko se. */
(async()=>{
const h=Math.floor(Date.now()/36e5)*36e5,iso=t=>new Date(t).toISOString().slice(0,19)+'Z',ymd=t=>iso(t).replace(/[-:TZ]/g,'').slice(0,12);
const pre=document.getElementById('o'),say=s=>{pre.textContent+=s+'\n'};
const hex=(u,a,n)=>[...u.subarray(a,a+n)].map(x=>x.toString(16).padStart(2,'0')).join('');
function grib(u){ // tiivistelmä ensimmäisistä viesteistä
 const v=new DataView(u.buffer),o=[];let p=0,n=0;
 while(p+16<u.length&&u[p]===71&&u[p+1]===82){const len=v.getUint32(p+12);let q=p+16,s=[];
  while(q<p+len-4){const L=v.getUint32(q),k=u[q+4];
   if(k===1)s.push('ref '+v.getUint16(q+12)+'-'+u[q+14]+'-'+u[q+15]+' '+u[q+16]+'z');
   if(k===3){const t=v.getUint16(q+12);s.push('grid3.'+t+' nx'+v.getUint32(q+30)+' ny'+v.getUint32(q+34)+' '+hex(u,q+14,Math.min(L-14,70)))}
   if(k===4)s.push('prod4.'+v.getUint16(q+7)+' cat'+u[q+9]+' num'+u[q+10]+' unit'+u[q+17]+' ft'+v.getUint32(q+18));
   if(k===5)s.push('data5.'+v.getUint16(q+9)+' n'+v.getUint32(q+5)+' R'+v.getFloat32(q+11)+' E'+v.getInt16(q+15)+' D'+v.getInt16(q+17)+' bits'+u[q+19]);
   if(k===6)s.push('bitmap'+u[q+5]);
   q+=L}
  if(n<3||n%2===0&&n<8)o.push('  msg'+n+' disc'+u[p+6]+' len'+len+' '+s.join(' | '));p+=len;n++}
 return n+' viestiä\n'+o.join('\n')}
const T=[
 ['FMI MEPS hila, pakattu',`https://opendata.fmi.fi/download?producer=harmonie_scandinavia_surface&param=TotalCloudCover,LowCloudCover,MediumCloudCover,HighCloudCover&format=grib2&bbox=9.6,63.3,31.8,71.4&projection=EPSG:4326&gridsize=223,201&starttime=${ymd(h)}&endtime=${ymd(h+36e5)}&timestep=60&packing=grid_simple&bitspervalue=6`,'g'],
 ['FMI MEPS hila',`https://opendata.fmi.fi/download?producer=harmonie_scandinavia_surface&param=TotalCloudCover,LowCloudCover&format=grib2&bbox=9.6,63.3,31.8,71.4&starttime=${ymd(h)}&endtime=${ymd(h+36e5)}&timestep=60`,'g'],
 ['FMI MEPS pisteet',`https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::forecast::meps::surface::point::multipointcoverage&latlon=66.5,25.73&latlon=69.0,20.8&parameters=TotalCloudCover,LowCloudCover,MediumCloudCover,HighCloudCover,Temperature,WindSpeedMS&timestep=60&starttime=${iso(h)}&endtime=${iso(h+72e5)}`,'t',5000],
 ['FMI magnetometrit',`https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id=fmi::observations::magnetometer::simple&parameters=MAGNX_PT1M_AVG&starttime=${iso(Date.now()-9e5)}&endtime=${iso(Date.now())}`,'t',2500],
 ['NOAA aurinkotuuli Maan luona','https://services.swpc.noaa.gov/products/geospace/propagated-solar-wind-1-hour.json','t',700],
 ['EUMETSAT pilvimaski','https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=msg_fes:clm&styles=&format=image/png&srs=EPSG:3857&width=240&height=230&bbox=1068667,8915000,3539960,11487000','i'],
 ['EUMETSAT infrapuna','https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=mtg_fd:ir105_hrfi&styles=&format=image/png&srs=EPSG:3857&width=240&height=230&bbox=1068667,8915000,3539960,11487000','i'],
 ['EUMETSAT yön sumukuva','https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=mtg_fd:rgb_fog&styles=&format=image/png&srs=EPSG:3857&width=240&height=230&bbox=1068667,8915000,3539960,11487000','i'],
 ['Lentokenttien sää, Norja','https://api.met.no/weatherapi/tafmetar/1.0/metar.txt?icao=ENTC','t',500],
 ['OpenFreeMap','https://tiles.openfreemap.org/planet','t',500],
 ['Digitraffic kelikamerat','https://tie.digitraffic.fi/api/weathercam/v1/stations','t',900],
 ['OSRM (FOSSGIS)','https://routing.openstreetmap.de/routed-car/table/v1/driving/25.73,66.50;24.16,67.60;27.54,68.66?sources=0&annotations=duration,distance','t',500]];
for(const[n,url,k,m]of T){const a=performance.now();
 try{const r=await fetch(url),b=new Uint8Array(await r.arrayBuffer());say(`## ${n}: ${r.status} ${r.headers.get('content-type')} ${b.length} tavua ${Math.round(performance.now()-a)} ms`);
  if(k==='g')say(b[0]===71?grib(b):new TextDecoder().decode(b.subarray(0,600)));
  else if(k==='t')say(new TextDecoder().decode(b.subarray(0,m)));
  else{const im=await createImageBitmap(new Blob([b])),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data,q={};for(let i=0;i<d.length;i+=4){const s=d[i]+','+d[i+1]+','+d[i+2]+','+d[i+3];q[s]=(q[s]||0)+1}
   say('värejä '+Object.keys(q).length+': '+Object.entries(q).sort((x,y)=>y[1]-x[1]).slice(0,8).map(e=>e.join(' x')).join(' ; '));c.title=n;document.getElementById('k').append(c)}}
 catch(e){say(`## ${n}: EI ${e} ${Math.round(performance.now()-a)} ms`)}}
say('VALMIS')})();
