/* Laskentamoottori: sama koodi pääsäikeessä (näytteet) ja taustasäikeessä (haku ja yhdistäminen) */
function Engine(Del){
 const rad=Math.PI/180,my=a=>Math.log(Math.tan(Math.PI/4+a*rad/2)),B={w:4,e:31.9,s:54.9,n:71.4},GW=302,Y0=my(B.n),SC=GW/((B.e-B.w)*rad),GH=Math.round((Y0-my(B.s))*SC),C=GW*GH;
 const gx=o=>(o-B.w)*rad*SC,gy=a=>(Y0-my(a))*SC,NA=255,FW=20,FH=27,clamp=(x,a,b)=>x<a?a:x>b?b:x;
 const latOf=y=>(2*Math.atan(Math.exp(Y0-y/SC))-Math.PI/2)/rad,lonOf=x=>B.w+x/SC/rad;
 // kolmioverkko ja jokaisen ruudun kolme lähdepistettä painoineen
 function mesh(ll,bare){ // bare: pelkkä kolmioverkko pisteiden hakua varten
  const n=ll.length/2,x=new Float64Array(n),y=new Float64Array(n);for(let i=0;i<n;i++){x[i]=gx(ll[2*i+1]);y[i]=gy(ll[2*i])}
  const T=Del.from(Array.from({length:n},(_,i)=>[x[i],y[i]])).triangles;if(bare)return{n,x,y,T};const I=new Uint16Array(3*C),K=new Float32Array(3*C),ok=new Uint8Array(C);
  for(let k=0;k<T.length;k+=3){const a=T[k],b=T[k+1],c=T[k+2],d=(y[b]-y[c])*(x[a]-x[c])+(x[c]-x[b])*(y[a]-y[c]);if(!d)continue;
   const x0=Math.max(0,Math.floor(Math.min(x[a],x[b],x[c])-.5)),x1=Math.min(GW-1,Math.ceil(Math.max(x[a],x[b],x[c]))),y0=Math.max(0,Math.floor(Math.min(y[a],y[b],y[c])-.5)),y1=Math.min(GH-1,Math.ceil(Math.max(y[a],y[b],y[c])));
   for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const u=((y[b]-y[c])*(i+.5-x[c])+(x[c]-x[b])*(j+.5-y[c]))/d,v=((y[c]-y[a])*(i+.5-x[c])+(x[a]-x[c])*(j+.5-y[c]))/d;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6){const q=(j*GW+i),z=3*q;ok[q]=1;I[z]=a;I[z+1]=b;I[z+2]=c;K[z]=u;K[z+1]=v;K[z+2]=1-u-v}}}
  // verkon ulkopuolelle jäävä meri saa lähimmän reunaruudun arvot
  const Q=new Int32Array(C);let a=0,b=0;for(let q=0;q<C;q++)if(ok[q])Q[b++]=q;
  while(a<b){const q=Q[a++],i=q%GW,go=p=>{if(ok[p])return;ok[p]=1;for(let k=0;k<3;k++){I[3*p+k]=I[3*q+k];K[3*p+k]=K[3*q+k]}Q[b++]=p};if(i)go(q-1);if(i<GW-1)go(q+1);if(q>=GW)go(q-GW);if(q<C-GW)go(q+GW)}
  return{n,x,y,T,I,K}}
 function locate(M,lat,lon){const X=gx(lon),Y=gy(lat),{x,y,T}=M;let b=0,bd=1e9;for(let i=0;i<M.n;i++){const e=(x[i]-X)**2+(y[i]-Y)**2;if(e<bd){bd=e;b=i}}if(bd<.0025)return[[b,1]];
  for(let k=0;k<T.length;k+=3){const a=T[k],q=T[k+1],c=T[k+2],d=(y[q]-y[c])*(x[a]-x[c])+(x[c]-x[q])*(y[a]-y[c]);if(!d)continue;const u=((y[q]-y[c])*(X-x[c])+(x[c]-x[q])*(Y-y[c]))/d,v=((y[c]-y[a])*(X-x[c])+(x[a]-x[c])*(Y-y[c]))/d;if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)return[[a,u],[q,v],[c,1-u-v]]}
  return[[b,1]]}
 // sovittaa kerrokset kokonaispilvisyyteen niin, että satunnaispeitto täsmää
 function fit(l,m,h,T,o){T=clamp(T,0,1);const t=Math.min(T,.995),c=1-(1-l)*(1-m)*(1-h);
  if(t<.005)o[0]=o[1]=o[2]=0;else if(c<.02){o[0]=t;o[1]=o[2]=0}
  else if(Math.abs(t-c)<.003){o[0]=l;o[1]=m;o[2]=h}else{const k=Math.log(1-t)/Math.log(1-Math.min(c,.995));o[0]=l<=0?0:1-Math.exp(k*LN[l*8192+.5|0]);o[1]=m<=0?0:1-Math.exp(k*LN[m*8192+.5|0]);o[2]=h<=0?0:1-Math.exp(k*LN[h*8192+.5|0])}return o}
 const LN=Float64Array.from({length:8194},(_,i)=>Math.log(1-Math.min(i/8192,.995))),tmp=new Float32Array(C);
 function blur(a,r){ // kaksi laatikkokeskiarvoa, r ruutua
  for(let p=0;p<2;p++){
   for(let y=0;y<GH;y++){let s=0,n=0,z=y*GW;for(let x=0;x<Math.min(r,GW);x++){s+=a[z+x];n++}for(let x=0;x<GW;x++){if(x+r<GW){s+=a[z+x+r];n++}if(x-r-1>=0){s-=a[z+x-r-1];n--}tmp[z+x]=s/n}}
   for(let x=0;x<GW;x++){let s=0,n=0;for(let y=0;y<Math.min(r,GH);y++){s+=tmp[y*GW+x];n++}for(let y=0;y<GH;y++){if(y+r<GH){s+=tmp[(y+r)*GW+x];n++}if(y-r-1>=0){s-=tmp[(y-r-1)*GW+x];n--}a[y*GW+x]=s/n}}}}
 /* q: {NF,P,M,meps:Uint8[NF][T,l,m,h][nM],S:Float32[NF][8][nP] (sT,sl,sm,sh,wT,wL,w0,a),res:[[lat,lon,g]],lead} */
 function blend(q){
  const NF=q.NF,P=q.P,M=q.M,nP=P.n,nM=M?M.n:0,G=new Uint8Array(NF*C*4),cg=new Float32Array(C),cn=new Float32Array(C).fill(.3),o=[0,0,0];
  for(const[a,l,g]of q.res){const X=gx(l),Y=gy(a),kmc=Math.cos(a*rad)*111.2*(B.e-B.w)/GW,R=Math.ceil(190/kmc);for(let j=Math.max(0,Y-R|0);j<=Math.min(GH-1,Y+R);j++)for(let i=Math.max(0,X-R|0);i<=Math.min(GW-1,X+R);i++){const d=((i+.5-X)**2+(j+.5-Y)**2)*kmc*kmc/5625,k=Math.exp(-d);cg[j*GW+i]+=k*g;cn[j*GW+i]+=k}}
  for(let i=0;i<C;i++)cg[i]/=cn[i];
  const F=[0,1,2,3].map(()=>new Float32Array(C));
  for(let h=0;h<NF;h++){let has=false,full=true;
   if(M&&q.meps){has=true;const I=M.I,K=M.K;for(let v=0;v<4;v++){const a=q.meps.subarray((h*4+v)*nM,(h*4+v+1)*nM),f=F[v];for(let i=0,z=0;i<C;i++,z+=3){const A=a[I[z]],Bb=a[I[z+1]],D=a[I[z+2]],u=K[z],w=K[z+1],k=K[z+2];if(A!==NA&&Bb!==NA&&D!==NA)f[i]=(A*u+Bb*w+D*k)*.01;else{let s=0,n=0;if(A!==NA){s+=A*u;n+=u}if(Bb!==NA){s+=Bb*w;n+=w}if(D!==NA){s+=D*k;n+=k}if(n>.2)f[i]=s/n*.01;else{f[i]=-1;full=false}}}}
    // yksittäisen pilven paikka on sitä epävarmempi, mitä pidemmälle katsotaan
    const r=h<3?0:h<9?1:h<18?2:h<30?3:4;if(r&&full)for(const f of F)blur(f,r)}
   const S=q.S,s0=h*8*nP,I=P.I,K=P.K,cf=Math.exp(-Math.abs(h+q.lead)/7),sh=.16*(1-Math.exp(-h/20)),z0=h*C*4,[F0,F1,F2,F3]=F;
   for(let i=0,z=0;i<C;i++,z+=3){const a=s0+I[z],b=s0+I[z+1],c=s0+I[z+2],u=K[z],v=K[z+1],w=K[z+2],mt=has?F0[i]:-1,e=z0+4*i;
    const p4=4*nP,p5=5*nP,p6=6*nP,p7=7*nP,w0=mt<0?0:S[a+p6]*u+S[b+p6]*v+S[c+p6]*w,n=S[a+p4]*u+S[b+p4]*v+S[c+p4]*w+w0,nl=S[a+p5]*u+S[b+p5]*v+S[c+p5]*w+w0;if(n<=0){ // ei tietoa: enintään pari tuntia edellisen varassa, sitten merkitään puuttuvaksi (varmuus 0)
     if(h){const p=e-C*4,c=G[p+3]*.75;if(c>70){G[e]=G[p];G[e+1]=G[p+1];G[e+2]=G[p+2];G[e+3]=c}}continue}
    const T=(S[a]*u+S[b]*v+S[c]*w+w0*mt)/n;let l=0,m=0,hh=0;if(nl>0){const p2=2*nP,p3=3*nP;l=S[a+nP]*u+S[b+nP]*v+S[c+nP]*w;m=S[a+p2]*u+S[b+p2]*v+S[c+p2]*w;hh=S[a+p3]*u+S[b+p3]*v+S[c+p3]*w;if(w0){l+=w0*F1[i];m+=w0*F2[i];hh+=w0*F3[i]}l/=nl;m/=nl;hh/=nl}
    // pitkälle katsottaessa vedetään hieman kohti talven keskimääräistä pilvisyyttä, koska ääripäät toteutuvat harvemmin kuin mallit lupaavat
    const Tc=clamp(T+cg[i]*cf,0,1);fit(l,m,hh,Tc+(.62-Tc)*sh,o);G[e]=o[0]*255+.5;G[e+1]=o[1]*255+.5;G[e+2]=o[2]*255+.5;G[e+3]=Math.max((S[a+p7]*u+S[b+p7]*v+S[c+p7]*w)*255+.5,72)}}
  return{G,FL:flow(G,NF,M||P)}}
 // pilvien liike tunnista toiseen: verrataan peräkkäisiä kenttiä lohkoittain
 function flow(G,NF,M){
  // pelkän meren lohkoista ei etsitä liikettä, ne saavat naapuriensa arvon
  const LB=new Uint8Array(FW*FH);for(let i=0;i<M.n;i++){const a=clamp(M.x[i]/GW*FW|0,0,FW-1),b=clamp(M.y[i]/GH*FH|0,0,FH-1);LB[b*FW+a]=1}
  const w=GW>>1,hh=GH>>1,T=[],R=8,SR=10,FL=new Float32Array((NF)*FW*FH*2),rel=new Float32Array(NF*FW*FH);
  for(let h=0;h<NF;h++){const t=new Uint8Array(w*hh);for(let y=0;y<hh;y++)for(let x=0;x<w;x++){const e=(h*C+2*y*GW+2*x)*4;t[y*w+x]=255-(255-G[e])*(255-G[e+1])/255*(255-G[e+2])/255}T.push(t)}
  for(let h=0;h<NF-1;h++){const A=T[h],Z=T[h+1];for(let by=0;by<FH;by++)for(let bx=0;bx<FW;bx++){if(!LB[by*FW+bx])continue;
   const cx=Math.round((bx+.5)/FW*w),cy=Math.round((by+.5)/FH*hh);let s=0,s2=0,n=0;for(let y=-R;y<=R;y+=2)for(let x=-R;x<=R;x+=2){const X=cx+x,Y=cy+y;if(X<0||Y<0||X>=w||Y>=hh)continue;const v=A[Y*w+X];s+=v;s2+=v*v;n++}
   const sd=Math.sqrt(Math.max(s2/n-(s/n)**2,0));if(sd<18)continue;
   const cost=(dx,dy)=>{let e=0,k=0;for(let y=-R;y<=R;y+=2)for(let x=-R;x<=R;x+=2){const X=cx+x,Y=cy+y,U=X+dx,V=Y+dy;if(X<0||Y<0||X>=w||Y>=hh||U<0||V<0||U>=w||V>=hh)continue;e+=Math.abs(A[Y*w+X]-Z[V*w+U]);k++}return k>n*.6?e/k+.35*Math.hypot(dx,dy):1e9};
   let b=cost(0,0),X=0,Y=0;const c0=b;for(let dy=-SR;dy<=SR;dy+=2)for(let dx=-SR;dx<=SR;dx+=2){const c=cost(dx,dy);if(c<b){b=c;X=dx;Y=dy}}
   const x0=X,y0=Y;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const c=cost(x0+dx,y0+dy);if(c<b){b=c;X=x0+dx;Y=y0+dy}}
   const i=h*FW*FH+by*FW+bx;FL[2*i]=X*2;FL[2*i+1]=Y*2;rel[i]=Math.max(.05,(c0-b)/(c0+1))*Math.min(sd/40,1)}}
  const O=new Float32Array(FL.length);
  for(let h=0;h<NF-1;h++)for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){let a=0,b=0,n=.02;for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const H=h+k,Y=y+j,X=x+i;if(H<0||H>=NF-1||Y<0||X<0||Y>=FH||X>=FW)continue;const q=H*FW*FH+Y*FW+X,r=rel[q]*(k||i||j?.5:1);a+=r*FL[2*q];b+=r*FL[2*q+1];n+=r}const q=2*(h*FW*FH+y*FW+x);O[q]=a/n;O[q+1]=b/n}
  return O}
 // puuttuvat ruudut jätetään pois ja o[4] kertoo, kuinka suuri osa painosta löytyi
 const cellAt=(G,h,x,y,o,k)=>{x=clamp(x-.5,0,GW-1.001);y=clamp(y-.5,0,GH-1.001);const i=x|0,j=y|0,u=x-i,v=y-j,e=(h*C+j*GW+i)*4,f=e+GW*4,a=G[e+3]?(1-u)*(1-v)*k:0,b=G[e+7]?u*(1-v)*k:0,c=G[f+3]?(1-u)*v*k:0,d=G[f+7]?u*v*k:0;for(let q=0;q<4;q++)o[q]+=G[e+q]*a+G[e+4+q]*b+G[f+q]*c+G[f+4+q]*d;o[4]+=a+b+c+d};
 const flowAt=(FL,h,x,y)=>{x=clamp(x/GW*FW-.5,0,FW-1.001);y=clamp(y/GH*FH-.5,0,FH-1.001);const i=x|0,j=y|0,u=x-i,v=y-j,e=2*(h*FW*FH+j*FW+i),f=e+2*FW,g=q=>(FL[e+q]*(1-u)+FL[e+2+q]*u)*(1-v)+(FL[f+q]*(1-u)+FL[f+2+q]*u)*v;return[g(0),g(1)]};
 // pilvet pisteessä hetkellä h; tuntien väli lasketaan siirtämällä pilviä
 function at(R,lat,lon,h){const a=Math.floor(h),g=h-a,x=gx(lon),y=gy(lat),o=[0,0,0,0,0];if(!g)cellAt(R.G,a,x,y,o,1);else{const[f,k]=flowAt(R.FL,a,x,y);cellAt(R.G,a,x-g*f,y-g*k,o,1-g);cellAt(R.G,a+1,x+(1-g)*f,y+(1-g)*k,o,g)}
  if(o[4]<.5)return{l:0,m:0,h:0,T:0,a:0,nd:true};const w=255*o[4],l=o[0]/w,m=o[1]/w,q=o[2]/w;return{l,m,h:q,T:1-(1-l)*(1-m)*(1-q),a:o[3]/w}}
 return{B,GW,GH,C,FW,FH,NA,gx,gy,latOf,lonOf,mesh,locate,fit,blend,flow,at,blur}}
/* Tarkka malli (MEPS 2,5 km) Ilmatieteen laitoksen avoimesta datasta pisteinä */
function parseCover(x,want,h0,NT,out,np){ // out: Uint8[NT][np][n], want: 'lat,lon' -> indeksi
 const cut=(a,b)=>{const i=x.indexOf(a);if(i<0)return null;const s=x.indexOf('>',i)+1;return x.slice(s,x.indexOf(b,s)).trim()};
 const p=cut('<gmlcov:positions','</gmlcov:positions'),d=cut('<gml:doubleOrNilReasonTupleList','</gml:doubleOrNilReasonTupleList');if(!p||!d)return 0;
 const a=p.split(/\s*\n\s*/),b=d.split(/\s*\n\s*/),n=want.size,cache=new Map;let k=0;const nTot=out.length/NT/np;
 for(let i=0;i<a.length;i++){const q=a[i].split(/\s+/),key=q[0]+','+q[1];let j=cache.get(key);
  if(j===undefined){j=want.get(Math.round(q[0]*100)+','+Math.round(q[1]*100));if(j===undefined)j=-1;cache.set(key,j)}
  const h=Math.round((+q[q.length-1]-h0)/3600);if(j<0||h<0||h>=NT)continue;const v=b[i].split(/\s+/);for(let c=0;c<np;c++){const z=parseFloat(v[c]);if(z>=0&&z<=100.5){out[(h*np+c)*nTot+j]=Math.min(100,Math.round(z));if(!c)k++}}}
 return k}
async function fetchCover(id,pars,ll,h0,NT,onp,N=99,W=5){ // hakee arvot pisteisiin; epäonnistunut pyyntö jaetaan puoliksi
 const n=ll.length/2,np=pars.length,out=new Uint8Array(NT*np*n).fill(255),iso=s=>new Date(s*1000).toISOString().slice(0,19)+'Z';let done=0,got=0,run=null,bytes=0,fail=0,row=0;
 const jobs=[];for(let i=0;i<n;i+=N)jobs.push([i,Math.min(n,i+N),0]);const total=n;
 const one=async()=>{while(jobs.length){const[i,e,t]=jobs.shift(),w=new Map;let u='https://opendata.fmi.fi/wfs?service=WFS&version=2.0.0&request=getFeature&storedquery_id='+id+'&parameters='+pars+'&timestep=60&starttime='+iso(h0)+'&endtime='+iso(h0+(NT-1)*3600);
  for(let k=i;k<e;k++){u+='&latlon='+ll[2*k].toFixed(2)+','+ll[2*k+1].toFixed(2);w.set(Math.round(ll[2*k]*100)+','+Math.round(ll[2*k+1]*100),k)}
  const c=new AbortController,tm=setTimeout(()=>c.abort(),30000);
  try{const r=await fetch(u,{signal:c.signal});const x=await r.text();bytes+=x.length;if(!r.ok)throw Error('HTTP '+r.status);const g=parseCover(x,w,h0,NT,out,np);if(!g)throw Error('ei arvoja');got+=g;row=0;const m=x.match(/analysis-time[^>]*>\s*<gml:timePosition>([^<]+)/);if(m)run=Date.parse(m[1]);done+=e-i;onp&&onp(done/total)}
  catch(x){if(++row>8){fail+=e-i;for(const j of jobs)fail+=j[1]-j[0];jobs.length=0;return}if(t>2){done+=e-i;fail+=e-i;continue}if(e-i>12&&t){const m=(i+e)>>1;jobs.push([i,m,t+1],[m,e,t+1])}else{await new Promise(r=>setTimeout(r,700));jobs.push([i,e,t+1])}}
  finally{clearTimeout(tm)}}};
 await Promise.all(Array.from({length:W},one));
 return{out,got,run,bytes,fail:fail/n,part:got/(n*NT)}}
function workerMain(){const E=Engine(Delaunator);let P=null,M=null;
 onmessage=async e=>{const q=e.data;try{
  if(q.t==='mesh'){if(q.P)P=E.mesh(q.P);M=E.mesh(q.M);postMessage({id:q.id});return}
  if(q.t==='cover'){const r=await fetchCover(q.sid,q.pars,q.ll,q.h0,q.NT,p=>postMessage({id:q.id,p}),q.N,q.W);postMessage({id:q.id,r},[r.out.buffer]);return}
  if(q.t==='blend'){const r=E.blend({...q.q,P,M:q.q.meps?M:null});postMessage({id:q.id,r},[r.G.buffer,r.FL.buffer])}
 }catch(x){postMessage({id:q.id,e:String(x&&x.stack||x)})}}}
