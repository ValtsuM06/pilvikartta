/* Aurora - revontulimalli Pilvikarttaan. Ei verkkoa, ei DOMia. Lähteet, kaavat ja tarkkuus: NOTES.md
   Korkeusmalli: magneettinen leveys (AACGM-v2) -> elektronivuo (Zhang & Paxton 2008) -> kirkkaus katsojan taivaalla -> indeksi 0..10 */
const Aurora=(()=>{
'use strict';
const D=Math.PI/180,RE=6371,J2000=946728000000;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,step=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},wrap=x=>((x+180)%360+360)%360-180;

/* ---------- 1. Geomagneettiset koordinaatit: polynomisovitus AACGM-v2:een (110 km, 2026.97) ---------- */
const MLAT=[65.5451,14.50445,-1.33402,-.40466,-1.35887,1.30055,.0077,.44975,-.13598,-.61027,-.13751,.05232,-.20516,.57703,.03984,-.08701,.11694,.00056,-.23702,-.14551,.08217],MLON=[99.829,8.1954,37.6011,5.0834,-3.7298,2.3296,1.343,-.6404,-1.5685,.825,.0484,-.1698,-.5722,.7608,-.4946,1.9715,-2.3439,.6075,-.6067,-.0066,.1686,1.3719,-1.8099,.8869,-.4705,-.1277,-.1062,-.0616];
// termit järjestyksessä x^s, x^(s-1)y, ... y^s; x=(lat-68)/14, y=(lon-20)/45; Hornerin tapaan aste kerrallaan
const poly=(c,n,lat,lon)=>{
  const x=(clamp(lat,52,84)-68)/14,y=(clamp(lon,-32,72)-20)/45;
  let s=0,i=0;const X=PX;X[0]=1;for(let k=1;k<=n;k++)X[k]=X[k-1]*x;
  for(let d=0;d<=n;d++){let yy=1;for(let k=d;k>=0;k--){s+=c[i++]*X[k]*yy;yy*=y;}}
  return s;
};
const PX=new Float64Array(8);
const maglat=(lat,lon)=>poly(MLAT,5,lat,lon),maglon=(lat,lon)=>poly(MLON,6,lat,lon);
// auringon deklinaatio ja pituuspiiri jonka yllä aurinko on (Astronomical Almanacin lyhyt kaava)
const sunPos=ms=>{
  const n=(ms-J2000)/864e5,g=(357.528+.9856003*n)*D,l=(280.46+.9856474*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=(23.439-4e-7*n)*D;
  return {dec:Math.asin(Math.sin(e)*Math.sin(l)),lon:wrap(Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l))/D-280.46061837-360.98564736629*n)};
};
const MSS=[73.087,.47,-.317,.085,-.586,-.554,-.177,-.219,.134,.234,3.877,.295,-.665,-2.072,-.799,-.663,-.547,.029,-.311,-1.274,-.468,-.165,-.345,.109,.283,.117,.078];
let mssT=NaN,mssV=0;
// magneettinen pituus jossa on keskipäivä (sisältää ajantasauksen ja dipolin kallistuksen)
const noonMlon=ms=>{
  if(ms===mssT)return mssV;
  const s=sunPos(ms),l=s.lon*D,q=s.dec/D/23.44;let r=s.lon,p=1,i=0;
  for(let a=0;a<3;a++){r+=MSS[i++]*p;for(let k=1;k<5;k++){r+=(MSS[i]*Math.cos(k*l)+MSS[i+1]*Math.sin(k*l))*p;i+=2;}p*=q;}
  mssT=ms;return mssV=r;
};
const mlt=(lat,lon,ms)=>(((maglon(lat,lon)-noonMlon(ms))/15+12)%24+24)%24;

/* ---------- 2. Revontulisoikio: Zhang & Paxton 2008, elektronien energiavuo erg/cm2/s ---------- */
// 6 Kp-luokkaa; luokassa 13 riviä (vakio, cos1..6, sin1..6) x A,B,C,D
const ZP=[
[3.2403,18.2216,2.8442,1.8337,1.3291,6.0779,.2931,-.3873,.421,-1.3235,-.5384,.0095,.478,.2554,.2729,.0548,-.3674,.098,.295,-.0114,.0558,.0076,-.0457,-.0435,-.0557,-.005,.0073,.0563,-.1915,1.3813,.8134,.1214,.0803,-.0212,-.3735,-.2902,-.4206,-.124,-.0874,.2792,-.0354,.3416,-.0607,-.1764,-.2017,-.1074,.168,.0401,-.0298,.2864,-.0457,-.1215],
[6.3012,19.8824,2.9663,1.8561,3.2522,6.5578,.8165,-.3103,-.2115,-1.5086,-.356,.0363,.3216,.5458,.3101,.0575,-.3237,-.0926,.0969,-.0305,.1705,-.0363,-.053,.0658,.092,-.0802,-.0685,.0047,-.6934,1.6156,.7958,-.066,-.1779,-.0385,-.4427,-.3615,-.3676,-.1844,-.1515,.1821,-.0095,.2427,.0079,-.1547,-.2509,-.1504,.1311,.0449,-.0501,.189,-.0278,-.0735],
[9.5988,21.4793,3.1927,1.9755,5.1431,6.6075,1.2271,-.3518,-1.7372,-1.2567,-.0055,-.0144,-.2231,.3452,.1229,-.0292,.0423,-.0565,.0573,-.0338,-.0123,-.1577,-.0563,.0388,.0081,.2253,.0956,.0576,-.6726,1.2165,.4362,-.1477,-.0728,-.2301,-.5029,-.239,.12,-.3521,-.2906,.1048,.0466,.2227,.0514,-.101,-.4558,-.0386,.076,-.0255,-.155,.1311,.0308,-.0629],
[12.2468,23.5111,3.7091,2.1764,7.0482,6.1681,1.3843,-.4713,-3.0929,-.7124,.19,-.0948,-1.2936,.2641,.0648,-.1372,.0884,-.2603,-.0046,-.051,-.0274,.0211,.0296,.0341,-.2724,.2261,.1238,-.0057,-1.0729,1.0434,.4867,-.2833,.183,-.3089,-.4397,-.0853,.6604,-.6493,-.3369,.0876,.1006,.3886,.2039,.0708,-.3857,-.0406,.0023,-.0345,-.3237,-.0072,.036,-.0328],
[17.1855,27.1978,5.167,2.5417,11.3236,5.3379,1.1496,-.6063,-1.2886,-1.1071,.0677,.0137,-.8854,.3889,-.1339,-.0624,1.217,-.4494,-.0979,.0024,.9937,-.2346,-.2247,.0624,.3355,.3541,.0703,.0125,-1.8969,-.79,.0108,-.3076,-1.5002,.594,.2318,.0775,-.4723,-.7038,-.1693,-.104,-1.8747,.4505,.5259,-.0402,-.8323,.286,.185,-.0989,.1062,-.4847,-.269,.0636],
[33.4354,30.6886,5.9309,4.1004,24.2696,3.9275,.3239,-.4237,-4.054,-2.4441,-.9603,-.1556,-5.0305,1.8124,.2339,.2189,-1.7501,-.2254,.4168,-.0094,-.8196,.4044,-.1198,-.0095,-.7521,-1.2894,-.5288,.0897,-5.9059,-2.6265,.8512,-.6852,-.1671,3.0069,.9359,-.0488,2.8624,-2.5031,-1.2187,.3298,.9154,.7057,.1745,.1315,1.5993,-.155,-.33,-.1827,.9163,-.7857,-.2457,.2986]],KC=[.75,2.25,3.75,5.25,7,9];
const hp=k=>k<=5?38.66*Math.exp(.1967*k)-33.99:4.592*Math.exp(.4731*k)+20.47;
const HC=KC.map(hp),M0=45,DM=.5,NM=90,NT=96;
const epst=(j,mlat,t)=>{
  const c=ZP[j],p=[c[0],c[1],c[2],c[3]];
  for(let n=1;n<7;n++){const C=Math.cos(n*t*Math.PI/12),S=Math.sin(n*t*Math.PI/12);for(let q=0;q<4;q++)p[q]+=c[n*4+q]*C+c[(n+6)*4+q]*S;}
  const x=90-Math.abs(mlat)-p[1];
  return Math.max(0,p[0]*Math.exp(x/p[2])/(1+Math.exp(x/p[3]))**2);
};
const TAB=[];                                    // [luokka] -> taulukko (NT+1) x (NM+1), tehdään tarvittaessa
const tab=j=>{
  if(TAB[j])return TAB[j];
  const a=new Float32Array((NT+1)*(NM+1));
  for(let t=0;t<=NT;t++)for(let m=0;m<=NM;m++)a[t*(NM+1)+m]=epst(j,M0+m*DM,t*24/NT);
  return TAB[j]=a;
};
// Kp:n sijoitus luokkien väliin puolipallon tehon mukaan (kuten artikkelissa)
let kpIn=NaN,kA=null,kB=null,kF=0;
const setKp=kp=>{
  kp=clamp(+kp,0,9);if(kp===kpIn)return;
  let j=0;while(j<4&&kp>KC[j+1])j++;
  kpIn=kp;kA=tab(j);kB=tab(j+1);kF=(hp(kp)-HC[j])/(HC[j+1]-HC[j]);
};
const look=(mlat,t)=>{
  const m=(clamp(mlat,M0,M0+NM*DM-.001)-M0)/DM,h=t*NT/24,i=m|0,k=Math.min(h|0,NT-1),u=m-i,v=h-k,o=k*(NM+1)+i,p=o+NM+1;
  const a=(1-v)*((1-u)*kA[o]+u*kA[o+1])+v*((1-u)*kA[p]+u*kA[p+1]),b=(1-v)*((1-u)*kB[o]+u*kB[o+1])+v*((1-u)*kB[p]+u*kB[p+1]);
  const q=a+(b-a)*kF;return q>0?q:0;
};
const oval=(mlat,t,kp)=>{setKp(kp);return look(Math.abs(mlat),((t%24)+24)%24);};

/* ---------- 3. Mitä maasta näkyy ---------- */
const EL=[5,7.5,11,16,23,33,47,66],AZ=[0,40,-40,80,-80,180,135,-135],HT=[110,140,180],HW=[.5,.3,.2];
const KEXT=.25,HATM=8.4;                         // mag/ilmamassa; ilmakehän skaalakorkeus km
// kalibroidut vakiot (NOTES.md): asteikko, jyrkkyys, koko taivaan paino, hajavalon osuus
const VC={vs:2.9,p:1.45,mix:0.5,df:0.15};
// geometria valmiiksi: etäisyyskulma g (rad), kirkkauskerroin w
const GEO=EL.map(e=>{
  const s=Math.sin(e*D),c=Math.cos(e*D),r=RE/HATM,X=Math.sqrt((r*s)**2+2*r+1)-r*s,T=10**(-.4*KEXT*(X-1))*step((e-3)/6);
  return HT.map((h,i)=>{const k=RE*c/(RE+h);return {g:Math.acos(k)-e*D,w:HW[i]*T*(1-VC.df+VC.df/Math.sqrt(1-k*k))};});
});
const SAz=AZ.map(a=>Math.sin(a*D)),CAz=AZ.map(a=>Math.cos(a*D)),OMEGA=EL.map((e,i)=>Math.cos(e*D)*((EL[i+1]||80)-(EL[i-1]||4))/2);
// kirkkaus -> indeksi 0..10, monotoninen ja kyllästyvä; V=VC.vs antaa 5
const toIndex=V=>{const q=V>0?Math.pow(V/VC.vs,VC.p):0;return 10*q/(1+q);};
const OVK=0.17,OVW=.5;                       // NOAA:n 1 % ~ OVK erg/cm2/s; paino suhteessa Kp-malliin
const raw=(lat,lon,ms,kp,opt)=>{
  const ov=opt&&opt.ov,hasK=kp!=null&&isFinite(kp);
  if(!hasK&&!ov)return null;
  if(hasK)setKp(kp);
  const nm=noonMlon(ms),sl=Math.sin(lat*D),cl=Math.cos(lat*D);
  // magneettinen pohjoissuunta = maglat-gradientti
  const gn=maglat(lat+.5,lon)-maglat(lat-.5,lon),ge=(maglat(lat,lon+.5)-maglat(lat,lon-.5))/cl,gl=Math.hypot(gn,ge)||1,cd=gn/gl,sd=ge/gl;
  const flux=(la,lo)=>{
    let q=0;
    if(hasK)q=look(maglat(la,lo),(((maglon(la,lo)-nm)/15+12)%24+24)%24);
    if(ov){let p=ov(la,lo);if(p!=null&&isFinite(p)){p=Math.max(0,p)*OVK;q=hasK?q+(p-q)*OVW:p;}}
    return q;
  };
  let zen=flux(lat,lon),best=zen,bEl=90,bAz=0,sum=zen*.06,wsum=.06;
  for(let a=0;a<AZ.length;a++){
    const ca=CAz[a]*cd-SAz[a]*sd,sa=SAz[a]*cd+CAz[a]*sd;
    for(let i=0;i<EL.length;i++){
      let V=0;
      for(let k=0;k<3;k++){
        const G=GEO[i][k],sg=Math.sin(G.g),cg=Math.cos(G.g),sp=sl*cg+cl*sg*ca;
        V+=G.w*flux(Math.asin(sp)/D,lon+Math.atan2(sa*sg*cl,cg-sl*sp)/D);
      }
      if(V>best){best=V;bEl=EL[i];bAz=a;}
      sum+=V*OMEGA[i];wsum+=OMEGA[i];
    }
  }
  // aamuyöllä revontuli on enimmäkseen himmeää hajavaloa (OVATION Prime: kirkkaiden kaarien osuus puolittuu klo 23 -> 02 MLT)
  const h=((mlt(lat,lon,ms)-23)%24+24)%24,b=(opt&&opt.boost!=null?+opt.boost:1)*(1-.2*step(h/3)*(1-step((h-12)/4)));
  return {V:b*(best*(1-VC.mix)+VC.mix*sum/wsum),best,elev:bEl,az:AZ[bAz]};
};
const view=(lat,lon,ms,kp,opt)=>{
  const r=raw(lat,lon,ms,kp,opt);if(!r)return null;
  if(r.best<.01)return {index:0,elev:0,dir:'N'};
  const s=Math.abs(r.az)>90;
  return {index:Math.round(toIndex(r.V)*100)/100,elev:r.elev,dir:r.elev>=60?'Z':s?'S':'N'};
};
/* ---------- 4. Aurinkotuuli: Newell ym. 2007 -kytkentä -> Kp-vastine ---------- */
const toMs=x=>{
  if(typeof x==='number')return x<1e11?x*1000:x;
  if(typeof x!=='string')return NaN;
  let s=x.trim().replace(' ','T');if(!/(Z|[+-]\d\d:?\d\d)$/i.test(s))s+='Z';
  return Date.parse(s);
};
const num=x=>{if(x==null||x==='')return NaN;const v=+x;return isFinite(v)&&Math.abs(v)<9998?v:NaN;};
const COL={t:['propagated_time_tag','arrival','time_tag'],v:['speed','proton_speed','v'],by:['by','by_gsm'],bz:['bz','bz_gsm'],bt:['bt'],n:['density','proton_density','n']};
const parseWind=json=>{
  if(typeof json==='string'){try{json=JSON.parse(json);}catch(e){return [];}}
  if(!Array.isArray(json)||!json.length)return [];
  let rows=json;
  if(Array.isArray(json[0])){const h=json[0].map(s=>String(s).trim().toLowerCase());rows=json.slice(1).map(r=>{const o={};if(Array.isArray(r))h.forEach((k,i)=>{o[k]=r[i];});return o;});}
  const pick=(o,ks)=>{for(const k of ks)if(o[k]!=null&&o[k]!=='')return o[k];},m=new Map();
  for(const o of rows){
    if(!o||typeof o!=='object'||o.active===false)continue;
    const t=toMs(pick(o,COL.t));if(!isFinite(t))continue;
    const r={t,v:num(pick(o,COL.v)),by:num(pick(o,COL.by)),bz:num(pick(o,COL.bz)),bt:num(pick(o,COL.bt)),n:num(pick(o,COL.n))};
    if(!(r.v>0))r.v=NaN;if(!(r.bt>=0))r.bt=NaN;if(!(r.n>=0))r.n=NaN;
    m.set(t,r);
  }
  return [...m.values()].sort((a,b)=>a.t-b.t);
};
const dPhi=(v,by,bz)=>Math.pow(v,4/3)*Math.pow(Math.hypot(by,bz),2/3)*Math.pow(Math.abs(Math.sin(Math.atan2(Math.abs(by),bz)/2)),8/3);
const windKp=(phi,v,n)=>{                        // sovitus: OMNI2 x GFZ Kp 1988-2020 (NOTES.md)
  let k,h,s;
  if(isFinite(n)){k=-.874+3.736*Math.log1p(phi/8000)+1.246*(v/400)**2*Math.sqrt(Math.min(n,50)/5);h=5.282;s=.386;}
  else{k=-1.295+5.505*Math.log1p(phi/12000)+1.708*v/400;h=5.495;s=.552;}
  return clamp(k>h?h+(k-h)*s:k,0,9);
};
const wind=(series,nowMs)=>{
  if(!Array.isArray(series))return null;
  const H=36e5,ok=x=>typeof x==='number'&&isFinite(x),lim=nowMs+H;
  const R=[];
  for(const r of series){
    if(!r||!ok(r.t)||r.t>lim||r.t<nowMs-6*H||!ok(r.v)||!(r.v>0)||!ok(r.bz))continue;
    const by=ok(r.by)?r.by:ok(r.bt)?Math.sqrt(Math.max(0,r.bt**2-r.bz**2)):NaN;
    if(ok(by))R.push({t:r.t,v:r.v,by,bz:r.bz,n:ok(r.n)?r.n:NaN});
  }
  if(R.length<3)return null;
  R.sort((a,b)=>a.t-b.t);
  const T=R[R.length-1].t;if(T<nowMs-H)return null;          // yli tunnin vanha
  const gaps=[];for(let i=1;i<R.length;i++)if(R[i].t>R[i-1].t)gaps.push(R[i].t-R[i-1].t);
  gaps.sort((a,b)=>a-b);const dt=Math.max(6e4,gaps[gaps.length>>1]||H),need=Math.min(15,Math.max(1,.25*H/dt));
  // tuntikeskiarvot taaksepäin hetkestä T, painot 0.65^h kuten OVATION Primessa
  let P=0,V=0,N=0,W=0,WN=0;
  for(let h=0;h<4;h++){
    let c=0,v=0,y=0,z=0,n=0,cn=0;
    for(const r of R)if(r.t<=T-h*H&&r.t>T-(h+1)*H){c++;v+=r.v;y+=r.by;z+=r.bz;if(ok(r.n)){n+=r.n;cn++;}}
    if(c<need)continue;
    const w=.65**h;W+=w;V+=w*v/c;P+=w*dPhi(v/c,y/c,z/c);if(cn>=need){N+=w*n/cn;WN+=w;}
  }
  if(W<.99)return null;
  P/=W;V/=W;
  return {kp:Math.round(windKp(P,V,WN>=.99?N/WN:NaN)*100)/100,dphi:Math.round(P),t:T};
};

/* ---------- 5. Magnetometrit: FMI:n R-luku ---------- */
// [nimi, lat, lon, alaraja, yläraja] (FMI:n asemakohtaiset rajat, luettu 22.10.2026, ks. NOTES.md)
const STATIONS=[['Kevo',69.756,27.007,55,165],['Kilpisjärvi',69.058,20.775,61,210],['Ivalo',68.559,27.289,72,275],['Muonio',68.022,23.52,75,300],['Pello',66.904,24.08,73,285],['Ranua',65.896,26.409,70,240],['Oulujärvi',64.511,27.227,68,200],['Mekrijärvi',62.774,30.968,64,150],['Hankasalmi',62.254,26.597,63,140],['Tartto',58.264,26.46,55,100]];
const rAt=(S,end,ten,hasZ)=>{                    // R 10 minuutin ikkunassa joka päättyy hetkeen end
  const st=ten?1e4:6e4,n=ten?60:10;let s=0,w=0,miss=0;
  for(let i=0;i<n;i++){
    const a=S.get(end-i*st),b=S.get(end-(i+1)*st);
    if(!a||!b){miss++;continue;}
    const q=i<n/2?1:.5,z=hasZ?Math.abs(a[2]-b[2]):0;
    s+=q*(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+z);w+=q;
  }
  if(miss>n*.2||!w)return NaN;
  s/=w;
  return ten?Math.max(0,45.4*s*(hasZ?1:1.39)-2.3):s*(hasZ?9.69:13.43);
};
const mag=(rows,nowMs)=>{
  const G=new Map();
  for(const r of rows||[]){
    if(!r)continue;const t=typeof r.t==='number'?r.t:toMs(r.t);
    if(!isFinite(t)||t>nowMs+3e5||r.x==null||r.y==null||!isFinite(r.x)||!isFinite(r.y))continue;
    const k=(+r.lat).toFixed(2)+','+(+r.lon).toFixed(2);let g=G.get(k);
    if(!g)G.set(k,g={lat:+r.lat,lon:+r.lon,S:new Map(),z:0});
    const z=r.z!=null&&isFinite(r.z);if(z)g.z++;
    g.S.set(Math.round(t/1e4)*1e4,[+r.x,+r.y,z?+r.z:NaN]);
  }
  const out=[];
  for(const g of G.values()){
    let near=null,bd=1e9;for(const s of STATIONS){const d=Math.hypot(s[1]-g.lat,(s[2]-g.lon)*Math.cos(g.lat*D));if(d<bd){bd=d;near=s;}}
    const T=[...g.S.keys()].sort((a,b)=>a-b),end=T[T.length-1],ten=T.length>2&&T.filter((t,i)=>i&&t-T[i-1]<=2e4).length>T.length/2,hz=g.z===g.S.size;
    let r=NaN,max=NaN;
    if(nowMs-end<=18e5)r=rAt(g.S,end,ten,hz);
    for(let t=end;t>=end-36e5;t-=3e5){const q=rAt(g.S,t,ten,hz);if(q>max||!(max===max))max=q;}
    const has=isFinite(r);
    out.push({lat:g.lat,lon:g.lon,name:bd<.1?near[0]:null,r:has?Math.round(r):null,lo:near[3],hi:near[4],level:has?(r>=near[4]?2:r>=near[3]?1:0):null,max:isFinite(max)?Math.round(max):null,t:end,est:bd>=.1});
  }
  return out.sort((a,b)=>b.lat-a.lat);
};

/* ---------- 6. Kuu ja aurinko ---------- */
// geometrinen korkeus asteina ilman taittumista; ra-gmst = kohteen pituuspiiri
const altAt=(dec,sl,lat,lon)=>Math.asin(clamp(Math.sin(lat*D)*Math.sin(dec)+Math.cos(lat*D)*Math.cos(dec)*Math.cos((lon-sl)*D),-1,1))/D;
const sun=(ms,lat,lon)=>{const s=sunPos(ms);return altAt(s.dec,s.lon,lat,lon);};
const MOL=[[0,0,1,0,6.288],[2,0,-1,0,1.275],[2,0,0,0,.659],[0,0,2,0,.213],[0,1,0,0,-.186],[0,0,0,2,-.115],[2,0,-2,0,.059],[2,-1,-1,0,.057],[2,0,1,0,.054],[2,-1,0,0,.046],[0,1,-1,0,-.041],[1,0,0,0,-.034],[0,1,1,0,-.031]],MOB=[[0,0,0,1,5.13],[0,0,1,1,.281],[0,0,1,-1,.278],[2,0,0,-1,.173],[2,0,-1,1,.055],[2,0,-1,-1,.046],[2,0,0,1,.033]],MOR=[[0,0,1,0,-3.278],[2,0,-1,0,-.58],[2,0,0,0,-.464],[0,0,2,0,-.091]];
const moon=(ms,lat,lon)=>{
  const n=(ms-J2000)/864e5,d=(297.8502+12.19074912*n)*D,m=(357.5291+.98560028*n)*D,p=(134.9634+13.06499295*n)*D,f=(93.2721+13.22935024*n)*D;
  const S=(a,fn)=>{let s=0;for(const k of a)s+=k[4]*fn(k[0]*d+k[1]*m+k[2]*p+k[3]*f);return s;};
  const l=(218.3165+13.17639648*n+0.0152+S(MOL,Math.sin))*D,b=S(MOB,Math.sin)*D,r=60.363+S(MOR,Math.cos),e=(23.439-4e-7*n)*D;
  const x=Math.cos(b)*Math.cos(l),y=Math.cos(e)*Math.cos(b)*Math.sin(l)-Math.sin(e)*Math.sin(b),z=Math.sin(e)*Math.cos(b)*Math.sin(l)+Math.cos(e)*Math.sin(b);
  const h=altAt(Math.asin(z),wrap(Math.atan2(y,x)/D-280.46061837-360.98564736629*n),lat,lon)*D;
  const g=(357.528+.9856003*n)*D,ls=(280.46+.9856474*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,c=Math.cos(b)*Math.cos(l-ls),R=23481;
  const i=Math.atan2(R*Math.sqrt(1-c*c),r-R*c);
  return {alt:Math.atan2(Math.sin(h)-1/r,Math.cos(h))/D,illum:(1+Math.cos(i))/2};
};

/* ---------- 7. Taivaan pimeys 0..1 ---------- */
const sky=(ms,lat,lon,index)=>{
  const ix=index==null?0:index,h=sun(ms,lat,lon),sf=step((-6-h)/(6-1.5*clamp((ix-4)/4,0,1)));
  if(!sf)return 0;
  const k=moon(ms,lat,lon),faint=clamp((5-ix)/3,.08,1);
  return sf*(1-.5*faint*k.illum**2*step(k.alt/25));
};

return {maglat,maglon,mlt,oval,view,wind,parseWind,mag,STATIONS,sun,moon,sky,_raw:raw};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Aurora;
