/* Säätötyökalu: vertaa painotuksia ja korjauksia havaintoihin jättämällä kunkin aseman vuorollaan pois */
(async()=>{const K=window.PK;const out=document.createElement('pre');out.id='diag';out.style.cssText='position:fixed;inset:0;z-index:99;background:#10181d;color:#eef0ea;font:12px/1.35 monospace;margin:0;padding:12px;overflow:auto;white-space:pre-wrap';document.body.append(out);
 const say=s=>out.textContent+=s+'\n';for(let i=0;i<240&&!(K.D&&K.D.got.om&&K.VER&&K.R);i++){if(i>100&&K.VER&&K.D.got.meps)break;await new Promise(r=>setTimeout(r,1000))}
 const{MODELS,span,gap,km,mix0}=K.dg,ST=K.dg.stats(),NM=MODELS.length,P=12;say('lähteet '+JSON.stringify(K.SRC)+' asemia '+ST.length+' (metar '+ST.filter(s=>s.met).length+')');
 const S=[];for(const s of ST)for(const q of s.rows)S.push({s,h:q.h,o:q.o,v:q.v,hi:q.hi});say('havaintoja '+S.length);
 const g=(s,x,hi,o)=>{const[a,b]=span(s,x,hi);return gap(o,a,b)};
 say('MALLI n, keskivirhe, osuma25, harha');for(let m=0;m<NM;m++){let n=0,e=0,k=0,b=0;for(const q of S)if(q.v[m][0]!=null){const d=g(q.s,q.v[m],q.hi,q.o);n++;e+=Math.abs(d);b+=d;if(Math.abs(d)<=.25)k++}if(n)say(MODELS[m].n.padEnd(20)+n+'  '+(e/n).toFixed(3)+'  '+(k/n).toFixed(3)+'  '+(b/n).toFixed(3))}
 // painot: tau, säde, etukäteispainot
 const pair=new Map;const D=(a,b)=>{const k=ST.indexOf(a)*1000+ST.indexOf(b);if(!pair.has(k))pair.set(k,km(a.lat,a.lon,b.lat,b.lon));return pair.get(k)};
 const idx=new Map(ST.map((s,i)=>[s,i]));const DM=ST.map(a=>ST.map(b=>km(a.lat,a.lon,b.lat,b.lon)));
 const errs=ST.map(s=>MODELS.map((_,m)=>{let e=0,n=0;for(const q of s.rows)if(q.v[m][0]!=null){const k=Math.exp(-(P-q.h)/5);e+=k*Math.abs(g(s,q.v[m],q.hi,q.o));n+=k}return n>.2?e/n:null}));
 const wts=(i,sig,pr,B)=>MODELS.map((_,m)=>{let a=pr*B,b=B;for(let j=0;j<ST.length;j++)if(j!==i&&errs[j][m]!=null&&DM[i][j]<sig*2.6){const k=Math.exp(-((DM[i][j]/sig)**2));a+=k*errs[j][m];b+=k}return a/b});
 const blend=(v,sk,tau,pw)=>{const c=[0,0,0,0],s=[0,0,0,0];v.forEach((x,m)=>{if(x[0]==null)return;const w=pw[m]*Math.exp(-(sk[m]-.3)/tau);for(let k=0;k<4;k++)if(x[k]!=null){c[k]+=w*x[k];s[k]+=w}});return c.map((x,k)=>s[k]?x/s[k]:0)};
 const PR={oma:MODELS.map(m=>m.p),tasa:MODELS.map(()=>1),meps3:MODELS.map((m,i)=>i===0?3:i===1?2:m.p),ed3:MODELS.map((m,i)=>i===1?3:m.p)};
 const evalB=(tau,sig,pn)=>{let e=0,k=0,n=0;ST.forEach((s,i)=>{const sk=tau>9?MODELS.map(()=>.3):wts(i,sig,.3,.8);for(const q of s.rows){const d=g(s,blend(q.v,sk,tau,PR[pn]),q.hi,q.o);n++;e+=Math.abs(d);if(Math.abs(d)<=.25)k++}});return(e/n).toFixed(4)+' '+(k/n).toFixed(3)};
 say('\nYHDISTELMÄ keskivirhe osuma (tau=99: ei havaintopainoja)');for(const pn in PR)for(const tau of[.05,.09,.14,.22,99])say(pn.padEnd(6)+' tau '+tau+'  '+[60,130,250].map(s=>s+'km '+evalB(tau,s,pn)).join('   '));
 // korjaus havainnoista: säde L, vaimennus b0, viive k
 const base=(i,q)=>blend(q.v,wts(i,130,.3,.8),.09,PR.oma),BL=ST.map((s,i)=>new Map(s.rows.map(q=>[q.h,{q,b:base(i,q)}])));
 const res=BL.map((m,i)=>new Map([...m].map(([h,{q,b}])=>[h,g(ST[i],b,q.hi,q.o)])));
 const corr=(i,h,L,b0)=>{let a=0,b=b0;for(let j=0;j<ST.length;j++){if(j===i||!res[j].has(h)||DM[i][j]>L*3)continue;const k=Math.exp(-((DM[i][j]/L)**2));a+=k*res[j].get(h);b+=k}return a/b};
 const ap=(s,b,c,q)=>{const T=Math.min(1,Math.max(0,b[0]+c)),f=b[0]>.01?T/b[0]:1,o=b[0]>.01?b.map((x,k)=>k?Math.min(x*f,1):T):[T,T,0,0];return g(s,o,q.hi,q.o)};
 say('\nKORJAUS viive h: keskivirhe ilman / kerroin 0.3 0.5 0.7 1.0');for(const L of[25,45,75,120])for(const b0 of[.3,1]){for(const k of[0,1,2,3,5]){let n=0;const e=[0,0,0,0,0];BL.forEach((m,i)=>{for(const[h,{q,b}]of m){if(k&&!ST.some((_,j)=>j!==i&&res[j].has(h-k)))continue;const c=corr(i,h-k,L,b0);n++;[0,.3,.5,.7,1].forEach((f,z)=>e[z]+=Math.abs(ap(ST[i],b,c*f,q)))}});if(n)say('L'+L+' b'+b0+' +'+k+'h n'+n+'  '+e.map(x=>(x/n).toFixed(4)).join('  '))}}
 // oma asema mukana: kuinka kauan paikan oma havainto auttaa
 say('\nOMA HAVAINTO viive: ilman / 0.5 / 0.8 / 1');for(const k of[1,2,3,4,6,8]){let n=0;const e=[0,0,0,0];BL.forEach((m,i)=>{for(const[h,{q,b}]of m){const r=res[i].get(h-k);if(r==null)continue;n++;[0,.5,.8,1].forEach((f,z)=>e[z]+=Math.abs(ap(ST[i],b,r*f,q)))}});if(n)say('+'+k+'h n'+n+'  '+e.map(x=>(x/n).toFixed(4)).join('  '))}
 say('VALMIS')})();
