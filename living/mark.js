import * as T from "three";
import legs from "./mark.json";

// One small transparent surface follows the active header.
export function createMark() {
  const slot = document.querySelector(".brand");
  const icon = document.createElement("span");
  icon.className = "symbol";
  icon.setAttribute("aria-hidden", "true");
  slot.prepend(icon);
  const reader = document.querySelector("#reader"),
    menu = document.querySelector("dialog");
  function attach() {
    const target = reader.open
      ? reader.querySelector("#return")
      : (menu.open && menu.querySelector(".atlas b")) || slot;
    if (icon.parentElement !== target) target.prepend(icon);
  }
  const monitor = new MutationObserver(attach);
  for (const el of [reader, menu])
    monitor.observe(el, { attributes: true, attributeFilter: ["open"] });
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return () => {};
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(128, 128, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1.1, 1.1, 1.1, -1.1, 0.1, 20);
  camera.position.z = 6;
  const rig = new T.Group();
  scene.add(rig, new T.HemisphereLight(0xfffaf3, 0xffdeac, 1.26));
  for (const [x, y, z, power] of [
    [-4, 5, 3, 2.7],
    [3, 1, 2, 1.3],
    [2, 4, -3, 4],
  ]) {
    const light = new T.DirectionalLight(0xfff8ed, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const graphite = new T.MeshPhongMaterial({
    color: 0x24201e,
    specular: 0xccc4b8,
    shininess: 24,
  });
  for (const [position, normal] of legs) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
    rig.add(new T.Mesh(geo, graphite));
  }
  const bead = new T.Mesh(
    new T.SphereGeometry(0.244, 32, 16),
    new T.MeshPhongMaterial({
      color: 0xff5b00,
      emissive: 0x8e2000,
      shininess: 31,
    }),
  );
  rig.add(bead);
  let stopped = false,
    last = -100,
    elapsed = 0,
    hover = 0;
  function draw(now) {
    if (!stopped) requestAnimationFrame(draw);
    if (!stopped && now - last < 40) return;
    if (!stopped) elapsed += Math.min(80, now - last);
    last = now;
    const phase = (elapsed * Math.PI) / 3000;
    hover = stopped
      ? 0
      : hover +
        ((icon.parentElement.matches(":hover,:focus-visible") ? 1 : 0) -
          hover) *
          0.18;
    rig.rotation.set(
      -0.12 - 0.09 * Math.sin(phase),
      -0.24 + 0.34 * Math.sin(phase) + hover * 0.62,
      0,
      "YXZ",
    );
    bead.position.set(
      0.075 * Math.sin(phase),
      -0.43 + 0.11 * Math.cos(phase) + hover * 0.16,
      0.14,
    );
    renderer.render(scene, camera);
  }
  icon.append(canvas);
  icon.classList.add("live");
  draw(0);
  return (value) => {
    if (value === stopped) return;
    stopped = value;
    if (!value) requestAnimationFrame(draw);
  };
}
