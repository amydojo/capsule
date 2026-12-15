"""CONVERGENCE 037 design coverage capture. Run from repo root after npm run press:vendor.
CHROMIUM=/path/to/chrome OUTPUT=docs/convergence-037/coverage SIZES=mobile,tablet,desktop python3 scripts/capture-037.py
Walks every primary screen and state in headless Chromium (SwiftShader WebGL) and writes one PNG per
state and size plus manifest.json recording which states were reached. This is a live-browser capture
for design review: it is not WebKit, not a physical iPhone, and not operator acceptance."""
import os,json,threading,http.server,functools,tempfile,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get("OUTPUT") or tempfile.mkdtemp());out.mkdir(parents=True,exist_ok=True)
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory=os.environ.get("ROOT","public")))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"
SIZES={"mobile":(390,664),"tablet":(820,1180),"desktop":(1440,900)}
want=[s for s in os.environ.get("SIZES","mobile,tablet,desktop").split(",") if s]
GL=["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
manifest={"url":"local static server /press/","browser":"Chromium (headless, SwiftShader)","states":[]}

def run(size):
  vw,vh=SIZES[size]
  with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=GL)
    p=b.new_page(viewport={"width":vw,"height":vh});p.set_default_timeout(30000)
    errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(URL);p.wait_for_selector("#object3d:visible",timeout=60000);p.wait_for_timeout(1500)
    def shot(name,fn=None,settle=700):
      rec={"state":name,"size":size,"viewport":[vw,vh]}
      try:
        if fn:fn()
        p.wait_for_timeout(settle)
        f=f"{size}-{name}.png";p.screenshot(path=out/f);rec.update(file=f,reached=True)
      except Exception as e:
        rec.update(reached=False,error=str(e).splitlines()[0][:200])
      manifest["states"].append(rec);print(size,name,rec.get("reached"),rec.get("error",""),flush=True)
    click=lambda s:p.locator(s).first.click()
    def sheet(open_sel,*then):
      def f():
        if p.is_visible('#sheet'):click('#done')
        click(open_sel)
        for t in then:p.wait_for_timeout(300);click(t)
      return f
    close=lambda:p.is_visible('#sheet') and click('#done')
    shot("01-bench-resin")
    shot("02-sheet-recipe-cure",sheet('#resin'))
    shot("03-sheet-mold-atelier",sheet('#molds'))
    shot("04-sheet-mold-atelier-end",lambda:p.evaluate("document.getElementById('fields').scrollTop=1e5"))
    shot("05-sheet-sculpt",lambda:click("#fields button:has-text('Shape your own')"))
    shot("06-bench-inclusions",lambda:(close(),click('#inclusions')))
    shot("07-sheet-supply-cabinet",sheet('#supplies'))
    shot("08-sheet-material-index",sheet('#settings'))
    shot("09-sheet-layer-register",sheet('#settings',"#fields button:has-text('D / Layers')"))
    def pour():
      close();p.select_option('#duration','0')
      for _ in range(3):p.locator('#pour').press('Enter')
    shot("10-bench-poured",pour)
    def lock():
      click('#commit')
      if p.is_visible('#seal'):p.wait_for_timeout(400);click('#seal #commit')
      p.wait_for_selector('#release:enabled')
    shot("11-cured-ready",lock)
    shot("13-demolded",lambda:(click('#release'),p.wait_for_selector('#finishStart:visible')))
    shot("14-finishing",lambda:click('#finishStart'))
    shot("15-finishing-hardware",lambda:(click('[data-finish-tool=hardware]'),click('[data-finding=ring]')))
    def save():
      click('#finishSave');p.wait_for_timeout(800)
    shot("16-finished",save)
    def vault():
      click('#archive');p.wait_for_selector('.relic');p.wait_for_selector('.composition.architected',timeout=60000)
    shot("17-vault-sparse",vault,1500)
    shot("18-vault-scrolled",lambda:p.evaluate("document.getElementById('exhibition').scrollTop=60"))
    shot("19-vault-manage",lambda:(p.evaluate("document.getElementById('exhibition').scrollTop=0"),click('.dock .collection-command')))
    shot("20-vault-index",lambda:(click('.dock .collection-command'),click('text=Index ↗')))
    shot("21-vault-approach",lambda:click('.register button:first-child'),1500)
    shot("22-vault-macro",lambda:click('.focusbar button:text-is("Macro")'),1500)
    shot("23-vault-arrange",lambda:(click('.museum-header button'),p.wait_for_selector('.composition.architected'),click('.dock button:text-is("Arrange")')),1000)
    if errors:manifest.setdefault("pageerrors",{})[size]=errors[:5]
    b.close()

for s in want:
  try:run(s)
  except Exception:traceback.print_exc()
(out/"manifest.json").write_text(json.dumps(manifest,indent=1))
print("wrote",out)
