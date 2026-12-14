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
for(const mode of ['peel','pop','invert']){
  const gesture=new Elastic(mode,0,0,390,{x:1,y:0},0)
  gesture.move(18,-24)
  assert(!gesture.step(110));gesture.end(110);gesture.step(410)
  assert.equal(gesture.tension,0)
  const full=new Elastic(mode,0,0,390,{x:1,y:0},0)
  full.move(54,-72)
  assert(full.step(400))
  for(const name of MoldAtelier.names){
    const pts=outline(name,Array(16).fill(.8)),n=pts.length
    const wall=build(profile,pts)
    const floor=profile(pts,Array.from({length:21},(_,i)=>[1.003*(1-i/20),-.194]))
    for(const [mesh,base] of [[wall,false],[floor,true]]){
      const v=mesh.attributes.position.array,rest=v.slice()
      for(const t of [-1,0,.15,.35,.68,1]){
        deform(mesh,n,pose(mode,.92,0,t),base)
        assert(v.every(Number.isFinite))
        if(t===0)assert(v.some((x,i)=>Math.abs(x-rest[i])>.03))
      }
      deform(mesh,n,null,base)
      assert.deepEqual(v,rest)
      checks++
    }
  }
}
console.log(checks,'wall and base recoveries, three gesture thresholds and cancellations passed')
