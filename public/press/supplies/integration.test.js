import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SupplyLibrary,parseMeshGLB,encode64,decode64} from "./import.js";
globalThis.PressSupplies={SupplyLibrary,parseMeshGLB,decode64};
const validate=new Function(readFileSync(new URL("../object.js",import.meta.url),"utf8")+"\nreturn validatePressing;")();
for(const a of SupplyLibrary.assets){const g=parseMeshGLB(SupplyLibrary.glb(a));assert.equal(g.triangles,a.triangles);assert(g.parts.every(p=>p.p.every(Number.isFinite))); }
const glb=encode64(SupplyLibrary.glb(SupplyLibrary.get("orbit-knot")));
assert.equal(parseMeshGLB(decode64(glb)).triangles,3840);
const record={id:"P-TEST-0001",title:"Control",mold:"Tag",material:"Clear",pigment:"#d5d3c8",density:.24,sparkle:.15,bubbles:.25,stir:0,fill:1,seed:123,objects:[{kind:"supply",assetId:"pearl-baroque",assetVersion:1,x:0,y:0,rot:0,size:1,depth:.5},{kind:"model",glb,name:"Orbit knot",x:0,y:.2,rot:0,size:1,depth:.7}],renderer:"press-007",duration:0,started:10000,released:10001,version:"matter-001-dimensionless",finalState:{f:1,alpha:1,mobility:0,travel:1,gel:true,viscosity:10000}};
assert.deepEqual(validate(JSON.parse(JSON.stringify(record))),record);
for(const renderer of [undefined,"press-004","press-006"]){assert.equal(validate({...record,renderer,objects:[{kind:"remy",x:0,y:0,rot:0,size:1,depth:.33}]}).renderer,renderer);}
for(const o of [{...record.objects[0],assetVersion:2},{...record.objects[0],assetId:"unknown"},{...record.objects[1],glb:"AAAA"}])assert.throws(()=>validate({...record,objects:[o]}));
const bad=decode64(glb);new DataView(bad).setUint32(0,0,true);assert.throws(()=>parseMeshGLB(bad));
console.log("14 asset GLB import roundtrips; custom model/recipe and legacy recovery; invalid record rejection passed.");
