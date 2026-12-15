"""CONVERGENCE 035. Run from repo root after npm run press:vendor.
Requires Python Playwright with Chromium or CHROMIUM=/path/to/chromium.
Screenshots go to OUTPUT (default a temporary directory).
"""
import os, tempfile, threading, http.server, functools
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path(os.environ.get("OUTPUT") or tempfile.mkdtemp())
out.mkdir(exist_ok=True,parents=True)
print("Screenshots",out)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory="public"))
threading.Thread(target=server.serve_forever,daemon=True).start()

def run():
    url=f"http://127.0.0.1:{server.server_port}/press/"
    with sync_playwright() as w:
        for case,motion,flat in [(controls,"reduce",True),(recovery,"reduce",True),(lifecycle,"reduce",False),(release,"no-preference",False)]:
            args=["--disable-webgl"] if flat else ["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
            b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=args)
            p=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,reduced_motion=motion)
            errors=[]
            p.on("pageerror",lambda e:errors.append(str(e)))
            p.set_default_timeout(30000)
            p.goto(url)
            p.wait_for_selector("#preview:visible" if flat else "#object3d:visible")
            case(p)
            assert not errors,errors
            print(case.__name__,"passed",flush=True)
            b.close()

def controls(p):
    def shot(n):
     p.wait_for_timeout(700);p.screenshot(path=out/(n+'.png'))
    
    def tap(id):p.locator(id).tap(timeout=30000)
    def state():return p.evaluate('JSON.parse(localStorage["capsule.press.resin.v1"])')
    p.set_default_timeout(30000)
    cdp=p.context.new_cdp_session(p)
    def touch(name,x=0,y=0):
     cdp.send('Input.dispatchTouchEvent',dict(type='touch'+name,touchPoints=[] if name in ['End','Cancel'] else [dict(x=x,y=y,id=1)]))
    def center(sel):
     d=p.locator(sel).bounding_box();return d['x']+d['width']/2,d['y']+d['height']/2
    x,y=center('#dial')
    touch('Start',x,y-32);touch('Move',x+32,y);touch('End')
    print('dose',p.inner_text('#amount'))
    assert float(p.inner_text('#amount'))>.7
    x,y=center('#pour')
    touch('Start',x,y);p.wait_for_timeout(340);touch('Cancel')
    f=state()['draft']['fill'];p.wait_for_timeout(200)
    assert .34<f<1 and state()['draft']['fill']==f
    touch('Start',x,y);p.wait_for_timeout(2000);touch('End')
    assert state()['draft']['fill']==1 and not p.is_visible('#seal')
    tap('#pour')
    shot('lock')
    r=p.locator('#bolt').bounding_box()
    touch('Start',r['x']+9,r['y']+r['height']/2)
    touch('Move',r['x']+r['width']+2,r['y']+r['height']/2);touch('End')
    p.wait_for_selector("#release:visible")
    # 036: the chamber can become visible a frame before #release settles to disabled. Record the
    # instantaneous observation, then require the persisted state (one cast, release disabled).
    seen=(len(state()['casts']),p.is_disabled('#release'))
    p.wait_for_function('JSON.parse(localStorage["capsule.press.resin.v1"]).casts.length===1&&document.getElementById("release").disabled',timeout=5000)
    print('lock committed; first observation (casts, release disabled)',seen,flush=True)
    print('cancel, hold, lock, cure gate passed')
    tap('#archive')
    tap('.museum-header button')
    assert p.is_visible("#release") and p.is_disabled("#release")

def recovery(p):
    def shot(n):
     p.wait_for_timeout(700);p.screenshot(path=out/(n+'.png'))
    
    def tap(id):p.locator(id).tap(timeout=30000)
    def state():return p.evaluate('JSON.parse(localStorage["capsule.press.resin.v1"])')
    p.set_default_timeout(30000)
    p.wait_for_selector('#preview:visible')
    tap("#resin")
    p.select_option("#fields select[aria-label=Resin]","Milk")
    assert state()["draft"]["material"]=="Milk"
    tap("#done")
    p.set_viewport_size(dict(width=1280,height=800))
    shot("wide")
    p.set_viewport_size(dict(width=390,height=844))
    tap('#molds')
    tap("#fields button:has-text('Shape your own')")
    p.locator('.sculpt-canvas').press('ArrowUp')
    tap("button:has-text('Use silhouette')")
    assert state()['draft']['mold']=='Custom'
    tap('#inclusions')
    tap('[data-kind=bead]')
    tap('#selection')
    p.locator('.depth035').press('End')
    assert state()['draft']['objects'][0]['depth']==1
    tap('#done')
    print('sculpt, flat renderer and suspension passed',flush=True)
    tap('#archive')
    with p.expect_file_chooser() as fc:tap("button:text-is('Import collection'):visible")
    before=state()
    fc.value.set_files(dict(name="bad.json",mimeType="application/json",buffer=b'{}'))
    p.wait_for_timeout(300)
    print(p.inner_text('#exhibition')[:230],flush=True)
    assert state()==before

def lifecycle(p):
    def shot(n):
     p.wait_for_timeout(700);p.screenshot(path=out/(n+'.png'))
    
    def tap(id):p.locator(id).tap(timeout=30000)
    def state():return p.evaluate('JSON.parse(localStorage["capsule.press.resin.v1"])')
    p.set_default_timeout(30000)
    p.wait_for_selector('#object3d:visible')
    shot('bench')
    p.locator('#dial').press('ArrowUp')
    assert p.inner_text('#amount')=='0.54'
    tap("#molds")
    tap("#fields button:has-text('Shape your own')")
    p.locator(".sculpt-canvas").press("ArrowUp")
    tap("#done")
    tap('#needle')
    assert p.get_attribute('#needle','aria-pressed')=='true'
    tap('#inclusions')
    shot('tray')
    tap('[data-kind=bead]')
    if p.is_visible('#sheet'):tap('#done')
    p.select_option('#duration','0')
    for i in range(3):
     if p.inner_text('#action').lower().startswith('seal'):break
     tap('#pour')
    print(state()['draft']['fill'],state()['draft']['duration'],len(state()['draft']['objects']),flush=True)
    assert not p.is_visible('#seal')
    tap('#pour')
    p.evaluate("window.back=Storage.prototype.setItem; Storage.prototype.setItem=()=>{throw Error('full')};true")
    tap('#commit')
    assert p.is_visible('#seal') and not state()['casts']
    p.evaluate('Storage.prototype.setItem=window.back;true')
    tap('#commit')
    shot('cure')
    assert len(state()['casts'])==1
    p.reload()
    p.wait_for_selector('#release:enabled')
    tap('#release')
    orig=state()['casts'][0]
    assert orig['released']
    shot('original')
    tap('#finishStart')
    tap('[data-finish-tool=hardware]')
    tap('[data-finding=ring]')
    tap('#finishSave')
    v,o=state()['casts']
    assert orig==o and v['finishParent']==o['id'] and v['id']!=o['id']
    print('variant pass',flush=True)
    tap('#archive')
    p.wait_for_selector('.relic img',timeout=40000)
    shot('room')
    tap('text=Index ↗')
    tap('.register button:first-child')
    shot('enc')
    print(p.inner_text('#exhibition')[-240:])
    tap('.museum-header button')
    tap('text=Closer')
    tap('.dock button:text-is("Fit")')
    tap('.dock button:text-is("Arrange")')
    tap('[aria-label=Right]')
    tap('.dock button:text-is("Done"):visible')
    p.wait_for_selector('.relic')
    assert not p.is_visible('.composition.edit')
    assert p.evaluate('JSON.parse(localStorage["capsule.press.resin.v1.exhibition.021"]).layouts["Private collection"].positions')
    print("navigation and arrangement passed",flush=True)
    p.set_viewport_size({'width':1280,'height':800})
    tap('.museum-header button')
    tap('#resume')
    shot("desktop")
    print(p.evaluate('({width:document.documentElement.scrollWidth,heap:performance.memory.usedJSHeapSize})'))
    p.set_viewport_size(dict(width=390,height=844))
    p.wait_for_timeout(500)
    d=p.locator('#dial').bounding_box()
    cx,cy=d['x']+47,d['y']+47
    cdp=p.context.new_cdp_session(p)
    def touch(name,x=0,y=0):
     cdp.send('Input.dispatchTouchEvent',dict(type='touch'+name,touchPoints=[] if name in ['End','Cancel'] else [dict(x=x,y=y,id=1)]))
    touch('Start',cx,cy-32)
    touch('Move',cx+32,cy)
    touch('End')
    assert float(p.inner_text('#amount'))>.7
    print('rotary touch passed')
    for i in range(3):
     tap('#archive')
     p.wait_for_timeout(300);print(i,p.inner_text("body")[-220:],flush=True)
     p.wait_for_selector('.relic img',timeout=35000)
     tap('.museum-header button')
     cdp.send('HeapProfiler.collectGarbage')
     print('JS heap',cdp.send('Runtime.getHeapUsage')['usedSize'],flush=True)

def release(p):
    def shot(n):
     p.wait_for_timeout(700);p.screenshot(path=out/(n+'.png'))
    
    def tap(id):p.locator(id).tap(timeout=30000)
    def state():return p.evaluate('JSON.parse(localStorage["capsule.press.resin.v1"])')
    p.set_default_timeout(30000)
    
    cdp=p.context.new_cdp_session(p)
    def touch(name,x=0,y=0):
     cdp.send('Input.dispatchTouchEvent',dict(type='touch'+name,touchPoints=[] if name in ['End','Cancel'] else [dict(x=x,y=y,id=1)]))
    def center(sel):
     d=p.locator(sel).bounding_box();return d['x']+d['width']/2,d['y']+d['height']/2
    p.select_option('#duration','0')
    for _ in range(2):p.locator('#pour').press('Enter')
    p.locator('#pour').press('Enter')
    tap('#commit')
    p.wait_for_selector('#release:enabled')
    p.wait_for_timeout(1300)
    x,y=center('#surface')
    touch('Start',x,y+76);touch('Move',x,y+44);touch('Cancel')
    assert not state()['casts'][0]['released']
    touch('Start',x,y+76)
    for d in [35,62,92,128,156]: touch('Move',x,y+76-d)
    p.wait_for_timeout(450);touch('End')
    p.wait_for_selector('#finishStart:visible')
    assert state()['casts'][0]['released']
    print('cancel and physical release',flush=True)
    p.wait_for_timeout(1200)
    tap('#finishStart')
    tap('[data-finish-tool=stamp]')
    p.touchscreen.tap(*center('#surface'))
    tap('#finishSave')
    assert state()['casts'][0]['finishing']['ops'][0]['tool']=='stamp'
    print('surface stamp passed',flush=True)
    tap('#archive')
    p.wait_for_selector('.relic img',timeout=45000)
    tap('text=Index ↗')
    tap('.register button:first-child')
    p.wait_for_timeout(1300)
    tap('.focusbar button:text-is("Rotate")')
    p.wait_for_selector('.flight canvas',timeout=35000)
    tap('.focusbar button:text-is("Macro")')
    with p.expect_download(timeout=35000) as ev:tap('.focusbar button:text-is("Capture")')
    print('capture',ev.value.suggested_filename,flush=True)

if __name__=="__main__":
    try: run()
    finally: server.shutdown()
