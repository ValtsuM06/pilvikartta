import time,subprocess,atexit,random
from mock import *
from playwright.sync_api import sync_playwright
sv=subprocess.Popen(['python3','-m','http.server','8765','-d','out'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(sv.kill);time.sleep(1);KEY=__import__('os').environ.get('AVAIN','A'*22)
def page(b,vp,**o):
    c=b.new_context(**vp);g=c.new_page();g.er=[];g.on('pageerror',lambda e:g.er.append(str(e)));g.on('console',lambda m:print('   C',m.text[:200]) if not any(x in m.text for x in('Failed to load','GPU stall','Source layer','kartta')) else None);M=Mock(**o);M.attach(g);return c,g,M
def ready(g):g.wait_for_selector('#list button',timeout=60000);g.wait_for_function("document.getElementById('msg').hidden",timeout=90000);g.wait_for_timeout(700)
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for nm,vp in(('puhelin',PH),('kone',DE)):
        print('==',nm);c,g,M=page(b,vp);t=time.time();g.goto('http://localhost:8765/index.html');ready(g);print('valmis s',round(time.time()-t,1),M.log)
        print('summa',g.evaluate("(()=>{const s=PK.score(PK.PLACES[0],5);return [s.v>=0&&s.v<=1,s.i]})()"))
        # aika
        g.evaluate("(()=>{const t=document.getElementById('t');t.value=7.5;t.dispatchEvent(new Event('input'))})()");g.wait_for_timeout(600);print('aika',g.inner_text('#when'))
        g.click('#play');g.wait_for_timeout(2600);print('toisto t',g.input_value('#t'));g.click('#play');g.wait_for_timeout(300)
        # alueet
        g.click('[data-r=se]');g.wait_for_timeout(900);print('vain Ruotsi',[x.get_attribute('aria-pressed') for x in g.query_selector_all('#regions button')],g.inner_text('#besth'));g.screenshot(path=f'w_{nm}1.png');g.click('[data-r=se]');g.wait_for_timeout(400);print('kaikki',[x.get_attribute('aria-pressed') for x in g.query_selector_all('#regions button')])
        # lähtö
        g.fill('#dep','21:45');g.locator('#dep').dispatch_event('change');g.wait_for_timeout(200);print('lähtö',g.inner_text('#plan')[:90]);g.select_option('#drv','1');g.wait_for_timeout(200);print('1 h',g.locator('#list li').count());g.select_option('#drv','99');g.wait_for_timeout(300);print('ei rajaa',g.locator('#list li').count());g.select_option('#base','Kiruna');g.wait_for_timeout(700);print('Kiruna',g.inner_text('#list li:first-child').replace('\n',' '));g.select_option('#drv','3')
        # sijainti
        c.grant_permissions(['geolocation']);c.set_geolocation({'latitude':67.42,'longitude':26.6});g.select_option('#base','Oma sijainti');g.wait_for_timeout(1500);print('gps',g.input_value('#base'),g.inner_text('#list li:first-child').replace('\n',' '),g.locator('.gps').count());g.select_option('#base','Rovaniemi')
        # omat paikat
        random.seed(1);items=[[None,[None,None,'','',None,[None,None,65.6+random.random()*3,22+random.random()*6],['1','2']],'Lisätty merkki' if i else '<b>Laavu</b>','x<i>' if i<2 else '',None,None,[1,2]] for i in range(120)];open('list.txt','w').write(")]}'\n"+json.dumps([[['id',1],None,None,None,'aurora',None,None,None,items]]))
        g.set_input_files('#ownF','list.txt');g.wait_for_timeout(400);print('tuonti',g.inner_text('#ownS'));g.click('[data-k=o]');g.wait_for_timeout(500);print('omat listassa',g.locator('#list li').count(),g.inner_text('#besth'),'|',g.inner_text('#list li:first-child').replace('\n',' '));g.screenshot(path=f'w_{nm}2.png')
        g.click('#list button');g.wait_for_timeout(1500);print('valittu',g.inner_text('#spot')[:260].replace('\n',' '));print('injektio',g.locator('#spot b >> text=Laavu').count(),g.locator('#spot i >> text=x').count());g.screenshot(path=f'w_{nm}3.png');g.click('#cl');g.wait_for_timeout(700)
        g.evaluate("document.getElementById('ownX').scrollIntoView()");g.click('#ownX');g.click('#ownX');print('poistettu',g.inner_text('#ownS')[:60]);g.fill('#ownP','A'*22);g.click('#ownO');g.wait_for_timeout(400);print('väärä avain',g.inner_text('#ownS'));g.fill('#ownP','http://localhost:8765/index.html#'+KEY);g.click('#ownO');g.wait_for_timeout(700);print('avattu',g.inner_text('#ownS')[:40],g.evaluate('location.hash.length'))
        g.evaluate('document.querySelector("main").scrollTop=0')
        # kartalta valinta
        q=g.locator('#map').bounding_box();P=g.evaluate("(()=>{const p=PK.PLACES.find(x=>x.n==='Ivalo'),q=PK.map.project([p.lon,p.lat]);return[q.x,q.y]})()");g.mouse.click(q['x']+P[0],q['y']+P[1]) if nm=='kone' else g.touchscreen.tap(q['x']+P[0],q['y']+P[1]);g.wait_for_timeout(1300);print('kartalta',g.inner_text('#spot h2 >> nth=0'));print(g.inner_text('#wx'),'| kamerat',g.locator('.cams img').count(),'| omat lähellä',g.locator('.near li').count());g.click('#spot summary');g.wait_for_timeout(200);print(g.inner_text('#spot .bars').replace('\n',' ')[:200]);g.click('#cl')
        # suurennus
        g.click('#full');g.wait_for_timeout(500);g.screenshot(path=f'w_{nm}4.png');print('suuri',g.locator('#map').bounding_box()['height']);g.click('#full')
        # revontulet
        g.click('[data-m=aur]');g.wait_for_timeout(2500);print(g.inner_text('#aurt').replace('\n',' '));bb=g.locator('#kp').bounding_box();g.mouse.click(bb['x']+bb['width']*.4,bb['y']+50);g.wait_for_timeout(700);print('pylväs',g.inner_text('#when'));print('mag',g.locator('#mag .bars span').count()//3,'idx',g.locator('#idx dt').count());g.click('#veil');g.wait_for_timeout(300);print(g.inner_text('#veil'))
        # satelliitti
        g.click('[data-m=sat]');g.wait_for_timeout(1500);print('sat',g.inner_text('#when'),len(M.sat),g.locator('#sat img.on').count());g.click('#play');g.wait_for_timeout(3500);print('sat toisto',g.inner_text('#when'));g.click('#play')
        for v in('13','40',g.get_attribute('#st','max'),'3'):g.evaluate("v=>{const t=document.getElementById('st');t.value=v;t.dispatchEvent(new Event('input'))}",v);g.wait_for_timeout(250);print('  st',v,g.inner_text('#when'),g.locator('#sat img.on').count())
        g.click('[data-m=cloud]');g.wait_for_timeout(300);print('takaisin',g.inner_text('#when'),g.is_visible('#fcbar'),g.is_visible('#satbar'))
        g.click('[data-v=acc]');g.check('#extra');g.wait_for_timeout(500);g.screenshot(path=f'w_{nm}5.png');g.click('text=Tietolähteet');g.wait_for_timeout(200);print(g.inner_text('#src').replace('\n',' ')[:300])
        g.wait_for_timeout(700);n=dict(M.log);t=time.time();g.reload();g.wait_for_selector('#list button',timeout=20000);print('uudelleenlataus s',round(time.time()-t,2));g.wait_for_timeout(2500);print('uusia hakuja',{k:M.log[k]-n[k] for k in n});print('ylivuoto',g.evaluate('document.documentElement.scrollWidth>innerWidth'),'virheet',g.er);c.close()
    for nm,o in(('ei MEPS',dict(nomeps=1)),('Open-Meteo 429',dict(om429=1)),('ei havaintoja',dict(noobs=1)),('ei verkkoa',dict(offline=1))):
        c,g,M=page(b,PH,**o);g.goto('http://localhost:8765/index.html')
        if nm=='ei verkkoa':g.wait_for_timeout(9000);print('==',nm,g.inner_text('#msg'),g.er)
        else:
            ready(g);print('==',nm,g.inner_text('#besth'),g.evaluate('PK.SRC'),g.evaluate('PK.VER&&PK.VER.n'),g.er)
        g.screenshot(path=f"x_{nm.replace(' ','_')}.png");c.close()
    b.close()
