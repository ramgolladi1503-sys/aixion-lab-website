import { createMark } from "./mark";
import { stage } from "./stage";
const $ = (s) => document.querySelector(s);
const scenes = [
  [
    "lab",
    "The lab",
    "We engineer what<br>happens next<em>.</em>",
    "Custom software, automation and applied AI.",
    "Explore the lab ↓",
    "work",
  ],
  [
    "sentinel",
    "Sentinel",
    "Can you trust the feed?",
    "TradeBot Sentinel checks the freshness of market data.",
    "Replay a delay ↻",
    "replay",
  ],
  [
    "control",
    "Control Core",
    "Who approves<br>the action?",
    "Aixion Control Core　/　Control Tower demo",
    "Review request →",
    "review",
  ],
  [
    "shield",
    "MCP Shield",
    "Permission to write?",
    "MCP Shield checks what a tool is allowed to do.",
    "Test a request →",
    "test",
  ],
  [
    "research",
    "Research",
    "Did the idea hold up?",
    "Analytics Lab　/　Mean reversion research",
    "See why it failed →",
    "evidence",
  ],
  [
    "contact",
    "Contact",
    "What can we build<br>together?",
    "",
    "ram@aixionlab.com →",
    "email",
  ],
];
const dialog = $("dialog"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches,
  index = 0,
  world,
  opening,
  playback,
  lock = 0;
const state = {
  delay: 0.55,
  lens: 0.75,
  read: true,
  write: false,
  decision: 0,
};
const button = (id, text) =>
  '<button data-command="' + id + '">' + text + "</button>";
const url = (p) =>
  location.protocol === "file:" ? "https://aixionlab.com" + p : p;
const link = (p, t) => '<a href="' + url(p) + '">' + t + "</a>";
const command = (e) => {
  const id = e.target.closest("[data-command]")?.dataset.command;
  if (!id) return;
  const item = e.target.closest(".directory .bench button");
  if (!item || paused) {
    act(id);
    return;
  }
  if (dialog.dataset.zoom) return;
  dialog.dataset.zoom = id;
  const rect = item.getBoundingClientRect();
  const atlas = dialog.querySelector(".atlas");
  const bounds = atlas.getBoundingClientRect();
  const zoom = atlas.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.46)", opacity: 0 }],
    { duration: 450, easing: "cubic-bezier(.5,0,.4,1)", fill: "forwards" },
  );
  atlas.style.transformOrigin =
    rect.left +
    rect.width / 2 -
    bounds.left +
    "px " +
    (rect.top + rect.height / 2 - bounds.top) +
    "px";
  zoom.onfinish = () => {
    if (dialog.open && dialog.dataset.zoom === id) act(id);
    delete dialog.dataset.zoom;
    zoom.cancel();
  };
};
document.addEventListener("click", command);
dialog.addEventListener("close", () => {
  delete dialog.dataset.zoom;
  dialog.classList.remove("directory");
});
function popup(tag, title, body, items) {
  $("#content").innerHTML =
    "<small>" +
    tag +
    "</small><h2>" +
    title +
    "</h2><p>" +
    body +
    "</p>" +
    items;
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
};
function say(text) {
  $("#notice").textContent = text;
}
function update() {
  world?.update(state);
}
function range(label, key, val) {
  return (
    "<label>" +
    label +
    '<input aria-label="' +
    label +
    '" id="' +
    key +
    '" min="0" max="100" value="' +
    Math.round(val * 100) +
    '" type="range"></label>'
  );
}
function controls() {
  document.body.append($("#notice"));
  $("#tools").innerHTML = [
    "",
    range("Replay", "scrub", state.delay) + button("trace", "Inspect"),
    button("approve", "✓ Approve") +
      button("deny", "× Deny") +
      button("reset", "Reset"),
    button("read", "Read · " + (state.read ? "on" : "off")) +
      button("write", "Write · " + (state.write ? "on" : "off")),
    range("Lens", "lens", state.lens) + button("notes", "Research notes"),
    "",
  ][index];
  $("#tools").append($("#notice"));
  const input = $("#tools input");
  if (input) input.oninput = () => act(input.id, input.value / 100);
}
// Time copy to the actual camera position, even on long jumps.
function setCopyProgress(t) {
  const elements = [
    $("h1"),
    $("article p"),
    $("#primary"),
    $("#tools"),
    $("#read"),
  ];
  elements.forEach((el, i) => {
    const x = Math.max(
      0,
      Math.min(1, (t - 0.57 - Math.min(i, 3) * 0.05) / 0.28),
    );
    const eased = 1 - (1 - x) ** 3;
    el.style.opacity = String(eased);
    el.style.translate = eased === 1 ? "" : "0 " + (1 - eased) * 24 + "px";
  });
}
function change(i, instant = false) {
  clearTimeout(opening);
  cancelAnimationFrame(playback);
  document.body.classList.remove("intro");
  $("#skip").hidden = true;
  dialog.close();
  index = (i + 6) % 6;
  const [slug, name, title, sub, cta] = scenes[index];
  $("h1").innerHTML = title;
  $("article p").textContent = sub;
  $("#primary").textContent = cta;
  const [page, label] = [
    ["services", "What we do"],
    ["tradebot", "Read case study"],
    ["governance", "How it works"],
    ["permissions", "Read case study"],
    ["notes", "Research archive"],
    ["ram", "About Ram"],
  ][index];
  $("#read").href = "#" + page;
  $("#read").textContent = label;

  $("#name").textContent = name.toUpperCase();
  $("#next").textContent = index === 5 ? "↻" : "→";
  $("#next").ariaLabel = index === 5 ? "Replay introduction" : "Next scene";
  document
    .querySelectorAll("nav > *,#track button,#contact")
    .forEach((el) => el.removeAttribute("aria-current"));
  const active =
    index === 0
      ? "nav a"
      : index === 4
        ? "nav a:last-child"
        : index === 5
          ? "#contact"
          : "#work";
  $(active).setAttribute("aria-current", "page");
  $("#track").children[index].setAttribute("aria-current", "step");
  document.body.dataset.scene = slug;
  $("#notice").textContent = "";
  controls();
  setCopyProgress(
    instant || paused || !world || document.body.classList.contains("flat")
      ? 1
      : 0,
  );
  world?.move(index, !instant && !paused);
}
function go(i) {
  const hash = "#" + scenes[(i + 6) % 6][0];
  if (location.hash === hash) change(i);
  else location.hash = hash;
}
const reader = $("#reader");
const pages = new Map(
  [...reader.querySelectorAll("[data-page]")].map((el) => [
    el.dataset.page,
    el,
  ]),
);
for (const a of reader.querySelectorAll('a[href^="/"]')) {
  if (!a.hasAttribute("download")) {
    a.href = url(a.getAttribute("href"));
    a.target = "_blank";
    a.rel = "noopener";
  }
}
const shots = {
  ram: [6, 7, 8, 1, 0, 6],
  services: [14, 14, 14, 12, 13],
  projects: [14, 10, 11, 12, 13],
  governance: [11, 11, 11, 11],
  permissions: [12, 12, 12],
  analytics: [13, 10, 13],
  notes: [13, 13, 12, 10, 13],
  tradebot: [10, 10, 10, 13],
};
function attachControl(n, view) {
  const type = view - 10;
  const box = document.createElement("div");
  box.className = "instrument";
  const title = [
    "NIFTY 50 · Simulated replay",
    "Control Tower · Review demo",
    "Write permission · Simulation",
    "Mean reversion · Illustrative curves",
    "Example workflow",
  ][type];
  const values = [53, 0, 0, 84, 0];
  const initial = values[type];
  const binary = type !== 0 && type !== 3;
  const captions = ["", "Deny|Approve", "Block|Allow", "", "Separate|Connect"][
    type
  ];
  box.innerHTML =
    "<b>" +
    title +
    "</b>" +
    (binary
      ? captions
          .split("|")
          .map(
            (text, i) => '<button data-set="' + i + '">' + text + "</button>",
          )
          .join("")
      : '<input aria-label="' +
        title +
        '" type="range" min="0" max="100" value="' +
        initial +
        '">') +
    "<output></output>";
  n.append(box);
  function set(value) {
    n.dataset.setting = value;
    if (frames[current] === n) world?.dial(value);
    box
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(+b.dataset.set === value)),
      );
    const minutes = 555 + Math.round(value * 375);
    const clock =
      String(Math.floor(minutes / 60)).padStart(2, "0") +
      "∶" +
      String(minutes % 60).padStart(2, "0");
    const status = [
      clock +
        " IST · Connected · Subscribed · " +
        (value < 0.38 ? "Fresh" : value < 0.7 ? "Stale update" : "Recovered"),
      value
        ? "Approved in simulation · No file changed"
        : "Denied · File unchanged",
      value ? "Read and write allowed" : "Read allowed · Write blocked",
      value < 0.6
        ? "Original sample · Initial pattern"
        : "Holdout · Pattern rejected",
      value
        ? "Connected · Review still required"
        : "Form, API and review are separate",
    ][type];
    box.querySelector("output").textContent = status;
  }
  let running = 0;
  const stop = () => {
    cancelAnimationFrame(running);
    running = 0;
    if (type === 0)
      box.querySelector("button").textContent = "Replay the gap ↻";
  };
  if (type === 0) {
    const replay = document.createElement("button");
    replay.textContent = "Replay the gap ↻";
    box.append(replay);
    replay.onclick = () => {
      if (running) {
        stop();
        return;
      }
      const start = performance.now();
      replay.textContent = "Stop replay";
      const advance = (t) => {
        if (!reader.open || frames[current] !== n) {
          stop();
          return;
        }
        const f = Math.max(0, Math.min(1, (t - start) / 6000));
        box.querySelector("input").value = Math.round(100 * f);
        set(f);
        if (f < 1) running = requestAnimationFrame(advance);
        else stop();
      };
      running = requestAnimationFrame(advance);
    };
  }
  box.oninput = (e) => {
    stop();
    set(e.target.value / 100);
  };
  box.onclick = (e) => {
    if (e.target.matches("[data-set]")) set(+e.target.dataset.set);
  };
  set(initial / 100);
}
const topbar = reader.querySelector(".readbar");
topbar.insertBefore(reader.querySelector(".topics"), $("#dismiss"));
$("#return").textContent = "AIXION LAB";
$("#return").setAttribute("aria-label", "Back to the lab");
const railNav = document.createElement("div");
railNav.className = "railNav";
railNav.innerHTML =
  '<button aria-label="Previous chapter">↑</button><span></span><button aria-label="Next chapter">↓</button>';
reader.append(railNav);
let frames = [],
  current = -1,
  choice = 2;
for (const [id, el] of pages) {
  let block;
  const make = () => {
    block = document.createElement("div");
    block.className = "shot";
    el.append(block);
  };
  make();
  for (const n of [...el.children].slice(0, -1)) {
    if (n.matches("h3,h4") && !n.textContent.startsWith("Selected engineering"))
      make();
    if (n.textContent === "Selected engineering work") {
      n.remove();
      continue;
    }
    block.append(n);
  }
  if (id === "ram") {
    const focus = el.children[1];
    focus.querySelector("h4").outerHTML =
      "<small>Selected engineering work</small><h3>Control Tower</h3><p><b>Lead architect and developer</b></p>";
    focus.insertAdjacentHTML(
      "beforeend",
      '<div class="decide"><button data-v="2">× Deny</button><button data-v="1">✓ Approve</button></div>',
    );
    focus.insertAdjacentHTML(
      "afterend",
      '<div class="shot outcome"><small>Control Tower · Review simulation</small><h3></h3><p></p><div class="decide"><button></button><a href="#governance">Explore the architecture →</a></div></div>',
    );
  }
  [...el.children].forEach((n, i) => {
    n.dataset.view = shots[id][i] ?? 0;
    if (+n.dataset.view >= 10) attachControl(n, +n.dataset.view);
    if (id === "tradebot" && i === 1)
      n.insertAdjacentHTML(
        "beforeend",
        '<a href="#sentinel">Open the delay slider →</a>',
      );
    if (id === "permissions" && i === 1)
      n.insertAdjacentHTML(
        "beforeend",
        '<a href="#shield">Try a write request →</a>',
      );
    if (id === "governance" && i === 2)
      n.insertAdjacentHTML(
        "beforeend",
        '<a href="/systems/control-core#demo">Open Control Tower →</a>',
      );
    if (i && !n.querySelector("small")) {
      const tag = document.createElement("small");
      tag.textContent =
        id === "ram" ? "Ram Golladi" : el.querySelector("small").textContent;
      n.prepend(tag);
    }
  });
}
const outcome = reader.querySelector(".outcome");
function decide(v) {
  choice = v;
  outcome.querySelector("h3").textContent =
    v === 1 ? "What happens if I approve it?" : "What happens if I deny it?";
  outcome.querySelector("p").textContent =
    v === 1
      ? "The approved change reaches settings.ts. The retry count moves from zero to three in this simulation."
      : "The request stops at the gate. The file stays unchanged and the retry count remains zero.";
  outcome.querySelector("button").textContent =
    v === 1 ? "Replay with denial ↻" : "Replay with approval ↻";
  if (frames[current] === outcome) world?.story(8, v);
}
decide(2);
outcome.querySelector("button").onclick = () => decide(3 - choice);
for (const btn of reader.querySelectorAll("[data-v]"))
  btn.onclick = () => {
    decide(+btn.dataset.v);
    jump(2);
  };
function jump(i) {
  frames[i]?.scrollIntoView({
    block: "start",
    behavior: paused ? "instant" : "smooth",
  });
}
function sync() {
  if (!reader.open) return;
  const i = frames.findIndex(
    (n) => n.getBoundingClientRect().bottom > innerHeight * 0.5,
  );
  if (i < 0 || current === i) return;
  current = i;
  const shot = +frames[i].dataset.view;
  world?.story(shot, shot === 8 ? choice : 0, i, +frames[i].dataset.setting);

  railNav.firstChild.disabled = !i;
  railNav.lastChild.disabled = i === frames.length - 1;
}
reader.addEventListener("click", (e) => {
  if (e.target.closest("a,button") || frames[current]?.dataset.view !== "7")
    return;
  const v = world?.reviewKey(e);
  if (v) {
    decide(v);
    jump(2);
  }
});
reader.addEventListener("scroll", sync);
railNav.firstChild.onclick = () => jump(current - 1);
railNav.lastChild.onclick = () => jump(current + 1);
reader.addEventListener("keydown", (e) => {
  if (!e.target.matches("input") && ["ArrowRight", "ArrowLeft"].includes(e.key))
    jump(current + (e.key === "ArrowRight" ? 1 : -1));
});

let readerScene = 0;
function openReader(key) {
  dialog.close();
  if (!reader.open) {
    readerScene = document.body.dataset.scene
      ? index
      : { tradebot: 1, governance: 2, permissions: 3, analytics: 4, notes: 4 }[
          key
        ] || 0;
    if (
      !document.body.dataset.scene ||
      document.body.classList.contains("intro")
    )
      change(readerScene, true);
    world?.pause(paused);
    cancelAnimationFrame(playback);
  }
  for (const [id, el] of pages) el.hidden = id !== key;
  for (const tab of reader.querySelectorAll(".topics a")) {
    const selected =
      tab.hash === "#" + key ||
      (tab.hash === "#projects" &&
        ["tradebot", "governance", "permissions", "analytics"].includes(key));
    if (selected) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  const heading = pages.get(key).querySelector("h2");
  reader.setAttribute("aria-label", heading.textContent);
  if (!reader.open) reader.showModal();
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  frames = [...pages.get(key).children];
  current = -1;
  reader.scrollTop = 0;
  sync();
}
function closeReader() {
  reader.close();
  world?.story(null);
  world?.move(readerScene, false);
  world?.pause(paused);
  history.replaceState(null, "", "#" + scenes[readerScene][0]);
}
reader.oncancel = (e) => {
  e.preventDefault();
  closeReader();
};
$("#return").onclick = $("#dismiss").onclick = closeReader;
reader.onclick = (e) => {
  if (e.target === reader && e.clientX < reader.getBoundingClientRect().left)
    closeReader();
};
function route() {
  const key = location.hash.slice(1);
  if (pages.has(key)) {
    openReader(key);
    return;
  }
  if (reader.open) {
    reader.close();
    world?.story(null);
    world?.move(readerScene, false);
    world?.pause(paused);
  }
  const i = scenes.findIndex((a) => a[0] === key);
  change(i < 0 ? 0 : i);
  if (key === "work" || key === "works") act("work");
}
function intro() {
  if (!world || paused || document.body.classList.contains("flat")) {
    go(0);
    return;
  }
  history.replaceState(null, "", location.pathname + location.search);
  change(0, true);
  document.body.classList.add("intro");
  $("#skip").hidden = false;
  world.move(0, true, true);
  opening = setTimeout(() => change(0, true), 9000);
}
function seek(x) {
  state.delay = x;
  update();
  if ($("#scrub")) $("#scrub").value = x * 100;
  say(
    x < 0.38
      ? "Simulation · Connected, updates fresh"
      : x < 0.7
        ? "Simulation · Feed connected, update overdue"
        : "Simulation · Update received, feed fresh again",
  );
}
function act(id, v) {
  if (id === "advance") {
    go(index + v);
    return;
  }
  if (id.startsWith("service-")) {
    const i = Number(id.slice(8));
    dialog.close();
    history.pushState(null, "", "#services");
    openReader("services");
    frames[i].scrollIntoView({ block: "start", behavior: "instant" });
    sync();
    frames[i].querySelector("h3").tabIndex = -1;
    frames[i].querySelector("h3").focus({ preventScroll: true });
    return;
  }
  if (id === "work" || id === "capabilities") {
    const services = id === "capabilities";
    const entries = services
      ? [
          ["service-1", "Web & mobile apps", "Connect your tools"],
          ["service-2", "Automation & AI", "Map a workflow"],
          ["service-3", "Quality engineering", "Test a failure"],
          ["service-4", "Data & analytics", "Replay a decision"],
        ]
      : [
          ["sentinel", "TradeBot Sentinel", "Replay a market session"],
          ["control", "Control Core & Tower", "Review an agent’s request"],
          ["shield", "MCP Shield", "Test a permission"],
          ["research", "Analytics & research", "Compare the evidence"],
          ["services", "Software services", "Connect a workflow"],
        ];
    dialog.classList.add("directory");
    $("#content").innerHTML =
      (services
        ? '<div class="atlas services"><b>AIXION LAB</b><h2>What we build<em>.</em></h2><p>Choose a service to see how it works.</p><div class="bench">'
        : '<div class="atlas"><b>AIXION LAB</b><h2>Explore the lab<em>.</em></h2><p>Choose a system to try.</p><div class="bench">') +
      entries
        .map(
          ([key, title, hint], i) =>
            '<button style="--i:' +
            i +
            '" data-command="' +
            key +
            '"><strong>' +
            title +
            "</strong><span>" +
            hint +
            " →</span></button>",
        )
        .join("") +
      (services
        ? '</div><a href="#contact">Discuss a project →</a><a href="#services">All services →</a></div>'
        : '</div><a href="#projects">All case studies →</a></div>');
    dialog.showModal();
    return;
  }
  if (id === "services") {
    dialog.close();
    location.hash = "services";
    return;
  }
  if (id === "trace") {
    popup(
      "Sentinel / Validating",
      "Connected can still mean stale.",
      "A network connection can stay open while updates stop arriving. Drag the timeline to compare freshness before, during and after a delay. This is a read-only simulation.",
      '<a href="#tradebot">System overview</a>',
    );
    return;
  }
  if (id === "review") {
    popup(
      "Control Tower / Simulation",
      "Review a code change.",
      "A software agent wants to apply a proposed update. Choose whether to approve it. The demo records your choice locally and executes nothing.",
      button("approve", "Approve change") +
        button("deny", "Deny request") +
        '<a href="/systems/control-core#demo">Open full Control Tower demo →</a><a href="#governance">Explore Control Core</a>',
    );
    return;
  }
  if (id === "test") {
    popup(
      "MCP Shield / Simulation",
      "Test the policy.",
      "Use the switches to change permissions. Then try a read or write request. No files are accessed.",
      button("tryRead", "Request a read") +
        button("tryWrite", "Request a write") +
        '<a href="#permissions">Automation systems</a>',
    );
    return;
  }
  if (id === "evidence" || id === "notes") {
    location.hash = id === "notes" ? "notes" : "analytics";
    return;
  }
  dialog.close();
  const page = scenes.findIndex((a) => a[0] === id);
  if (page >= 0) {
    go(page);
    return;
  }
  if (id === "email") {
    location.href = "mailto:ram@aixionlab.com";
    return;
  }
  if (id === "replay") {
    cancelAnimationFrame(playback);
    if (paused) {
      seek(0.55);
      return;
    }
    const start = performance.now();
    function loop(t) {
      const f = Math.min(1, (t - start) / 5000);
      seek(f);
      if (f < 1) playback = requestAnimationFrame(loop);
    }
    playback = requestAnimationFrame(loop);
  }
  if (id === "scrub") {
    cancelAnimationFrame(playback);
    seek(v);
  }
  if (id === "lens") {
    state.lens = v;
    $("#lens").value = v * 100;
    say(
      v < 0.43
        ? "Illustration · The initial pattern looks promising."
        : "Holdout sample · Pattern rejected on unseen data.",
    );
  }
  if (["approve", "deny", "reset"].includes(id)) {
    state.decision = ["reset", "approve", "deny"].indexOf(id);
    say(
      [
        "Request pending",
        "Demo approved · No code changed",
        "Demo denied · No code changed",
      ][state.decision],
    );
  }
  if (id === "read" || id === "write") {
    state[id] = !state[id];
    const focus = document.activeElement?.dataset.command;
    controls();
    if (focus) $('#tools [data-command="' + focus + '"]')?.focus();
    say(
      id.toUpperCase() +
        (state[id] ? " permission enabled" : " permission disabled"),
    );
  }
  if (id === "tryRead" || id === "tryWrite") {
    const key = id.slice(3).toLowerCase();
    say(
      "Simulation · " +
        key.toUpperCase() +
        (state[key] ? " allowed by policy" : " blocked by policy"),
    );
  }
  update();
}
let pauseMark = () => {};
try {
  pauseMark = createMark();
} catch (err) {
  console.warn(err);
}
function play() {
  pauseMark(paused);
  $("#play").textContent = paused ? "▷" : "Ⅱ";
  $("#play").ariaLabel = paused ? "Resume motion" : "Pause motion";
  world?.pause(paused);
}
if (reduced.addEventListener)
  reduced.addEventListener("change", (event) => {
    paused = event.matches;
    play();
    if (paused) change(index, true);
  });
$("#track").innerHTML = scenes
  .map(
    (a) =>
      '<button aria-label="' + a[1] + '" data-command="' + a[0] + '"></button>',
  )
  .join("");
$("#play").onclick = () => {
  paused = !paused;
  cancelAnimationFrame(playback);
  play();
};
$("#read").addEventListener("click", (e) => {
  if (index === 0 && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    act("capabilities");
  }
});
$("#work").onclick = () => act("work");
$("#primary").onclick = () => act(scenes[index][5]);
$("#prev").onclick = () => go(index - 1);
$("#next").onclick = () => (index === 5 ? intro() : go(index + 1));
$("#skip").onclick = () => change(0, true);
onhashchange = route;
onkeydown = (e) => {
  if (
    reader.open ||
    dialog.open ||
    e.target.tagName === "INPUT" ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return;
  if (document.body.classList.contains("intro")) {
    change(0, true);
    return;
  }
  if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) go(index + 1);
  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) go(index - 1);
};
let delta = 0,
  lastWheel = 0;
addEventListener(
  "wheel",
  (e) => {
    if (reader.open || dialog.open || e.ctrlKey) return;
    if (document.body.classList.contains("intro")) {
      change(0, true);
      lock = performance.now() + 750;
      return;
    }
    const now = performance.now(),
      gap = now - lastWheel;
    lastWheel = now;
    if (now < lock || (gap < 90 && now < lock + 400)) return;
    if (gap > 200) delta = 0;
    delta += e.deltaY * (e.deltaMode === 1 ? 18 : 1);
    if (Math.abs(delta) > 52) {
      const n = index + Math.sign(delta);
      if (n >= 0 && n < 6) go(n);
      lock = now + 970;
      delta = 0;
    }
  },
  { passive: true },
);
function fallback() {
  document.body.classList.add("flat");
  $("canvas").hidden = true;
  $("#play").hidden = true;
  change(index, true);
}
$("canvas").addEventListener("webglcontextlost", fallback);
try {
  world = stage(
    $("canvas"),
    act,
    () => {
      clearTimeout(opening);
      document.body.classList.remove("intro");
      $("#skip").hidden = true;
      [
        $("header"),
        $("h1"),
        $("article p"),
        $("#primary"),
        $("footer"),
      ].forEach((el, i) =>
        el.animate(
          [
            { opacity: 0, transform: "translateY(19px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          {
            duration: 540,
            delay: i * 88,
            easing: "cubic-bezier(.2,.8,.2,1)",
            fill: "backwards",
          },
        ),
      );
    },
    setCopyProgress,
  );
} catch (error) {
  console.warn(error);
  fallback();
}
play();
route();
if (!location.hash && !paused && world) intro();
