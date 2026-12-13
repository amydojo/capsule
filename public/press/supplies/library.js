// Original procedural asset pack. No external dependencies.
function library(){
const PI=Math.PI,T=2*PI;
const mat={
gold:{baseColorFactor:[.72,.47,.17,1],metallicFactor:1,roughnessFactor:.23},
silver:{baseColorFactor:[.70,.76,.81,1],metallicFactor:1,roughnessFactor:.23},
pearl:{baseColorFactor:[.92,.83,.86,1],metallicFactor:.12,roughnessFactor:.24},
cream:{baseColorFactor:[.94,.88,.68,1],metallicFactor:0,roughnessFactor:.72},
blue:{baseColorFactor:[.035,.18,.55,1],metallicFactor:.1,roughnessFactor:.24},
cyan:{baseColorFactor:[.10,.65,.74,1],metallicFactor:.1,roughnessFactor:.24},
ink:{baseColorFactor:[.028,.038,.045,1],metallicFactor:0,roughnessFactor:.4},
leaf:{baseColorFactor:[.26,.38,.14,1],metallicFactor:0,roughnessFactor:.8},
petal:{baseColorFactor:[.70,.28,.35,1],metallicFactor:0,roughnessFactor:.77},
pink:{baseColorFactor:[.75,.38,.49,1],metallicFactor:.2,roughnessFactor:.25},
jade:{baseColorFactor:[.18,.49,.42,1],metallicFactor:.15,roughnessFactor:.27},
ivory:{baseColorFactor:[.84,.78,.65,1],metallicFactor:0,roughnessFactor:.6},
amber:{baseColorFactor:[.78,.41,.09,1],metallicFactor:.32,roughnessFactor:.25}
};
const norm=v=>{let l=Math.hypot(...v)||1;return v.map(x=>x/l)}, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),sub=(a,b)=>a.map((v,i)=>v-b[i]);
function mesh(m){return{material:m,p:[],n:[],i:[]}}
function grid(m,nu,nv,fn,reverse=false){let a=mesh(m);for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){let q=fn(u/nu,v/nv);a.p.push(...q[0]);a.n.push(...norm(q[1]))}for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){let j=v*(nu+1)+u,k=j+nu+1;if(reverse)a.i.push(j,k,j+1,j+1,k,k+1);else a.i.push(j,j+1,k,j+1,k+1,k)}return a}
function tr(m,p=[0,0,0],r=0,tilt=0){let c=Math.cos(r),s=Math.sin(r),d=Math.cos(tilt),e=Math.sin(tilt);const rot=([x,y,z])=>[x*c-(y*d-z*e)*s,x*s+(y*d-z*e)*c,y*e+z*d];for(let i=0;i<m.p.length;i+=3){m.p.splice(i,3,...add(rot(m.p.slice(i,i+3)),p));m.n.splice(i,3,...rot(m.n.slice(i,i+3)))}return m}
function sphere(m,x,y,z,nu=24,nv=12){return grid(m,nu,nv,(u,v)=>{let a=u*T,b=v*PI,q=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return [[q[0]*x,q[1]*y,q[2]*z],[q[0]/x,q[1]/y,q[2]/z]]},true)}
function ring(m,rx,ry,t,nu=32,nv=10){return grid(m,nu,nv,(u,v)=>{let a=u*T,b=v*T,c=Math.cos(a),s=Math.sin(a),q=Math.cos(b),w=Math.sin(b),n=norm([c/rx,s/ry,0]);return [[rx*c+t*q*n[0],ry*s+t*q*n[1],t*w],[q*n[0],q*n[1],w]]})}
function tube(m,points,r=.02,n=8){return grid(m,n,points.length-1,(u,v)=>{let j=Math.round(v*(points.length-1)),p=points[j],d=norm(sub(points[Math.min(points.length-1,j+1)],points[Math.max(0,j-1)])),a=norm(cross(d,Math.abs(d[2])<.8?[0,0,1]:[0,1,0])),b=cross(d,a),q=add(mul(a,Math.cos(u*T)),mul(b,Math.sin(u*T)));return [add(p,mul(q,r)),q]},true)}
function facet(m,rows,sides=8){let a=mesh(m);for(let j=0;j<rows.length-1;j++)for(let k=0;k<sides;k++){let v=(row,l)=>{let [r,z,shift]=rows[row],t=l*T/sides+shift;return [r*Math.cos(t),r*Math.sin(t),z]},p=v(j,k),q=v(j,k+1),r=v(j+1,k+1),s=v(j+1,k);for(let t of [[p,q,r],[p,r,s]]){let n=norm(cross(sub(t[1],t[0]),sub(t[2],t[0])));if(Math.hypot(...cross(sub(t[1],t[0]),sub(t[2],t[0])))<1e-9)continue;let i=a.p.length/3;for(let x of t){a.p.push(...x);a.n.push(...n)}a.i.push(i,i+1,i+2)}}return a}
function plate(m,points,z=.025){let a=mesh(m);const tri=(p,q,r)=>{let n=norm(cross(sub(q,p),sub(r,p))),k=a.p.length/3;for(let v of [p,q,r]){a.p.push(...v);a.n.push(...n)}a.i.push(k,k+1,k+2)};let n=points.length;for(let i=0;i<n;i++){let p=points[i],q=points[(i+1)%n],u=[...p,z],v=[...q,z],w=[...p,-z],t=[...q,-z];tri([0,0,z],u,v);tri([0,0,-z],t,w);tri(u,w,t);tri(u,t,v)}return a}
const outline=(n,f)=>Array.from({length:n},(_,i)=>f(i*T/n));
const assets=[];
function addAsset(id,name,group,parts,desc,mm,physics){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let m of parts)for(let i=0;i<m.p.length;i++) {let k=i%3;lo[k]=Math.min(lo[k],m.p[i]);hi[k]=Math.max(hi[k],m.p[i])}// Repair winding to agree with explicit surface normals and remove pole degeneracies.
for(const m of parts){let clean=[];for(let j=0;j<m.i.length;j+=3){let ids=m.i.slice(j,j+3),[a,b,c]=ids.map(k=>m.p.slice(k*3,k*3+3)),cr=cross(sub(b,a),sub(c,a));if(Math.hypot(...cr)<1e-10)continue;let n=ids.map(k=>m.n.slice(k*3,k*3+3)).reduce(add,[0,0,0]);if(cr.reduce((s,x,k)=>s+x*n[k],0)<0)[ids[1],ids[2]]=[ids[2],ids[1]];clean.push(...ids)}m.i=clean}
let c=lo.map((x,i)=>(x+hi[i])/2),size=hi.map((x,i)=>x-lo[i]),scale=mm/Math.max(...size);for(let m of parts)for(let i=0;i<m.p.length;i++)m.p[i]=(m.p[i]-c[i%3])*scale/1000;assets.push({id,name,group,desc,dimensionsMm:size.map(x=>+(x*scale).toFixed(3)),physics,parts,triangles:parts.reduce((s,m)=>s+m.i.length/3,0),source:"Original procedural geometry / MAPO DOFU INDUSTRIES",version:1})}
const metal={densityClass:"heavy",porous:false},org={densityClass:"light",porous:true},solid={densityClass:"medium",porous:false};
addAsset("jumpring-gold","Open jump ring","Hardware",[tube("gold",Array.from({length:46},(_,i)=>{let a=.18+i/45*(T-.36);return [.35*Math.cos(a),.35*Math.sin(a),0]}),.055)],"Open-ended polished gold-tone hardware.",6,metal);
addAsset("chain-oval","Oval chain","Hardware",Array.from({length:6},(_,i)=>tr(ring("gold",.20,.105,.034,24,8),[(i-2.5)*.28,Math.sin(i*.7)*.06,0],i%2?.3:-.3,i%2?1.17:0)),"Six interlinked-style oval links; rigid decorative assembly.",22,metal);
addAsset("chain-silver","Silver cable","Hardware",Array.from({length:5},(_,i)=>tr(ring("silver",.18,.13,.032,24,8),[(i-2)*.25,0,0],i%2?.25:-.25,i%2?1.12:0)),"Alternating silver-tone cable links.",16,metal);
addAsset("washer","Machined washer","Hardware",[ring("silver",.31,.31,.085,40,8)],"Rounded metallic washer.",8,metal);
addAsset("pearl-round","Lustre pearl","Jewels",[sphere("pearl",.35,.35,.35)],"Spherical pearl with smooth geometric surface.",5,solid);
addAsset("pearl-baroque","Baroque pearl","Jewels",[grid("pearl",32,16,(u,v)=>{let a=u*T,b=v*PI,q=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)],r=1+.08*Math.sin(5*a)*Math.sin(b)**2+.09*Math.cos(3*b);return [[q[0]*.29*r,q[1]*.43*r,q[2]*.25*r],q]},true)],"Irregular freshwater-inspired pearl.",8,solid);
addAsset("eye","Evil eye","Jewels",[sphere("blue",.40,.40,.12),tr(sphere("cream",.29,.29,.05),[0,0,.092]),tr(sphere("cyan",.19,.19,.035),[0,0,.13]),tr(sphere("ink",.093,.093,.02),[0,0,.16])],"Layered dimensional concentric amulet.",8,solid);
addAsset("rose-gem","Rose cut","Jewels",[facet("pink",[[0,-.22,0],[.36,-.065,0],[.36,.035,0],[.20,.19,PI/8],[0,.21,0]],8)],"Faceted rose-colored solid; not a calibrated gemstone shader.",7,solid);
addAsset("amber-gem","Amber point","Jewels",[facet("amber",[[0,-.36,0],[.27,-.10,0],[.27,.21,0],[0,.42,0]],6)],"Six-sided faceted miniature mineral.",9,solid);
addAsset("gold-star","Star fragment","Fragments",[plate("gold",outline(10,t=>{let j=Math.round(t/T*10),r=j%2?.19:.42;return [r*Math.cos(t+PI/2),r*Math.sin(t+PI/2)]}),.035)],"Five-point pressed metal charm.",7,metal);
addAsset("foil-shard","Folded foil","Fragments",[plate("gold",[[.42,.02],[.09,.32],[-.25,.16],[-.37,-.22],[.05,-.29]],.012)],"Thin irregular metal fragment.",6,metal);
let stem=[tube("leaf",Array.from({length:18},(_,i)=>[.06*Math.sin(i/17*PI),-.55+i/17*1.1,0]),.015)];
for(let i=0;i<7;i++){let side=i%2?1:-1,y=-.42+i*.13;stem.push(tr(sphere("leaf",.07,.20,.012,16,8),[side*.125,y+.09,0],side*-.78))}
addAsset("fern","Pressed fern","Botanicals",stem,"Stylized flattened botanical geometry, not a scan.",14,org);
let flower=[sphere("amber",.105,.105,.04,20,10)];for(let i=0;i<5;i++){let a=i*T/5;flower.push(tr(sphere("petal",.115,.22,.025,20,10),[-.23*Math.sin(a),.23*Math.cos(a),0],a))}
addAsset("flower","Pressed blossom","Botanicals",flower,"Five softly raised petals and a golden center; stylized.",11,org);
let loops=[];for(let j=0;j<3;j++)loops.push(tube("jade",Array.from({length:81},(_,i)=>{let t=i/80*T,a=t+j*T/3;return [.37*Math.cos(a)*(1+.14*Math.cos(3*t)),.30*Math.sin(a),.13*Math.sin(2*t+j)]}),.025,8));
addAsset("orbit-knot","Orbit knot","Miniatures",loops,"Original abstract spatial miniature; not an imported HOVER BONE recording.",10,solid);
const get=id=>assets.find(a=>a.id===id);
function glb(a){
 let chunks=[],views=[],accessors=[],offset=0;const push=(arr,target)=>{let b=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength);let padding=(4-b.length%4)%4;let v=views.length;views.push({buffer:0,byteOffset:offset,byteLength:b.length,target});chunks.push(b,new Uint8Array(padding));offset+=b.length+padding;return v};
 let materials=[],primitives=[];for(let p of a.parts){let m=materials.findIndex(x=>x.name===p.material);if(m<0){m=materials.length;materials.push({name:p.material,pbrMetallicRoughness:mat[p.material],doubleSided:true})}
 let xyz=new Float32Array(p.p),normals=new Float32Array(p.n),idx=new Uint16Array(p.i),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<xyz.length;i++){let k=i%3;lo[k]=Math.min(lo[k],xyz[i]);hi[k]=Math.max(hi[k],xyz[i])}
 let pos=accessors.length;accessors.push({bufferView:push(xyz,34962),componentType:5126,count:xyz.length/3,type:"VEC3",min:lo,max:hi});let nor=accessors.length;accessors.push({bufferView:push(normals,34962),componentType:5126,count:normals.length/3,type:"VEC3"});let ind=accessors.length;accessors.push({bufferView:push(idx,34963),componentType:5123,count:idx.length,type:"SCALAR"});primitives.push({attributes:{POSITION:pos,NORMAL:nor},indices:ind,material:m,mode:4})}
 let model={asset:{version:"2.0",generator:"CAPSULE PRESS Inclusion Library 007"},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:a.name}],meshes:[{primitives}],materials,buffers:[{byteLength:offset}],bufferViews:views,accessors,extras:{supplyId:a.id,supplyVersion:a.version,dimensionsMm:a.dimensionsMm,source:a.source,physics:a.physics}};
 let str=JSON.stringify(model),j=new TextEncoder().encode(str),jp=(4-j.length%4)%4,total=12+8+j.length+jp+8+offset,buf=new ArrayBuffer(total),dv=new DataView(buf),bytes=new Uint8Array(buf);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,j.length+jp,true);dv.setUint32(16,0x4e4f534a,true);bytes.set(j,20);bytes.fill(32,20+j.length,20+j.length+jp);let p=20+j.length+jp;dv.setUint32(p,offset,true);dv.setUint32(p+4,0x004e4942,true);p+=8;for(let c of chunks){bytes.set(c,p);p+=c.length}return buf
}
function inspectGLB(buf){if(!(buf instanceof ArrayBuffer)||buf.byteLength<28||buf.byteLength>8*1024*1024)throw Error("Expected a GLB under 8 MiB");let d=new DataView(buf);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==buf.byteLength)throw Error("Invalid GLB header");let n=d.getUint32(12,true);if(n%4||n+28>buf.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error("Invalid JSON chunk");let j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),p=20+n,b=d.getUint32(p,true);if(b%4||p+8+b!==buf.byteLength||d.getUint32(p+4,true)!==0x004e4942)throw Error("Expected one embedded BIN chunk");if(j.asset?.version!=="2.0"||j.buffers?.length!==1||j.buffers[0].uri!==undefined||j.buffers[0].byteLength>b||j.images?.some(i=>i.uri!==undefined)||j.extensionsRequired?.length)throw Error("Only self-contained GLB without required extensions is admitted");let triangles=0;for(let m of j.meshes||[])for(let q of m.primitives||[]){if((q.mode??4)!==4)throw Error("Only triangles supported");let pos=j.accessors?.[q.attributes?.POSITION],idx=q.indices===undefined?pos:j.accessors?.[q.indices];if(!pos||pos.type!=="VEC3"||pos.componentType!==5126||!idx||!Number.isInteger(idx.count)||idx.count%3||idx.count<3)throw Error("Invalid geometry accessor");triangles+=idx.count/3}if(triangles<1||triangles>50000)throw Error("Triangle budget: 1–50,000");for(let v of j.bufferViews||[]){let o=v.byteOffset??0;if(v.buffer!==0||!Number.isInteger(o)||!Number.isInteger(v.byteLength)||o<0||v.byteLength<0||o+v.byteLength>j.buffers[0].byteLength)throw Error("Invalid buffer bounds")}return {triangles,bytes:buf.byteLength,name:j.nodes?.[0]?.name||"Imported model",note:"Container preflight only; full geometry validation and renderer compatibility still required."}}
return {assets,mat,get,glb,inspectGLB};
}
export const SupplyLibrary=library();
