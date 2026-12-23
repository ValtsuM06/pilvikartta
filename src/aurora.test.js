// node test.js  - vertaa aurora.js:ää Pythonilla laskettuihin totuusarvoihin (testdata.json) ja opas-odotuksiin
'use strict';
const A=require('./aurora.js'),D=require('./testdata.json'),fs=require('fs');
let fail=0;const ok=(n,c,x='')=>{if(!c)fail++;console.log((c?'ok   ':'FAIL ')+n+(x!==''?'  ['+x+']':''));};
const errs=(rows,f)=>{let m=0,s=0;for(const r of rows){const e=Math.abs(f(r));m=Math.max(m,e);s+=e*e;}return {m,rms:Math.sqrt(s/rows.length),s:'max '+m.toFixed(4)+' rms '+Math.sqrt(s/rows.length).toFixed(4)};};
const near=(a,b,t)=>Math.abs(a-b)<=t;
ok('koko < 25 kB',fs.statSync(__dirname+'/aurora.js').size<25000,fs.statSync(__dirname+'/aurora.js').size);
// 1
let e=errs(D.geo,r=>A.maglat(r[0],r[1])-r[2]);ok('maglat <= 0.1 deg',e.m<=.1,e.s);
e=errs(D.mlt,r=>{const d=A.mlt(r[0],r[1],r[2])-r[3];return ((d+36)%24)-12;});ok('mlt <= 0.1 h',e.m<=.1,e.s);
// 2
e=errs(D.oval,r=>A.oval(r[0],r[1],r[2])-r[3]);ok('oval vs. suora kaava',e.m<.1,e.s);
const edge=(kp,q)=>{for(let m=45;m<75;m+=.05)if(A.oval(m,23.5,kp)>=q)return m;};
const E=[0,1,2,3,4,5,6,7].map(k=>edge(k,1));console.log('     1 erg:n etelareuna MLT 23.5, Kp 0..7:',E.map(x=>x.toFixed(1)).join(' '));
ok('etelareuna Kp 0-1 65-68, Kp 5 58-61, Kp 7 54-57',E[0]<68.5&&E[1]>65&&near(E[5],59.5,1.5)&&near(E[7],55.5,1.5));
// 3
const T={Utsjoki:[69.91,27.03],Kilpisjarvi:[69.05,20.79],Rovaniemi:[66.5,25.73],Oulu:[65.01,25.47],Kajaani:[64.22,27.73]};
const ms=Date.UTC(2026,11,23,21),V=(n,k,o)=>A.view(...T[n],ms,k,o);
const rng=(n,k,a,b)=>{const r=V(n,k);ok(n+' Kp '+k+' indeksi '+a+'-'+b,r.index>=a&&r.index<=b,JSON.stringify(r));};
rng('Utsjoki',1,2.5,4);rng('Utsjoki',2,3,4.6);rng('Kilpisjarvi',1.5,2.5,4.2);rng('Rovaniemi',5,7,8);rng('Oulu',2,1,2.2);rng('Oulu',7,7.8,8.8);rng('Kajaani',1,0,1);
ok('suunnat',V('Oulu',2).dir==='N'&&V('Utsjoki',2).dir==='Z'&&V('Utsjoki',7).dir==='S');
ok('ov nostaa/laskee',V('Oulu',2,{ov:()=>40}).index>V('Oulu',2).index&&V('Oulu',2,{ov:()=>0}).index<V('Oulu',2).index);
ok('boost',V('Oulu',2,{boost:2}).index>V('Oulu',2).index&&V('Oulu',2,{boost:0}).index===0);
ok('kp puuttuu',V('Oulu',null)===null&&V('Oulu',null,{ov:()=>20}).index>0);
for(let i=0;i<5000;i++)A.view(60+i%10,20,ms,3);
let t0=process.hrtime.bigint();for(let i=0;i<20000;i++)A.view(60+(i%97)/10,18+(i%89)/7,ms+(i>>6)*6e5,(i%90)/10);const us=Number(process.hrtime.bigint()-t0)/2e7;ok('nopeus < 50 us',us<50,us.toFixed(1)+' us');
// 4
const H=36e5,now=Date.UTC(2026,11,23,18,0),S=(n,f)=>Array.from({length:n},(_,i)=>({t:now+50*6e4-i*6e4,...f(i)}));
const quiet=A.wind(S(300,()=>({v:350,by:2,bz:2,bt:4})),now),storm=A.wind(S(300,()=>({v:600,by:5,bz:-15,bt:16})),now);
ok('tuuli hiljainen/myrsky',quiet.kp<1.5&&storm.kp>6.5,JSON.stringify([quiet,storm]));
const want=600**(4/3)*Math.hypot(5,15)**(2/3)*Math.sin(Math.atan2(5,-15)/2)**(8/3);ok('dphi = kaava',near(storm.dphi/want,1,.001));
ok('vain 1 h dataa',A.wind(S(55,()=>({v:600,by:5,bz:-15})),now).kp>6.5);
ok('aukot ja NaN',near(A.wind(S(300,i=>i%3?{v:NaN,by:null,bz:-15}:{v:600,by:5,bz:-15}),now).kp,storm.kp,.01));
ok('liian lyhyt / vanha / tyhja -> null',A.wind(S(5,()=>({v:600,by:5,bz:-15})),now)===null&&A.wind(S(300,()=>({v:600,by:5,bz:-15})),now+3*H)===null&&A.wind([],now)===null&&A.wind(null,now)===null);
const h=['time_tag','speed','density','temperature','bx','by','bz','bt','vx','vy','vz','propagated_time_tag'],row=['2026-12-23 17:00:00.000','450.1','5.2','90000','1','-3','-4.5','5.6','-450','1','2','2026-12-23 17:55:00.000'];
const p1=A.parseWind([h,row]),p2=A.parseWind([Object.fromEntries(h.map((k,i)=>[k,i>0&&i<11?+row[i]:row[i].replace(' ','T')+(i?'Z':'')]))]);
ok('parseWind molemmat muodot',p1.length===1&&JSON.stringify(p1)===JSON.stringify(p2)&&p1[0].t===Date.UTC(2026,11,23,17,55)&&p1[0].v===450.1&&p1[0].bz===-4.5&&p1[0].n===5.2,JSON.stringify(p1[0]));
ok('parseWind rikkinainen',A.parseWind('<html>').length===0&&A.parseWind(null).length===0&&isNaN(A.parseWind([h,row.map((x,i)=>i===1?'-9999.9':x)])[0].v));
// 5
const M=D.fmi,rows=[];M.xyz.forEach((v,i)=>{if(v)rows.push({lat:M.lat,lon:M.lon,t:(M.t0+i*M.dt)*1e3,x:v[0],y:v[1],z:v[2]});});
const one=[];for(let i=0;i+6<=M.xyz.length;i+=6){const q=M.xyz.slice(i,i+6).filter(Boolean);one.push({lat:M.lat,lon:M.lon,t:(M.t0+i*M.dt)*1e3,...Object.fromEntries(['x','y','z'].map((k,j)=>[k,q.reduce((s,v)=>s+v[j],0)/q.length]))});}
const cmp=(R,z)=>M.ref.filter(r=>r[0]-M.t0>=610).map(([t,r])=>{const w=R.filter(a=>a.t<t*1e3).map(a=>z?a:{...a,z:undefined}),m=A.mag(w,t*1e3)[0];return [r,m.r];});
const c10=cmp(rows,1),c1=cmp(one,1),c1b=cmp(one,0);
console.log('     FMI:n R / 10 s data / 1 min xyz / 1 min xy:',c10.map((c,i)=>c[0]+'/'+c[1]+'/'+c1[i][1]+'/'+c1b[i][1]).join('  '));
ok('R 10 s datasta (±10 %+3)',c10.every(c=>near(c[0],c[1],.1*c[0]+3)));ok('R 1 min datasta (±40 %+10)',c1.concat(c1b).every(c=>near(c[0],c[1],.4*c[0]+10)));
const mg=A.mag(rows,rows.at(-1).t);ok('mag kentat',mg[0].name==='Muonio'&&mg[0].lo===75&&mg[0].hi===300,JSON.stringify(mg[0]));ok('mag vanha data -> null',A.mag(rows,rows.at(-1).t+H)[0].level===null&&A.mag([],0).length===0);
// 6
e=errs(D.sun,r=>A.sun(r[0],r[1],r[2])-r[3]);ok('aurinko <= 0.05 deg',e.m<=.05,e.s);
e=errs(D.moon,r=>A.moon(r[0],r[1],r[2]).alt-r[3]);ok('kuu korkeus <= 0.5 deg',e.m<=.5,e.s);
e=errs(D.moon,r=>A.moon(r[0],r[1],r[2]).illum-r[4]);ok('kuu valaistus <= 0.01',e.m<=.01,e.s);
// 7
const at=(alt,ix)=>{let t=Date.UTC(2026,9,14,14);while(A.sun(t,65,25.5)>alt)t+=2e4;return A.sky(t,65,25.5,ix);};
ok('hamara 0 / 0.5 / 1',at(-5.9,3)===0&&near(at(-9,3),.5,.03)&&at(-12.05,3)>.97,[at(-7,3),at(-8,3),at(-8,7),at(-9,3),at(-12.05,3)].map(x=>x.toFixed(2)).join(' '));
const full=D.moon.map(r=>r[0]).concat(Array.from({length:3000},(_,i)=>Date.UTC(2026,10,20)+i*H)).filter(t=>{const m=A.moon(t,68,25);return A.sun(t,68,25)<-13&&m.alt>30&&m.illum>.95;})[0];
ok('taysikuu haittaa vain himmeaa',A.sky(full,68,25,1)<.6&&A.sky(full,68,25,6)>.94,[1,3,4,5,7].map(i=>A.sky(full,68,25,i).toFixed(2)).join(' '));
console.log(fail?fail+' TESTIA EPAONNISTUI':'KAIKKI OK');process.exit(fail?1:0);
