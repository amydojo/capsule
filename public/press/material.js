import {createQuality} from "./research/quality-024.mjs";
import {lightingStudy} from "./research/lighting-026.mjs";
import {SIZE as FINISH_SIZE,field as finishField} from "./research/finishing.mjs";
// Finishing appearance model. 038 renders gilding as metal leaf; ?gild=016 keeps the historical diffuse tone.
// Recorded finishing operations are unchanged either way; only their rendering is versioned.
export const GILD_MODEL=globalThis.location&&new URLSearchParams(location.search).get("gild")==="016"?0:1;
import {field,N,D} from "./research/alchemy.mjs";
import {deform} from "./research/elastic.mjs";
import {MoldAtelier} from "./atelier.js";
import {SupplyLibrary,parseMeshGLB,decode64} from "./supplies/import.js";
function outline(m,custom) {
  if(MoldAtelier.names.slice(4).includes(m))return MoldAtelier.contour(m,custom);
  const p = [],
    cx = 260,
    cy = 270;
  function arc(x, y, r, a, b, n) {
    for (let i = 0; i < n; i++) {
      let t = a + ((b - a) * i) / n;
      p.push([
        (x + r * Math.cos(t) - cx) / 200,
        (cy - y - r * Math.sin(t)) / 200,
      ]);
    }
  }
  if (m === "Orb") arc(cx, cy, 172, 0, Math.PI * 2, 128);
  else if (m === "Droplet") {
    let a = [260, 65];
    for (let [b, c, d] of [
      [
        [322, 142],
        [441, 243],
        [431, 340],
      ],
      [
        [420, 440],
        [343, 475],
        [260, 475],
      ],
      [
        [145, 475],
        [71, 409],
        [89, 326],
      ],
      [
        [105, 234],
        [220, 137],
        [260, 65],
      ],
    ]) {
      for (let i = 0; i < 32; i++) {
        let t = i / 32,
          u = 1 - t;
        p.push([
          (u * u * u * a[0] +
            3 * u * u * t * b[0] +
            3 * u * t * t * c[0] +
            t * t * t * d[0] -
            cx) /
            200,
          (cy -
            u * u * u * a[1] -
            3 * u * u * t * b[1] -
            3 * u * t * t * c[1] -
            t * t * t * d[1]) /
            200,
        ]);
      }
      a = d;
    }
  } else {
    let w = m === "Card" ? 160 : 146,
      h = m === "Card" ? 210 : 192,
      r = m === "Card" ? 29 : 65;
    arc(cx + w - r, cy - h + r, r, -Math.PI / 2, 0, 32);
    arc(cx + w - r, cy + h - r, r, 0, Math.PI / 2, 32);
    arc(cx - w + r, cy + h - r, r, Math.PI / 2, Math.PI, 32);
    arc(cx - w + r, cy - h + r, r, Math.PI, Math.PI * 1.5, 32);
  }
  return p;
}
import * as T from "./vendor/three.module.min.js";
const white = new T.Color(0xffffff),
  V = T.Vector3;
// The same contour carries the silicone lip, liquid contact line and polished edge.
function profile(points, rows) {
  const perimeter = [],
    positions = [],
    indices = [],
    n = points.length;
  rows.forEach(([radius, height], j) =>
    points.forEach(([x, y], i) => {
      perimeter.push(radius);
      positions.push(
        x * radius,
        y * radius,
        typeof height === "function" ? height(x, y) : height,
      );
      if (j) {
        const a = (j - 1) * n + i,
          b = (j - 1) * n + ((i + 1) % n);
        indices.push(a, a + n, b, b, a + n, b + n);
      }
    }),
  );
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("perimeter", new T.Float32BufferAttribute(perimeter, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function texture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function standard(color, metalness = 0, roughness = 0.5) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
function environment(renderer,profile) {
  const studio = new T.Scene();
  studio.background = profile?new T.Color(.019,.021,.023):new T.Color(0.055, 0.051, 0.05);
  const cards=profile?[
    [-3.7,2.5,2.8,1.3,5.8,13,profile.keyColor],
    [3.4,1.1,-2.2,.44,5.2,17,profile.rimColor],
    [-.8,3.6,-2.5,3.5,1.1,7,profile.rimColor],
    [2.4,-1.8,3.2,2.2,3.1,1.5,0xe9edf2],
    [0,1,-4,3,3,3.5,profile.rimColor]
  ]:[
    [-3, 2, 2, 1, 6, 10],
    [2, 4, -1, 6, 2, 5],
    [3, 0, 1, 0.25, 5, 14],
    [-1, -3, -2, 5, 1, 2],
    [0, 1, -4, 4, 5, 1.2],
    [-1, 2, 5, 4, 0.32, 4],
    [3.3, 2.1, 5, 0.46, 3, 4],
  ];
  for(const [x,y,z,w,h,power,tint] of cards){
    const card = add(
      studio,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: tint===undefined?new T.Color(power,power*.98,power*.95):new T.Color(tint).multiplyScalar(power),
      }),
      x,
      y,
      z,
    );
    card.lookAt(0, 0, 0);
  }
  const pm = new T.PMREMGenerator(renderer),
    map = pm.fromScene(studio, 0.015).texture;
  pm.dispose();
  return map;
}
function resin() {
  const mat = new T.MeshPhysicalMaterial({
    transmission: 1,
    ior: 1.49,
    clearcoat: 1,
    clearcoatRoughness: 0.044,
    iridescence: 0.01,
    dispersion: 0.1,
  });
  const fields = {
    lightRig:new V(),inclusionLight:new T.Vector2(-.046,.060),additives:0,quick:18,volume:null,wetHeight:0,finishMask:null,finishOn:0,gildModel:GILD_MODEL,
    heights: new V(-0.132, 0, 0.132),
    modern: 0,
    cloudiness: 0,
    suspended: 0,
    rearFilm: null,
    midFilm: null,
    frontFilm: null,
    localView: new T.Matrix4(),
    localProjection: new T.Matrix4(),
    flow: 0,
    opal: 0,
    tag: 0,
    seed: 0,
    cut1: 1,
    cut2: 1,
    dyeA: new T.Color(),
    dyeB: new T.Color(),
    dyeC: new T.Color(),
  };
  for (const k in fields) fields[k] = { value: fields[k] };
  mat.userData.fields = fields;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, fields);
    shader.vertexShader =
      "attribute float perimeter; varying float radial; varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n radial=perimeter;localP=position;",
      );
    shader.fragmentShader =
      `varying float radial; varying vec3 localP;
 uniform highp sampler3D volume; uniform float wetHeight,quick,additives;
 uniform float flow,opal,tag,seed,cut1,cut2;
 uniform sampler2D finishMask; uniform float finishOn,gildModel;
 uniform vec3 lightRig; uniform vec2 inclusionLight; uniform vec3 heights; uniform float modern,cloudiness,suspended;
 uniform sampler2D rearFilm,midFilm,frontFilm;
 uniform mat4 localView,localProjection;
 // Trace from the curved entrance face to a capture plane. The three
 // captures contain real depth-tested meshes under the current studio rig.
 vec3 throughPlane(sampler2D film, float height, vec3 ray, vec3 base, float facing){
   float distanceInBody=clamp((height-localP.z)*sign(ray.z)/max(.32,abs(ray.z)),0.,.63);
   vec4 h=localProjection*vec4(localP+ray*distanceInBody,1.);
   vec2 uv=.5+.5*h.xy/h.w;
   vec4 surface=localProjection*vec4(localP,1.);
   vec2 original=.5+.5*surface.xy/surface.w;
   uv=mix(original,uv,.90*smoothstep(.16,.64,abs(facing)));
   vec4 art=texture2D(film,uv);
   float path=distanceInBody;
   vec2 d=vec2(.00048+.002*path+.003*cloudiness,0.);
   vec4 soft=(texture2D(film,uv+d)+texture2D(film,uv-d)+texture2D(film,uv+d.yx)+texture2D(film,uv-d.yx))*.25;
   art=mix(art,soft,(.075+.48*path+.28*cloudiness)*(1.-.56*lightRig.z));
   // Project a faint soft shadow behind the inclusion, with separation
   // proportional to the space between it and the exit surface.
   float gap=max(.0,.18+height*sign(facing));
   vec2 penumbra=vec2(.002+gap*.012,0.);
   vec2 under=uv+inclusionLight*gap;
   float shade=.25*(texture2D(film,under+penumbra).a+texture2D(film,under-penumbra).a+
    texture2D(film,under+penumbra.yx).a+texture2D(film,under-penumbra.yx).a);
   base*=1.-shade*.23;
   float clarity=exp(-path*(.52+cloudiness*2.35))*(1.-cloudiness*.19);
   return base*(1.-art.a*clarity)+art.rgb*clarity;
 }
 uniform vec3 dyeA,dyeB,dyeC;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float cloud(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 ` +
      shader.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
 vec2 fu=clamp(localP.xy*.45+.5,vec2(.002),vec2(.998));
 fu.y=(fu.y+step(0.,localP.z))*.5;
 vec4 authoredFinish=texture2D(finishMask,fu);
 float frost=finishOn*max(0.,(authoredFinish.r-.502)*2.);
 float polish=finishOn*max(0.,(.502-authoredFinish.r)*2.);
 float gild=finishOn*authoredFinish.g,etch=finishOn*authoredFinish.b;
 // GILD 038: leaf coverage is a crisp, slightly torn threshold of the authored mask; 016 keeps the soft mask.
 float leafGrain=cloud(fu*vec2(260.,520.))+.5*cloud(fu*vec2(700.,1400.))-.75;
 float leaf=gildModel>.5?finishOn*smoothstep(.28,.36,authoredFinish.g+.08*leafGrain):gild;
 roughnessFactor=mix(roughnessFactor,.16,gildModel*leaf);
 roughnessFactor=clamp(roughnessFactor*(1.-.65*polish)+.7*frost+.24*etch,.018,1.);
 `).replace(
        "#include <transmission_fragment>",
        `
 vec2 p=localP.xy; if(tag>.5 && distance(p,vec2(0.,.805))<.062)discard;
 float r=length(p),a=flow*exp(-2.*r*r)+.52*sin(r*5.+seed);
 vec2 st=mat2(cos(a),sin(a),-sin(a),cos(a))*p+seed;
 float vein=cloud(st*3.+cloud(st*4.))+.33*cloud(st*13.)+.11*cloud(st*34.)-.72;
 float level=(localP.z+.19)/.38+.035*vein;
 vec3 pigment=mix(mix(dyeA,dyeB,smoothstep(cut1-.02,cut1+.02,level)),dyeC,smoothstep(cut2-.02,cut2+.02,level));
 float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
 vec3 fire=.5+.5*cos(vec3(0.,2.1,4.2)+vein*6.+grazing*9.+normal.x*3.);
 if(modern>.5)fire=mix(vec3(.63,.74,.84),mix(vec3(.98,.63,.43),vec3(.19,.83,.78),fire.g),smoothstep(.18,.93,fire.r));
 totalDiffuse*=pigment*(1.+.18*vein);
 totalDiffuse+=opal*fire*fire*(.27+.17*vein);
 ` +
          T.ShaderChunk.transmission_fragment
            .replace(
              "material.thickness = thickness;",
              `
 material.thickness=thickness*(1.+grazing*1.6+.2*vein);
 `,
            )
            .replace("material.transmission = transmission;","material.transmission = transmission*(1.-(gildModel>.5?.97*leaf:.77*gild)-.32*frost);")
            .replace(
              "material.attenuationColor = attenuationColor;",
              "material.attenuationColor = attenuationColor*pigment;",
            ) +
          `
 if(modern>.5){
   // Shorter optical paths retain contrast. Keep the front specular lobe
   // separate so that the same strip light travels over every inclusion.
   float edge=smoothstep(.10,.74,grazing);
   totalDiffuse*=1.-.37*edge;
   totalDiffuse+=vec3(.038,.069,.074)*edge;
   vec3 objectNormal=transpose(mat3(localView))*normal;
   float wall=1.-smoothstep(.10,.86,abs(objectNormal.z));
   float bead=exp(-pow(abs(localP.z+.137)*37.,2.));
   float crown=exp(-pow(abs(localP.z-.116)*50.,2.));
   totalDiffuse=mix(totalDiffuse,totalDiffuse*vec3(.51,.64,.68)+vec3(.07,.066,.047),wall*.85);
   totalDiffuse+=wall*(.26*bead+.11*crown)*vec3(.98,1.,.99);
   // Optical roll-off across the cast shoulder. The inner light line
   // follows the contour rather than a rectangular screen-space border.
   float inner=exp(-pow(abs(radial-.914)*60.,2.));
   float line=exp(-pow(abs(radial-.948)*105.,2.));
   float incidence=.5+.5*dot(normal,normalize(vec3(-.52,.82,.25)));
   float thicknessBand=smoothstep(.86,.97,radial);
   totalDiffuse*=1.-.23*inner-.22*thicknessBand;
   totalDiffuse+=vec3(.72,.88,1.)*(.34*line+.16*thicknessBand)*incidence;
   // Studio strip response follows the refracting shoulder. No painted reflections.
   if(lightRig.z>0.){
     float tilt=dot(normal.xy,lightRig.xy);
     float wrap=clamp(.46+.54*tilt,0.,1.);
     totalDiffuse*=1.-(.26+.27*(1.-wrap))*thicknessBand;
     totalDiffuse+=lightRig.z*(.12*bead+.36*line+.20*wall)*wrap*vec3(.84,.96,1.);
   }
   vec3 bare=totalDiffuse;
   if(suspended>.5){
     vec3 incident=normalize(-vViewPosition);
     mat3 basis=mat3(localView); vec3 direction=vec3(dot(basis[0],refract(incident,normal,1./1.49))/dot(basis[0],basis[0]),dot(basis[1],refract(incident,normal,1./1.49))/dot(basis[1],basis[1]),dot(basis[2],refract(incident,normal,1./1.49))/dot(basis[2],basis[2]));
     float side=localView[2].z;
     if(side>0.)totalDiffuse=throughPlane(rearFilm,heights.x,direction,totalDiffuse,side);
     else totalDiffuse=throughPlane(frontFilm,heights.z,direction,totalDiffuse,side);
     totalDiffuse=throughPlane(midFilm,heights.y,direction,totalDiffuse,side);
     if(side>0.)totalDiffuse=throughPlane(frontFilm,heights.z,direction,totalDiffuse,side);
     else totalDiffuse=throughPlane(rearFilm,heights.x,direction,totalDiffuse,side);
   }
   totalDiffuse=mix(totalDiffuse,bare,wall*smoothstep(.18,.58,abs(localView[2].z)));
   if(wetHeight>0.){
     vec3 vRay=refract(normalize(-vViewPosition),normal,1./1.493);
     mat3 mv=mat3(localView);
     vec3 ray=transpose(mv)*vRay;
     ray.z/=dot(mv[2],mv[2]);
     float startZ=clamp(localP.z,-.19,-.19+.38*wetHeight);
     float path=min(1.6,.38*wetHeight/max(.05,abs(ray.z)));
     vec3 rgb=totalDiffuse;
     int samples=int(quick+.5);
     for(int j=samples-1;j>=0;j--){
       float t=(float(j)+.5)/float(samples);
       vec3 q=vec3(localP.xy,startZ)+ray*path*t;
       vec3 coord=vec3(q.xy*.45+.5,(q.z+.19)/.38);
       if(any(lessThan(coord,vec3(0)))||any(greaterThan(coord,vec3(1))))continue;
       vec4 m=texture(volume,coord);
       // Filter the cloud, but decode foil identity before interpolation.
       float fleck=0.;
       if(additives>.5){
         vec3 cells=vec3(textureSize(volume,0));
         vec3 cell=min(coord*cells,cells-.0001);
         float code=texelFetch(volume,ivec3(cell),0).a;
         if(code>.68&&code<.95)fleck=code;
         if(code>.68||m.a>code+.035)m.a=0.;
         if(code>.95)m.a=1.;
       }
       float ds=(18./float(samples))/max(.5,abs(ray.z));
       rgb*=exp(-ds*(m.r*vec3(.095,1.28,.69)+m.g*vec3(1.25,.49,.09)));
       rgb+=ds*(m.r*vec3(.069,.002,.012)+m.g*vec3(.004,.025,.077));
       rgb=mix(rgb,vec3(1.05,.965,.84),1.-exp(-.51*m.b*ds));
       vec3 nacre=.57+.37*cos(vec3(.1,2.,4.1)+normal.x*5.+m.a*6.+q.z*12.);
       rgb=mix(rgb,nacre,1.-exp(-m.a*.72));
       if(fleck>0.){
         float glint=pow(.5+.5*cos(34.*normal.x+q.y*54.+q.z*96.),4.);
         vec3 metal=fleck<.81?vec3(.36,.49,.58):vec3(1.12,.34,.065);
         vec2 xy=fract(coord.xy*vec2(textureSize(volume,0).xy))-.5;
         float edge=length(xy*vec2(1.,fleck<.81?1.3:.86));
         rgb=mix(rgb,metal*(.37+2.6*glint),1.-smoothstep(.31,.58,edge));
       }else if(m.a>.72)rgb=mix(rgb,vec3(1.3,.69,.12),smoothstep(.72,.95,m.a));
     }
     totalDiffuse=rgb;
   }
   totalSpecular*=.59;
 }else totalDiffuse*=1.-.63*smoothstep(.12,.77,grazing);
 totalDiffuse+=opal*fire*fire*(.068+.065*grazing);
 vec3 metalTone=authoredFinish.a<.25?vec3(.84,.55,.23):authoredFinish.a<.75?vec3(.67,.74,.80):vec3(.82,.35,.18);
 totalDiffuse=mix(totalDiffuse,totalDiffuse*.62+vec3(.46,.48,.47),frost*.67);
 totalDiffuse=mix(totalDiffuse,totalDiffuse*.43+vec3(.46),etch*.62);
 float shine=.44+.56*pow(max(0.,dot(normal,normalize(vec3(-.5,.7,.5)))),3.);
 if(gildModel>.5){
   // GILD 038 · metal leaf: a conductor has no diffuse body; its colour is the tinted reflection of the room.
   // Crisp torn edge from the authored mask (threshold with fine grain), per-flake tone variation, and a
   // view-dependent studio reflection (bright above, dark below) with one tight key highlight. No added glow.
   // Leaf is laid in overlapping, slightly crinkled sheets: each tilts the reflection a little, so the
   // surround breaks into bright and deep facets (how leaf reads as metal), never pixel noise.
   vec2 crinkle=vec2(cloud(fu*vec2(54.,108.)),cloud(fu*vec2(54.,108.)+7.3))-.5+.35*(vec2(cloud(fu*vec2(170.,340.)),cloud(fu*vec2(170.,340.)+2.9))-.5);
   vec3 vd=normalize(vViewPosition),R=normalize(reflect(-vd,normal)+vec3(crinkle*.95,0.));
   // Studio surround: soft box up-left, darker floor right. Tilting the specimen sweeps the leaf through it.
   float room=smoothstep(-.5,.65,R.y-.45*R.x);
   float sheen=pow(max(0.,dot(R,normalize(vec3(-.45,.55,.7)))),14.),key=pow(max(0.,dot(R,normalize(vec3(-.5,.7,.5)))),70.);
   vec3 mt=metalTone*metalTone;                                    // inter-reflection saturates the colour
   vec3 body=mix(mt*.3,mt*.95+metalTone*.12,room);
   vec3 leafRGB=body+metalTone*sheen*.7+mix(metalTone,vec3(1.),.3)*key*.9;
   totalDiffuse=mix(totalDiffuse,leafRGB,leaf);
 }else totalDiffuse=mix(totalDiffuse,metalTone*shine+totalSpecular*.62,gild*.96);
 totalSpecular*=1.+.45*polish;
 `,
      );
  };
  return mat;
}
// Qualification counters (cheap integer/time accumulators; read by scripts/profile-036.py).
export const renderStats=globalThis.__capsuleRenderStats??={updates:0,updateMs:0,canvasResizes:0,filmResizes:0,filmPasses:0};
export function createStudio(canvas, queue, E) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  let failure = "";
  const {profile:look}=lightingStudy(location.search);
  const quality=createQuality(),gl=renderer.getContext();
  const timer=gl.getExtension("EXT_disjoint_timer_query_webgl2"),pending=[];
  let lastInteractive=null;
  function pollGPU(){
    if(!timer)return;
    const disjoint=gl.getParameter(timer.GPU_DISJOINT_EXT);
    for(let i=pending.length-1;i>=0;i--){
      const {query,q}=pending[i];
      if(disjoint||gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
        if(!disjoint)quality.observe(q,Math.max(q.cpuMs||0,q.presentMs||0,gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6));
        gl.deleteQuery(query);pending.splice(i,1);
      }
    }
  }
  function startGPU(q){
    if(!timer||!q.moving||pending.length>=4)return null;
    const query=gl.createQuery();if(query)gl.beginQuery(timer.TIME_ELAPSED_EXT,query);return query
  }
  function endGPU(query,q){if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);pending.push({query,q})}}
  function feedback(ms){if(lastInteractive){lastInteractive.presentMs=ms;if(!lastInteractive.gpuPending)quality.observe(lastInteractive,Math.max(lastInteractive.cpuMs||0,ms))}}

  renderer.debug.onShaderError = (gl, p, v, f) => {
    failure =
      gl.getShaderInfoLog(f) ||
      gl.getShaderInfoLog(v) ||
      gl.getProgramInfoLog(p) ||
      "Shader error";
  };
  renderer.setSize(780, 810, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.99;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 520 / 540, 0.05, 30);
  camera.position.z = 4.78;
  scene.environment = environment(renderer,look);
  const key = new T.DirectionalLight(0xfff0df, 1.45);
  key.position.set(-3, 4, 5);
  scene.add(key);
  // Back/edge illumination complements the asymmetric PMREM strip rig.
  const rim=look?new T.DirectionalLight(look.rimColor,look.rim):null;
  if(rim){rim.position.set(3.5,1.5,-3);rim.layers.enableAll();scene.add(rim);}
  const random = E.rng(400);
  const paper = texture(768, (g, n) => {
    const im = g.createImageData(n, n);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = 158 + random() * 12;
      im.data.set([v + 8, v + 1, v - 9, 255], i);
    }
    g.putImageData(im, 0, 0);
  });
  paper.wrapS = paper.wrapT = T.RepeatWrapping;
  paper.repeat.set(4, 4);
  const workshopBackdrop=add(
    scene,
    new T.PlaneGeometry(12, 12),
    new T.MeshStandardMaterial({ map: paper, roughness: 1 }),
    0,
    0,
    -1.5,
  );
  const root = new T.Group(),
    tray = new T.Group(),
    body = new T.Group();
  scene.add(root);
  root.add(tray, body);
  const replay={}
  let lastVolume=""
  const voxels=new T.Data3DTexture(new Uint8Array(N*N*D*4),N,N,D)
  voxels.minFilter=voxels.magFilter=T.LinearFilter
  voxels.needsUpdate=true
  const glass = resin(),
    shell = add(body, new T.BufferGeometry(), glass);
  const finishMap=new T.DataTexture(finishField(null),FINISH_SIZE,FINISH_SIZE*2,T.RGBAFormat);
  finishMap.minFilter=finishMap.magFilter=T.LinearFilter;finishMap.needsUpdate=true;
  glass.userData.fields.finishMask.value=finishMap;let lastFinish="";
  // A polished inside wall and rear interface contribute to the transmission pass.
  const backMat = new T.MeshStandardMaterial({
    color: 0x80716a,
    metalness: 0.85,
    roughness: 0.105,
    side: T.BackSide,
  });
  backMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 lp;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n lp=position;",
      );
    shader.fragmentShader =
      "varying vec3 lp;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        "if(lp.z < -.185)discard;",
      );
  };
  const back = add(body, shell.geometry, backMat);
  const bore = add(
    body,
    new T.CylinderGeometry(0.062, 0.062, 0.41, 64, 1, true),
    new T.MeshStandardMaterial({
      color: 0x908787,
      side: T.DoubleSide,
      metalness: 0.8,
      roughness: 0.14,
    }),
    0,
    0.805,
    0,
  );
  bore.rotation.x = Math.PI / 2;
  const pin = add(
    root,
    new T.CylinderGeometry(0.061, 0.061, 0.47, 64),
    standard(0x898275),
    0,
    0.805,
    0.034,
  );
  pin.rotation.x = Math.PI / 2;
  const silicone=look?new T.MeshPhysicalMaterial({
    color:look.silicone,metalness:0,roughness:look.roughness,ior:1.43,
    clearcoat:.10,clearcoatRoughness:.48,sheen:.16,sheenColor:0x9ca8aa,sheenRoughness:.76
  }):standard(0x827e77,0,.65);
  const base=look?new T.MeshPhysicalMaterial({color:look.base,roughness:.51,metalness:0,ior:1.43,clearcoat:.06,clearcoatRoughness:.58}):standard(0xc5beb0);
  const shadow = add(
    scene,
    new T.PlaneGeometry(4.45, 4.45),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      color: 0x231913,
    }),
    0.1,
    -0.11,
    -1.47,
  );
  // PHOTON 024: experimental projected geometry mask. Keep the inherited renderer
  // accessible for exact A/B comparisons with ?optics=legacy.
  const photon = new URLSearchParams(location.search).get("optics") !== "legacy";
  const extent=3.6, receiverZ=-1.47, maskSize=512;
  const maskScene=new T.Scene(), maskCamera=new T.Camera();
  const maskTarget=photon?new T.WebGLRenderTarget(maskSize,maskSize,{depthBuffer:false,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}):null;
  const slope={value:new T.Vector2()};
  function maskMaterial(strength){
    return new T.ShaderMaterial({
      uniforms:{slope,strength:{value:strength},receiverZ:{value:receiverZ},extent:{value:extent}},
      vertexShader:"uniform vec2 slope;uniform float receiverZ,extent;void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec2 q=p.xy-slope*(p.z-receiverZ);gl_Position=vec4(q/extent,0.,1.);}",
      fragmentShader:"uniform float strength;void main(){gl_FragColor=vec4(strength);}",
      side:T.DoubleSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
      blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      blendEquationAlpha:T.MaxEquation,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor
    });
  }
  const opaqueMask=photon?maskMaterial(.95):null, resinMask=photon?maskMaterial(.18):null;
  const projected=photon?add(scene,new T.PlaneGeometry(extent*2,extent*2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{mask:{value:maskTarget.texture},strength:{value:.3},radius:{value:.007},tint:{value:new T.Color(0x493d33)}},
    vertexShader:"varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec2 st;uniform sampler2D mask;uniform float strength,radius;uniform vec3 tint;
    float sampleMask(vec2 p){return texture2D(mask,p).a;}
    float blur9(float r){vec2 d=vec2(r,0.);return (4.*sampleMask(st)+2.*(sampleMask(st+d)+sampleMask(st-d)+sampleMask(st+d.yx)+sampleMask(st-d.yx))+sampleMask(st+d+d.yx)+sampleMask(st+d-d.yx)+sampleMask(st-d+d.yx)+sampleMask(st-d-d.yx))/16.;}
    void main(){float a=(.24*blur9(radius*.38)+.76*blur9(radius))*strength;gl_FragColor=vec4(tint,a);
    #include <colorspace_fragment>
    }`
  }),0,0,receiverZ):null;
  const proxies=new WeakMap();
  const clearBefore=new T.Color();
  function castPhoton(c,exhibitionMode,studio,m){
    if(!photon)return;
    scene.updateMatrixWorld(true);
    const keyVector=key.position;
    slope.value.set(keyVector.x,keyVector.y).divideScalar(Math.max(.25,keyVector.z));
    const q=projected.material.uniforms;
    q.strength.value=exhibitionMode?(studio?.24:.20):.34;
    q.radius.value=.010+.006*Math.max(0,m?.z??0);
    if(look){
      q.strength.value=exhibitionMode?(studio?look.shadow*.76:look.shadow*.55):look.shadow;
      q.radius.value=look.spread+.008*Math.max(0,m?.z??0);
    }
    q.tint.value.setHex(look?.backdrop===0xf3efe4?0x605aa8:exhibitionMode?0x292521:0x493d33);
    resinMask.uniforms.strength.value=Math.min(.86,Math.max(.12,1-glass.transmission+.16*c.density));
    maskScene.clear();
    function include(mesh,mat){
      if(!mesh?.visible||!mesh.isMesh||!mesh.geometry?.attributes?.position)return;
      let p=proxies.get(mesh);
      if(!p){p=new T.Mesh(mesh.geometry,mat);p.matrixAutoUpdate=false;p.frustumCulled=false;proxies.set(mesh,p);}
      p.geometry=mesh.geometry;p.material=mat;p.matrix.copy(mesh.matrixWorld);p.matrixWorldNeedsUpdate=true;
      maskScene.add(p);
    }
    if(tray.visible)tray.traverseVisible(o=>include(o,opaqueMask));
    if(shell.visible)include(shell,resinMask);
    if(pin.visible)include(pin,opaqueMask);
    if(ring.visible)include(ring,opaqueMask);
    if(findings.visible)findings.traverseVisible(o=>include(o,opaqueMask));
    // Limit additional draw calls; only deliberate inclusions, not generated microbubbles.
    let budget=32;
    for(const group of contents.children){
      if(group.userData.index===undefined||!group.visible)continue;
      group.traverseVisible(o=>{if(budget>0&&o.isMesh){include(o,opaqueMask);budget--;}});
    }
    const previous=renderer.getRenderTarget(), alpha=renderer.getClearAlpha();
    renderer.getClearColor(clearBefore);
    try{
      renderer.setRenderTarget(maskTarget);renderer.setClearColor(0,0);renderer.clear();
      renderer.render(maskScene,maskCamera);
    }finally{
      renderer.setRenderTarget(previous);renderer.setClearColor(clearBefore,alpha);
    }
  }
  const stream = add(root, new T.CylinderGeometry(0.024, 0.056, 1, 24), glass);
  const contents = new T.Group();
  body.add(contents);
  const ring=add(body,new T.TorusGeometry(.227,.021,18,72),standard(0xdca85c,.94,.19),0,1.034,0)
  ring.rotation.y=Math.PI/2-.13
  ring.visible=false
  const findings=new T.Group();body.add(findings);findings.position.set(.18,1.14,.045);
  const findingMetal=standard(0xdca85c,.94,.22),links=new T.Group(),pendant=new T.Group(),clasp=new T.Group();findings.add(links,pendant,clasp);
  for(let j=0;j<5;j++){const link=add(links,new T.TorusGeometry(.063,.012,10,32),findingMetal,0,-.105*j,0);link.rotation.y=j%2?Math.PI/2:0;link.scale.y=1.2;}
  const jump=add(pendant,new T.TorusGeometry(.049,.010,10,32),findingMetal,0,-.045,0);jump.rotation.y=.55;
  add(pendant,new T.SphereGeometry(.087,24,16),new T.MeshPhysicalMaterial({color:0xf0e1d2,roughness:.21,clearcoat:.8,iridescence:.16}),0,-.18,0);
  const hook=add(clasp,new T.TorusGeometry(.084,.018,12,40,Math.PI*1.75),findingMetal,0,-.12,0);hook.scale.y=1.55;hook.rotation.z=.48;
  add(clasp,new T.CylinderGeometry(.014,.014,.09,10),findingMetal,.058,-.12,0).rotation.z=-.6;
  findings.visible=false;
  const textures = new Map(),
    loader = new T.TextureLoader();
  let shape,
    points,
    signature,
    geometryKey,
    zoom = 1,
    swirl = 0;
  function clear(group) {
    group.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
    group.clear();
  }
  let shapeKey="",thicknessScale=1;
  function setMold(m,custom) {
    shape = m;
    shapeKey=JSON.stringify([m,custom??null]);
    points = outline(m,custom);
    boundary.value?.dispose();
    boundary.value = texture(512, (g) => {
      g.translate(256, 256);
      g.beginPath();
      points.forEach(([x, y]) => g.lineTo(x * 225, -y * 225));
      g.closePath();
      g.fill();
      if (m === "Tag") {
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        g.arc(0, -0.805 * 230, 0.066 * 230, 0, Math.PI * 2);
        g.fill();
      }
    });
    clear(tray);
    add(
      tray,
      profile(points, [
        [1.14, -0.26],
        [1.15, -0.23],
        ...Array.from({length:14},(_,i)=>[1.15,-.23+.41*(i+1)/14]),
        [1.145, 0.22],
        [1.13, 0.236],
        [1.105, 0.24],
        [1.035, 0.24],
        [1.01, 0.228],
        [1.003, 0.21],
        ...Array.from({length:14},(_,i)=>[1.003,.21-.404*(i+1)/14]),
      ]),
      silicone,
    );
    add(
      tray,
      profile(points, Array.from({length:21},(_,i)=>[1.003*(1-i/20),-.194])),
      base,
    );
    shadow.material.map?.dispose();
    shadow.material.map = texture(512, (g, n) => {
      g.translate(256, 256);
      g.beginPath();
      points.forEach(([x, y]) => g.lineTo(x * 176, -y * 176));
      g.closePath();
      g.fillStyle = "white";
      for (let blur of [25, 9]) {
        g.filter = "blur(" + blur + "px)";
        g.fill();
      }
    });
    shadow.material.needsUpdate = true;
  }
  function fill(c, s, pouring) {
    const f = c.fill,
      z = -0.19 + 0.38 * f,
      h = Math.min(0.065, f * 0.14),
      wet = 1 - s.alpha;
    const k = [modern, shapeKey, f, wet, pouring, swirl].join("/");
    if (k === geometryKey) return;
    geometryKey = k;
    const rows = [
      [0, -0.19],
      [0.91, -0.19],
      [0.96, -0.186],
      [0.99, Math.min(z - h, -0.167)],
      [1, Math.min(z - h, -0.15)],
      [1, z - h],
      [0.994, z - h * 0.5],
      [0.977, z - h * 0.13],
      [0.95, z],
    ];
    if (modern) {
      // Rounded heel, long shoulder and continuously tangent rolled rim.
      rows.length = 0;
      const radius = Math.min(f * 0.17, 0.086);
      rows.push([0, -0.19], [0.88, -0.19]);
      for (let j = 0; j <= 10; j++) {
        const a = (j * Math.PI) / 20;
        rows.push([
          0.916 + 0.084 * Math.sin(a),
          -0.19 + radius * 0.72 * (1 - Math.cos(a)),
        ]);
      }
      for (let j = 0; j <= 14; j++) {
        const a = (j * Math.PI) / 28;
        rows.push([0.89 + 0.11 * Math.cos(a), z - radius * (1 - Math.sin(a))]);
      }
    }
    for (let i = modern ? 44 : 47; i >= 0; i--) {
      const t = i / 50;
      rows.push([
        t,
        (x, y) => {
          const d = Math.hypot(x * t - 0.09, y * t - 0.05);
          return (
            z +
            (modern
              ? (0.088 - 0.023 * wet) *
                Math.min(1, 4 * f) *
                Math.max(0, 1 - (t / 0.89) ** 2) *
                (0.98 + 0.02 * t * t * (x * x + y * y))
              : (0.061 - 0.016 * wet) * (1 - t * t * (x * x + y * y) * 0.84)) +
            wet * (modern ? 0.009 : 0.023) * Math.exp((t - 0.94) * 33) +
            (pouring
              ? 0.024 * Math.sin(36 * d - 28 * f) * Math.exp(-3 * d)
              : 0) +
            0.018 * swirl * Math.sin(d * 11 + swirl * 6)
          );
        },
      ]);
    }
    shell.geometry.dispose();
    shell.geometry = profile(points, rows);
    back.geometry = shell.geometry;
  }
  // Clip large embedded artwork and hardware in the specimen coordinate system.
  const inverse = new T.Matrix4(),
    boundary = { value: null };
  function clip(m) {
    m.material.onBeforeCompile = (shader) => {
      shader.uniforms.toLocal = { value: inverse };
      shader.uniforms.boundary = boundary;
      shader.vertexShader =
        "uniform mat4 toLocal; varying vec3 at;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n at=(toLocal*modelMatrix*vec4(position,1.)).xyz;",
        );
      shader.fragmentShader =
        "uniform sampler2D boundary; varying vec3 at;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          "if(texture2D(boundary,at.xy*.45+.5).a<.5)discard;",
        );
    };
  }
  const importedMeshes=new Map();
  function imported(glb){if(!importedMeshes.has(glb)){if(importedMeshes.size>=8)importedMeshes.delete(importedMeshes.keys().next().value);importedMeshes.set(glb,parseMeshGLB(decode64(glb)))}return importedMeshes.get(glb)}
  function insert(o, i, c, s) {
    const a = E.inclusion(o, s, c),
      g = new T.Group();
    contents.add(g);
    g.userData.index = i;
    g.position.set(
      a.x * 0.875,
      -a.y,
      ((a.depth ?? 0.22 + (i % 4) * 0.18) - 0.5) *
        (modern ? (o.kind === "bead" ? 0.222 : 0.292) : 0.245),
    );
    g.rotation.z = (-a.rot * Math.PI) / 180;
    g.scale.set(a.size, a.size, Math.min(a.size, 1));
    if(o.kind==="supply"||o.kind==="model"){
      const src=o.kind==="supply"?SupplyLibrary.get(o.assetId):imported(o.glb);
      if(!src)throw Error("Missing versioned supply");
      const dim=o.kind==="supply"?src.dimensionsMm.map(v=>v/1000):src.dimensions;
      // Fit the complete depth of the object to the casting rather than flattening it.
      const max=Math.max(...dim), factor=Math.min(.54/max,.16/Math.max(dim[2],1e-8)),halfZ=dim[2]*factor*Math.min(a.size,1)/2;
      g.position.z=Math.max(-.17+halfZ,Math.min(.17-halfZ,g.position.z));
      for(const part of src.parts){
        let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(part.p.map(v=>v*factor),3));geo.setIndex(part.i);if(part.n)geo.setAttribute("normal",new T.Float32BufferAttribute(part.n,3));else geo.computeVertexNormals();
        const p=typeof part.material==="string"?SupplyLibrary.mat[part.material]:part.material;
        const color=new T.Color().setRGB(...p.baseColorFactor.slice(0,3));
        add(g,geo,new T.MeshStandardMaterial({color,metalness:p.metallicFactor,roughness:p.roughnessFactor,side:T.DoubleSide}));
      }
    }else if (o.kind === "chain") {
      for (let j = -3; j <= 3; j++) {
        const link = add(
          g,
          new T.TorusGeometry(0.062, 0.012, 10, 40),
          standard(0xffbf54, 0.94, 0.14),
          j * 0.1,
          0.058 * Math.cos(j * 0.85),
          0,
        );
        link.scale.y = 0.66;
        link.rotation.x = j % 2 ? 1.08 : 0.18;
        link.rotation.z = -j * 0.2;
      }
    } else if (o.kind === "eye" || o.kind === "bead") {
      const rings =
        o.kind === "eye"
          ? [
              [0.15, 0x122d75],
              [0.11, 0xfff6eb],
              [0.078, 0x23a0ba],
              [0.039, 0x110e18],
            ]
          : [[0.124, 0xffece3]];
      rings.forEach(([r, col], j) => {
        const pearl = add(
          g,
          new T.SphereGeometry(r, 40, 24),
          new T.MeshPhysicalMaterial({
            color: col,
            roughness: 0.17,
            metalness: 0.23,
            iridescence: 0.45,
            clearcoat: 1,
          }),
          0,
          0,
          j * 0.012,
        );
        pearl.scale.z = (rings.length === 1 ? 0.073 : 0.03) / r;
      });
    } else {
      const id =
        o.kind === "text" ? "text:" + o.text : o.src || "./remy-box.svg";
      if (!textures.has(id)) {
        const tex =
          o.kind === "text"
            ? texture(512, (g) => {
                g.fillStyle = "#2e2321";
                g.font = "600 65px serif";
                g.textAlign = "center";
                g.fillText(o.text, 256, 275, 490);
              })
            : loader.load(id, () => {
                signature = null;
                queue();
              });
        tex.colorSpace = T.SRGBColorSpace;
        textures.set(id, tex);
      }
      const map = textures.get(id),
        ar = map.image ? map.image.width / map.image.height : 1;
      add(
        g,
        new T.PlaneGeometry(
          Math.min(0.82, 0.87 * ar),
          Math.min(0.87, 0.82 / ar),
        ),
        new T.MeshBasicMaterial({
          map,
          side: T.DoubleSide,
          alphaTest: 0.22,
          toneMapped: false,
        }),
      );
    }
    if(!c.id||c.renderer==="press-008"){
      // Conservative footprint from actual child geometry. Preserve requested placement in the recipe;
      // deterministic wall fitting resolves its effective position and scale at render time.
      let radius=0,halfZ=0;const v=new T.Vector3();
      g.updateMatrix();
      for(const child of g.children){if(!child.isMesh)continue;child.updateMatrix();let pos=child.geometry.getAttribute("position");for(let k=0;k<pos.count;k++){v.fromBufferAttribute(pos,k).applyMatrix4(child.matrix);radius=Math.max(radius,Math.hypot(v.x*g.scale.x,v.y*g.scale.y));halfZ=Math.max(halfZ,Math.abs(v.z*g.scale.z))}}
      const q=MoldAtelier.fit(points,g.position.x,g.position.y,radius,g.position.z,halfZ,shape==="Tag");
      g.position.set(q.x,q.y,q.z);g.scale.multiplyScalar(q.scale);
    }
  }
  function populate(c, s) {
    const sig = JSON.stringify([
      modern,
      c.objects,
      c.seed,
      c.bubbles,
      c.sparkle,
      c.density,
      c.stir,
      s.travel,
      s.model?s.hours:null,
      shapeKey,
      !c.id||c.renderer==="press-008",
    ]);
    if (signature === sig) return;
    signature = sig;
    clear(contents);
    c.objects.forEach((o, i) => insert(o, i, c, s));
    contents.traverse((m) => {
      if (m.isMesh) clip(m);
    });
    const rng = E.rng(c.seed ^ 71231);
    for (const p of E.particles(c, s)) {
      const x = p.x * 0.875,
        y = -p.y,
        z = Number.isFinite(p.depth)?(p.depth-.5)*.292:(rng() - 0.5) * 0.31;
      if (MoldAtelier.names.slice(4).includes(shape) ? MoldAtelier.signedDistance(points,x,y)<.025 : (
        points.some(([a, b], i) => {
          const [u, v] = points[(i + 1) % points.length];
          return (u - a) * (y - b) - (v - b) * (x - a) > 0.00001;
        })
      ))
        continue;
      const air = p.kind === "bubble",
        r = p.r * (modern ? (air ? 0.58 : 0.44) : 0.79);
      const dot = add(
        contents,
        new T.SphereGeometry(r, 12, 8),
        standard(air ? 0xe8faff : 0xffdc88, air ? 0.86 : 1, air ? 0.09 : 0.19),
        x,
        y,
        z,
      );
      if (air && modern) {
        // A trapped void has a bright crescent, a clear core and a dark rim.
        dot.material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
          float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),.64);
          float glint=pow(max(0.,dot(normal,normalize(vec3(-.43,.59,.68)))),18.);
          outgoingLight=mix(vec3(.54,.53,.48),vec3(.043,.057,.055),rim)+glint*4.+vec3(.9)*rim*max(0.,-normal.y);
          #include <opaque_fragment>`,
          );
        };
      }
      if (!air) {
        dot.scale.set(1.5, 0.8, 0.15);
        dot.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      }
      dot.userData.xy = [x, y];
    }
  }
  let modern = false;
  const films = ["rearFilm", "midFilm", "frontFilm"].map((name, i) => {
    const target = new T.WebGLRenderTarget(1, 1, {
      type: renderer.extensions.has("EXT_color_buffer_float")
        ? T.HalfFloatType
        : T.UnsignedByteType,
    });
    glass.userData.fields[name].value = target.texture;
    return target;
  });
  function expose(width, enabled) {
    const u = glass.userData.fields;
    u.suspended.value = enabled ? 1 : 0;
    camera.updateMatrixWorld();
    u.localView.value.multiplyMatrices(
      camera.matrixWorldInverse,
      body.matrixWorld,
    );
    u.localProjection.value.multiplyMatrices(
      camera.projectionMatrix,
      u.localView.value,
    );
    if (!enabled) return;
    const lights = key.layers.mask, photographicBackground=scene.background;
    scene.background=null;
    key.layers.enableAll();
    renderer.setClearColor(0, 0);
    try {
      for (let i = 0; i < 3; i++) {
        const film = films[i];
        if(film.width!==width){film.setSize(width, (width * 540) / 520);renderStats.filmResizes++}
        renderStats.filmPasses++;
        renderer.setRenderTarget(film);
        camera.layers.set(i + 1);
        renderer.render(scene, camera);
      }
    } finally {
      key.layers.mask = lights;
      scene.background=photographicBackground;
      renderer.setRenderTarget(null);
      renderer.setClearColor(0, 1);
      camera.layers.set(0);
    }
  }
  // A single blurred edge of the existing mold footprint approximates a
  // refracted light pool. This is an artistic proxy, not photon transport.
  const pool=add(scene,shadow.geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{shapeMask:{value:null},axis:{value:new T.Vector2()},tint:{value:new T.Color()},gain:{value:0}},
    vertexShader:"varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform sampler2D shapeMask;uniform vec2 axis;uniform vec3 tint;uniform float gain;varying vec2 st;
    void main(){
      float a=texture2D(shapeMask,st).a;
      float b=texture2D(shapeMask,st+axis*.045).a;
      float edge=max(0.,b-a)*smoothstep(-.1,.34,dot(.5-st,axis));
      gl_FragColor=vec4(tint,gain*edge);
    }`
  }),0,0,-1.44);
  function update(
    c,
    s,
    { yaw, pitch, light, free, pouring, stir, lifting, scale, moving, motion, finishing, exhibition, portrait, rig, focal, displayWidth, qualityTarget, editingVolume, presentationTiming, backdrop },
  ) {
    modern = !c.id || c.renderer === "press-006" || c.renderer === "press-007" || c.renderer === "press-008";
    const fast = moving || pouring || stir > 0 || lifting > 0;
    const began=performance.now();
    pollGPU();
    const complex=!!c.alchemy?.events?.length;
    const shown=displayWidth??canvas.getBoundingClientRect().width;
    const target=qualityTarget??(shown>=700?1040:shown>=590?960:780);
    const q=quality.choose({moving:!!fast,target,complex,fixed:portrait||(canvas.dataset.photo==="yes"?1040:0)});
    const width=q.width;lastInteractive=q.moving&&!q.fixed?q:null;
    if(!q.fixed)canvas.dataset.renderQuality=String(width);
    if (canvas.width !== width){
      renderer.setSize(width, (width * 540) / 520, false);renderStats.canvasResizes++;const w=(renderStats.widths??=[]);w.push(width);if(w.length>64)w.shift()}
    renderStats.updates++;
    if(JSON.stringify([c.mold,c.customShape??null])!==shapeKey)setMold(c.mold,c.customShape);
    thicknessScale=Object.hasOwn(MoldAtelier.profiles,c.profile)?MoldAtelier.profiles[c.profile]:1;
    body.scale.z=thicknessScale;
    zoom = scale;
    camera.zoom = zoom;
    if(focal)camera.setViewOffset(1040,1080,130,135,780,810);
    else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix();
    root.rotation.set(pitch, yaw, -0.065, "YXZ");
    const angle = (light * Math.PI) / 180;
    const exhibitionMode=exhibition==="porcelain"||exhibition==="conservation";
    workshopBackdrop.visible=!exhibitionMode;
    scene.background=exhibitionMode?new T.Color(exhibition==="conservation"?0x252422:0xf0eae0):null;
    renderer.toneMappingExposure=exhibitionMode?(c.material==="Milk"?1.02:1.12):.99;
    scene.environmentRotation.z = angle;
    key.position.set(-4 * Math.cos(angle), 4 + 3 * Math.sin(angle), 5);
    const m=motion
    const retreat=m?.retreat??0
    tray.visible=!free||!!m&&retreat<1
    tray.scale.set(1,1,thicknessScale)
    tray.position.set(0,-2.55*retreat,-1.15*retreat)
    tray.rotation.x=-.38*retreat
    for(const [i,child] of tray.children.entries()){
      if(child.material.side!==T.DoubleSide){child.material.side=T.DoubleSide;child.material.needsUpdate=true}
      deform(child.geometry,points.length,m,i===1)
    }
    body.position.z=(m?.z??0)*thicknessScale
    body.rotation.set((m?.tilt??0)*Math.sin(m?.grip??0),-(m?.tilt??0)*Math.cos(m?.grip??0),0)
    if(m){
      scene.environmentRotation.z+=m.flash*.83+m.load*.12
      key.intensity=1.45+m.flash*1.7
    }else key.intensity=exhibitionMode?(c.material==="Milk"?1.65:2.15):1.45;
    shadow.scale.set(
      free ? 0.91 * Math.max(0.26, Math.abs(Math.cos(yaw))) : 1,
      free ? 0.91 * Math.max(0.32, Math.abs(Math.cos(pitch))) : 1,
      1,
    );
    shadow.material.opacity = free ? (modern ? 0.37 : 0.49) : 0.74;
    if(exhibitionMode)shadow.material.opacity=exhibition==="conservation"?.18:.145;
    // All settings are reset when leaving the photographic stage.
    const studio=exhibitionMode&&rig, cool=studio==="crystal", night=studio==="spectral";
    const lx=-Math.cos(angle+.51),ly=Math.sin(angle+.51);
    scene.environmentIntensity=studio?(night?1.35:cool?.93:.82):1;
    key.color.setHex(studio?(night?0xc7ecff:cool?0xf6fcff:0xffdfb7):0xfff0df);
    glass.userData.fields.lightRig.value.set(lx,ly,studio?(night?1.4:cool?1:.45):0);
    if(studio){
      scene.background.setHex(night?0x18232e:cool?0xd6e0e2:0xeadbc7);
      scene.environmentRotation.set(night?-.35:cool?.18:.11,night?.86:cool?-.33:.24,angle);
      key.position.set(5*lx,5*ly,night?1.9:3.1);
      key.intensity=night?3.8:cool?2.5:2.05;
      renderer.toneMappingExposure=(night?1.22:cool?1.06:1.04)*(c.material==="Milk"?.91:1);
      shadow.material.opacity=night?.27:cool?.15:.21;
    }else scene.environmentRotation.x=scene.environmentRotation.y=0;
    if(look){
      // Preserve user-selected examination rigs. Rebalance rather than replace their colors.
      if(!studio){
        key.position.set(-look.side*Math.cos(angle+.12),look.height+1.35*Math.sin(angle),look.depth);
        key.color.setHex(look.keyColor);
        key.intensity=look.key*(exhibitionMode?1.07:1)+(m?.flash??0)*1.35;
        scene.environmentIntensity=look.fill;
        renderer.toneMappingExposure=look.exposure*(c.material==="Milk"?.98:1);
      }else{
        key.intensity*=1.10;
        scene.environmentIntensity*=Math.max(.63,look.fill);
        key.position.z=Math.max(3.7,key.position.z);
      }
      const az=Math.atan2(key.position.y,key.position.x);
      rim.position.set(-Math.cos(az)*3.8,-Math.sin(az)*1.7+1.2,-3.0);
      rim.color.setHex(look.backdrop===0xf3efe4&&!night?look.rimColor:studio?(night?0xbadfff:cool?0xf3f9ff:0xffe0b7):look.rimColor);
      rim.intensity=look.rim*(studio?1.10:1);
      workshopBackdrop.material.color.setHex(look.backdrop);
      glass.userData.fields.lightRig.value.set(Math.cos(az),Math.sin(az),look.edge*(c.material==="Milk"?.35:c.material==="Opal"?.74:1));
    }
    if(m)shadow.material.opacity=(.74-.37*m.clear)*(1-.46*m.z);
    shadow.position.set(modern ? 0.16 : 0.1, modern ? -0.17 : -0.11, -1.47);
    bore.material.metalness = modern ? 0.46 : 0.8;
    bore.material.color.setHex(modern ? 0xcac6b9 : 0x908787);

    if(studio)shadow.position.set(-lx*.14,-ly*.14,-1.47);
    backMat.color.setHex(modern ? 0x978f85 : 0x80716a);
    backMat.roughness = modern ? 0.072 : 0.105;
    base.color.setHex(modern ? 0xded7c7 : 0xc5beb0);
    silicone.color.setHex(modern ? 0x797570 : 0x827e77);
    if(look){silicone.color.setHex(look.silicone);base.color.setHex(look.base);}
    glass.userData.fields.tag.value = shape === "Tag" ? 1 : 0;
    pin.visible = shape === "Tag" && tray.visible;
    pin.position.y=.805+tray.position.y;
    pin.scale.y=thicknessScale;pin.position.z=(.034-.24*(m?.load??0))*thicknessScale+tray.position.z;
    bore.visible = shape === "Tag" && c.fill > 0.01;
    bore.scale.y = modern ? c.fill * 1.04 : c.fill;
    bore.position.z = -0.19 + 0.19 * c.fill;
    back.visible = shell.visible = c.fill > 0.001;
    stream.visible = pouring;
    stream.position.set(0.09, 0.74, 0.68 + c.fill * 0.18);
    stream.rotation.x = 0.81;
    stream.scale.y = 2.05;
    swirl = stir;
    fill(c, s, pouring);
    populate(c, s);
    const milk = c.material === "Milk",
      opal = c.material === "Opal",
      d = c.density;
    glass.transmission = milk
      ? 0.68 - 0.37 * d
      : opal
        ? 0.84 - 0.22 * d
        : 0.99 - 0.08 * d;
    glass.roughness =
      (milk ? 0.135 : opal ? 0.087 : 0.035) + 0.019 * (1 - s.alpha);
    glass.thickness = 0.29 * c.fill * thicknessScale;
    glass.attenuationDistance = 0.84 - 0.65 * d;
    glass.iridescence = opal ? 0.87 : 0.015;
    glass.dispersion = opal ? 0.55 : 0.055;
    const fields = glass.userData.fields;
    fields.flow.value = c.stir * 0.7 + stir * 5;
    fields.seed.value = c.seed % 131;
    fields.opal.value = opal ? 1 : 0;
    fields.cut1.value = c.layers?.[1] ? c.layers[0].end : 2;
    fields.cut2.value = c.layers?.[2] ? c.layers[1].end : 2;
    for (const [i, k] of ["dyeA", "dyeB", "dyeC"].entries())
      fields[k].value
        .set(c.layers?.[i]?.pigment || c.pigment)
        .lerp(white, 0.68 - 0.53 * d);
    for (const m of contents.children)
      if (m.userData.xy) {
        const [x, y] = m.userData.xy,
          a = stir * 4 * (1 - Math.min(0.99, Math.hypot(x, y)));
        m.position.x = x * Math.cos(a) - y * Math.sin(a);
        m.position.y = y * Math.cos(a) + x * Math.sin(a);
      }
    body.updateWorldMatrix(true, false);
    inverse.copy(body.matrixWorld).invert();
    const u = glass.userData.fields;
    u.additives.value=c.alchemy?.v===15&&c.alchemy.events.some(e=>e.mix?.[6]||e.mix?.[7])?1:0
    u.quick.value=q.samples
    u.volume.value=voxels
    u.wetHeight.value=c.alchemy?.events.length?c.fill:0
    if(u.wetHeight.value){
      const now=Date.now()
      const tick=c.id?s.hours:Math.floor(Math.min(6600,now-(c.alchemy.events.findLast(e=>e.mix)?.at??0))/80)
      // Rotation and light changes do not change a cured pigment volume.
      const preview=!!(editingVolume&&!c.id&&fast&&q.samples<18);
      const key=JSON.stringify([preview,c.seed,c.id,c.alchemy,tick,c.fill])
      if(lastVolume!==key){
        voxels.image.data=field(c,s,now,replay,preview);voxels.needsUpdate=true;lastVolume=key
      }
    }
    u.modern.value = modern ? 1 : 0;
    u.cloudiness.value = milk ? 0.81 : opal ? 0.25 : 0;
    glass.clearcoat = modern ? 0.48 : 1;
    glass.clearcoatRoughness = modern ? 0.048 : 0.044;
    glass.ior = modern ? 1.493 : 1.49;
    if (modern) {
      glass.roughness =
        (milk ? 0.178 : opal ? 0.066 : 0.022) + 0.012 * (1 - s.alpha);
      glass.iridescence = opal ? 0.26 : 0.001;
      glass.dispersion = opal ? 0.16 : 0.004;
      glass.transmission = milk
        ? 0.39 - 0.18 * d
        : opal
          ? 0.86 - 0.22 * d
          : 0.998 - 0.024 * d;
      glass.thickness = 0.39 * c.fill * thicknessScale;
      glass.attenuationDistance = milk ? 0.64 : opal ? 0.86 : 1.15 - 0.73 * d;
      for (const k of ["dyeA", "dyeB", "dyeC"]) {
        const tone = u[k].value;
        if (milk) tone.lerp(new T.Color(0xfff6e2), 0.66);
        else if (!opal) tone.lerp(white, 0.29);
      }
    }
    const sample=free&&c.released&&canvas.dataset.finish;
    const authored=free&&c.released&&!motion&&finishing?.v===16?finishing:null;
    const finishKey=authored?JSON.stringify(authored):"";
    if(lastFinish!==finishKey){finishMap.image.data=finishField(authored);finishMap.needsUpdate=true;lastFinish=finishKey;}
    u.finishOn.value=authored?1:0;
    const kind=authored?.hardware||"none",metal=({gold:0xdca85c,silver:0xc7cdd2,copper:0xc27b53})[authored?.metal]||0xdca85c;
    ring.material.color.setHex(metal);findingMetal.color.setHex(metal);
    ring.visible=c.mold==="Tag"&&(kind!=="none"||!!sample&&canvas.dataset.ring==="yes");
    ring.scale.z=1/thicknessScale;
    findings.visible=ring.visible&&["chain","drop","clasp"].includes(kind);
    links.visible=kind==="chain";pendant.visible=kind==="drop";clasp.visible=kind==="clasp";
    findings.scale.z=1/thicknessScale;
    findings.rotation.set(-pitch*.72,0,Math.sin(yaw)*.55+.32);

    if(sample==="satin"||sample==="frost"){
      glass.roughness=sample==="satin"?.29:.59
      glass.clearcoat=sample==="satin"?.14:.025
      glass.transmission*=sample==="satin"?.94:.65
    }
    pool.visible=!!studio&&!milk;
    if(photon){
      shadow.visible=false;
      projected.visible=true;
      // Preserve the artistic caustic proxy but align it with the actual projected mask.
      pool.visible=!!studio&&!milk;
      if(look)pool.visible=free&&!tray.visible&&!milk&&c.fill>.95;
      const lightDirection=glass.userData.fields.inclusionLight.value;
      lightDirection.set(key.position.x,key.position.y).normalize().multiplyScalar(.075);
    }
    if(pool.visible){
      const q=pool.material.uniforms;
      pool.position.set(-lx*.225,-ly*.225,-1.44);pool.scale.copy(shadow.scale);
      q.shapeMask.value=shadow.material.map;q.axis.value.set(lx,ly);
      q.tint.value.set(c.pigment||"#eeeeee").lerp(white,.36);
      q.gain.value=(night?.27:cool?.11:.16)*glass.transmission
      if(photon){
        pool.position.set(0,0,-1.44);
        pool.scale.set(extent*2/4.45,extent*2/4.45,1);
        q.shapeMask.value=maskTarget.texture;
        q.axis.value.copy(glass.userData.fields.inclusionLight.value).normalize();
        q.gain.value*=.55;
        if(look)q.gain.value=look.pool*glass.transmission*(c.material==="Opal"?.68:1);
      }
    }
    const split = modern && c.objects.length > 0 && c.fill >= 0.98;
    const depths = [0, 0, 0],
      counts = [0, 0, 0];
    for (const group of contents.children) {
      if (group.userData.index === undefined) continue;
      const slot =
        group.position.z < -0.048 ? 1 : group.position.z > 0.048 ? 3 : 2;
      depths[slot - 1] += group.position.z;
      counts[slot - 1]++;
      group.traverse((m) => m.layers.set(split ? slot : 0));
    }
    u.heights.value.fromArray(depths.map((d, i) => d / (counts[i] || 1)));
    const query=startGPU(q);
    // 037 optical alpha: a portrait may be exposed against a solid measured backdrop (black, then white).
    // three.js draws the background into the transmission pass, so the difference between the two exposures is
    // the resin's own transmittance. Material, lighting and shading are unchanged; only the backdrop colour differs.
    // The wall shadow and refracted pool belong to the photographic backdrop; with the backdrop measured away they
    // would float as a dark plate seen through clear resin. Each normal update restores them (PHOTON branch above).
    if(backdrop!=null){workshopBackdrop.visible=shadow.visible=projected.visible=pool.visible=false;if(scene.background?.isColor)scene.background.setHex(backdrop);else scene.background=new T.Color(backdrop)}
    try{castPhoton(c,exhibitionMode,studio,m);expose(width, split);renderer.render(scene, camera)}finally{endGPU(query,q)}
    if (failure) throw Error(failure);
    q.cpuMs=performance.now()-began;q.gpuPending=!!query;
    if(!query&&!presentationTiming)quality.observe(q,q.cpuMs);
    return q;
  }
  function pointer(e) {
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.layers.enableAll();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) * 2) / b.width - 1,
        1 - ((e.clientY - b.top) * 2) / b.height,
      ),
      camera,
    );
    const hit = ray
      .intersectObjects(contents.children, true)
      .find((h) => h.object.parent.userData.index !== undefined);
    const local = ray.ray.applyMatrix4(body.matrixWorld.clone().invert());
    const p = local.at(-local.origin.z / local.direction.z, new V());
    return {
      index: hit?.object.parent.userData.index,
      x: p.x / 0.875,
      y: -p.y,
    };
  }
  function peelPointer(e){const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);const local=ray.ray.applyMatrix4(root.matrixWorld.clone().invert());if(Math.abs(local.direction.z)<1e-6)return null;const p=local.at((.24*thicknessScale-local.origin.z)/local.direction.z,new V());return Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;}
  function inside(u,v){
    if(!points)return false
    const x=(u-.5)/.45,y=(v-.5)/.45
    if(shape==="Tag"&&Math.hypot(x,y-.805)<.062)return false
    let hit=false
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [a,b]=points[i],[c,d]=points[j]
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
    }
    return hit
  }
  function finishPointer(e){
    const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height),camera);
    body.updateWorldMatrix(true,true);
    const hit=ray.intersectObject(shell,false)[0];
    let p=hit?body.worldToLocal(hit.point.clone()):null;
    if(!p&&shape==="Tag"){const r=ray.ray.clone().applyMatrix4(body.matrixWorld.clone().invert());if(Math.abs(r.direction.z)>.001)p=r.at(-r.origin.z/r.direction.z,new V());}
    if(!p)return null;
    const u=p.x*.45+.5,v=p.y*.45+.5,face=p.z>=0?1:0;
    if(shape==="Tag"&&Math.hypot(p.x,p.y-.805)<.10)return {bore:true,u,v,face};
    return hit&&u>=0&&u<=1&&v>=0&&v<=1&&inside(u,v)?{u,v,face}:null;
  }
  // A catalogue portrait is never committed while a required source image is missing.
  function portraitReady(c){
    return c.objects.every(o=>{
      if(o.kind!=="image"&&o.kind!=="remy")return true;
      const im=textures.get(o.kind==="remy"?"./remy-box.svg":o.src)?.image;
      return !!(im && (im.naturalWidth||im.width) && im.complete!==false);
    });
  }
  return { update:(...a)=>{const t=performance.now();try{return update(...a)}finally{renderStats.updateMs+=performance.now()-t}}, feedback, pointer,inside,peelPointer,finishPointer,portraitReady,peelPoints:()=>points.map(p=>p.slice()) };
}

// Project the original mold at both shoulders. Shadows and transmitted
// light extend beyond this footprint and must not intercept a touch.
export function portraitPath(c,opt){
  const path=new Path2D(), pts=outline(c.mold,c.customShape);
  const rot=new T.Euler(opt.pitch,opt.yaw,-.065,"YXZ");
  const thickness=MoldAtelier.profiles[c.profile]||1;
  const project=([x,y],z)=>{
    const p=new T.Vector3(x,y,z*thickness).applyEuler(rot);
    const f=64*opt.scale/((4.78-p.z)*Math.tan(16*Math.PI/180));
    return [64+p.x*f*540/520,64-p.y*f]
  };
  for(let layer=0;layer<=8;layer++){
    const z=-.14+layer*.035;
    pts.forEach((p,i)=>path[i?"lineTo":"moveTo"](...project(p,z)));
    path.closePath()
  }
  return path
}
