const t=require('topojson-client'),w=require('world-atlas/countries-10m.json'),fs=require('fs');
const R={fi:['246',19,63.5,32,71.6],se:['752',10,63.5,32,71.6],no:['578',9,63.5,32,71.6]};
function clip(r,b){const[,x0,y0,x1,y1]=b;for(const[f,ax,v]of[[p=>p[0]>=x0,0,x0],[p=>p[0]<=x1,0,x1],[p=>p[1]>=y0,1,y0],[p=>p[1]<=y1,1,y1]]){const o=[];for(let i=0;i<r.length;i++){const a=r[(i+r.length-1)%r.length],c=r[i];const x=()=>{const k=(v-a[ax])/(c[ax]-a[ax]);const q=[a[0]+k*(c[0]-a[0]),a[1]+k*(c[1]-a[1])];q[ax]=v;return q};if(f(c)){if(!f(a))o.push(x());o.push(c)}else if(f(a))o.push(x())}r=o;if(!r.length)break}return r}
const out={};
for(const k in R){const g=t.feature(w,w.objects.countries.geometries.find(g=>g.id===R[k][0])).geometry;const ps=g.type==='Polygon'?[g.coordinates]:g.coordinates;out[k]=[];
for(const p of ps)for(const r of p){let c=clip(r.slice(0,-1),R[k]);const s=[];for(const q of c){const l=s[s.length-1];if(!l||Math.hypot((q[0]-l[0])*.38,q[1]-l[1])>.006)s.push([+q[0].toFixed(3),+q[1].toFixed(3)])}
const xs=s.map(q=>q[0]),ys=s.map(q=>q[1]);if(s.length>3&&(Math.max(...xs)-Math.min(...xs))*.38+Math.max(...ys)-Math.min(...ys)>.04)out[k].push(s.flat())}console.log(k,out[k].length,out[k].flat().length)}
fs.writeFileSync('geo.json',JSON.stringify(out));console.log(fs.statSync('geo.json').size)
