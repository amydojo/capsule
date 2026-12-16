// CONVERGENCE 036 · VAULT 032 architectural exhibition.
// A dimensional rail architecture rendered ON DEMAND into three cached bitmap layers:
//   far  — ivory hall, arched light wells, window mullions, receding secondary rails (scroll parallax)
//   mid  — the exhibition rails: deck slabs, exposed alloy Warren trusses, carriers, light pools
//   near — glass balustrades and foreground glazing that overlap carrier bases (occlusion)
// The DOM relics (identity, hit-testing, arrangement, approach) live between mid and near and are
// untouched. One transient WebGL context renders the layers and is released immediately, so
// browsing the collection costs no persistent GPU context or render loop; parallax is a
// compositor transform. Rails at z=0 align exactly with the page through an oblique
// (axonometric) projection: depth recedes up and to the right, as in the approved drawings.
import * as T from "./vendor/three.module.min.js";

const LUMEN=0xb7afea,BLUE=0x0759ad,VERMILION=0xef482e,ALLOY=0xb0b2b8;
const SHEAR_X=.22,SHEAR_Y=.46;
export const ARCHITECTURE_VERSION="vault-038-a";
export const stats=globalThis.__capsuleArchitecture??={renders:0,lastMs:0,lastPixels:0};

let glow=null;
let sky=null;
function skyTexture(){
  if(sky)return sky;
  const c=document.createElement("canvas");c.width=4;c.height=128;const g=c.getContext("2d");
  const r=g.createLinearGradient(0,0,0,128);r.addColorStop(0,"#bccbd8");r.addColorStop(.55,"#d9e3ea");r.addColorStop(1,"#ece6da");
  g.fillStyle=r;g.fillRect(0,0,4,128);sky=new T.CanvasTexture(c);sky.colorSpace=T.SRGBColorSpace;return sky;
}
function glowTexture(){
  if(glow)return glow;
  const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(.45,"rgba(255,255,255,.35)");r.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=r;g.fillRect(0,0,128,128);glow=new T.CanvasTexture(c);glow.colorSpace=T.SRGBColorSpace;return glow;
}
function band(){ // vertical light beam / soft linear falloff
  const c=document.createElement("canvas");c.width=4;c.height=128;const g=c.getContext("2d");
  const r=g.createLinearGradient(0,0,0,128);r.addColorStop(0,"rgba(255,255,255,.9)");r.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=r;g.fillRect(0,0,4,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

const CAMERA_Z=2000;
function obliqueCamera(w,h){
  const cam=new T.OrthographicCamera(0,w,0,-h,1,4000);cam.position.set(0,0,CAMERA_Z);cam.updateMatrixWorld();cam.updateProjectionMatrix();
  // Shear applied in view space (z_view = z_world - CAMERA_Z), compensated so that
  // x' = x - kx*z_world and y' = y - ky*z_world: z=0 maps exactly to page pixels, depth recedes up-right.
  cam.userData.shear=new T.Matrix4().set(1,0,-SHEAR_X,-SHEAR_X*CAMERA_Z, 0,1,-SHEAR_Y,-SHEAR_Y*CAMERA_Z, 0,0,1,0, 0,0,0,1);
  return cam;
}

function lights(scene,rim=true){
  scene.add(new T.HemisphereLight(0xfffaf0,LUMEN,1.35));
  const key=new T.DirectionalLight(0xfff3dc,2.1);key.position.set(-.55,.75,.62);scene.add(key);
  if(rim){const r=new T.DirectionalLight(VERMILION,.55);r.position.set(.9,-.1,.35);scene.add(r)}
  const fill=new T.DirectionalLight(LUMEN,.55);fill.position.set(.4,-.6,.8);scene.add(fill);
}

function material(kind){
  switch(kind){
    case"deck":return new T.MeshStandardMaterial({color:0xfcfaf4,roughness:.5,metalness:0,emissive:0xfffaf0,emissiveIntensity:.3});
    case"alloy":return new T.MeshStandardMaterial({color:ALLOY,roughness:.38,metalness:.55});
    case"dark":return new T.MeshStandardMaterial({color:0x7c7e85,roughness:.42,metalness:.5});
    case"blue":return new T.MeshStandardMaterial({color:BLUE,roughness:.4,emissive:BLUE,emissiveIntensity:.18});
    case"glass":return new T.MeshStandardMaterial({color:0xe9f2ff,roughness:.05,metalness:0,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
    case"edge":return new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false});
    case"wall":return new T.MeshStandardMaterial({color:0xe6dfd1,roughness:.9,emissive:0xf4eee3,emissiveIntensity:.2});
    case"vermilion":return new T.MeshStandardMaterial({color:VERMILION,roughness:.5});
  }
}

// One exhibition rail: deck slab (z 0..-depth), front and back Warren trusses, gussets, edge stripe.
function rail(group,{cx,cy,length,angle,truss,depth},m,detail=1){
  const r=new T.Group();r.position.set(cx,-cy,0);r.rotation.z=-angle;group.add(r);
  const deckH=Math.max(5,truss*.36);
  const deck=new T.Mesh(new T.BoxGeometry(length,deckH,depth),m.deck);deck.position.set(0,deckH/2,-depth/2);r.add(deck);
  const stripe=new T.Mesh(new T.BoxGeometry(length,Math.max(1.5,deckH*.22),1.2),m.blue);stripe.position.set(0,deckH*.72,.7);r.add(stripe);
  const panel=truss*1.05,n=Math.ceil(length/panel)+1,chord=Math.max(2.2,truss*.16);
  const box=new T.BoxGeometry(1,1,1),members=new T.InstancedMesh(box,m.alloy,(n*2+4)*2),disc=new T.CylinderGeometry(1,1,1,detail?16:8);disc.rotateX(Math.PI/2);
  const gussets=new T.InstancedMesh(disc,m.dark,(n+2)*2*2);
  const M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(),P=new T.Vector3(),Z=new T.Vector3(0,0,1);
  let i=0,j=0;
  for(const z of [0,-depth]){
    const top=-chord/2,bottom=-truss+chord/2;
    for(const y of [top,bottom]){M.compose(P.set(0,y,z-1.5),Q.identity(),S.set(length,chord,3));members.setMatrixAt(i++,M)}
    const diag=Math.hypot(panel/2,truss-chord),a=Math.atan2(truss-chord,panel/2);
    for(let k=0;k<n;k++){
      const x=-length/2+k*panel;
      for(const s of [1,-1]){
        const mx=x+s*panel/4;Q.setFromAxisAngle(Z,s*a);M.compose(P.set(mx,(top+bottom)/2,z-1.5),Q,S.set(diag,chord*.7,2.2));members.setMatrixAt(i++,M);
      }
      Q.identity();
      M.compose(P.set(x,bottom,z),Q,S.set(chord*.5,chord*.5,3.6));gussets.setMatrixAt(j++,M);
      M.compose(P.set(x+panel/2,top,z),Q,S.set(chord*.4,chord*.4,3.6));gussets.setMatrixAt(j++,M);
    }
  }
  members.count=i;gussets.count=j;r.add(members,gussets);
  // Cross ties between the two truss planes, visible through the oblique projection.
  const ties=new T.InstancedMesh(box,m.dark,n);let t=0;
  for(let k=0;k<n;k+=2){M.compose(P.set(-length/2+k*panel,-truss+chord,-depth/2),Q.identity(),S.set(chord*.6,chord*.6,depth));ties.setMatrixAt(t++,M)}
  ties.count=t;r.add(ties);
  return {group:r,deckH};
}

function railLine(spec){ // y (page px) of deck top at page x
  return x=>spec.cy+Math.tan(spec.angle)*(x-spec.cx);
}

function renderLayer(renderer,scene,cam,w,h,ratio){
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
  const shear=cam.userData.shear;
  const saved=cam.projectionMatrix.clone();cam.projectionMatrix.multiply(shear);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,cam);
  cam.projectionMatrix.copy(saved);
  const out=document.createElement("canvas");out.width=renderer.domElement.width;out.height=renderer.domElement.height;
  out.getContext("2d").drawImage(renderer.domElement,0,0);return out;
}

/**
 * Render the architecture.
 * @param {{width:number,height:number,rails:{cx:number,cy:number,length:number,angle:number,truss:number}[],
 *          carriers:{x:number,y:number,w:number}[],wide:boolean,dark:boolean,parallax:number}} spec page-px geometry
 * @returns {{far:HTMLCanvasElement,mid:HTMLCanvasElement,near:HTMLCanvasElement,farHeight:number}|null}
 */
export function renderArchitecture(spec){
  const began=performance.now();
  const {width:w,height:h,rails,carriers,wide,dark,parallax=0}=spec;
  stats.lastSpec={width:w,height:h,rails,carriers,wide,dark,parallax};
  let renderer;
  try{
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  }catch{return null}
  if(!renderer.getContext())return null;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=dark?.82:1.05;
  const dpr=Math.min(globalThis.devicePixelRatio||1,2),budget=5.5e6;
  const ratio=l=>Math.max(.75,Math.min(dpr,Math.sqrt(budget/(w*l))));
  const m={deck:material("deck"),alloy:material("alloy"),dark:material("dark"),blue:material("blue"),glass:material("glass"),edge:material("edge"),wall:material("wall"),vermilion:material("vermilion")};
  if(dark){m.deck.color.setHex(0x3b3936);m.deck.emissive.setHex(0x1b1a19);m.wall.color.setHex(0x2a2826);m.wall.emissive.setHex(0x141312)}
  const disposables=[];const track=s=>{s.traverse(o=>{if(o.geometry)disposables.push(o.geometry)});return s};
  const fogColor=dark?0x252422:0xf1ece2;
  try{
    // ── FAR: the hall ───────────────────────────────────────────────────────────────
    const farH=Math.ceil(h+parallax);
    const far=new T.Scene();far.fog=new T.Fog(fogColor,250,1500);lights(far,false);
    const wallZ=-900;
    const wall=new T.Mesh(new T.PlaneGeometry(w*3,farH*2.4),m.wall);wall.position.set(w/2,-farH/2,wallZ);far.add(wall);
    // Arched light wells (lumen) or panoramic glazing on wide compositions.
    const bay=wide?Math.max(180,w/5):Math.max(150,w*.56),bays=Math.ceil((w*1.6)/bay)+2,rowsOfBays=Math.ceil(farH/(bay*2.1))+2;
    const lumenMat=new T.MeshBasicMaterial({color:dark?0x3d3a55:LUMEN,transparent:true,opacity:dark?.5:.26,fog:false});
    // 038 · Glazing reads as sky seen through glass, not a flat pale plane: cooler and deeper above, warm haze at the sill.
    const skyMat=dark?new T.MeshBasicMaterial({color:0x1d2733,fog:false}):new T.MeshBasicMaterial({map:skyTexture(),fog:false});
    const mullion=material("deck");
    for(let r=0;r<rowsOfBays;r++)for(let b=0;b<bays;b++){
      const x=-w*.3+b*bay,y=-(r*bay*2.1)-bay*.2,ww=bay*.62,hh=bay*1.7;
      if(wide){
        const pane=new T.Mesh(new T.PlaneGeometry(ww,hh),skyMat);pane.position.set(x,y-hh/2,wallZ+2);far.add(pane);
        for(const dx of [-ww/2,0,ww/2]){const mu=new T.Mesh(new T.BoxGeometry(6,hh,10),mullion);mu.position.set(x+dx,y-hh/2,wallZ+5);far.add(mu)}
        const tr=new T.Mesh(new T.BoxGeometry(ww,5,10),mullion);tr.position.set(x,y-hh*.62,wallZ+5);far.add(tr);
      }else{
        const shape=new T.Shape();shape.moveTo(-ww/2,-hh);shape.lineTo(-ww/2,0);shape.absarc(0,0,ww/2,Math.PI,0,true);shape.lineTo(ww/2,-hh);shape.lineTo(-ww/2,-hh);
        const arch=new T.Mesh(new T.ShapeGeometry(shape,24),lumenMat);arch.position.set(x,y-ww/2,wallZ+2);far.add(arch);
        const reveal=new T.Mesh(new T.ShapeGeometry(shape,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.32,fog:false}));
        reveal.scale.set(.82,.92,1);reveal.position.set(x-ww*.06,y-ww/2-hh*.02,wallZ+3);far.add(reveal);
      }
    }
    // Skylight beams.
    const beam=band(),beamMat=new T.MeshBasicMaterial({map:beam,color:0xfffdf6,transparent:true,opacity:dark?.12:.5,blending:T.AdditiveBlending,depthWrite:false,fog:false});
    for(let b=0;b<4;b++){const p=new T.Mesh(new T.PlaneGeometry(w*.22,farH*.7),beamMat);p.position.set(w*(.1+b*.28),-farH*.3,-500);p.rotation.z=-.32;far.add(p)}
    // Receding secondary rails (depth, scale and haze).
    const secondary=new T.Group();far.add(secondary);
    for(let r=0;r*w*.62<farH+w;r++){
      const angle=(r%2?-1:1)*.2;
      rail(secondary,{cx:w*.5,cy:w*.22+r*w*.62,length:w*1.9,angle,truss:w*.04,depth:w*.07},m,0);
    }
    secondary.position.z=-520;secondary.scale.set(.86,.86,.86);secondary.position.x=w*.07;
    // Columns.
    for(let c=0;c<3;c++){const col=new T.Mesh(new T.BoxGeometry(w*.035,farH*2,w*.035),m.wall);col.position.set(w*(c*.48-.04),-farH/2,-320);far.add(col)}
    track(far);
    const cam=obliqueCamera(w,farH);
    const farCanvas=renderLayer(renderer,far,cam,w,farH,ratio(farH));

    // ── MID: the exhibition rails ───────────────────────────────────────────────────
    const mid=new T.Scene();lights(mid);
    const pools=new T.Group();mid.add(pools);
    const shadowMat=new T.MeshBasicMaterial({map:glowTexture(),color:dark?0x0b0a12:0x6e66b0,transparent:true,opacity:dark?.5:.3,depthWrite:false});
    const poolMat=new T.MeshBasicMaterial({map:glowTexture(),color:0xfff3d8,transparent:true,opacity:dark?.42:.85,blending:T.AdditiveBlending,depthWrite:false});
    // 038 · In the lit hall an additive pool put a clear specimen in front of the brightest thing in the room. Instead the
    // carrier sits in a shaded niche: a soft, warm-grey well behind the specimen (local contrast from the environment,
    // never from the material) and a tight contact shade where its base meets the pad.
    const wellMat=new T.MeshBasicMaterial({map:glowTexture(),color:0x6d665c,transparent:true,opacity:.34,depthWrite:false});
    const contactMat=new T.MeshBasicMaterial({map:glowTexture(),color:0x2a2622,transparent:true,opacity:.42,depthWrite:false});
    const lines=[];
    for(const s of rails){
      const depth=s.truss*2.2;
      const {deckH}=rail(mid,{...s,depth},m,1);
      lines.push({...s,depth,deckH,y:railLine(s)});
      // Periwinkle contact shadow cast down-right onto the hall plane behind the rail.
      const sh=new T.Mesh(new T.PlaneGeometry(s.length,s.truss*3.2),shadowMat);
      sh.position.set(s.cx+s.truss*.8,-(s.cy+s.truss*1.9),-depth-60);sh.rotation.z=-s.angle;pools.add(sh);
    }
    // Carriers: wheeled bogie on the deck, hanger post, pad beneath the object, individual light pool.
    const cart=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(1,1,1,18);wheel.rotateX(Math.PI/2);
    for(const c of carriers){
      // Nearest deck at or below the carrier pad.
      let best=null;
      for(const l of lines){const top=l.y(c.x)-l.deckH;const d=top-c.y;if(d>=-c.w*.35&&(!best||d<best.d))best={l,d,top}}
      const padW=c.w,padH=Math.max(3,c.w*.07),padD=Math.max(10,c.w*.38);
      const g=new T.Group();g.position.set(c.x,-c.y,-padD*.35);mid.add(g);
      const pad=new T.Mesh(cart,m.deck);pad.scale.set(padW,padH,padD);pad.position.y=-padH/2;g.add(pad);
      const lip=new T.Mesh(cart,m.blue);lip.scale.set(padW*.98,Math.max(1,padH*.24),1);lip.position.set(0,-padH*.25,padD/2+.5);g.add(lip);
      const tab=new T.Mesh(cart,m.vermilion);tab.scale.set(Math.max(3,padW*.08),padH*.6,1.4);tab.position.set(padW*.36,-padH*.55,padD/2+1);g.add(tab);
      if(best&&best.d>padH*1.5){
        const post=new T.Mesh(cart,m.alloy);const len=best.d-padH;post.scale.set(Math.max(2.4,padW*.06),len,Math.max(2.4,padW*.06));post.position.set(0,-padH-len/2,0);g.add(post);
        const brace=new T.Mesh(cart,m.dark);brace.scale.set(padW*.42,Math.max(2,padH*.45),padD*.5);brace.position.set(0,-padH-len+padH*.3,0);g.add(brace);
      }
      if(best){
        // The bogie runs in the pad's own depth band (directly beneath its hanger), not halfway into a deep deck,
        // where the oblique projection lifted its top face above the pad as a dark plate.
        const bogie=new T.Group();bogie.position.set(c.x,-best.top,-padD*.35);bogie.rotation.z=-best.l.angle;mid.add(bogie);
        const body=new T.Mesh(cart,m.alloy);body.scale.set(padW*.5,Math.max(3,padW*.08),padD*.7);body.position.y=Math.max(3,padW*.08)/2+2;bogie.add(body);
        for(const dx of [-.18,.18]){const wh=new T.Mesh(wheel,m.alloy);const r=Math.max(2,padW*.045);wh.scale.set(r,r,padD*.76);wh.position.set(dx*padW,r*.6,0);bogie.add(wh)}
      }
      if(dark){const pool=new T.Mesh(new T.PlaneGeometry(c.w*1.9,c.w*1.9),poolMat);pool.position.set(c.x,-(c.y-c.w*.55),-padD-40);mid.add(pool)}
      else{
        const well=new T.Mesh(new T.PlaneGeometry(c.w*1.55,c.w*1.7),wellMat);well.position.set(c.x+c.w*.04,-(c.y-c.w*.5),-padD-40);mid.add(well);
        const contact=new T.Mesh(new T.PlaneGeometry(c.w*.95,Math.max(6,padH*2.2)),contactMat);contact.position.set(c.x,-(c.y-padH*.15),padD*.2);mid.add(contact);
      }
    }
    track(mid);
    const midCanvas=renderLayer(renderer,mid,obliqueCamera(w,h),w,h,ratio(h));

    // ── NEAR: glazing and balustrades in front of carriers ────────────────────────────
    const near=new T.Scene();lights(near,false);
    for(const l of lines){
      const g=new T.Group();g.position.set(l.cx,-l.cy,0);g.rotation.z=-l.angle;near.add(g);
      const hh=l.truss*.95;
      const pane=new T.Mesh(new T.PlaneGeometry(l.length,hh),m.glass);pane.position.set(0,l.deckH+hh/2,2);g.add(pane);
      const rail=new T.Mesh(new T.BoxGeometry(l.length,Math.max(1.6,l.truss*.07),2),m.edge);rail.position.set(0,l.deckH+hh,3);g.add(rail);
      const n=Math.ceil(l.length/(l.truss*2.6));
      for(let k=0;k<=n;k++){const p=new T.Mesh(new T.BoxGeometry(1.2,hh,1.2),m.edge);p.position.set(-l.length/2+k*l.length/n,l.deckH+hh/2,3);g.add(p)}
    }
    // Large foreground glazing fins at the margins: transparent structure with bright edges.
    // 038 · A fin never crosses a specimen: one whose glazing would overlap a carried object is left out.
    for(const [x,y,a] of [[-w*.02,h*.18,.5],[w*1.02,h*.62,-.42]]){
      const x0=x<w/2?-w*.12:w*.86,x1=x<w/2?w*.14:w*1.12;
      if(carriers.some(c=>c.x+c.w/2>x0&&c.x-c.w/2<x1&&c.y>y-h*.25-c.w*1.2&&c.y<y+h*.25+c.w*.2))continue;
      const fin=new T.Mesh(new T.PlaneGeometry(w*.16,h*.5),material("glass"));fin.material.opacity=.1;fin.position.set(x,-y,40);fin.rotation.y=a;near.add(fin);
      const e=new T.Mesh(new T.BoxGeometry(2,h*.5,2),m.edge);e.material=m.edge.clone();e.material.opacity=.35;e.position.set(x+Math.sign(w/2-x)*w*.07,-y,42);near.add(e);
    }
    track(near);
    const nearCanvas=renderLayer(renderer,near,obliqueCamera(w,h),w,h,ratio(h));
    stats.renders++;stats.lastMs=Math.round(performance.now()-began);stats.lastPixels=farCanvas.width*farCanvas.height+midCanvas.width*midCanvas.height*2;
    return {far:farCanvas,mid:midCanvas,near:nearCanvas,farHeight:farH};
  }finally{
    for(const g of disposables)g.dispose();
    for(const k in m)m[k].dispose();
    renderer.dispose();renderer.forceContextLoss();
  }
}
