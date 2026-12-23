# Piirtää logon: revontuliverho, joka on taitettu kuin kartta, ja sen edessä pilvi. Tulos: logo.svg, merkki.svg ja kuvakkeet PNG:nä
import os
from playwright.sync_api import sync_playwright
def grad(i,c):return f'<linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="0" y1="750" x2="0" y2="150">'+''.join(f'<stop offset="{o}" stop-color="{k}"/>' for o,k in zip((0,.2,.55,1),c))+'</linearGradient>'
G=grad(0,('#eef7b4','#74dfa6','#35a883','#174a45'))+grad(1,('#c2e89a','#3fbf90','#1f7d68','#11353a'))
D='M150 380A120 120 0 0 1 128 142A178 178 0 0 1 466 92A150 150 0 0 1 640 205A90 90 0 0 1 630 380Z';T='translate(326 524) scale(.785)'
xs=[132,284,436,588,740,892];yb=[640,740]*3;yt=[170,270]*3
F=''.join(f'<path d="M{xs[i]} {yb[i]}L{xs[i+1]+(i<4)} {yb[i+1]}V{yt[i+1]}L{xs[i]} {yt[i]}Z" fill="url(#g{i%2})"/>' for i in range(5))
def art(g):return f'<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#fff"/><path transform="{T}" d="{D}" stroke="#000" stroke-width="{g}"/></mask><g mask="url(#m)">{F}</g><path transform="{T}" d="{D}" fill="#f2f3ee"/>'
os.makedirs('kuvake',exist_ok=True)
S=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>{G}<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1419"/><stop offset="1" stop-color="#172a34"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#bg)"/>{art(74)}</svg>'
open('kuvake/logo.svg','w').write(S)
# merkki otsikon viereen, ilman taustaa
open('merkki.svg','w').write(f'<svg id="logo" viewBox="120 158 792 676" aria-hidden="true"><defs>{G}</defs>{art(96)}</svg>'.replace('"g0"','"lg0"').replace('"g1"','"lg1"').replace('#g0','#lg0').replace('#g1','#lg1').replace('id="m"','id="lm"').replace('#m)','#lm)'))
with sync_playwright() as p:
    b=p.chromium.launch()
    for n in(32,180,192,512):
        g=b.new_page(viewport={'width':n,'height':n});g.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{n}px;height:{n}px}}</style>'+S);g.screenshot(path=f'kuvake/{n}.png')
    b.close()
