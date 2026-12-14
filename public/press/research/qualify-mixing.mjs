import assert from 'node:assert/strict'
import {field,seedMix,valid,N,D} from './alchemy.mjs'
const drops=[.37,.63,.50].map((x,i)=>({x,y:i===2?.62:.5,at:0,z:.65,q:.9,layer:0,mix:seedMix(i)}))
function run(path,cache,preview=false){
 const events=path?[...drops,{at:10000,layer:0,rod:true,path}]:drops
 const alchemy={v:14,mode:'blend',events}
 assert(valid(alchemy))
 return field({seed:8731,fill:1,layers:[],alchemy},{},10000,cache,preview)
}
function circle(x,r,n,v){
 return Array.from({length:n+1},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),.5+r*Math.sin(i*2*Math.PI/n),v])
}
const fast=[.12,.23,.3,.19,.105].flatMap(r=>circle(.5,r,80,.98))
const base=run(),local=run(circle(.36,.052,30,.35)),full=run(fast)
const gentle=run(circle(.5,.135,52,.4))
assert.notDeepEqual(local,base)
assert.notDeepEqual(gentle,run(circle(.5,.135,52,.4).reverse()))
for(let i=0;i<base.length;i+=4)if((i/4)%N>.70*N)assert.equal(local[i+1],base[i+1])
function overlap(volume){
 let same=0,total=0
 for(let i=0;i<4*N*N*D;i+=4){
   same+=2*Math.min(volume[i],volume[i+1])
   total+=volume[i]+volume[i+1]
 }
 return same/total
}
console.log('red and blue overlap', [base,local,gentle,full].map(overlap))
assert(overlap(full)>.7)
const cache={}
run(fast.slice(0,93),cache)
assert.deepEqual(run(fast,cache),full)
run(fast,cache,true)
assert.deepEqual(run(fast,cache),full)
for(const preview of [true,false]){
 const times=[]
 for(let i=0;i<12;i++){
   const start=performance.now()
   run(fast,null,preview)
   times.push(performance.now()-start)
 }
 console.log(preview?'moving':'resting','median ms',times.sort((a,b)=>a-b)[6])
}
