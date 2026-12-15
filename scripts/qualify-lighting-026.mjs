import assert from "node:assert/strict";
import {studies,lightingStudy,lightingCachePrefix} from "../public/press/research/lighting-026.mjs";
assert.equal(lightingStudy("").name,"editorial");
assert.equal(lightingStudy("?lighting=bad").name,"editorial");
assert.equal(lightingStudy("?lighting=baseline").profile,null);
assert.equal(lightingStudy("?optics=legacy&lighting=nocturne").profile,null);
assert.equal(lightingCachePrefix("?optics=legacy"),"");
assert.equal(lightingCachePrefix("?lighting=baseline"),"photon-024-v1:");
const keys=new Set();
for(const [name,p] of Object.entries(studies)){
  assert.equal(lightingStudy("?lighting="+name).profile,p);
  assert(p.fill<1&&p.key>2&&p.rim>0);
  assert(p.roughness>.35&&p.roughness<.55);
  assert(Math.hypot(p.side,p.height+1.35)/p.depth<1.7);
  assert(Object.values(p).every(Number.isFinite));
  keys.add(lightingCachePrefix("?lighting="+name));
}
assert.equal(keys.size,3);
console.log("026 study policy passed");
