"""CONVERGENCE 036 profiler. Run from repo root after npm run press:vendor.
CHROMIUM=/path/to/chrome python3 scripts/profile-036.py [label]
Seeds two original casts through the real UI, opens Keep, then measures:
- Closer/Fit toggles: tap -> two animation frames (ms), with CDP layout/style/script deltas
- Idle requestAnimationFrame callbacks per second in Keep and in the encounter
- Encounter Macro/Light toggles (live WebGL examination)
- Cold vs warm Keep open (first portrait <img> visible)
Prints one JSON line. Software rendering (SwiftShader) unless GPU=1.
"""
import os, sys, json, threading, http.server, functools, statistics
from playwright.sync_api import sync_playwright
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a:None}),directory="public"))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f"http://127.0.0.1:{srv.server_port}/press/"+os.environ.get("QUERY","")
TIMED="""async sel=>{const b=[...document.querySelectorAll(sel)].find(e=>e.offsetParent);const t=performance.now();b.click();
await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return performance.now()-t}"""
RAF="""async ms=>{let n=0;const o=window.requestAnimationFrame;window.requestAnimationFrame=f=>{n++;return o.call(window,f)};
await new Promise(r=>setTimeout(r,ms));window.requestAnimationFrame=o;return n*1000/ms}"""
def metrics(cdp):return {m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
def main(label):
  out={"label":label}
  with sync_playwright() as w:
    args=[] if os.environ.get("GPU") else ["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
    b=w.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=args)
    p=b.new_page(viewport={"width":int(os.environ.get("W",390)),"height":int(os.environ.get("H",844))},reduced_motion=os.environ.get("MOTION","reduce"))
    errs=[];p.on("pageerror",lambda e:errs.append(str(e)))
    p.set_default_timeout(60000);p.goto(URL);p.wait_for_selector("#object3d:visible")
    cdp=p.context.new_cdp_session(p);cdp.send('Performance.enable')
    for i in range(2):
      if i:p.click('#resume');p.wait_for_selector('#pour:visible')
      p.select_option('#duration','0')
      for _ in range(3):p.locator('#pour').press('Enter')
      p.click('#commit');p.wait_for_selector('#release:enabled');p.click('#release');p.wait_for_selector('#finishStart:visible')
    t=p.evaluate("performance.now()");p.click('#archive');p.wait_for_selector('.relic img');out["keep_open_ms"]=round(p.evaluate("performance.now()")-t)
    p.wait_for_timeout(1500)
    try:p.wait_for_selector('.arch-mid',timeout=20000,state='attached')
    except Exception:pass
    out["architecture"]=p.evaluate("globalThis.__capsuleArchitecture||null")
    out["keep_idle_raf_per_s"]=round(p.evaluate(RAF,2000),1)
    m0=metrics(cdp);times=[]
    for i in range(6):
      for name in ("Closer","Fit"):
        times.append(p.evaluate("""async name=>{const b=[...document.querySelectorAll('.dock button')].find(e=>e.textContent===name&&e.offsetParent);const t=performance.now();b.click();
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return performance.now()-t}""",name))
    m1=metrics(cdp)
    out["zoom_ms"]={"n":len(times),"median":round(statistics.median(times)),"max":round(max(times)),"min":round(min(times))}
    out["zoom_cdp_s"]={k:round(m1[k]-m0[k],3) for k in ("LayoutDuration","RecalcStyleDuration","ScriptDuration","TaskDuration")}
    p.click('text=Index ↗');p.click('.register button:first-child');p.wait_for_timeout(1500)
    p.click('.focusbar button:text-is("Rotate")');p.wait_for_selector('.flight canvas');p.wait_for_timeout(1500)
    out["encounter_idle_raf_per_s"]=round(p.evaluate(RAF,2000),1)
    s0=p.evaluate("({...globalThis.__capsuleRenderStats})");times=[]
    for i in range(4):
      for name in ("Macro","Light"):
        times.append(p.evaluate("""async name=>{const b=[...document.querySelectorAll('.focusbar button')].find(e=>e.textContent===name&&e.offsetParent);if(!b)return -1;const t=performance.now();b.click();
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return performance.now()-t}""",name))
    p.wait_for_timeout(3000);s1=p.evaluate("({...globalThis.__capsuleRenderStats})")
    out["encounter_render_stats"]={k:round(s1[k]-s0.get(k,0),1) for k in s1 if k not in("widths","sync")}
    times=[x for x in times if x>=0]
    if times:out["encounter_toggle_ms"]={"n":len(times),"median":round(statistics.median(times)),"max":round(max(times))}
    # Rotate drag on the live examination: 16 moves, each followed by one animation frame.
    box=p.locator('.flight canvas').bounding_box();cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
    p.click('.focusbar button:text-is("Rotate")') if p.is_visible('.focusbar button:text-is("Rotate")') else None
    p.wait_for_timeout(1500);d0=p.evaluate("({...globalThis.__capsuleRenderStats})")
    p.mouse.move(cx,cy);p.mouse.down();moves=[]
    for i in range(16):
      t=p.evaluate("performance.now()");p.mouse.move(cx+(i+1)*6,cy+(i%3));p.evaluate("new Promise(r=>requestAnimationFrame(()=>r()))");moves.append(p.evaluate("performance.now()")-t)
    p.mouse.up();p.wait_for_timeout(2500);d1=p.evaluate("({...globalThis.__capsuleRenderStats})")
    out["drag_move_ms"]={"n":len(moves),"median":round(statistics.median(moves)),"max":round(max(moves)),"total":round(sum(moves))}
    out["drag_render_stats"]={k:round(d1[k]-d0.get(k,0),1) for k in d1 if k not in("widths","sync")};out["sync"]=d1.get("sync");out["drag_widths"]=d1.get("widths",[])[len(d0.get("widths",[])):]
    out["canvases"]=p.evaluate("[...document.querySelectorAll('canvas')].map(c=>[c.id||c.className||c.parentElement.className,c.width,c.height,!!c.offsetParent,!!(c.getContext&&0)])")
    cdp.send('HeapProfiler.collectGarbage');out["heap"]=cdp.send('Runtime.getHeapUsage')['usedSize']
    out["errors"]=errs
    b.close()
  print(json.dumps(out),flush=True)
try:main(sys.argv[1] if len(sys.argv)>1 else "run")
finally:srv.shutdown()
