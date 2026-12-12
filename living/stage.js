import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import fontData from "three/examples/fonts/helvetiker_bold.typeface.json";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";

export function stage(canvas, action, reveal, progress) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  r.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.1, 95);
  const env = new T.PMREMGenerator(r);
  scene.environment = env.fromScene(new RoomEnvironment(), 0.04).texture;
  env.dispose();
  const V = (...v) => new T.Vector3(...v);
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function mat(color, m = 0.03, rough = 0.53, extra = {}) {
    return new T.MeshStandardMaterial({
      color,
      metalness: m,
      roughness: rough,
      envMapIntensity: 0.48,
      ...extra,
    });
  }
  const ivory = mat(0xe9ded1),
    orange = mat(0xff5802, 0.04, 0.4),
    steel = mat(0xc4b8ae, 0.8, 0.415, { envMapIntensity: 1 }),
    silver = mat(0xe9e5df, 1, 0.15, { envMapIntensity: 1.35 }),
    mint = mat(0xadd5b6, 0.08, 0.47),
    glass = mat(0xa6d8bf, 0.08, 0.2, { transparent: true, opacity: 0.81 }),
    ink = mat(0x171513),
    slot = mat(0x8a7667);
  // Surface detail stays in object space as the camera moves.
  function finish(material, code) {
    material.customProgramCacheKey = () => code;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 surfaceP;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nsurfaceP=position;",
        );
      shader.fragmentShader =
        "varying vec3 surfaceP;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 p = surfaceP;
        vec2 st = (p.xy + vec2(.73,-.47)*p.z)*185.;
        vec3 q = fract(vec3(floor(st).xyx)*.1031);
        q += dot(q, q.yzx+33.33);
        float grain=fract((q.x+q.y)*q.z)-.5;
        ${code}
        #include <opaque_fragment>`,
        );
    };
    return material;
  }
  const ceramic = finish(
    ivory.clone(),
    `
    float baseShade=smoothstep(0.,.95,p.y);
    float keyLight=smoothstep(-1.5,1.45,p.x);
    outgoingLight*=.71+.22*baseShade-.12*keyLight+.105*grain;
    outgoingLight+=vec3(.045,.04,.04)*(1.-keyLight);
  `,
  );
  const vermilion = finish(
    orange.clone(),
    `
    outgoingLight*=vec3(1.08,.81,.53)*(.84+.15*smoothstep(.02,1.4,p.y)+.16*grain);
  `,
  );
  finish(
    steel,
    `
    float brushed=sin(730.*p.y+sin(p.x*3.))*.037+grain*.065;
    float highlight=pow(max(0.,cos(p.x*3.1+.7)),6.);
    outgoingLight=outgoingLight*(.86+brushed)+vec3(.17,.144,.119)*highlight+.036;
  `,
  );
  finish(
    mint,
    `
    float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
    outgoingLight+=vec3(.9,1.,.92)*(.26*edge+.02*grain);
  `,
  );
  function obj(parent, geo, m, x, y, z) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = !m.map && geo.type !== "TubeGeometry";
    parent.add(o);
    return o;
  }
  function box(g, x, y, z, w, h, d, m, rad = 0.1) {
    return obj(g, new RoundedBoxGeometry(w, h, d, 3, rad), m, x, y, z);
  }
  function cyl(g, x, y, z, rad, h, m) {
    return obj(g, new T.CylinderGeometry(rad, rad, h, 56), m, x, y, z);
  }
  function ball(g, x, z, r = 0.22, m = silver) {
    return obj(g, new T.SphereGeometry(r, 32, 20), m, x, r, z);
  }
  function bind(o, cmd) {
    o.userData.action = cmd;
    return o;
  }
  function texture(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const sm = texture(128, 128, (c) => {
    let f = c.createRadialGradient(64, 64, 0, 64, 64, 63);
    f.addColorStop(0, "#fff");
    f.addColorStop(0.52, "#ffffff88");
    f.addColorStop(1, "#ffffff00");
    c.fillStyle = f;
    c.fillRect(0, 0, 128, 128);
  });
  function shadow(g, x, z, w, d, opacity = 0.42, rot = 0) {
    const o = obj(
      g,
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: sm,
        color: 0x533720,
        transparent: true,
        depthWrite: false,
        opacity,
      }),
      x,
      0.012,
      z,
    );
    o.rotation.order = "YXZ";
    o.rotation.x = -Math.PI / 2;
    o.rotation.y = rot;
    return o;
  }
  function base(g, x, z, w, h, d) {
    shadow(g, x, z, w * 1.66, d * 1.82, 0.66);
    shadow(g, x + 0.55, z + 0.18, w * 1.9, d * 1.8, 0.28);
    return box(g, x, h / 2, z, w, h, d, steel, 0.135);
  }
  function face(g, x, y, z, w, h, txt, color = "#13110e", angle = 0) {
    const t = texture(512, 256, (c) => {
      c.fillStyle = color;
      c.font = "bold 192px Arial";
      c.textBaseline = "middle";
      c.textAlign = "center";
      c.fillText(txt, 256, 132, 490);
    });
    const o = obj(
      g,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
      x,
      y,
      z,
    );
    o.rotation.x = angle;
    return o;
  }
  function line(g, points, rad = 0.05, m = orange) {
    const spline = new T.CatmullRomCurve3(points.map((a) => V(...a)));
    const o = obj(g, new T.TubeGeometry(spline, 100, rad, 10), m, 0, 0, 0);
    return spline;
  }
  const world = group(scene),
    stations = Array.from({ length: 6 }, (_, i) => group(world, i * 19, 0, 0));
  const floor = obj(
    world,
    new T.PlaneGeometry(190, 62),
    new T.ShaderMaterial({
      vertexShader:
        "varying vec3 point;void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}",
      fragmentShader: `varying vec3 point;void main(){float d=length(cameraPosition-point);float noise=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54); float blinds=(smoothstep(.27,.99,sin(point.x*.74-point.z*1.53))*.06)*smoothstep(.8,5.,abs(point.x-cameraPosition.x)); float dark=smoothstep(18.,31.,d)*.054;gl_FragColor=vec4(vec3(.997,.953,.906)-dark-blinds+(noise-.5)*.032,1.);}`,
    }),
    42,
    0,
    0,
  );
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  const receiver = obj(
    world,
    new T.PlaneGeometry(190, 62),
    new T.ShadowMaterial({
      opacity: 0.31,
      color: 0x412813,
      depthWrite: false,
    }),
    42,
    0.004,
    0,
  );
  receiver.rotation.x = -Math.PI / 2;
  receiver.receiveShadow = true;
  receiver.castShadow = false;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.VSMShadowMap;

  scene.background = texture(1024, 512, (c, w, h) => {
    let grad = c.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#f3eae0");
    grad.addColorStop(0.72, "#e3d8ce");
    grad.addColorStop(1, "#d4c6bc");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    const light = c.createLinearGradient(0, 0, 140, 310);
    for (let i = 0; i <= 80; i++) {
      const alpha = 0.07 * Math.pow(Math.max(0, Math.cos(i * 0.36)), 4);
      light.addColorStop(i / 80, "rgba(255,250,239," + alpha + ")");
    }
    c.fillStyle = light;
    c.fillRect(0, 0, w, h);
  });
  const sky = new T.HemisphereLight(0xfffbf8, 0xffdec6, 0.87);
  const sun = new T.DirectionalLight(0xfff5e9, 1.65);
  sun.position.set(-6, 8, 3);
  const rim = new T.DirectionalLight(0xfff7ef, 0.91);
  rim.position.set(4, 4, -6);
  scene.add(sky, sun, rim, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 8,
    bottom: -8,
    near: 0.2,
    far: 42,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 8;
  sun.shadow.bias = -0.0003;
  function cap(g, x, z, s, m, label, cmd) {
    const p = bind(group(g, x, 0, z), cmd);
    p.scale.setScalar(s);
    base(p, 0, 0, 3.38, 0.46, 2.78);
    const k = group(p, 0, 0.47, 0);
    // A rounded, tapered keycap with an inclined printing surface.
    const geo = new RoundedBoxGeometry(3, 1.6, 2.43, 8, 0.24),
      v = geo.attributes.position;
    const slope = 0.91;
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i),
        y = v.getY(i) + 0.8,
        z = v.getZ(i),
        u = y / 1.6;
      z *= 1 - 0.26 * u;
      v.setXYZ(i, x * (1 - 0.22 * u), y - z * slope * u, z);
    }
    geo.computeVertexNormals();
    obj(k, geo, m === ivory ? ceramic : m === orange ? vermilion : m, 0, 0, 0);
    const print = face(
      k,
      0,
      1.612,
      0,
      2.41,
      1.94,
      label,
      m === orange ? "white" : "#151312",
      -Math.PI / 2 + Math.atan(slope),
    );
    if (label === "✓" || label === "×") print.scale.x = 0.7;
    shadow(p, 1.56, 0.14, 5.6, 3, 0.37, -0.14);
    return k;
  }
  function discs(g, x, z, s) {
    const p = group(g, x, 0, z);
    p.scale.setScalar(s);
    shadow(p, 0.25, 0, 4, 2.8, 0.5);
    for (let j = 0; j < 3; j++) {
      const disc = cyl(p, 0, 0.29 + j * 0.61, 0, 1, 0.52, glass);
      const ring = obj(
        p,
        new T.TorusGeometry(0.969, 0.038, 10, 60),
        mint,
        0,
        0.54 + j * 0.61,
        0,
      );
      ring.rotation.x = Math.PI / 2;
      cyl(p, 0, 0.53 + j * 0.61, 0, 0.958, 0.022, mint);
    }
    return p;
  }
  function toggle(g, x, z, text, cmd) {
    const p = bind(group(g, x, 0, z), cmd);
    shadow(p, 0.24, 0, 2.65, 1.98, 0.44);
    box(p, 0, 0.21, 0, 1.43, 0.42, 1.25, ivory, 0.13);
    box(p, 0, 0.421, 0, 0.65, 0.025, 0.85, slot);
    const lever = group(p, 0, 0.42, 0);
    box(lever, 0, 0.31, 0, 0.58, 0.78, 0.33, ivory, 0.13);
    if (text) face(p, 0.12, 0.21, 0.632, 0.89, 0.27, text);
    ball(p, text ? -0.46 : 0, 0.64, 0.052, orange).position.y = 0.21;
    return lever;
  }
  const rolling = [];
  function route(g, pts, phase = 0) {
    // Match the tangent on both sides of each 19-unit camera station.
    pts.splice(1, 0, [-8.55, pts[0][1]]);
    pts.splice(-1, 0, [8.55, pts[pts.length - 1][1]]);
    const path = line(
      g,
      pts.map(([x, z]) => [x, -0.018, z]),
      0.061,
    );
    const b = ball(g, 0, 0, 0.19),
      shade = shadow(g, 0, 0, 0.86, 0.46, 0.53);
    rolling.push((t) => {
      const a = path.getPointAt((t * 0.058 + phase) % 1);
      b.position.set(a.x, 0.215, a.z);
      shade.position.set(a.x + 0.085, 0.016, a.z);
    });
  }
  const [home, feed, core, shield, research, end] = stations;
  route(
    home,
    [
      [-9.5, 3.5],
      [-5, 2.1],
      [-2, 0.5],
      [-2, -1.15],
      [1, -2.8],
      [4, -1],
      [6, -3],
      [9.5, 0],
    ],
    0.17,
  );
  const braces = cap(home, 1.22, 0.02, 1.12, ivory, "{  }", "work");
  braces.parent.rotation.y = -0.21;
  const terminal = cap(home, -4.62, 2.05, 0.52, orange, ">_", "capabilities");
  terminal.parent.rotation.y = 0.3;
  const db = bind(discs(home, 5, -2.35, 1), "research");
  const t1 = toggle(home, -2.94, -2.4, "", "sentinel"),
    t2 = toggle(home, 4.7, 1.44, "", "shield");
  ball(home, -2.2, 2.98, 0.33);
  shadow(home, -2, 3, 1.55, 0.87, 0.55);
  ball(home, 6.6, -3.2, 0.19);
  const font = new FontLoader().parse(fontData);
  function letters(g, x, y, z, size, flat) {
    const text = new TextGeometry("AIXION LAB", {
      font,
      size,
      height: 0.18,
      bevelEnabled: true,
      bevelSize: 0.026,
      bevelThickness: 0.028,
      bevelSegments: 3,
      curveSegments: 8,
    });
    text.center();
    const o = obj(g, text, ivory, x, y, z);
    if (flat) o.rotation.x = -Math.PI / 2;
    return o;
  }
  const intro = group(world, -19, 0, 0);
  letters(intro, 0, 0.18, 0, 1.45, true);
  route(
    intro,
    [
      [-10, 2],
      [-3, 1.8],
      [-2, -2.25],
      [2, -2.1],
      [5, -1.45],
      [9.5, 3.5],
    ],
    0.44,
  );
  discs(intro, -5.7, -2.95, 0.79);
  cap(intro, 4.8, 2.82, 0.64, orange, ">_", "start");
  cap(intro, 5.9, -3, 0.5, ivory, "{}", "start");
  const bars = [];
  base(feed, 0, 0, 12, 0.39, 1.35);
  for (let i = 0; i < 39; i++) {
    let x = (i - 19) * 0.289;
    const b = box(
      feed,
      x,
      0.4,
      0,
      0.25,
      1,
      0.51,
      i === 22 ? orange : mint,
      0.123,
    );
    bars.push(b);
  }
  route(
    feed,
    [
      [-9.5, 0],
      [-6.55, -1.6],
      [-3, -2],
      [2, -2.8],
      [6.7, -1.35],
      [9.5, 0],
    ],
    0.53,
  );
  const slider = bind(group(feed, 0, 0, 2.25), "scrub");
  box(slider, 0, 0.135, 0, 7.85, 0.27, 0.95, ivory, 0.13);
  shadow(slider, 0.38, 0, 12.5, 1.9);
  box(slider, 0, 0.275, 0, 7, 0.06, 0.21, slot);
  const knob = cyl(slider, 0, 0.46, 0, 0.42, 0.33, orange),
    played = box(slider, 0, 0.31, 0, 1, 0.07, 0.18, orange);
  const yes = cap(core, 0.65, 1, 0.83, mint, "✓", "approve"),
    no = cap(core, 3.56, 1, 0.83, ivory, "×", "deny");
  route(
    core,
    [
      [-9.5, 0],
      [-4, 1],
      [-2, 1.2],
      [0, 1],
      [2, -0.5],
      [5, -2],
      [9.5, 0],
    ],
    0.24,
  );
  discs(core, -3.85, -1.7, 0.79);
  const phone = bind(group(core, 4.25, 0, -2.45), "review");
  base(phone, 0, 0, 3, 0.36, 1.54);
  phone.rotation.y = -0.09;
  const device = group(phone, 0, 2.47, 0);
  device.rotation.set(-0.18, -0.22, 0);
  box(device, 0, 0, 0, 2.25, 4.66, 0.24, steel, 0.119);
  box(device, 0, 0, 0.125, 2.15, 4.54, 0.04, ivory, 0.02);
  box(device, 0, 1.99, 0.164, 0.67, 0.14, 0.04, ink);
  face(device, 0, 1.24, 0.16, 1.82, 0.325, "Control Tower");
  box(device, -0.44, 0.92, 0.162, 0.84, 0.04, 0.014, orange);
  const statuses = ["1 pending request", "Approved", "Denied"].map((a, i) =>
    face(device, 0, 0.4, 0.165, 1.7, 0.22, a, i ? "#a03400" : "#222"),
  );
  for (let i = 0; i < 3; i++)
    box(
      device,
      -0.19,
      -0.15 - i * 0.27,
      0.17,
      1.26 - i * 0.13,
      0.067,
      0.02,
      steel,
    );
  const gates = [],
    levers = [],
    requests = [];
  for (let i = 0; i < 2; i++) {
    const z = -1.3 + i * 3.1;
    line(
      shield,
      [
        [-9.5, -0.018, 0],
        [-8.55, -0.018, 0],
        [-5.7, 0, z],
        [5, 0, z],
        [8.55, -0.018, 0],
        [9.5, -0.018, 0],
      ],
      0.055,
    );
    const hinge = bind(group(shield, 1.65, 0.26, z), i ? "write" : "read");
    box(hinge, 1.43, 0, 0, 2.9, 0.25, 1.85, glass, 0.12);
    const ax = cyl(shield, 1.65, 0.23, z, 0.2, 2, steel);
    ax.rotation.x = Math.PI / 2;
    shadow(shield, 2.8, z, 5.8, 2.3, 0.25);
    gates.push(hinge);
    requests.push(ball(shield, 1, z, 0.29, i ? orange : silver));
    levers.push(
      toggle(
        shield,
        -2.1 - i * 1.4,
        z - 0.59,
        i ? "WRITE" : "READ",
        i ? "write" : "read",
      ),
    );
  }
  const lensX = { value: 2 };
  function curveMaterial(material) {
    const m = material.clone();
    m.onBeforeCompile = (shader) => {
      shader.uniforms.lensX = lensX;
      shader.vertexShader =
        "uniform float lensX;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
    #include <begin_vertex>
    vec2 delta=position.xy-vec2(lensX,1.6);
    float normalizedRadius = length(delta)/1.52;
    transformed.xy += delta * (0.45 * (1.-smoothstep(0.,1.,normalizedRadius)));
  `,
        );
    };
    return m;
  }
  for (let i = 0; i < 2; i++) {
    const vals = [
      0.2, 0.57, 0.45, 0.89, 0.85, 1.17, 1.41, 1.31, 1.65, 1.96, 1.72, 2.03,
      2.15, 1.93, 2.26, 2.4, 2.72, 2.54, 2.95, 3.28,
    ];
    line(
      research,
      vals.map((y, j) => [
        -5.8 + j * 0.59,
        i && j > 10
          ? Math.max(0.2, 1.74 - (j - 10) * 0.16 + Math.sin(j * 2) * 0.14)
          : y,
        i * 0.19,
      ]),
      0.056,
      curveMaterial(i ? orange : mint),
    );
  }
  const lens = bind(group(research, 2.4, 0, 0.77), "lens");
  lens.scale.setScalar(0.82);
  base(lens, 0, 0, 1.74, 0.29, 1.02);
  obj(lens, new T.TorusGeometry(1.95, 0.093, 16, 96), steel, 0, 2.18, 0);
  const pane = obj(
    lens,
    new T.CircleGeometry(1.9, 72),
    new T.MeshBasicMaterial({
      color: 0xd0ffe9,
      opacity: 0.12,
      transparent: true,
    }),
    0,
    2.18,
    0,
  );
  pane.castShadow = false;
  const handle = group(lens, 0, 2.18, 0);
  handle.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints([
        V(-0.18, 0, 0.01),
        V(0.18, 0, 0.01),
        V(0, -0.18, 0.01),
        V(0, 0.18, 0.01),
      ]),
      new T.LineBasicMaterial({ color: 0x6d604e }),
    ),
  );
  route(
    research,
    [
      [-9.5, 0],
      [-5, 2.1],
      [1, 2.6],
      [6, -1],
      [9.5, 0],
    ],
    0.12,
  );
  route(
    end,
    [
      [-9.5, 0],
      [-4.2, -1.35],
      [-3, 1.84],
      [2, 2.3],
      [4, 0.5],
      [9.5, 0],
    ],
    0.33,
  );
  const enter = cap(end, 3.2, 0.37, 1.58, orange, "↵", "email");
  enter.parent.rotation.y = -0.27;
  letters(end, -1.45, 0.51, -2.85, 0.83, false);
  discs(end, -5.46, -1.19, 0.77);
  const ray = new T.Raycaster(),
    uv = new T.Vector2();
  let target = 0,
    pos = 0,
    from = 0,
    start = 0,
    length = 0,
    opening = false,
    paused = false,
    time = 0,
    last = 0,
    dirty = true,
    drag = "",
    pointerX = 0,
    pointerY = 0,
    wide = true;
  const state = {
    delay: 0.55,
    lens: 0.75,
    decision: 0,
    read: true,
    write: false,
  };
  let slowFrames = 0,
    resolutionLimit = 1.65;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    wide = w > h;
    r.setPixelRatio(
      Math.min(devicePixelRatio, resolutionLimit, Math.sqrt(2800000 / (w * h))),
    );
    r.setSize(w, h, false);
    camera.aspect = w / h;
    dirty = true;
  }
  resize();
  addEventListener("resize", resize);
  function move(i, animate = true, begin = false) {
    hover = "";
    target = i;
    from = begin ? -1 : pos;
    opening = begin;
    start = begin ? 0 : performance.now();
    length = animate
      ? begin
        ? 3200
        : Math.min(2200, 1020 + 210 * Math.abs(from - i))
      : 0;
    dirty = true;
  }
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const career = group(world);
  career.visible = false;
  cap(career, -5, 1.4, 0.54, ivory, "✓", "");
  cap(career, -2, 1.4, 0.56, orange, ">_", "");
  discs(career, 1, 1, 0.72);
  const captions = group(career);
  for (const [x, z, label] of [
    [-5, 2.65, "Quality"],
    [-2, 2.65, "Automation"],
    [1, 2.25, "Data"],
    [4.4, 1.7, "Applied AI"],
  ])
    face(
      captions,
      x,
      0.035,
      z,
      label.length * 0.18,
      0.39,
      label,
      "#191612",
      -Math.PI / 2,
    );
  const rail = line(
    career,
    [
      [-12, 0.02, 3],
      [-5, 0.02, 1.4],
      [-2, 0.02, 1.4],
      [1, 0.02, 1],
      [2.5, 0.02, 0.65],
      [3, 0.02, -1],
      [4.4, 0.02, -1],
      [6.6, 0.02, -1],
      [8.5, 0.02, -1],
      [13, 0.02, -2],
    ],
    0.05,
  );
  const mobile = group(career, 4.4, 0, -1);
  box(mobile, 0, 0.18, 0, 2.48, 0.34, 4.45, steel, 0.16);
  box(mobile, 0, 0.35, 0, 2.38, 0.05, 4.35, ink, 0.025);
  box(mobile, 0, 0.38, 0, 2.29, 0.04, 4.26, ivory, 0.02);
  box(mobile, 0, 0.41, -1.85, 0.6, 0.03, 0.13, ink);
  function labelAt(z, w, txt, color) {
    return face(mobile, 0, 0.415, z, w, 0.26, txt, color, -Math.PI / 2);
  }
  labelAt(-1.21, 1.95, "Control Tower");
  labelAt(-0.57, 1.45, "settings.ts");
  labelAt(-0.08, 1.53, "− retries: 0", "#b2361e");
  labelAt(0.32, 1.53, "+ retries: 3", "#12674d");
  const keys = [-1, 1].map((sign) => {
    const k = group(mobile, sign * 0.51, 0.42, 1.28);
    box(k, 0, 0.1, 0, 0.88, 0.23, 0.83, sign > 0 ? mint : ivory, 0.11);
    face(
      k,
      0,
      0.226,
      0,
      0.41,
      0.45,
      sign > 0 ? "✓" : "×",
      "#111111",
      -Math.PI / 2,
    );
    return k;
  });
  const finishLine = group(career);
  const barrier = group(finishLine, 6.55, 0, -0.4);
  box(barrier, 0, 0.2, 0, 0.48, 0.4, 0.48, steel);
  box(barrier, 0, 0.48, -0.62, 0.2, 0.24, 1.48, orange);
  for (let i = 0; i < 4; i++)
    box(barrier, 0, 0.61, -0.18 - i * 0.31, 0.2, 0.02, 0.1, ivory);
  box(finishLine, 8.35, 0.15, -1, 1.35, 0.26, 1.86, mint);
  for (let i = 0; i < 3; i++)
    box(finishLine, 8.35, 0.3, -1.4 + i * 0.39, 0.87, 0.06, 0.07, ivory);
  const marble = ball(career, 0, 0, 0.19);
  // Case-study instruments share the light rig, but occupy a separate camera space.
  const studies = group(world),
    rigs = Array.from({ length: 5 }, () => group(studies));
  const [market, logic, policy, study, apps] = rigs;
  const amber = mat(0xff740e, 0.24, 0.18, { transparent: true, opacity: 0.9 });
  const sea = mat(0x46ad94, 0.2, 0.16, { transparent: true, opacity: 0.84 });
  const lit = mat(0xff7404, 0.25, 0.2, {
    emissive: 0xff5900,
    emissiveIntensity: 0.65,
  });
  const good = mat(0x66d3ab, 0.17, 0.18, {
    emissive: 0x2c9667,
    emissiveIntensity: 0.35,
  });
  function engrave(g, x, y, z, w, h, text) {
    return face(g, x, y, z, w, h, text, "#241b15", -Math.PI / 2);
  }
  const candles = [],
    strata = [];
  for (let j = 0; j < 3; j++) {
    const deck = group(market, 0, 0.36 + j * 0.49, 0);
    strata.push(deck);
    box(deck, 0, 0, 0, 8.8, 0.44, 2.65, j === 2 ? steel : glass, 0.16);
    box(deck, 0, -0.18, 0, 8.76, 0.05, 2.64, silver, 0.024);
    box(deck, -2.94, 0, 1.33, 2.72, 0.4, 0.1, steel);
    face(
      deck,
      -2.94,
      0,
      1.389,
      2.22,
      0.25,
      ["Freshness", "Subscription", "Connection"][j],
    );
    box(deck, 1.31, 0, 1.33, 5.47, 0.14, 0.04, ink);
    for (let k = 0; k < 16; k++)
      box(deck, -1.21 + k * 0.335, 0, 1.36, 0.265, 0.083, 0.04, good);
  }
  const row = group(market);
  for (let i = 0; i < 42; i++) {
    const x = (i - 20.5) * 0.202,
      h =
        0.6 + 0.37 * Math.sin(i * 0.43) + 0.32 * Math.sin(i * 0.97) + i * 0.025;
    const stick = group(row, x, h + 0.55, Math.cos(i * 0.18) * 0.43);
    cyl(stick, 0, 0, 0, 0.014, 0.98, steel);
    box(
      stick,
      0,
      0,
      0,
      0.145,
      0.29 + (0.5 + 0.5 * Math.cos(i * 2)) * 0.38,
      0.16,
      Math.cos(i * 0.7) > 0 ? sea : amber,
      0.023,
    );
    candles.push(stick);
  }
  const cursor = box(market, 0, 1.8, 1.45, 0.045, 3.55, 0.045, lit);
  const layers = ["Review", "Policy", "Intent"].map((txt, i) => {
    const l = group(logic, -1.24, 0, 0);
    box(l, 0, 0, 0, 3.64, 0.44, 2.85, glass, 0.2);
    box(l, 0, -0.19, 0, 3.52, 0.05, 2.7, silver);
    face(l, 0, 0, 1.438, 1.56, 0.3, txt);
    return l;
  });
  for (const y of [0.24, 4.6])
    box(logic, -1.24, y, 0, 3.72, 0.43, 2.93, steel, 0.2);
  const beam = cyl(logic, -1.24, 2.35, 0, 0.073, 4.35, lit);
  const handset = device.clone();
  logic.add(handset);
  handset.position.set(2.22, 2.46, 0.4);
  handset.rotation.set(-0.33, -0.29, -0.09);
  const vote = ["×", "✓"].map((t, i) =>
    face(
      handset,
      i - 0.5,
      -1.45,
      0.18,
      0.5,
      0.65,
      t,
      i ? "#168261" : "#dc4802",
    ),
  );
  const shutters = [],
    spheres = [];
  for (let i = 0; i < 2; i++) {
    const lane = group(policy, i * 3.35 - 1.68, 0, 0);
    box(lane, 0, 0.16, 0, 3.12, 0.32, 6.6, steel, 0.16);
    for (const x of [-1.41, 1.41])
      box(lane, x, 0.37, 0, 0.12, 0.18, 6.5, silver);
    for (const x of [-1.12, 1.12])
      box(lane, x, 1.33, 0, 0.41, 2.12, 0.86, steel, 0.19);
    box(lane, 0, 2.55, 0, 2.65, 0.76, 0.87, steel, 0.22);
    face(lane, 0, 2.56, 0.443, 1.65, 0.44, i ? "WRITE" : "READ");
    shutters.push(box(lane, 0, 1.26, 0, 1.91, 1.94, 0.26, amber));
    spheres.push(ball(lane, 0, 1.2, 0.66, i ? amber : sea));
    engrave(lane, 0, 0.337, 2.74, 1.2, 0.43, "↑");
  }
  box(study, 0, 0.2, 0, 8.52, 0.37, 4.7, ivory, 0.18);
  for (let i = -15; i <= 15; i++)
    box(study, i * 0.25, 0.39, 0, 0.008, 0.01, 3.9, steel);
  for (let i = -7; i <= 7; i++)
    box(study, 0, 0.39, i * 0.25, 7.6, 0.01, 0.009, steel);
  for (let i = 0; i < 2; i++)
    line(
      study,
      Array.from({ length: 90 }, (_, k) => {
        let x = (k / 89) * 7.6 - 3.8;
        return [
          x,
          0.49,
          Math.sin(x * 2.65) * 0.45 +
            (i ? 1 : -1) * (0.14 + Math.max(0, x - 0.9) * 0.34),
        ];
      }),
      0.063,
      i ? lit : sea,
    );
  const loupe = group(study, 0, 0.86, 0);
  obj(
    loupe,
    new T.TorusGeometry(1.35, 0.115, 18, 90),
    silver,
    0,
    0,
    0,
  ).rotation.x = Math.PI / 2;
  cyl(
    loupe,
    0,
    0,
    0,
    1.31,
    0.09,
    mat(0xffedc0, 0.05, 0.09, { transparent: true, opacity: 0.2 }),
  );
  box(loupe, 0, 0, 1.87, 0.35, 0.28, 1.17, steel);
  box(loupe, 0, 0, 2.42, 0.49, 0.37, 0.24, orange);
  const modules = ["Form", "API", "Review"].map((txt, i) => {
    const unit = group(apps, 0, 0, i === 1 ? -1.04 : 1);
    box(unit, 0, 0.31, 0, 2.52, 0.51, 2.46, steel, 0.23);
    box(unit, 0, 0.6, 0, 2.44, 0.13, 2.38, lit);
    box(unit, 0, 0.89, 0, 2.5, 0.54, 2.46, ivory, 0.26);
    engrave(unit, 0, 1.17, 0.48, 1.62, 0.46, txt);
    engrave(unit, 0, 1.17, -0.37, 1.18, 0.79, ["≡", "< >", "✓"][i]);
    return unit;
  });
  line(
    apps,
    [
      [-8, 0.08, 1],
      [-3, 0.08, 1],
      [0, 0.08, -1],
      [3, 0.08, 1],
      [8, 0.08, 1],
    ],
    0.072,
    lit,
  );
  let chapter = 0,
    dial = 0.5;
  function instrument(now, portrait) {
    const active = shot - 10;
    rigs.forEach((g, i) => (g.visible = i === active));
    const d = paused ? 1 : Math.min(1, Math.max(0, (now - runAt) / 950));
    const gap = dial >= 0.38 && dial < 0.7;
    strata.forEach((l, j) => {
      l.position.y = 0.36 + j * (0.49 + (chapter === 1 ? 0.48 : 0) * d);
      if (!j)
        l.children
          .slice(-16)
          .forEach(
            (led, k) => (led.material = gap ? (k === 8 ? ink : lit) : good),
          );
    });
    row.position.y = strata[2].position.y + 0.15;
    cursor.position.x = (dial - 0.5) * 8.4;
    cursor.position.y = row.position.y + 0.09;
    candles.forEach((c, i) => {
      c.visible = !(gap && i === 21);
      c.scale.y = 0.87 + 0.13 * Math.cos(time * 2 + i);
    });
    layers.forEach(
      (l, i) => (l.position.y = 1 + i * 1.26 + Math.sin(time * 1.4 + i) * 0.08),
    );
    beam.material = dial ? good : lit;
    handset.children
      .filter((o) => o.geometry?.type === "PlaneGeometry")
      .slice(1, 4)
      .forEach((o, i) => (o.visible = i === (dial ? 1 : 2)));
    vote.forEach((o, i) => (o.visible = !!i === !!dial));
    shutters.forEach((o, i) => {
      const up = !i || dial;
      o.scale.y = up ? 0.04 : 1;
      o.position.y = up ? 2.14 : 1.26;
      spheres[i].position.set(
        0,
        1,
        up ? 1.9 - 3.85 * (paused ? 0.86 : (time * 0.32) % 1) : 1.03,
      );
    });
    loupe.position.x = (dial - 0.5) * 5.64;
    modules.forEach((o, i) => {
      o.position.x = (i - 1) * (3.25 - 0.67 * dial);
      o.position.z = i === 1 ? -1.04 + 0.8 * dial : 1 - 0.76 * dial;
    });
    const g = rigs[active];
    if (active === 0) row.rotation.y = chapter === 2 ? 0.13 : 0;
    modules.forEach(
      (o, i) => (o.position.y = 0.14 + Math.sin(time * 1.2 + i) * 0.08),
    );

    g.rotation.y =
      [0.31, -0.22, 0.23, 0.04, -0.33][active] +
      0.16 * Math.sin(chapter * 2) +
      0.14 * (1 - d) +
      0.029 * Math.sin(time * 0.62);
    const pitch = [0.32, 0.42, 0.64, 1.18, 0.91][active] + 0.09 * (chapter % 3);
    const width = [17.6, 15.9, 15, 17.3, 19.2][active] - (chapter % 2) * 0.65;
    return [
      0,
      0,
      pitch,
      portrait ? 11.7 : Math.max(width, camera.aspect * 7.5),
      portrait ? 0.5 : 0.711,
      portrait
        ? active === 1
          ? 0.86
          : 0.81
        : [0.69, 0.77, 0.65, 0.57, 0.61][active],
    ];
  }
  let departure = null,
    shot = null,
    framing = null,
    decision = 0,
    runAt = 0;
  function frameStory(now) {
    studies.visible = shot >= 10;
    career.visible = shot >= 6 && shot < 10;
    if (shot === null) return;
    const portrait = innerWidth < 850 || innerHeight > innerWidth;
    const close = shot === 7,
      result = shot === 8,
      bio = shot === 6;
    if (career.visible || studies.visible)
      stations.forEach((s) => (s.visible = false));
    const desired = studies.visible
      ? instrument(now, portrait)
      : close
        ? [4.4, -1, 0.99, Math.max(8.2, aspectRatio() * 6.4), 0.25, 0.53]
        : result
          ? [5.62, -1, 1.39, 10, 0.5, 0.555]
          : bio
            ? [0, 0, 0.87, 15, 0.5, 0.67]
            : [pos * 19, 0, 0.54, Math.max(16, aspectRatio() * 9), 0.5, 0.83];
    if (portrait && !studies.visible) {
      desired[3] = close ? 6 : result ? 10 : 15;
      desired[4] = 0.5;
      desired[5] = 0.79;
    }
    if (!framing || paused) framing = desired;
    const progress = clamp((now - runAt) / 930);
    const mix = progress * progress * (3 - 2 * progress);
    framing =
      paused || !departure
        ? desired
        : desired.map((v, i) => T.MathUtils.lerp(departure[i], v, mix));
    const [x, z, a, w, cx, cy] = framing;
    sun.position.x = x - 14;
    sun.target.position.x = x;
    floor.scale.y = receiver.scale.y = 1;
    floor.position.z = receiver.position.z = 0;
    camera.fov = (2 * Math.atan(w / (camera.aspect * 36.8)) * 180) / Math.PI;
    camera.position.set(
      x + (paused ? 0 : Math.sin(time * 0.52) * 0.35),
      18.4 * Math.sin(a),
      z + 18.4 * Math.cos(a),
    );
    camera.lookAt(x, 0, z);
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      (0.5 - cx) * innerWidth,
      (0.5 - cy) * innerHeight,
      innerWidth,
      innerHeight,
    );
    captions.visible = bio;
    finishLine.visible = result;
    mobile.scale.setScalar(result ? 0.53 : 1);
    mobile.position.x = result ? 3.7 : 4.4;
    const passed = decision === 1;
    const t = paused ? 1 : clamp((now - runAt) / 1500);
    keys.forEach((k, i) => (k.position.y = decision === 2 - i ? 0.26 : 0.42));
    barrier.rotation.y = passed ? -1.52 * Math.min(1, t * 3) : 0;
    if (result) marble.position.set(4.3 + (passed ? 4 : 1.95) * t, 0.22, -1);
    else {
      marble.position.copy(rail.getPointAt(0.31 + 0.305 * ((time * 0.12) % 1)));
      marble.position.y = 0.225;
    }
    mobile.rotation.y = paused
      ? result
        ? 0
        : 0.25
      : T.MathUtils.lerp(mobile.rotation.y, result ? 0 : 0.25, 0.13);
  }
  function aspectRatio() {
    return camera.aspect;
  }
  function draw(now) {
    requestAnimationFrame(draw);
    if (!dirty && (paused || document.hidden) && !length) return;
    if (!dirty && now - last < 1000 / 55) return;
    if (!paused && !document.hidden && last && now - last < 200) {
      slowFrames =
        now - last > 42 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
      if (slowFrames >= 25 && resolutionLimit > 0.86) {
        resolutionLimit = Math.max(
          0.85,
          Math.min(resolutionLimit, devicePixelRatio) * 0.8,
        );
        slowFrames = 0;
        resize();
      }
    }
    if (!paused) time += Math.min(0.085, (now - last) / 1000);
    last = now;
    dirty = false;
    if (length && opening && !start) start = now;
    let u = length ? clamp((now - start) / length) : 1;
    const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const e = smooth(clamp(opening ? (u - 0.205) / 0.795 : u));
    pos = from + (target - from) * e;
    const flight = Math.sin(e * Math.PI),
      over = opening ? 1 - smooth(clamp((u - 0.13) / 0.78)) : 0;
    if (length && !opening) progress(u);
    if (u === 1) {
      length = 0;
      if (opening) {
        opening = false;
        reveal();
      }
    }
    intro.visible = pos < -0.14;
    stations.forEach(
      (station, i) => (station.visible = Math.abs(pos - i) < 1.03),
    );
    const aspect = camera.aspect,
      span = wide ? Math.max(14.6, aspect * 7.9) : 12.8;
    const dist = 18.4 + flight * 3.25;

    if (!wide) {
      terminal.parent.position.x = -4.02;
      db.position.x = 4.68;
      db.position.z = -3.8;
      t2.parent.position.x = 4.05;
      terminal.parent.position.z = 2.75;
      phone.position.x = 3.7;
      phone.position.z = -3.5;
    } else {
      terminal.parent.position.set(-4.62, 0, 2.05);
      db.position.set(5, 0, -2.35);
      t2.parent.position.x = 4.7;
      phone.position.set(4.25, 0, -2.45);
    }
    const pitch =
      (wide ? 0.294 : 0.55) +
      over * (1.569 - (wide ? 0.294 : 0.55)) +
      0.222 * flight;
    const offset = wide ? 0.703 : 0.638;
    driftX += (pointerX - driftX) * 0.09;
    driftY += (pointerY - driftY) * 0.09;
    const pan = paused
      ? 0
      : (1 - over) *
        (Math.sin(time * 0.45) * 0.24 +
          driftX * 0.92 +
          flight * Math.sign(target - from) * 1.6);
    const focus = pos * 19;
    sun.position.set(focus - 14, 10, -5);
    sun.target.position.x = focus;
    floor.scale.y = 0.68 + 0.32 * over;
    floor.position.z = 12.8 * (1 - over);
    receiver.scale.y = floor.scale.y;
    receiver.position.z = floor.position.z;
    camera.fov = (2 * Math.atan(span / (2 * aspect * 18.4)) * 180) / Math.PI;
    camera.position.set(
      focus + pan,
      dist * Math.sin(pitch),
      dist * Math.cos(pitch),
    );
    camera.lookAt(focus, 0, 0);
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      -innerHeight *
        ((offset - 0.5) * (1 - over) -
          0.012 * flight +
          (paused ? 0 : driftY * 0.022)),
      innerWidth,
      innerHeight,
    );
    rolling.forEach((fn) => fn(time));
    t1.rotation.x = 0.43 + 0.15 * Math.sin(time);
    t2.rotation.x = -0.46;
    for (const key of [braces, terminal, enter]) {
      const cmd = key.parent.userData.action;
      const lift = down?.key === cmd ? -0.21 : hover === cmd ? 0.112 : 0;
      key.position.y = paused
        ? 0.47
        : T.MathUtils.lerp(key.position.y, 0.47 + lift, 0.22);
    }
    const n = state.delay;
    bars.forEach((b, i) => {
      const gap = Math.round(n * 38) === i;
      const h =
        0.33 +
        2.14 * (0.5 + 0.5 * Math.sin(i * 0.335 - 1.52 + Math.sin(time) * 0.42));
      b.scale.y = gap ? 0.1 : h;
      b.position.y = 0.4 + b.scale.y / 2;
      b.material = gap ? orange : mint;
    });
    knob.position.x = (n - 0.5) * 6.95;
    played.scale.x = Math.max(0.01, n * 6.95);
    played.position.x = -3.475 + n * 3.475;
    statuses.forEach((o, i) => (o.visible = state.decision === i));
    const ease = (a, b) => (paused ? b : T.MathUtils.lerp(a, b, 0.24));
    yes.position.y = ease(yes.position.y, state.decision === 1 ? 0.19 : 0.47);
    no.position.y = ease(no.position.y, state.decision === 2 ? 0.19 : 0.47);
    for (let i = 0; i < 2; i++) {
      const allow = i ? state.write : state.read;
      gates[i].rotation.z = ease(gates[i].rotation.z, allow ? 1.18 : 0);
      levers[i].rotation.x = ease(levers[i].rotation.x, allow ? -0.58 : 0.58);
      requests[i].position.x = allow
        ? 5.65 - ((time * 0.29 + i * 0.5) % 1) * 10
        : 4.85 + 0.07 * Math.cos(time * 2);
    }
    lens.position.x = lensX.value = state.lens * 8 - 4;
    frameStory(now);
    r.render(scene, camera);
  }
  requestAnimationFrame(draw);
  function hit(e) {
    uv.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(uv, camera);
    for (const result of ray.intersectObject(stations[target])) {
      let p = result.object;
      while (p) {
        if (p.userData.action) return p.userData.action;
        p = p.parent;
      }
    }
    return "";
  }
  let down = null,
    hover = "",
    driftX = 0,
    driftY = 0;
  function adjust(e) {
    if (drag === "lens") {
      const q = V();
      if (ray.ray.intersectPlane(new T.Plane(V(0, 0, 1), -0.77), q))
        action(drag, clamp(0.5 + (q.x - target * 19) / 8));
      return;
    }
    const v = V();
    if (ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -0.28), v)) {
      const x = v.x - target * 19;
      action(drag, clamp(0.5 + x / (drag === "scrub" ? 6.95 : 8)));
    }
  }
  canvas.onpointerdown = (e) => {
    if (length) return;
    const key = hit(e);
    down = { x: e.clientX, y: e.clientY, key };
    canvas.setPointerCapture(e.pointerId);
    if (key === "scrub" || key === "lens") {
      drag = key;
      if (key === "scrub") adjust(e);
    }
  };
  canvas.onpointermove = (e) => {
    pointerX = e.clientX / innerWidth - 0.5;
    pointerY = e.clientY / innerHeight - 0.5;
    if (length) return;
    const k = hit(e);
    hover = k;
    canvas.style.cursor = k ? "pointer" : "default";
    if (drag) adjust(e);
  };
  canvas.onpointerleave = () => {
    hover = "";
    pointerX = pointerY = 0;
  };
  canvas.onlostpointercapture = () => {
    down = null;
    drag = "";
  };
  canvas.onpointerup = (e) => {
    if (!down || drag) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 45)
      action("advance", (Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1);
    else if (down.key) action(down.key);
  };
  return {
    reviewKey(e) {
      if (shot !== 7) return 0;
      uv.set(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      );
      ray.setFromCamera(uv, camera);
      return keys[0].visible && ray.intersectObject(keys[0]).length
        ? 2
        : ray.intersectObject(keys[1]).length
          ? 1
          : 0;
    },
    dial(v) {
      dial = v;
      dirty = true;
    },
    story(id, value = 0, step = 0, setting = 0.5) {
      chapter = step;
      dial = setting;
      departure = framing;
      shot = id;
      decision = value;
      runAt = performance.now();
      if (id === null) framing = null;
      else move(id >= 6 ? 0 : id, false);
      dirty = true;
    },
    move,
    update(obj) {
      Object.assign(state, obj);
      dirty = true;
    },
    pause(value) {
      paused = value;
      dirty = true;
    },
  };
}
