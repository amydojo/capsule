"""CONVERGENCE 037 optics study: identical casts (Clear, Milk, Opal) photographed in the Vault with the
036 threshold matte (?optics=photon-024) and with PHOTON 037 optical alpha (default). Same seed, pose,
lighting and viewport; only the portrait compositing differs. Headless Chromium + SwiftShader: a controlled
software comparison, not a physical-device or GPU-accurate judgement.
CHROMIUM=/path OUTPUT=dir python3 scripts/study-optics-037.py"""
import os,json,threading,http.server,functools,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get("OUTPUT") or tempfile.mkdtemp());out.mkdir(parents=True,exist_ok=True)
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory="public"))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"
res={}
with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  ctx=b.new_context(viewport={"width":390,"height":664});p=ctx.new_page();p.set_default_timeout(60000)
  p.goto(URL);p.wait_for_selector("#object3d:visible")
  for i,mat in enumerate(["Clear","Milk","Opal"]):
    if i:p.click('#resume');p.wait_for_selector('#pour:visible')
    p.click('#resin');p.wait_for_timeout(300);p.locator('#fields select').first.select_option(mat);p.click('#done')
    p.select_option('#duration','0')
    for _ in range(3):p.locator('#pour').press('Enter')
    p.click('#commit');p.wait_for_selector('#release:enabled');p.click('#release');p.wait_for_selector('#finishStart:visible')
  for mode,q in [("photon-024","?optics=photon-024"),("optical-037","")]:
    p.goto(URL+q);p.wait_for_selector("#archive");p.wait_for_timeout(1500)
    p.click('#archive');p.wait_for_selector('.relic img',timeout=90000);p.wait_for_selector('.composition.architected',timeout=60000);p.wait_for_timeout(2500)
    p.screenshot(path=out/f"vault-{mode}.png")
    res[mode]=p.evaluate("""async()=>{const imgs=[...document.querySelectorAll('.relic img')];const r=[];for(const im of imgs){await im.decode().catch(()=>{});const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0,part=0,sum=0;for(let i=3;i<d.length;i+=4){if(d[i]>0){n++;sum+=d[i];if(d[i]<235)part++}}r.push({label:im.closest('.relic').getAttribute('aria-label'),opaquePx:n,translucentShare:+(part/n).toFixed(3),meanAlpha:+(sum/n/255).toFixed(3)})}return {portraits:r,optics:{...globalThis.__capsuleOptics}}}""")
    p.click('.museum-header button');p.wait_for_selector('#exhibition',state='hidden')
  b.close()
(out/"optics-037.json").write_text(json.dumps(res,indent=1));print(json.dumps(res,indent=1))
