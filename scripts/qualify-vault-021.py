"""Run with Python Playwright and Chromium, after preparing public/press/vendor as for VAULT 020."""
from pathlib import Path
import threading,http.server,functools,os
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/"public")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
out=Path(os.getenv("OUTPUT","/tmp/vault-021"));out.mkdir(parents=True,exist_ok=True);os.chdir(out)
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
p.on('pageerror',lambda e:print(e))
p.on('response',lambda r:print(r.url) if r.status>=400 else None)
url='http://127.0.0.1:4173/press/?vaultStudy=collection'
url=url.replace('4173',str(srv.server_port));p.goto(url)
def shot(n):p.screenshot(path=n+'.png')

import json
p.set_default_timeout(20000)
p.on('dialog',lambda d:d.accept("Test room") if d.type=='prompt' else d.accept())
def wait(ms=550):p.wait_for_timeout(ms)
def tap(t):p.locator('#exhibition').get_by_text(t,exact=True).filter(visible=True).first.tap()
def ready():
 p.wait_for_function("document.querySelectorAll('.relic:not([hidden]) img').length===5",timeout=70000)
 print('ready',p.evaluate('performance.now()'))
def menu():p.locator('.dock button').first.tap()
def positions():return p.locator('.relic').evaluate_all('ns=>ns.map(n=>n.style.cssText)')
cdp=p.context.new_cdp_session(p)
def touch(t,*pts):cdp.send("Input.dispatchTouchEvent",dict(type="touch"+t,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(pts)]))
def swipe(xs,stop='End'):
 touch('Start',(xs[0],330))
 for x in xs[1:]:touch('Move',(x,330))
 touch(stop)
p.wait_for_selector('.relic');print('field',p.evaluate('performance.now()'))
p.wait_for_selector('.relic img');print('first',p.evaluate('performance.now()'))
ready();shot('home');p.reload();ready();shot('warm')
pos=positions()
p.evaluate('''()=>{window.ft=[];let last=performance.now();requestAnimationFrame(function tick(t){ft.push(t-last);last=t;if(ft.length<200)requestAnimationFrame(tick)})}''')
p.evaluate("""()=>{document.addEventListener("pointerdown",()=>{window.pressTime=performance.now();requestAnimationFrame(()=>window.latency=performance.now()-pressTime)},{once:true,capture:true})}""")
p.touchscreen.tap(120,202);wait(100);shot('lifting');wait();shot('held')
print("pointer to RAF",p.evaluate("latency"))
swipe([300,245,180,120,60]);wait();shot('neighbor')
print('neighbor',p.locator('.focusbar h2').inner_text())
swipe([70,110,200,125,60],'Cancel');swipe([60,125,220,310]);wait();print('back',p.locator('.focusbar h2').inner_text())
print('frames',p.evaluate('()=>{let a=ft.sort((a,b)=>a-b);return [a.length,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)],performance.memory.usedJSHeapSize]}'))
tap("Macro");wait(1800);shot("detail");tap("Browse");tap("‹ Collection");wait(950);assert pos==positions();shot("return")
tap("Arrange");wait(320);touch('Start',(112,180));touch('Move',(170,220));touch('End');wait();shot("arrange")
assert positions()!=pos
tap('Undo');assert positions()==pos
touch('Start',(95,170),(155,220));touch('Move',(93,192),(179,222));touch('End');wait();print('pinch',positions()[0]);tap('Done');wait();ready()
saved=positions();assert saved!=pos
menu()
with p.expect_download() as d:tap("Export collection")
d.value.save_as('sample.json')
p.goto(url.split('?')[0]);p.locator('#archive').tap();wait()
def restore(f):
 p.locator('input[type=file][accept=".json,application/json"]').last.set_input_files(f);wait(500);print('status',p.locator('.vault-status').all_text_contents())
restore('sample.json');ready();assert saved==positions();shot('recovered');restore('sample.json')
p.reload();p.locator('#archive').tap();ready();assert saved==positions();shot('reload')
a=json.load(open('sample.json'));a['records'][0]['title']='Conflict';json.dump(a,open('bad.json','w'));restore('bad.json')
assert (json.loads(p.evaluate("localStorage.getItem('capsule.press.resin.v1')"))['casts']==json.load(open('sample.json'))['records'])
menu();tap("New exhibition");ready();tap("Arrange");tap("Exclude");tap("Done");wait(500);print('excluded',p.locator('.relic').count())
p.reload();p.locator('#archive').tap();p.wait_for_selector('.relic');assert p.locator('.relic').count()==4
p.touchscreen.tap(292,284);wait();tap("Folio");p.wait_for_selector(".vault-photo img");shot("folio")

b.close();srv.shutdown();pw.stop()
