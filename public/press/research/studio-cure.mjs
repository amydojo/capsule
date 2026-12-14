import {simulate} from "./cure.mjs";
export const VERSION="matter-cure-009-studio";
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
export function makeRecipe(c){
 const raw=c.layers?.length?c.layers:[{end:1}], ends=[];let last=0;
 for(const l of raw){const end=clamp(Number(l.end));if(!Number.isFinite(end)||end<=last)continue;ends.push({...l,end,fraction:end-last});last=end;}
 if(last<1)ends.push({end:1,fraction:1-last});
 const duration=c.duration, scale=duration>0?24/duration:0;
 const ages=ends.map(l=>clamp((c.started-(Number.isFinite(l.pouredAt)?l.pouredAt:c.started))*scale,0,72)),maxAge=Math.max(...ages);
 // Guard monotonic pour order even if the device clock changed.
 let at=0;const pours=ends.map((l,i)=>{at=Math.max(at,maxAge-ages[i]);return {at,fraction:l.fraction,particles:[]}});
 function place(depth,particle){let base=0;for(let i=0;i<pours.length;i++){const p=pours[i],end=base+p.fraction;if(depth<=end||i===pours.length-1){p.particles.push({...particle,z:clamp((depth-base)/p.fraction)});return}base=end;}}
 const r=rng(c.seed^0x314c2a91);
 for(let i=0;i<Math.round(clamp(c.bubbles??0)*45);i++){const depth=r(),x=(r()-.5)*1.52,y=(r()-.5)*1.64,rad=.008+r()*.025;place(depth,{kind:"bubble",id:i,x,y,r:rad,radiusMm:.002+rad*.5,density:1});}
 c.objects.forEach((o,i)=>{const depth=clamp(o.depth??(.22+(i%4)*.18)),heavy=o.kind==="chain"||o.kind==="bead"||o.kind==="supply"||o.kind==="model";place(depth,{kind:"inclusion",id:i,radiusMm:heavy?.012:.007,density:heavy?2300:930,anchored:!o.float});});
 return {ambient:23,depthMm:18,sealHour:maxAge,pours};
}
const cache=new Map();
export function snapshot(c,now){
 if(c.released&&c.finalState?.model===VERSION)return c.finalState;
 const recipe=c.cureRecipe,elapsed=Math.max(0,now-c.started);
 const age=c.duration===0?168:Math.min(264,24*elapsed/c.duration);
 const quantizedAge=Math.floor(age*4)/4;
 const hours=Math.min(336,recipe.sealHour+quantizedAge);
 const key=JSON.stringify([recipe,hours,c.duration===0||elapsed>=c.duration]);
 const hit=cache.get(c.id);if(hit?.key===key)return hit.value;
 const model=simulate(recipe,hours), layers=model.layers, ready=model.demoldReady&&(c.duration===0||elapsed>=c.duration);
 let base=0,alpha=0,mobility=0,travel=0,particles=[],inclusions=[];
 for(const p of layers){alpha+=p.a*p.fraction;mobility+=p.mobility*p.fraction;travel+=p.travel*p.fraction;
 for(const q of p.particles){const depth=clamp(base+q.z*p.fraction);if(q.kind==="bubble"&&!q.escaped)particles.push({kind:q.kind,x:q.x,y:q.y,r:q.r,depth});else if(q.kind==="inclusion")inclusions.push({id:q.id,depth});}base+=p.fraction;}
 const value={model:VERSION,hours,age:quantizedAge,f:ready?1:Math.min(.999,quantizedAge/24),alpha,mobility,travel:clamp(travel/3),gel:layers.every(p=>p.mobility===0),viscosity:null,ready,phase:layers.reduce((a,p)=>p.a<a.a?p:a,layers[0]).phase,temperature:Math.max(...layers.map(p=>p.T)),particles,inclusions,layers:layers.map(p=>({at:p.at,a:p.a,...(c.alchemy?{travel:p.travel}:{}),phase:p.phase,temperature:p.T,rigidity:p.rigidity}))};
 cache.set(c.id,{key,value});if(cache.size>32)cache.delete(cache.keys().next().value);return value;
}
