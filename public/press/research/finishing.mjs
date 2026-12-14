// FINISHING 016: bounded, deterministic front/back surface authorship.
export const SIZE=128, TOOLS=["buff","abrade","gild","engrave","stamp"], METALS=["gold","silver","copper"], HARDWARE=["none","ring","chain","drop","clasp"];
export const blank=()=>({v:16,ops:[],hardware:"none",metal:"gold"});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
export function validFinish(f){return !!f&&f.v===16&&HARDWARE.includes(f.hardware)&&METALS.includes(f.metal)&&Array.isArray(f.ops)&&f.ops.length<=64&&f.ops.every(o=>o&&TOOLS.includes(o.tool)&&METALS.includes(o.metal)&&[0,1].includes(o.face)&&Array.isArray(o.points)&&o.points.length>=1&&o.points.length<=160&&o.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(unit)));}
export function field(f){
 const n=SIZE, out=new Uint8Array(n*n*2*4);for(let i=0;i<out.length;i+=4)out[i]=128;
 if(!validFinish(f))return out;
 for(const op of f.ops){const {tool,face,points,metal}=op,rad={buff:.082,abrade:.078,gild:.047,engrave:.016,stamp:.055}[tool], m=METALS.indexOf(metal)*127;
 const dab=(x,y)=>{let minX=Math.max(0,Math.floor((x-rad)*n)),maxX=Math.min(n-1,Math.ceil((x+rad)*n)),minY=Math.max(0,Math.floor((y-rad)*n)),maxY=Math.min(n-1,Math.ceil((y+rad)*n));
 for(let j=minY;j<=maxY;j++)for(let i=minX;i<=maxX;i++){
 const dx=((i+.5)/n-x)/rad,dy=((j+.5)/n-y)/rad,d=Math.hypot(dx,dy);if(d>=1)continue;
 let w=(1-d*d)**.75;if(tool==="stamp"){const angle=Math.atan2(dy,dx),rim=.53+.34*Math.cos(angle*5);if(Math.abs(d-rim)>.15)continue;w=1;}
 const k=4*((face*n+j)*n+i);if(tool==="buff")out[k]=Math.round(clamp(out[k]-28*w,0,255));else if(tool==="abrade")out[k]=Math.round(clamp(out[k]+40*w,0,255));else if(tool==="gild"){out[k+1]=Math.round(clamp(out[k+1]+95*w,0,255));out[k+3]=m;}else out[k+2]=Math.round(clamp(out[k+2]+(tool==="stamp"?190:110)*w,0,255));}
 };
 dab(...points[0]);if(tool==="stamp")continue;
 for(let i=1;i<points.length;i++){const [x,y]=points[i-1],[u,v]=points[i],d=Math.hypot(u-x,v-y),steps=Math.max(1,Math.ceil(d/(rad*.38)));for(let j=1;j<=steps;j++)dab(x+(u-x)*j/steps,y+(v-y)*j/steps);}
 }return out;
}
export function variant(c,f,id,now){if(!c?.released||!validFinish(f)||!/^P-[A-Z0-9]+-[A-Z0-9]+$/.test(id)||id===c.id||!Number.isFinite(now)||now<c.released||f.hardware!=="none"&&c.mold!=="Tag")throw Error("Invalid finishing variant");
 const next=JSON.parse(JSON.stringify(c));next.id=id;next.title=(c.title+" · Finished").slice(0,200);next.finishParent=c.id;next.finishCreated=now;next.finishing=JSON.parse(JSON.stringify(f));return next;
}
