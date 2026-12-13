"use strict";
function outline(m){
 const p=[],cx=260,cy=270;function arc(x,y,r,a,b,n){for(let i=0;i<n;i++){let t=a+(b-a)*i/n;p.push([(x+r*Math.cos(t)-cx)/200,(cy-y-r*Math.sin(t))/200])}}
 if(m==="Orb")arc(cx,cy,172,0,Math.PI*2,128);
 else if(m==="Droplet"){let a=[260,65];for(let [b,c,d] of [[[322,142],[441,243],[431,340]],[[420,440],[343,475],[260,475]],[[145,475],[71,409],[89,326]],[[105,234],[220,137],[260,65]]]){for(let i=0;i<32;i++){let t=i/32,u=1-t;p.push([(u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0]-cx)/200,(cy-u*u*u*a[1]-3*u*u*t*b[1]-3*u*t*t*c[1]-t*t*t*d[1])/200])}a=d}}
 else{let w=m==="Card"?160:146,h=m==="Card"?210:192,r=m==="Card"?29:65;arc(cx+w-r,cy-h+r,r,-Math.PI/2,0,32);arc(cx+w-r,cy+h-r,r,0,Math.PI/2,32);arc(cx-w+r,cy+h-r,r,Math.PI/2,Math.PI,32);arc(cx-w+r,cy-h+r,r,Math.PI,Math.PI*1.5,32)}
 return p;
}
function shellMesh(m){
 let p=outline(m),n=p.length,out=[],hole=m==="Tag",center=hole?[0,.84]:[0,0];
 let inner=p.map(v=>{let a=Math.atan2(v[1]-center[1],v[0]-center[0]);return hole?[center[0]+.065*Math.cos(a),center[1]+.065*Math.sin(a)]:center});
 const norm=(x,y,z)=>{let l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]},v=(x,y,z,n)=>[x,y,z,x/2+.5,y/2+.5,...n],tri=(a,b,c)=>out.push(...a,...b,...c),quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 const outward=i=>{let a=p[(i+n-1)%n],b=p[(i+1)%n];return norm(-(b[1]-a[1]),b[0]-a[0],0)};
 // Nine radial rings: curved polished face and side profile rather than extruded plate.
 const rings=[0,.22,.44,.64,.80,.90,.96,.985,1],Z=[.26,.26,.253,.241,.223,.199,.16,.102,0];
 function point(i,j,sign){let t=rings[j],a=inner[i],b=p[i],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=Z[j]*sign;
 let edge=outward(i),nz=j===0?1:j===8?0:Math.cos(Math.PI*.5*Math.pow(t,5)),nr=Math.sqrt(Math.max(0,1-nz*nz));return v(x,y,z,norm(edge[0]*nr,edge[1]*nr,nz*sign))}
 for(let i=0;i<n;i++){let k=(i+1)%n;for(let sign of [-1,1])for(let j=0;j<rings.length-1;j++){let a=point(i,j,sign),b=point(k,j,sign),c=point(k,j+1,sign),d=point(i,j+1,sign);if(!hole&&j===0)tri(a,c,d);else quad(a,b,c,d)}
 if(hole){let a=inner[i],b=inner[k],na=norm(center[0]-a[0],center[1]-a[1],0),nb=norm(center[0]-b[0],center[1]-b[1],0);quad(v(a[0],a[1],.26,na),v(b[0],b[1],.26,nb),v(b[0],b[1],-.26,nb),v(a[0],a[1],-.26,na))}
 }
 return new Float32Array(out);
}
function primitive(type,rx,ry,rz){
 const out=[],v=(p,n,u=0,w=0)=>[...p,u,w,...n],tri=(a,b,c)=>out.push(...a,...b,...c),quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)},norm=(x,y,z)=>{let l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
 if(type==="plane"){quad(v([-rx,ry,0],[0,0,1],0,0),v([rx,ry,0],[0,0,1],1,0),v([rx,-ry,0],[0,0,1],1,1),v([-rx,-ry,0],[0,0,1],0,1))}
 else if(type==="sphere"){const point=(u,w)=>{let a=u*Math.PI*2,b=w*Math.PI, x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a);return v([rx*x,ry*y,rz*z],norm(x/rx,y/ry,z/rz),u,w)};for(let i=0;i<24;i++)for(let j=0;j<14;j++)quad(point(i/24,j/14),point((i+1)/24,j/14),point((i+1)/24,(j+1)/14),point(i/24,(j+1)/14))}
 else if(type==="torus"){let tube=rz;const point=(u,w)=>{let a=u*Math.PI*2,b=w*Math.PI*2,x=Math.cos(a),y=Math.sin(a),c=Math.cos(b),s=Math.sin(b);return v([(rx+tube*c)*x,(ry+tube*c)*y,tube*s],norm(c*x,c*y,s),u,w)};for(let i=0;i<24;i++)for(let j=0;j<10;j++)quad(point(i/24,j/10),point((i+1)/24,j/10),point((i+1)/24,(j+1)/10),point(i/24,(j+1)/10))}
 return new Float32Array(out);
}
function createSuspendedInspector(canvas){
 const gl=canvas.getContext("webgl",{alpha:false,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error("WebGL unavailable. Flat view remains available.");
 const vs=`attribute vec3 aP;attribute vec2 aUV;attribute vec3 aN;uniform vec2 uRot;uniform float uAspect;uniform mediump int uMode;varying mediump vec3 vN,vLocal;varying mediump vec2 vUV;vec3 rot(vec3 p){float c=cos(uRot.x),s=sin(uRot.x),d=cos(uRot.y),e=sin(uRot.y);vec3 q=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);return vec3(q.x,d*q.y-e*q.z,e*q.y+d*q.z);}void main(){vUV=aUV;vLocal=aP;vN=rot(aN);if(uMode==3){gl_Position=vec4(aP.xy,0.,1.);return;}vec3 p=rot(aP);float z=4.0-p.z;gl_Position=vec4(p.x*3.05/max(1.,uAspect),p.y*3.05*min(1.,uAspect),1.04*z-.8,z);}`;
 const fs=`precision mediump float;uniform mediump int uMode;uniform sampler2D uImage,uScene,uMask;uniform vec2 uResolution;uniform vec3 uColor,uTint,uLayer0,uLayer1,uLayer2;uniform vec3 uCuts;uniform float uType,uOpacity,uMilk,uOpal,uMetal,uRough,uLayerCount;varying mediump vec3 vN,vLocal;varying mediump vec2 vUV;
 vec3 layer(){float z=clamp((vLocal.z+.26)/.52,0.,1.);vec3 t=uTint;if(uLayerCount>0.5){t=uLayer0;if(uLayerCount>1.5)t=mix(t,uLayer1,smoothstep(uCuts.x-.025,uCuts.x+.025,z));if(uLayerCount>2.5)t=mix(t,uLayer2,smoothstep(uCuts.y-.025,uCuts.y+.025,z));}return t;}
 void main(){vec2 screen=gl_FragCoord.xy/uResolution;if(uMode==3){gl_FragColor=texture2D(uScene,screen);return;}vec3 n=normalize(vN),light=normalize(vec3(-.55,.75,1.));float nd=max(dot(n,light),0.),rim=pow(1.-abs(n.z),3.);vec3 tint=layer();
 if(uMode==0){vec2 maskUV=vec2((vLocal.x*200.+260.)/520.,(270.-vLocal.y*200.)/540.);if(texture2D(uMask,maskUV).a<.45||abs(vLocal.z)>.26)discard;vec4 p=vec4(uColor,uOpacity);if(uType>0.5){p=texture2D(uImage,vUV);if(p.a<.12)discard;}float lit=.48+.52*nd;float shine=pow(max(dot(n,normalize(vec3(-.4,.6,1.))),0.),mix(18.,65.,uMetal));vec3 c=p.rgb*(uType>.5?(.86+.14*abs(n.z)):lit)+vec3(.65,.58,.45)*shine*uMetal+vec3(.30)*shine*(1.-uMetal);gl_FragColor=vec4(clamp(c,0.,1.),p.a*uOpacity);return;}
 if(uMode==1){if(n.z>=0.)discard;float fres=.035+.65*rim;gl_FragColor=vec4(mix(tint,vec3(.98,.98,1.),.28+nd*.20),clamp(.07+uMilk*.45+fres*.35,0.,.88));return;}
 if(n.z<=0.)discard;
 // Screen-space transmission through the curved interface. Offset is a bounded approximation, not ray-traced refraction.
 vec2 off=n.xy*(.008+.037*(1.-abs(n.z)))*(.65+.35*uOpacity);
 vec2 uv=clamp(screen-off,vec2(.001),vec2(.999));vec3 t=texture2D(uScene,uv).rgb;
 vec2 blur=vec2(.0035+.009*uMilk,0.);vec3 haze=(texture2D(uScene,clamp(uv+blur,vec2(.001),vec2(.999))).rgb+texture2D(uScene,clamp(uv-blur,vec2(.001),vec2(.999))).rgb+texture2D(uScene,clamp(uv+blur.yx,vec2(.001),vec2(.999))).rgb+texture2D(uScene,clamp(uv-blur.yx,vec2(.001),vec2(.999))).rgb)*.25;
 t=mix(t,haze,uMilk*.75);float path=.3+.7*(1.-abs(n.z));t*=mix(vec3(1.),tint,.06+.19*path);t=mix(t,mix(tint,vec3(.97,.95,.94),.55),uMilk*(.31+.31*path));vec3 spectral=vec3(.78+.2*sin(n.x*8.+n.z*3.),.81+.15*sin(n.y*7.+2.),.91+.08*sin(n.x*7.-2.));t=mix(t,spectral,uOpal*(.08+.26*rim));float fres=.045+.75*rim;vec3 reflectCol=mix(vec3(.59,.64,.72),vec3(1.,.98,.94),smoothstep(-.3,.7,n.y));t=mix(t,reflectCol,fres*.86);
 float softbox=pow(max(dot(n,normalize(vec3(-.42,.68,1.))),0.),26.);float strip=pow(max(dot(n,normalize(vec3(-.76,.18,.68))),0.),95.);t+=vec3(.32,.30,.27)*softbox+vec3(.45)*strip;gl_FragColor=vec4(clamp(t,0.,1.),1.);}`;
 const compile=(kind,source)=>{let s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error("Material shader: "+gl.getShaderInfoLog(s));return s};
 const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,vs));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error("Material program: "+gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const loc={},U=(s)=>loc[s]??(loc[s]=gl.getUniformLocation(prog,s)),f=(s,v)=>gl.uniform1f(U(s),v),iv=(s,v)=>gl.uniform1i(U(s),v),rgb=(s,v)=>gl.uniform3f(U(s),...v);
 const buffer=gl.createBuffer(),tex=()=>{let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 const unit=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};gl.activeTexture(gl.TEXTURE0);const white=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));const scene=tex(),mask=tex(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();gl.bindTexture(gl.TEXTURE_2D,scene);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,scene,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,canvas.width,canvas.height);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Transmission buffer incomplete");gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 iv("uImage",0);iv("uScene",1);iv("uMask",2);gl.uniform2f(U("uResolution"),canvas.width,canvas.height);gl.uniform1f(U("uAspect"),canvas.width/canvas.height);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(let [s,n,k] of [["aP",3,0],["aUV",2,3],["aN",3,5]]){let a=gl.getAttribLocation(prog,s);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,32,k*4)}
 const screen=new Float32Array([-1,-1,0,0,0,0,0,1,1,-1,0,1,0,0,0,1,1,1,0,1,1,0,0,1,-1,-1,0,0,0,0,0,1,1,1,0,1,1,0,0,1,-1,1,0,0,1,0,0,1]);
 let mesh=null,mold="",record=null,yaw=.3,pitch=-.18,items=[],generation=0,disposed=false,signature="";
 const cache=new Map(),geom=new Map(),E=engine();
 const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 function draw(data){gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/8)}
 function maskFor(m){let cv=document.createElement("canvas");cv.width=520;cv.height=540;let c=cv.getContext("2d");c.beginPath();outline(m).forEach(([x,y],i)=>i?c.lineTo(260+x*200,270-y*200):c.moveTo(260+x*200,270-y*200));c.closePath();c.fillStyle="#fff";c.fill();if(m==="Tag"){c.globalCompositeOperation="destination-out";c.beginPath();c.arc(260,102,13,0,Math.PI*2);c.fill()}unit(2,mask);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);unit(0,white)}
 function transform(base,x,y,z,rot,scale,tilt=0){let out=new Float32Array(base.length),cs=Math.cos(rot),sn=Math.sin(rot),ct=Math.cos(tilt),st=Math.sin(tilt);for(let i=0;i<base.length;i+=8){let a=base[i],b=base[i+1]*ct-base[i+2]*st,d=base[i+1]*st+base[i+2]*ct;out[i]=x+(a*cs-b*sn)*scale;out[i+1]=y+(a*sn+b*cs)*scale;out[i+2]=z+d*scale;out[i+3]=base[i+3];out[i+4]=base[i+4];a=base[i+5];b=base[i+6]*ct-base[i+7]*st;d=base[i+6]*st+base[i+7]*ct;out[i+5]=a*cs-b*sn;out[i+6]=a*sn+b*cs;out[i+7]=d}return out}
 function shape(t,a,b,c){let k=[t,a,b,c].join(":");if(!geom.has(k))geom.set(k,primitive(t,a,b,c));return geom.get(k)}
 function imageTexture(o,done){let key=o.kind==="text"?"text:"+o.text:o.kind==="remy"?"./remy-box.svg":o.src;if(cache.has(key)){let x=cache.get(key);if(x.ready)done(x);else x.wait.push(done);return}
 let x={texture:null,w:1,h:1,ready:false,wait:[done]};cache.set(key,x);function finish(source){if(disposed)return;gl.activeTexture(gl.TEXTURE0);x.texture=tex();gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);x.w=source.width||source.naturalWidth;x.h=source.height||source.naturalHeight;x.ready=true;for(let cb of x.wait)cb(x);x.wait=[]}
 if(o.kind==="text"){let cv=document.createElement("canvas");cv.width=512;cv.height=128;let g=cv.getContext("2d");g.font="600 64px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillStyle="#453a37";g.fillText(o.text,256,64,490);finish(cv)}
 else{let im=new Image();im.onload=()=>finish(im);im.onerror=()=>{let cv=document.createElement("canvas");cv.width=cv.height=32;let g=cv.getContext("2d");g.fillStyle="#b8aead";g.fillRect(0,0,32,32);finish(cv)};im.src=key}}
 function build(c,s){let token=++generation;items=[];
 const item=(data,color,metal=0,opacity=1,image=null)=>items.push({data,color,metal,opacity,image});
 c.objects.forEach((o,i)=>{let a=E.inclusion(o,s,c),x=a.x*.875,y=-a.y,z=((o.depth??(.22+(i%4)*.18))-.5)*.30,rot=-a.rot*Math.PI/180,scale=a.size;
 if(o.kind==="image"||o.kind==="remy"||o.kind==="text"){imageTexture(o,img=>{if(token!==generation)return;let w=o.kind==="text"?.80:.73,h=w*img.h/img.w;if(h>.83){w*=.83/h;h=.83}item(transform(shape("plane",w/2,h/2,0),x,y,z,rot,scale),[1,1,1],0,1,img.texture);render()})}
 else if(o.kind==="bead")item(transform(shape("sphere",.135,.135,.085),x,y,z,rot,Math.min(scale,1.25)),[.86,.76,.84],.22);
 else if(o.kind==="eye"){for(let [r,col,d] of [[.165,[.13,.28,.58],-.012],[.126,[.91,.94,.88],.003],[.084,[.30,.73,.81],.015],[.041,[.08,.13,.17],.024]])item(transform(shape("sphere",r,r,.022),x,y,z+d,rot,Math.min(scale,1.35)),col,.12)}
 else if(o.kind==="chain"){for(let j=0;j<7;j++){let dx=(-61+j*20)/200*scale,dy=-Math.sin(j*.8)*.07*scale;let xx=x+dx*Math.cos(rot)-dy*Math.sin(rot),yy=y+dx*Math.sin(rot)+dy*Math.cos(rot);item(transform(shape("torus",.073,.034,.013),xx,yy,z+(j%2?.012:-.012),rot+(j%2?-.9:.35),Math.min(scale,1.5),j%2?1.0:.12),[.81,.62,.29],.93)}}
 });
 let r=E.rng(c.seed^71231);for(let p of E.particles(c,s)){let z=(r()-.5)*.32,x=p.x*.875,y=-p.y;if(p.kind==="bubble"){let rad=p.r*.52;item(transform(shape("sphere",rad,rad,rad),x,y,z,0,1),[.84,.91,.98],.8,.45)}else{let rad=p.r*.68;item(transform(shape("sphere",rad,rad*.5,rad*.15),x,y,z,r()*6,1),[.91,.81,.96],.7,.85)}}
 }
 function render(){if(!record||!mesh||disposed)return;gl.useProgram(prog);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(U("uRot"),yaw,pitch);const tint=hex(record.pigment),milk=(record.material==="Milk"?.77:record.material==="Opal"?.31:.06)*(.65+.5*record.density);
 rgb("uTint",tint);f("uMilk",milk);f("uOpal",record.material==="Opal"?.85:record.material==="Milk"?.22:.09);f("uOpacity",record.density);
 let layers=record.layers||[];f("uLayerCount",layers.length);rgb("uLayer0",hex(layers[0]?.pigment||record.pigment));rgb("uLayer1",hex(layers[1]?.pigment||record.pigment));rgb("uLayer2",hex(layers[2]?.pigment||record.pigment));rgb("uCuts",[layers[0]?.end||.33,layers[1]?.end||.66,1]);
 unit(1,white);unit(2,mask);unit(0,white);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clearColor(.831,.807,.756,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);iv("uMode",1);draw(mesh);
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);iv("uMode",0);
 for(let it of items){unit(0,it.image||white);f("uType",it.image?1:0);rgb("uColor",it.color);f("uMetal",it.metal);f("uOpacity",it.opacity);draw(it.data)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);unit(1,scene);unit(0,white);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clearColor(.831,.807,.756,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);iv("uMode",3);draw(screen);gl.enable(gl.DEPTH_TEST);iv("uMode",2);f("uOpacity",record.density);draw(mesh);
 }
 return {update(c,source,s=E.state(1)){if(mold!==c.mold){mold=c.mold;mesh=shellMesh(mold);maskFor(mold)}let key=JSON.stringify([c,s.f]);record=c;if(signature!==key){signature=key;build(c,s)}render()},rotate(a,b){yaw=a;pitch=b;render()},render}
}
