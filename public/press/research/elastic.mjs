import {strainAt} from "./breaking.mjs";
// Gesture coordinates are CSS pixels. The mechanical poses are dimensionless.
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export const cues={peel:"Pull the rim outward",pop:"Press and hold the center",invert:"Sweep up from below"}
export class Elastic {
 constructor(mode, x, y, width, local, now){
  this.mode=mode;this.x=x;this.y=y;this.width=width;this.start=now
  this.grip=Math.atan2(local.y,local.x)
  this.tension=0;this.progress=0;this.active=true;this.ready=false
 }
 move(x,y){
  if(!this.active)return
  const dx=x-this.x,dy=this.y-y
  const span=Math.max(36,Math.min(53,this.width*.126))
  if(this.mode==="peel"){
   const d=dx*Math.cos(this.grip)+dy*Math.sin(this.grip)
   this.progress=clamp((Math.max(0,d)*.74+Math.hypot(dx,dy)*.26)/span)
  }else if(this.mode==="invert")this.progress=clamp((dy+.21*Math.abs(dx))/(span*1.35))
 }
 end(now){
  this.active=false;this.returnAt=now;this.from=this.tension
 }
 step(now){
  if(!this.active){
   let t=(now-this.returnAt)/285
   this.tension=this.from*(1-smooth(t))**2
   return false
  }
  if(this.mode==='pop')this.progress=clamp((now-this.start)/390)
  const p=this.progress
  // Most compliance comes early. Near breakaway, the lip stores tension.
  this.tension=this.mode==='pop'?p*(1.7-.7*p):this.mode==='invert'?smooth(p):1-(1-p)**1.55
  return this.ready=p>=.999
 }
}
export const duration=920
export function pose(mode,tension,grip,flight=-1){
 const pop=mode==='pop',invert=mode==='invert'
 const t=clamp(flight)
 const jump=flight<0?0:1-Math.exp(-t*(pop?10:7))*Math.cos(t*(pop?16:10))
 const clear=smooth((t-.045)/.60)
 const relax=1-smooth((t-.035)/.41)
 const snap=Math.sin(Math.PI*clamp(t/.28))
 const load=(flight<0?tension:1)*relax
 const angle=pop?0:invert?-Math.PI/2:grip
 const lift=(pop?.15:invert?.43:.17)*load
 return {mode,grip:angle,load,snap,clear,jump,
  // Translation and rotation only on the casting. All strain belongs to the tray.
  z:lift+(pop?.58:invert?.41:.34)*jump*(1-smooth((t-.22)/.78)),
  tilt:(pop?-.055:invert?.29:.17)*load,
  flash:Math.sin(Math.PI*clamp(t/.82)),
  retreat:smooth((t-.07)/.64),
  settle:1-smooth(t)}
}
// Cross section about the foot seam. Fold direction travels around the perimeter
// for Peel, around the whole rim for Pop and up the vessel for Invert.
export function deform(geometry,n,pose,base=false){
 const data=geometry.userData,position=geometry.attributes.position
 if(!pose&&!data.strained)return
 const rest=data.rest??(data.rest=position.array.slice())
 if(!pose){position.array.set(rest);data.strained=false}
 else{
  data.strained=true
  const {mode,grip,load,snap}=pose
  for(let k=0;k<position.count;k++){
   const i=3*k,x=rest[i],y=rest[i+1],z=rest[i+2]
   const r=Math.hypot(x,y)||1,ux=x/r,uy=y/r
   const projection=ux*Math.cos(grip)+uy*Math.sin(grip)
   const row=Math.floor(k/n),u=base?1-row/20:1
   const h=base?0:clamp((z+.194)/.434)
   let stretch=0,rise=0,fold=0
   if(mode==='hybrid'){[stretch,rise,fold]=strainAt(pose,projection,u)}else if(mode==='peel'){
    const local=smooth((projection-1+load*load*2.32)/.65)
    const roll=load*local
    fold=roll*2.35+.23*snap
    stretch=.065*roll*u
    rise=-.13*roll*u**3
   }else if(mode==='pop'){
    const pressure=load**1.6
    stretch=(.078*load+.07*pressure+.064*snap)*u*u
    rise=.145*pressure*(1-u*u)-.055*load*u
    fold=.26*pressure+.41*snap
   }else{
    const wave=smooth((load*2.05-.83*(1-projection))/1.02)
    fold=2.53*wave+.25*snap
    stretch=.095*load*u
    rise=.39*load*(1-u*u)-.18*wave*u**3
   }
   // Bend the neutral axis into a circular arc, then rotate each cross
   // section around it. The outside skin rolls under the inner lip.
   const a=fold*h,offset=z+.194
   const outer=base?0:row<=15?.147:row<23?[.142,.127,.102,.032,.007,0,0][row-16]:0
   const arc=Math.abs(a)<1e-5?0:offset*(1-Math.cos(a))/a
   const height=Math.abs(a)<1e-5?offset:offset*Math.sin(a)/a
   const width=stretch+arc+outer*(Math.cos(a)-1)
   position.setXYZ(k,x+ux*width,y+uy*width,rise-.194+height-outer*Math.sin(a))
  }
 }
 position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()
}

let audio
export function arm(){
 try{
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Context)return
  audio??=new Context()
  if(audio.state==='suspended')audio.resume().catch(()=>{})
 }catch{} // Audio is optional.
}
export function sound(mode,release){
 if(!audio)return
 try{
 const t=audio.currentTime
 const pulse=(at,f,end,volume,length)=>{
  const oscillator=audio.createOscillator(),gain=audio.createGain()
  oscillator.frequency.setValueAtTime(f,at)
  oscillator.frequency.exponentialRampToValueAtTime(end,at+length)
  gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(volume,at+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,at+length)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(at);oscillator.stop(at+length+.01)
 }
 if(!release){pulse(t,122,205,.027,.14);return}
 if(mode==="peel")for(let i=0;i<5;i++)pulse(t+i*.016,410+i*56,120,.024,.042)
 if(mode==="invert")pulse(t,96,260,.065,.18)
 pulse(t+(mode==='pop'?0:.065),mode==='pop'?520:336,82,.115,.124)
 pulse(t+.088,1360,1090,.011,.21)
 }catch{}
}
