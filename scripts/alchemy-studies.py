"""Serve public/press on port 8030. Requires Python Playwright and Chromium."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as runner:
    browser = runner.chromium.launch(executable_path=os.getenv("CHROME"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--no-proxy-server"])
    page = browser.new_page(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    session = page.context.new_cdp_session(page)

    def touch(kind, *points):
        session.send("Input.dispatchTouchEvent", {"type":"touch"+kind,
            "touchPoints":[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]})

    def center():
        rect = page.locator("#surface").bounding_box()
        return rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2

    def tap(selector):
        page.locator(selector).tap()

    import json,math,base64,time
    page.emulate_media(reduced_motion="reduce")
    page.on("console",lambda m: print(m.text[:500]) if m.type=="error" else None)
    page.on("pageerror",lambda e:print(e))
    def frame():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
    def click(n):
        page.eval_on_selector('#'+n,'e=>e.click()')
    def snap(n):
        frame()
        raw=page.eval_on_selector('#object3d','e=>e.toDataURL("image/jpeg",.91)')
        open(os.path.join(os.getenv('CAPTURES','/tmp'),n+'.jpg'),'wb').write(base64.b64decode(raw.split(',')[1]))
        print(n)
    events=[]
    def drop(i,x,y,z,q=.8):
        events.append(dict(x=x,y=y,z=z,q=q,at=1670000000000,layer=0,mix=[int(k==i) for k in range(6)]))
    drop(0,.41,.57,.46);drop(1,.60,.42,.52);drop(2,.43,.40,.38);drop(3,.57,.62,.7)
    events.append(dict(at=1670000000000,layer=0,path=[[.5+.184*math.cos(i*.14),.5+.19*math.sin(i*.14),.43] for i in range(56)]))
    drop(4,.5,.46,.8)
    for mode in ['bloom','filament','marble','blend']:
        draft=dict(title='Rose study',profile='Classic',mold='Tag',material='Clear',pigment='#d5d3c8',density=.24,sparkle=.15,bubbles=.25,stir=0,fill=1,layers=[],seed=8731,objects=[],duration=0,alchemy=dict(v=13,mode=mode,events=events))
        page.add_init_script('localStorage["capsule.press.resin.v1.'+mode+'"]='+json.dumps(json.dumps(dict(version=1,casts=[],draft=draft))))
        page.goto("http://127.0.0.1:8030/?alchemy="+mode)
        page.wait_for_selector('#object3d',state='visible')
        snap(mode)
        if mode!='blend':continue
        click('lift');frame()
        x,y=center()
        touch('Start',(x-73,y));touch('Move',(x-18,y+13));touch('End')
        snap('angle')
        touch('Start',(x-80,y),(x+80,y));touch('Move',(x-141,y),(x+141,y));touch('End')
        snap('detail')
        click('lift');click('pour');frame();snap('cured')
        click('release');frame();snap('kept')
        print(page.inner_text('#status'),errors)
