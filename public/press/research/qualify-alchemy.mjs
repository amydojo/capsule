import {field,formula,valid,seedMix,N,D} from './alchemy.mjs'
import {makeRecipe,snapshot,VERSION} from './studio-cure.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const c={seed:8731,version:VERSION,started:100000,id:'P-FIELD-0013',duration:300000,objects:[],fill:1,layers:[{end:.5,pouredAt:98000},{end:1,pouredAt:100000}],alchemy:{v:13,mode:'blend',events:[]}}
const drop=(i,layer,x,z)=>({layer,x,y:.48,z,q:.72,mix:seedMix(i),at:95000})
const draw=layer=>({layer,at:99000,path:Array.from({length:36},(_,i)=>[.29+i*.012,.48+.1*Math.sin(i*.17),.37])})
c.alchemy.events.push(drop(0,0,.39,.18),drop(2,1,.53,.79))
c.cureRecipe=makeRecipe(c)
const a=snapshot(c,c.started),b=snapshot(c,c.started+300000)
assert.equal(b.ready,true);assert.equal(b.mobility,0);assert(a.mobility>b.mobility)
assert(valid(c.alchemy))
const digest=x=>createHash('sha256').update(x).digest('hex').slice(0,16)
const before=field(c,a,0)
c.alchemy.events.push(draw(1))
const after=field(c,a,0)
assert.notEqual(digest(before),digest(after))
assert.equal(after.some((v,i)=>i%4===0&&v!==before[i]),false)
assert.deepEqual(after,field(structuredClone(c),a,0))
const final=field(c,b,0)
assert.notEqual(digest(final),digest(after))
assert.deepEqual(final,field(JSON.parse(JSON.stringify(c)),snapshot(c,99999999),99999999))
assert.deepEqual(formula(c.alchemy),[.5,0,.5,0,0,0])
const clear=final.filter(x=>!x).length/final.length;assert(clear>.75)
for(const mode of ['bloom','filament','marble','blend']){
 c.alchemy.mode=mode
 const t=performance.now()
 for(let i=0;i<10;i++)field(c,b,0)
 console.log(mode,digest(field(c,b,0)),(performance.now()-t)/10,'ms')
}
console.log({clear,mobility:[a.mobility,b.mobility]})
const cache={}
const path=c.alchemy.events.at(-1).path
for(let i=0;i<6;i++){
 path.push([.31,.5+i*.02,.5])
 assert.deepEqual(field(c,b,0,cache),field(c,b,0))
}
assert.deepEqual(field(c,b,0),field(c,snapshot(c,99999999),0))
console.log("Incremental replay and stabilized field match full reconstruction")
