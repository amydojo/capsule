"""Run with Python Playwright and Chromium, after preparing public/press/vendor as for VAULT 020."""
from pathlib import Path
import threading,http.server,functools,os
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/"public")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
out=Path(os.getenv("OUTPUT","/tmp/capsule-journey-023"));out.mkdir(parents=True,exist_ok=True);os.chdir(out)
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
p=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
p.on('pageerror',lambda e:print(e))
p.on('response',lambda r:print(r.url) if r.status>=400 else None)
url='http://127.0.0.1:4173/press/?vaultStudy=collection'
url=url.replace('4173',str(srv.server_port))
def shot(n):p.screenshot(path=n+'.png')

Path("rc23").mkdir(exist_ok=True)
import json
p.set_default_timeout(90000)
p.on('dialog',lambda d:d.accept())
def wait(t=500):p.wait_for_timeout(t)
def tap(s):p.locator(s).first.tap()
def snap(s):shot('rc23/'+s)
def info():print(p.locator('body').inner_text()[-390:])
def vault(t):p.locator('#exhibition').get_by_text(t,exact=True).first.tap()
def obj():return p.evaluate("JSON.parse(localStorage.getItem('capsule.press.resin.v1')).casts")
p.goto(url.split('?')[0]);p.wait_for_selector('#object3d');wait();snap('studio');info()
tap("#inlay");tap("[data-kind=bead]");wait(250)
p.locator('#duration').select_option('0')
for i in range(6):
 if p.locator('#action').inner_text().lower()=='cast':break
 tap('#pour');wait(150)
print('fill',p.locator('#action').inner_text());tap('#pour');p.wait_for_selector('#release:enabled');tap('#release');wait(1550);snap('release');info()
tap('#finishStart');tap('[data-finish-tool=hardware]');tap('[data-finding=ring]');snap('finish');tap('#finishSave');wait(500);print('records',[(c['id'],c.get('finishParent')) for c in obj()]);snap('kept')
tap('#archive');p.wait_for_function("document.querySelectorAll('.relic img').length===2");snap('collection')
records=obj();assert records[1]['objects'][0]['kind']=='bead';assert records[0]['finishParent']==records[1]['id']
p.touchscreen.tap(120,200);wait(650);vault("Rotate");p.wait_for_selector(".flight canvas");vault("Light")
cdp=p.context.new_cdp_session(p)
def touch(t,x):cdp.send('Input.dispatchTouchEvent',dict(type='touch'+t,touchPoints=[dict(x=x,y=332,id=0)] if x else []))
touch('Start',90);touch('Move',142);touch('Move',247);touch('End',0);wait(1300)
def capture(name):
 with p.expect_download(timeout=18000) as d:vault('Capture')
 d.value.save_as('rc23/'+name+'.png')
 raw=Path('rc23/'+name+'.png').read_bytes()
 assert raw[:4]==b'\x89PNG' and int.from_bytes(raw[16:20],"big")==1080 and int.from_bytes(raw[20:24],"big")==1350
 print("download",d.value.suggested_filename)
capture("whole");vault("Macro");wait(1800);snap("macro");capture("detail")
vault("‹ Collection");p.wait_for_selector('.flight',state='detached');assert not p.locator('.lifted').count()
vault('‹ Studio');p.wait_for_selector('#pour');assert records==obj();print('studio returned; original and finish unchanged')
assert Path("rc23/whole.png").read_bytes()!=Path("rc23/detail.png").read_bytes()
p.reload();p.wait_for_selector("#archive");tap("#archive")
p.wait_for_function("document.querySelectorAll('.relic img').length===2")
assert obj()==records
print("full reload preserved")
b.close();pw.stop();srv.shutdown()
