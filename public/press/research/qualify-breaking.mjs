import assert from 'node:assert/strict'
import {Elastic,pose,deform} from './elastic.mjs'
import {MoldAtelier} from '../atelier.js'
import {readFileSync} from 'node:fs'
import * as T from '../vendor/three.module.min.js'
const src=readFileSync(new URL('../material.js',import.meta.url),'utf8')
const outline=new Function('MoldAtelier',src.slice(src.indexOf('function outline'),src.indexOf('import * as T'))+';return outline')(MoldAtelier)
const profile=new Function('T',src.slice(src.indexOf('function profile'),src.indexOf('function texture'))+';return profile')(T)
const build=new Function('profile','points','return '+src.slice(src.indexOf('profile(points, [',src.indexOf('clear(tray)')),src.indexOf('),\n      silicone,',src.indexOf('clear(tray)'))+1))
let checks=0
import {Pull,pose as hybrid} from './breaking.mjs'
import {freezeRecord,completeRelease} from './release.mjs'

const grip={x:0,y:-1}
for(const name of MoldAtelier.names){
  const pts=outline(name,Array(16).fill(.8)),n=pts.length
  const wall=build(profile,pts)
  const floor=profile(pts,Array.from({length:21},(_,i)=>[1.003*(1-i/20),-.194]))
  for(const thickness of Object.keys(MoldAtelier.profiles)){
    let previous=0
    for(const ms of [850,1650,3200]){
      const hand=new Pull(0,0,390,grip,0,thickness)
      for(let i=0;i<=40;i++){
        hand.move(0,-hand.span*i/40,ms*i/40)
        assert.equal(hand.step(ms*i/40),i===40)
        const m=hybrid(hand.grip,hand.tension)
        if(i<=10)assert.equal(m.z,0)
        if(i===17)assert.equal(hand.step(ms*i/40+2000),false)
      }
      const {ms:duration,drive}=hand.impulse(ms)
      assert(duration>previous);previous=duration
      const frozen=JSON.stringify(pts)
      for(const [mesh,base] of [[wall,false],[floor,true]]){
        const v=mesh.attributes.position.array
        deform(mesh,n,null,base)
        const rest=v.slice()
        for(const t of [0,.09,.19,.31,.47,.58,.85,1]){
          const m=hybrid(hand.grip,1,t,drive)
          deform(mesh,n,m,base)
          assert(v.every(Number.isFinite))
          if(t===0)assert(v.some((x,i)=>Math.abs(x-rest[i])>.03))
          if(t===1)assert(v.every((x,i)=>Math.abs(x-rest[i])<1e-4))
        }
        deform(mesh,n,null,base);assert.deepEqual(v,rest)
      }
      assert.equal(JSON.stringify(pts),frozen)
      checks++
    }
  }
}
const hand=new Pull(0,0,390,grip,0,'Classic')
hand.move(0,-95,700);const first=hand.tension
hand.move(0,-35,1050);assert(hand.tension<first)
hand.end(1050);assert(!hand.step(1800));assert.equal(hand.tension,0)
const c={id:'P-TEST-012',version:'matter-cure-009-studio',started:1}
assert(!freezeRecord(c,{model:c.version,ready:false}))
const locked=freezeRecord(c,{model:c.version,ready:true})
const kept=completeRelease(locked,2)
assert(kept.id===c.id && kept.finalState===locked.demoldSnapshot)
assert(!completeRelease(kept,3))
console.log(checks,'shape/profile/speed cases passed, reversal, cancellation and release guard passed')
