import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {existsSync} from "node:fs";
const legacy=process.env.CAPSULE_LEGACY==="1";
const out="/tmp/capsule-024/"+(legacy?"legacy":"photon");await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:existsSync("/usr/bin/google-chrome")?"/usr/bin/google-chrome":undefined,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"]});
const url="http://127.0.0.1:4173/press/"+(legacy?"?optics=legacy":"");
const errors=[];
for(const [name,w,h,touch] of [["desktop",1440,900,false],["landscape",844,390,true],["portrait",390,844,true]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:touch,isMobile:touch});
 const p=await ctx.newPage();p.on("pageerror",e=>errors.push(name+": "+e.message));
 p.on("dialog",d=>d.accept());
 await p.goto(url);await p.locator("#object3d").waitFor({timeout:90000});
 const bounds=await p.evaluate(()=>Object.fromEntries(["main","stage","desk","surface","pour","rack"].map(id=>{let n=id==="main"?document.querySelector("main"):document.getElementById(id),r=n.getBoundingClientRect();return [id,{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}]})));
 console.log(name,bounds);assert(bounds.surface.w>150);assert(bounds.surface.h>150);assert(bounds.stage.right<=w+1);assert(bounds.stage.bottom<=h+1);
 if(name!=="portrait"){assert(bounds.main.w>=w-1);assert(bounds.desk.x>=bounds.stage.right);assert(bounds.desk.right<=w+1);assert(bounds.pour.bottom<=h+2)}
 else assert(bounds.desk.y>=bounds.stage.bottom-1);
 await p.screenshot({path:out+"/"+name+"-workshop.png"});
 await p.locator("#home").click();await p.waitForFunction(()=>document.querySelector("#home").textContent==="1.5×");
 await p.locator("#recenter").click();await p.locator("#inlay").click();await p.locator("[data-kind=bead]").click();
 await p.locator("#duration").selectOption("0");await p.locator("#pour").click();await p.locator("#pour").click();await p.locator("#pour").click();
 await p.locator("#release:enabled").waitFor({timeout:90000});await p.locator("#release").click();
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem("capsule.press.resin.v1")).casts.some(c=>c.released));
 await p.screenshot({path:out+"/"+name+"-released.png"});
 await p.locator("#archive").click();await p.locator(".relic img").waitFor({timeout:90000});
 await p.screenshot({path:out+"/"+name+"-personal-vault.png"});
 const data=await p.evaluate(()=>localStorage.getItem("capsule.press.resin.v1"));
 await p.goto(url+(legacy?"&":"?")+"vaultStudy=collection");await p.waitForFunction(()=>document.querySelectorAll(".relic img").length===5,{},{timeout:90000});
 await p.screenshot({path:out+"/"+name+"-collection.png"});
 await p.locator(".relic").first().focus();await p.keyboard.press("Enter");
 await p.locator(".flight").waitFor();await p.waitForTimeout(650);
 await p.screenshot({path:out+"/"+name+"-encounter.png"});
 const before=await p.locator(".focusbar h2").innerText();
 await p.getByRole("button",{name:"Next",exact:true}).click();assert.notEqual(await p.locator(".focusbar h2").innerText(),before);
 await p.getByRole("button",{name:"Rotate",exact:true}).click();await p.locator(".flight canvas").waitFor({timeout:90000});
 await p.screenshot({path:out+"/"+name+"-rotate.png"});
 if(name==="desktop"){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(750);await p.screenshot({path:out+"/resized-encounter.png"});assert(await p.locator(".focusbar").isVisible())}
 await p.locator("#exhibition .museum-header button").click();await p.locator(".flight").waitFor({state:"detached",timeout:10000});
 assert.equal(await p.evaluate(()=>localStorage.getItem("capsule.press.resin.v1")),data);
 await ctx.close();
}
// Exercise a newly manufactured pigmented object, not only prepared specimens.
{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const p=await ctx.newPage();p.on("pageerror",e=>errors.push("pigment: "+e.message));
 await p.goto(url);await p.locator("#object3d").waitFor({timeout:90000});
 await p.locator("#pour").click();
 await p.locator("[data-dye]").nth(1).click();
 const b=await p.locator("#surface").boundingBox();
 await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await p.mouse.down();await p.waitForTimeout(300);await p.mouse.up();
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem("capsule.press.resin.v1")).draft.alchemy.events.length>0);
 await p.locator("#duration").selectOption("0");
 for(let i=0;i<5;i++){if(await p.locator("#action").innerText()==="Cast")break;await p.locator("#pour").click()}
 await p.locator("#pour").click();await p.locator("#release:enabled").waitFor({timeout:90000});await p.locator("#release").click();
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem("capsule.press.resin.v1")).casts.some(c=>c.released));
 const data=await p.evaluate(()=>localStorage.getItem("capsule.press.resin.v1"));
 const surface=await p.locator("#surface").boundingBox(),x=surface.x+surface.width*.5,y=surface.y+surface.height*.5;
 await p.mouse.move(x,y);await p.mouse.down();
 const widths=[];
 for(let i=1;i<=8;i++){await p.mouse.move(x+i*10,y+i*3);await p.waitForTimeout(70);widths.push(await p.locator("#object3d").evaluate(c=>c.width))}
 assert(widths.every(w=>w>=390));await p.screenshot({path:out+"/pigment-moving.png"});
 await p.mouse.up();await p.waitForFunction(()=>document.querySelector("#object3d").width>=780);
 await p.screenshot({path:out+"/pigment-settled.png"});
 assert.equal(await p.evaluate(()=>localStorage.getItem("capsule.press.resin.v1")),data);
 console.log("pigment motion widths",widths,"settled",await p.locator("#object3d").evaluate(c=>c.width));
 await ctx.close();
}
assert.deepEqual(errors,[]);await browser.close();console.log("024 viewport qualification passed");
