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

    def press(mode):
        x,y = center()
        if mode == "pop":
            touch("Start",(x,y))
            page.wait_for_timeout(550)
        else:
            start,mid,end = ((x+96,y),(x+125,y),(x+155,y)) if mode=="peel" else (
                (x,y+90),(x,y+45),(x,y+8))
            touch("Start",start)
            touch("Move",mid)
            page.wait_for_timeout(100)
            if os.getenv("CAPTURES"):
                page.screenshot(path=os.path.join(os.environ["CAPTURES"],mode+".jpg"))
            touch("Move",end)
        touch("End")

    def open_studio(query):
        page.goto("http://127.0.0.1:8030/"+query)
        page.wait_for_selector("#object3d",state="visible")
        page.wait_for_function('document.querySelector("#status").textContent===""')

    open_studio("?study=pop")
    for mode in ["pop","peel","invert"]:
        if mode!="pop":
            tap("[data-study="+mode+"]")
        page.wait_for_url("**/?study="+mode)
        press(mode)
        page.wait_for_selector("#again[data-ready=true]")
        page.wait_for_timeout(1000)
        assert page.evaluate("visualViewport.scale===1 && localStorage.length===0")
        print(mode,"release OK")
        if mode=="pop":
            x,y=center()
            before=page.eval_on_selector("#object3d","c=>c.toDataURL()")
            touch("Start",(x,y))
            touch("Move",(x+66,y+10))
            touch("End")
            page.wait_for_timeout(300)
            assert page.eval_on_selector("#object3d","c=>c.toDataURL()")!=before
            print("orbit OK")
        tap("#again")
        page.wait_for_selector("#again[data-ready=false]",timeout=20000)
        page.wait_for_timeout(250)
        assert page.is_visible("#again[data-ready=false]")
        print(mode,"replay OK")

    open_studio("")
    tap("[data-kind=remy]")
    for _ in range(2):
        tap("#pour")
    page.select_option("#duration","0")
    tap("#pour")
    page.wait_for_selector("[data-study=pop]")
    press("pop")
    page.wait_for_selector("#exports",state="visible")
    records='JSON.parse(localStorage["capsule.press.resin.v1"]).casts'
    saved=page.evaluate(records)
    assert len(saved)==1 and saved[0]["finalState"]["ready"] and saved[0]["released"]
    print("saved",saved[0]["id"])
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#object3d",state="visible")
    tap("#archive")
    tap(".registry")
    page.wait_for_selector("#exports",state="visible")
    assert page.evaluate(records)==saved
    assert not errors,errors
    print("Vault reload OK",saved[0]["id"])
    browser.close()
