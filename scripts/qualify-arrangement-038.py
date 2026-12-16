"""CONVERGENCE 038 arrangement integrity, on BORT's field-test collection (scripts/fixtures/field-test-001-collection.json:
two originals and one gilded variant, exported by the app during FIELD TEST 001; no saved positions).
CHROMIUM=/path/to/chrome python3 scripts/qualify-arrangement-038.py    (repo root, after npm run press:vendor)
Reproduces BORT's failure, Arrange → Left → Done ("Exhibition not saved · Invalid field position"), then proves for
one-, two- and three-object exhibitions at 900×730 (BORT's desktop), 1440×900 and 390×664:
  every previewed move commits; movement is clamped to the archive bounds before Done; Cancel restores the exact
  previous arrangement and storage; commits survive reload; identities and records never change; the rail
  architecture stays mounted while arranging. Headless Chromium; not WebKit or a physical device."""
import os,json,threading,http.server,functools,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
FIX=json.loads((ROOT/"fixtures/field-test-001-collection.json").read_text())
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory=os.environ.get("PUBLIC","public")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"
EXH="capsule.press.resin.v1.exhibition.021"
ORIGINAL,VARIANT,SAFFRON="P-MXPC4V4C-ARFF","P-MXPC69OT-95WH","P-MXPC8U3K-VRJ9"
def subset(ids):
  d=json.loads(json.dumps(FIX));d["records"]=[r for r in d["records"] if r["id"] in ids]
  d["curation"]={k:v for k,v in d["curation"].items() if k.split(":")[0] in ids};return json.dumps(d).encode()
def valid(p):
  return p.get("field") is True and 8<=p["x"]<=92 and 10<=p["y"]<=1400 and 22<=p["w"]<=110 and abs(p["r"])<=360 and p["pose"] in (0,1,2)
def run(b,size,ids,reproduce_only=False):
  ctx=b.new_context(viewport={"width":size[0],"height":size[1]});p=ctx.new_page();p.set_default_timeout(60000)
  p.on("dialog",lambda d:d.accept());errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(URL);p.wait_for_selector("#archive");p.click("#archive")
  with p.expect_file_chooser() as fc:p.locator("button:text-is('Import collection'):visible").first.click()
  fc.value.set_files(dict(name="field-test-001.json",mimeType="application/json",buffer=subset(ids)))
  p.wait_for_function(f"document.querySelectorAll('.relic').length==={len(ids)}");p.wait_for_selector(".relic img");p.wait_for_timeout(800)
  records=lambda:sorted(c["id"] for c in json.loads(p.evaluate("localStorage['capsule.press.resin.v1']"))["casts"])
  layout=lambda:json.loads(p.evaluate(f"localStorage['{EXH}']||'null'"))
  dom=lambda:p.evaluate("[...document.querySelectorAll('.relic')].map(r=>[r.getAttribute('aria-label'),r.style.left,r.style.top,r.style.width])")
  status=lambda:p.evaluate("document.querySelector('#exhibition .vault-status')?.textContent||''")
  ids0,labels0=records(),[x[0] for x in dom()]
  def arrange():
    p.locator('.dock button:text-is("Arrange")').click();p.wait_for_selector(".composition.edit")
    pick=p.locator('select[aria-label="Select artifact"]')
    want=next((o for o in pick.locator("option").all_inner_texts() if "Finished" in o),None)
    if want:pick.select_option(label=want)
  done=lambda:p.locator('.dock button:text-is("Done"):visible').click()
  # BORT's sequence
  arrange();p.click("[aria-label=Left]");done();p.wait_for_timeout(600);s=status()
  if reproduce_only:ctx.close();return s
  assert "not saved" not in s.lower(),(size,len(ids),s)
  L=layout();pos=L["layouts"][L["active"]]["positions"]
  assert len(pos)==len(ids) and all(valid(v) for v in pos.values()),pos
  # architecture remains while arranging (rails, no carriers), and returns with carriers after Done
  arrange();p.wait_for_selector(".composition.edit .arch-mid",timeout=60000)
  spec=p.evaluate("globalThis.__capsuleArchitecture.lastSpec");assert spec["rails"] and not spec["carriers"],spec["carriers"]
  # Cancel restores exactly
  before_dom,before_store=dom(),layout()
  p.click("[aria-label=Right]");p.click("[aria-label=Right]");assert dom()!=before_dom
  p.locator('.dock button:text-is("Cancel"):visible').click();p.wait_for_timeout(400)
  assert dom()==before_dom and layout()==before_store,(dom(),before_dom)
  # movement constrained before commitment: 40 × Left clamps at the archive bound; Done commits
  arrange()
  for _ in range(40):p.click("[aria-label=Left]")
  for _ in range(12):p.click("[aria-label=Smaller]")
  sel=p.evaluate("document.querySelector('.relic.selected').style.left");assert sel=="8%",sel
  done();p.wait_for_timeout(600);assert "not" not in status().lower(),status()
  committed=layout();pos=committed["layouts"][committed["active"]]["positions"]
  assert all(valid(v) for v in pos.values()) and min(v["x"] for v in pos.values())==8 and min(v["w"] for v in pos.values())==22,pos
  shown=dom()
  # reload: the committed arrangement survives exactly
  p.reload();p.wait_for_selector("#archive");p.click("#archive");p.wait_for_function(f"document.querySelectorAll('.relic').length==={len(ids)}");p.wait_for_timeout(600)
  assert layout()==committed and dom()==shown,(dom(),shown)
  assert records()==ids0 and [x[0] for x in dom()]==labels0,(records(),ids0)
  p.wait_for_selector(".composition.architected",timeout=60000)
  assert p.evaluate("globalThis.__capsuleArchitecture.lastSpec.carriers.length")==len(ids)
  assert not errors,errors
  ctx.close();return "ok"
with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  if os.environ.get("REPRODUCE"):
    print("BORT sequence on this build:",repr(run(b,(900,730),[ORIGINAL,VARIANT],True)));b.close();raise SystemExit
  for size in [(900,730),(1440,900),(390,664)]:
    for ids in ([ORIGINAL],[ORIGINAL,VARIANT],[ORIGINAL,VARIANT,SAFFRON]):
      run(b,size,ids);print(f"{size[0]}×{size[1]} · {len(ids)} object(s): commit, clamp, cancel, reload, identity, architecture ok",flush=True)
  b.close()
print("arrangement 038 passed")
