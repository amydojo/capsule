import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {field,formula,valid,seedMix,N,D} from './alchemy.mjs';
import {VERSION,makeRecipe,snapshot} from './studio-cure.mjs';
import {validatePressing,equivalent} from './recovery.mjs';
import {freezeRecord,completeRelease} from './release.mjs';
import {MoldAtelier} from '../atelier.js';
import {SupplyLibrary,parseMeshGLB,decode64,encode64} from '../supplies/import.js';
const seed=8731,now=100000;
const drops=[0,2,1].map((j,i)=>({layer:0,x:.37+i*.13,y:.5,z:.62,q:.9,mix:seedMix(j),at:now-7000}));
const stroke=Array.from({length:121},(_,i)=>[.5+.19*Math.cos(i/120*Math.PI*4),.5+.19*Math.sin(i/120*Math.PI*4),.85]);
const make=(tool,path=stroke)=>({seed,fill:1,layers:[],alchemy:{v:15,mode:'blend',events:tool==='none'?drops:[...drops,{layer:0,at:now,rod:true,...(tool==='rod'?{}:{tool}),path}]}});
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16);
const results=[];
for(const tool of ['none','needle','rod','paddle']){
 const c=make(tool);assert(valid(c.alchemy));const result=field(c,{},now);
 assert.equal(result.length,4*N*N*D);assert.deepEqual(result,field(JSON.parse(JSON.stringify(c)),{},now));
 const cache={};if(tool!=='none'){field(make(tool,stroke.slice(0,60)),{},now,cache);assert.deepEqual(field(c,{},now,cache),result);}
 results.push({tool,digest:hash(result),nonzero:result.filter(v=>v!==0).length});
}
assert.equal(new Set(results.map(x=>x.digest)).size,4);
let markers={};for(const [j,value] of [[6,188],[7,224]]){const a={v:15,mode:'blend',events:[{...drops[0],mix:seedMix(j)}]};assert(valid(a));const bytes=field({seed,fill:1,layers:[],alchemy:a},{},now);const count=bytes.filter((v,i)=>i%4===3&&v===value).length;assert(count>0);markers[j]=count;assert.equal(formula(a)[j],1);}
const alchemy={v:15,mode:'blend',events:[...drops,{...drops[0],mix:seedMix(6)},{...drops[1],mix:seedMix(7)},{layer:0,at:now,rod:true,tool:'paddle',path:stroke}]};
const mix=formula(alchemy);assert.equal(mix.length,8);assert(Math.abs(mix.reduce((s,v)=>s+v,0)-1)<1e-12);
const formulation={v:15,mode:'blend',events:[{...drops[0],mix,formulaId:'FORM-015'}]};assert(valid(formulation));assert(formula(formulation).every((v,i)=>Math.abs(v-mix[i])<1e-12));
assert(!valid({...alchemy,v:14}));assert(!valid({...alchemy,events:[{...alchemy.events.at(-1),tool:'unknown'}]}));
const asset=SupplyLibrary.get('orbit-knot');const glb=encode64(SupplyLibrary.glb(asset));assert.equal(parseMeshGLB(decode64(glb)).triangles,asset.triangles);
const c={id:'P-ATELIER-0015',title:'Atelier test',mold:'Custom',profile:'Chunky',customShape:MoldAtelier.radii('Petal'),material:'Clear',renderer:'press-008',version:VERSION,started:now,duration:0,seed,fill:1,density:.24,sparkle:.15,bubbles:.25,stir:0,pigment:'#d5d3c8',layers:[{end:1,pigment:'#d5d3c8',pouredAt:now-500}],objects:[{kind:'supply',assetId:'pearl-baroque',assetVersion:1,x:0,y:0,size:1,rot:0,depth:.5},{kind:'model',name:'Orbit knot',glb,x:.2,y:0,size:1,rot:0,depth:.7}],alchemy};
c.cureRecipe=makeRecipe(c);const ready=snapshot(c,now);assert(ready.ready);const frozen=freezeRecord(c,ready),kept=completeRelease(frozen,now+1);assert(kept);assert(!completeRelease(kept,now+2));
const recovered=validatePressing(JSON.parse(JSON.stringify(kept)),{molds:MoldAtelier.names,validShape:MoldAtelier.validShape,getSupply:id=>SupplyLibrary.get(id),parseModel:b=>parseMeshGLB(decode64(b))});assert(equivalent(kept,recovered));assert.deepEqual(field(kept,ready,now),field(recovered,snapshot(recovered,now+100000),now+100000));
console.log(JSON.stringify({results,markers,formulation:mix,roundtrip:true,releasedOnce:true},null,2));
