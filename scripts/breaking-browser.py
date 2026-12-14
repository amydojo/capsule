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

    def open_studio(query):
        page.goto("http://127.0.0.1:8030/"+query)
        page.wait_for_selector('#object3d',state='visible')
        page.wait_for_timeout(500)

    def frame():
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')

    def shot(name):
        frame()
        if os.getenv('CAPTURES'):
            page.screenshot(path=os.path.join(os.environ['CAPTURES'],name+'.jpg'),quality=92)
        print(name,flush=True)

    def assert_seated():
        assert page.is_visible('#again[data-ready=false]')
        assert page.evaluate('visualViewport.scale===1 && localStorage.length===0')

    open_studio('?study=release')
    shot('seated')
    x,y=center()
    touch('Start',(x,y+115))
    touch('Move',(x,y+80))
    shot('tension')
    touch('Move',(x,y+26))
    shot('inversion')
    touch('Move',(x,y+92))
    shot('reversed')
    touch('Cancel')
    page.wait_for_timeout(700)
    assert_seated()
    shot('recovered')
    touch('Start',(x,y+115))
    touch('Move',(x,y+14))
    shot('threshold')
    assert_seated()
    touch('Move',(x,y-9))
    touch('End')
    page.wait_for_selector('#again[data-ready=true]')
    page.wait_for_timeout(1450)
    shot('held')
    assert page.evaluate('visualViewport.scale===1 && localStorage.length===0')
    touch('Start',(x,y))
    touch('Move',(x+55,y-18))
    touch('End')
    shot('turned')
    with page.expect_download() as photo:
        tap('#photoStudy')
    assert photo.value.suggested_filename.endswith('.png')
    print('photo',photo.value.suggested_filename)
    tap('#again')
    assert_seated()
    tap('#again')
    page.wait_for_selector('#again[data-ready=true]')
    print('replay and accessible release OK')
    assert not errors,errors
    for shape,profile in [('Card','Thin'),('Heart','Chunky')]:
        open_studio('?study=release&mold='+shape+'&profile='+profile)
        x,y=center()
        touch('Start',(x,y+102))
        touch('Move',(x,y+102),(x+43,y))
        touch('Move',(x,y+25),(x+99,y))
        shot(shape)
        assert_seated()
        touch('Move',(x,y-34),(x+91,y))
        touch('End')
        page.wait_for_selector('#again[data-ready=true]',timeout=20000)
        assert page.evaluate('visualViewport.scale===1 && localStorage.length===0')
        print(shape,profile,'released')

    open_studio('')
    tap('[data-kind=remy]')
    for _ in range(2):
        tap('#pour')
    page.select_option('#duration','0')
    tap('#pour')
    page.wait_for_selector('#release:enabled')
    x,y=center()
    touch('Start',(x,y+105))
    touch('Move',(x,y+44))
    touch('Cancel')
    records='JSON.parse(localStorage["capsule.press.resin.v1"]).casts'
    before=page.evaluate(records)
    assert len(before)==1 and not before[0]['released'] and before[0]['demoldSnapshot']['ready']
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('#object3d',state='visible')
    tap('#archive')
    tap('.registry')
    page.wait_for_selector('#release:enabled')
    x,y=center()
    touch('Start',(x,y+103))
    for i in range(1,8):
        touch('Move',(x,y+103-i*19))
        page.wait_for_timeout(160)
    touch('End')
    page.wait_for_selector('#exports',state='visible')
    page.eval_on_selector('#release','b=>b.click()')
    saved=page.evaluate(records)
    assert len(saved)==1 and saved[0]['id']==before[0]['id']
    assert saved[0]['finalState']==before[0]['demoldSnapshot']
    assert saved[0]['objects']==before[0]['objects'] and saved[0]['cureRecipe']==before[0]['cureRecipe']
    page.reload(wait_until='domcontentloaded')
    page.wait_for_selector('#object3d',state='visible')
    tap('#archive')
    tap('.registry')
    page.wait_for_selector('#exports',state='visible')
    assert page.evaluate(records)==saved
    print('One artifact, snapshot preserved through interrupted pull, duplicate attempt and reload',saved[0]['id'])
    assert not errors,errors
