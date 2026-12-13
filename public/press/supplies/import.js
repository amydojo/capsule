import {SupplyLibrary} from './library.js';
function parseMeshGLB(buffer){
 const fail=x=>{throw Error(x)}, MAX=384*1024;
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<28||buffer.byteLength>MAX)fail("GLB must be under 384 KiB");
 const dv=new DataView(buffer),u=(i)=>dv.getUint32(i,true);
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==buffer.byteLength||u(16)!==0x4e4f534a)fail("Invalid GLB 2 header");
 const n=u(12),at=20+n;if(n%4||at+8>buffer.byteLength||u(at+4)!==0x004e4942||u(at)+at+8!==buffer.byteLength)fail("Invalid GLB chunks");
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n))),start=at+8,bin=u(at);
 if(j.asset?.version!=="2.0"||j.buffers?.length!==1||j.buffers[0].uri!==undefined||!Number.isInteger(j.buffers[0].byteLength)||j.buffers[0].byteLength>bin||j.buffers[0].byteLength<0)fail("Expected embedded buffer");
 if(j.images?.length||j.textures?.length||j.skins?.length||j.animations?.length||j.extensionsRequired?.length||j.extensionsUsed?.length)fail("Static, untextured mesh only; no animations, skins or extensions");
 if(!Array.isArray(j.nodes)||!Array.isArray(j.meshes)||!Array.isArray(j.scenes)||j.nodes.length>128||j.meshes.length>64||j.accessors?.length>256||j.bufferViews?.length>256)fail("Model complexity exceeds limit");
 const check=(v,len)=>Array.isArray(v)&&v.length===len&&v.every(x=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=1e6);
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const mul=(a,b)=>Array.from({length:16},(_,k)=>{let c=k>>2,r=k%4;return a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3]});
 function transformNode(node){
  if(node.matrix!==undefined){if(!check(node.matrix,16)||node.matrix[3]!==0||node.matrix[7]!==0||node.matrix[11]!==0||node.matrix[15]!==1)fail("Invalid affine transform");return node.matrix}
  let q=node.rotation??[0,0,0,1],s=node.scale??[1,1,1],t=node.translation??[0,0,0];if(!check(q,4)||!check(s,3)||!check(t,3)||s.some(x=>Math.abs(x)<1e-8)||Math.abs(Math.hypot(...q)-1)>.001)fail("Invalid node TRS");
  let [x,y,z,w]=q,[a,b,c]=s;return [(1-2*y*y-2*z*z)*a,(2*x*y+2*z*w)*a,(2*x*z-2*y*w)*a,0,(2*x*y-2*z*w)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*x*w)*b,0,(2*x*z+2*y*w)*c,(2*y*z-2*x*w)*c,(1-2*x*x-2*y*y)*c,0,...t,1]
 }
 function accessor(id,kind){
  if(!Number.isInteger(id))fail("Invalid accessor reference");const a=j.accessors?.[id],v=j.bufferViews?.[a?.bufferView];if(!a||!v||a.sparse||a.normalized||v.buffer!==0||a.type!==kind||!Number.isInteger(a.count)||a.count<1||a.count>45000)fail("Unsupported accessor");
  const len=kind==="VEC3"?3:1,sz={5121:1,5123:2,5125:4,5126:4}[a.componentType];if(!sz||(kind==="VEC3"?a.componentType!==5126:a.componentType===5126))fail("Invalid component type");
  const vo=v.byteOffset??0,ao=a.byteOffset??0,stride=v.byteStride??len*sz;
  if(![vo,ao,stride,v.byteLength].every(Number.isInteger)||vo<0||ao<0||stride<len*sz||stride>252||stride%sz||vo+v.byteLength>j.buffers[0].byteLength||ao+(a.count-1)*stride+len*sz>v.byteLength)fail("Accessor out of bounds");
  let out=[];for(let i=0;i<a.count;i++)for(let k=0;k<len;k++){let p=start+vo+ao+i*stride+k*sz,x=a.componentType===5126?dv.getFloat32(p,true):sz===1?dv.getUint8(p):sz===2?dv.getUint16(p,true):dv.getUint32(p,true);if(!Number.isFinite(x)||Math.abs(x)>1e8)fail("Nonfinite or extreme coordinate");out.push(x)}return out
 }
 const parts=[],visited=new Set();let triangles=0;
 function walk(id,parent,depth){
  if(!Number.isInteger(id)||visited.has(id)||depth>32||!j.nodes[id])fail("Invalid node hierarchy");visited.add(id);let node=j.nodes[id];if(node.skin!==undefined||node.weights||node.extensions)fail("Unsupported node");let m=mul(parent,transformNode(node));if(!m.every(Number.isFinite))fail("Invalid transform");
  let det=m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);if(Math.abs(det)<1e-20)fail("Singular transform");
  if(node.mesh!==undefined){const mesh=j.meshes[node.mesh];if(!mesh||!Array.isArray(mesh.primitives)||mesh.primitives.length>32||mesh.weights)fail("Invalid mesh");
   for(const p of mesh.primitives){if((p.mode??4)!==4||p.targets||p.extensions)fail("Only static triangle primitives supported");const pos=accessor(p.attributes?.POSITION,"VEC3"),idx=p.indices===undefined?Array.from({length:pos.length/3},(_,k)=>k):accessor(p.indices,"SCALAR");if(idx.length%3||idx.some(k=>k>=pos.length/3))fail("Invalid triangle index");triangles+=idx.length/3;if(triangles>12000||parts.length>=64)fail("12,000 triangle / 64 primitive limit");
    for(let k=0;k<pos.length;k+=3){let [x,y,z]=pos.slice(k,k+3);pos[k]=m[0]*x+m[4]*y+m[8]*z+m[12];pos[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];pos[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]}
    if(!pos.every(Number.isFinite))fail("Invalid transformed vertex");
    if(det<0)for(let k=0;k<idx.length;k+=3)[idx[k+1],idx[k+2]]=[idx[k+2],idx[k+1]];
    let material=j.materials?.[p.material]??{},pbr=material.pbrMetallicRoughness??{},color=pbr.baseColorFactor??[.65,.65,.65,1],metal=pbr.metallicFactor??1,rough=pbr.roughnessFactor??1;
    if(material.extensions||material.alphaMode&&material.alphaMode!=="OPAQUE"||!check(color,4)||color.some(x=>x<0||x>1)||color[3]!==1||![metal,rough].every(x=>Number.isFinite(x)&&x>=0&&x<=1))fail("Unsupported material");
    parts.push({p:pos,i:idx,material:{baseColorFactor:color,metallicFactor:metal,roughnessFactor:rough}})
   }
  }
  if(node.children!==undefined&&!Array.isArray(node.children))fail("Invalid children");for(const child of node.children||[])walk(child,m,depth+1)
 }
 let scene=j.scenes[j.scene??0];if(!scene||!Array.isArray(scene.nodes))fail("Invalid scene");for(const id of scene.nodes)walk(id,identity,0);if(!triangles)fail("No triangles");
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let part of parts)for(let k=0;k<part.p.length;k++){let i=k%3;lo[i]=Math.min(lo[i],part.p[k]);hi[i]=Math.max(hi[i],part.p[k])}let dims=hi.map((x,i)=>x-lo[i]),scale=Math.max(...dims);if(!Number.isFinite(scale)||scale<1e-10)fail("Degenerate model bounds");
 for(let p of parts){p.p=p.p.map((x,k)=>(x-(lo[k%3]+hi[k%3])/2)/scale);let clean=[];for(let k=0;k<p.i.length;k+=3){let ids=p.i.slice(k,k+3),[a,b,c]=ids.map(i=>p.p.slice(i*3,i*3+3)),x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]);if(Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])>1e-10)clean.push(...ids)}p.i=clean}let good=parts.filter(p=>p.i.length);if(!good.length)fail("No nondegenerate faces");return {parts:good,triangles:good.reduce((s,p)=>s+p.i.length/3,0),dimensions:dims.map(x=>x/scale)}
}
function encode64(buf){let b=new Uint8Array(buf),s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
function decode64(s){if(typeof s!=="string"||s.length>524288||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error("Invalid embedded GLB");let raw=atob(s);return Uint8Array.from(raw,x=>x.charCodeAt(0)).buffer}
export {SupplyLibrary,parseMeshGLB,encode64,decode64};
