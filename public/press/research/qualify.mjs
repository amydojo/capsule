import {simulate,specimen} from './cure.mjs';
function qualify(simulate,recipe){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 let prev=0;for(let t=0;t<=168;t+=2){const s=simulate(recipe,t);assert(s.layers[0].a>=prev,"monotonic");prev=s.layers[0].a;for(const p of s.layers){assert(Number.isFinite(p.T)&&p.a>=0&&p.a<=1,"finite");assert(p.particles.every(q=>q.z>=0&&q.z<=1),"bounded");}}
 const a=simulate(recipe,24),b=simulate(recipe,24);assert(JSON.stringify(a)===JSON.stringify(b),"deterministic");assert(simulate(recipe,7).layers.length===1,"future pour excluded");assert(a.layers[0].a>a.layers[1].a,"independent age");assert(simulate({...recipe,ambient:30},10).layers[0].a>simulate({...recipe,ambient:18},10).layers[0].a,"thermal response");assert(!simulate(recipe,0).demoldReady,"early release");assert(simulate(recipe,168).demoldReady,"late release");const s=simulate(recipe,48),e=simulate(recipe,72);assert(s.layers[0].gelAt!==null&&s.layers[0].mobility===0,"gel");assert(JSON.stringify(s.layers[0].particles)===JSON.stringify(e.layers[0].particles),"post gel arrest");return {sampledStates:85,deterministic:true,gelAt:s.layers[0].gelAt,first24:a.layers.map(p=>({a:p.a,T:p.T,phase:p.phase})),demold168:e.demoldReady};
}
console.log(JSON.stringify(qualify(simulate,specimen),null,2));
