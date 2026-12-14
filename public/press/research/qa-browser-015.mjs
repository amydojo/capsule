import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const p=path.resolve('.',new URL(req.url,'http://localhost').pathname.slice(1)||'index.html');if(!p.startsWith(process.cwd()+'/'))return res.writeHead(403).end();try{res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
let browser;try{
browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,acceptDownloads:true,reducedMotion:'reduce'});
const page=await ctx.newPage();page.setDefaultTimeout(30000);let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')console.log('console error',m.text().slice(0,250))});
async function ready(layout){await page.goto(origin+'/?layout='+layout+'&finish=1');await page.locator('#object3d').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>document.body.dataset.layout),layout);assert(await page.locator('#needle').isVisible());assert(await page.locator('#rod').isVisible());assert(await page.locator('#paddle').isVisible());const ratio=await page.evaluate(()=>document.documentElement.scrollWidth/window.innerWidth);assert(ratio<=1.02);console.log('LAYOUT',layout,'visible WebGL canvas, tool rack, no horizontal overflow');}
for(const layout of ['rail','graphite','rack'])await ready(layout);
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('capsule.press.resin.v1')||'null'));
const surf=await page.locator('#surface').boundingBox();const cx=surf.x+surf.width*.5,cy=surf.y+surf.height*.5;
await page.touchscreen.tap(cx,cy);await page.waitForFunction(()=>JSON.parse(localStorage.getItem('capsule.press.resin.v1')||'null')?.draft?.alchemy?.events?.length===1);console.log('DROP', (await state()).draft.alchemy.events.length);
const client=await ctx.newCDPSession(page);
for(const tool of ['needle','rod','paddle']){
await page.locator('#'+tool).tap();assert.equal(await page.locator('#'+tool).getAttribute('aria-pressed'),'true');
await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx-22,y:cy}]});
for(let i=1;i<=9;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx-22+5*i,y:cy+10*Math.sin(i/3)}]});
await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
await page.waitForFunction(t=>{let a=JSON.parse(localStorage.getItem('capsule.press.resin.v1')||'null')?.draft?.alchemy?.events?.at(-1);return a?.path&&(a.tool||'rod')===t},tool);console.log('TOOL',tool,'recorded path');
}
await page.locator('[aria-label="Mica"]').tap();await page.touchscreen.tap(cx+15,cy-15);await page.waitForFunction(()=>JSON.parse(localStorage.getItem('capsule.press.resin.v1')||'null')?.draft?.alchemy?.events?.at(-1)?.mix?.[6]===1);
await page.locator('[aria-label="Leaf"]').tap();await page.touchscreen.tap(cx-15,cy+15);await page.waitForFunction(()=>JSON.parse(localStorage.getItem('capsule.press.resin.v1')||'null')?.draft?.alchemy?.events?.at(-1)?.mix?.[7]===1);
await page.locator('#inlay').tap();await page.locator('[data-kind="bead"]').tap();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('capsule.press.resin.v1')||'null')?.draft?.objects?.length===1);
await page.locator('#duration').selectOption('0');
for(let i=0;i<4&&(await state()).draft.fill<1;i++){await page.locator('#pour').evaluate(b=>b.click());await page.waitForTimeout(150);}
assert.equal((await state()).draft.fill,1);
await page.locator('#pour').evaluate(b=>b.click());await page.locator('#release').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#release').disabled);
await page.locator('#release').evaluate(b=>b.click());await page.locator('#json').waitFor({state:'visible'});const before=await state();assert.equal(before.casts.length,1);assert(before.casts[0].released);console.log('CAST',before.casts[0].id,'release and frozen snapshot');
assert(await page.locator('#finish').isVisible());await page.locator('#polish').selectOption('satin');await page.locator('#ring').tap();assert.deepEqual((await state()).casts,before.casts);
const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#json').tap()]);assert(download.suggestedFilename().endsWith('.json'));console.log('FINISH photo-only; JSON download');
await page.reload();await page.locator('#object3d').waitFor({state:'visible'});assert.deepEqual((await state()).casts,before.casts);assert.equal(errors.length,0,errors.join('\n'));console.log('PASS one touch-authored recipe, cure, accessible release, finish isolation, export, reload; no page errors');
}catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
