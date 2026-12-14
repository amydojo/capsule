"use strict";
function validatePressing(input){
 const fail=s=>{throw Error(s)},isNum=(v,lo,hi)=>typeof v==="number"&&Number.isFinite(v)&&v>=lo&&v<=hi;
 if(!input||typeof input!=="object"||Array.isArray(input))fail("Expected a pressing record");
 const c=input;if(c.version!=="matter-001-dimensionless")fail("Unsupported simulation version");
 if(typeof c.id!=="string"||!/^P-[A-Z0-9]{1,20}-[A-Z0-9]{4}$/.test(c.id))fail("Invalid pressing ID");
 if(typeof c.title!=="string"||!c.title.trim()||c.title.length>80)fail("Invalid name");
 if(!(globalThis.MoldAtelier?.names||["Tag","Card","Orb","Droplet"]).includes(c.mold)||!["Clear","Milk","Opal"].includes(c.material))fail("Unknown mold or resin");
 if(typeof c.pigment!=="string"||!/^#[0-9a-fA-F]{6}$/.test(c.pigment))fail("Invalid pigment");
 for(let k of ["density","sparkle","bubbles"])if(!isNum(c[k],0,1))fail("Invalid "+k);
 if(!Number.isInteger(c.seed)||!isNum(c.seed,0,4294967295)||!isNum(c.stir,0,100000)||c.fill!==1)fail("Invalid recipe parameters");
 if(![0,300000,3600000,28800000].includes(c.duration)||!isNum(c.started,1,8.64e15)||!isNum(c.released,c.started+c.duration,8.64e15))fail("Expected a released pressing with valid timestamps");
 if(!Array.isArray(c.objects)||c.objects.length>8)fail("Invalid inclusion list");
 const objects=c.objects.map(o=>{if(!o||!["remy","chain","bead","eye","image","text","supply","model"].includes(o.kind))fail("Unknown inclusion");
 if(!isNum(o.x,-.66,.66)||!isNum(o.y,-.65,.65)||!isNum(o.size,.35,1.8)||!isNum(o.rot,-180,180))fail("Invalid inclusion transform");
 let q={kind:o.kind,x:o.x,y:o.y,size:o.size,rot:o.rot};if(o.depth!==undefined){if(!isNum(o.depth,0,1))fail('Invalid inclusion depth');q.depth=o.depth}
 if(o.kind==="supply"){if(o.assetVersion!==1||typeof o.assetId!=="string"||!globalThis.PressSupplies?.SupplyLibrary.get(o.assetId))fail("Unknown supply version");q.assetId=o.assetId;q.assetVersion=1}
 if(o.kind==="model"){try{globalThis.PressSupplies.parseMeshGLB(globalThis.PressSupplies.decode64(o.glb))}catch(e){fail("Invalid model: "+e.message)}q.glb=o.glb;q.name=typeof o.name==="string"?o.name.slice(0,100):"Miniature"}
 if(o.kind==="text"){if(typeof o.text!=="string"||o.text.length>28)fail("Invalid text");q.text=o.text}
 if(o.kind==="image"){if(typeof o.src!=="string"||o.src.length>1500000||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(o.src))fail("Invalid embedded image");q.src=o.src;q.name=typeof o.name==="string"?o.name.slice(0,100):"Image"}return q});
 if(c.profile!==undefined&&!["Thin","Classic","Chunky"].includes(c.profile))fail("Invalid mold profile");
 if(c.customShape!==undefined&&!globalThis.MoldAtelier?.validShape(c.customShape))fail("Invalid custom silhouette");
 if(c.mold==="Custom"&&!globalThis.MoldAtelier?.validShape(c.customShape))fail("Custom silhouette required");
 if((c.profile!==undefined||c.customShape!==undefined||!["Tag","Card","Orb","Droplet"].includes(c.mold))&&c.renderer!=="press-008")fail("Mold data requires 008 renderer");
 const s=c.finalState;if(!s||s.f!==1||s.alpha!==1||s.mobility!==0||s.travel!==1||s.gel!==true||s.viscosity!==10000)fail("Invalid or incomplete released state");
 let layers;if(c.layers!==undefined){if(!Array.isArray(c.layers)||c.layers.length>3)fail('Invalid pour layers');let prev=0;layers=c.layers.map(l=>{if(!l||!isNum(l.end,0,1)||l.end<=prev||typeof l.pigment!=='string'||!/^#[0-9a-fA-F]{6}$/.test(l.pigment))fail('Invalid pour layer');prev=l.end;return {end:l.end,pigment:l.pigment}});if(layers.length&&prev!==1)fail('Incomplete layer sequence')}
 return {...(["press-004","press-006","press-007","press-008"].includes(c.renderer)?{renderer:c.renderer}:{}),...(layers?{layers}:{}),...(c.profile?{profile:c.profile}:{}),...(c.customShape?{customShape:[...c.customShape]}:{}),id:c.id,title:c.title,mold:c.mold,material:c.material,pigment:c.pigment,density:c.density,sparkle:c.sparkle,bubbles:c.bubbles,stir:c.stir,fill:1,seed:c.seed,objects,duration:c.duration,started:c.started,released:c.released,version:c.version,finalState:{f:1,alpha:1,mobility:0,travel:1,gel:true,viscosity:10000}};
}
function makeMesh(mold){
 const W=520,H=540,cx=260,cy=270,outline=[];
 const arc=(x,y,r,start,end,n=16)=>{for(let i=0;i<n;i++){let a=start+(end-start)*i/n;outline.push([x+r*Math.cos(a),y+r*Math.sin(a)])}};
 if(mold==="Orb")arc(cx,cy,172,0,Math.PI*2,96);
 else if(mold==="Droplet"){
 let p=[260,65];const curves=[[[322,142],[441,243],[431,340]],[[420,440],[343,475],[260,475]],[[145,475],[71,409],[89,326]],[[105,234],[220,137],[260,65]]];for(let [a,b,c] of curves){for(let i=0;i<24;i++){let t=i/24,u=1-t;outline.push([u*u*u*p[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*c[0],u*u*u*p[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*c[1]])}p=c}
 }else{let w=mold==="Card"?160:146,h=mold==="Card"?210:192,r=mold==="Card"?29:65;arc(cx+w-r,cy-h+r,r,-Math.PI/2,0);arc(cx+w-r,cy+h-r,r,0,Math.PI/2);arc(cx-w+r,cy+h-r,r,Math.PI/2,Math.PI);arc(cx-w+r,cy-h+r,r,Math.PI,Math.PI*1.5)}
 const n=outline.length,verts=[],z=.092,bevel=.021,center=mold==="Tag"?[260,102]:[cx,cy],hole=mold==="Tag",inset=outline.map(p=>[cx+(p[0]-cx)*.975,cy+(p[1]-cy)*.975]),inner=outline.map(p=>{let a=Math.atan2(p[1]-center[1],p[0]-center[0]);return [center[0]+13*Math.cos(a),center[1]+13*Math.sin(a)]});
 const V=(p,d,nx,ny,nz,face)=>[(p[0]-cx)/200,(cy-p[1])/200,d,p[0]/W,p[1]/H,nx,ny,nz,face];
 const tri=(a,b,c)=>verts.push(...a,...b,...c);const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 for(let i=0;i<n;i++){let j=(i+1)%n,A=inset[i],B=inset[j],O=outline[i],P=outline[j];let dx=P[0]-O[0],dy=P[1]-O[1],l=Math.hypot(dx,dy)||1,nx=dy/l,ny=dx/l;
 for(let sign of [-1,1]){let d=sign*z,F=p=>V(p,d,0,0,sign,sign===1?1:2);if(hole)quad(F(A),F(B),F(inner[j]),F(inner[i]));else tri(F(center),F(A),F(B));quad(V(A,d,nx*.65,ny*.65,sign*.76,0),V(B,d,nx*.65,ny*.65,sign*.76,0),V(P,sign*(z-bevel),nx*.85,ny*.85,sign*.52,0),V(O,sign*(z-bevel),nx*.85,ny*.85,sign*.52,0))}
 quad(V(O,z-bevel,nx,ny,0,0),V(P,z-bevel,nx,ny,0,0),V(P,-z+bevel,nx,ny,0,0),V(O,-z+bevel,nx,ny,0,0));
 if(hole){let U=inner[i],T=inner[j],a=(center[0]-U[0])/13,b=(U[1]-center[1])/13;quad(V(U,z,a,b,0,0),V(T,z,a,b,0,0),V(T,-z,a,b,0,0),V(U,-z,a,b,0,0))}
 }
 return new Float32Array(verts)
}
function createInspector(canvas){
 const gl=canvas.getContext("webgl",{alpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error("WebGL is unavailable; flat examination is still available.");
 const vs=`attribute vec3 aP;attribute vec2 aUV;attribute vec3 aN;attribute float aF;uniform vec2 uRot;uniform float uAspect;varying vec2 vUV;varying vec3 vN;varying float vF;vec3 rot(vec3 p){float c=cos(uRot.x),s=sin(uRot.x),d=cos(uRot.y),e=sin(uRot.y);vec3 q=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);return vec3(q.x,d*q.y-e*q.z,e*q.y+d*q.z);}void main(){vec3 p=rot(aP);vUV=aUV;vN=rot(aN);vF=aF;float z=4.1-p.z;gl_Position=vec4(p.x*3.1/max(1.,uAspect),p.y*3.1*min(1.,uAspect),1.04*z-.7,z);}`;
 const fs=`precision mediump float;uniform sampler2D uTex;uniform vec3 uTint;uniform float uOpal;varying vec2 vUV;varying vec3 vN;varying float vF;void main(){vec3 n=normalize(vN);vec3 L=normalize(vec3(-.55,.85,1.));float lit=max(dot(n,L),0.);float rim=pow(1.-abs(n.z),2.);vec3 c;if(vF>.5){vec3 t=texture2D(uTex,vUV).rgb;c=vF>1.5?mix(t,uTint,.22):t;c*=.84+.16*lit;float shine=pow(max(dot(n,normalize(vec3(-.25,.5,1.))),0.),24.);c+=vec3(.06,.07,.08)*shine;}else{c=mix(uTint,vec3(.95,.96,.99),.25+.38*lit);c*=.58+.42*lit;vec3 op=vec3(.62+.24*sin(n.x*5.),.72+.2*sin(n.y*5.+1.),.86);c=mix(c,op,uOpal*.36*rim);c+=vec3(.14)*rim;}gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
 const sh=(kind,src)=>{let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error("Optical shader failed: "+gl.getShaderInfoLog(s));return s};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error("Inspector link failed");
 gl.useProgram(pr);let buf=gl.createBuffer(),tex=gl.createTexture();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 for(let [k,n,o] of [["aP",3,0],["aUV",2,3],["aN",3,5],["aF",1,8]]){let a=gl.getAttribLocation(pr,k);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,36,o*4)}
 let uRot=gl.getUniformLocation(pr,"uRot"),uAspect=gl.getUniformLocation(pr,"uAspect"),uTint=gl.getUniformLocation(pr,"uTint"),uOpal=gl.getUniformLocation(pr,"uOpal");gl.uniform1i(gl.getUniformLocation(pr,"uTex"),0);gl.enable(gl.DEPTH_TEST);
 let count=0,mold="",yaw=.3,pitch=-.18;
 function render(){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(uRot,yaw,pitch);gl.uniform1f(uAspect,canvas.width/canvas.height);gl.drawArrays(gl.TRIANGLES,0,count)}
 function update(c,source){if(mold!==c.mold){mold=c.mold;let mesh=makeMesh(mold);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);count=mesh.length/9}gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);let rgb=[1,3,5].map(i=>parseInt(c.pigment.slice(i,i+2),16)/255);gl.uniform3f(uTint,...rgb);gl.uniform1f(uOpal,c.material==="Opal"?1:c.material==="Milk"?.4:.15);render()}
 return {update,render,rotate(x,y){yaw=x;pitch=y;render()}}
}
