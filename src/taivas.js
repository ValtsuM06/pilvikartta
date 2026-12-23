/* Näkymä pohjoiseen: piirtää taivaan valitusta paikasta ennusteen lukujen perusteella */
const Taivas=(()=>{
 const W=260,H=118,HOR=101,EMAX=78,KM=[1.4,5,9.5],SPAN=[62,1];
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),im=cx.createImageData(W,H),rad=Math.PI/180,W2=W+60,VISI=new Float32Array(W*H);
 const hash=(x,y,s)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
 const noise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),p=hash(i,j,s),q=hash(i+1,j,s),r=hash(i,j+1,s),t=hash(i+1,j+1,s);return p+(q-p)*a+(r-p+(p-q-r+t)*a)*b};
 const fbm=(x,y,s)=>.55*noise(x,y,s)+.3*noise(x*2.1+7,y*2.1+3,s+1)+.15*noise(x*4.3+1,y*4.3+9,s+2);
 const cl=(x,a,b)=>x<a?a:x>b?b:x,st=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const elOf=y=>(HOR-y)/HOR*EMAX;
 /* q: {lat,lon,at:(lat,lon)->{l,m,h},sun,index,elev,seed,t} */
 function paint(q){
  const d=im.data,el=q.sun,n=cl((-el-5)/8,0,1),tw=st(-14,-3,el)*(1-st(-2,6,el)*.4),day=st(-7,3,el);
  // pilvipeite harvassa ruudukossa katselusuunnittain
  const NX=9,NY=16,cov=new Float32Array(NX*NY*3);
  for(let j=0;j<NY;j++){const e=Math.max(2.2,j/(NY-1)*EMAX);for(let i=0;i<NX;i++){const az=(i/(NX-1)-.5)*SPAN[0]*rad;for(let k=0;k<3;k++){const D=Math.min(KM[k]/Math.tan(e*rad),220),c=q.at(q.lat+D*Math.cos(az)/111.2,q.lon+D*Math.sin(az)/(111.2*Math.cos(q.lat*rad)));cov[(j*NX+i)*3+k]=k===0?c.l:k===1?c.m:c.h}}}
  const I=cl(q.index==null?0:q.index,0,10)/10,e0=cl(q.elev||8,5,80),A=I<.03?0:(.12+.95*I)*n,t=q.t||0;
  // revontuliverho sarakkeittain
  const base=new Float32Array(W2),bri=new Float32Array(W2),tall=new Float32Array(W2);
  for(let x=0;x<W2;x++){const u=x/W,f=fbm(u*3.1+t*.05,1.7+t*.02,11),r=noise(u*46+f*9,t*.3,12);base[x]=Math.min(e0,46)*(.78+.42*Math.sin(Math.min(u*.86+.07,1)*Math.PI))*(.8+.45*f)-1;bri[x]=(.35+.9*st(.25,.75,noise(u*7+3,t*.1,13)))*(.62+.55*r);tall[x]=(9+34*I)*(.7+.7*noise(u*9,5,14))}
  for(let y=0;y<H;y++){const e=elOf(y),z=cl(e/EMAX,0,1);for(let x=0;x<W;x++){
   // tausta: yö, hämärä, päivä
   let R=mix(16,7,z)*n+mix(66,30,z)*(1-n),G=mix(26,14,z)*n+mix(84,52,z)*(1-n),Bb=mix(35,24,z)*n+mix(98,82,z)*(1-n);
   const w=tw*Math.exp(-z*5.5);R+=w*92;G+=w*48;Bb+=w*14;R=mix(R,mix(168,96,z),day*.8);G=mix(G,mix(186,132,z),day*.8);Bb=mix(Bb,mix(194,164,z),day*.8);
   let free=n;if(e>0){
    if(A>0){let g=0,p=0;for(let c=0;c<2;c++){const xx=x+c*53,bb=base[xx]*(c?1.5:1)+(c?6:0),dd=e-bb,k=(c?.45:1)*bri[xx];if(dd>-2){const h=dd/tall[xx];g+=k*st(-2,1.4,dd)*Math.exp(-h*2.6);p+=k*.5*st(.25,.9,h)*Math.exp(-h*1.7)*(I>.45?1:.35)}}
     g+=.16*Math.exp(-(((e-e0*.8)/18)**2));R+=A*(g*58+p*120);G+=A*(g*232+p*42);Bb+=A*(g*138+p*118)}
    // pilvikerrokset kauimmasta lähimpään
    const fy=cl(e/EMAX*(NY-1),0,NY-1.001),j=fy|0,v=fy-j,fx=x/(W-1)*(NX-1)*.9999,i=fx|0,u=fx-i,az=(x/W-.5)*SPAN[0]*rad;
    for(let k=2;k>=0;k--){const o=(j*NX+i)*3+k,c=(cov[o]*(1-u)+cov[o+3]*u)*(1-v)+(cov[o+NX*3]*(1-u)+cov[o+NX*3+3]*u)*v;if(c<.03)continue;
     const D=KM[k]/Math.tan(Math.max(e,1.6)*rad),X=D*Math.tan(az),sc=[1.5,3.6,7][k],nz=fbm(X/sc*(k===2?.45:1)+q.seed%97+t*.02,D/sc+k*31,20+k*5),far=st(1,7,e),a=mix(c,st(1-c-.2,1-c+.2,nz*1.25-.12),far*.92)*[.97,.93,.6][k];
     const lit=(.62+.72*nz)*mix([33,40,46][k],[172,182,190][k],day)+tw*(1-z)*30,Rk=lit*.94+tw*24*(1-z),Gk=lit*1.1+A*z*13,Bk=lit*1.3+A*z*6;free*=1-a;R=mix(R,Rk,a);G=mix(G,Gk,a);Bb=mix(Bb,Bk,a)}}
   VISI[y*W+x]=free;   const o=(y*W+x)*4;d[o]=R;d[o+1]=G;d[o+2]=Bb;d[o+3]=255}}
  cx.putImageData(im,0,0)}
 // maisema: tunturit, kynttiläkuuset ja lumi, paikan mukaan aina samanlaiset
 function spruce(g,x,y,h){const w=h*.13;g.moveTo(x,y-h);for(let k=1;k<=5;k++){const a=k/5,ww=w*(.35+.65*a);g.lineTo(x+ww,y-h*(1-a*.97));if(k<5)g.lineTo(x+ww*.62,y-h*(1-a*.97))}for(let k=5;k>=1;k--){const a=k/5,ww=w*(.35+.65*a);if(k<5)g.lineTo(x-ww*.62,y-h*(1-a*.97));g.lineTo(x-ww,y-h*(1-a*.97))}g.closePath()}
 function land(g,w,h,q){
  const s=Math.round(q.lat*37+q.lon*91),y0=h*HOR/H,fell=cl((q.lat-65.4)/3,.1,1),day=st(-7,3,q.sun),I=cl(q.index||0,0,10)/10*(1-day),sh=(a,b,k=0)=>`rgb(${a.map((x,i)=>Math.round(mix(x+[4,26,16][i]*I*k,b[i],day)))})`;
  for(let L=0;L<2;L++){g.fillStyle=L?sh([24,35,43],[128,147,158],.5):sh([30,43,52],[150,168,178],.7);g.beginPath();g.moveTo(0,h);for(let x=0;x<=w+2;x+=2){const u=x/w;g.lineTo(x,y0+2+L*h*.02-h*(L?.13:.22)*fell*Math.pow(fbm(u*(L?3.4:2.2)+s*.37+L*9,.5,3),1.7)*1.9)}g.lineTo(w,h);g.fill()}
  const y1=y0+h*.055;g.fillStyle=sh([11,18,23],[70,86,93]);g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=4)g.lineTo(x,y1-h*.03*noise(x/w*5+s,2,6));g.lineTo(w,h);g.fill();
  g.beginPath();const n=Math.round(w/3.1);for(let i=0;i<n;i++){const x=(i+hash(i,s,3))*w/n,u=x/w,d=noise(u*6+s,s,8),t=h*(.03+.085*Math.pow(hash(i,s,7),2)+.05*d)*(fell>.9?.75:1);if(hash(i,s,9)<.25+.9*d)spruce(g,x,y1+1,t)}g.fill();
  // lumi etualalla ja muutama iso kuusi reunoilla
  g.fillStyle=sh([25,37,45],[176,190,197],.9);g.beginPath();g.moveTo(0,h);for(let x=0;x<=w+4;x+=4)g.lineTo(x,y1+h*.02-h*.02*noise(x/w*3+s*.7,4,6));g.lineTo(w,h);g.fill();
  g.fillStyle=sh([7,12,16],[48,62,69]);g.beginPath();for(let i=0;i<9;i++){const e=hash(i,s,21),left=hash(i,s,22)<.5+.3*(hash(1,s,5)-.5),x=left?e*e*w*.22:w-e*e*w*.22;spruce(g,x,h+4,h*(.24+.3*hash(i,s,23))*(1-e*.45))}g.fill()}
 function draw(c,q){const w=c.clientWidth,h=c.clientHeight,r=Math.min(devicePixelRatio||1,2);if(!w)return;if(c.width!==Math.round(w*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}paint(q);const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H,0,0,w,h);
  // tähdet näkyvät vain siinä, missä pilvi ei peitä
  const N=Math.round(w*.34);for(let i=0;i<N;i++){const u=hash(i,1,31),v=Math.pow(hash(i,2,31),1.25),x=u*w,y=v*h*HOR/H*.96,f=VISI[Math.min(H-1,y/h*H|0)*W+Math.min(W-1,u*W|0)],b=Math.pow(hash(i,3,31),2.2);const a=f*f*(.18+.82*b)*(1-.6*v);if(a<.05)continue;const z=b>.8?1.5:1;g.fillStyle=`rgba(238,242,236,${a.toFixed(2)})`;g.fillRect(x,y,z,z)}
  land(g,w,h,q)}
 return{draw}})();
