"use strict";
function engine(){
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
 // Dimensionless autocatalytic model, integrated numerically, not calibrated epoxy.
 const curve=[{a:0,m:0}];let a=0,m=0,steps=600;for(let i=1;i<=steps;i++){let da=(.65+3.8*Math.pow(a,.85))*Math.pow(Math.max(0,1-a),1.28);a=clamp(a+da*7/steps);let mobility=Math.pow(Math.max(0,1-a/.64),2.4);m+=mobility/steps;curve.push({a,m})}
 const final=curve[steps].a;
 function state(f){f=clamp(f);let t=f*steps,i=Math.min(steps-1,Math.floor(t)),q=t-i,x=curve[i],y=curve[i+1],alpha=x.a+(y.a-x.a)*q,mobilityIntegral=x.m+(y.m-x.m)*q;return {f,alpha:alpha/final,mobility:Math.pow(Math.max(0,1-alpha/.64),2.4),travel:mobilityIntegral/curve[steps].m,gel:alpha>=.64,viscosity:Math.min(10000,Math.pow(1/Math.max(.025,1-alpha/.64),2.5))}}
 function phase(c,now){let f=c.duration===0?1:clamp((now-c.started)/c.duration);return c.released?"collected":f>=1?"ready":"curing"}
 function snapshot(c,now){let f=c.duration===0?1:clamp((now-c.started)/c.duration);return state(f)}
 function particles(c,s){let r=rng(c.seed),out=[];let n=Math.round(c.bubbles*45);for(let i=0;i<n;i++){let x=(r()-.5)*1.52,y=(r()-.5)*1.64,rad=.008+r()*.025,rate=.22+r()*.75;let yy=y-s.travel*rate*(1-c.density*.6);if(yy>-.85)out.push({kind:"bubble",x:x+.028*Math.sin(i+s.travel*6),y:yy,r:rad})}let n2=Math.round(c.sparkle*100);for(let i=0;i<n2;i++){let x=(r()-.5)*1.55,y=(r()-.5)*1.65,rad=.003+r()*.010;out.push({kind:"mica",x:x+.06*Math.sin(i+s.travel*4+c.stir),y:Math.min(.86,y+s.travel*(.07+r()*.15)),r:rad})}return out}
 function inclusion(o,s,c){let sign=o.kind==="bead"||o.kind==="chain"?1:o.kind==="image"?-.25:.1;return {...o,x:clamp(o.x+.035*Math.sin(c.stir+o.x*3)*s.travel,-.66,.66),y:clamp(o.y+sign*.16*s.travel*(1-c.density*.6),-.65,.65)}}
 return {clamp,rng,state,phase,snapshot,particles,inclusion,version:"matter-001-dimensionless"}
}
(function studio(){
 "use strict";
 const $=id=>document.getElementById(id),E=engine(),cv=$("preview"),g=cv.getContext("2d"),W=cv.width,H=cv.height;
 const KEY="capsule.press.resin.v1",molds=["Tag","Card","Orb","Droplet"],materials=["Clear","Milk","Opal"],colors=["#b8d2cb","#cbb8e2","#efb5b9","#d9bf8c","#93b0d3","#d5d3c8"];
 const newDraft=()=>({title:"Untitled pressing",mold:"Tag",material:"Opal",pigment:colors[1],density:.45,sparkle:.38,bubbles:.38,stir:0,fill:1,layers:[],seed:Math.floor(Math.random()*4294967296),objects:[],duration:300000});
 let inspect=false,inspector=null,yaw=.3,pitch=-.18,orbitDrag=null;
 let drafts=newDraft(),casts=[],selected=-1,view="bench",current=null,angle=0,drag=null,animating=false,storageOK=true,raf=0,photoCache=new Map();
 const clone=x=>JSON.parse(JSON.stringify(x));function msg(t){$("status").textContent=t}
 function load(){try{let v=JSON.parse(localStorage.getItem(KEY)||"null");if(v?.version===1){casts=Array.isArray(v.casts)?v.casts:[];if(v.draft)drafts=v.draft}}catch{storageOK=false;msg("Local storage could not be read. New casts require storage access.")}}
 function save(nextCasts=casts,nextDraft=drafts){try{localStorage.setItem(KEY,JSON.stringify({version:1,casts:nextCasts,draft:nextDraft}));storageOK=true;return true}catch(e){storageOK=false;msg("Storage unavailable or full. Export existing relics or remove unused casts before continuing.");return false}}
 function persist(){save()}
 function uid(){return "P-"+Date.now().toString(36).toUpperCase()+"-"+Math.floor(Math.random()*1679616).toString(36).toUpperCase().padStart(4,"0")}
 function rectPath(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
 function moldPath(m,scale=1){g.beginPath();let x=W/2,y=H/2;g.save();g.translate(x,y);g.scale(scale,scale);
 if(m==="Orb")g.arc(0,0,172,0,Math.PI*2);else if(m==="Droplet"){g.moveTo(0,-205);g.bezierCurveTo(62,-128,181,-27,171,70);g.bezierCurveTo(160,170,83,205,0,205);g.bezierCurveTo(-115,205,-189,139,-171,56);g.bezierCurveTo(-155,-36,-40,-133,0,-205);g.closePath()}else if(m==="Card")rectPath(-160,-210,320,420,29);else rectPath(-146,-192,292,384,65);g.restore()}
 function radial(x,y,r,stops){let q=g.createRadialGradient(x,y,0,x,y,r);for(let [n,v] of stops)q.addColorStop(n,v);return q}
 function gradient(x,y,x2,y2,stops){let q=g.createLinearGradient(x,y,x2,y2);for(let [n,v] of stops)q.addColorStop(n,v);return q}
 function fill(v){g.fillStyle=v;g.fill()}
 function ellipse(x,y,rx,ry,style,rot=0){g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2);fill(style)}
 function colorAlpha(hex,a){return "rgba("+parseInt(hex.slice(1,3),16)+","+parseInt(hex.slice(3,5),16)+","+parseInt(hex.slice(5,7),16)+","+a+")"}
 function imgFor(src){if(!photoCache.has(src)){let im=new Image();im.onload=queue;im.onerror=()=>msg("One inclusion image could not be decoded.");im.src=src;photoCache.set(src,im)}return photoCache.get(src)}
 function drawObj(o,opacity=1){g.save();g.translate(W/2+o.x*175,H/2+o.y*200);g.rotate(o.rot*Math.PI/180);g.scale(o.size,o.size);g.globalAlpha=opacity;g.shadowColor="#17141f55";g.shadowBlur=9;g.shadowOffsetY=4;
 if(o.kind==="image"||o.kind==="remy"){let im=imgFor(o.kind==="remy"?"./remy-box.svg":o.src);if(im.complete&&im.naturalWidth){let w=146,h=w*im.naturalHeight/im.naturalWidth;if(h>166){w*=166/h;h=166}g.drawImage(im,-w/2,-h/2,w,h)}else{g.fillStyle="#ada9ad";g.fillRect(-55,-40,110,80)}}
 else if(o.kind==="text"){g.font="600 25px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#3e352d";g.fillText(o.text,0,0,160)}
 else if(o.kind==="bead"){let q=radial(-6,-9,35,[[0,"#fffefa"],[.25,"#f0d7db"],[.65,"#af9cb4"],[1,"#5e5c72"]]);ellipse(0,0,27,27,q);ellipse(-7,-10,8,5,"#ffffff99",-0.5)}
 else if(o.kind==="chain"){g.shadowBlur=3;for(let i=0;i<7;i++){g.beginPath();g.ellipse(-61+i*20,Math.sin(i*.8)*14,16,8,i%2?.9:-.35,0,Math.PI*2);g.lineWidth=5;g.strokeStyle=gradient(-80,-20,80,20,[[0,"#6d4d29"],[.3,"#eed4a0"],[.5,"#fff0be"],[.8,"#987343"],[1,"#c8a675"]]);g.stroke()}}
 else if(o.kind==="eye"){ellipse(0,0,33,33,"#224a92");ellipse(0,0,25,25,"#eef5ed");ellipse(0,0,17,17,"#62bdd3");ellipse(0,0,8,8,"#172533");ellipse(-8,-12,6,4,"#ffffffa0")}
 g.restore()}
 function drawScene(c,s,{mold=true,edit=false,exporting=false}={}){
 g.clearRect(0,0,W,H);g.fillStyle=radial(W*.5,H*.40,W*.79,[[0,"#e5dfd5"],[.63,"#ccc4b6"],[1,"#a49b8d"]]);g.fillRect(0,0,W,H);
 // An explicit physical tray and recessed mold, not a generic image background.
 g.save();g.translate(0,9);g.shadowColor="#2b231c65";g.shadowBlur=30;g.shadowOffsetY=18;moldPath(c.mold,mold?1.14:1.02);fill(mold?"#6b686b":"#625f65");g.restore();
 if(mold){moldPath(c.mold,1.14);fill(gradient(80,55,430,480,[[0,"#929096"],[.4,"#6d6b72"],[1,"#4b4a51"]]));g.strokeStyle="#aaa8ac";g.lineWidth=2;g.stroke();moldPath(c.mold,1.04);fill("#393a40")}
 const f=E.clamp(c.fill??1),liq=E.clamp((c.material==="Clear"?.08:c.material==="Milk"?.72:.39)*(.60+.80*c.density)),alpha=s.alpha,shift=angle/90;
 g.save();moldPath(c.mold);g.clip();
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
 moldPath(c.mold);g.strokeStyle=gradient(100+shift*60,100,430,475,[[0,"#fffef8f5"],[.24,"#faf5ef99"],[.55,"#807d9988"],[.85,"#fff9"],[1,"#686b80bb"]]);g.lineWidth=5+alpha*1.5;g.stroke();
 g.save();moldPath(c.mold,.99);g.clip();
 // Curved perimeter lighting follows the actual vessel silhouette, not a painted slash.
 moldPath(c.mold,.965);g.strokeStyle=gradient(88+shift*25,90,435,470,[[0,"#ffffffc9"],[.24,"#fff9"],[.44,"#ffffff08"],[.76,"#3630414a"],[1,"#fbfbff88"]]);g.lineWidth=13;g.shadowColor="#fff5";g.shadowBlur=7;g.stroke();g.shadowBlur=0;
 moldPath(c.mold,.985);g.strokeStyle=gradient(90,65,410,480,[[0,"#fffffff0"],[.38,"#ffffff3d"],[.65,"#312c3b66"],[1,"#fffffff0"]]);g.lineWidth=2;g.stroke();
 let reflection=radial(154+shift*48,130,150,[[0,"#ffffff6a"],[.32,"#ffffff25"],[1,"#ffffff00"]]);g.fillStyle=reflection;g.fillRect(0,0,W,H);
 g.restore();
 if(c.mold==="Tag"){ellipse(W/2,102,13,13,mold?"#4a4950":"#a8a098");g.strokeStyle="#fff9";g.lineWidth=2;g.stroke()}
 if(edit&&selected>=0&&c.objects[selected]){let o=E.inclusion(c.objects[selected],s,c);g.save();g.translate(W/2+o.x*175,H/2+o.y*200);g.strokeStyle="#983931";g.setLineDash([5,5]);g.lineWidth=1.5;g.strokeRect(-52*o.size,-52*o.size,104*o.size,104*o.size);g.restore()}
 if(!exporting){g.fillStyle="#4e4940";g.font="11px monospace";g.textAlign="left";g.fillText("PRESS / "+(mold?"MOLD "+c.mold.toUpperCase():"RELEASED SPECIMEN"),18,H-18);g.textAlign="right";g.fillText(c.material.toUpperCase()+" / "+Math.round(alpha*100)+"%",W-18,H-18)}
 }
 function queue(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;render()})}
 function currentCast(){return casts.find(c=>c.id===current)}
 function render(){let c=view==="bench"?drafts:currentCast();if(!c)c=drafts;let s=view==="bench"?E.state(0):E.snapshot(c,Date.now());const now=performance.now(),free=(view==="vault"&&!!currentCast())||inspect;
 const stir=view==="bench"?Math.max(0,(until-now)/1150):0,lifting=view==="vault"?Math.max(0,(demold-now)/900):0
 if(stir||lifting)queue()
 if(inspector)try{
 inspector.update(c,s,{yaw:yaw+.25*lifting,pitch:pitch-.32*lifting,free,light:angle,pouring:animating&&view==="bench",moving:!!(orbitDrag||drag),stir,lifting,scale:zoom})
 }catch(err){console.error(err);inspector=null;msg("Flat fallback · "+err.message)}
 if(!inspector&&!loading)drawScene(c,s,{mold:view!=="vault",edit:view==="bench"})
 if(!loading)$("fallback").hidden=true;cv.hidden=loading||!!inspector;oc.hidden=!inspector
 $("inspect3d").hidden=!inspector||view!=="bench"
 $("inspect3d").disabled=c.fill<.99||animating
 $("inspect3d").textContent=inspect?"Return to mold":"Lift out"
 $("orbitControls").hidden=!inspector||!free
 $("hint").textContent=free?"Drag to examine":inspector?"Drag to turn · move inclusions":"Flat preview"
 $("zoom").hidden=!inspector
 $("stageLabel").textContent=view==="bench"?"WORKBENCH / LIVE MATERIAL":view==="chamber"?"CHAMBER / "+(currentCast()?.id||"NO CAST"):"VAULT / "+(currentCast()?.id||"NO PRESSING");
 $("phaseLabel").textContent=view==="bench"?"UNCURED":currentCast()?E.phase(c,Date.now()).toUpperCase():"EMPTY";
 if(view==="chamber"&&currentCast()){$("progress").value=s.f;$("percent").textContent=Math.round(s.f*100)+"%";$("conversion").textContent=Math.round(s.alpha*100)+"%";$("mobility").textContent=s.gel?"GELLED":Math.round(s.mobility*100)+"%";$("release").disabled=E.phase(c,Date.now())!=="ready";$("timeLeft").textContent=remaining(c)}
 }
 function remaining(c){let n=Math.max(0,c.started+c.duration-Date.now());if(n<=0)return "Ready to demold";let s=Math.ceil(n/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?h+"h ":"")+(m?m+"m ":"")+s%60+"s remaining"}
 function optionGroup(id,arr,field){let root=$(id);root.replaceChildren();for(let v of arr){let b=document.createElement("button");b.type="button";b.textContent=v;b.setAttribute("aria-pressed",String(drafts[field]===v));b.onclick=()=>{drafts[field]=v;persist();sync();queue()};root.append(b)}}
 function sync(){optionGroup("moldOptions",molds,"mold");optionGroup("matOptions",materials,"material");$("name").value=drafts.title;$("density").value=drafts.density*100;$("sparkle").value=drafts.sparkle*100;$("bubbles").value=drafts.bubbles*100;$("duration").value=String(drafts.duration);$("volume").textContent=Math.round(drafts.fill*100)+"%";$("stirCount").textContent=Math.round(drafts.stir)+" turns";$("cast").disabled=drafts.fill<.99||animating;$("pour").disabled=animating;
 const col=$("pigments");col.replaceChildren();colors.forEach((v,i)=>{let b=document.createElement("button");b.type="button";b.style.background=v;b.className="swatch";b.setAttribute("aria-label",["Mint","Opal lavender","Rose","Honey","Blue","Stone"][i]);b.setAttribute("aria-pressed",String(drafts.pigment===v));b.onclick=()=>{drafts.pigment=v;persist();sync();queue()};col.append(b)});
 let root=$("objects");root.replaceChildren();drafts.objects.forEach((o,i)=>{let b=document.createElement("button");b.type="button";b.textContent=o.kind==="text"?o.text:o.kind==="remy"?"Remy / BOX":o.kind==="image"?"Photo "+(i+1):o.kind;b.setAttribute("aria-pressed",String(selected===i));b.onclick=()=>{selected=i;sync();queue()};root.append(b)});
 let o=drafts.objects[selected];$("objControls").hidden=!o;if(o){$("size").value=o.size*100;$("rotation").value=o.rot;$("posX").value=o.x*100;$("posY").value=o.y*100;$("depth").value=Math.round((o.depth??.5)*100);$("depthValue").textContent=Math.round((o.depth??.5)*100)+"%"}$("layerCount").textContent=(drafts.layers||[]).length?drafts.layers.length+" recorded layers":"Single pour";$("layerPour").disabled=animating||drafts.fill>=.99;updateCounts()}
 function add(kind,extra={}){if(drafts.objects.length>=8){msg("Eight inclusions per cast in this release.");return}drafts.objects.push({kind,x:0,y:Math.min(.5,(drafts.objects.length%4-.8)*.19),size:1,rot:0,depth:Math.max(.08,Math.min(.92,drafts.fill<1?drafts.fill:.5)),...extra});selected=drafts.objects.length-1;persist();sync();queue()}
 function tab(name,id){view=name;current=id??null;angle=0;$("angle").value=0;inspect=false;yaw=.24;pitch=-.29;$("yaw").value=14;$("pitch").value=-17;zoom=1;$("zoom").textContent="1×";demold=0;for(let k of ["bench","chamber","vault"]){$(k+"Panel").hidden=k!==name;$(k+"Tab").setAttribute("aria-pressed",String(k===name))}if(name!=="bench"&&!current){let list=casts.filter(c=>name==="vault"?c.released:!c.released);current=list[0]?.id??null}renderLists();queue()}
 function updateCounts(){$("chamberCount").textContent=casts.filter(c=>!c.released).length;$("vaultCount").textContent=casts.filter(c=>c.released).length}
 function renderLists(){updateCounts();for(let k of ["chamber","vault"]){let root=$(k+"List");root.replaceChildren();let arr=casts.filter(c=>k==="vault"?c.released:!c.released);if(!arr.length){let p=document.createElement("p");p.className="muted";p.textContent=k==="vault"?"Your finished pressings will live here.":"No casts in the chamber.";root.append(p)}arr.forEach(c=>{let b=document.createElement("button");b.className="record";b.setAttribute("aria-pressed",String(current===c.id));let l=document.createElement("span"),title=document.createElement("strong"),sub=document.createElement("small"),right=document.createElement("span");title.textContent=c.title;sub.textContent=c.id+" / "+c.material+" "+c.mold;l.append(title,sub);right.textContent=k==="vault"?"PRESERVED":E.phase(c,Date.now())==="ready"?"READY":remaining(c);b.append(l,right);b.onclick=()=>tab(k,c.id);root.append(b)})}
 $("chamberDetail").hidden=!(view==="chamber"&&currentCast());$("vaultDetail").hidden=!(view==="vault"&&currentCast());if(view==="vault"&&currentCast()){let c=currentCast();$("recordTitle").textContent=c.title;$("recordId").textContent=c.id+" / "+c.material.toUpperCase()+" / "+c.mold.toUpperCase();$("recordDate").textContent=new Date(c.released).toLocaleString();$("recordRecipe").textContent="Seed "+c.seed+" · "+c.version+" · "+c.objects.length+" inclusions"}}
 async function photoInput(file){if(!file)return;if(!file.type.startsWith("image/")||file.size>20e6){msg("Choose an image smaller than 20 MB.");return}let u=URL.createObjectURL(file);try{let im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});let c=document.createElement("canvas"),scale=Math.min(1,600/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext("2d").drawImage(im,0,0,c.width,c.height);add("image",{src:c.toDataURL("image/webp",.78),name:file.name.slice(0,100)});msg("Image added locally. Drag it into position.")}catch{msg("Could not open image.")}finally{URL.revokeObjectURL(u)}}
 function cast(){if(drafts.fill<.99||animating)return;if(casts.length>=30){msg("Thirty saved casts maximum in this local release.");return}let c={...clone(drafts),id:uid(),renderer:"press-004",title:drafts.title.trim()||"Untitled pressing",started:Date.now(),released:null,version:E.version,fill:1};if(c.layers?.length&&c.layers[c.layers.length-1].end!==1){msg("Complete the last layer before casting.");return}let next=[c,...casts];if(!save(next,drafts))return;casts=next;msg("Cast sealed. The chamber tracks elapsed time even when closed.");tab("chamber",c.id)}
 function release(){let c=currentCast();if(!c||E.phase(c,Date.now())!=="ready")return;let next=casts.map(x=>x.id===c.id?{...x,released:Date.now(),finalState:E.state(1)}:x);if(!save(next))return;casts=next;tab("vault",c.id);demold=reduced?0:performance.now()+900;msg("Pressing released and preserved in your Vault.")}
 function download(data,name,type){let u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
 function exportImage(){let c=currentCast();if(!c||!c.released)return;drawScene(c,E.state(1),{mold:false,exporting:true});cv.toBlob(b=>{if(!b){msg("Image encoding failed.");queue();return}let u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=c.id+".png";a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);queue()},"image/png")}
 const tools=[...document.querySelectorAll('#tools button')]
 function focusTool(i){
 tools.forEach((b,j)=>{b.setAttribute('aria-pressed',i===j);document.querySelectorAll('#benchPanel>.section')[j].hidden=i!==j})
 }
 tools.forEach((b,i)=>b.onclick=()=>focusTool(i));focusTool(1)
 let zoom=1,until=0,demold=0,loading=true
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 $("zoom").onclick=()=>{zoom=zoom===1?1.85:1;$("zoom").textContent=zoom===1?"1×":"1.85×";queue()}
 load();sync();tab("bench");
 $("importRecord").onchange=async e=>{let f=e.target.files[0];try{if(!f)return;if(f.size>4000000)throw Error("Record exceeds 4 MB");let c=validatePressing(JSON.parse(await f.text()));let existing=casts.find(x=>x.id===c.id);if(existing){if(!existing.released)throw Error("ID already used by an active cast");tab("vault",existing.id);msg("Existing pressing opened; saved record was not overwritten.");return}if(casts.length>=30)throw Error("Local collection is full");let next=[c,...casts];if(!save(next))return;casts=next;tab("vault",c.id);msg("Original pressing recovered from its manufacturing record. No upload.")}catch(err){msg("Import rejected: "+err.message)}finally{e.target.value=""}};
 $("inspect3d").onclick=()=>{inspect=!inspect;yaw=.34;pitch=-.28;orbit()}
 function orbit(){queue();$("yaw").value=Math.round(yaw*180/Math.PI);$("pitch").value=Math.round(pitch*180/Math.PI)}
 $("yaw").oninput=e=>{yaw=+e.target.value*Math.PI/180;orbit()};$("pitch").oninput=e=>{pitch=+e.target.value*Math.PI/180;orbit()};
 $("resetOrbit").onclick=()=>{yaw=.3;pitch=-.18;orbit()};
 const oc=$("object3d");oc.onpointerdown=e=>{
 if(!inspector||orbitDrag||drag)return
 if(view==="bench"&&!inspect&&Math.abs(Math.cos(yaw)*Math.cos(pitch))>.25){
 const p=inspector.pointer(e)
 if(p.index!==undefined){
 selected=p.index;const o=drafts.objects[selected];drag={id:e.pointerId,dx:o.x-p.x,dy:o.y-p.y}
 oc.setPointerCapture(e.pointerId);focusTool(2);sync();return
 }}
 orbitDrag={id:e.pointerId,x:e.clientX,y:e.clientY};oc.setPointerCapture(e.pointerId)};oc.onpointermove=e=>{if(drag){cv.onpointermove(e);return}if(!orbitDrag||orbitDrag.id!==e.pointerId)return;yaw+= (e.clientX-orbitDrag.x)*.012;while(yaw>Math.PI)yaw-=2*Math.PI;while(yaw< -Math.PI)yaw+=2*Math.PI;pitch=E.clamp(pitch+(e.clientY-orbitDrag.y)*.012,-1.45,1.45);orbitDrag.x=e.clientX;orbitDrag.y=e.clientY;orbit()};oc.onpointerup=oc.onpointercancel=oc.onlostpointercapture=()=>{orbitDrag=null;endDrag();queue()};oc.addEventListener("webglcontextlost",e=>{e.preventDefault();inspect=false;inspector=null;msg("3D context lost. Flat view restored.");queue()});
 $("benchTab").onclick=()=>tab("bench");$("chamberTab").onclick=()=>tab("chamber");$("vaultTab").onclick=()=>tab("vault");
 $("name").onchange=e=>{drafts.title=e.target.value.slice(0,80);persist()};$("duration").onchange=e=>{drafts.duration=Number(e.target.value);persist()};
 for(let id of ["density","sparkle","bubbles"])$(id).oninput=e=>{drafts[id]=+e.target.value/100;persist();queue()};
 for(let id of ["size","rotation","posX","posY"])$(id).oninput=e=>{let o=drafts.objects[selected];if(!o)return;let v=+e.target.value;if(id==="rotation")o.rot=v;else if(id==="size")o.size=v/100;else o[id==="posX"?"x":"y"]=v/100;persist();queue()};
 $("photo").onchange=e=>{photoInput(e.target.files[0]);e.target.value=""};$("textAdd").onclick=()=>{let t=$("textInput").value.trim();if(t){add("text",{text:t.slice(0,28)});$("textInput").value=""}};
 for(let kind of ["remy","chain","bead","eye"])$(kind+"Add").onclick=()=>add(kind);
 $("removeObj").onclick=()=>{if(selected<0)return;drafts.objects.splice(selected,1);selected=-1;persist();sync();queue()};
 $("stir").onclick=()=>{until=reduced?0:performance.now()+1150;drafts.stir+=1;drafts.bubbles=Math.min(1,drafts.bubbles+.018);persist();sync();queue()};
 $("empty").onclick=()=>{if(animating)return;inspect=false;drafts.fill=0;drafts.layers=[];persist();sync();queue()};
 $("depth").oninput=e=>{let o=drafts.objects[selected];if(o){o.depth=+e.target.value/100;$("depthValue").textContent=e.target.value+"%";persist();queue()}};
 $("layerPour").onclick=()=>{if(animating||drafts.fill>=.99)return;drafts.layers=drafts.layers||[];let end=drafts.layers.length>=2?1:Math.min(1,Math.round((drafts.fill+1/3)*1000000)/1000000);if(end>.99999)end=1;drafts.layers.push({end,pigment:drafts.pigment});drafts.fill=end;persist();sync();queue();msg("Layer "+drafts.layers.length+" deposited. Change pigment or embed before the next layer.")};
 $("pour").onclick=()=>{if(animating)return;inspect=false;animating=true;drafts.fill=0;drafts.layers=[];sync();let t=performance.now();function tick(n){drafts.fill=reduced?1:E.clamp((n-t)/1650);$("volume").textContent=Math.round(drafts.fill*100)+"%";queue();if(drafts.fill<1)requestAnimationFrame(tick);else{animating=false;persist();sync();msg("Mold filled. Ready to cast.")}}requestAnimationFrame(tick)};
 $("cast").onclick=cast;$("release").onclick=release;$("newCast").onclick=()=>{drafts=newDraft();selected=-1;persist();sync();tab("bench")};$("png").onclick=()=>{if(!inspector||!currentCast()?.renderer){exportImage();return}let c=currentCast();$("object3d").toBlob(b=>{if(!b){msg("Photo failed; switch to flat view.");return}let u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=c.id+"-3d.png";a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)},"image/png")};$("json").onclick=()=>{let c=currentCast();if(c?.released)download(JSON.stringify(c,null,2),c.id+".json","application/json")};
 $("delete").onclick=()=>{let c=currentCast();if(!c||!confirm("Remove this pressing from this browser?"))return;let next=casts.filter(x=>x.id!==c.id);if(save(next)){casts=next;tab(view);msg("Pressing removed.")}};
 $("angle").oninput=e=>{angle=+e.target.value;queue()};
 function coords(e){if(inspector)return inspector.pointer(e);let b=cv.getBoundingClientRect();return {x:((e.clientX-b.left)/b.width*W-W/2)/175,y:((e.clientY-b.top)/b.height*H-H/2)/200}}
 cv.onpointerdown=e=>{if(view!=="bench"||!drafts.objects.length)return;let p=coords(e),best=-1,dist=Infinity;drafts.objects.forEach((o,i)=>{let d=Math.hypot(o.x-p.x,o.y-p.y);if(d<dist&&d<.38*o.size){dist=d;best=i}});if(best<0)return;selected=best;let o=drafts.objects[best];drag={id:e.pointerId,dx:o.x-p.x,dy:o.y-p.y};cv.setPointerCapture(e.pointerId);sync();queue()};
 cv.onpointermove=e=>{if(drag&&drag.id===e.pointerId&&drafts.objects[selected]){let p=coords(e),o=drafts.objects[selected];o.x=E.clamp(p.x+drag.dx,-.66,.66);o.y=E.clamp(p.y+drag.dy,-.65,.65);$("posX").value=o.x*100;$("posY").value=o.y*100;queue()}else if(view!=="bench"&&e.pointerType==="mouse"){let b=cv.getBoundingClientRect();angle=E.clamp(((e.clientX-b.left)/b.width-.5)*180,-90,90);$("angle").value=angle;queue()}};
 function endDrag(){if(drag){drag=null;persist()}}cv.onpointerup=endDrag;cv.onpointercancel=endDrag;cv.onlostpointercapture=endDrag;
 window.addEventListener("storage",e=>{if(e.key===KEY){load();sync();renderLists();queue()}});
 let lastChamberTick=""
 setInterval(()=>{
 if(view!=="chamber")return
 const c=currentCast(),tick=c?c.id+remaining(c):""
 if(lastChamberTick!==tick){renderLists();queue();lastChamberTick=tick}
 },1000);
 msg("Local collection · Simulated cure")
 import('./material.js').then(({createStudio})=>{inspector=createStudio(oc,queue,E);loading=false;queue()}).catch(e=>{loading=false;queue();console.error(e);msg("Flat preview · 3D unavailable")})
})();