import base64,io
from PIL import Image,ImageDraw
im=Image.new('RGB',(180,180),'#10171c');d=ImageDraw.Draw(im)
for y,c in((36,'#9c98ea'),(66,'#e6bd58'),(96,'#dc6b4a')):d.rectangle((36,y,144,y+18),fill=c)
d.rectangle((36,126,144,144),fill='#35c78f')
b=io.BytesIO();im.save(b,'PNG');ic='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
r=lambda p:open(p,encoding='utf8').read()
s=r('src.html')
for k,v in{'/*ICON*/':ic,'/*LEAFLET_CSS*/':r('node_modules/leaflet/dist/leaflet.css'),'/*LEAFLET_JS*/':r('node_modules/leaflet/dist/leaflet.js').replace('//# sourceMappingURL=leaflet.js.map',''),'/*DELAUNATOR*/':r('node_modules/delaunator/delaunator.min.js'),'/*GEO*/':r('geo.json'),'/*APP*/':r('app.js')}.items():
    assert k in s,k; s=s.replace(k,v)
import os;os.makedirs('out',exist_ok=True);open('out/index.html','w',encoding='utf8').write(s);print(len(s))
