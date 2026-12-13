function outline(m) {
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
  const positions = [],
    indices = [],
    n = points.length;
  rows.forEach(([radius, height], j) =>
    points.forEach(([x, y], i) => {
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
function environment(renderer) {
  const studio = new T.Scene();
  studio.background = new T.Color(0.055, 0.051, 0.05);
  for (const [x, y, z, w, h, power] of [
    [-3, 2, 2, 1, 6, 10],
    [2, 4, -1, 6, 2, 5],
    [3, 0, 1, 0.25, 5, 14],
    [-1, -3, -2, 5, 1, 2],
    [0, 1, -4, 4, 5, 1.2],
    [-1, 2, 5, 4, 0.32, 4],
    [3.3, 2.1, 5, 0.46, 3, 4],
  ]) {
    const card = add(
      studio,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(power, power * 0.98, power * 0.95),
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
      "varying vec3 localP;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n localP=position;",
      );
    shader.fragmentShader =
      `varying vec3 localP;
 uniform float flow,opal,tag,seed,cut1,cut2;
 uniform vec3 dyeA,dyeB,dyeC;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float cloud(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 ` +
      shader.fragmentShader.replace(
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
            .replace(
              "material.attenuationColor = attenuationColor;",
              "material.attenuationColor = attenuationColor*pigment;",
            ) +
          `
 totalDiffuse*=1.-.63*smoothstep(.12,.77,grazing);
 totalDiffuse+=opal*fire*fire*(.068+.065*grazing);
 `,
      );
  };
  return mat;
}
export function createStudio(canvas, queue, E) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  let failure = "";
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
  scene.environment = environment(renderer);
  const key = new T.DirectionalLight(0xfff0df, 1.45);
  key.position.set(-3, 4, 5);
  scene.add(key);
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
  add(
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
  const glass = resin(),
    shell = add(body, new T.BufferGeometry(), glass);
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
  const silicone = standard(0x827e77, 0, 0.65),
    base = standard(0xc5beb0);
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
  const stream = add(root, new T.CylinderGeometry(0.024, 0.056, 1, 24), glass);
  const contents = new T.Group();
  body.add(contents);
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
  function setMold(m) {
    shape = m;
    points = outline(m);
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
        [1.15, 0.18],
        [1.145, 0.22],
        [1.13, 0.236],
        [1.105, 0.24],
        [1.035, 0.24],
        [1.01, 0.228],
        [1.003, 0.21],
        [1.003, -0.195],
      ]),
      silicone,
    );
    add(
      tray,
      profile(points, [
        [1.01, -0.194],
        [0, -0.194],
      ]),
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
    const k = [shape, f, wet, pouring, swirl].join("/");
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
    for (let i = 47; i >= 0; i--) {
      const t = i / 50;
      rows.push([
        t,
        (x, y) => {
          const d = Math.hypot(x * t - 0.09, y * t - 0.05);
          return (
            z +
            (0.061 - 0.016 * wet) * (1 - t * t * (x * x + y * y) * 0.84) +
            wet * 0.023 * Math.exp((t - 0.94) * 33) +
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
  function insert(o, i, c, s) {
    const a = E.inclusion(o, s, c),
      g = new T.Group();
    contents.add(g);
    g.userData.index = i;
    g.position.set(
      a.x * 0.875,
      -a.y,
      ((a.depth ?? 0.22 + (i % 4) * 0.18) - 0.5) * 0.245,
    );
    g.rotation.z = (-a.rot * Math.PI) / 180;
    g.scale.set(a.size, a.size, Math.min(a.size, 1));
    if (o.kind === "chain") {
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
  }
  function populate(c, s) {
    const sig = JSON.stringify([
      c.objects,
      c.seed,
      c.bubbles,
      c.sparkle,
      c.density,
      c.stir,
      s.travel,
      shape,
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
        z = (rng() - 0.5) * 0.31;
      if (
        points.some(([a, b], i) => {
          const [u, v] = points[(i + 1) % points.length];
          return (u - a) * (y - b) - (v - b) * (x - a) > 0.00001;
        })
      )
        continue;
      const air = p.kind === "bubble",
        r = p.r * 0.79;
      const dot = add(
        contents,
        new T.SphereGeometry(r, 12, 8),
        standard(air ? 0xe8faff : 0xffdc88, air ? 0.86 : 1, air ? 0.09 : 0.19),
        x,
        y,
        z,
      );
      if (!air) {
        dot.scale.set(1.5, 0.8, 0.15);
        dot.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      }
      dot.userData.xy = [x, y];
    }
  }
  function update(
    c,
    s,
    { yaw, pitch, light, free, pouring, stir, lifting, scale, moving },
  ) {
    const fast = moving || pouring || stir > 0 || lifting > 0;
    const width = fast ? 390 : 780;
    if (canvas.width !== width)
      renderer.setSize(width, (width * 540) / 520, false);
    if (c.mold !== shape) setMold(c.mold);
    zoom = scale;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    root.rotation.set(pitch, yaw, -0.065, "YXZ");
    const angle = (light * Math.PI) / 180;
    scene.environmentRotation.z = angle;
    key.position.set(-4 * Math.cos(angle), 4 + 3 * Math.sin(angle), 5);
    tray.visible = !free || lifting > 0;
    tray.position.z = -(free ? 1.8 * (1 - lifting) : 0);
    tray.scale.setScalar(1 + (free ? 0.16 * (1 - lifting) : 0));
    body.position.z = free ? 0.22 * lifting : 0;
    shadow.scale.set(
      free ? 0.91 * Math.max(0.26, Math.abs(Math.cos(yaw))) : 1,
      free ? 0.91 * Math.max(0.32, Math.abs(Math.cos(pitch))) : 1,
      1,
    );
    shadow.material.opacity = free ? 0.49 : 0.74;
    glass.userData.fields.tag.value = shape === "Tag" ? 1 : 0;
    pin.visible = shape === "Tag" && !free;
    bore.visible = shape === "Tag" && c.fill > 0.01;
    bore.scale.y = c.fill;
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
    glass.thickness = 0.29 * c.fill;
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
    renderer.render(scene, camera);
    if (failure) throw Error(failure);
  }
  function pointer(e) {
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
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
  return { update, pointer };
}
