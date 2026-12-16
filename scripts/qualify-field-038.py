"""CONVERGENCE 038 independent regression on BORT's FIELD TEST 001 collection (scripts/fixtures/field-test-001-collection.json).
CHROMIUM=/path/to/chrome python3 scripts/qualify-field-038.py      (repo root, after npm run press:vendor)
Each line states whether a result is OBSERVED (exercised live in this run) or RECORDED (read from BORT's exported records,
which the app wrote during the field test and which this run imports unchanged). Headless Chromium 390x664 and 900x730;
not WebKit, not a physical device. Arrangement commit/cancel is qualified separately by qualify-arrangement-038.py."""
import os,json,threading,http.server,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
FIX=json.loads((ROOT/"fixtures/field-test-001-collection.json").read_text())
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory=os.environ.get("PUBLIC","public")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"
ORIGINAL,VARIANT,SAFFRON="P-MXPC4V4C-ARFF","P-MXPC69OT-95WH","P-MXPC8U3K-VRJ9"
rec={r["id"]:r for r in FIX["records"]}
def say(kind,msg):print(f"{kind:8} {msg}",flush=True)
# RECORDED facts: what BORT's own build wrote. Asserted so a damaged fixture cannot pass silently.
o,v,s=rec[ORIGINAL],rec[VARIANT],rec[SAFFRON]
assert o["mold"]=="Custom" and v["mold"]=="Custom" and o["customShape"]==v["customShape"] and len(o["customShape"])>8
say("RECORDED","custom mold geometry survived manufacture: original and variant carry the same %d-point silhouette"%len(o["customShape"]))
assert [x["kind"] for x in o["objects"]]==["bead"]==[x["kind"] for x in v["objects"]]
say("RECORDED","pearl inclusion (bead) present in original and descendant")
assert v["finishParent"]==ORIGINAL and "finishing" not in o and [(x["tool"],x["metal"]) for x in v["finishing"]["ops"]]==[("gild","gold")]
say("RECORDED","gold leaf applied to a variant; original carries no finishing (immutable ancestry)")
ev=s["alchemy"]["events"];assert any(e.get("mix") for e in ev) and any(e.get("rod") for e in ev)
say("RECORDED","pigment deposition followed by rod mixing recorded in Saffron Orbit's alchemy")
with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  ctx=b.new_context(viewport={"width":900,"height":730},accept_downloads=True);p=ctx.new_page();p.set_default_timeout(90000)
  p.on("dialog",lambda d:d.accept());errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(URL);p.wait_for_selector("#archive");p.click("#archive")
  with p.expect_file_chooser() as fc:p.locator("button:text-is('Import collection'):visible").first.click()
  fc.value.set_files(dict(name="field-test-001.json",mimeType="application/json",buffer=json.dumps(FIX).encode()))
  p.wait_for_function("document.querySelectorAll('.relic').length===3");p.wait_for_selector(".composition.architected")
  stored=lambda:{c["id"]:c for c in json.loads(p.evaluate("localStorage['capsule.press.resin.v1']"))["casts"]}
  def same(a,b):return all(json.dumps(a.get(k),sort_keys=True)==json.dumps(b.get(k),sort_keys=True) for k in b)
  st=stored();assert set(st)=={ORIGINAL,VARIANT,SAFFRON} and all(same(st[i],rec[i]) for i in rec)
  say("OBSERVED","import preserves all three records field-for-field")
  # Optical examination and photograph of the gilded descendant
  p.click('text=Index ↗');p.locator('.register button:has-text("Finished")').first.click();p.wait_for_selector('.focusbar')
  p.locator('.focusbar button:text-is("Macro")').click()
  p.wait_for_function("!document.querySelector('.focusbar button.command-primary')?.disabled",timeout=120000);p.wait_for_timeout(400)
  F=p.evaluate("(()=>{const r=document.querySelector('.capture-frame').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
  assert abs(F[2]*1.25-F[3])<1.5,F
  bar=p.evaluate("(()=>{const r=document.querySelector('.focusbar').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()")
  assert bar[0]>=F[0]+F[2]-1 or bar[1]>=F[1]+F[3]-1,("instruments overlap the frame",F,bar)
  shot=p.screenshot();p.evaluate("document.querySelector('.capture-frame').style.visibility='hidden'")
  with p.expect_download() as dl:p.locator('.focusbar button.command-primary').click()
  path=dl.value.path();
  from PIL import Image,ImageChops,ImageStat;import io
  ex=Image.open(path).convert("RGB");assert ex.size==(1080,1350),ex.size
  sc=Image.open(io.BytesIO(shot)).convert("RGB").crop((round(F[0]),round(F[1]),round(F[0]+F[2]),round(F[1]+F[3]))).resize(ex.size)
  diff=max(ImageStat.Stat(ImageChops.difference(sc,ex)).mean);assert diff<3,diff
  say("OBSERVED","Macro examination: 4:5 frame clear of instruments; export 1080x1350 matches the framed preview (mean abs diff %.1f/255)"%diff)
  st=stored();assert same(st[ORIGINAL],rec[ORIGINAL]) and same(st[VARIANT],rec[VARIANT])
  say("OBSERVED","examination and export leave original and descendant records unchanged")
  # Return to manufacture
  p.click('.museum-header button');p.wait_for_timeout(500)
  p.locator('#exhibition .museum-header button:has-text("Make")').click();p.wait_for_selector('#pour:visible')
  say("OBSERVED","return from Vault to manufacture: bench and pour control available")
  # Pigment deposition and rod mixing, live
  p.locator('#pour').press('Enter');p.wait_for_timeout(500)
  ink=lambda:p.evaluate("document.body.dataset.ink")
  p.locator('#rod').dispatch_event('pointerdown',{"isPrimary":True,"button":0});assert ink()=="waiting",ink()
  p.locator('[data-dye]').nth(5).dispatch_event('pointerdown',{"isPrimary":True,"button":0});assert ink()=="selected",ink()
  r=p.locator('#surface').bounding_box();cx,cy=r["x"]+r["width"]/2,r["y"]+r["height"]/2
  p.mouse.move(cx,cy);p.mouse.down();p.wait_for_timeout(350);p.mouse.up();p.wait_for_timeout(300);assert ink()=="deposited",ink()
  p.locator('#rod').dispatch_event('pointerdown',{"isPrimary":True,"button":0});assert ink()=="manipulate",ink()
  p.mouse.move(cx,cy);p.mouse.down();p.mouse.move(cx+30,cy+12,steps=5);assert ink()=="mixing",ink();p.mouse.up();p.wait_for_timeout(300)
  a=json.loads(p.evaluate("localStorage['capsule.press.resin.v1']"))["draft"]["alchemy"]["events"]
  assert any(e.get("mix") for e in a) and any(e.get("rod") for e in a)
  say("OBSERVED","next action stated before each gesture (waiting, selected, deposited, manipulate, mixing); deposit and rod stroke recorded")
  # Interrupted demold: reload during the release flight
  p.select_option('#duration','0')
  for _ in range(12):
    if p.evaluate("document.getElementById('seal').open"):break
    p.locator('#pour').press('Enter');p.wait_for_timeout(250)
  p.click('#commit');p.wait_for_selector('#release:enabled');n0=len(stored())
  p.click('#release');p.wait_for_timeout(120);p.reload();p.wait_for_selector('#archive')
  st=stored();new=[c for i,c in st.items() if i not in rec]
  assert len(st)==n0 and len(new)==1 and new[0].get("released"),(len(st),n0,[c.get("released") for c in new])
  assert all(same(st[i],rec[i]) for i in rec)
  say("OBSERVED","demold interrupted by reload: the cast is preserved exactly once as released; BORT's records untouched")
  assert not errors,errors
  say("OBSERVED","no page errors")
  print("field 038 passed")
