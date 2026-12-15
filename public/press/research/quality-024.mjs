// Display-only adaptive quality; archival renders bypass this policy.
export const LEVELS=[390,480,576,672,780,832,960,1040];
export function createQuality(){
 const profiles=new Map();let active=null,width=780,mode=null;
 const profile=key=>{if(!profiles.has(key))profiles.set(key,{level:null,over:0,under:0,ema:null});return profiles.get(key)};
 return {
  choose({moving=false,target=780,complex=false,fixed=0}={}){
   if(fixed)return {width:fixed,samples:18,refining:false,fixed:true};
   const max=Math.max(0,LEVELS.findLastIndex(x=>x<=target)),key=complex?"volume":"plain",p=profile(key);
   if(p.level===null)p.level=Math.max(0,max-(complex?1:0));
   p.level=Math.min(p.level,max);
   if(moving){if(active!==key||mode!=="moving"){p.over=p.under=0;p.ema=null}width=LEVELS[p.level];mode="moving"}
   else if(active===key&&mode!=="still"&&width<target){width=Math.min(target,LEVELS.find(x=>x>width)??target);mode=width===target?"still":"recover"}
   else{width=target;mode="still"}
   active=key;
   return {width,samples:moving&&complex?(width<=480?10:width<=576?14:18):18,refining:!moving&&width<target,key,moving};
  },
  observe(q,ms){
   if(!q?.moving||q.fixed||!Number.isFinite(ms)||ms<=0)return;
   const p=profile(q.key);if(LEVELS[p.level]!==q.width)return;
   p.ema=p.ema===null?ms:p.ema*.65+ms*.35;
   if(p.ema>30){p.over++;p.under=0}
   else if(p.ema<12){p.under++;p.over=0}
   else p.over=p.under=0;
   if(p.over>=3&&p.level>0){p.level--;p.over=p.under=0;p.ema=null}
   if(p.under>=12&&p.level<LEVELS.length-1){p.level++;p.over=p.under=0;p.ema=null}
  }
 }
}
