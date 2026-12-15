// One displacement field drives separation, stiffness, sound and release.
const unit = x => Math.min(1,Math.max(0,x))
const smooth = x => unit(x)**2*(3-2*unit(x))
export const cue = 'Catch the rim and pull across'
export class Pull {
  constructor(x,y,width,point,now,profile) {
    this.x=x; this.y=y; this.start=now
    this.grip=Math.hypot(point.x,point.y)<.18 ? -Math.PI/2 : Math.atan2(point.y,point.x)
    this.span=Math.min(134,Math.max(86,width*.29))*(profile==='Thin'?.93:profile==='Chunky'?1.07:1)
    this.tension=this.distance=this.speed=this.work=0
    this.last=now;this.active=true;this.ready=false
  }
  move(x,y,now=performance.now()) {
    if(!this.active)return
    const next=unit(Math.hypot(x-this.x,y-this.y)/this.span)
    const dt=Math.max(1,now-this.last)
    const delta=next-this.distance
    this.speed=this.speed*Math.exp(-dt/105)+Math.min(4,Math.abs(delta)*1000/dt)*(1-Math.exp(-dt/105))
    this.work+=Math.abs(delta)
    this.last=now;this.distance=next
    // Limited travel near both endpoints. The last contact holds while the
    // hand keeps moving, then lets go in a single transaction.
    this.tension=.24*next+.76*smooth(next)
    if(Math.abs(delta)>.001)rub(this.tension,this.speed)
    if(next>.46&&!this.sang){tone(152,96,.040,.20);this.sang=true}
    if(next<.22)this.sang=false
  }
  step(now) {
    if(!this.active){
      const u=unit((now-this.returnAt)/this.returnMs)
      this.tension=this.from*(1-smooth(u))**2
      return false
    }
    return this.ready=this.distance>=1
  }
  end(now) {
    this.active=false;this.ready=false;this.returnAt=now
    this.from=this.tension;this.returnMs=265+this.from*265
  }
  impulse(now) {
    const velocity=this.speed*Math.exp(-Math.max(0,now-this.last)/180)
    const drive=unit(.26*velocity+300/Math.max(400,now-this.start))
    return {grip:this.grip,ms:1170-355*drive,drive}
  }
}

export function pose(grip,load,elapsed=-1,drive=.5) {
  const t=unit(elapsed)
  const kick=1-Math.exp(-t*14)*Math.cos(t*17)
  const returnWave=Math.exp(-t*8.6)*Math.cos(t*23)
  const spring=Math.exp(-t*8.6)*Math.sin(t*23)
  const remaining=1-smooth((t-.025)/.38)
  const strain=load*remaining
  const emerge=smooth((strain-.24)/.76)
  // Preserve contact at t=0. The shell's rigid rotation pivots about the
  // far side while the base turns out below it.
  const z=.34*emerge+kick*(.38+.09*drive)*(1-smooth((t-.18)/.82))
  return {mode:"hybrid",grip,load:strain,z,tilt:.244*emerge+.088*spring,
    spring,clear:smooth(t/.63),flash:Math.sin(Math.PI*smooth(t/.84)),
    retreat:smooth((t-.19)/.68),emerge,
    recoil:(returnWave-remaining)*.047,
    wave:1-smooth((t-.015)/.32)}
}

export function strainAt(p,projection,u) {
  const {load,emerge,recoil,spring}=p
  const spread=smooth((projection-1+.27+2.06*smooth(load))/.51)
  const local=spread*load
  const hinge=smooth((local-.11)/.89)
  const bend=2.66*hinge+.32*local+.37*spring
  const stretch=u*(local*.118+emerge*.048+recoil+.077*spring)
  // The contact front moves around the perimeter. The middle rises while
  // the attached side stays seated until just before release.
  const rise=.31*emerge*(1-u*u)-(.17*hinge+.035*local)*u**3+.072*spring*(1-u)
  return [stretch,rise,bend]
}

let audio,noise,level,filter
export function arm(){
  if(audio)return
  try{
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Context)return
    audio=new Context()
    const buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
    const a=buffer.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    noise=audio.createBufferSource();noise.buffer=buffer;noise.loop=true
    filter=audio.createBiquadFilter();filter.type="bandpass";filter.Q.value=1.6
    level=audio.createGain();level.gain.value=0
    noise.connect(filter).connect(level).connect(audio.destination);noise.start()
  }catch{audio=null}
}
export function touchSound(){
  arm()
  if(audio?.state==="suspended")audio.resume().catch(()=>{})
}
function rub(p,v){
  if(!audio)return
  const t=audio.currentTime,g=level.gain
  filter.frequency.setTargetAtTime(365+520*p,t,.028)
  g.cancelScheduledValues(t)
  g.setTargetAtTime(.095*unit(v)*(.45+p*.55),t,.012)
  g.setTargetAtTime(0,t+.037,.027)
}
function tone(from,to,gain,length,delay=0){
  if(!audio)return
  const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
  o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.005)
  g.gain.exponentialRampToValueAtTime(.0001,t+length)
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+length+.01)
}
export function snap(drive){
  tone(480+drive*160,75,.124,.128)
  tone(108,63,.073,.205,.016)
  tone(1450,1110,.012,.195,.083)
}
// 036: a short mechanical detent for rotary instruments (additive; existing cues unchanged).
export function detent(strength=1){
  tone(2300,1650,.018*strength,.022)
  tone(190,120,.02*strength,.035)
}
