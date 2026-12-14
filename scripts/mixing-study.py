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

    import math, json,base64,time
    page.emulate_media(reduced_motion='reduce')
    page.on('pageerror',lambda e:print(e))
    page.on('console',lambda m:print(m.text[:420]) if m.type=='error' else None)
    page.goto('http://127.0.0.1:8030/')
    page.wait_for_selector('#object3d')
    def frame():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
    def shot(name):
        frame()
        url=page.eval_on_selector('#object3d','c=>c.toDataURL("image/jpeg",.93)')
        open(os.path.join(os.getenv("CAPTURES","/tmp"),name+'.jpg'),'wb').write(base64.b64decode(url.split(',')[1]))
        print(name)
    def drop(i,x,y):
        return dict(at=1700000000000,x=x,y=y,z=.65,q=.9,layer=0,mix=[int(k==i) for k in range(6)])
    def stroke(points,speed):
        return dict(at=1700000010000,layer=0,rod=True,path=[[x,y,speed] for x,y in points])
    def circle(x,y,r,n):
        return [(x+r*math.cos(i*math.tau/n),y+r*math.sin(i*math.tau/n)) for i in range(n+1)]
    d=[drop(0,.37,.5),drop(1,.63,.5),drop(2,.5,.62)]
    sweep=stroke([(.29+i*.009,.5+.065*math.sin(i*.15)) for i in range(48)],.24)
    swirl=stroke(circle(.5,.5,.135,52),.4)
    fast=stroke(sum([circle(.5,.5,r,80) for r in [.12,.23,.3,.19,.105]],[]),.98)
    def show(name,events):
        draft=dict(title='Study',profile='Classic',mold='Tag',material='Clear',pigment='#d5d3c8',density=.24,sparkle=.15,bubbles=.25,stir=0,fill=1,layers=[],seed=8731,objects=[],duration=0,alchemy=dict(v=14,mode='blend',events=events))
        page.evaluate('d=>{const key="capsule.press.resin.v1";localStorage[key]=JSON.stringify({version:1,casts:[],draft:d});window.dispatchEvent(new StorageEvent("storage",{key}))}',draft)
        shot(name)
    show('untouched',d)
    show('gentle',d+[sweep])
    show('circle',d+[swirl])
    show('local',d+[stroke(circle(.36,.5,.052,30),.35)])
    show('vigorous',d+[fast])
    show('other',[drop(0,.37,.5),drop(3,.63,.5),drop(5,.5,.62),swirl])
    assert not errors,errors
