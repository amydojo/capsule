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

    import json, time
    page.on("console",lambda m: print(m.text[:500]) if m.type=="error" else None)
    page.on("pageerror",lambda e:print(e))
    page.emulate_media(reduced_motion='reduce')
    page.goto('http://127.0.0.1:8030/')
    page.wait_for_selector('#object3d')
    def state():
        return page.evaluate('JSON.parse(localStorage["capsule.press.resin.v1"])')
    def click(i):
        page.eval_on_selector('#'+i,'b=>b.click()')
    x,y=center()
    touch('Start',(x-30,y+15));touch('Move',(x+30,y));touch('End')
    assert len(state()['draft']['alchemy']['events'])==1
    assert state()['draft']['alchemy']['events'][0]['mix'][0]==1
    tap('[aria-label=Milk]')
    page.wait_for_function('document.querySelector("#mixing").textContent==="Milk"',timeout=8000)
    touch('Start',(x+14,y));page.wait_for_timeout(550);touch('End')
    events=state()['draft']['alchemy']['events']
    print('two deposits',events)
    tap('#rod')
    touch('Start',(x-41,y))
    for a,b in [(-18,-27),(16,-34),(42,-9),(30,20),(0,22)]:
        start=time.monotonic();touch('Move',(x+a,y+b))
        page.wait_for_timeout(45)
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const g=document.querySelector("#object3d").getContext("webgl2");g.readPixels(150,150,1,1,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));r(1)})))')
        print('move + forced readback ms', round((time.monotonic()-start)*1000))
    if os.getenv("CAPTURES"):
        page.screenshot(path=os.path.join(os.environ['CAPTURES'],'rod.jpg'),quality=93)
    touch('End')
    assert state()['draft']['alchemy']['events'][:2]==events
    assert len(state()['draft']['alchemy']['events'][-1]['path'])>6
    print('stroke OK')
    tap('#stir')
    assert len(state()['draft']['alchemy']['events'])==2
    touch('Start',(x-41,y));touch('Move',(x+24,y+7));touch('End')
    tap('#rod')
    assert page.inner_text('#mixing')=='Hold'
    assert state()['draft']['alchemy']['events'][-1]['rod']
    click('supplies')
    page.once('dialog',lambda d:d.accept("Cameo"))
    page.get_by_text('Save formulation',exact=True).click()
    page.wait_for_selector('text=Drop · Cameo')
    page.reload()
    page.wait_for_selector('#object3d')
    click('supplies')
    page.get_by_text('Drop · Cameo',exact=True).click()
    click('pour')
    page.touchscreen.tap(x+25,y-20)
    last=state()['draft']['alchemy']['events'][-1]
    print('formulation',last)
    assert last['layer']==1 and last['formulaId'] and last['mix'][2]>0
    click('pour')
    page.select_option('#duration','0')
    click('pour')
    page.wait_for_selector('#release:enabled')
    x,y=center()
    touch('Start',(x,y+115));touch('Move',(x,y-15));touch('End')
    page.wait_for_selector('#exports',state='visible')
    c=state()['casts'][0]
    assert c['finalState']['ready'] and c['alchemy']['events'][-1]==last
    print('released',c['id'])
    page.reload()
    page.wait_for_selector('#object3d')
    assert state()['casts'][0]==c
    page.set_input_files('#importRecord',dict(name='art.json',mimeType='application/json',buffer=json.dumps(c).encode()))
    page.wait_for_timeout(700)
    print('import',page.inner_text('#status'))
    assert len(state()['casts'])==1 and page.is_visible('#exports')
    assert not errors,errors
    original=json.loads(json.dumps(c))
    page.evaluate('localStorage.removeItem("capsule.press.resin.v1")')
    page.reload()
    page.wait_for_selector("#object3d")
    page.set_input_files("#importRecord",dict(name="art.json",mimeType="application/json",buffer=json.dumps(original).encode()))
    page.wait_for_selector("#exports",state="visible")
    assert state()["casts"]==[original] and not errors,errors
    print('PASS')
