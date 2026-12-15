// CHIAROSCURO 026 — photographic studies, not new operator controls.
const make=(p)=>Object.freeze(p);
export const studies=Object.freeze({
  ceramic:make({keyColor:0xfff4df,rimColor:0xff4826,key:2.75,fill:.62,rim:1.18,exposure:1.03,side:4.1,height:2.8,depth:4.2,backdrop:0xf3efe4,silicone:0x696b77,base:0xb5b5b9,roughness:.43,edge:.68,shadow:.39,spread:.011,pool:.24}),
  editorial:make({keyColor:0xffe4c4,rimColor:0xffe2b5,key:2.85,fill:.56,rim:1.05,exposure:1.02,side:4.1,height:2.8,depth:4.2,backdrop:0xe2d5c5,silicone:0x656d70,base:0xa5aaa7,roughness:.43,edge:.68,shadow:.39,spread:.011,pool:.24}),
  sculptural:make({keyColor:0xf5f6ff,rimColor:0xf3e5d5,key:2.65,fill:.65,rim:.85,exposure:1.04,side:3.9,height:3.1,depth:4.4,backdrop:0xe0e1dc,silicone:0x666e72,base:0xa4aaa9,roughness:.46,edge:.53,shadow:.35,spread:.012,pool:.18}),
  nocturne:make({keyColor:0xffd3a0,rimColor:0xb4d8ff,key:3.25,fill:.36,rim:1.35,exposure:1.05,side:4.3,height:2.4,depth:4.1,backdrop:0x999693,silicone:0x697176,base:0x9b9e9f,roughness:.42,edge:.88,shadow:.43,spread:.010,pool:.30})
});
export function lightingStudy(search=""){
  const q=new URLSearchParams(search),name=q.get("lighting");
  if(q.get("optics")==="legacy"||name==="baseline")return {name:"baseline",profile:null};
  const selected=!name?"ceramic":Object.hasOwn(studies,name)?name:"editorial";
  return {name:selected,profile:studies[selected]};
}
export function lightingCachePrefix(search=""){
  const {name}=lightingStudy(search);
  const q=new URLSearchParams(search);
  return q.get("optics")==="legacy"?"":name==="baseline"?"photon-024-v1:":"chiaroscuro-026-v1:"+name+":";
}
