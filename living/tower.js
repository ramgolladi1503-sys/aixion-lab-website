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
    stations = Array.from({ length: 9 }, (_, i) => group(world, i * 19, 0, 0));
  const floor = obj(
    world,
    new T.PlaneGeometry(260, 62),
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
    new T.PlaneGeometry(260, 62),
    new T.ShadowMaterial({
      opacity: 0.24,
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
  r.shadowMap.type = T.PCFSoftShadowMap;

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
    box(lever, 0, 0.24, 0, 0.58, 0.78, 0.33, ivory, 0.13);
    if (text) face(p, 0.12, 0.21, 0.632, 0.89, 0.27, text);
    ball(p, text ? -0.46 : 0, 0.64, 0.052, orange).position.y = 0.21;
    return lever;
  }
  const rail=z=>1.32+0.58*Math.sin(z*2*Math.PI/19+.4)+.34*Math.sin(z*4*Math.PI/19);
  const mid=group(world);
  const orb=ball(mid,0,0,.32), foot=shadow(mid,0,0,1.1,.58,.6);
  const dials=[],press=[],bars=[];
  for(const [i,g] of stations.entries()){
    line(g,Array.from({length:45},(_,j)=>{let x=j*19/44-9.5;return [x,-.012,rail(x)]}),.053);
    if(i<6){
      discs(g,7.15,-2.5,.74);
      if(i===0){cap(g,-5,-.6,.48,orange,'>_','pair');dials.push(toggle(g,0,-1.3,'LINK','link'))}
      if(i===1||i===5){
        for(let k=0;k<12;k++){
          let x=-5+k*.47;let b=box(g,x,.5,-1,.36,1,.65,k===6?orange:mint,.07);bars.push([b,k]);bind(b,i===1?'inspect':'log')
        }
      }
      if(i===2){cap(g,-4,-.8,.56,ivory,'−','minus');cap(g,-1.9,-1.1,.56,mint,'+','plus')}
      if(i===3){press.push(cap(g,-4,-1,.64,mint,'✓','approve'),cap(g,-1.6,-1,.64,ivory,'×','deny'))}
      if(i===4){dials.push(toggle(g,-4,-.85,'READ','read'),toggle(g,-1.7,-1,'WRITE','write'))}
    }
  }
  const blocks=['TASK','AGENT','REVIEW'].map((label,i)=>cap(stations[6],1.15+i*2.82,-1.6,.78,i===1?orange:ivory,label,label.toLowerCase()));
  const gate=group(stations[7],3,.38,-1.65);
  box(gate,1.43,0,0,3,.28,2,glass,.12);
  cyl(stations[7],3,.33,-1.65,.34,2.4,steel).rotation.x=Math.PI/2;
  const lever=toggle(stations[7],.9,-1.65,'WRITE','gate');
  const signal=ball(stations[7],6,-1.65,.37,orange);
  line(stations[7],[[-1,.02,-1.65],[8,.02,-1.65]],.05);
  const records=[0,1,2].map(i=>discs(stations[8],1+i*2.62,-1.7,1));
  bind(gate,'gate'); records.forEach(o=>bind(o,'log'));const ray=new T.Raycaster(),uv=new T.Vector2();
  let pos=0,target=0,from=0,stamp=0,last=0,t=0,slide=0,dx=0,dy=0,px=0,py=0,scale=1,still=false,dirty=true;
  const keys=[];
  stations.forEach((g,i)=>g.traverse(o=>{if(o.userData.action){keys.push([o,i,o.position.x,o.position.z]);}}));
  let hot='',pressed='',until=0;
  function hit(e){
    if(!still&&Math.abs(target-pos)>.035)return '';
    uv.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    ray.setFromCamera(uv,camera);
    for(const result of ray.intersectObject(stations[target],true)){
      for(let p=result.object;p;p=p.parent)if(p.userData.action)return p.userData.action;
    }
    return '';
  }
  function active(e){return !e.target.closest('a,button,header,footer,dialog,.phone,.copy h1,.copy p')&&e.target.closest('#demo')}
  document.addEventListener('pointermove',e=>{
    hot=active(e)?hit(e):'';
    document.body.style.cursor=hot?'pointer':'';
  });
  document.addEventListener('click',e=>{
    if(!active(e))return;
    const cmd=hit(e);if(!cmd)return;
    pressed=cmd;until=performance.now()+240;
    document.dispatchEvent(new CustomEvent('tableaction',{detail:cmd}));
  });
  function resize(){
    const slim=innerWidth<=760&&innerHeight>innerWidth;
    for(const [o,i,x,z] of keys){
      if(i>=6||i===1||i===5)continue;
      o.position.x=slim?(x<-3?-3.65:3.65):x;
      o.position.z=slim?0:z;
      if(i===2||i===3)o.scale.setScalar(slim?.43:(i===2?.56:.64));
    }
    camera.aspect=innerWidth/innerHeight;
    r.setPixelRatio(Math.min(1.5,devicePixelRatio,Math.sqrt(2100000/(innerWidth*innerHeight))));
    r.setSize(innerWidth,innerHeight,false);dirty=true;
  }
  resize();addEventListener('resize',resize);
  addEventListener('pointermove',e=>{px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5});
  function draw(now){
    requestAnimationFrame(draw);
    if(document.hidden||(!dirty&&(still||now-last<16)))return;
    const dt=Math.min(.10,(now-last)/1000);last=now;if(!still)t+=dt;
    dirty=false;
    const u=still||from===target?1:Math.min(1,(now-stamp)/1050),f=u*u*(3-2*u);
    pos=from+(target-from)*f;const flight=Math.sin(Math.PI*f);
    const portrait=innerWidth<=760&&innerHeight>innerWidth;
    const story=pos>5.5;
    const span=portrait?9.8:Math.max(15.8,camera.aspect*8.65);
    dx+=(px-dx)*.09;dy+=(py-dy)*.09;
    const focus=pos*19+(portrait&&story?3.8:0);
    const pitch=(portrait?.58:.33)+flight*.32+(still?0:dy*.048);
    const dist=18.4+flight*3.3;
    const offset=portrait?(story?.66:(innerHeight<700?.765:.79)):(story?.68:.75);
    camera.fov=2*Math.atan(span/(2*camera.aspect*18.4))*180/Math.PI;
    camera.position.set(focus+(still?0:dx*1.35+.38*Math.sin(t*.63))+flight*Math.sign(target-from)*1.8,dist*Math.sin(pitch),dist*Math.cos(pitch));
    camera.lookAt(focus,0,0);
    camera.setViewOffset(innerWidth,innerHeight,0,-innerHeight*(offset-.5-flight*.042),innerWidth,innerHeight);
    floor.position.z=receiver.position.z=12.8;floor.scale.y=receiver.scale.y=.68;
    sun.position.set(focus-14,10,-5);sun.target.position.x=focus;
    stations.forEach((g,i)=>g.visible=Math.abs(pos-i)<1.36);
    const x=focus+(portrait?3.7:6.7)*Math.sin(t*.82-1.15+pos*.91);
    orb.position.set(x,.34,rail(x));orb.rotation.z=-x/.32;
    foot.position.set(x+.09,.015,rail(x));
    const data=action();
    dials.forEach((o,i)=>o.rotation.x=T.MathUtils.lerp(o.rotation.x,[data.paired,data.read,data.write][i]?-.58:.58,still?1:.33));
    for(const [o,i] of keys){
      if(i===0&&o.userData.action==='pair'||i===2||i===3){
        const key=o.children.find(c=>c.isGroup);
        if(key)key.position.y=now<until&&pressed===o.userData.action&&!still?.15:hot===o.userData.action?.56:.47;
      }
    }
    bars.forEach(([b,k])=>{b.scale.y=.25+1.13*(.5+.5*Math.cos(t*2.35-k*.57));b.position.y=b.scale.y/2});
    press.forEach((o,i)=>o.position.y=action().choice===['Approved','Denied'][i]?.17:.47);
    blocks.forEach((o,i)=>o.position.y=data.role===i?.16:hot===o.parent.userData.action?.58:.47);
    const open=action().open;
    slide=still?Number(open):T.MathUtils.lerp(slide,Number(open),.14);
    gate.rotation.z=slide*1.32;lever.rotation.x=.6-slide*1.15;
    signal.position.x=open?6.6-((t*.38)%1)*7:5.3+1.2*Math.cos(t*2.4);
    records.forEach((g,i)=>{g.scale.y=.85+i*.43+.1*Math.sin(2*t+i);g.rotation.y=t*.28});
    r.render(scene,camera);
  }
  requestAnimationFrame(draw);
  return {set(i,freeze){still=freeze;dirty=true;if(i!==target){from=Math.abs(pos-i)>1.15?i:pos;target=i;stamp=performance.now();hot='';document.body.style.cursor=''}},get x(){return orb.position.x}}
}
import {createMark} from './tower-mark';
window.initTower=(state)=>{
  const scene=stage(document.getElementById('world'),state);
  let stop=()=>{};try{stop=createMark()}catch{}
  return (i,paused)=>{scene.set(i,paused);stop(paused)}
}
