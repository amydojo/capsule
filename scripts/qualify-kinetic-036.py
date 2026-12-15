"""CONVERGENCE 036 kinetic qualification: dosage dial detents. Run from repo root after npm run press:vendor.
CHROMIUM=/path/to/chrome python3 scripts/qualify-kinetic-036.py"""
import os,math,threading,http.server,functools
from playwright.sync_api import sync_playwright
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory="public"))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--disable-webgl"])
  p=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,reduced_motion="reduce")
  errs=[];p.on("pageerror",lambda e:errs.append(str(e)))
  p.goto(f"http://127.0.0.1:{srv.server_port}/press/");p.wait_for_selector("#preview:visible")
  amt=lambda:float(p.inner_text('#amount'))
  p.focus('#dial');start=amt()
  p.keyboard.press('PageUp');assert abs(amt()-(math.floor(start*10)/10+.1))<1e-9,amt()
  p.keyboard.press('PageUp');p.keyboard.press('PageDown');p.keyboard.press('PageDown');assert abs(amt()-math.floor(start*10)/10)<1e-9,amt()
  p.keyboard.press('ArrowUp');assert abs(amt()-(math.floor(start*10)/10+.01))<1e-9
  p.keyboard.press('End');assert amt()==1.0;p.keyboard.press('PageUp');assert amt()==1.0
  p.keyboard.press('Home');assert amt()==.01;p.keyboard.press('PageDown');assert amt()==.01
  print("keyboard detents passed")
  cdp=p.context.new_cdp_session(p)
  def touch(t,x=0,y=0):cdp.send('Input.dispatchTouchEvent',dict(type='touch'+t,touchPoints=[] if t in('End','Cancel') else [dict(x=x,y=y,id=1)]))
  d=p.locator('#dial').bounding_box();cx,cy=d['x']+d['width']/2,d['y']+d['height']/2;R=40
  p.keyboard.press('Home');p.keyboard.press('PageUp');p.keyboard.press('PageUp');p.keyboard.press('PageUp');p.keyboard.press('PageUp');p.keyboard.press('PageUp')  # .50
  # Rotate clockwise ~32° (≈ +10.7 units raw, less with notch resistance): ends near .60 and settles onto it.
  pts=[(cx+R*math.sin(math.radians(a)),cy-R*math.cos(math.radians(a))) for a in range(0,34,2)]
  touch('Start',*pts[0])
  for x,y in pts[1:]:touch('Move',x,y)
  mid=amt();touch('End');p.wait_for_timeout(50)
  print("drag reading before release",mid,"after",amt())
  assert amt()==.6,amt()
  # Cancelled rotation restores the starting dose.
  touch('Start',*pts[0]);[touch('Move',x,y) for x,y in pts[1:8]];touch('Cancel');p.wait_for_timeout(50);assert amt()==.6,amt()
  print("rotary detent settle and cancel passed")
  assert not errs,errs
  b.close()
finally:srv.shutdown()
