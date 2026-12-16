import {lightingCachePrefix} from "./research/lighting-026.mjs";
import {blank as blankFinish,validFinish,variant as finishVariant,TOOLS as finishTools} from "./research/finishing.mjs";
import {names,palettes,formula,seedMix,modes} from "./research/alchemy.mjs";
import {freezeRecord,completeRelease} from "./research/release.mjs";
import {Pull,pose,cue,touchSound,snap,detent} from "./research/breaking.mjs";
import {validatePressing as validateRecord,equivalent} from "./research/recovery.mjs";
import {VERSION as CURE_VERSION,makeRecipe as makeCureRecipe,snapshot as cureSnapshot} from "./research/studio-cure.mjs";
import {MoldAtelier} from "./atelier.js";
globalThis.MoldAtelier=MoldAtelier;
import {SupplyLibrary,parseMeshGLB,encode64,decode64} from "./supplies/import.js";
globalThis.PressSupplies={SupplyLibrary,parseMeshGLB,decode64};
"use strict";
function engine(){
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
 // Dimensionless autocatalytic model, integrated numerically, not calibrated epoxy.
 const curve=[{a:0,m:0}];let a=0,m=0,steps=600;for(let i=1;i<=steps;i++){let da=(.65+3.8*Math.pow(a,.85))*Math.pow(Math.max(0,1-a),1.28);a=clamp(a+da*7/steps);let mobility=Math.pow(Math.max(0,1-a/.64),2.4);m+=mobility/steps;curve.push({a,m})}
 const final=curve[steps].a;
 function state(f){f=clamp(f);let t=f*steps,i=Math.min(steps-1,Math.floor(t)),q=t-i,x=curve[i],y=curve[i+1],alpha=x.a+(y.a-x.a)*q,mobilityIntegral=x.m+(y.m-x.m)*q;return {f,alpha:alpha/final,mobility:Math.pow(Math.max(0,1-alpha/.64),2.4),travel:mobilityIntegral/curve[steps].m,gel:alpha>=.64,viscosity:Math.min(10000,Math.pow(1/Math.max(.025,1-alpha/.64),2.5))}}
 function phase(c,now){if(c.version===CURE_VERSION&&c.cureRecipe)return c.released?"collected":cureSnapshot(c,now).ready?"ready":"curing";let f=c.duration===0?1:clamp((now-c.started)/c.duration);return c.released?"collected":f>=1?"ready":"curing"}
 function snapshot(c,now){if(c.version===CURE_VERSION&&c.cureRecipe)return cureSnapshot(c,now);let f=c.duration===0?1:clamp((now-c.started)/c.duration);return state(f)}
 function particles(c,s){let r=rng(c.seed),out=[];let n=Math.round(c.bubbles*45);for(let i=0;i<n;i++){let x=(r()-.5)*1.52,y=(r()-.5)*1.64,rad=.008+r()*.025,rate=.22+r()*.75;let yy=y-s.travel*rate*(1-c.density*.6);if(yy>-.85)out.push({kind:"bubble",x:x+.028*Math.sin(i+s.travel*6),y:yy,r:rad})}let n2=Math.round(c.sparkle*100);for(let i=0;i<n2;i++){let x=(r()-.5)*1.55,y=(r()-.5)*1.65,rad=.003+r()*.010;out.push({kind:"mica",x:x+.06*Math.sin(i+s.travel*4+c.stir),y:Math.min(.86,y+s.travel*(.07+r()*.15)),r:rad})}return s.model===CURE_VERSION?[...s.particles,...out.filter(p=>p.kind==="mica")]:out}
 function inclusion(o,s,c){if(s.model===CURE_VERSION){const q=s.inclusions.find(p=>p.id===c.objects.indexOf(o));return q?{...o,depth:q.depth}:o}let sign=o.kind==="bead"||o.kind==="chain"?1:o.kind==="image"?-.25:o.kind==="supply"?({heavy:1,medium:.35,light:-.2}[SupplyLibrary.get(o.assetId)?.physics.densityClass]??.1):.1;return {...o,x:clamp(o.x+.035*Math.sin(c.stir+o.x*3)*s.travel,-.66,.66),y:clamp(o.y+sign*.16*s.travel*(1-c.density*.6),-.65,.65)}}
 return {clamp,rng,state,phase,snapshot,particles,inclusion,version:"matter-001-dimensionless"}
}
(function studio(){
 "use strict";
 const $=id=>document.getElementById(id),E=engine(),cv=$("preview"),g=cv.getContext("2d"),W=cv.width,H=cv.height;
 const param=new URLSearchParams(location.search).get("study")
 const study=param==="release"
 const finishStudy=!study&&new URLSearchParams(location.search).has("finish")&&!new URLSearchParams(location.search).has("workbench")
 const vaultStudy=["empty","single","collection"].includes(new URLSearchParams(location.search).get("vaultStudy"))&&!study&&!finishStudy?new URLSearchParams(location.search).get("vaultStudy"):null;
 let flight=null
 const KEY="capsule.press.resin.v1"+(modes.includes(new URLSearchParams(location.search).get("alchemy"))?"."+new URLSearchParams(location.search).get("alchemy"):""),molds=MoldAtelier.names,materials=["Clear","Milk","Opal"],colors=["#b8d2cb","#cbb8e2","#efb5b9","#d9bf8c","#93b0d3","#d5d3c8"];
 const journal=KEY+".vault-import.021";
 function restoreImport(){
   const raw=localStorage.getItem(journal);if(!raw)return;
   const {meta,display,keys,transaction}=JSON.parse(raw);
   if(transaction&&JSON.parse(localStorage.getItem(KEY)||"{}").vaultTransaction===transaction){
     localStorage.removeItem(journal);return
   }
   if(!transaction&&keys?.length){
     const current=JSON.parse(localStorage.getItem(KEY)||"{}");
     if(keys.every(id=>current.casts?.some(c=>c.id===id))){localStorage.removeItem(journal);return}
   }
   for(const [key,value] of [[KEY+".curation.018",meta],[KEY+".exhibition.021",display]])value===null?localStorage.removeItem(key):localStorage.setItem(key,value);
   localStorage.removeItem(journal)
 }
 let blocked=false;
 if(!vaultStudy&&!study&&!finishStudy)try{restoreImport()}catch{blocked=true}
 const newDraft=()=>({title:"Untitled pressing",mold:"Tag",profile:"Classic",material:"Clear",pigment:colors[5],density:.24,sparkle:.15,bubbles:.25,stir:0,fill:.33,layers:[{end:.33,pigment:colors[5],pouredAt:Date.now()}],seed:Math.floor(Math.random()*4294967296),objects:[],duration:300000});
 let inspect=false,inspector=null,yaw=.3,pitch=-.18;
 let drafts=newDraft(),casts=[],selected=-1,view="bench",current=null,angle=0,animating=false,storageOK=true,raf=0,photoCache=new Map();
 const clone=x=>JSON.parse(JSON.stringify(x));function msg(t){clearTimeout(timer);$("status").textContent=t;timer=setTimeout(()=>$("status").textContent="",2700)}
 function load(){try{let v=JSON.parse(localStorage.getItem(KEY)||"null");if(v?.version===1){casts=Array.isArray(v.casts)?v.casts:[];if(v.draft)drafts=v.draft}}catch{blocked=true;storageOK=false;msg("Local storage could not be read. New casts require storage access.")}}
 function save(nextCasts=casts,nextDraft=drafts){if(blocked)return false;if(study||finishStudy||vaultStudy)return true;try{localStorage.setItem(KEY,JSON.stringify({version:1,casts:nextCasts,draft:nextDraft}));storageOK=true;return true}catch(e){storageOK=false;msg("Storage unavailable or full. Export existing relics or remove unused casts before continuing.");return false}}
 function persist(){save()}
 function uid(){return "P-"+Date.now().toString(36).toUpperCase()+"-"+Math.floor(Math.random()*1679616).toString(36).toUpperCase().padStart(4,"0")}
 function rectPath(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
 function moldPath(m,scale=1,custom){g.beginPath();let x=W/2,y=H/2;g.save();g.translate(x,y);g.scale(scale,scale);
 if(MoldAtelier.names.slice(4).includes(m)){MoldAtelier.contour(m,custom).forEach(([x,y],i)=>i?g.lineTo(x*200,-y*200):g.moveTo(x*200,-y*200));g.closePath()}else if(m==="Orb")g.arc(0,0,172,0,Math.PI*2);else if(m==="Droplet"){g.moveTo(0,-205);g.bezierCurveTo(62,-128,181,-27,171,70);g.bezierCurveTo(160,170,83,205,0,205);g.bezierCurveTo(-115,205,-189,139,-171,56);g.bezierCurveTo(-155,-36,-40,-133,0,-205);g.closePath()}else if(m==="Card")rectPath(-160,-210,320,420,29);else rectPath(-146,-192,292,384,65);g.restore()}
 function radial(x,y,r,stops){let q=g.createRadialGradient(x,y,0,x,y,r);for(let [n,v] of stops)q.addColorStop(n,v);return q}
 function gradient(x,y,x2,y2,stops){let q=g.createLinearGradient(x,y,x2,y2);for(let [n,v] of stops)q.addColorStop(n,v);return q}
 function fill(v){g.fillStyle=v;g.fill()}
 function ellipse(x,y,rx,ry,style,rot=0){g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2);fill(style)}
 function colorAlpha(hex,a){return "rgba("+parseInt(hex.slice(1,3),16)+","+parseInt(hex.slice(3,5),16)+","+parseInt(hex.slice(5,7),16)+","+a+")"}
 function imgFor(src){if(!photoCache.has(src)){let im=new Image();im.onload=queue;im.onerror=()=>msg("One inclusion image could not be decoded.");im.src=src;photoCache.set(src,im)}return photoCache.get(src)}
 function drawObj(o,opacity=1){g.save();g.translate(W/2+o.x*175,H/2+o.y*200);g.rotate(o.rot*Math.PI/180);g.scale(o.size,o.size);g.globalAlpha=opacity;g.shadowColor="#17141f55";g.shadowBlur=9;g.shadowOffsetY=4;
 if(o.kind==="image"||o.kind==="remy"){let im=imgFor(o.kind==="remy"?"./remy-box.svg":o.src);if(im.complete&&im.naturalWidth){let w=146,h=w*im.naturalHeight/im.naturalWidth;if(h>166){w*=166/h;h=166}g.drawImage(im,-w/2,-h/2,w,h)}else{g.fillStyle="#ada9ad";g.fillRect(-55,-40,110,80)}}
 else if(o.kind==="supply"||o.kind==="model"){g.fillStyle="#9c8870";g.strokeStyle="#655947";g.lineWidth=2;g.beginPath();g.arc(0,0,30,0,Math.PI*2);g.fill();g.stroke();g.fillStyle="#fff";g.textAlign="center";g.font="10px system-ui";g.fillText("3D",0,4)}
 else if(o.kind==="text"){g.font="600 25px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#3e352d";g.fillText(o.text,0,0,160)}
 else if(o.kind==="bead"){let q=radial(-6,-9,35,[[0,"#fffefa"],[.25,"#f0d7db"],[.65,"#af9cb4"],[1,"#5e5c72"]]);ellipse(0,0,27,27,q);ellipse(-7,-10,8,5,"#ffffff99",-0.5)}
 else if(o.kind==="chain"){g.shadowBlur=3;for(let i=0;i<7;i++){g.beginPath();g.ellipse(-61+i*20,Math.sin(i*.8)*14,16,8,i%2?.9:-.35,0,Math.PI*2);g.lineWidth=5;g.strokeStyle=gradient(-80,-20,80,20,[[0,"#6d4d29"],[.3,"#eed4a0"],[.5,"#fff0be"],[.8,"#987343"],[1,"#c8a675"]]);g.stroke()}}
 else if(o.kind==="eye"){ellipse(0,0,33,33,"#224a92");ellipse(0,0,25,25,"#eef5ed");ellipse(0,0,17,17,"#62bdd3");ellipse(0,0,8,8,"#172533");ellipse(-8,-12,6,4,"#ffffffa0")}
 g.restore()}
 function drawScene(c,s,{mold=true,edit=false,exporting=false}={}){
 g.clearRect(0,0,W,H);g.fillStyle=radial(W*.5,H*.40,W*.79,[[0,"#e5dfd5"],[.63,"#ccc4b6"],[1,"#a49b8d"]]);g.fillRect(0,0,W,H);
 // An explicit physical tray and recessed mold, not a generic image background.
 g.save();g.translate(0,9);g.shadowColor="#2b231c65";g.shadowBlur=30;g.shadowOffsetY=18;moldPath(c.mold,mold?1.14:1.02,c.customShape);fill(mold?"#6b686b":"#625f65");g.restore();
 if(mold){moldPath(c.mold,1.14,c.customShape);fill(gradient(80,55,430,480,[[0,"#929096"],[.4,"#6d6b72"],[1,"#4b4a51"]]));g.strokeStyle="#aaa8ac";g.lineWidth=2;g.stroke();moldPath(c.mold,1.04,c.customShape);fill("#393a40")}
 const f=E.clamp(c.fill??1),liq=E.clamp((c.material==="Clear"?.08:c.material==="Milk"?.72:.39)*(.60+.80*c.density)),alpha=s.alpha,shift=angle/90;
 g.save();moldPath(c.mold,1,c.customShape);g.clip();
 g.fillStyle=radial(205+shift*36,155,365,[[0,"#f7f5ee"],[.45,"#d7d2c9"],[.77,"#a7a0a0"],[1,"#736e76"]]);g.fillRect(0,0,W,H);
 // Fill height is a reduced-dimensional volume proxy; the surface advances as resin is poured.
 g.save();g.beginPath();g.rect(0,H/2+215-430*f,W,430*f+30);g.clip();
 g.fillStyle=gradient(100,95,420,480,[[0,colorAlpha(c.pigment,.10+liq*.23)],[.47,c.material==="Clear"?"#f6f9f514":c.material==="Milk"?"#f7f2efd0":"#e1e7f570"],[1,colorAlpha(c.pigment,.34+liq*.28)]]);g.fillRect(0,0,W,H);
 const random=E.rng(c.seed),swirls=c.material==="Clear"?2:3+Math.round(c.sparkle*3);
 for(let i=0;i<swirls;i++){let x=130+random()*270,y=105+random()*310+s.travel*18;let col=i%2?colorAlpha(c.pigment,.13+liq*.22):c.material==="Opal"?"#e8c5f06b":"#fff8ec45";g.beginPath();g.moveTo(x-150,y-80);g.bezierCurveTo(x+180*Math.cos(c.stir*.4+i),y-135,x-95,y+120,x+165,y+100);g.lineWidth=18+random()*46;g.strokeStyle=col;g.lineCap="round";g.globalAlpha=.32;g.shadowColor=col;g.shadowBlur=18;g.stroke();g.shadowBlur=0;g.globalAlpha=1}
 for(let o of c.objects)drawObj(E.inclusion(o,s,c),1-liq*(.38-.21*alpha));
 for(let p of E.particles(c,s)){let x=W/2+p.x*175,y=H/2+p.y*200,r=p.r*180;if(p.kind==="bubble"){ellipse(x,y,r,r,"#eef4fa18");g.strokeStyle="#fff8";g.lineWidth=.8;g.stroke();ellipse(x-r*.26,y-r*.35,r*.3,r*.19,"#ffffffa0")}else{g.save();g.translate(x,y);g.rotate(p.x*13+c.stir);g.fillStyle=p.x>0?"#f5e8ffb0":"#fff2cba0";g.fillRect(-r,-r*.25,r*2,r*.5);g.restore()}}
 let veil=liq*(.43-.25*alpha);g.fillStyle=radial(190+shift*55,140,410,[[0,"rgba(255,255,255,"+(veil+.12)+")"],[.55,"rgba(238,235,245,"+veil+")"],[1,"rgba(98,83,125,"+(liq*.19)+")"]]);g.fillRect(0,0,W,H);
 if(c.material==="Opal"){g.globalCompositeOperation="screen";g.fillStyle=gradient(100+shift*120,90,420+shift*120,460,[[0,"#ffffff00"],[.35,"#9ff6e44a"],[.53,"#efc6ff6b"],[.71,"#ffefd353"],[1,"#ffffff00"]]);g.fillRect(0,0,W,H);g.globalCompositeOperation="source-over"}
 if(f<.995){let y=H/2+215-430*f;g.beginPath();g.moveTo(70,y);g.quadraticCurveTo(260,y-10,450,y);g.strokeStyle="#fff9";g.lineWidth=5;g.stroke()}
 g.restore();g.restore();
 moldPath(c.mold,1,c.customShape);g.strokeStyle=gradient(100+shift*60,100,430,475,[[0,"#fffef8f5"],[.24,"#faf5ef99"],[.55,"#807d9988"],[.85,"#fff9"],[1,"#686b80bb"]]);g.lineWidth=5+alpha*1.5;g.stroke();
 g.save();moldPath(c.mold,.99,c.customShape);g.clip();
 // Curved perimeter lighting follows the actual vessel silhouette, not a painted slash.
 moldPath(c.mold,.965,c.customShape);g.strokeStyle=gradient(88+shift*25,90,435,470,[[0,"#ffffffc9"],[.24,"#fff9"],[.44,"#ffffff08"],[.76,"#3630414a"],[1,"#fbfbff88"]]);g.lineWidth=13;g.shadowColor="#fff5";g.shadowBlur=7;g.stroke();g.shadowBlur=0;
 moldPath(c.mold,.985,c.customShape);g.strokeStyle=gradient(90,65,410,480,[[0,"#fffffff0"],[.38,"#ffffff3d"],[.65,"#312c3b66"],[1,"#fffffff0"]]);g.lineWidth=2;g.stroke();
 let reflection=radial(154+shift*48,130,150,[[0,"#ffffff6a"],[.32,"#ffffff25"],[1,"#ffffff00"]]);g.fillStyle=reflection;g.fillRect(0,0,W,H);
 g.restore();
 if(c.mold==="Tag"){ellipse(W/2,102,13,13,mold?"#4a4950":"#a8a098");g.strokeStyle="#fff9";g.lineWidth=2;g.stroke()}
 if(edit&&selected>=0&&c.objects[selected]){let o=E.inclusion(c.objects[selected],s,c);g.save();g.translate(W/2+o.x*175,H/2+o.y*200);g.strokeStyle="#0759ad";g.setLineDash([5,5]);g.lineWidth=1.5;g.strokeRect(-52*o.size,-52*o.size,104*o.size,104*o.size);g.restore()}
 if(!exporting){g.fillStyle="#4e4940";g.font="11px monospace";g.textAlign="left";g.fillText("PRESS / "+(mold?"MOLD "+c.mold.toUpperCase():"RELEASED SPECIMEN"),18,H-18);g.textAlign="right";g.fillText(c.material.toUpperCase()+" / "+Math.round(alpha*100)+"%",W-18,H-18)}
 }
 function queue(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;render()})}
 function currentCast(){return casts.find(c=>c.id===current)}
  function remaining(c) {
    let n = Math.max(0, c.started + c.duration - Date.now());
    if (E.phase(c,Date.now())==="ready") return "Ready to demold";
    if (n <= 0) return "Still hardening";
    let s = Math.ceil(n / 1000),
      h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60);
    return (h ? h + "h " : "") + (m ? m + "m " : "") + (s % 60) + "s remaining";
  }
  async function photoInput(file) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 20e6) {
      msg("Choose an image smaller than 20 MB.");
      return;
    }
    let u = URL.createObjectURL(file);
    try {
      let im = new Image();
      await new Promise((ok, no) => {
        im.onload = ok;
        im.onerror = no;
        im.src = u;
      });
      let c = document.createElement("canvas"),
        scale = Math.min(1, 600 / Math.max(im.width, im.height));
      c.width = Math.max(1, Math.round(im.width * scale));
      c.height = Math.max(1, Math.round(im.height * scale));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      const src=c.toDataURL("image/webp",0.78);
      const asset={kind:"image",src,name:file.name.slice(0,100)};
      if(src.length>1500000)throw Error("Image too large after compression");
      const kept=keepSupply(asset);add("image",asset);
      if(kept)msg("Image available in personal supplies.");
    } catch(e) {
      msg("Image: "+e.message);
    } finally {
      URL.revokeObjectURL(u);
    }
  }
  function prepareSeal(){
    if(flow||paint||drafts.fill!==1||view!=="bench"||$("seal").open)return
    $("failure").textContent=""
    $("summary035").textContent=[drafts.material,drafts.mold,$("duration").selectedOptions[0]?.textContent,drafts.objects.length+" inclusions"].join(" / ")
    $("bolt").value=0
    $("seal").showModal()
  }
  function cast() {
    if(!$("seal").open||view!=="bench")return
    $("bolt").value=0
    $("failure").textContent="Your cast is still unsealed. "+(casts.length>=30?"Collection full. Export before freeing space.":"Check storage and retry.")
    if (drafts.fill !== 1 || animating || paint) return;
    if (casts.length >= 30) {
      msg("Thirty saved casts maximum in this local release.");
      return;
    }
    let c = {
      ...clone(drafts),
      id: uid(),
      renderer: "press-008",
      title:
        !drafts.title.trim() || drafts.title === "Untitled pressing"
          ? drafts.material + " " + drafts.mold.toLowerCase()
          : drafts.title.trim(),
      started: Date.now(),
      released: null,
      version: CURE_VERSION,
      fill: 1,
    };
    if (c.layers?.length && c.layers[c.layers.length - 1].end !== 1) {
      msg("Complete the last layer before casting.");
      return;
    }
    if(!c.layers?.length)c.layers=[{end:1,pigment:c.pigment,pouredAt:c.started}]
    c.cureRecipe=makeCureRecipe(c);
    let next = [c, ...casts];
    if (!save(next, drafts)) return;
    casts = next;
    $("failure").textContent=""
    $("seal").close();
    msg("Sealed · Cures while you’re away");
    tab("chamber", c.id);
  }
  function eligible(c){return !!c&&!c.released&&(!!c.demoldSnapshot||E.phase(c,Date.now())==="ready")}
  function freeze(c){if(!eligible(c))return null;if(c.demoldSnapshot)return c;const frozen=freezeRecord(c,E.snapshot(c,Date.now()));if(!frozen)return null;const next=casts.map(x=>x.id===c.id?frozen:x);if(!save(next))return null;casts=next;return currentCast()}
  function release(mode="accessible") {
    let c=currentCast();if(releaseBusy||!eligible(c)||(mode==="gesture"&&!peel?.ready))return;
    releaseBusy=true;try{
    c=freeze(c);if(!c)return;
    const impulse=peel?.impulse(performance.now())??{grip:-Math.PI/2,drive:.5,ms:980},record=completeRelease(c,Date.now());if(!record)return;
    const next=casts.map(x=>x.id===c.id?record:x);
    if(!save(next)){$("receipt").textContent="Not preserved · retry release";return}
    casts=next;tab("vault",c.id);primePortrait(record)
    flight=impulse
    demold=reduced?0:performance.now()+flight.ms
    if(mode==="gesture"){snap(flight.drive);navigator.vibrate?.(10)}
    }finally{releaseBusy=false}
  }
  function download(data, name, type) {
    let u = URL.createObjectURL(new Blob([data], { type })),
      a = document.createElement("a");
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1500);
  }
  function exportImage() {
    let c = currentCast();
    if (!c || !c.released) return;
    drawScene(c, E.snapshot(c, Date.now()), { mold: false, exporting: true });
    cv.toBlob((b) => {
      if (!b) {
        msg("Image encoding failed.");
        queue();
        return;
      }
      let u = URL.createObjectURL(b),
        a = document.createElement("a");
      a.href = u;
      a.download = c.id + ".png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
      queue();
    }, "image/png");
  }
  $("importRecord").onchange = async (e) => {
    let f = e.target.files[0];
    try {
      if (!f) return;
      if (f.size > 4000000) throw Error("Record exceeds 4 MB");
      let c = validateRecord(JSON.parse(await f.text()),{molds,validShape:MoldAtelier.validShape,getSupply:id=>SupplyLibrary.get(id),parseModel:b=>parseMeshGLB(decode64(b))});
      let existing = casts.find((x) => x.id === c.id);
      if (existing) {
        if (!existing.released)
          throw Error("ID already used by an active cast");
        if(!equivalent(existing,c))throw Error("Conflicting record with the same identity; original preserved");
        tab("vault", existing.id);
        msg("Existing pressing opened; saved record was not overwritten.");
        return;
      }
      if (casts.length >= 30) throw Error("Local collection is full");
      let next = [c, ...casts];
      if (!save(next)) return;
      casts = next;
      tab("vault", c.id);
      msg(
        "Original pressing recovered from its manufacturing record. No upload.",
      );
    } catch (err) {
      msg("Import rejected: " + err.message);
    } finally {
      e.target.value = "";
    }
  };
  const oc = $("object3d"),
    surface = $("surface"),
    sheet = $("sheet"),
    fields = $("fields");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let peel=null,peelPointer=null,releaseBusy=false,peelMode=false;
  let flowBackup,
    zoom = 1,
    until = 0,
    demold = 0,
    timer,
    loading = true,
    pull = 0,
    gesture = null,
    delivery = null,
    flow = null;
  const touches = new Map();
  function point(e) {
    const b = surface.getBoundingClientRect();
    return inspector
      ? inspector.pointer(e)
      : {
          x: ((e.clientX - b.left - b.width / 2) * 520) / b.width / 175,
          y: ((e.clientY - b.top - b.height / 2) * 540) / b.height / 200,
        };
  }
  function label(o) {
    if(o.kind==="supply")return SupplyLibrary.get(o.assetId)?.name||"Supply";
    if(o.kind==="model")return o.name||"Miniature";
    return {
      image: "Photo",
      remy: "Remy",
      chain: "Chain",
      eye: "Eye",
      bead: "Pearl",
      text: o.text,
    }[o.kind];
  }
  function home() {
    yaw = 0.24;
    pitch = -0.29;
    zoom = 1;
    queue();
  }
  function tab(name, id) {
    closeExhibition(); encounterPhoto=null;delete document.body.dataset.encounter;
    finishStroke=null;finishDraft=null;finishHistory=[];finishTool=null;finishActive=false;
    $("finishCursor").hidden=true;
    peel=null;peelPointer=null;peelMode=false;
    if(paint)endInk({pointerId:paint.id,type:"pointercancel"})
    if (flow) stopPour();
    $("failure").textContent=""
    $("seal").close();
    sheet.close();
    selected = -1;
    inspect = false;
    oc.dataset.ring=""
    $("ring").textContent="Add ring"
    $("polish").value="polish"
    oc.dataset.finish=""
    view = name;
    current = id || null;
    const record=currentCast();
    $("receipt").textContent=record?.released&&!study&&!finishStudy&&!vaultStudy?(record.finishParent?"VARIANT / ORIGINAL RETAINED":"ORIGINAL / PRESERVED"):""
    if(!study&&!vaultStudy&&!finishStudy)try{sessionStorage.setItem(KEY+".resume",record?.id||"")}catch{}
    if(record?.released&&finishStudy){finishDraft=clone(record.finishing||blankFinish());finishActive=true;finishTool="abrade";}
    demold = 0;flight=null;
    pull = 0;
    angle = 0;
    gesture = null;
    touches.clear();
    home();
    sync();
  }
  function updateFill() {
    const percent = Math.floor(drafts.fill * 100 + 1e-8);
    $("gauge").style.setProperty("--level",percent+"%")
    $("fillLabel").textContent="CAST / "+(percent===100?"READY TO SEAL":percent+"% FULL")
    $("volume").textContent = percent + "% full";
    $("pour").style.setProperty("--fill", percent);
    $("pour").classList.toggle("full", percent === 100);
    $("action").textContent =
      percent === 100 ? "Seal cast →" : animating ? "Pouring…" : "Hold to pour";
  }
  function sync() {
    const c = currentCast(),
      bench = !c;
    $("bench").hidden = !bench;
    $("kept").hidden = bench;
    $("mode").textContent = bench
      ? "Make"
      : c.released
        ? "Vault"
        : "Chamber";
    if(bench&&modes.includes(studyMode))$("mode").textContent=mode
    $("archive").textContent = c?.released?"‹ Collection":"Keep / " + casts.filter(x=>x.released).length;
    $("lift").hidden = !bench || !inspector || drafts.fill < 1;
    $("lift").textContent = inspect ? "Set down" : "Lift out";
    $("selection").hidden = !bench || selected < 0 || inspect;
    if (drafts.objects[selected])
      $("selection").textContent =
        label(drafts.objects[selected]) + "   ·   Adjust";
    for (const k of ["material", "mold", "duration"]) $(k).value = drafts[k];
    $("atelier").textContent=drafts.mold+" · "+(drafts.profile||"Classic");
    document
      .querySelectorAll("[data-dye]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", el.dataset.dye === drafts.pigment),
      );
    inkUI();updateFill();
    $("studies").hidden=!study

    if(study){
      $("archive").textContent="Studio"
      $("mode").textContent="Demold / 012"
      $("kept").hidden=true; $("photoStudy").hidden=!c.released
      $("again").textContent=c.released?"Demold again":"Release without gesture"
      $("again").dataset.ready=String(!!c.released)
      $("cue").textContent=c.released?"Drag to examine":cue
    }
    if (c) {
      $("finish").hidden=true
      $("ring").hidden=true
      $("serial").textContent = c.id;
      $("record").textContent = c.title;
      $("exports").hidden = !c.released;
      $("curing").hidden = !!c.released;
      $("provenance").hidden = !c.released;
      if(c.released){
        const pigments=c.alchemy&&formula(c.alchemy)
        const composition=pigments?names.filter((_,i)=>pigments[i]>0).join(" + "):c.material+" resin"
        $("info").textContent = [composition, c.mold+(c.profile?" / "+c.profile:""), c.objects.length+" inclusion"+(c.objects.length===1?"":"s")].join("   ·   ");
        $("issued").textContent = new Date(c.released).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
        $("seed").textContent="Seed "+c.seed;
        $("provenance").title=c.version+" / "+(c.renderer||"legacy");
      }
    }
    if(finishStudy){
      $("mode").textContent="Finishing lab";
      $("archive").textContent="Studio";
      $("serial").textContent="FINISH / STUDY 01";
      $("info").textContent="Clear resin · Tag / Classic";
      $("provenance").hidden=true;
      $("json").hidden=true;
      $("remove").hidden=true;
      $("fresh").hidden=true;
      $("finishNote").textContent=inspector?"Disposable surface study":"Preparing 3D sample";
      $("polish").disabled=!inspector;
      $("ring").disabled=!inspector;
      $("png").disabled=!inspector;
    }
    finishUI(c);queue();
  }
  function render() {
    if(vaultIsOpen())return;
    if(view==="bench"){
      if(paint?.event?.mix)paint.event.q=Math.min(1,(dose)+(Date.now()-paint.at)/2300)
      const last=drafts.alchemy?.events.findLast(e=>e.mix)
      if(last&&Date.now()-last.at<6600&&!reduced&&!paint){
        clearTimeout(animateInk);animateInk=setTimeout(queue,90)
      }
      if(paint?.event?.mix&&paint.event.q<1){clearTimeout(animateInk);animateInk=setTimeout(queue,90)}
    }
    const c = currentCast() || drafts,
      s = view === "bench" ? E.state(0) : (c.demoldSnapshot??E.snapshot(c, Date.now()));
    const now = performance.now(),
      stir = Math.max(0, (until - now) / 1150),
      lifting = flight?Math.max(0,(demold-now)/flight.ms):0;
    if(peel){
      if(peel.step(now)&&view==="chamber"){
        release("gesture")
        if(view!=="chamber")return
        peel.end(now)
      }
      if(!peel.active&&!peel.tension)peel=null
      else if(!peel.active)queue()
    }
    const motion=lifting?pose(flight.grip,1,1-lifting,flight.drive):peel&&!reduced?pose(peel.grip,peel.tension):null
    const photoEnv=encounterPhoto||(!motion&&c.released&&!finishActive&&!study&&!finishStudy&&!independent?(cabinetDark?"conservation":"porcelain"):undefined);
    const photoRig=photoEnv&&!motion&&!finishActive?rigFor(photoEnv):undefined;
    const stage=$("stage");
    if(stage.dataset.rig!==(photoRig||"")){
      stage.dataset.rig=photoRig||"";
      stage.style.backgroundColor=photoRig?groundFor(photoRig):""
    }
    const blend=lifting*lifting*(3-2*lifting)
    if (stir || lifting) queue();
    if (inspector)
      try {
        const quality=inspector.update(c, s, {
          yaw:yaw+(.12-.24)*blend+(motion?.flash||0)*.075,
          pitch:pitch+(-.38+.29)*blend,
          free: !!c.released || inspect,
          finishing:c.released?(finishDraft||c.finishing||null):null,
          light: angle,
          exhibition:photoEnv,rig:photoRig,
          pouring: animating && view === "bench",
          moving: !!gesture || !!motion || !!paint || !!finishStroke,
          editingVolume:!!paint||!!flow,
          motion,
          stir,
          lifting,
          scale:zoom-.14*blend,
        });
        if(quality?.refining)queue();
      } catch (e) {
        console.error(e);
        inspector = null;
        msg("Flat preview · 3D unavailable");
        sync();
      }
    if (!inspector && !loading)
      drawScene(c, s, { mold: !c.released, edit: view === "bench" });
    cv.hidden = !!inspector || loading;
    oc.hidden = !inspector;
    $("home").textContent = +zoom.toFixed(1) + "×";
    $("home").setAttribute("aria-label","Magnification "+(+zoom.toFixed(1))+"×. Tap to change");
    if(view!=="chamber"){$("home").hidden=false;$("recenter").hidden=false;}
    if (view === "chamber") updateClock(c,s);
  }
  function updateClock(c,s){
      last=c.id+"/"+(s.model===CURE_VERSION?s.hours:Math.floor(s.f*60));
      const ready = eligible(c);
      if(ready&&!peelMode){peelMode=true;touches.clear();gesture=null;zoom=.86;yaw=.12;pitch=-.38;queue()}
      $("studies").hidden=!study
      $("home").hidden=ready;$("recenter").hidden=ready;
      if(study){$("cue").textContent=inspector?cue:"Preparing specimen"}

      $("release").disabled = !ready;
      $("receipt").textContent=ready?"00:00 / READY TO RELEASE":"CHAMBER / "+remaining(c)
      $("release").textContent = ready ? "Release without gesture" : "Curing";
      document.querySelector("progress").hidden=ready;
      document.querySelector("progress").value = s.f;
      $("info").textContent =
        ready?(inspector?cue:"Ready · Use accessible release"):(s.model===CURE_VERSION ? remaining(c)+" · "+s.phase+" · "+Math.round(s.temperature)+"°C" : remaining(c) + " · " + Math.round(s.alpha * 100) + "% conversion");
  }
  function change() {
    persist();
    sync();
  }
  function add(kind, extra = {}) {
    if (view !== "bench") return;
    active=null;recipe=null;
    if (drafts.objects.length >= 8) {
      msg("Eight inclusions per casting.");
      return;
    }
    inspect = false;
    const depth = drafts.fill === 1 ? .88 : E.clamp(drafts.fill, 0.08, 0.92);
    drafts.objects.push({
      kind,
      x: 0,
      y: ((drafts.objects.length % 4) - 0.8) * 0.19,
      size: 1,
      rot: 0,
      depth,
      ...extra,
    });
    selected = drafts.objects.length - 1;
    if(JSON.stringify(drafts).length>1600000){drafts.objects.pop();selected=-1;sync();msg("Cast exceeds portable recipe budget; use smaller source files.");return;}if(!save()){drafts.objects.pop();selected=-1;sync();return;}sync();
  }
  function edit(title) {
    closeExhibition();
    fields.replaceChildren();
    $("caption").textContent = title;
    if (!sheet.open) sheet.showModal();
  }
  function button(title, fn, row = false) {
    const b = document.createElement("button");
    b.textContent = title;
    b.onclick = fn;
    if (row) b.className = "row";
    fields.append(b);
    return b;
  }
  function input(title, v, min, max, fn) {
    const l = document.createElement("label"),
      n = document.createElement("input");
    l.className = "line";
    l.textContent = title;
    if (min === null) {
      n.type = "text";
      n.maxLength = max;
    } else {
      n.type = "number";
      n.min = min;
      n.max = max;
    }
    n.value = v;
    n.onchange = () => {
      if (min !== null) n.value = E.clamp(Math.round(+n.value), min, max);
      fn(min === null ? n.value : +n.value);
      change();
    };
    l.append(n);
    fields.append(l);
    return n;
  }
  $("done").onclick = () => sheet.close();
  sheet.onclick = (e) => {
    if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top)
      sheet.close();
  };
  $("selection").onclick = () => {
    const o = drafts.objects[selected];
    if (!o) return;
    edit(label(o));
    const section=V("div","cross035")
    const level=V("div","liquid035",null,section)
    level.style.height=drafts.fill*100+"%"
    level.style.background=drafts.pigment
    const depth=V("input","depth035",null,section)
    depth.type="range";depth.value=Math.round(o.depth*100)
    depth.setAttribute("aria-label","Suspension height from base")
    const readout=V("output","",depth.value+"% from base",section)
    depth.oninput=()=>{o.depth=+depth.value/100;readout.textContent=depth.value+"% from base";queue()}
    depth.onchange=change
    button(o.float?"Suspension · Free":"Suspension · Held",()=>{o.float=!o.float;change();$("selection").click()},true);
    button(
      "Remove inclusion",
      () => {
        drafts.objects.splice(selected, 1);
        selected = -1;
        sheet.close();
        change();
      },
      true,
    );
    for (const [key, title, min, max] of [

      ["size", "Size %", 35, 180],
      ["rot", "Rotation °", -180, 180],
      ["x", "Across", -66, 66],
      ["y", "Down", -65, 65],
    ]) {
      const f = key === "rot" ? 1 : 100;
      input(
        title,
        Math.round((o[key] ?? 0.5) * f),
        min,
        max,
        (n) => (o[key] = n / f),
      );
    }
    if (drafts.objects.length > 1)
      drafts.objects.forEach((a, i) =>
        button(
          i + 1 + " · " + label(a),
          () => {
            selected = i;
            sync();
            $("selection").click();
          },
          true,
        ),
      );
  };
  $("tune").onclick = () => {
    edit("Recipe & cure");
    // 038 · Base resin is one tap from Resin: three compartments, same canonical select underneath.
    V("small","supply-heading","Base resin")
    const base=V("div","mold-grid base-grid")
    for(const m of [...$("material").options].map(o=>o.value)){
      const b=document.createElement("button");b.type="button";b.dataset.base=m
      b.innerHTML='<i aria-hidden="true"></i><span></span>';b.querySelector("span").textContent=m
      b.setAttribute("aria-pressed",String(drafts.material===m))
      b.onclick=()=>{if(drafts.material===m)return;$("material").value=m;$("material").onchange({target:$("material")});for(const x of base.children)x.setAttribute("aria-pressed",String(x.dataset.base===m))}
      base.append(b)
    }
    for(const [id,title] of [["duration","Cure"]]){
      const line=V("label","line",title)
      const control=$(id).cloneNode(true)
      control.removeAttribute("id");control.hidden=false;control.value=drafts[id]
      control.onchange=$(id).onchange
      line.append(control)
    }
    for (const [k, t] of [
      ["density", "Density"],
      ["sparkle", "Shimmer"],
      ["bubbles", "Air"],
    ])
      input(
        t + " %",
        Math.round(drafts[k] * 100),
        0,
        100,
        (n) => (drafts[k] = n / 100),
      );
    input("Light °", angle, -90, 90, (n) => (angle = n));
    input("Name", drafts.title, null, 80, (t) => (drafts.title = t));
    drafts.objects.forEach((o, i) =>
      button(
        i + 1 + " · " + label(o),
        () => {
          inspect = false;
          selected = i;
          sync();
          $("selection").click();
        },
        true,
      ),
    );
  };
  $("type").onclick = () => {
    edit("Inscription");
    const n = input("Text", "", null, 28, () => {});
    const submit = () => {
      if (n.value.trim()) {
        add("text", { text: n.value.trim() });
        sheet.close();
      }
    };
    button("Embed", submit);
    n.onkeydown = (e) => {
      if (e.key === "Enter") submit();
    };
    n.focus();
  };
  // VAULT 018: collection is a separate curatorial layer, never a rewrite of the record.
  const vaultMetaKey=KEY+".curation.018";
  let disposeField=null,catalogueEpoch=0, portraitDB, vaultFilter="All objects";
  // 036: last rendered architecture survives Keep close/reopen (warm open reuses identical geometry).
  const archCache={key:"",layers:null,parallax:0};
  let vaultMeta=Object.create(null);
  try {const v=vaultStudy?{}:JSON.parse(localStorage.getItem(vaultMetaKey)||"{}");if(v&&typeof v==="object"&&!Array.isArray(v))vaultMeta=Object.assign(Object.create(null),v);}catch{}
  const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  async function vaultKey(c){
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(canonical(c))));
    return c.id+":"+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
  }
  function curate(v){
    if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Invalid curatorial record");
    if(typeof v.name!=="string"||v.name.length>100||typeof v.note!=="string"||v.note.length>4000||typeof v.favorite!=="boolean"||!Array.isArray(v.collections)||v.collections.length>12||v.collections.some(n=>typeof n!=="string"||!n.trim()||n.length>60))throw Error("Invalid curatorial fields");
    return {name:v.name,note:v.note,favorite:v.favorite,collections:[...new Set(v.collections)]};
  }
  const emptyCurate=()=>({name:"",note:"",favorite:false,collections:[]});
  function readCurate(k){try{return curate(vaultMeta[k]||emptyCurate())}catch{return emptyCurate()}}
  function keepCurate(k,v){if(blocked)return false;
    const next=Object.assign(Object.create(null),vaultMeta,{[k]:curate(v)});
    if(vaultStudy){vaultMeta=next;return true;}
    try{localStorage.setItem(vaultMetaKey,JSON.stringify(next));vaultMeta=next;return true;}
    catch{msg("Curatorial changes not saved · storage unavailable");return false;}
  }
  function db(){
    if(!portraitDB)portraitDB=new Promise((resolve,reject)=>{
      const req=indexedDB.open("capsule-vault-portraits",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("portraits");
      req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();portraitDB=null};resolve(d)};
      req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Portrait cache blocked"));
    }).catch(e=>{portraitDB=null;throw e});
    return portraitDB;
  }
  async function cachePortrait(k,blob){
    try{
      const d=await db();
      return await new Promise((resolve,reject)=>{
        const t=d.transaction("portraits",blob?"readwrite":"readonly"),store=t.objectStore("portraits"),q=blob?store.put(blob,k):store.get(k);
        t.oncomplete=()=>resolve(q.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);
      });
    }catch{return null}
  }
  const directions=["A","B","C"], requestedDirection=new URLSearchParams(location.search).get("exhibition");
  const independent=directions.includes(requestedDirection);
  let direction=independent?requestedDirection:"C",encounterPhoto=null,soloIndex=0,soloPose=0,soloMacro=false,arranging=false,cabinetDark=true,arrangeKey=null;
  const legacyDisplayKey=KEY+".exhibition.019",displayKey=independent?legacyDisplayKey:KEY+".exhibition.021";
  const lab=new URLSearchParams(location.search),optical=lab.get("optics");
  const treatment=["spectral","atelier","crystal"].includes(optical)?optical:"atelier";
  const groundFor=rig=>rig==="spectral"?"#18232e":rig==="crystal"?"#d6e0e2":"#eadbc7";
  const rigFor=env=>independent||lab.has("study")?null:env==="conservation"?"spectral":treatment==="spectral"?"atelier":treatment;
  const darkDefault=treatment==="spectral"||["luminance","gravity"].includes(new URLSearchParams(location.search).get("study"));let exhibitions={active:"Private collection",layouts:{"Private collection":{dark:darkDefault,positions:{}}}},returnScroll=0,encounterEntries=[],encounterIndex=0,encounterOrigin=null,encounterFromLive=false;
  /* 038 · One definition of a valid field position, shared by archive validation, default layouts, arrow nudges,
     drags and commit. The bounds are the archive's (unchanged since 021); the UI now lives inside them. */
  const FIELD=Object.freeze({x:[8,92],y:[10,1400],w:[22,110],r:360});
  const fieldValid=p=>!!p&&[p.x,p.y,p.w,p.r].every(Number.isFinite)&&p.x>=FIELD.x[0]&&p.x<=FIELD.x[1]&&p.y>=FIELD.y[0]&&p.y<=FIELD.y[1]&&p.w>=FIELD.w[0]&&p.w<=FIELD.w[1]&&Math.abs(p.r)<=FIELD.r&&[0,1,2].includes(p.pose);
  const fieldClamp=p=>({...p,x:E.clamp(p.x,...FIELD.x),y:E.clamp(p.y,...FIELD.y),w:E.clamp(p.w,...FIELD.w),r:p.r%FIELD.r});
  function checkedExhibitions(raw,allowed=null){
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||!raw.layouts||typeof raw.layouts!=="object"||Array.isArray(raw.layouts))throw Error("Invalid exhibitions");
    const layouts=Object.create(null),names=Object.keys(raw.layouts);if(!names.length||names.length>20)throw Error("Exhibition limit exceeded");
    for(const name of names){if(!name.trim()||name.length>80||["__proto__","constructor","prototype"].includes(name))throw Error("Invalid exhibition name");const l=raw.layouts[name];if(!l||typeof l.dark!=="boolean"||!l.positions||typeof l.positions!=="object"||Array.isArray(l.positions)||Object.keys(l.positions).length>30)throw Error("Invalid arrangement");const positions=Object.create(null);for(const [k,p] of Object.entries(l.positions)){if(allowed&&!allowed.has(k))throw Error("Unknown arrangement identity");
      if(p?.field===true){
        if(!fieldValid(p))throw Error("Invalid field position");
        positions[k]={field:true,x:p.x,y:p.y,w:p.w,r:p.r,pose:p.pose};continue;
      }if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.w)||!Number.isInteger(p.pose)||p.x<20||p.x>80||p.y<32||p.y>68||p.w<24||p.w>76||p.pose<0||p.pose>2)throw Error("Invalid position");positions[k]={x:p.x,y:p.y,w:p.w,pose:p.pose};}layouts[name]={dark:l.dark,positions};
      if(l.members!==undefined){
        if(!Array.isArray(l.members)||l.members.length>30||new Set(l.members).size!==l.members.length||l.members.some(k=>typeof k!=="string"||allowed&&!allowed.has(k)))throw Error("Invalid membership");
        layouts[name].members=[...l.members];
      }}
    if(!Object.hasOwn(layouts,raw.active))throw Error("Unknown active exhibition");return {active:raw.active,layouts};
  }
  function useExhibitions(v){exhibitions=v;arrangement=v.layouts[v.active].positions;cabinetDark=v.layouts[v.active].dark;}
  function keepExhibitions(v){try{if(blocked)throw Error("Storage needs recovery");v=checkedExhibitions(v);if(!vaultStudy)localStorage.setItem(displayKey,JSON.stringify(v));useExhibitions(v);return true}catch(e){vaultNotice("Exhibition not saved · "+e.message);return false}}
  function chooseExhibition(name){if(keepExhibitions({...exhibitions,active:name})){arrangeKey=null;returnScroll=0;catalogue()}}
  function newExhibition(){const name=prompt("Name this exhibition","Exhibition "+(Object.keys(exhibitions.layouts).length+1))?.trim();if(!name)return;if(Object.hasOwn(exhibitions.layouts,name)){vaultNotice("An exhibition already has that name");return}if(keepExhibitions({active:name,layouts:{...exhibitions.layouts,[name]:clone(exhibitions.layouts[exhibitions.active])}})){arrangeKey=null;returnScroll=0;catalogue()}}
  function updateExhibition(patch){return keepExhibitions({...exhibitions,layouts:{...exhibitions.layouts,[exhibitions.active]:{...exhibitions.layouts[exhibitions.active],...patch}}})}
  let arrangement=Object.create(null);
  try{if(!vaultStudy){const x=JSON.parse(localStorage.getItem(displayKey)||(!independent&&localStorage.getItem(KEY+".exhibition.020"))||"null");if(independent){if(x&&typeof x==="object"&&!Array.isArray(x))arrangement=Object.assign(Object.create(null),x)}else if(x)useExhibitions(checkedExhibitions(x));else{const old=JSON.parse(localStorage.getItem(legacyDisplayKey)||"{}");useExhibitions(checkedExhibitions({active:"Private collection",layouts:{"Private collection":{dark:Object.keys(old).length>0||darkDefault,positions:old}}}));}}}catch{blocked=true}
  const exhibition=document.createElement("section");
  exhibition.id="exhibition";exhibition.hidden=true;exhibition.setAttribute("aria-label","Private collection");document.body.append(exhibition);
  const museumHeader=document.createElement("header");museumHeader.className="museum-header";exhibition.append(museumHeader);
  const returnLabel=()=>currentCast()?.released?"‹ Object":currentCast()?"‹ Chamber":"‹ Make"
  const museumBack=document.createElement("button");museumBack.type="button";museumBack.textContent=returnLabel();museumBack.onclick=()=>{if(exhibition.dataset.vault==="Folio"||exhibition.dataset.vault==="Encounter")returnCollection();else if(vaultStudy)location.assign(location.pathname);else {closeExhibition();sync();$("archive").focus({preventScroll:true})}};
  const museumWord=document.createElement("span");museumWord.textContent="CAPSULE";museumHeader.append(museumBack,museumWord);
  // 036: the canon places the Vault return action top-right, where the workbench's Keep toggle sits.
  // The compatibility click of the tap that opened Keep must not land on it and close Keep again.
  {const back=museumBack.onclick,from=exhibition.openedFrom={x:-99,y:-99};
   document.addEventListener("pointerup",e=>{if(exhibition.hidden){from.x=e.clientX;from.y=e.clientY}},true);
   museumBack.onclick=e=>{if(e?.detail&&performance.now()-(exhibition.openedAt||0)<450&&Math.hypot(e.clientX-from.x,e.clientY-from.y)<12)return;back(e)}}
  const museumMain=document.querySelector("main");
  function vaultIsOpen(){return !exhibition.hidden}
  function closeExhibition(){
    if(!vaultIsOpen())return;
    fields.replaceChildren();
    disposeField?.();disposeField=null;exhibition.onscroll=null;liveOwner=null;++catalogueEpoch;clearPortraitUrls();exhibition.hidden=true;museumMain.inert=false;document.body.classList.remove("exhibiting");sheet.append(fields);queue();
  }
  const vaultStyle=document.createElement("style");
  vaultStyle.textContent=`
  #stage[data-rig=spectral] :is(#home,#recenter){color:var(--cream)}
  #exhibition button:disabled{opacity:.4}
  #objectActions{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--hair);padding:0}
  #objectActions button{width:auto;min-height:44px;min-width:50px;border:0;font:13px system-ui}
  #objectActions #finishStart{text-align:left}
  #objectActions #vaultLight{text-align:right}
  body[data-activity=examine] #kept #serial,body[data-activity=examine] #kept #provenance{display:none}
  body[data-activity=examine] #kept #record{font:normal 28px/1.08 Georgia;letter-spacing:-.045em;margin:12px 0 4px}
  body[data-activity=examine] #kept #info{margin:4px 0 12px}
  #exhibition[hidden]{display:none!important}
  body.exhibiting{overflow:hidden}body.exhibiting main[inert]{visibility:hidden}
  #exhibition{--paper:#f0eae0;--ink:#252422;--accent:#92372f;position:fixed;inset:0;z-index:100;overflow:auto;overscroll-behavior:contain;background:var(--paper);color:var(--ink);font:13px/1.5 system-ui,-apple-system,sans-serif;padding:0 max(18px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));box-sizing:border-box}
  #exhibition[data-direction=C][data-dark=true]{--paper:#252422;--ink:#f0eae0;--accent:#e8a398}
  #exhibition .museum-header{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;background:var(--paper);padding:max(10px,env(safe-area-inset-top)) 0 8px;height:auto;min-height:44px;box-sizing:content-box;border:0;box-shadow:none}
  #exhibition .museum-header span{font-size:11px;font-weight:700;letter-spacing:.2em}
  #exhibition #fields{display:block;overflow:visible;max-height:none;min-height:0;height:auto;padding:0;margin:0 auto;width:100%;max-width:1100px;background:none}
  #exhibition button{font:inherit;background:none;box-shadow:none;border:0;border-radius:0;color:inherit;min-height:44px;padding:0;outline:none}
  #exhibition button:focus-visible,#exhibition input:focus-visible,#exhibition select:focus-visible,#exhibition textarea:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
  #exhibition .museum-intro{display:flex;align-items:end;justify-content:space-between;gap:10px;margin:18px 0 18px}
  #exhibition .museum-intro>div:first-child{min-width:0}
  #exhibition .vault-heading{font:normal clamp(40px,9vw,94px)/.95 Georgia,serif;letter-spacing:-.065em;margin:8px 0}
  #exhibition .vault-kicker{font:10px/1.5 system-ui;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin:0}
  #exhibition .vault-copy{font:14px/1.6 system-ui;opacity:.75;max-width:50ch}
  #exhibition .museum-switch{display:flex;gap:8px;align-items:center;flex-wrap:nowrap;flex-shrink:0}
  #exhibition .museum-switch button{font:11px/1 system-ui;letter-spacing:.08em;min-width:28px}
  #exhibition button[aria-pressed=true]{color:var(--accent);text-decoration:underline;text-underline-offset:6px}
  #exhibition .museum-tools{display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:11px}
  #exhibition .museum-tools details{position:relative}
  #exhibition .museum-tools summary{cursor:pointer;padding:12px 0}
  #exhibition .museum-tools details div{display:flex;flex-wrap:wrap;gap:14px}
  #exhibition .vault-photo{position:relative;display:grid;place-items:center;aspect-ratio:520/540;background:none;overflow:visible}
  #exhibition .vault-photo img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
  #exhibition .vault-photo small{font:10px/1.5 system-ui;color:var(--accent);text-align:center}
  #exhibition .vault-empty{padding:70px 0;max-width:28ch}
  #exhibition .object-name{font:normal clamp(20px,4vw,36px)/1.05 Georgia,serif;letter-spacing:-.04em;margin:0;overflow-wrap:anywhere}
  #exhibition .object-note{font:italic 13px/1.5 Georgia,serif;opacity:.7;max-width:27ch;margin:7px 0;white-space:pre-wrap;overflow-wrap:anywhere}
  #exhibition .editorial-field{display:flex;flex-direction:column;gap:10px;padding:4px 0 44px;max-width:850px;margin:auto}
  #exhibition .editorial-piece{position:relative;display:flex;align-items:center;text-align:left;width:100%;gap:0;min-height:170px}
  #exhibition .editorial-piece .vault-photo{width:68%;flex:none;z-index:1;margin:-8% -5% -5% -4%}
  #exhibition .editorial-piece .object-copy{flex:1;z-index:2}
  #exhibition .editorial-piece:nth-child(3n+1){display:block;width:100%;margin:0 0 4px}
  #exhibition .editorial-piece:nth-child(3n+1) .vault-photo{width:90%;margin:-6% auto -11%}
  #exhibition .editorial-piece:nth-child(3n+1) .object-copy{padding-left:5%;position:relative}
  #exhibition .editorial-piece:nth-child(3n+2){flex-direction:row-reverse}
  #exhibition .editorial-piece:nth-child(3n+2) .vault-photo{width:60%;margin:-5% -4% -5% -2%}
  #exhibition .editorial-piece:nth-child(3n+3){width:85%;align-self:flex-end;margin-bottom:8%}
  #exhibition .editorial-piece:nth-child(3n+3) .vault-photo{width:59%}
  #exhibition .encounter-stage{min-height:48dvh}
  #exhibition .encounter-stage .object-name{font-size:clamp(28px,7vw,44px)}
  #exhibition .solo-stage{min-height:min(55dvh,660px);display:flex;flex-direction:column;justify-content:center;touch-action:pan-y;position:relative}
  #exhibition .solo-object{width:min(100%,49dvh,560px);margin:auto;display:block;text-align:center}
  #exhibition .solo-object .vault-photo{margin:-4% auto -6%;width:100%}
  #exhibition .solo-object .object-copy{position:relative}
  #exhibition .solo-object .object-note{margin:8px auto}
  #exhibition .solo-rail{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:11px}
  #exhibition .solo-rail button{padding:0 6px}
  #exhibition .solo-index{font:11px/1 system-ui;letter-spacing:.15em;font-variant-numeric:tabular-nums;opacity:.7}
  #exhibition .cabinet{position:relative;display:block;perspective:900px;max-width:820px;margin:12px auto 30px}
  #exhibition .cabinet-shelf{position:relative;height:clamp(240px,58vw,410px);overflow:hidden;border-bottom:1px solid color-mix(in srgb,var(--ink) 22%,transparent);background:linear-gradient(180deg,rgba(0,0,0,.13),transparent 62%,rgba(0,0,0,.12) 89%,rgba(0,0,0,.22) 90%,transparent 98%)}
  #exhibition .cabinet-shelf:after{content:"";position:absolute;bottom:0;left:0;right:0;height:7%;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.16),rgba(255,255,255,.045))}
  #exhibition .cabinet-object{position:absolute;display:block;min-height:0;width:var(--w);left:var(--x);top:var(--y);transform:translate(-50%,-50%);z-index:var(--z);text-align:center}
  #exhibition .cabinet-object .vault-photo{width:100%;margin:auto}
  #exhibition .cabinet-object .object-copy{margin-top:-13%;position:relative;opacity:.88}
  #exhibition .cabinet-object .object-name{font-size:clamp(12px,2.4vw,21px)}
  #exhibition .cabinet-object .object-note{display:none}
  #exhibition .cabinet-object[aria-pressed=true]{outline:1px dashed var(--accent);outline-offset:0;text-decoration:none}
  #exhibition .arrangement{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:12px 0}
  #exhibition .arrangement input[type=range]{width:100%;padding:0;background:transparent}
  #exhibition .arrangement label{display:flex;flex-direction:column;font-size:10px;letter-spacing:.05em;gap:6px;min-width:100px;flex:1}
  #exhibition .arrangement input,#exhibition .arrangement select{accent-color:var(--accent);max-width:100%;color:inherit}
  #exhibition .vault-links{display:flex;gap:18px;flex-wrap:wrap;align-items:center;margin:16px 0}
  #exhibition .vault-section{margin:28px 0;border-top:1px solid color-mix(in srgb,var(--ink) 16%,transparent);padding-top:14px}
  #exhibition .vault-section h2{font:normal 24px Georgia,serif;margin:0 0 12px}
  #exhibition .vault-field{display:block;margin:14px 0;font:11px/1.4 system-ui;opacity:.85}
  #exhibition .vault-field input:not([type=checkbox]),#exhibition .vault-field textarea{box-sizing:border-box;display:block;width:100%;max-width:620px;background:transparent;border:0;border-bottom:1px solid #a9a096;border-radius:0;color:inherit;font:16px/1.5 system-ui;padding:10px 0;resize:vertical}
  #exhibition .vault-event{padding:12px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 12%,transparent);font:13px/1.5 system-ui;overflow-wrap:anywhere}
  #exhibition .vault-status{font:12px/1.5 system-ui;color:var(--accent)}
  @media(max-width:540px){#exhibition .museum-intro{display:block;margin:10px 0 8px}#exhibition .museum-switch{justify-content:flex-end;gap:14px}#exhibition .museum-switch button{min-height:36px;min-width:36px}#exhibition .vault-heading{font-size:clamp(38px,10vw,54px)}#exhibition .solo-stage{min-height:min(48dvh,520px)}#exhibition .solo-object{width:min(100%,45dvh,500px)}#exhibition .solo-rail button{min-height:44px}}
  body[data-encounter] #stage{margin:0;background:#f0eae0;border-radius:0;box-shadow:none}
  body[data-encounter=conservation] #stage{background:#252422}
  body[data-encounter] #surface{width:min(100cqw,96.2963cqh)}
  body[data-encounter]:not([data-activity=finish]) #kept :is(#serial,#info,#provenance){display:none}
  body[data-encounter]:not([data-activity=finish]) #kept #record{font:normal clamp(29px,7vw,42px)/1.08 Georgia,serif;letter-spacing:-.045em;margin:10px 0 6px}
  body[data-encounter] #kept #vaultFolio{margin-right:20px}
  @media(prefers-reduced-motion:reduce){#exhibition *{animation:none!important;transition:none!important}}
  `;
  document.head.append(vaultStyle);
  function V(tag,cls,t,parent=fields){const n=document.createElement(tag);if(cls)n.className=cls;if(t!=null)n.textContent=t;parent.append(n);return n}
  function vbutton(t,fn,parent=fields){const n=V("button","",t,parent);n.type="button";n.onclick=fn;return n}
  function vaultNotice(t){
    const n=fields.querySelector(".vault-status")||V("p","vault-status","");
    n.setAttribute("role","status");n.textContent=t;
    clearTimeout(n.hide);n.hide=setTimeout(()=>n.remove(),5500)
  }
  const portraitUrls=new Set();
  function clearPortraitUrls(){for(const u of portraitUrls)URL.revokeObjectURL(u);portraitUrls.clear()}
  function vaultPanel(name){
    disposeField?.();disposeField=null;exhibition.onscroll=null;liveOwner=null;++catalogueEpoch;clearPortraitUrls();
    if(sheet.open)sheet.close();
    exhibition.dataset.vault=name;exhibition.dataset.direction=direction;exhibition.dataset.dark=String((name==="Catalogue"||name==="Encounter")&&direction==="C"&&cabinetDark);
    museumBack.textContent=name==="Folio"||name==="Encounter"?"‹ Collection":returnLabel();
    if(!vaultIsOpen()){exhibition.append(fields);exhibition.openedAt=performance.now(),exhibition.hidden=false;museumMain.inert=true;document.body.classList.add("exhibiting");}
    fields.replaceChildren();exhibition.scrollTop=0;
    return catalogueEpoch;
  }
  function portraitImage(plate,blob){
    const url=URL.createObjectURL(blob);portraitUrls.add(url);
    const im=document.createElement("img");im.alt="Rendered portrait of the original artifact";im.decoding="async";im.src=url;plate.replaceChildren(im);
  }
  // Remove only background pixels connected to the frame perimeter. Preserve interior
  // transmitted colors, inclusions and finished geometry; this is not arbitrary-background refraction.
  function matte(canvas){
    const g=canvas.getContext("2d"),w=canvas.width,h=canvas.height,d=g.getImageData(0,0,w,h),p=d.data,n=w*h;
    const rgb=[p[0],p[1],p[2]],seen=new Uint8Array(n),q=new Int32Array(n);let head=0,tail=0;
    const visit=i=>{if(i<0||i>=n||seen[i])return;seen[i]=1;const j=i*4,delta=Math.max(Math.abs(rgb[0]-p[j]),Math.abs(rgb[1]-p[j+1]),Math.abs(rgb[2]-p[j+2]));if(delta<=13){
        q[tail++]=i;
        // Unmix against this exposure's measured background. Keep antialiased shadow falloff.
        const alpha=delta/13;
        if(alpha)for(let k=0;k<3;k++)p[j+k]=rgb[k]+(p[j+k]-rgb[k])/alpha;
        p[j+3]=255*alpha;
      }};
    for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x)}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
    while(head<tail){const i=q[head++],x=i%w;if(x>0)visit(i-1);if(x<w-1)visit(i+1);visit(i-w);visit(i+w)}
    g.putImageData(d,0,0);return canvas;
  }
  /* 037 optical alpha (PHOTON 037). A threshold matte keeps whatever backdrop the resin transmits, so clear
     resin was baked as an opaque tinted slab. Here the same render is exposed twice, against black and against
     white; the difference is the specimen's transmittance in display (sRGB) space, so the browser composites it
     exactly over black and white grounds and proportionally between. Opt out: ?optics=photon-024 (036 portraits)
     or ?optics=legacy; each mode keeps its own cache namespace, so earlier portraits are never overwritten. */
  const opticsParam=new URLSearchParams(location.search).get("optics");
  const opticalAlpha=opt=>!opticsParam&&(opt.env==="porcelain"||opt.env==="conservation");
  const opticalStats=globalThis.__capsuleOptics??={portraits:0,ms:0};
  function opticalPortrait(c,s,opts){
    const t=performance.now(),grab=backdrop=>{inspector.update(c,s,{...opts,backdrop});const k=document.createElement("canvas");k.width=oc.width;k.height=oc.height;const g=k.getContext("2d",{willReadFrequently:true});g.drawImage(oc,0,0);return [k,g.getImageData(0,0,k.width,k.height)]};
    const [canvas,dark]=grab(0x000000),[,light]=grab(0xffffff),b=dark.data,w=light.data;
    for(let i=0;i<b.length;i+=4){
      const a=Math.min(255,Math.max(0,255-((w[i]-b[i])+(w[i+1]-b[i+1])+(w[i+2]-b[i+2]))/3));
      if(a<2){b[i]=b[i+1]=b[i+2]=b[i+3]=0;continue}
      const k=255/a;b[i]=Math.min(255,b[i]*k);b[i+1]=Math.min(255,b[i+1]*k);b[i+2]=Math.min(255,b[i+2]*k);b[i+3]=a
    }
    canvas.getContext("2d").putImageData(dark,0,0);opticalStats.portraits++;opticalStats.ms+=performance.now()-t;return canvas
  }
  const poses=[{yaw:.24,pitch:-.29,light:0},{yaw:-.48,pitch:-.18,light:28},{yaw:.68,pitch:-.37,light:-24}];
  function shot(env="porcelain",pose=0,macro=false){const rig=rigFor(env);return {...poses[pose%poses.length],...(rig?{rig,light:rig==="spectral"?-18:rig==="crystal"?21:8}:{}),env,scale:macro?1.35:.94}}
  const studyPacks=new Map();
  function studyPortraits(rig){
    const path=rig?"./"+rig+"-022.json":"./specimens-021.json";
    if(!studyPacks.has(path))studyPacks.set(path,fetch(path).then(r=>r.json()).catch(()=>({})));
    return studyPacks.get(path)
  }
  let liveOwner=null,makePath;
  function portraitKey(opt,k){const optics=lightingCachePrefix(location.search)+(opticalAlpha(opt)?"optical-037-v1:":"")+(new URLSearchParams(location.search).get("gild")==="016"?"":"gild-038:");return optics+(opt.rig?"material-022-v1:"+opt.rig+":":"exhibition-021-v2:")+[opt.env,opt.yaw,opt.pitch,opt.light,opt.scale].join(":")+":"+k;
  }
  const hot=new Map(),encoding=new Map();
  function rememberPortrait(key,blob){
    hot.set(key,blob);
    if(hot.size>12)hot.delete(hot.keys().next().value);
    void cachePortrait(key,blob)
  }
  function encodePortrait(key,canvas){
    const task=new Promise(resolve=>canvas.toBlob(resolve,"image/webp",.92))
      .then(blob=>{if(blob)rememberPortrait(key,blob);return blob})
      .finally(()=>encoding.delete(key));
    encoding.set(key,task);return task
  }
  async function primePortrait(record){
    if(study||finishStudy||vaultStudy||independent)return;
    try{
      const fingerprint=await vaultKey(record);
      const idle=window.requestIdleCallback?.bind(window)||((fn)=>setTimeout(fn,32));
      const expires=performance.now()+12000;
      async function attempt(){
        if(performance.now()>expires||vaultIsOpen()||!casts.includes(record))return;
        if(!inspector||liveOwner||view!=="vault"||gesture||finishStroke||finishActive||releaseBusy||performance.now()<demold){
          setTimeout(attempt,120);return
        }
        const slot=casts.filter(c=>c.released).indexOf(record);
        const opt=shot(cabinetDark?"conservation":"porcelain",arrangement[fingerprint]?.pose??[0,1,2,0,1][slot%5]);
        const key=portraitKey(opt,fingerprint);
        if(hot.has(key)||encoding.has(key)||await cachePortrait(key))return;
        idle(()=>{
          if(vaultIsOpen()||liveOwner||!inspector||!casts.includes(record)||encoding.has(key)||hot.has(key))return;
          if(view!=="vault"||gesture||finishActive||finishStroke||performance.now()<demold){setTimeout(attempt,120);return}
          const canvas=document.createElement("canvas");
          try{
            const shotOpts={...opt,portrait:442,exhibition:opt.env,free:true,finishing:record.finishing??null,pouring:false,moving:false,stir:0,lifting:0};
            inspector.update(record,record.finalState,shotOpts);
            if(!inspector.portraitReady(record)){setTimeout(attempt,160);return}
            if(opticalAlpha(opt)){void encodePortrait(key,opticalPortrait(record,record.finalState,shotOpts));return}
            canvas.width=oc.width;canvas.height=oc.height;canvas.getContext("2d").drawImage(oc,0,0)
          }catch{return}finally{render()}
          void encodePortrait(key,matte(canvas))
        },{timeout:400})
      }
      await attempt()
    }catch{/* A cache miss is recoverable on collection entry. */}
  }
  async function lookupPortrait(cacheKey,opt){
    let cached=hot.get(cacheKey)||await (encoding.get(cacheKey)||cachePortrait(cacheKey));
    if(!cached&&vaultStudy&&!independent&&!lab.has("uncached")){
      const uri=(await studyPortraits(opt.rig))[cacheKey];
      if(uri){cached=await (await fetch(uri)).blob();rememberPortrait(cacheKey,cached)}
    }
    return cached
  }
  async function portraitFor(c,k,plate,epoch,opt=shot(),miss=false){
    const cacheKey=portraitKey(opt,k);
    const cached=miss?hot.get(cacheKey):await lookupPortrait(cacheKey,opt);
    if(epoch!==catalogueEpoch||!vaultIsOpen()||!plate.isConnected)return;
    if(cached instanceof Blob){portraitImage(plate,cached);return}
    for(let i=0;loading&&i<50;i++){if(epoch!==catalogueEpoch||!vaultIsOpen())return;await new Promise(r=>setTimeout(r,120))}
    if(!inspector){plate.textContent="Portrait unavailable";return}
    const s=c.demoldSnapshot??c.finalState??E.snapshot(c,c.released);
    if(!s){plate.textContent="Historical render unavailable";return}
    try{
      let ready=false,shotOpts;
      for(let j=0;j<24;j++){
        if(epoch!==catalogueEpoch||!vaultIsOpen()||!inspector||!plate.isConnected)return;
        while(liveOwner&&epoch===catalogueEpoch)await new Promise(r=>setTimeout(r,60));
        if(epoch!==catalogueEpoch||!vaultIsOpen())return;
        shotOpts={rig:opt.rig,portrait:opt.scale>1?780:442,yaw:opt.yaw,pitch:opt.pitch,light:opt.light,exhibition:opt.env,free:true,finishing:c.finishing??null,pouring:false,moving:false,stir:0,lifting:0,scale:opt.scale};
        inspector.update(c,s,shotOpts);
        if(inspector.portraitReady(c)){ready=true;break}
        await new Promise(r=>setTimeout(r,120));
      }
      if(!ready){plate.textContent="Source image not ready";return}
      let thumb;
      if(opticalAlpha(opt))thumb=opticalPortrait(c,s,shotOpts);
      else{thumb=document.createElement("canvas");thumb.width=oc.width;thumb.height=Math.round(oc.width*oc.height/oc.width);
      thumb.getContext("2d",{willReadFrequently:true}).drawImage(oc,0,0,thumb.width,thumb.height);matte(thumb);}
      const blob=await encodePortrait(cacheKey,thumb);
      if(!blob)throw Error("Portrait encoding failed");
      if(epoch!==catalogueEpoch||!vaultIsOpen())return;
      portraitImage(plate,blob);
    }catch{if(epoch===catalogueEpoch)plate.textContent="Portrait unavailable";}
  }
  function openObject(c,opt=null,plate=null){
    const rect=plate?.getBoundingClientRect();
    tab(c.released?"vault":"chamber",c.id);
    if(opt&&c.released){encounterPhoto=opt.env;document.body.dataset.encounter=opt.env;yaw=opt.yaw;pitch=opt.pitch;angle=opt.light;zoom=opt.scale;queue();
      if(rect&&!reduced)requestAnimationFrame(()=>{const target=oc.getBoundingClientRect();if(target.width&&rect.width&&oc.animate){const x=rect.left+rect.width/2-target.left-target.width/2,y=rect.top+rect.height/2-target.top-target.height/2;oc.animate([{transform:"translate("+x+"px,"+y+"px) scale("+Math.min(1,rect.width/target.width)+")",opacity:.68},{transform:"none",opacity:1}],{duration:380,easing:"cubic-bezier(.2,.8,.2,1)"})}});
    }
  }
  function position(k,i){
    const base=[{x:31,y:48,w:62,pose:0},{x:73,y:56,w:51,pose:1},{x:50,y:48,w:66,pose:0}][i%3];
    const v=arrangement[k];if(!v||typeof v!=="object")return base;
    return {x:Number.isFinite(v.x)?E.clamp(v.x,20,80):base.x,y:Number.isFinite(v.y)?E.clamp(v.y,32,68):base.y,w:Number.isFinite(v.w)?E.clamp(v.w,24,76):base.w,pose:Number.isInteger(v.pose)?E.clamp(v.pose,0,2):base.pose};
  }
  function savePosition(k,v){
    const next=Object.assign(Object.create(null),arrangement,{[k]:v});
    if(!independent)return updateExhibition({positions:next});
    try{if(!vaultStudy)localStorage.setItem(displayKey,JSON.stringify(next));arrangement=next;return true}catch{vaultNotice("Arrangement not saved · storage unavailable");return false}
  }
  function returnCollection(){encounterFromLive=false;arranging=false;catalogue({restore:true});}
  function enterEncounter(entries,index,plate){returnScroll=exhibition.scrollTop;encounterEntries=entries;encounterIndex=index;encounterOrigin=plate?.getBoundingClientRect()||null;arranging=false;encounter().catch(e=>vaultNotice(e.message))}
  async function encounter(){
    const epoch=vaultPanel("Encounter"),entries=encounterEntries;if(!entries.length){returnCollection();return}
    encounterIndex=(encounterIndex+entries.length)%entries.length;const {c,k,m}=entries[encounterIndex],env=cabinetDark?"conservation":"porcelain",opt=shot(env,soloPose,soloMacro);
    const stage=V("div","solo-stage encounter-stage",null),p=vbutton("",()=>{if(performance.now()<swipeUntil)return;encounterFromLive=true;openObject(c,opt,photo)},stage);p.className="solo-object";p.setAttribute("aria-label","Hold "+(m.name||c.title));const photo=V("div","vault-photo",null,p);V("small","","Preparing portrait",photo);
    const copy=V("div","object-copy",null,p);V("h1","object-name",m.name||c.title,copy);if(m.note)V("p","object-note",m.note,copy);
    let swipeUntil=0,start=null;function step(n){encounterIndex+=n;soloPose=0;soloMacro=false;encounterOrigin=null;encounter()}
    stage.addEventListener("pointerdown",e=>{start={x:e.clientX,y:e.clientY}});stage.addEventListener("pointercancel",()=>start=null);stage.addEventListener("pointerup",e=>{if(start&&Math.abs(e.clientX-start.x)>45&&Math.abs(e.clientX-start.x)>Math.abs(e.clientY-start.y)*1.3){swipeUntil=performance.now()+500;step(e.clientX<start.x?1:-1)}start=null});
    const rail=V("div","solo-rail",null);vbutton("‹ Previous",()=>step(-1),rail);V("span","solo-index",String(encounterIndex+1).padStart(2,"0")+" / "+String(entries.length).padStart(2,"0"),rail);vbutton("Next ›",()=>step(1),rail);
    const actions=V("div","solo-rail",null);vbutton("Another angle",()=>{soloPose=(soloPose+1)%3;encounter()},actions);vbutton(soloMacro?"Whole object":"Macro",()=>{soloMacro=!soloMacro;encounter()},actions);vbutton("Folio",()=>folio(c),actions);
    const origin=encounterOrigin;encounterOrigin=null;await portraitFor(c,k,photo,epoch,opt);if(epoch!==catalogueEpoch)return;if(origin&&!reduced&&photo.animate){const target=photo.getBoundingClientRect();if(target.width&&origin.width)photo.animate([{transform:"translate("+(origin.left+origin.width/2-target.left-target.width/2)+"px,"+(origin.top+origin.height/2-target.top-target.height/2)+"px) scale("+Math.min(1,origin.width/target.width)+")",opacity:.65},{transform:"none",opacity:1}],{duration:420,easing:"cubic-bezier(.2,.8,.2,1)"})}
  }
  async function collectionField(entries,epoch,restore,activeCasts){
    V("style","",`
    #exhibition:has(.composition){padding:0;overflow-x:hidden;scrollbar-width:none}
    #exhibition:has(.composition) .museum-header{padding:6px 21px;z-index:100}
    #exhibition .composition{position:relative;width:min(100%,68dvh);margin:auto;isolation:isolate}
    #exhibition .relic{position:absolute;display:block;translate:-50% -50%;touch-action:pan-y;transition:opacity .35s;min-width:0}
    #exhibition .relic:active{scale:.983}
    #exhibition .composition.edit .relic{touch-action:none}
    #exhibition .relic.selected{z-index:40;outline:1px dashed color-mix(in srgb,var(--accent) 40%, transparent);outline-offset:-8px}
    #exhibition .composition.away .relic{opacity:.022}
    #exhibition button{-webkit-tap-highlight-color:transparent}
    #exhibition .relic.lifted{opacity:0!important;transition:none}
    #exhibition .relic[hidden]{display:none}
    #exhibition .relic:focus-visible{z-index:41}
    #exhibition .relic img{filter:none}
    #exhibition .dock,#exhibition .focusbar{position:sticky;bottom:0;background:var(--paper);padding:4px 20px max(12px,env(safe-area-inset-bottom));z-index:50}
    #exhibition .curation-row{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap}
    #exhibition .curation-row button{font:12px system-ui;min-width:32px}
    #exhibition .curation-row button:first-child{color:var(--accent)}
    #exhibition .curation-row select{max-width:48vw;color:inherit;background:var(--paper);border:none;font:inherit;height:44px}
    #exhibition .flight{position:fixed;inset:56px 0 0;z-index:80;touch-action:none;overflow:hidden}
    #exhibition .flight .vault-photo{position:fixed;top:0;left:0;pointer-events:none;transform-origin:center;will-change:transform;display:block}
    #exhibition .flight canvas{width:100%;height:100%}
    #exhibition .focusbar{position:absolute;bottom:5%;left:0;right:0;max-width:560px;margin:auto;background:none;text-align:center}
    #exhibition .focusbar h2{font:normal clamp(24px,6vw,38px)/1.07 Georgia;letter-spacing:-.047em;margin:8px auto;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    #exhibition .focusbar p{max-height:3em;overflow:auto}
    #exhibition .vault-status:not(:empty){position:fixed;top:52px;background:var(--paper);z-index:120;padding:12px 20px;pointer-events:none}
    #exhibition .index{max-height:44dvh;overflow:auto}
    #exhibition .index button{display:block;width:100%;text-align:left}
    @media (min-width:900px), (min-width:640px) and (orientation:landscape){
      #exhibition:has(.composition) .museum-header{padding:6px clamp(24px,4vw,64px)}
      #exhibition:has(.composition) #fields{max-width:1500px}
      #exhibition .composition{width:min(calc(100% - 40px),1100px,150dvh)}
      #exhibition .dock{max-width:1100px;margin:0 auto;padding-inline:clamp(20px,3vw,40px)}
      #exhibition .flight .focusbar{left:auto;right:5%;top:50%;bottom:auto;transform:translateY(-50%);width:30%;max-width:400px;text-align:left;padding:16px 0;max-height:calc(100% - 20px);overflow:auto}
      #exhibition .focusbar h2{white-space:normal;overflow-wrap:anywhere;font-size:clamp(25px,3vw,48px);line-height:1.02}
      #exhibition .focusbar .curation-row{justify-content:flex-start;gap:4px 18px}
      #exhibition .focusbar .curation-row button{min-width:44px}
      #exhibition .focusbar p{max-height:5em}
      #exhibition .index{max-height:36dvh}
      #exhibition .relic:hover{filter:brightness(1.025)}
    }
    @media(min-width:640px) and (orientation:landscape) and (max-height:520px){
      #exhibition:has(.composition) .museum-header{padding:0 20px}
      #exhibition .flight{inset:44px 0 0}
      #exhibition .flight .focusbar{right:3%;width:32%;padding:4px 0}
      #exhibition .focusbar h2{font-size:clamp(21px,3vw,30px);margin:4px 0}
      #exhibition .focusbar .curation-row{gap:0 8px}
      #exhibition .dock{padding-block:0}
      #exhibition .index{max-height:30dvh}
    }
    `);
    const studyName=new URLSearchParams(location.search).get("study"),gravity=studyName==="gravity",lum=studyName==="luminance",aff=studyName==="affection";
    // A cancelled pan can suppress the next compatibility click on mobile.
    let contact;
    if(exhibition.guard)exhibition.removeEventListener("click",exhibition.guard,true);
    exhibition.guard=e=>{
      if(e.isTrusted&&e.detail&&exhibition.consumed&&Math.hypot(e.clientX-exhibition.consumed.x,e.clientY-exhibition.consumed.y)<12){e.stopImmediatePropagation();e.preventDefault()}
    };
    exhibition.addEventListener("click",exhibition.guard,true);
    exhibition.onpointerdown=e=>{exhibition.consumed=null;
      const button=e.target.closest("button");
      contact=e.pointerType==="touch"&&button&&!button.classList.contains("relic")?{button,id:e.pointerId,x:e.clientX,y:e.clientY}:null
    };
    exhibition.onpointercancel=()=>contact=null;
    exhibition.onpointerup=e=>{
      const c=contact;contact=null;
      if(!c||c.id!==e.pointerId||c.button.disabled||Math.hypot(e.clientX-c.x,e.clientY-c.y)>9||!c.button.isConnected)return;
      // GPU work can delay a compatibility click indefinitely. The next
      // pointerdown, not elapsed time, starts a new physical gesture.
      exhibition.consumed={x:e.clientX,y:e.clientY};c.button.click()
    };
    const layout=exhibitions.layouts[exhibitions.active],env=cabinetDark?"conservation":"porcelain";
    const field=V("div","composition"),dock=V("div","dock");
    const track=V("div","track035")
    field.before(track);track.append(field)
    let near=false
    function frameRails(){
      track.classList.toggle("near",near&&!editing)
      if(!near)track.scrollLeft=0
    }
    const banner=V("div","objects035",null)
    track.before(banner)
    const labelOf=e=>e.m.name||e.c.title;
    const rig=rigFor(env);
    const ground=groundFor(rig);
    if(rig){
      V("style","",`
        #exhibition[data-vault=Catalogue]{--paper:${ground}!important;background:radial-gradient(ellipse at 22% 15%,${rig==="spectral"?"#42668265":"#fffdf665"},transparent 66%),linear-gradient(135deg,transparent 41%,#190f0b17),var(--paper);background-attachment:fixed}
        #exhibition:has(.composition) :is(.museum-header,.dock){background:transparent}
        #exhibition:has(.composition) .dock:has(.index),#exhibition:has(.composition.edit) .dock{background:var(--paper)}
        #exhibition .flight canvas{position:absolute;inset:0}
      `)
    }
    let editing=false,selected,focus=null,live=false,priority=null,history=[],draft=clone(layout),jobs=[],nodes=[],points=new Map(),gesture;
    const pattern=gravity?[[39,38,87,-8],[76,79,50,12],[25,104,53,-10],[61,142,73,8],[19,166,42,-10]]:
      aff?[[38,46,77,0],[76,28,44,-6],[67,87,61,5],[23,121,45,0],[64,151,76,-5]]:
      [[34,37,85,-12],[77,62,51,15],[24,91,51,-18],[64,125,lum?88:73,8],[19,151,45,-13]];
    const wideQuery=matchMedia("(min-width:900px), (min-width:640px) and (orientation:landscape)");
    let wasWide=wideQuery.matches,resizeEncounter=null;
    const widePattern=[[26,24,49,-12],[65,18,32,15],[85,44,32,-18],[48,55,43,8],[14,51,32,-13]];
    function defaultPosition(i){
      const wide=wideQuery.matches&&!gravity&&!lum&&!aff;
      if(wide&&entries.length>1&&!lab.has("study")){
        // 036 · unarranged wide collections ride the crossing rails (same geometry as vault-architecture).
        // Saved arrangements never reach this path.
        // 038 · defaults must be committable: the 036 values (w 9–17, x from 6) lay outside the archive's field
        // bounds, so Arrange → Done rejected every untouched object ("Invalid field position"). Six per row,
        // three per rail, w ≥ 22, x inside [12, 88] so the silhouette stays inside the field.
        const row=Math.floor(i/6),k=i%6,onA=k%2===0,slot=Math.floor(k/2),count=Math.min(6,entries.length-row*6),per=Math.ceil(count/2);
        const w=per===1?26:per===2?24:22;
        // Rails cross near x≈26%: rail A (rising) takes the right span, rail B the left, interleaved.
        const x=per===1?(onA?66:26):onA?44+slot*(44/(per-1)):12+slot*(44/(per-1));
        const angle=onA?-.24:.24,cy=(46+row*58)+(onA?-6:6),deckTop=cy-4.6*.36+Math.tan(angle)*(x-50);
        return {field:true,x,y:deckTop-.3*w*540/520,w,r:0,pose:i%3}
      }
      if(!independent&&!lab.has("study")&&entries.length<=2){
        // 037 · a sparse collection is exhibited, not stranded: one or two objects ride the first rail at a
        // larger scale, resting on its deck (deck top 37.5 at centre, slope tan 11.31°). Saved arrangements win.
        const x=entries.length===1?50:i?70:30,w=entries.length===1?44:34;
        return {field:true,x,y:37.5+.2*(x-50)-.3*w*540/520,w,r:0,pose:i%3}
      }
      if(!independent&&!lab.has("study")){
        const row=Math.floor(i/3),col=i%3-(Math.min(entries.length-row*3,3)-1)/2
        return {field:true,x:50+col*30,y:27+row*43+(row%2?-1:1)*col*6,w:32,r:0,pose:i%3}
      }
      const [a,h,w,r]=(wide?widePattern:pattern)[i%5];
      const single=entries.length===1;
      return {field:true,x:single?50:Math.floor(i/5)%2?100-a:a,y:single?(wide?40:76):h+Math.floor(i/5)*(wide?83:182),w:single?(wide?70:96):w,r:single?0:r,pose:[0,1,2,0,1][i%5]}
    }
    function place(n){
      let {x,y,w,r}=n.pos;
      Object.assign(n.b.style,{left:x+"%",top:y/100*field.clientWidth+"px",width:w+"%",rotate:r+"deg"});
    }
    function height(){
      field.style.height=Math.max(innerHeight-(editing?176:120),...nodes.filter(n=>!n.b.hidden).map(n=>(n.pos.y+n.pos.w*.43)*field.clientWidth/100))+"px";
    }
    const masks=new WeakMap(),hitContext=document.createElement("canvas").getContext("2d");
    function pick(e){
      for(const el of document.elementsFromPoint(e.clientX,e.clientY)){
        const n=nodes.find(o=>o.b===el);
        if(!n||n.b.hidden)continue;
        const img=n.photo.querySelector("img");
        if(!img?.naturalWidth)return n;
        let data=masks.get(img);
        if(!data){
          const cv=document.createElement("canvas");cv.width=cv.height=128;
          const ctx=cv.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,128,128);
          data=ctx.getImageData(0,0,128,128).data;masks.set(img,data)
        }
        const rect=n.photo.getBoundingClientRect(),dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
        const angle=n.pos.r*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle);
        const u=Math.floor(64+128*(cs*dx+sn*dy)/n.photo.offsetWidth),v=Math.floor(64+128*(cs*dy-sn*dx)/n.photo.offsetHeight);
        if(u<0||v<0||u>=128||v>=128||data[(128*v+u)*4+3]<126)continue;
        if(makePath){
          n.path??=makePath(n.c,n.opt);
          const finding=n.c.finishing?.hardware;
          if(!hitContext.isPointInPath(n.path,u+.5,v+.5)&&
             !(finding&&finding!=="none"&&v<30&&data[(128*v+u)*4+3]>225))continue
        }
        return n
      }
    }
    let touch=null;
    field.addEventListener("pointerdown",e=>{
      if(editing)return;
      touch=e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY,n:pick(e)}:null
    },true);
    field.addEventListener("pointercancel",()=>touch=null,true);
    field.addEventListener("pointerup",e=>{
      if(editing||e.pointerType!=="touch")return;
      const t=touch;touch=null;
      if(t?.id===e.pointerId&&t.n&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<10&&pick(e)===t.n)lift(t.n)
    },true);
    field.onclick=e=>{
      if(editing||!e.detail||e.pointerType==="touch"||e.sourceCapabilities?.firesTouchEvents)return;
      const target=pick(e);if(target)lift(target)
    };
    let wake=null;
    function resumeJobs(){const resume=wake;wake=null;resume?.()}
    // 036 · VAULT 032 architecture: dimensional rails rendered on demand into cached layers
    // around the unchanged DOM relics. No WebGL → the CSS rails remain as the fallback.
    const arch={key:archCache.key,layers:archCache.layers,timer:0,failed:false,busy:false,parallax:archCache.parallax,raf:0};
    function architecture(){clearTimeout(arch.timer);arch.timer=setTimeout(buildArchitecture,90)}
    function mountArchitecture(){
      const L=arch.layers;if(!L)return;
      if(!L.far.isConnected){field.prepend(L.far,L.mid);field.append(L.near)}
      field.classList.add("architected");parallax();
    }
    function parallax(){arch.raf=0;const L=arch.layers;if(L)L.far.style.translate="0 "+Math.round(Math.min(exhibition.scrollTop*.18,arch.parallax))+"px"}
    function onArchScroll(){if(!reduced&&arch.layers&&!arch.raf)arch.raf=requestAnimationFrame(parallax)}
    exhibition.addEventListener("scroll",onArchScroll,{passive:true});
    async function buildArchitecture(){
      if(epoch!==catalogueEpoch||arch.failed||arch.busy||lab.has("study")||!nodes.length)return;
      const W=field.clientWidth,H=field.clientHeight;if(!W||!H)return;
      const cq=W/100;let rows=Math.max(field.classList.contains("transit")?Math.max(3,Math.ceil(entries.length/3)):0,Math.ceil((H-38*cq)/(43*cq))+1);
      // 037 · sparse collections: only the rails that carry objects plus one receding gallery rail; the hall carries
      // the rest of the field instead of a ladder of empty rails. Rails follow saved positions too.
      if(entries.length<=2&&!editing)rows=Math.min(rows,Math.max(2,...nodes.map(n=>Math.floor((n.pos.y+.3*n.pos.w*540/520-38)/43)+2)));
      const wideField=wideQuery.matches&&field.classList.contains("transit");
      const rails=[];
      // Wide (VAULT 032 · 06): two long rails cross as an X through the panoramic hall, repeating down the field.
      if(wideField)for(let r=0;r*58*cq<H;r++){const y=(46+r*58)*cq;rails.push({cx:W*.5,cy:y-6*cq,length:W*1.5,angle:-.24,truss:4.6*cq},{cx:W*.5,cy:y+6*cq,length:W*1.5,angle:.24,truss:4.6*cq})}
      else for(let r=0;r<rows;r++)rails.push({cx:W/2,cy:(38+r*43+4.5)*cq,length:W*1.32,angle:(r%2?-1:1)*11.31*Math.PI/180,truss:7*cq});
      // While arranging, the rails stay (compose against the real architecture) but carriers are omitted: they
      // follow each move, and re-rendering per nudge is not affordable. Done restores them.
      const carriers=editing?[]:nodes.filter(n=>!n.b.hidden).map(n=>{const w=n.pos.w/100*W;return {x:Math.round(n.pos.x/100*W),y:Math.round(n.pos.y/100*W+.3*w*540/520),w:Math.round(.52*w)}});
      const reach=reduced?0:Math.max(0,exhibition.scrollHeight-exhibition.clientHeight)*.18;
      const spec={width:W,height:Math.ceil(H),rails,carriers,wide:wideQuery.matches,dark:env==="conservation",parallax:Math.ceil(reach)};
      const key=JSON.stringify(spec);
      if(key===arch.key){mountArchitecture();return}
      arch.busy=true;
      try{
        const {renderArchitecture}=await import("./vault-architecture.mjs");
        if(epoch!==catalogueEpoch)return;
        const out=renderArchitecture(spec);
        if(!out){arch.failed=true;return}
        for(const [name,c] of [["far",out.far],["mid",out.mid],["near",out.near]]){c.className="arch arch-"+name;c.setAttribute("aria-hidden","true");c.style.height=(name==="far"?out.farHeight:spec.height)+"px"}
        arch.layers?.far.remove();arch.layers?.mid.remove();arch.layers?.near.remove();
        arch.layers=out;arch.key=key;arch.parallax=spec.parallax;Object.assign(archCache,{key,layers:out,parallax:spec.parallax});mountArchitecture();
      }catch(e){arch.failed=true;console.warn("Architecture unavailable",e)}
      finally{arch.busy=false;if(arch.key!==key&&!arch.failed)architecture()}
    }
    function render(){
      resumeJobs();returning?.finish();touch=null;points.clear();gesture=null;field.replaceChildren();nodes=[];jobs=[];
      field.classList.toggle("edit",editing);frameRails()
      // 038 · one composition: the VAULT 032 transit field holds the default view, Arrange and every saved arrangement,
      // so positions previewed while arranging are exactly the positions exhibited after Done (same width, same rails).
      field.classList.toggle("transit",!lab.has("study"))
      if(field.classList.contains("transit")&&entries.length){
        for(let row=0;row<Math.max(3,Math.ceil(entries.length/3));row++){
          const rail=V("div","girder",null,field)
          rail.style.top=(38+row*43)+"cqw"
          rail.style.transform="rotate("+(row%2?-11.31:11.31)+"deg)"
        }
      }
      for(const e of entries){
        if(!editing&&draft.members&&!draft.members.includes(e.k))continue;
        const i=entries.indexOf(e),[a,h,w,r]=pattern[i%5],v=draft.positions[e.k];
        const pos=v?.field?{...v}:v?{field:true,x:v.x,y:Math.floor(i/2)*72+v.y*.72,w:v.w,r:0,pose:v.pose}:
          defaultPosition(i);
        const b=vbutton("",event=>{if(!event.detail)editing?select(n):lift(n)},field);b.className="relic";b.setAttribute("aria-label",labelOf(e));
        const photo=V("div","vault-photo",null,b);V("small","","Preparing portrait · "+labelOf(e),photo);
        const n={...e,b,photo,pos,opt:shot(env,pos.pose)};
        if(lum)n.opt.light+=24;
        nodes.push(n);place(n);
        // Cache reads can finish out of order. Only misses enter the one GPU queue.
        const key=portraitKey(n.opt,n.k);
        lookupPortrait(key,n.opt).catch(()=>null).then(blob=>{
          if(epoch!==catalogueEpoch||!photo.isConnected)return;
          if(blob instanceof Blob)portraitImage(photo,blob);
          else{jobs.push(n);resumeJobs()}
        });
        b.hidden=!!draft.members&&!draft.members.includes(n.k);
        b.onpointerdown=ev=>{if(editing){const target=gesture?.n||pick(ev);if(target)start(ev,target)}};b.onpointermove=move;b.onpointercancel=cancel;b.onpointerup=end;b.onlostpointercapture=e=>{if(points.has(e.pointerId))cancel()};
      }
      if(!nodes.length){
        V("h2","object-name","Nothing kept yet.",field)
        vbutton("Make an object",()=>tab("bench"),field)
        vbutton("Import collection",()=>archiveFile.click(),field)
        for(const c of activeCasts)vbutton(c.title+" · "+remaining(c),()=>openObject(c),field)
      }
      banner.replaceChildren(editing?"Curate.":"Objects.",Object.assign(document.createElement("b"),{className:"count036",textContent:String(nodes.filter(n=>!n.b.hidden).length).padStart(2,"0")}))
      height();controls();architecture();
    }
    function line(){return V("div","curation-row",null,dock)}
    function controls(){
      dock.replaceChildren();const row=line();
      if(!editing){
        const title=vbutton("Manage",()=>{
          const old=dock.querySelector(".index");if(old){old.remove();return}
          const list=V("div","index instrument-index",null,dock);
          list.setAttribute("aria-label","Collection menu");
          const section=(title)=>{const g=V("section","command-section",null,list);V("h3","command-label",title,g);return g};
          const objects=section(exhibitions.active);
          for(const n of nodes)vbutton(labelOf(n),()=>{list.remove();n.b.scrollIntoView({block:"center"});lift(n)},objects);
          if(activeCasts.length){const chamber=section("In the chamber");for(const c of activeCasts)vbutton(c.title+" · "+remaining(c),()=>openObject(c),chamber)}
          const rooms=section("Exhibitions");
          for(const name of Object.keys(exhibitions.layouts))if(name!==exhibitions.active)vbutton(name,()=>chooseExhibition(name),rooms);
          vbutton("New exhibition",newExhibition,rooms);
          const presentation=section("Presentation");
          vbutton(cabinetDark?"Atelier light":"Conservation light",()=>{if(updateExhibition({dark:!cabinetDark}))catalogue({restore:true})},presentation);
          const records=section("Preservation");
          vbutton("Export collection",exportCollection,records);
          if(!vaultStudy)vbutton("Import collection",()=>archiveFile.click(),records);
        },row);title.classList.add("collection-command");title.setAttribute("aria-label","Collection menu: "+exhibitions.active);title.setAttribute("aria-expanded","false");title.addEventListener("click",()=>title.setAttribute("aria-expanded",String(!!dock.querySelector(".index"))));
        if(field.classList.contains("transit")&&nodes.length){
          const zoomRail=vbutton(near?"Fit":"Closer",()=>{
            near=!near;frameRails();nodes.forEach(place);height()
            track.scrollLeft=(track.scrollWidth-track.clientWidth)/2
            zoomRail.textContent=near?"Fit":"Closer"
          },row)
        }
        if(nodes.length)vbutton("Index ↗︎",()=>{
          const old=dock.querySelector(".index");if(old){old.remove();return}
          const grid=V("div","index register",null,dock)
          nodes.forEach((n,i)=>vbutton(String(i+1).padStart(3,"0")+" · "+labelOf(n),()=>{
            grid.remove();n.b.scrollIntoView({block:"center",behavior:"instant"});lift(n)
          },grid))
        },row)
        if(entries.length)vbutton("Arrange",()=>{editing=true;selected=nodes[0]?.k||entries[0].k;render()},row).classList.add("command-primary");
        return;
      }
      const n=nodes.find(n=>n.k===selected)||nodes[0];
      n.b.classList.add("selected");
      const pick=V("select","",null,row);pick.setAttribute("aria-label","Select artifact");
      for(const o of nodes){const option=V("option","",labelOf(o),pick);option.value=o.k;option.selected=o===n}
      pick.onchange=()=>{select(nodes.find(o=>o.k===pick.value));nodes.find(o=>o.k===selected).b.scrollIntoView({block:"center"})};
      vbutton(n.b.hidden?"Include":"Exclude",()=>{remember();draft.members=nodes.filter(o=>o===n?o.b.hidden:!o.b.hidden).map(o=>o.k);render()},row);
      vbutton("Undo",()=>{if(history.length){draft=history.pop();render()}},row);
      const adjust=line();adjust.classList.add("arrangement-tools");adjust.setAttribute("aria-label","Position and scale");
      for(const [t,key,d,name] of [["←","x",-3,"Left"],["→","x",3,"Right"],["↑","y",-3,"Up"],["↓","y",3,"Down"],["−","w",-5,"Smaller"],["+","w",5,"Larger"],["↻","r",15,"Rotate"]]){
        vbutton(t,()=>{remember();apply(n,{...n.pos,[key]:n.pos[key]+d})},adjust).setAttribute("aria-label",name);
      }
      const actions=line();actions.classList.add("commit-row");vbutton("Cancel",()=>catalogue({restore:true}),actions);
      vbutton("Done",()=>{if(draft.members?.length===0){vaultNotice("Include at least one object");return}const outside=nodes.find(o=>!fieldValid(o.pos));if(outside){select(outside);vaultNotice("Move "+labelOf(outside)+" inside the exhibition");return}for(const o of nodes)draft.positions[o.k]=o.pos;if(updateExhibition(draft))catalogue({restore:true})},actions).classList.add("command-primary");
    }
    function select(n){selected=n.k;nodes.forEach(o=>o.b.classList.toggle("selected",o===n));controls()}
    function remember(){history.push(clone(draft));if(history.length>60)history.shift()}
    function apply(n,p){
      const q=fieldClamp(p);if(q.x!==p.x||q.y!==p.y||q.w!==p.w)vaultNotice(q.w!==p.w?(q.w>p.w?"Smallest size for the exhibition":"Largest size for the exhibition"):"Exhibition edge");p=q;
      draft.positions[n.k]=n.pos=p;place(n);height()
    }
    function vector(){
      const [a,b=a]=points.values(),x=b.clientX-a.clientX,y=b.clientY-a.clientY;
      return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,len:Math.hypot(x,y),angle:Math.atan2(y,x)}
    }
    function start(e,n){
      if(!editing||points.size>=2||gesture&&gesture.n!==n)return;
      if(!gesture){select(n);remember()}
      n.b.setPointerCapture(e.pointerId);points.set(e.pointerId,e);gesture={n,base:vector(),p:{...n.pos}}
    }
    function move(e){
      if(!points.has(e.pointerId))return;
      points.set(e.pointerId,e);const {base,p,n}=gesture,v=vector(),s=100/field.clientWidth,x=p.x+(v.x-base.x)*s;
      apply(n,{...p,x:Math.abs(x-50)<1?50:x,y:p.y+(v.y-base.y)*s,w:base.len?p.w*v.len/base.len:p.w,r:p.r+(v.angle-base.angle)*180/Math.PI})
    }
    function end(e){if(!points.delete(e.pointerId))return;if(points.size){gesture.base=vector();gesture.p={...gesture.n.pos}}else gesture=null}
    function cancel(){if(gesture){draft=history.pop();render()}}
    // Exact critically damped solution per axis. New targets inherit both
    // velocity and position, even if a return is picked up again mid-flight.
    function spring(plate,n,origin){
      const state=origin||{q:home(n),v:[0,0,0]};
      let target=state.q.slice(),last=performance.now(),id=0,rate=20,settled;
      function paint(){
        const [tx,ty,z]=state.q;
        plate.style.transform=`translate3d(${tx}px,${ty}px,0) scale(${z}) rotate(${n.pos.r}deg)`
      }
      function tick(now){
        id=0;
        const dt=Math.min(64,Math.max(0,now-last))*.001;
        last=now;
        const decay=Math.exp(-rate*dt);
        let error=0;
        for(let i=0;i<3;i++){
          const d=state.q[i]-target[i],a=state.v[i]+rate*d;
          state.q[i]=target[i]+(d+a*dt)*decay;
          state.v[i]=(state.v[i]-rate*a*dt)*decay;
          error=Math.max(error,(i===2?400:1)*(Math.abs(state.q[i]-target[i])+Math.abs(state.v[i])/rate))
        }
        if(error>.07&&plate.isConnected)id=requestAnimationFrame(tick);
        else{state.q=target.slice();state.v.fill(0)}
        paint();
        if(!id){const done=settled;settled=null;done?.()}
      }
      paint();
      return {state,stop(){cancelAnimationFrame(id);id=0;settled=null},to(t,speed,done){
        settled=done;
        target=t;rate=speed;
        if(reduced){state.q=t.slice();paint();settled=null;done?.();return}
        if(!id){last=performance.now();id=requestAnimationFrame(tick)}
      }}
    }
    const stageSize=()=>wideQuery.matches?Math.min(innerWidth*.60,innerHeight*.80,760):Math.min(innerWidth*1.04,innerHeight*.56,640);
    function home(n,size=stageSize()){
      const b=n.b.getBoundingClientRect();
      return [b.left+b.width/2-size/2,b.top+b.height/2-size*.51923,field.clientWidth*n.pos.w/100/size]
    }
    let returning;
    exhibition.onscroll=()=>{if(returning)reattach()};
    function reattach(){
      returning.plate.motor.to(home(returning.n,parseFloat(returning.plate.style.width)),24,returning.finish)
    }
    function lift(first){
      if(focus||editing)return;
      if(!first.photo.querySelector("img")&&!loading&&!inspector){folio(first.c);return}
      const interrupted=returning?.n===first?returning.plate.motor.state:null;
      returning?.finish();
      
      let lighting=false,index=nodes.indexOf(first),current=first,macro=false,drag=null,rotation,frame=0,F=null,opticalJob=0;
      focus=V("div","flight");const footer=V("div","focusbar",null,focus);
      returnScroll=exhibition.scrollTop;exhibition.style.overflow="hidden";field.classList.add("away");dock.style.visibility="hidden";field.inert=dock.inert=true;
      museumBack.textContent="‹ Collection";const oldBack=museumBack.onclick;
      let size=stageSize(),y=wideQuery.matches?(innerHeight+44-size*1.03846)/2:innerHeight*.43-size*.52,x=(innerWidth*(wideQuery.matches?.65:1)-size)/2;
      const plates=new Map();
      function locate(n,offset){
        let plate=plates.get(n);
        if(!plate){
          plate=n.photo.cloneNode(true);focus.prepend(plate);plates.set(n,plate);plate.style.width=size+"px";plate.motor=spring(plate,n,n===first?interrupted:{q:[x+offset,y,1],v:[0,0,0]});
          if(!n.photo.querySelector("img")){
            const watcher=new MutationObserver(()=>{plate.replaceChildren(...[...n.photo.childNodes].map(v=>v.cloneNode(true)));watcher.disconnect()});watcher.observe(n.photo,{childList:true});
          }
          plate.getBoundingClientRect()
        }
        plate.style.transition="opacity .28s";
        plate.motor.to([x+offset,y,1],drag?77:gravity?14:19);
        plate.style.opacity=n===current?1:.38;
      }
      function positionAll(dx=0){
        priority=current;
        const visible=new Set([current]);
        locate(current,dx);
        for(const side of [-1,1]){
          const n=nodes[index+side];if(!n)continue;visible.add(n);locate(n,dx+side*(innerWidth*.5+size*.36))
        }
        for(const [n,p] of plates)if(!visible.has(n)){p.motor.stop();p.remove();plates.delete(n)}
      }
      resizeEncounter=()=>{
        if(!focus)return;
        if(drag){
          if(live)rotation={yaw:drag.yaw,pitch:drag.pitch,light:drag.light,retries:0};
          const id=drag.id;drag=null;if(focus.hasPointerCapture(id))focus.releasePointerCapture(id);
        }
        const old=size;size=stageSize();
        x=(innerWidth*(wideQuery.matches?.65:1)-size)/2;y=wideQuery.matches?(innerHeight+44-size*1.03846)/2:innerHeight*.43-size*.52;
        for(const p of plates.values()){
          const {q,v}=p.motor.state;
          q[0]+=(old-size)/2;q[1]+=(old-size)*.51923;q[2]*=old/size;v[2]*=old/size;
          p.style.width=size+"px";
        }
        positionAll();if(live){layoutFrame();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
      };
      // 038 · Photographic frame: the 4:5 rectangle on screen IS the 1080×1350 export. Largest 4:5 rect in the
      // free stage (clear of masthead and instruments); the export copies exactly what lies inside it.
      const frameEl=V("div","capture-frame",null,focus),groundEl=V("div","capture-ground",null,focus);
      frameEl.hidden=groundEl.hidden=true;V("span","capture-format","4:5 · 1080 × 1350",frameEl);
      function layoutFrame(){
        if(!live){frameEl.hidden=groundEl.hidden=true;F=null;return}
        const fo=focus.getBoundingClientRect(),fr=footer.getBoundingClientRect(),side=fr.left>innerWidth*.4;
        const a=side?{l:fo.left+20,t:fo.top+14,r:fr.left-24,b:fo.bottom-18}:{l:12,t:fo.top+10,r:innerWidth-12,b:fr.top-24};
        const plate=plates.get(current),cx=E.clamp(x+size/2,a.l,a.r),cy=(a.t+a.b)/2;
        const hw=Math.max(60,Math.min(cx-a.l,a.r-cx,(a.b-a.t)/2.5));
        F={x:cx-hw,y:cy-1.25*hw,w:2*hw,h:2.5*hw};
        for(const el of [frameEl,groundEl])Object.assign(el.style,{left:F.x+"px",top:F.y+"px",width:F.w+"px",height:F.h+"px"}),el.hidden=false;
        const k=1080/F.w;groundEl.style.background=`radial-gradient(circle ${1200/k}px at ${238/k}px ${203/k}px,${rig==="spectral"?"#42668265":"#fffdf665"},transparent),${ground}`;
        if(plate&&!drag){y=cy-plate.offsetHeight/2;positionAll()}
      }
      function resetLive(){
        exposure=null;cancelAnimationFrame(frame);if(liveOwner===plates)liveOwner=null;live=macro=lighting=false;resumeJobs();
        plates.get(current)?.querySelector("canvas")?.remove();
        const im=plates.get(current)?.querySelector("img");if(im){im.hidden=false;im.style.transform=""}
        y=wideQuery.matches?(innerHeight+44-size*1.03846)/2:innerHeight*.43-size*.52;layoutFrame();if(focus)positionAll()
      }
      let exposure=null,shutter,requested=0;
      function arm(value){
        exposure=value;
        if(shutter)shutter.disabled=!value
      }
      function capture(){
        if(!live||drag||liveOwner!==plates||!exposure||!F||exposure.rotation!==rotation||exposure.macro!==macro){
          vaultNotice("Let the image settle, then capture again.");return
        }
        // Copy the completed frame only. No second WebGL render or changed pose.
        const canvas=document.createElement("canvas"),g=canvas.getContext("2d");
        canvas.width=1080;canvas.height=1350;
        g.fillStyle=ground;g.fillRect(0,0,1080,1350);
        const fill=g.createRadialGradient(238,203,0,238,203,1200);
        /* 038: fade to the same hue at zero alpha; "transparent" (black) greys the halo in non-premultiplied canvas gradients */fill.addColorStop(0,rig==="spectral"?"#42668265":"#fffdf665");fill.addColorStop(1,rig==="spectral"?"#42668200":"#fffdf600");
        g.fillStyle=fill;g.fillRect(0,0,1080,1350);
        const crop=document.createElement("canvas"),frame2d=crop.getContext("2d");
        crop.width=exposure.canvas.width;crop.height=exposure.canvas.height;
        frame2d.drawImage(exposure.canvas,0,0);
        if(macro){
          frame2d.translate(crop.width/2,crop.height/2);frame2d.scale(crop.width/2,crop.height/2);
          const fade=frame2d.createRadialGradient(0,0,.82,0,0,1);
          fade.addColorStop(0,"black");fade.addColorStop(1,"transparent");
          frame2d.globalCompositeOperation="destination-in";frame2d.fillStyle=fade;frame2d.fillRect(-1,-1,2,2)
        }
        // 038: the export is the on-screen 4:5 frame, scaled. Same centre, scale, rotation and macro magnification.
        const view=exposure.canvas,r0=view.getBoundingClientRect(),k=1080/F.w,mag=macro?1.43:1;
        const w=view.offsetWidth*mag*k,h=view.offsetHeight*mag*k;
        g.translate((r0.left+r0.width/2-F.x)*k,(r0.top+r0.height/2-F.y)*k);g.rotate(current.pos.r*Math.PI/180);
        g.drawImage(crop,-w/2,-h/2,w,h);
        const name=current.c.id+(macro?"-detail":"-portrait")+".png";
        canvas.toBlob(blob=>{
          if(!blob){vaultNotice("Image could not be saved.");return}
          download(blob,name,"image/png")
        },"image/png")
      }
      function draw(){
        if(!focus||!live||liveOwner!==plates||epoch!==catalogueEpoch)return;if(!inspector){if(loading)frame=requestAnimationFrame(draw);else{resetLive();caption();vaultNotice("3D unavailable")}return}
        const {c,opt}=current,s=c.demoldSnapshot??c.finalState??E.snapshot(c,c.released);
        const began=performance.now();
        const look={...opt,...rotation,focal:macro,qualityTarget:macro?832:(size>=700?1040:size>=590?960:780),displayWidth:size,presentationTiming:true,scale:opt.scale,exhibition:env,free:true,finishing:c.finishing??null,pouring:false,moving:!!drag,stir:0,lifting:0};const quality=inspector.update(c,s,look);
        if(!inspector.portraitReady(c)){
          if(++rotation.retries>60){resetLive();caption();vaultNotice("Inclusion unavailable");return}
          cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);return
        }
        const plate=plates.get(current),canvas=plate.querySelector("canvas")||V("canvas","",null,plate);
        canvas.style.transform=macro?"scale(1.43)":"";if(canvas.width!==oc.width||canvas.height!==oc.height){canvas.width=oc.width;canvas.height=oc.height}const st=globalThis.__capsuleRenderStats,t0=performance.now();canvas.getContext("2d",{willReadFrequently:true}).clearRect(0,0,canvas.width,canvas.height);canvas.getContext("2d").drawImage(oc,0,0);const t1=performance.now();/* 036: drag and refining frames are provisional (never armed for capture): skip the synchronous readback and CPU matte; a soft mask hides the near-ground exposure edge. Settled frames are matted exactly as before. */const provisional=(!!drag||!!quality?.refining)&&!macro;clearTimeout(opticalJob);const optical=!drag&&!quality?.refining&&opticalAlpha({...opt,env});/* 038: settled examination frames use the PHOTON 037 optical alpha (black/white exposures), the same transmission the approach portrait and Vault plate show, so a clear specimen keeps one appearance from plate to examination to file. The frame is shown at once; the two extra exposures run just after, and Capture arms only when they land. Moving frames never pay for them. */if(optical){const token=rotation,mag=macro;opticalJob=setTimeout(()=>{if(!focus||!live||liveOwner!==plates||rotation!==token||macro!==mag||drag)return;const o0=performance.now(),k=opticalPortrait(c,s,{...look,presentationTiming:false,moving:false}),g2=canvas.getContext("2d");g2.clearRect(0,0,canvas.width,canvas.height);g2.drawImage(k,0,0);canvas.style.maskImage=macro?"radial-gradient(ellipse closest-side,#000 82%,transparent 100%)":"";if(st){st.opticalMs=(st.opticalMs||0)+performance.now()-o0;st.optical=(st.optical||0)+1}arm({canvas,rotation,macro})},90)}else if(!macro&&!provisional)matte(canvas);if(st){st.copyMs=(st.copyMs||0)+t1-t0;st.matteMs=(st.matteMs||0)+performance.now()-t1;st.mattes=(st.mattes||0)+(macro||provisional||optical?0:1);st.provisional=(st.provisional||0)+(provisional?1:0)}canvas.style.maskImage=macro||provisional||optical?"radial-gradient(ellipse closest-side,#000 82%,transparent 100%)":"";const original=plate.querySelector("img");original.hidden=true;
        // 036: adaptive quality sees input-to-frame latency (queueing behind a busy GPU or compositor
        // included), not only CPU submit time, which is ~constant across devices.
        if(drag)inspector.feedback(Math.max(performance.now()-began,requested?performance.now()-requested:0));
        requested=0;
        if(quality?.refining){arm(null);frame=requestAnimationFrame(draw)}
        else if(optical)arm(null)
        else if(!drag)arm({canvas,rotation,macro});
      }
      function examine(detail){
        exposure=null;
        if(!current.photo.querySelector("img")){vaultNotice("Preparing portrait");return}
        if(!inspector&&!loading){vaultNotice("3D unavailable");return}
        if(!live)rotation={retries:0,light:current.opt.light,yaw:current.opt.yaw,pitch:current.opt.pitch};
        liveOwner=plates;live=true;macro=detail;caption();const img=plates.get(current).querySelector("img");
        if(img)img.style.transform=macro?"scale(1.84)":"";
        cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
      }
      function caption(){
        footer.replaceChildren();footer.style.background=macro?"var(--paper)":"none";V("span","vault-kicker",String(index+1).padStart(2,"0")+"   /   "+String(nodes.length).padStart(2,"0"),footer);
        V("h2","",labelOf(current),footer);
        if(current.m.note)V("p","",current.m.note,footer);
        const actions=V("div","curation-row encounter-instruments",null,footer);
        actions.setAttribute("aria-label",live?"Examination instruments":"Object actions");
        if(live){
          const rotate=vbutton("Rotate",()=>{lighting=false;caption()},actions);rotate.setAttribute("aria-pressed",String(!lighting));rotate.setAttribute("aria-label","Rotate object");
          const light=vbutton("Light",()=>{lighting=true;caption()},actions);light.setAttribute("aria-pressed",String(lighting));light.setAttribute("aria-label","Move light");
          const magnify=vbutton("Macro",()=>examine(!macro),actions);magnify.setAttribute("aria-pressed",String(macro));
          V("small","vault-kicker gesture-guidance",lighting?"Drag to move light":"Drag to rotate",footer);
          const commit=V("div","curation-row encounter-commit",null,footer);
          vbutton("Browse",()=>{resetLive();caption()},commit);
          shutter=vbutton("Capture",capture,commit);shutter.classList.add("command-primary");shutter.disabled=!exposure;
        }else{
          vbutton("Rotate",()=>examine(false),actions);
          vbutton("Macro",()=>examine(true),actions);
          vbutton("Folio",()=>{leave(true);folio(current.c)},actions);
          const navigation=V("div","curation-row encounter-navigation",null,footer);
          const prev=vbutton("‹ Previous",()=>step(-1),navigation);prev.setAttribute("aria-label","Previous");prev.disabled=!index;
          const next=vbutton("Next ›",()=>step(1),navigation);next.setAttribute("aria-label","Next");next.disabled=index>=nodes.length-1;
        }
        focus.classList.toggle("examining",live);requestAnimationFrame(layoutFrame)
      }
      function step(d){
        if(d)current.b.classList.remove("lifted");index=E.clamp(index+d,0,nodes.length-1);current=nodes[index];current.b.classList.add("lifted");positionAll();caption()
      }
      function leave(immediate=false){
        if(!focus)return;
        drag=null;resetLive();const layer=focus;
        layer.onlostpointercapture=layer.onpointerdown=layer.onpointermove=layer.onpointerup=layer.onpointercancel=null;
        focus=null;resizeEncounter=null;museumBack.onclick=oldBack;museumBack.textContent=returnLabel();
        exhibition.style.overflow="";dock.style.visibility="";field.inert=dock.inert=false;field.classList.remove("away");
        const rect=current.b.getBoundingClientRect();if(rect.left<0||rect.right>innerWidth||rect.top>innerHeight-90||rect.bottom<65)current.b.scrollIntoView({block:"center",behavior:"instant"});
        for(const [n,p] of plates)if(n!==current){p.motor.stop();p.remove()}
        footer.remove();layer.style.pointerEvents="none";
        const plate=plates.get(current);
        const finish=()=>{
          if(returning?.plate!==plate)return;returning=null;plate.motor.stop();layer.remove();
          if(!focus||current!==priority){
            current.b.style.transition="none";current.b.classList.remove("lifted");
            requestAnimationFrame(()=>current.b.style.transition="")
          }
        };
        returning={n:current,plate,finish};if(immediate)finish();else plate.motor.to(home(current,parseFloat(plate.style.width)),24,finish)
      }
      museumBack.onclick=()=>leave();
      focus.onpointerdown=e=>{
        if(footer.contains(e.target)||drag||!e.isPrimary)return;
        focus.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,last:e.clientX,v:0,...rotation}
      };
      focus.onpointermove=e=>{
        if(e.pointerId!==drag?.id)return;
        const dx=e.clientX-drag.x;
        drag.v=(e.clientX-drag.last)/Math.max(1,e.timeStamp-drag.t);drag.last=e.clientX;drag.t=e.timeStamp;
        if(live){arm(null);rotation=lighting?{...rotation,light:drag.light+dx*.64-(e.clientY-drag.y)*.24}:{...rotation,yaw:drag.yaw+dx*.011,pitch:drag.pitch+(e.clientY-drag.y)*.011};requested||=e.timeStamp||performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
        else positionAll(dx*(dx>0&&!index||dx<0&&index===nodes.length-1?.21:1))
      };
      focus.onpointerup=focus.onpointercancel=focus.onlostpointercapture=e=>{
        if(e.pointerId!==drag?.id)return;
        if(live&&e.type!=="pointerup")rotation={yaw:drag.yaw,pitch:drag.pitch,light:drag.light,retries:0};const dx=e.clientX-drag.x,dy=e.clientY-drag.y,v=e.timeStamp-drag.t<90?drag.v:0;drag=null;
        if(live){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);return}
        step(e.type!=="pointerup"||Math.abs(dx)<Math.max(12,Math.abs(dy)*1.2)||Math.abs(dx+v*85)<(wideQuery.matches?Math.min(size*.25,140):innerWidth*.21)?0:-Math.sign(dx+v*85))
      };
      step(0)
    }
    render();if(restore)exhibition.scrollTop=returnScroll;
    function onViewport(){
      if(epoch!==catalogueEpoch){window.removeEventListener("resize",onViewport);resumeJobs();return}
      if(wasWide!==wideQuery.matches&&!editing){
        nodes.forEach(n=>{if(!draft.positions[n.k])n.pos=defaultPosition(entries.indexOf(entries.find(e=>e.k===n.k)))});
      }
      wasWide=wideQuery.matches;nodes.forEach(place);height();
      if(resizeEncounter)resizeEncounter();if(returning)reattach()
    }
    window.addEventListener("resize",onViewport);
    const resize=new ResizeObserver(()=>{if(epoch!==catalogueEpoch){resize.disconnect();window.removeEventListener("resize",onViewport);resumeJobs();return}nodes.forEach(place);height();architecture();if(returning)reattach()});resize.observe(field);
    disposeField=()=>{
      resize.disconnect();window.removeEventListener("resize",onViewport);exhibition.removeEventListener("scroll",onArchScroll);clearTimeout(arch.timer);cancelAnimationFrame(arch.raf)
      returning?.finish();resumeJobs()
      exhibition.onpointerdown=exhibition.onpointerup=exhibition.onpointercancel=null
      exhibition.removeEventListener("click",exhibition.guard,true)
    }
    const distance=n=>{const b=n.b.getBoundingClientRect();return n===priority?-3:focus&&Math.abs(nodes.indexOf(n)-nodes.indexOf(priority))===1?-2:n.b.hidden?Infinity:Math.max(0,b.top-innerHeight,-b.bottom)};
    void (async()=>{while(epoch===catalogueEpoch&&vaultIsOpen()){
      if(!jobs.length||live){
        await new Promise(resolve=>{wake=resolve});
        continue
      }
      jobs.sort((a,b)=>distance(a)-distance(b));const n=jobs.shift();
      await portraitFor(n.c,n.k,n.photo,epoch,n.opt,true);await new Promise(r=>requestAnimationFrame(r))
    }
  })();
  }
  async function catalogue({restore=false}={}){
    if(restore&&exhibition.dataset.vault==="Catalogue")returnScroll=exhibition.scrollTop;const epoch=vaultPanel("Catalogue");
    const intro=V("div","museum-intro",null),heading=V("div","",null,intro);
    V("p","vault-kicker",independent?"PRIVATE COLLECTION / 019":"OBJECTS IN COMPANY",heading);
    V("h1","vault-heading",direction==="A"?"Objects of affection":direction==="B"?"One at a time":independent?"Private exhibition":exhibitions.active,heading);
    if(independent){const switches=V("nav","museum-switch",null,intro);switches.setAttribute("aria-label","Exhibition studies");
    for(const d of directions){const b=vbutton(d,()=>{direction=d;arranging=false;catalogue()},switches);b.setAttribute("aria-pressed",String(d===direction));b.setAttribute("aria-label",({A:"Editorial field",B:"Objects in motion",C:"Private exhibition"})[d])}}
    const released=casts.filter(c=>c.released),activeCasts=casts.filter(c=>!c.released);
    let entries;
    try{
      entries=await Promise.all(released.map(async c=>{const k=await vaultKey(c);return {c,k,m:readCurate(k)}}));
      if(epoch!==catalogueEpoch)return
    }catch{vaultNotice("Record fingerprint unavailable; no records changed.");return}
    if(!independent){
      if(blocked)vaultNotice("Storage needs recovery. Edits are disabled.");intro.remove();encounterFromLive=false;encounterEntries=[];soloMacro=false;soloPose=0;
      return collectionField(entries,epoch,restore,activeCasts)
    }
    const tools=V("div","museum-tools",null);
    const filter=V("details","",null,tools);V("summary","","Collection · "+(vaultFilter==="All objects"?released.length:vaultFilter),filter);const filters=V("div","",null,filter);
    const choices=["All objects","Favorites",...new Set(entries.flatMap(e=>e.m.collections).map(n=>"Collection: "+n))];
    if(!choices.includes(vaultFilter))vaultFilter="All objects";
    for(const name of choices){const n=vbutton(name,()=>{vaultFilter=name;soloIndex=0;catalogue()},filters);n.setAttribute("aria-pressed",String(name===vaultFilter))}
    if(vaultStudy){V("span","vault-kicker","Specimen study",tools);if(!independent)vbutton("Export specimen archive",()=>exportCollection(),tools);}
    else{const archive=V("details","",null,tools);V("summary","","Preservation",archive);const nav=V("div","",null,archive);vbutton("Export collection",()=>exportCollection(),nav);vbutton("Import collection",()=>archiveFile.click(),nav);vbutton("Recover pressing",()=>$("importRecord").click(),nav)}
    if(direction==="C"){
      if(!independent){const menu=V("details","",null,tools);V("summary","","Exhibitions",menu);const list=V("div","",null,menu);for(const name of Object.keys(exhibitions.layouts)){const b=vbutton(name,()=>chooseExhibition(name),list);b.setAttribute("aria-pressed",String(name===exhibitions.active))}vbutton("Save as new exhibition",newExhibition,list);}
      vbutton(cabinetDark?"Porcelain light":"Conservation light",()=>{if(independent){cabinetDark=!cabinetDark;catalogue()}else if(updateExhibition({dark:!cabinetDark}))catalogue()},tools);
      const ar=vbutton(arranging?"Finish arrangement":"Arrange",()=>{arranging=!arranging;catalogue()},tools);ar.setAttribute("aria-pressed",String(arranging));
    }
    const visible=entries.filter(({m})=>vaultFilter==="All objects"||(vaultFilter==="Favorites"?m.favorite:m.collections.includes(vaultFilter.slice(12))));
    if(!visible.length){const e=V("div","vault-empty",null);V("h2","object-name","Room for something meaningful.",e);V("p","vault-copy","What you make becomes part of this collection.",e)}
    const jobs=[];
    let swipeUntil=0;
    function piece(entry,parent,cls,opt,onSelect){
      const {c,k,m}=entry;
      let photo;
      const p=vbutton("",()=>{if(performance.now()<swipeUntil)return;if(onSelect)onSelect(p);else openObject(c,opt,photo)},parent);p.className=cls;
      p.setAttribute("aria-label","Examine "+(m.name||c.title));
      photo=V("div","vault-photo",null,p);V("small","","Preparing portrait",photo);
      const copy=V("div","object-copy",null,p);V("h2","object-name",m.name||c.title,copy);if(m.note)V("p","object-note",m.note,copy);
      jobs.push({c,k,photo,opt});return p;
    }
    if(direction==="A"){
      const field=V("div","editorial-field",null);
      visible.forEach((e,i)=>piece(e,field,"editorial-piece",shot("porcelain",i%3)));
    }else if(direction==="B"&&visible.length){
      soloIndex=(soloIndex+visible.length)%visible.length;
      const stage=V("div","solo-stage",null),entry=visible[soloIndex],opt=shot("porcelain",soloPose,soloMacro);
      const p=piece(entry,stage,"solo-object",opt);
      if(!reduced&&p.animate)p.animate([{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:360,easing:"ease-out"});
      function step(n){soloIndex=(soloIndex+n+visible.length)%visible.length;soloPose=0;soloMacro=false;catalogue()}
      let start=null;stage.addEventListener("pointerdown",e=>{start={x:e.clientX,y:e.clientY}});stage.addEventListener("pointercancel",()=>start=null);stage.addEventListener("pointerup",e=>{if(start&&Math.abs(e.clientX-start.x)>45&&Math.abs(e.clientX-start.x)>Math.abs(e.clientY-start.y)*1.3){swipeUntil=performance.now()+500;step(e.clientX<start.x?1:-1)}start=null});
      const rail=V("div","solo-rail",null);
      vbutton("‹ Previous",()=>step(-1),rail);V("span","solo-index",String(soloIndex+1).padStart(2,"0")+" / "+String(visible.length).padStart(2,"0"),rail);vbutton("Next ›",()=>step(1),rail);
      const actions=V("div","solo-rail",null);vbutton("Another angle",()=>{soloPose=(soloPose+1)%3;catalogue()},actions);vbutton(soloMacro?"Whole object":"Macro",()=>{soloMacro=!soloMacro;catalogue()},actions);
    }else if(direction==="C"&&visible.length){
      const cabinet=V("div","cabinet",null),nodes=new Map(),env=cabinetDark?"conservation":"porcelain";
      if(!visible.some(e=>e.k===arrangeKey))arrangeKey=visible[0].k;
      let shelf;visible.forEach((e,i)=>{if(i%2===0)shelf=V("div","cabinet-shelf",null,cabinet);const pos=position(e.k,i%2),p=piece(e,shelf,"cabinet-object",shot(env,pos.pose),arranging?()=>{arrangeKey=e.k;catalogue()}:independent?null:()=>{soloPose=pos.pose;soloMacro=false;enterEncounter(visible,i,p.querySelector(".vault-photo"))});p.style.setProperty("--x",pos.x+"%");p.style.setProperty("--y",pos.y+"%");p.style.setProperty("--w",pos.w+"%");p.style.setProperty("--z",String(i%2+1));if(arranging)p.setAttribute("aria-pressed",String(e.k===arrangeKey));nodes.set(e.k,p)});
      if(arranging){
        const i=visible.findIndex(e=>e.k===arrangeKey),entry=visible[i],pos=position(entry.k,i%2),controls=V("div","arrangement",null),p=nodes.get(entry.k);
        fields.insertBefore(controls,cabinet);V("span","vault-kicker","Arrange · "+(entry.m.name||entry.c.title),controls);
        for(const [key,title,min,max] of [["x","Across",20,80],["y","Height",32,68],["w","Scale",24,76]]){const l=V("label","",title,controls),input=V("input","",null,l);input.type="range";input.min=min;input.max=max;input.value=pos[key];input.oninput=()=>{pos[key]=Number(input.value);p.style.setProperty("--"+key,pos[key]+"%")};input.onchange=()=>savePosition(entry.k,{...pos})}
        vbutton("Rotate portrait",()=>{pos.pose=(pos.pose+1)%3;if(savePosition(entry.k,pos))catalogue()},controls);
        vbutton("Examine",()=>{if(independent)openObject(entry.c,shot(env,pos.pose),p.querySelector(".vault-photo"));else{soloPose=pos.pose;soloMacro=false;enterEncounter(visible,i,p.querySelector(".vault-photo"))}},controls);
      }
    }
    if(activeCasts.length){const section=V("section","vault-section",null);V("h2","","In the chamber",section);for(const c of activeCasts)vbutton(c.title+" · "+remaining(c),()=>openObject(c),section)}
    if(restore)exhibition.scrollTop=returnScroll;
    while(jobs.length){if(epoch!==catalogueEpoch||!vaultIsOpen())break;const distance=j=>{const r=j.photo.getBoundingClientRect();return Math.max(0,r.top-innerHeight,-r.bottom)};jobs.sort((a,b)=>distance(a)-distance(b));const {c,k,photo,opt}=jobs.shift();await portraitFor(c,k,photo,epoch,opt);await new Promise(r=>requestAnimationFrame(r));}
  }
  async function folio(c){
    const epoch=vaultPanel("Folio");
    const k=await vaultKey(c);if(epoch!==catalogueEpoch)return;
    const m=readCurate(k),plate=V("div","vault-photo",null);plate.style.maxWidth="480px";
    V("small","","Preparing object portrait",plate);
    V("h1","vault-heading",m.name||c.title);V("p","vault-kicker",c.id);
    const nav=V("div","vault-links",null);
    if(independent)vbutton("Collection",returnCollection,nav);vbutton("Open in studio",()=>{encounterFromLive=!independent&&encounterEntries.some(e=>e.c.id===c.id);if(encounterFromLive)encounterIndex=encounterEntries.findIndex(e=>e.c.id===c.id);openObject(c,shot(cabinetDark?"conservation":"porcelain"))},nav);
    if(m.note)V("p","vault-copy",m.note);const personalSection=V("details","vault-section",null);V("summary","","Personal notes",personalSection);
    function field(label,value,multi=false){const l=V("label","vault-field",label,personalSection);const n=V(multi?"textarea":"input","",null,l);if(!multi)n.type="text";n.value=value;n.maxLength=multi?4000:100;return n}
    const name=field("Name",m.name),note=field("Personal note",m.note,true),collections=field("Collections · separated by commas",m.collections.join(", "));collections.maxLength=730;
    const l=V("label","vault-field"," Favorite ",personalSection),fav=V("input","",null,l);fav.type="checkbox";fav.checked=m.favorite;
    vbutton("Keep personal details",()=>{
      try{const v={name:name.value.trim(),note:note.value,favorite:fav.checked,collections:collections.value.split(",").map(x=>x.trim()).filter(Boolean)};if(keepCurate(k,v))vaultNotice("Personal details preserved. Manufacturing record unchanged.");else vaultNotice("Not saved. Storage unavailable.");}
      catch(e){vaultNotice(e.message)}
    },personalSection);
    const family=casts.filter(o=>o.released&&o!==c&&(o.id===c.finishParent||o.finishParent===c.id||(c.finishParent&&o.finishParent===c.finishParent)));
    if(family.length){
      const relatives=V("div","vault-links",null);
      for(const o of family)vbutton((o.id===c.finishParent?"Original":o.finishParent===c.id?"Finish":"Related finish")+" · "+o.title,()=>folio(o),relatives)
    }
    const p=V("details","vault-section",null);V("summary","","Materials & lineage",p);
    const item=(n,v)=>{if(v!=null&&v!=="")V("div","vault-event",n+" — "+v,p)};
    item("Manufacturing title",c.title);item("Vessel",[c.mold,c.profile].filter(Boolean).join(" / "));item("Material",c.material);item("Pigment",c.pigment);
    if(c.alchemy){const f=formula(c.alchemy);if(f)item("Recorded formulation",names.filter((_,i)=>f[i]>0).join(" + "))}
    item("Density",c.density);item("Shimmer",c.sparkle);item("Air",c.bubbles);
    item("Sealed",new Date(c.started).toLocaleString());item("Released",new Date(c.released).toLocaleString());item("Recorded recipe version",c.version);
    if(c.layers)for(const [i,l] of c.layers.entries())item("Pour "+(i+1),l.pigment+" · "+Math.round(l.end*100)+"% cumulative fill"+(l.pouredAt?" · "+new Date(l.pouredAt).toLocaleString():""));
    for(const [i,o] of c.objects.entries())item("Inclusion "+(i+1),label(o));
    if(c.cureRecipe){item("Curing ambient",c.cureRecipe.ambient+"°C");item("Curing depth",c.cureRecipe.depthMm+" mm")}
    if(c.finishing){item("Finishing",c.finishing.ops.map(o=>o.tool).join(", ")||"No surface strokes recorded");item("Finding",c.finishing.hardware);if(c.finishCreated)item("Variant created",new Date(c.finishCreated).toLocaleString())}
    if(c.finishParent){const parent=casts.find(x=>x.id===c.finishParent);item("Recorded parent",c.finishParent+(parent?"":" · not in this collection"));}
    
    const actions=V("div","vault-links",null);
    if(!vaultStudy)vbutton("Begin from this recipe",()=>reuseRecipe(c),actions);
    vbutton("Export original JSON",()=>download(JSON.stringify(c,null,2),c.id+".json","application/json"),actions);
    await portraitFor(c,k,plate,epoch,shot("porcelain",1,true));
  }
  function reuseRecipe(c){
    if(study||finishStudy||vaultStudy||viewBusy())return;
    if(!confirm("Replace the current unsealed draft with a new independent recipe? The original artifact stays unchanged."))return;
    const next=newDraft();
    for(const key of ["mold","profile","customShape","material","pigment","density","sparkle","bubbles","stir","objects","duration","seed","fill","layers","alchemy"])if(c[key]!==undefined)next[key]=clone(c[key]);
    const now=Date.now(),times=[...(next.layers||[]).map(l=>l.pouredAt),...(next.alchemy?.events||[]).map(e=>e.at)].filter(Number.isFinite);
    const delta=now-(times.length?Math.max(...times):now);
    for(const l of next.layers||[])if(Number.isFinite(l.pouredAt))l.pouredAt+=delta;
    for(const e of next.alchemy?.events||[])if(Number.isFinite(e.at))e.at+=delta;
    next.title="Study after "+c.title.slice(0,60);
    if(!save(casts,next)){vaultNotice("Recipe not opened; storage unavailable.");return}
    drafts=next;inlay=false;active=0;recipe=null;tab("bench");msg("Independent draft opened · Original preserved");
  }
  const archiveFile=document.createElement("input");archiveFile.type="file";archiveFile.accept=".json,application/json";archiveFile.hidden=true;document.body.append(archiveFile);
  const validationOptions=()=>({molds,validShape:MoldAtelier.validShape,getSupply:id=>SupplyLibrary.get(id),parseModel:b=>parseMeshGLB(decode64(b))});
  async function exportCollection(){
    try{
      const records=casts.filter(c=>c.released).map(clone),curation=Object.create(null);
      for(const c of records){const k=await vaultKey(c);curation[k]=readCurate(k)}
      const portable=independent?null:checkedExhibitions(exhibitions,new Set(Object.keys(curation)));
      download(JSON.stringify({format:"CAPSULE_COLLECTION",version:independent?1:2,records,curation,...(portable?{exhibitions:portable}:{})},null,2),"capsule-collection.json","application/json");
      vaultNotice("Released collection exported. Active chamber and draft are not included.");
    }catch(e){vaultNotice("Export failed: "+e.message)}
  }
  archiveFile.onchange=async()=>{
    try{
      const f=archiveFile.files[0];if(!f)return;
      if(study||finishStudy||vaultStudy)throw Error("Collection import is unavailable in a disposable study");
      const importEpoch=catalogueEpoch,baseCasts=casts,baseDraft=drafts,baseMetadata=vaultMeta,baseRecordText=localStorage.getItem(KEY),baseMetaText=localStorage.getItem(vaultMetaKey),baseDisplayText=localStorage.getItem(displayKey),baseExhibitions=exhibitions;
      if(f.size>120000000)throw Error("Archive too large");
      const a=JSON.parse(await f.text());
      if(a?.format!=="CAPSULE_COLLECTION"||![1,2].includes(a.version)||!Array.isArray(a.records)||a.records.length>30||!a.curation||typeof a.curation!=="object"||Array.isArray(a.curation))throw Error("Unsupported archive");
      const records=new Map(casts.map(c=>[c.id,c])),nextMeta=Object.assign(Object.create(null),vaultMeta),seen=new Set();
      let added=0,duplicate=0;const archiveKeys=new Set();
      for(const raw of a.records){
        const c=validateRecord(raw,validationOptions());
        if(seen.has(c.id))throw Error("Duplicate identity inside archive");
        seen.add(c.id);
        const existing=records.get(c.id);
        if(existing){if(!existing.released||await vaultKey(existing)!==await vaultKey(c))throw Error("Conflicting identity "+c.id);duplicate++;}
        else{records.set(c.id,c);added++}
        const k=await vaultKey(c);archiveKeys.add(k);if(Object.hasOwn(a.curation,k)){const v=curate(a.curation[k]);if(!Object.hasOwn(nextMeta,k))nextMeta[k]=v;}
      }
      if(records.size>30)throw Error("Inherited local collection capacity exceeded");
      if(Object.keys(a.curation).some(k=>!archiveKeys.has(k)))throw Error("Unknown curatorial identity");const next=[...records.values()];let nextExhibitions=exhibitions;
      if(a.version===2&&!independent){const incoming=checkedExhibitions(a.exhibitions,archiveKeys),layouts=!casts.length&&!baseDisplayText&&!localStorage.getItem(KEY+".exhibition.020")&&!localStorage.getItem(legacyDisplayKey)?{}:{...exhibitions.layouts};let active=exhibitions.active;for(const [name,l] of Object.entries(incoming.layouts)){let n=name,idx=2;while(Object.hasOwn(layouts,n)&&JSON.stringify(layouts[n])!==JSON.stringify(l)){n=name.slice(0,65)+" ("+idx+++ ")";}layouts[n]=l;if(name===incoming.active&&casts.length===0)active=n;}nextExhibitions=checkedExhibitions({active,layouts});}
      if(importEpoch!==catalogueEpoch||!vaultIsOpen()||casts!==baseCasts||drafts!==baseDraft||vaultMeta!==baseMetadata||localStorage.getItem(KEY)!==baseRecordText||localStorage.getItem(vaultMetaKey)!==baseMetaText||localStorage.getItem(displayKey)!==baseDisplayText||exhibitions!==baseExhibitions)throw Error("Collection changed during validation; reopen and retry");
      if(!confirm("Import "+added+" new objects and preserve "+duplicate+" existing records? Existing curatorial details take precedence."))return;
      // Persist metadata first. If the manufacturing commit fails, restore the prior metadata.
      const previous=localStorage.getItem(vaultMetaKey);
      const restoreKey=(key,value)=>{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)};
      if(blocked)throw Error("Interrupted import needs recovery");const transaction=crypto.randomUUID();localStorage.setItem(journal,JSON.stringify({transaction,meta:previous,display:baseDisplayText,keys:next.filter(c=>!casts.some(old=>old.id===c.id)).map(c=>c.id)}));try{localStorage.setItem(vaultMetaKey,JSON.stringify(nextMeta));if(!independent&&a.version===2)localStorage.setItem(displayKey,JSON.stringify(nextExhibitions));localStorage.setItem(KEY,JSON.stringify({...JSON.parse(baseRecordText||"{}"),version:1,casts:next,draft:baseDraft,vaultTransaction:transaction}));}catch(e){try{restoreKey(vaultMetaKey,previous);restoreKey(displayKey,baseDisplayText);localStorage.removeItem(journal)}catch{blocked=true}throw e}localStorage.removeItem(journal);
      casts=next;vaultMeta=nextMeta;if(!independent)useExhibitions(nextExhibitions);await catalogue();vaultNotice("Imported "+added+" · "+duplicate+" exact duplicates preserved");
    }catch(e){vaultNotice("Import rejected: "+e.message)}
    finally{archiveFile.value=""}
  };
  const objectActions=document.createElement("div");objectActions.setAttribute("role","group");objectActions.setAttribute("aria-label","Specimen actions");
  objectActions.id="objectActions";
  $("finishStart").before(objectActions);objectActions.append($("finishStart"));
  const folioButton=document.createElement("button");folioButton.id="vaultFolio";folioButton.textContent="Folio";folioButton.hidden=true;
  objectActions.append(folioButton);folioButton.onclick=()=>{const c=currentCast();if(c?.released&&!finishActive)folio(c).catch(e=>msg(e.message))};
  const lightButton=document.createElement("button");lightButton.id="vaultLight";lightButton.textContent="Light";lightButton.hidden=true;objectActions.append(lightButton);
  lightButton.onclick=()=>{if(viewBusy())return;angle=angle===0?35:angle===35?-35:0;lightButton.textContent=angle===0?"Light":"Light "+angle+"°";queue()};
  $("archive").onclick=()=>{
    if(study||finishStudy){location.assign(location.pathname);return}
    if(viewBusy())return;
    if(finishActive&&!equivalent(finishDraft,currentCast().finishing||blankFinish())&&!confirm("Leave uncommitted finishing changes?"))return;
    if(finishActive){finishActive=false;finishDraft=null;finishTool=null;finishUI();queue()}
    encounterFromLive=false;
    catalogue().catch(e=>vaultNotice(e.message));
  };
  // A touch drag can consume Safari's next compatibility click.
  const openVault=$("archive").onclick
  $("archive").onpointerup=e=>{if(e.pointerType==="touch"&&e.isPrimary)openVault()}
  $("archive").onclick=e=>{if(!vaultIsOpen()&&(!e.detail||e.pointerType!=="touch"&&!e.sourceCapabilities?.firesTouchEvents))openVault()}
  const SUPPLY_KEY="capsule.press.personal-supplies.v1";
  let personal=[];try{let v=JSON.parse(localStorage.getItem(SUPPLY_KEY)||"[]");if(Array.isArray(v))personal=v.slice(0,12)}catch{}
  function keepSupply(asset){let key=asset.kind==="model"?asset.glb:asset.src;let next=[asset,...personal.filter(x=>(x.kind==="model"?x.glb:x.src)!==key)].slice(0,12);try{localStorage.setItem(SUPPLY_KEY,JSON.stringify(next));personal=next;return true}catch{msg("Supply cabinet storage full; inclusion remains available in current draft.");return false}}
  function openSupplies(){
    if(view!=="bench")return;
    edit("Supply cabinet");
    const intro=document.createElement("p");intro.textContent="Choose an ingredient. Place, pinch and rotate it in the mold.";fields.append(intro);
    const tools=document.createElement("div");tools.className="supply-tools";
    for(const [title,id] of [["Add image","photo"],["Import GLB","modelFile"]]){const b=document.createElement("button");b.textContent=title;b.onclick=()=>$(id).click();tools.append(b)}fields.append(tools);
    function section(name,assets,personalGroup=false){if(!assets.length)return;const title=document.createElement("small");title.className="supply-heading";title.textContent=name;fields.append(title);const grid=document.createElement("div");grid.className="supply-grid";for(const asset of assets){const b=document.createElement("button"),v=document.createElement("span");b.className="supply-tile";v.textContent=asset.name;
        if(asset.kind==="image"){const im=document.createElement("img");im.src=asset.src;im.alt="";b.append(im)}
        else{const cv=document.createElement("canvas");cv.width=120;cv.height=84;try{drawSupplyThumb(cv,asset)}catch{cv.hidden=true}b.append(cv)}
        b.append(v);b.onclick=()=>{if(drafts.objects.length>=8){msg("Eight inclusions per casting.");return}if(personalGroup)add(asset.kind,asset);else add("supply",{assetId:asset.id,assetVersion:1});sheet.close()};grid.append(b)}
      fields.append(grid)}
    formulas();section("Personal supplies",personal,true);
    for(const group of ["Hardware","Jewels","Fragments","Botanicals","Miniatures"])section(group,SupplyLibrary.assets.filter(a=>a.group===group));
    if(personal.length)button("Manage personal supplies",()=>{edit("Personal supplies");personal.forEach((a,i)=>button("Remove · "+a.name,()=>{if(!confirm("Remove supply? Existing pressings will retain their embedded copy."))return;let next=personal.filter((_,j)=>i!==j);try{localStorage.setItem(SUPPLY_KEY,JSON.stringify(next));personal=next;openSupplies()}catch{msg("Storage unavailable")}},true));button("Back to supplies",openSupplies,true)},true)
  }
  function drawSupplyThumb(cv,a){
    let parts,dim;if(a.kind==="model"){let m=parseMeshGLB(decode64(a.glb));parts=m.parts;dim=1}else{parts=a.parts;dim=Math.max(...a.dimensionsMm)/1000}
    let g=cv.getContext("2d"),tri=[],cs=Math.cos(.45),sn=Math.sin(.45),ct=Math.cos(-.25),st=Math.sin(-.25),scale=61/dim;
    g.clearRect(0,0,cv.width,cv.height);
    for(const m of parts){let col=(typeof m.material==="string"?SupplyLibrary.mat[m.material]:m.material).baseColorFactor,pts=[];for(let i=0;i<m.p.length;i+=3){let [x,y,z]=m.p.slice(i,i+3),q=x*cs+z*sn,w=z*cs-x*sn;pts.push([q,y*ct-w*st,y*st+w*ct])}for(let i=0;i<m.i.length;i+=3){let p=m.i.slice(i,i+3).map(k=>pts[k]),a=p[1].map((x,j)=>x-p[0][j]),b=p[2].map((x,j)=>x-p[0][j]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n)||1,light=.42+.58*Math.abs((n[0]*-.3+n[1]*.5+n[2]*.8)/l);tri.push({p,z:(p[0][2]+p[1][2]+p[2][2])/3,col:"rgb("+col.slice(0,3).map(x=>Math.round(Math.pow(x,.55)*light*255)).join(",")+")"})}}
    tri.sort((a,b)=>a.z-b.z);for(const t of tri){g.beginPath();t.p.forEach((p,i)=>{let x=cv.width/2+p[0]*scale,y=cv.height/2-p[1]*scale;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fillStyle=t.col;g.fill()}
  }
  $("supplies").onclick=openSupplies;
  $("image").onclick = () => $("photo").click();
  $("modelFile").onchange=async e=>{let file=e.target.files[0];try{if(!file)return;if(file.size>384*1024)throw Error("GLB exceeds 384 KiB");const buf=await file.arrayBuffer(),m=parseMeshGLB(buf),asset={kind:"model",name:file.name.slice(0,100),glb:encode64(buf)};if(drafts.objects.length>=8)throw Error("Eight inclusions per casting");const kept=keepSupply(asset);add("model",asset);sheet.close();if(kept)msg(m.triangles+" triangles · saved as a personal miniature")}catch(err){msg("GLB: "+err.message);const note=document.createElement("p");note.textContent=err.message;fields.prepend(note)}finally{e.target.value=""}};
  $("photo").onchange = (e) => {
    photoInput(e.target.files[0]).then(()=>sheet.close());
    e.target.value = "";
  };

  $("fresh").onclick = () => {
    if(finishStudy||!confirm("Replace the current draft with a new cast? Preserved objects stay in the collection."))return;
    const fresh=newDraft()
    if(!save(casts,fresh))return
    inlay=false;active=0;recipe=null;drafts=fresh;
    tab("bench");
  };
  $("remove").onclick = () => {
    if(finishStudy)return;
    if (!confirm("Delete this local pressing?")) return;
    const next = casts.filter((c) => c.id !== current);
    if (save(next)) {
      casts = next;
      tab("bench");
    }
  };
  $("json").onclick = () =>
    !finishStudy&&download(
      JSON.stringify(currentCast(), null, 2),
      current + ".json",
      "application/json",
    );
  $("png").onclick = () => {
    if (!inspector || !currentCast().renderer) {
      exportImage();
      return;
    }
    demold=0;oc.dataset.photo="yes";render();delete oc.dataset.photo;queue()
    const id = current;
    oc.toBlob(
      (b) =>
        b ? download(b, id + ".png", "image/png") : msg("Photograph failed"),
      "image/png",
    );
  };
  $("lift").onclick = () => {
    active=null;recipe=null;inspect = !inspect;
    home();
    sync();
  };
  const moldKey="capsule.press.molds.v1";
  let savedMolds=[];try{let v=JSON.parse(localStorage.getItem(moldKey)||"[]");if(Array.isArray(v))savedMolds=v.filter(x=>MoldAtelier.validShape(x.radii)&&typeof x.name==="string").slice(0,8)}catch{}
  function chooseMold(m,shape){if(animating)return;
    if((drafts.objects.length||drafts.alchemy?.events?.length)&&(drafts.mold!==m||shape)&&!confirm("Change the mold around this mix? Check the placement of inclusions and deposits before sealing."))return;
    drafts.mold=m;drafts.customShape=m==="Custom"?[...(shape||drafts.customShape||MoldAtelier.radii("Custom"))]:undefined;inspect=false;home();change()}
  function drawMoldIcon(cv,m,r){let g=cv.getContext("2d"),w=cv.width,h=cv.height;g.clearRect(0,0,w,h);g.save();g.translate(w/2,h/2);g.scale(1,-1);g.beginPath();
    if(m==="Tag"||m==="Card"){let a=m==="Card"?20:22;g.roundRect(-27,-34,54,68,a/2)}
    else if(m==="Orb")g.arc(0,0,30,0,2*Math.PI);
    else if(m==="Droplet"){g.moveTo(0,34);g.bezierCurveTo(18,12,40,-8,27,-24);g.bezierCurveTo(10,-43,-27,-35,-31,-12);g.bezierCurveTo(-36,5,-13,20,0,34)}
    else MoldAtelier.contour(m,r).forEach(([x,y],i)=>i?g.lineTo(x*34,y*34):g.moveTo(x*34,y*34));
    g.closePath();g.fillStyle="#c7c6bd";g.shadowColor="#66574455";g.shadowBlur=5;g.shadowOffsetY=-4;g.fill();g.shadowBlur=0;g.strokeStyle="#fff9";g.lineWidth=2;g.stroke();if(m==="Tag"){g.beginPath();g.arc(0,24,3,0,2*Math.PI);g.fillStyle="#756d63";g.fill()}g.restore()}
  function openAtelier(){if(view!=="bench"||animating)return;edit("Mold atelier");
    const note=document.createElement("p");note.textContent="Choose a vessel, or shape your own. Clear resin follows the same contour from pour to finished object.";fields.append(note);
    const grid=document.createElement("div");grid.className="mold-grid";for(const name of MoldAtelier.names.filter(n=>n!=="Custom")){let b=document.createElement("button"),cv=document.createElement("canvas"),label=document.createElement("span");cv.width=90;cv.height=80;drawMoldIcon(cv,name);label.textContent=name;b.append(cv,label);b.setAttribute("aria-pressed",String(drafts.mold===name));b.onclick=()=>{chooseMold(name);openAtelier()};grid.append(b)}fields.append(grid);
    const title=document.createElement("small");title.className="supply-heading";title.textContent="Body profile";fields.append(title);const prof=document.createElement("div");prof.className="mold-profiles";for(const name of Object.keys(MoldAtelier.profiles)){let b=document.createElement("button"),bar=document.createElement("i");bar.style.height=(8*MoldAtelier.profiles[name])+"px";b.append(bar,document.createTextNode(name));b.setAttribute("aria-pressed",String((drafts.profile||"Classic")===name));b.onclick=()=>{drafts.profile=name;change();openAtelier()};prof.append(b)}fields.append(prof);
    button("Shape your own",()=>openSculpt(),true);
    if(savedMolds.length){let label=document.createElement("small");label.className="supply-heading";label.textContent="Your saved molds";fields.append(label);for(const m of savedMolds)button(m.name,()=>{chooseMold("Custom",m.radii);openAtelier()},true)}
    button("Use this mold",()=>sheet.close(),true).classList.add("atelier-commit")
  }
  function openSculpt(){edit("Sculpt a silhouette");let r=[...(drafts.mold==="Custom"&&MoldAtelier.validShape(drafts.customShape)?drafts.customShape:MoldAtelier.radii("Pebble"))],idx=0,drag=null;let note=document.createElement("p");note.textContent="Pull the perimeter points in or out. Create a soft asymmetry, a deep notch or an organic vessel.";fields.append(note);
    let cv=document.createElement("canvas");cv.className="sculpt-canvas";cv.width=cv.height=320;cv.tabIndex=0;cv.setAttribute("aria-label","Shape editor. Arrow left and right select point; arrow up and down change radius.");fields.append(cv);const g=cv.getContext("2d");
    function draw(){g.clearRect(0,0,320,320);g.fillStyle="#e5ded2";g.fillRect(0,0,320,320);g.save();g.translate(160,160);g.scale(1,-1);g.strokeStyle="#bdb4a6";g.setLineDash([2,5]);for(let i=0;i<16;i++){let a=i*Math.PI/8;g.beginPath();g.moveTo(0,0);g.lineTo(132*Math.cos(a),132*Math.sin(a));g.stroke()}g.setLineDash([]);g.beginPath();MoldAtelier.contour("Custom",r).forEach(([x,y],i)=>i?g.lineTo(x*126,y*126):g.moveTo(x*126,y*126));g.closePath();let gr=g.createRadialGradient(-35,45,10,0,0,150);gr.addColorStop(0,"#fff9");gr.addColorStop(1,"#9eaaa6");g.fillStyle=gr;g.fill();g.strokeStyle="#faf7ed";g.lineWidth=3;g.stroke();for(let i=0;i<16;i++){let a=i*Math.PI/8;g.beginPath();g.arc(r[i]*126*Math.cos(a),r[i]*126*Math.sin(a),i===idx?7:4,0,2*Math.PI);g.fillStyle=i===idx?"#0759ad":"#6c645a";g.fill()}g.restore()}
    function pointer(e){let b=cv.getBoundingClientRect();return [(e.clientX-b.left)*320/b.width-160,160-(e.clientY-b.top)*320/b.height]}
    cv.onpointerdown=e=>{let [x,y]=pointer(e);idx=(Math.round(Math.atan2(y,x)*8/Math.PI)+16)%16;drag=e.pointerId;cv.setPointerCapture(e.pointerId);cv.onpointermove(e)};
    cv.onpointermove=e=>{if(drag!==e.pointerId)return;let [x,y]=pointer(e),a=idx*Math.PI/8;r[idx]=E.clamp((x*Math.cos(a)+y*Math.sin(a))/126,.35,1.05);draw()};cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
    cv.onkeydown=e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();if(e.key==="ArrowLeft")idx=(idx+15)%16;else if(e.key==="ArrowRight")idx=(idx+1)%16;else r[idx]=E.clamp(r[idx]+(e.key==="ArrowUp"?.035:-.035),.35,1.05);draw()};draw();
    const row=document.createElement("div");row.className="mold-profiles";for(const n of ["Pebble","Heart","Petal"]){let b=document.createElement("button");b.textContent=n;b.onclick=()=>{r=MoldAtelier.radii(n);draw()};row.append(b)}fields.append(row);
    const name=document.createElement("input");name.type="text";name.maxLength=40;name.placeholder="Name this mold (optional)";fields.append(name);
    button("Use silhouette",()=>{chooseMold("Custom",r);sheet.close()},true).classList.add("atelier-commit");
    button("Save to mold collection",()=>{let next=[{name:name.value.trim()||"Silhouette "+(savedMolds.length+1),radii:[...r]},...savedMolds].slice(0,8);try{localStorage.setItem(moldKey,JSON.stringify(next));savedMolds=next;chooseMold("Custom",r);sheet.close();msg("Mold saved")}catch{msg("Mold storage unavailable")}},true);
    button("Back",openAtelier,true)
  }
  $("atelier").onclick=openAtelier;
  // 016H: reset on primary pointer-down, not the compatibility click that
  // mobile browsers can suppress immediately after canvas manipulation.
  function viewBusy(){return !!(paint||finishStroke||peelPointer!==null||gesture||flow);}
  function nextMagnification(value){return [1,1.5,2].find(n=>n>value+.05)??1;}
  toolButton($("home"),()=>{if(viewBusy())return;zoom=nextMagnification(zoom);queue();});
  toolButton($("recenter"),()=>{if(viewBusy())return;yaw=.24;pitch=-.29;angle=0;queue();});

  for (const k of ["mold", "material", "duration"])
    $(k).onchange = (e) => {
      drafts[k] = k === "duration" ? +e.target.value : e.target.value;
      change();
    };
  $("empty").onclick = () => {
    if (animating||paint) return;
    inspect = false;
    if(drafts.fill&&!confirm("Empty this pour and its pigment history?"))return;
    delete drafts.alchemy;drafts.fill = 0;
    drafts.layers = [];
    change();
  };
  function limit(p) {
    return { x: E.clamp(p.x, -0.66, 0.66), y: E.clamp(p.y, -0.65, 0.65) };
  }
  function supply(el, apply) {
    el.onpointerdown = (e) => {
      if (delivery || flow || touches.size) return;
      el.setPointerCapture(e.pointerId);
      delivery = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    el.onpointermove = (e) => {
      const d = delivery;
      if (!d || e.pointerId !== d.id) return;
      if (!d.ghost && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) {
        d.ghost = el.cloneNode(true);
        d.ghost.removeAttribute("id");
        d.ghost.className = "ghost";
        d.ghost.tabIndex = -1;
        document.body.append(d.ghost);
      }
      if (d.ghost) {
        d.ghost.style.left = e.clientX + "px";
        d.ghost.style.top = e.clientY + "px";

      }
    };
    el.onpointercancel = () => {
      delivery?.ghost?.remove();
      delivery = null;
    };
    el.onpointerup = (e) => {
      const d = delivery;
      if (!d || d.id !== e.pointerId) return;
      delivery = null;
      d.ghost?.remove();
      if (!d.ghost) {
        apply();
        return;
      }
      const p = point(e);
      if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1.1) {
        apply(limit(p));
      } else msg("Drop onto the mold");
    };
    el.onclick = (e) => {
      if (!e.detail && !delivery) apply();
    };
  }
  for (const el of document.querySelectorAll("[data-kind]"))
    supply(el, (p) => add(el.dataset.kind, p));
  const studyMode=new URLSearchParams(location.search).get("alchemy")
  const mode=modes.includes(studyMode)?studyMode:"blend"
  const key13="capsule.press.formulations.v13"
  let dose=.53;
  let animateInk,active=0,paint=null,recipe=null,jar=[]
  try{jar=JSON.parse(localStorage.getItem(key13)||"[]")}catch{}
  function selectDye(i,f=null){
    if(paint)return;if(i!==null)inlay=false;active=i;recipe=f;if(f)dose=f.dose;inspect=false;selected=-1;home();sync()
  }
  const instruments=["rod","needle","paddle"]
  const isTool=()=>active<=-2
  const instrument=()=>instruments[-active-2]
  const graphite=document.body.dataset.layout==="graphite"
  let inlay=false
  if(document.body.dataset.layout==="rail"&&!study&&!finishStudy)document.body.classList.add("living")
  else if(document.body.dataset.layout==="rail")$("stage").append($("rack"))
  $("inlay").onclick=()=>{inlay=!inlay;selectDye(inlay?null:0)}
  const finishLab=new URLSearchParams(location.search).has("finish")
  let finishActive=false,finishDraft=null,finishTool=null,finishStroke=null,finishMetal="gold",finishHistory=[];
  const guidance={buff:"Sweep to polish the surface",abrade:"Drag to build local frost · Repeat for opacity",gild:"Brush metallic leaf onto the surface",engrave:"Draw a fine etched line",stamp:"Tap to impress a star",hardware:"Fit a finding through the Tag bore"};
  function finishUI(c=currentCast()){
    const released=!!c?.released&&!study;
    $("finishStart").textContent="Finish";
    $("finishStart").hidden=!released||finishActive||finishStudy||!!vaultStudy||!inspector;
    $("finish").hidden=!released||!finishActive;
    $("finishRack").hidden=!released||!finishActive||!inspector;
    document.body.dataset.activity=released?(finishActive?"finish":"examine"):c?"cure":inspect?"inspect":inlay?"inlay":"mix";
    $("objectActions").hidden=!released||finishActive||finishStudy;
    $("vaultFolio").hidden=!released||finishActive||finishStudy; $("vaultLight").hidden=!released||finishActive||finishStudy; $("vaultLight").textContent=angle===0?"Light":"Light "+angle+"°"; if(!released||!finishActive)return;
    for(const b of document.querySelectorAll("[data-finish-tool]")){b.disabled=!inspector||(b.dataset.finishTool==="hardware"&&c.mold!=="Tag");b.setAttribute("aria-pressed",String(b.dataset.finishTool===finishTool));}
    $("finishMetals").hidden=finishTool!=="gild"&&finishTool!=="hardware";
    $("finishFindings").hidden=finishTool!=="hardware";
    for(const b of document.querySelectorAll("[data-metal]"))b.setAttribute("aria-pressed",String(b.dataset.metal===finishMetal));
    for(const b of document.querySelectorAll("[data-finding]"))b.setAttribute("aria-pressed",String(b.dataset.finding===finishDraft?.hardware));
    $("finishLabel").textContent=finishTool?({buff:"Polishing",abrade:"Abrasion",gild:"Metal leaf",engrave:"Engraving",stamp:"Signature",hardware:"Hardware"}[finishTool]):"Examination";
    $("finishNote").textContent=inspector?(guidance[finishTool]||"Drag to rotate · Pick up a tool")+(finishStudy?" · Sample":""):"3D rendering required";
    $("finishUndo").disabled=!finishHistory.length;$("finishReset").disabled=!finishDraft||(!finishDraft.ops.length&&finishDraft.hardware==="none");
    $("finishSave").disabled=!inspector||!finishDraft||(!finishDraft.ops.length&&finishDraft.hardware==="none");
    $("finishSave").textContent=finishStudy?"Export study":"Keep variant";
    $("finishDone").textContent=finishTool?"Put away":finishStudy?"Examine":"Return";
    $("png").disabled=!inspector;
  }
  function startFinishing(){const c=currentCast();if(!c?.released||!inspector)return;finishDraft=clone(c.finishing||blankFinish());finishMetal=finishDraft.metal;finishActive=true;finishTool="abrade";finishHistory=[];home();finishUI();queue();}
  function rememberFinish(){finishHistory.push(clone(finishDraft));if(finishHistory.length>64)finishHistory.shift();}
  function changeFinding(kind){const c=currentCast();if(!finishActive||!finishDraft||c?.mold!=="Tag")return;rememberFinish();finishDraft.hardware=kind;finishDraft.metal=finishMetal;finishUI();queue();}
  $("finishStart").onclick=startFinishing;
  document.querySelectorAll("[data-finish-tool]").forEach(b=>toolButton(b,()=>{if(!finishActive||finishStroke||b.disabled)return;finishTool=finishTool===b.dataset.finishTool?null:b.dataset.finishTool;finishUI();queue();}));
  document.querySelectorAll("[data-metal]").forEach(b=>toolButton(b,()=>{finishMetal=b.dataset.metal;if(finishTool==="hardware"&&finishDraft.hardware!=="none"){rememberFinish();finishDraft.metal=finishMetal;}finishUI();queue();}));
  document.querySelectorAll("[data-finding]").forEach(b=>toolButton(b,()=>changeFinding(b.dataset.finding)));
  $("finishUndo").onclick=()=>{if(finishStroke||!finishHistory.length)return;finishDraft=finishHistory.pop();finishMetal=finishDraft.metal;finishUI();queue();};
  $("finishReset").onclick=()=>{if(finishStroke)return;rememberFinish();finishDraft=blankFinish();finishMetal="gold";finishUI();queue();};
  $("finishDone").onclick=()=>{if(finishStroke)return;if(finishTool){finishTool=null;}else if(!finishStudy){if(!equivalent(finishDraft,currentCast().finishing||blankFinish())&&!confirm("Discard uncommitted finishing changes?"))return;finishActive=false;finishDraft=null;finishHistory=[];}finishUI();queue();};
  $("finishSave").onclick=()=>{if(finishStroke||!finishDraft||!validFinish(finishDraft))return;const c=currentCast();if(!c?.released)return;let next;try{next=finishVariant(c,finishDraft,uid(),Date.now());}catch(e){msg(e.message);return;}if(finishStudy){download(JSON.stringify(next,null,2),next.id+".json","application/json");msg("Study exported · Vault unchanged");return;}if(casts.length>=30){msg("Local collection is full");return;}const records=[next,...casts];if(!save(records)){$("finishNote").textContent="Variant not saved. Free storage and retry.";return}casts=records;tab("vault",next.id);primePortrait(next);msg("Finished variant kept · Original preserved");};
  function cursorFinish(e){const r=$("stage").getBoundingClientRect(),b=$("finishCursor");b.hidden=false;b.dataset.tool=finishTool;b.style.transform="translate3d("+(e.clientX-r.left)+"px,"+(e.clientY-r.top)+"px,0)";}
  function beginFinish(e){if(!e.isPrimary||finishStroke||!inspector||!finishDraft)return;const q=inspector.finishPointer(e);if(!q)return;
    if(finishTool==="hardware"){if(q.bore)changeFinding(finishDraft.hardware==="none"?"ring":finishDraft.hardware);else msg("Tap the Tag bore or choose a finding");return;}
    if(q.bore||!finishTools.includes(finishTool))return;
    if(finishDraft.ops.length>=64){msg("Undo a stroke or keep this variant");return;}
    rememberFinish();const op={tool:finishTool,metal:finishMetal,face:q.face,points:[[q.u,q.v]]};finishDraft.ops.push(op);finishStroke={id:e.pointerId,op};surface.setPointerCapture(e.pointerId);cursorFinish(e);queue();
  }
  function moveFinish(e){if(finishStroke?.id!==e.pointerId)return;cursorFinish(e);const q=inspector.finishPointer(e),op=finishStroke.op;if(!q||q.bore||q.face!==op.face||op.tool==="stamp"||op.points.length>=160)return;const last=op.points.at(-1);if(Math.hypot(q.u-last[0],q.v-last[1])>.008){op.points.push([q.u,q.v]);queue();}}
  function endFinish(e){if(finishStroke?.id!==e.pointerId)return;finishStroke=null;$("finishCursor").hidden=true;finishUI();queue();}

  $("polish").onchange=()=>{oc.dataset.finish=$("polish").value;queue()}
  $("ring").onclick=()=>{
    const on=oc.dataset.ring!=="yes"
    oc.dataset.ring=on?"yes":""
    $("ring").textContent=on?"Remove ring":"Add ring";queue()
  }
  // A browser may suppress the compatibility click immediately after a drag.
  function toolButton(b,choose){
    b.onpointerdown=e=>{if(e.isPrimary&&e.button===0)choose()}
    b.onclick=e=>{if(e.detail===0)choose()}
  }
  instruments.forEach((id,i)=>toolButton($(id),()=>selectDye(active===-2-i?null:-2-i)))
  function inkUI(){
    $("instrument").hidden=inlay||inspect
    $("resin").setAttribute("aria-pressed",!inlay)
    $("inclusions").setAttribute("aria-pressed",inlay)
    showDose()
    $("rack").hidden=view!=="bench"||inspect
    $("tray").hidden=!graphite&&!inlay
    $("pigments").hidden=!graphite&&inlay
    $("inlay").setAttribute("aria-pressed",inlay)
    $("inlay").querySelector(".instrument-name").textContent=inlay?"Dyes":"Inlay";
    $("inlay").setAttribute("aria-label",inlay?"Return to dyes":"Inlay");
    $("wand").dataset.tool=instrument()||""
    for(const id of instruments)$(id).setAttribute("aria-pressed",id===instrument())
    if(!paint)$("wand").hidden=true
    $("mixing").textContent=active===null?"Hold":isTool()?instrument()[0].toUpperCase()+instrument().slice(1):recipe?.name||names[active]
    $("mixing").setAttribute("aria-pressed",active!==null)
    $("stir").disabled=!drafts.alchemy?.events.length
    const f=drafts.alchemy&&formula(drafts.alchemy)
    document.querySelectorAll('[data-dye]').forEach((b,i)=>{b.setAttribute("aria-pressed",!recipe&&active===i);b.toggleAttribute("data-deposited",!!f?.[i])})
    cue()
  }
  // 038 · The next action is stated before the gesture: selected, ready to deposit, deposited, ready to manipulate, mixing.
  function cue(){
    const deposited=!!drafts.alchemy?.events.some(e=>e.mix),tool=isTool()
    const name=active===null?"":tool?instrument()[0].toUpperCase()+instrument().slice(1):recipe?.name||names[active]
    const state=paint?.rod?"mixing":inlay||inspect?"":active===null?"hold":!drafts.fill?"empty":tool?(deposited?"manipulate":"waiting"):deposited?"deposited":"selected"
    const text={mixing:name+" · mixing",hold:"Hold · drag to turn",empty:"Pour resin first",waiting:name+" · deposit pigment first",manipulate:name+" · drag through resin",deposited:name+" · tap to add · rod to mix",selected:name+" · tap resin to deposit"}[state]
    document.body.dataset.ink=state
    $("inkCue").textContent=text||"Pigment / dose"
    for(const id of instruments)$(id).toggleAttribute("data-waiting",!deposited)
  }
  $("mixing").onclick=()=>selectDye(active===null?0:null)
  palettes.forEach((v,i)=>{
    const b=document.createElement("button")
    b.dataset.dye=v;b.style.setProperty("--dye",v);b.setAttribute("aria-label",names[i])
    $("pigments").append(b)
    toolButton(b,()=>selectDye(active===i&&!recipe?null:i))
  })
  toolButton($("stir"),()=>{if(paint)return;drafts.alchemy?.events.pop();change()})
  function formulas(){
    const mix=drafts.alchemy&&formula(drafts.alchemy)
    if(mix)button("Save formulation",()=>{
      const name=prompt("Name your formulation","Mix "+(jar.length+1))?.trim()
      if(!name)return
      const drops=drafts.alchemy.events.filter(e=>e.mix)
      const dose=drops.reduce((n,e)=>n+e.q,0)/drops.length
      const next=[{name:name.slice(0,32),id:uid(),mix,dose,mode:drafts.alchemy.mode,v:13},...jar]
      try{localStorage.setItem(key13,JSON.stringify(next));jar=next;openSupplies()}catch{msg("Could not save formulation")}
    },true)
    for(const f of jar)button("Drop · "+f.name,()=>{sheet.close();selectDye(-1,f)},true)
  }
  function xy(e){
    const p=point(e)
    return [E.clamp(.5+p.x*.875*.45),E.clamp(.5-p.y*.45)]
  }
  function beginInk(e){
    if(!drafts.fill){msg("Pour clear resin first");return}
    if(paint||flow||!e.isPrimary)return
    const [x,y]=xy(e),at=Date.now()
    if(!inspector.inside(x,y))return
    if(isTool()&&!drafts.alchemy?.events.some(e=>e.mix)){msg("Choose a pigment and tap the resin first");return}
    const a=drafts.alchemy??={v:13,mode:recipe?.mode||mode,events:[]}
    if(a.events.length>=159){msg("Undo a stroke or start a new cast");return}
    const layer=Math.max(0,(drafts.layers?.length||1)-1)
    paint={id:e.pointerId,x,y,at,layer,last:at}
    surface.setPointerCapture(e.pointerId)
    if(isTool()){
      paint.rod=true;paint.last=e.timeStamp
      showRod(e);cue();return
    }
    paint.timer=setTimeout(()=>{if(paint?.id===e.pointerId&&!paint.event)drop()},220)
  }
  function drop(){
    const {x,y,at,layer}=paint
    const low=drafts.layers?.[layer-1]?.end||0
    const e={x,y,at,layer,z:low+.68*(drafts.fill-low),q:dose,mix:recipe?.mix||seedMix(active),formulaId:recipe?.id}
    if(e.mix.length===8)drafts.alchemy.v=15
    drafts.alchemy.events.push(e);paint.event=e;queue()
  }
  function showRod(e){
    const b=$("stage").getBoundingClientRect(),wand=$("wand")
    wand.hidden=false
    wand.style.transform="translate3d("+(e.clientX-b.left)+"px,"+(e.clientY-b.top)+"px,0)"
  }
  function moveInk(e){
    if(paint?.id!==e.pointerId)return
    if(!paint.rod)return
    showRod(e)
    const [x,y]=xy(e),now=e.timeStamp,p=paint
    const d=Math.hypot(x-p.x,y-p.y)
    if(d<.004)return
    if(!p.event){
      drafts.alchemy.v=instrument()==="rod"?Math.max(14,drafts.alchemy.v):15
      p.event={at:Date.now(),layer:p.layer,rod:true,tool:instrument()==="rod"?undefined:instrument(),path:[[p.x,p.y,0]]}
      drafts.alchemy.events.push(p.event)
    }
    const steps=Math.min(512-p.event.path.length,Math.ceil(d/.017))
    if(!steps){msg("Lift the rod to continue");return}
    const speed=Math.min(1,620*d/Math.max(1,now-p.last))
    for(let i=1;i<=steps;i++)p.event.path.push([E.clamp(p.x+(x-p.x)*i/steps),E.clamp(p.y+(y-p.y)*i/steps),speed])
    p.x=x;p.y=y;p.last=now
    if(!p.refresh)p.refresh=setTimeout(()=>{p.refresh=null;queue()},32)
  }
  function endInk(e){
    if(paint?.id!==e.pointerId)return
    clearTimeout(paint.timer)
    clearTimeout(paint.refresh)
    $("wand").hidden=true
    if(!paint.rod&&!paint.event&&e.type==="pointerup")drop()
    if(paint.event?.mix)paint.event.q=Math.min(1,(dose)+Math.max(0,Date.now()-paint.at-220)/2300)
    paint=null;change()
  }
  function stopPour() {
    if (!flow) return;
    const { start, pigment, index } = flow;
    flow = null;
    animating = false;
    drafts.layers ??= [];
    if (drafts.fill === start) drafts.layers = flowBackup;
    if (drafts.fill > 0.975) drafts.fill = 1;
    if (drafts.fill > start) {
      const layer = { end: drafts.fill, pigment, pouredAt:flowBackup?.[index]?.pouredAt??Date.now() };
      drafts.layers[index] = layer;
    }
    change();
  }
  function pourStep(now) {
    if (!flow) return;
    const { start, time, pigment } = flow;
    const before=drafts.fill;
    drafts.fill = Math.min(1, start + Math.max(0, now - time) / 2450);
    // 036: quarter-fill detents and a firmer stop at full (haptic where supported, short click).
    if(drafts.fill===1&&before<1){if(!reduced)navigator.vibrate?.([8,30,12]);detent(1.4)}
    else if(Math.floor(drafts.fill*4)>Math.floor(before*4)){if(!reduced)navigator.vibrate?.(5);detent(.7)}
    if (drafts.layers.length === 3)
      drafts.layers[2] = { end: drafts.fill, pigment };
    else drafts.layers[flow.index] = { end: drafts.fill, pigment };
    updateFill();
    queue();
    if (drafts.fill === 1) stopPour();
    else requestAnimationFrame(pourStep);
  }
  const pour = $("pour");
  function beginPour() {
    if (paint || flow || delivery || touches.size) return;
    touchSound();
    if (drafts.fill === 1) {
      prepareSeal();
      return;
    }
    drafts.layers ??= [];
    if (drafts.fill && !drafts.layers.length)
      drafts.layers.push({ end: drafts.fill, pigment: drafts.pigment, pouredAt:Date.now() });
    flowBackup = clone(drafts.layers);
    animating = true;
    flow = {
      start: drafts.fill,
      time: performance.now(),
      pigment: drafts.pigment,
      index: Math.min(2, drafts.layers.length),
    };
    requestAnimationFrame(pourStep);
  }
  pour.onpointerdown = (e) => {
    if (e.isPrimary && drafts.fill < 1) {
      pour.setPointerCapture(e.pointerId);
      beginPour();
    }
  };
  pour.onpointerup = (e) => {
    if (!flow) return;
    if (performance.now() - flow.time < 220)
      drafts.fill = Math.min(1, flow.start + 1 / 3);
    stopPour();
  };
  pour.onpointercancel = pour.onlostpointercapture = stopPour;
  pour.onclick = (e) => {
    if (!e.detail) {
      if (drafts.fill < 1) {
        beginPour();
        if (flow) {
          drafts.fill = Math.min(1, flow.start + 1 / 3);
          stopPour();
        }
      } else prepareSeal();
    } else if (!pour.wasFilling && drafts.fill === 1) prepareSeal();
  };
  pour.addEventListener(
    "pointerdown",
    () => (pour.wasFilling = drafts.fill < 1),
    true,
  );
  window.addEventListener("pagehide", stopPour);
  function pair() {
    const [a, b] = [...touches.values()];
    return {
      dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }
  function wrap(d, n) {
    return ((((d + n) % (2 * n)) + 2 * n) % (2 * n)) - n;
  }
  surface.onpointerdown = (e) => {
    if(finishActive&&finishTool&&view==="vault"){e.preventDefault();beginFinish(e);return}
    if(view==="bench"&&!inspect&&active!==null&&inspector){e.preventDefault();beginInk(e);return}
    if(view==="chamber"&&eligible(currentCast())){
      e.preventDefault();
      if(peelPointer!==null||!inspector||!e.isPrimary)return;
      const p=inspector.peelPointer(e);if(!p)return
      if(!freeze(currentCast()))return
      touchSound()
      peel=new Pull(e.clientX,e.clientY,surface.clientWidth,p,performance.now(),currentCast().profile)
      peelPointer=e.pointerId;surface.setPointerCapture(e.pointerId);queue();return
    }
    if(demold>performance.now())demold=0
    if(peelPointer!==null)return;
    if (touches.size === 2 || flow || delivery) return;
    surface.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = point(e);
    if (touches.size === 1) {
      const editable =
        view === "bench" &&
        !inspect &&
        Math.abs(Math.cos(yaw) * Math.cos(pitch)) > 0.24;
      selected = editable ? (p.index ?? -1) : -1;
      if (editable && !inspector)
        selected = drafts.objects.findLastIndex(
          (o) => Math.hypot(o.x - p.x, o.y - p.y) < 0.35 * o.size,
        );
      const o = drafts.objects[selected];
      gesture = {
        o,
        x: e.clientX,
        y: e.clientY,
        dx: o ? o.x - p.x : 0,
        dy: o ? o.y - p.y : 0,
      };
      sync();
    } else {
      const a = pair(),
        o = gesture.o;
      gesture.dual = { ...a, zoom, size: o?.size, rot: o?.rot };
    }
  };
  surface.onpointermove = (e) => {
    if(finishStroke){moveFinish(e);return}
    if(paint){moveInk(e);return}
    if(view==="chamber"&&eligible(currentCast())){
      e.preventDefault()
      if(e.pointerId===peelPointer&&peel){peel.move(e.clientX,e.clientY);if(peel.step(performance.now()))release("gesture");queue()}
      return
    }
    if (!touches.has(e.pointerId) || !gesture) return;
    const a = gesture,
      o = a.o;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      const p = pair(),
        d = a.dual,
        f = p.dist / d.dist;
      if (o) {
        o.size = E.clamp(d.size * f, 0.35, 1.8);
        o.rot = wrap(d.rot + ((p.angle - d.angle) * 180) / Math.PI, 180);
      } else zoom = E.clamp(d.zoom * f, 0.72, 2.8);
    } else if (!a.dual) {
      if (o) {
        const p = point(e);
        Object.assign(o, limit({ x: p.x + a.dx, y: p.y + a.dy }));
      } else {
        yaw = wrap(yaw + (e.clientX - a.x) * 0.011, Math.PI);
        pitch = E.clamp(pitch + (e.clientY - a.y) * 0.011, -1.46, 1.46);
        a.x = e.clientX;
        a.y = e.clientY;
      }
    }
    queue();
  };
  surface.onpointerup =
    surface.onpointercancel =
    surface.onlostpointercapture =
      (e) => {
        if(finishStroke){endFinish(e);return}
        if(paint){endInk(e);return}
        if(e.pointerId===peelPointer&&peel){
          const now=performance.now()
          if(e.type==="pointerup"){
            peel.move(e.clientX,e.clientY)
            if(peel.step(now))release("gesture")
          }
          peel?.end(now);peelPointer=null;queue();return
        }
        if(view==="chamber"&&eligible(currentCast()))return;
        if (!touches.delete(e.pointerId)) return;
        if (!touches.size) {
          if (gesture?.o) persist();
          gesture = null;
          queue();
        }
      };
  function interruptPull(){
    if(!peel?.active)return
    peel.end(performance.now());peelPointer=null;queue()
  }
  addEventListener("blur",interruptPull)
  document.addEventListener("visibilitychange",()=>{if(document.hidden)interruptPull()})
  $("release").onclick=()=>release("accessible");
  for(const type of ["gesturestart","gesturechange","gestureend","touchmove"])surface.addEventListener(type,e=>{if(view==="chamber"&&eligible(currentCast()))e.preventDefault()},{passive:false});
  oc.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    inspector = null;
    loading = false;
    msg("Flat preview · reload for 3D");
    sync();
  });
  window.addEventListener("storage", (e) => {
    if (!study && !finishStudy && e.key === KEY && !flow && !gesture) {
      if($("seal").open){$("seal").close();msg("Cast updated elsewhere. Review before sealing.")}
      load();
      if (!currentCast()) tab("bench");
      else sync();
    }
  });
  let last = "";
  setInterval(() => {
    if (view === "chamber" && currentCast()) {
      const c=currentCast(),s=c.demoldSnapshot??E.snapshot(c,Date.now());
      // Keep the countdown at 1 Hz without re-rendering three optical passes
      // for every second of an overnight cure.
      if(last!==c.id+"/"+(s.model===CURE_VERSION?s.hours:Math.floor(s.f*60)))queue();
      updateClock(c,s);
    }
  }, 1000);
  function resetStudy(){
    const sample={...newDraft(),title:"Keepsake No. 12",id:"P-STUDY-0012",seed:8731,
      started:1700000000000,released:null,duration:0,fill:1,layers:[],renderer:"press-008",version:CURE_VERSION,
      objects:[["remy",-.12,-.11,1.29,.06,-7],["chain",.09,.15,1.44,.5,-31],["bead",.26,.14,1.16,.94,0]]
      .map(([kind,x,y,size,depth,rot])=>({kind,x,y,size,depth,rot}))}
    const params=new URLSearchParams(location.search)
    const shape=params.get("mold"),profile=params.get("profile")
    if(MoldAtelier.names.includes(shape)&&shape!=="Custom")sample.mold=shape
    if(Object.hasOwn(MoldAtelier.profiles,profile))sample.profile=profile
    sample.cureRecipe=makeCureRecipe(sample)
    casts=[sample]
    tab("chamber",sample.id);updateClock(sample,E.snapshot(sample,Date.now()))

  }
  document.body.classList.toggle("study",study)
  $("photoStudy").onclick=()=>$("png").click()
  // Keep one stable hit target across the touch and its synthesized click.
  $("again").onclick=()=>{
    if(!study)return
    if(currentCast()?.released)resetStudy()
    else release("accessible")
  }
  function resetFinishStudy(){
    const started=1700000000000;
    const sample={...newDraft(),title:"Surface study",id:"P-FINISH-0015",seed:8731,
      started,released:null,duration:0,fill:1,layers:[{end:1,pigment:colors[5],pouredAt:started}],renderer:"press-008",version:CURE_VERSION,
      objects:[["remy",-.12,-.11,1.06,.06,-7],["chain",.07,.15,1.04,.5,-31],["bead",.26,.14,1.02,.94,0]]
      .map(([kind,x,y,size,depth,rot])=>({kind,x,y,size,depth,rot}))};
    sample.cureRecipe=makeCureRecipe(sample);
    const ready=E.snapshot(sample,started);
    const frozen=freezeRecord(sample,ready);
    const kept=frozen&&completeRelease(frozen,started+1);
    if(!kept)throw Error("Finishing sample could not be prepared");
    casts=[kept];tab("vault",kept.id);
  }
  function showDose(){
    $("amount").textContent=dose.toFixed(2)
    $("dial").style.setProperty("--turn",(dose*300-150)+"deg")
    $("dial").setAttribute("aria-valuenow",Math.round(dose*100))
  }
  function setDose(v){
    const next=Math.max(1,Math.min(100,Math.round(v)))/100
    // 036: each 0.10 notch is a detent: haptic + audible click (audio only after a user gesture armed it).
    if(Math.round(next*100)%10===0&&Math.round(next*100)!==Math.round(dose*100)){if(!reduced)navigator.vibrate?.(6);detent(next===1||next===.01?1.4:1)}
    else if(!reduced&&Math.floor(next*10)!==Math.floor(dose*10))navigator.vibrate?.(4)
    dose=next;showDose()
  }
  const dial=$("dial")
  let spin
  function bearing(e){
    const r=dial.getBoundingClientRect()
    return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI
  }
  dial.onpointerdown=e=>{
    if(!e.isPrimary||paint||flow)return
    touchSound();dial.setPointerCapture(e.pointerId);spin={id:e.pointerId,a:bearing(e),start:dose,q:dose*100}
  }
  dial.onpointermove=e=>{
    if(e.pointerId!==spin?.id)return
    const a=bearing(e)
    // 036: notch resistance — rotation within ±1.5 units of a detent advances at half rate.
    const delta=((a-spin.a+540)%360-180)/3,notch=Math.abs(spin.q-Math.round(spin.q/10)*10)<1.5?.5:1
    spin.q=Math.max(1,Math.min(100,spin.q+delta*notch))
    spin.a=a;setDose(spin.q)
  }
  dial.onpointerup=e=>{if(e.pointerId!==spin?.id)return;const n=Math.round(spin.q/10)*10;if(Math.abs(spin.q-n)<1.5)setDose(Math.max(1,n));spin=null}
  dial.onpointercancel=dial.onlostpointercapture=e=>{if(e.pointerId===spin?.id){dose=spin.start;spin=null;showDose()}}
  dial.onkeydown=e=>{
    const step={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,Home:-100,End:100}[e.key]
    if(step){e.preventDefault();setDose(dose*100+step);return}
    // 036: PageUp/PageDown move notch to notch.
    const page={PageUp:1,PageDown:-1}[e.key]
    if(page){e.preventDefault();const q=Math.round(dose*100);setDose(page>0?Math.floor(q/10)*10+10:Math.ceil(q/10)*10-10)}
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopPour();if(spin){dose=spin.start;spin=null;showDose()}}})
  $("resume").onclick=()=>{if(!viewBusy()&&(!finishActive||confirm("Discard unsaved finish?")))tab("bench")}
  $("resin").onclick=()=>{if(inlay)selectDye(0);else $("tune").click()}
  $("molds").onclick=()=>openAtelier()
  $("inclusions").onclick=()=>{if(inlay)openSupplies();else $("inlay").click()}
  $("settings").onclick=()=>{
    if(viewBusy())return
    edit("Material index")
    for(const [name,id] of [["A / Recipe & cure","tune"],["B / Molds","atelier"],["C / Inclusions","inclusions"],["D / Layers","layers"]])
      button(name,()=>{sheet.close();$(id).click()},true)
    button("E / Supply cabinet",openSupplies,true)
    button("F / Export draft",()=>$("backup").click(),true)
  }
  $("layers").onclick=()=>{
    if(viewBusy())return
    edit("Layer register")
    let base=0
    for(const [i,l] of (drafts.layers||[]).entries()){
      const n=V("p","deposit",String(i+1).padStart(2,"0")+" / "+Math.round((l.end-base)*100)+"% · "+l.pigment)
      n.style.borderLeft="20px solid "+l.pigment;base=l.end
    }
    if(!base)V("p","","No deposits yet.")
  }
  $("commit").onclick=cast
  $("bolt").onchange=e=>{if(+e.target.value===100)cast();else e.target.value=0}
  $("backup").onclick=()=>download(JSON.stringify(drafts,null,2),"capsule-draft.json","application/json")
  document.body.classList.toggle("finish-study",finishStudy)
  if(study)resetStudy()
  else if(finishStudy)resetFinishStudy()
  if(!study&&!finishStudy&&!vaultStudy){load()
    if(modes.includes(studyMode)){
      if(!localStorage.getItem(KEY)){drafts=newDraft();drafts.fill=1;drafts.layers=[];drafts.duration=0;drafts.seed=8731}
      $("mode").dataset.study=mode
    }
    let resume
    try{resume=casts.find(c=>c.id===sessionStorage.getItem(KEY+".resume"))}catch{}
    tab(resume?resume.released?"vault":"chamber":"bench",resume?.id)}

  function vaultSpecimen(id,title,mold,material,seed,objects,pigment){
    const started=1700000000000+seed;
    const c={...newDraft(),id,title,mold,material,seed,objects,pigment,started,released:null,duration:0,fill:1,layers:[{end:1,pigment,pouredAt:started}],renderer:"press-008",version:CURE_VERSION};
    c.cureRecipe=makeCureRecipe(c);
    const frozen=freezeRecord(c,E.snapshot(c,started));
    const kept=frozen&&completeRelease(frozen,started+1);
    if(!kept)throw Error("Vault specimen could not be released");
    return validateRecord(kept,validationOptions());
  }
  function resetVaultStudy(fresh=[]){
    const obj=(kind,x,y,size,depth,rot=0)=>({kind,x,y,size,depth,rot});
    if(vaultStudy==="empty")casts=[];
    else{
      const original=vaultSpecimen("P-VAULT018-001","Remy, suspended","Tag","Clear",8731,[obj("remy",-.12,-.11,1.06,.06,-7),obj("chain",.07,.15,1.04,.5,-31),obj("bead",.26,.14,1.02,.94)],"#d5d3c8");
      casts=[original];
      if(vaultStudy==="collection"){
        const finished=finishVariant(original,{v:16,ops:[{tool:"gild",metal:"gold",face:1,points:[[.18,.25],[.2,.42],[.22,.56]]}],hardware:"ring",metal:"gold"},"P-VAULT018-002",original.released+1);
        casts=[validateRecord(finished,validationOptions()),original,vaultSpecimen("P-VAULT018-003","Pearl in milk","Pebble","Milk",8732,[obj("bead",0,0,1.5,.7)],"#efb5b9"),vaultSpecimen("P-VAULT018-004","Blue hour","Orb","Opal",8733,[obj("eye",0,-.12,1.1,.5)],"#93b0d3"),vaultSpecimen("P-VAULT018-005","A small orbit","Droplet","Clear",8734,[obj("chain",0,.1,1.25,.45,-21)],"#b8d2cb")];
      }
    }
    if(fresh.length)casts=[...fresh.map(c=>validateRecord(c,validationOptions())),...casts];
    $("fresh").hidden=true;$("remove").hidden=true;
    tab(casts.length?"vault":"bench",casts[0]?.id);
    catalogue().catch(e=>msg(e.message));
  }
  if(vaultStudy){if(!independent)useExhibitions(exhibitions);
    if(lab.get("casts")==="new")fetch("./casts-022.json").then(r=>r.json()).then(resetVaultStudy).catch(e=>msg(e.message));else resetVaultStudy()}

  const startRenderer=()=>import("./material.js")
    .then(({createStudio,portraitPath})=>{
      makePath=portraitPath;
      inspector = createStudio(oc, queue, E);
      loading = false;
      $("status").textContent = "";
      sync();
    })
    .catch((e) => {
      console.error(e);
      loading = false;
      msg("Flat preview · 3D unavailable");
      sync();
      if(finishStudy)$("finishNote").textContent="Finishing requires 3D rendering · Try reloading";
    });
  if(vaultStudy)setTimeout(startRenderer,650);else startRenderer();
})();
