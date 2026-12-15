"""CONVERGENCE 037 qualification: the defects the operator found on iPhone, pinned in headless Chromium.
CHROMIUM=/path/to/chrome python3 scripts/qualify-037.py      (repo root, after npm run press:vendor)
Viewport 390x664 approximates iOS 26 Safari on a 6.1" iPhone with both floating bars expanded (measured from
the operator screenshots: ~660pt between the address bar and the bottom toolbar). Chromium is not WebKit:
this proves layout arithmetic, not Safari rendering. Physical iPhone validation remains outstanding."""
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory="public"))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"
BURGUNDY={"rgb(152, 57, 49)","rgb(146, 55, 47)"}
burgundy=lambda p,scope:p.evaluate("""([scope,bad])=>[...document.querySelectorAll(scope)].filter(e=>e.checkVisibility?.()&&e.getClientRects().length).flatMap(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor,s.borderTopColor].filter(c=>bad.includes(c)).map(c=>(e.id||e.className||e.tagName)+':'+c)})""",[scope,list(BURGUNDY)])
inview=lambda p,sel:p.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+.5&&r.height>0}",sel)
def make(p,mat=None):
  if mat:p.click('#resin');p.wait_for_timeout(300);p.locator('#fields select').first.select_option(mat);p.click('#done')
  p.select_option('#duration','0')
  for _ in range(3):p.locator('#pour').press('Enter')
  p.click('#commit');p.wait_for_selector('#release:enabled');p.click('#release');p.wait_for_selector('#finishStart:visible')
with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
  ctx=b.new_context(viewport={"width":390,"height":664});p=ctx.new_page();p.set_default_timeout(60000)
  errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(URL);p.wait_for_selector("#object3d:visible")
  # 1 · bench: every primary control inside a 664px viewport, no document overflow
  for sel in ['#pour','#duration','#empty','#dial','#tools']:assert inview(p,sel),sel
  assert p.evaluate("document.documentElement.scrollHeight")<=664,p.evaluate("document.documentElement.scrollHeight")
  assert not burgundy(p,'main *'),burgundy(p,'main *')
  print("bench fits 390x664; no legacy accent",flush=True)
  # 2 · sheets: masthead and primary action reachable; Body profile reachable by scrolling the sheet body
  p.click('#molds');p.wait_for_selector('#sheet[open]')
  assert inview(p,'#done') and inview(p,'.atelier-commit'),"mold sheet actions"
  p.evaluate("document.getElementById('fields').scrollTop=1e5");p.wait_for_timeout(200)
  assert inview(p,'.mold-profiles') and inview(p,'.atelier-commit'),"body profile / commit after scroll"
  top=p.evaluate("document.elementFromPoint(195,document.querySelector('.atelier-commit').getBoundingClientRect().top+20).closest('.atelier-commit')!==null")
  assert top,"primary action is not covered"
  assert not burgundy(p,'#sheet *'),burgundy(p,'#sheet *')
  p.click('#done');print("mold sheet: profile and primary action reachable",flush=True)
  # 3 · Vault masthead: opaque, and the banner never draws over it when scrolled
  make(p);p.click('#resume');p.wait_for_selector('#pour:visible');make(p,"Clear")
  p.click('#archive');p.wait_for_selector('.relic img');p.wait_for_selector('.composition.architected',timeout=60000)
  for y in (0,24,60,140):
    p.evaluate(f"document.getElementById('exhibition').scrollTop={y}");p.wait_for_timeout(150)
    r=p.evaluate("""()=>{const h=document.querySelector('.museum-header'),b=document.querySelector('.objects035'),hr=h.getBoundingClientRect(),br=b.getBoundingClientRect(),bg=getComputedStyle(h).backgroundColor;
      const x=br.left+br.width/2,y=Math.min(hr.bottom-2,Math.max(hr.top+2,br.top+4)),hit=document.elementFromPoint(x,y);return {bg,hb:hr.bottom,bt:br.top,headerWins:!!hit?.closest('.museum-header')||br.top>=hr.bottom-1}}""")
    assert r["headerWins"] and not r["bg"].startswith("rgba"),(y,r)
  p.evaluate("document.getElementById('exhibition').scrollTop=0")
  assert not burgundy(p,'#exhibition *'),burgundy(p,'#exhibition *')
  print("vault masthead opaque over banner at all scroll offsets",flush=True)
  # 4 · sparse exhibition: two objects, carrying rail plus one gallery rail
  spec=p.evaluate("globalThis.__capsuleArchitecture.lastSpec")
  assert len(spec["carriers"])==2 and len(spec["rails"])==2,(len(spec["carriers"]),len(spec["rails"]))
  print("sparse collection: 2 carriers on",len(spec["rails"]),"rails",flush=True)
  # 5 · PHOTON 037 optical alpha: clear portrait transmits; photon-024 mode keeps the 036 matte
  def alpha():
    return p.evaluate("""async()=>{const out={};for(const im of document.querySelectorAll('.relic img')){await im.decode().catch(()=>{});const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let n=0,s=0;for(let i=3;i<d.length;i+=4)if(d[i]){n++;s+=d[i]}out[im.closest('.relic').getAttribute('aria-label')]=s/n/255}return out}""")
  now=alpha();p.click('.museum-header button');p.wait_for_selector('#exhibition',state='hidden')
  p.goto(URL+"?optics=photon-024");p.wait_for_selector('#archive');p.click('#archive');p.wait_for_selector('.relic img');p.wait_for_timeout(1500)
  old=alpha()
  clear=[k for k in now if k.startswith("Clear")]
  assert clear and all(now[k]<.6 for k in clear) and all(old[k]>.75 for k in clear),(now,old)
  assert p.evaluate("globalThis.__capsuleOptics.portraits")==0
  print("optical alpha: clear mean alpha",{k:round(now[k],3) for k in clear},"vs photon-024",{k:round(old[k],3) for k in clear},flush=True)
  assert not errors,errors
  b.close()
print("037 passed")
