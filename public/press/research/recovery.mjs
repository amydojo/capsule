import {validFinish} from "./finishing.mjs";
import {valid} from "./alchemy.mjs";
// Recovery validates, never migrates. The original JSON is the record.
export function validatePressing(c,{molds,validShape,getSupply,parseModel}){
 const fail=m=>{throw Error("Invalid pressing: "+m)},num=(x,a,b)=>typeof x==="number"&&Number.isFinite(x)&&x>=a&&x<=b,plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
 if(!plain(c)||JSON.stringify(c).length>4000000)fail("size or root");
 if(typeof c.id!=="string"||!/^P-[A-Z0-9]+-[A-Z0-9]+$/.test(c.id))fail("identity");
 if(typeof c.title!=="string"||c.title.length>200||!molds.includes(c.mold)||!["Clear","Milk","Opal"].includes(c.material))fail("identity or material");
 if(![undefined,"press-004","press-006","press-007","press-008"].includes(c.renderer)||!["matter-001-dimensionless","matter-cure-009-studio"].includes(c.version))fail("unsupported version");
 if(c.version==="matter-cure-009-studio"&&c.renderer!=="press-008")fail("renderer mismatch");
 if(c.profile!==undefined&&!["Thin","Classic","Chunky"].includes(c.profile))fail("profile");
 if(c.mold==="Custom"&&!validShape(c.customShape))fail("custom contour");
 if(!num(c.started,1,8640000000000000)||!num(c.released,c.started,8640000000000000)||!num(c.duration,0,86400000)||c.fill!==1||!num(c.seed,0,4294967295)||!Number.isInteger(c.seed))fail("manufacturing record");
 for(const k of ["density","sparkle","bubbles"])if(!num(c[k],0,1))fail(k);
 if(!num(c.stir,0,1000000)||typeof c.pigment!=="string"||!/^#[0-9a-f]{6}$/i.test(c.pigment))fail("mix");
 if(c.layers!==undefined){if(!Array.isArray(c.layers)||!c.layers.length||c.layers.length>3)fail("layers");let prev=0;for(const l of c.layers){if(!plain(l)||!num(l.end,prev,1)||l.end<=prev||!/^#[0-9a-f]{6}$/i.test(l.pigment)||l.pouredAt!==undefined&&!num(l.pouredAt,1,c.started))fail("layer");prev=l.end}if(prev!==1)fail("fill");}
 if(!Array.isArray(c.objects)||c.objects.length>8)fail("inclusions");
 for(const o of c.objects){if(!plain(o)||!["remy","chain","eye","bead","image","text","supply","model"].includes(o.kind)||!num(o.x,-1,1)||!num(o.y,-1,1)||!num(o.size,.1,3)||!num(o.rot,-360,360)||o.depth!==undefined&&!num(o.depth,0,1))fail("inclusion geometry");
 if(o.kind==="image"&&(typeof o.src!=="string"||o.src.length>2000000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(o.src)))fail("image source");
 if(o.kind==="text"&&(typeof o.text!=="string"||o.text.length>200))fail("text");
 if(o.kind==="supply"&&(o.assetVersion!==1||!getSupply(o.assetId)))fail("versioned supply");
 if(o.kind==="model"){if(typeof o.glb!=="string"||o.glb.length>2000000||!/^[A-Za-z0-9+/=]+$/.test(o.glb))fail("model source");parseModel(o.glb);}
 }
 const s=c.finalState;if(!plain(s)||!num(s.f,0,1)||!num(s.alpha,0,1)||!num(s.travel,0,1)||!num(s.mobility,0,1))fail("final state");
 if(c.version==="matter-cure-009-studio"){
 const r=c.cureRecipe;if(!plain(r)||!num(r.ambient,10,40)||!num(r.depthMm,2,60)||!num(r.sealHour,0,72)||!Array.isArray(r.pours)||r.pours.length<1||r.pours.length>3||s.model!==c.version||s.ready!==true||s.f!==1)fail("cure provenance");
 let prev=0,total=0;const ids=new Set();for(const p of r.pours){if(!plain(p)||!num(p.at,prev,r.sealHour)||!num(p.fraction,0,1)||p.fraction<=0||!Array.isArray(p.particles)||p.particles.length>53)fail("cure pour");prev=p.at;total+=p.fraction;for(const q of p.particles){if(!plain(q)||!num(q.z,0,1)||!num(q.radiusMm,.000001,5)||!num(q.density,0,20000)||!["bubble","inclusion"].includes(q.kind)||!Number.isInteger(q.id))fail("cure particle");if(q.kind==="inclusion"){if(!num(q.id,0,c.objects.length-1)||ids.has(q.id))fail("inclusion identity");ids.add(q.id);}else if(!num(q.x,-1,1)||!num(q.y,-1,1)||!num(q.r,0,.1))fail("bubble");}}
 if(Math.abs(total-1)>1e-6||ids.size!==c.objects.length||!Array.isArray(s.inclusions)||s.inclusions.length!==c.objects.length||!Array.isArray(s.particles)||s.particles.length>45||!Array.isArray(s.layers)||s.layers.length!==r.pours.length)fail("snapshot cardinality");
 const seen=new Set();for(const q of s.inclusions){if(!plain(q)||!Number.isInteger(q.id)||!ids.has(q.id)||seen.has(q.id)||!num(q.depth,0,1))fail("snapshot inclusion");seen.add(q.id);}
 for(const q of s.particles)if(!plain(q)||q.kind!=="bubble"||!num(q.depth,0,1)||!num(q.x,-1,1)||!num(q.y,-1,1)||!num(q.r,0,.1))fail("snapshot bubble");
 for(const p of s.layers)if(!plain(p)||!num(p.a,0,1)||!num(p.rigidity,0,1)||!num(p.temperature,0,100)||!num(p.at,0,r.sealHour))fail("snapshot layer");
 }
 if(c.alchemy&&!valid(c.alchemy))fail("material composition");
 if(c.finishing!==undefined||c.finishParent!==undefined||c.finishCreated!==undefined){if(!validFinish(c.finishing)||typeof c.finishParent!=="string"||!/^P-[A-Z0-9]+-[A-Z0-9]+$/.test(c.finishParent)||c.finishParent===c.id||!num(c.finishCreated,c.released,8640000000000000)||c.finishing.hardware!=="none"&&c.mold!=="Tag")fail("finishing provenance");}
 return c;
}
export function equivalent(a,b){const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;return JSON.stringify(stable(a))===JSON.stringify(stable(b));}
