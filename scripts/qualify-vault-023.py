"""Run with Python Playwright and Chromium, after preparing public/press/vendor as for VAULT 020."""
from pathlib import Path
import threading,http.server,functools,os
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/"public")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
out=Path(os.getenv("OUTPUT","/tmp/vault-023"));out.mkdir(parents=True,exist_ok=True);os.chdir(out)
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
p.on('pageerror',lambda e:print(e))
p.on('response',lambda r:print(r.url) if r.status>=400 else None)
url='http://127.0.0.1:4173/press/?vaultStudy=collection'
url=url.replace('4173',str(srv.server_port));p.goto(url)
def shot(n):p.screenshot(path=n+'.png')

old={}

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
ready()
p.touchscreen.tap(25,105);wait(80);assert not p.locator('.flight').count()
p.touchscreen.tap(120,200);wait(120)
assert p.locator('.flight').count()==1
tap('‹ Collection');wait(75);p.touchscreen.tap(120,200);wait(600)
assert p.locator('.flight').count()==1 and p.locator('.lifted').count()==1
print('transparent + rapid return passed')
swipe([280,230,170,70],'Cancel');wait();assert 'Finished' in p.locator('.focusbar h2').inner_text()
tap("Rotate");p.wait_for_selector(".flight canvas",timeout=45000);assert p.locator('.flight canvas').count()==1
print('cancel + live canvas passed')
tap('Browse');tap('‹ Collection');wait()
tap('Arrange');wait(400);before=positions();touch('Start',(120,200));touch('Move',(150,225));touch('Cancel');wait(400);assert positions()==before
print('cancel drag passed')
tap("Cancel");ready()
menu()
with p.expect_download() as dl:tap("Export collection")
dl.value.save_as('fixture.json')
a=json.loads(Path('fixture.json').read_text())
room=a["exhibitions"]["layouts"]["Private collection"]
room["members"]=list(a["curation"])[:3]
room["dark"]=True
room["positions"]={room["members"][0]:dict(field=True,x=36,y=44,w=78,r=23,pose=1)}
a["exhibitions"]["layouts"]["Evening"]=a["exhibitions"]["layouts"].pop("Private collection")
a["exhibitions"]["active"]="Evening"
Path("sample.json").write_text(json.dumps(a))
p.goto(url.split('?')[0]);p.locator('#archive').tap()
key="capsule.press.resin.v1"
for existing in [False,True]:
 p.evaluate("""()=>{window.states=[];for(const k of ['setItem','removeItem']){const f=Storage.prototype[k];Storage.prototype[k]=function(...a){const r=f.apply(this,a);states.push({...localStorage});return r}}}""")
 p.locator('input[type=file][accept=".json,application/json"]').last.set_input_files('sample.json' if existing else 'fixture.json');wait(900)
 states=p.evaluate("states");print('snapshots',len(states),p.locator('.vault-status').all_text_contents());assert len(states)==5
 for i,state in enumerate(states):
  p.evaluate("s=>{localStorage.clear();Object.assign(localStorage,s)}",state)
  p.reload(wait_until='domcontentloaded')
  got=p.evaluate('({...localStorage})')
  assert key+'.vault-import.021' not in got
  assert got==(states[-1] if i>=3 else old), (i,got.keys())
 assert json.loads(got[key])['casts']==a['records']
 if existing:assert json.loads(got[key+'.exhibition.021'])['layouts']['Evening']==room
 print('all stops passed',existing)
 old=states[-1];p.locator('#archive').tap()

b.close();pw.stop();srv.shutdown()
