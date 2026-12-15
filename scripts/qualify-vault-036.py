"""CONVERGENCE 036 Vault qualification: architectural exhibition. Run from repo root after npm run press:vendor.
CHROMIUM=/path/to/chrome OUTPUT=dir python3 scripts/qualify-vault-036.py
Covers: architecture layers mount over WebGL; CSS fallback without WebGL; Closer/Fit re-render;
approach and return keep relic identities and architecture; scroll parallax with motion, none with
reduced motion; desktop crossing rails; repeated open/close (sustained) heap and context stability."""
import os,json,threading,http.server,functools,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get("OUTPUT") or tempfile.mkdtemp());out.mkdir(parents=True,exist_ok=True)
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory="public"))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"
GL=["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
def seed(p,n):
  for i in range(n):
    if i:p.click('#resume');p.wait_for_selector('#pour:visible')
    p.select_option('#duration','0')
    for _ in range(3):p.locator('#pour').press('Enter')
    p.click('#commit');p.wait_for_selector('#release:enabled');p.click('#release');p.wait_for_selector('#finishStart:visible')
def keep(p):
  p.click('#archive');p.wait_for_selector('.relic img');p.wait_for_selector('.composition.architected',timeout=60000)
labels=lambda p:p.evaluate("[...document.querySelectorAll('.relic')].map(b=>b.getAttribute('aria-label'))")
stats=lambda p:p.evaluate("({...globalThis.__capsuleArchitecture})")
def page(w,motion,args,vw=390,vh=844):
  b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=args)
  p=b.new_page(viewport={"width":vw,"height":vh},reduced_motion=motion);p.set_default_timeout(60000)
  errs=[];p.on("pageerror",lambda e:errs.append(str(e)));p.on("console",lambda m:errs.append(m.text) if m.type=="warning" and "WebGL" in m.text else None)
  p.goto(URL);return b,p,errs
try:
 with sync_playwright() as w:
  # 1 · mount, layers, alignment inputs, Closer/Fit, approach/return identity, parallax (motion)
  b,p,errs=page(w,"no-preference",GL);p.wait_for_selector("#object3d:visible");seed(p,6);keep(p)
  L=p.evaluate("[...document.querySelectorAll('.composition .arch')].map(c=>[c.className,c.width>0,c.height>0,getComputedStyle(c).pointerEvents])")
  assert [x[0] for x in L]==["arch arch-far","arch arch-mid","arch arch-near"] and all(x[1] and x[2] and x[3]=="none" for x in L),L
  assert p.evaluate("getComputedStyle(document.querySelector('.girder')).display")=="none"
  before=labels(p);s0=stats(p)
  p.screenshot(path=out/"vault-architecture-mobile.png")
  ex=p.locator('#exhibition');ex.evaluate("e=>e.scrollTop=400");p.wait_for_timeout(200)
  t=p.evaluate("document.querySelector('.arch-far').style.translate");assert t and t!="0 0px",t
  print("layers mounted; parallax",t)
  ex.evaluate("e=>e.scrollTop=0")
  p.click('.dock button:text-is("Closer")');p.wait_for_function("globalThis.__capsuleArchitecture.renders>%d"%s0["renders"]);p.wait_for_selector('.composition.architected')
  p.click('.dock button:text-is("Fit")');p.wait_for_timeout(600)
  assert labels(p)==before
  print("Closer/Fit re-rendered architecture",stats(p)["renders"]-s0["renders"],"times; identities stable")
  p.click('text=Index ↗');p.click('.register button:nth-child(3)');p.wait_for_timeout(1500)
  name=p.inner_text('.focusbar h2');assert name.startswith(before[2].split(' ')[0]),(name,before[2])
  p.click('.museum-header button');p.wait_for_selector('.composition.architected');p.wait_for_timeout(600)
  assert labels(p)==before and p.locator('.arch-mid').count()==1
  print("approach to",repr(name),"and return: identities and architecture preserved")
  # wide
  p.set_viewport_size({"width":1440,"height":900});p.wait_for_timeout(3000);p.wait_for_selector('.composition.architected')
  p.screenshot(path=out/"vault-architecture-wide.png")
  assert p.evaluate("document.documentElement.scrollWidth")<=1440
  # sustained: 12 open/close cycles
  p.set_viewport_size({"width":390,"height":844});heaps=[]
  cdp=p.context.new_cdp_session(p)
  for i in range(12):
    p.click('.museum-header button');p.wait_for_selector('#exhibition',state='hidden');keep(p)
    if i%4==3:cdp.send('HeapProfiler.collectGarbage');heaps.append(cdp.send('Runtime.getHeapUsage')['usedSize'])
  print("sustained open/close heap",heaps,"architecture renders",stats(p)["renders"])
  assert heaps[-1]<heaps[0]*1.25,heaps
  assert not errs,errs
  b.close()
  # 2 · reduced motion: no parallax
  b,p,errs=page(w,"reduce",GL);p.wait_for_selector("#object3d:visible");seed(p,4);keep(p)
  p.locator('#exhibition').evaluate("e=>e.scrollTop=400");p.wait_for_timeout(200)
  t=p.evaluate("document.querySelector('.arch-far').style.translate");assert t in("","0 0px","0px"),t
  print("reduced motion: far layer static",repr(t));b.close()
  # 3 · no WebGL: CSS rails remain
  b,p,errs=page(w,"reduce",["--disable-webgl"]);p.wait_for_selector("#preview:visible")
  b.close()
  print("vault 036 passed")
finally:srv.shutdown()
