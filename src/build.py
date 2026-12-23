import base64,io,json,os,shutil,hashlib
from PIL import Image,ImageDraw
im=Image.new('RGB',(180,180),'#10181d');d=ImageDraw.Draw(im)
for y,c in((36,'#a3a0e8'),(66,'#e2bc5c'),(96,'#d3674a')):d.rectangle((36,y,144,y+18),fill=c)
d.rectangle((36,126,144,144),fill='#3cc28f')
b=io.BytesIO();im.save(b,'PNG');ic='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
r=lambda p:open(p,encoding='utf8').read()
app=(r('app.1.js').replace('/*PLACES*/',r('places.part'))+r('app.2.js')+r('app.3.js').replace('/*PARSE*/',r('parse.part')))
open('app.js','w',encoding='utf8').write(app)
s=r('src.html');mlv=json.load(open('node_modules/maplibre-gl/package.json'))['version']
P=json.load(open('points.json'))
for k,v in{'/*ICON*/':ic,'/*MLV*/':mlv,'/*CSS*/':r('src.css'),'/*DELAUNATOR*/':r('node_modules/delaunator/delaunator.min.js'),'/*ENGINE*/':r('engine.js'),'/*AURORA*/':r('aurora.js'),'/*GEO*/':r('geo.json'),'/*PTS*/':json.dumps(P,separators=(',',':')),'/*KARTTA*/':r('kartta.js')+r('lite.js'),'/*TAIVAS*/':r('taivas.js'),'/*APP*/':app}.items():
    assert k in s,k; assert '</script' not in v,k; s=s.replace(k,v)
os.makedirs('out/lib',exist_ok=True);os.makedirs('out/fontit',exist_ok=True)
for f in('maplibre-gl.js','maplibre-gl.css'):shutil.copy('node_modules/maplibre-gl/dist/'+f,'out/lib/'+f)
shutil.copy('node_modules/maplibre-gl/dist/LICENSE.txt','out/lib/maplibre-LICENSE.txt');os.path.exists('fonts/OFL.txt') and shutil.copy('fonts/OFL.txt','out/fontit/OFL.txt')
t=open('out/lib/maplibre-gl.js',encoding='utf8').read().replace('//# sourceMappingURL=maplibre-gl.js.map','');open('out/lib/maplibre-gl.js','w',encoding='utf8').write(t)
open('out/index.html','w',encoding='utf8').write(s)
open('out/sw.js','w').write("/* kuori toimii ilman verkkoa; sivu haetaan aina ensin verkosta */\nconst V='pk-"+hashlib.md5(s.encode()).hexdigest()[:8]+"';\nself.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(['./','lib/maplibre-gl.js?v="+mlv+"','lib/maplibre-gl.css?v="+mlv+"'])).then(()=>self.skipWaiting())));\nself.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));\nself.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const put=r=>{if(r.ok){const c=r.clone();caches.open(V).then(k=>k.put(e.request,c))}return r};\n if(/\\/(lib|fontit)\\//.test(u.pathname))e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(put)));\n else e.respondWith(fetch(e.request).then(put).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('./'))))});\n")
print(len(s),len(app),mlv)
