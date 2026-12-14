export const names=['Rose','Ink','Milk','Opal','Gold','Pearl']
export const palettes=['#bc4556','#336291','#fffdfa','#92cbbb','#c19448','#d7c9e4']
export const modes=['bloom','filament','marble','blend']
const sat=x=>Math.max(0,Math.min(1,x))
export const N=112,D=14
export function valid(a){
 const unit=n=>Number.isFinite(n)&&n>=0&&n<=1
 return a?.v===13&&modes.includes(a.mode)&&Array.isArray(a.events)&&a.events.length<=160&&a.events.every(e=>
 Number.isInteger(e.layer)&&e.layer>=0&&e.layer<3&&Number.isFinite(e.at)&&e.at>=0&&
 (e.path?Array.isArray(e.path)&&e.path.length>0&&e.path.length<=128&&e.path.every(p=>Array.isArray(p)&&p.length===3&&p.every(unit)):
 unit(e.x)&&unit(e.y)&&unit(e.z)&&unit(e.q)&&Array.isArray(e.mix)&&e.mix.length===6&&e.mix.every(unit)))
}
export function formula(a){
 const w=names.map(()=>0)
 for(const e of a.events)if(e.mix)e.mix.forEach((v,i)=>w[i]+=v*e.q)
 const total=w.reduce((x,y)=>x+y)
 return total?w.map(x=>x/total):null
}
export function seedMix(i){return names.map((_,j)=>+(i===j))}
function rng(x){return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
export function phases(c,s,now){
 return (c.layers?.length?c.layers:[{}]).map((l,i)=>{
 const a=s?.layers?.[i]
 const age=Math.max(0,((c.started??now)-(l.pouredAt??now))/1000)
 return [Math.min(1,age/9),a?.travel??0,a?.mobility??1]
 })
}
export function field(c,s,now,cache=null){
 const a=c.alchemy, mode=a.mode,ph=phases(c,s,now)
 const hybrid=mode==="blend",bloom=mode==='bloom',fine=mode==='filament',marble=mode==='marble'
 const out=new Float32Array(N*N*D*4)
 const end=c.started??now
 // A growing stroke can resume at its previous last sample if all earlier
 // deposits have the same age, layer boundaries and accumulated mobility.
 const tail=a.events.at(-1)
 const key=cache&&tail?.path?JSON.stringify([c.seed,mode,c.fill,c.layers,ph.map(v=>v[1]),
   a.events.slice(0,-1),tail.layer,a.events.filter(e=>e.mix).map(e=>sat((end-e.at)/6500))]):null
 const resume=key!==null&&cache.key===key&&tail.path.length>=cache.length&&
   JSON.stringify(tail.path.slice(0,cache.length))===cache.prefix
 const points=resume?cache.points:[]
 for(let i=resume?a.events.length-1:0;i<a.events.length;i++){
 const e=a.events[i],l=e.layer
 const low=c.layers?.[l-1]?.end||0,high=c.layers?.[l]?.end??c.fill
 if(e.path){
 const path=e.path
 for(let j=resume?cache.length:1;j<path.length;j++){
 const [x,y]=path[j-1],[u,v,speed]=path[j],dx=u-x,dy=v-y
 const reach=(fine?.095:bloom?.16:hybrid?.116:.128)+speed*.033
 for(const p of points){
 if(p.layer!==l||Math.abs(p.x-x)>reach*2.5||Math.abs(p.y-y)>reach*2.5)continue
 const xx=p.x-x,yy=p.y-y,r2=(xx*xx+yy*yy)/(reach*reach)
 if(r2>6)continue
 const w=Math.exp(-r2)*(bloom?.63:fine?1.29:hybrid?1.25:1.07)*(.79+speed*.35)
 const spin=(dx*yy-dy*xx)*w/(reach*reach)*(marble?3.5:hybrid?2.25:1.25)
 p.x=sat(p.x+dx*w-yy*spin)
 p.y=sat(p.y+dy*w+xx*spin)
 p.z=Math.max(low,Math.min(high,p.z+spin*.018))
 p.spread+=speed*w*.025
 }
 }
 continue
 }
 const rand=rng(c.seed+i*9841)
 const age=sat((end-e.at)/6500),travel=ph[l]?.[1]||0
 const radius=(.024+Math.sqrt(age)*(bloom?.129:fine?.048:hybrid?.071:.087)+travel*.014)*Math.sqrt(.45+e.q)
 const count=Math.round(880+e.q*580)
 for(let j=0;j<count;j++){
 let r=Math.sqrt(rand())*(.78+.42*rand()),angle=rand()*6.283
 const z=rand()-.5
 r*=1+.21*Math.sin(5*angle+z*3+i)+.1*Math.cos(8*angle)
 angle+=r*(marble?6:2.5)+age*.76+z
 const dist=radius*r
 points.push({layer:l,x:e.x+Math.cos(angle)*dist,y:e.y+Math.sin(angle)*dist,
 z:Math.max(low,Math.min(high,e.z+(z*.49-.13*age-(e.mix[4]?.23:.06)*travel)*(high-low))),
 spread:0,mix:e.mix,mass:e.q*1100/count,grain:rand()})
 }
 }
 if(cache){
   cache.key=key;cache.points=key?points:null;cache.length=tail?.path?.length
   cache.prefix=key?JSON.stringify(tail.path):null
 }
 for(const p of points){
 const x=p.x*N-.5,y=p.y*N-.5,z=p.z*(D-1)
 const [red,blue,milk,opal,gold,pearl]=p.mix
 const sigma=(fine?.62:bloom?1.45:.87)+Math.min(.9,p.spread)
 const r=Math.ceil(sigma*2)
 for(let k=Math.floor(z);k<=Math.ceil(z);k++){
 for(let j=Math.max(0,Math.floor(y)-r);j<=Math.min(N-1,Math.ceil(y)+r);j++)
 for(let i=Math.max(0,Math.floor(x)-r);i<=Math.min(N-1,Math.ceil(x)+r);i++){
 const f=Math.exp(-((x-i)**2+(y-j)**2)/(2*sigma*sigma))*(1-Math.abs(z-k))*p.mass/(sigma*sigma)
 const b=4*((k*N+j)*N+i)
 out[b]+=red*f;out[b+1]+=blue*f;out[b+2]+=(milk+pearl*.52)*f
 out[b+3]+=(opal+pearl*.65)*f
 if(gold&&p.grain>.985&&Math.abs(x-i)<.58&&Math.abs(y-j)<.58)out[b+3]=-100*gold
 }
 }
 }
 const bytes=new Uint8Array(out.length)
 for(let i=0;i<out.length;i++){
   const v=out[i]
   if(v)bytes[i]=v<0?255:Math.round((i%4===3?160:255)*(1-Math.exp(-v*.18)))
 }
 return bytes
}
