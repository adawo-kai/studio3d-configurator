import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import "./style.css";
import { PRODUCTS } from "./products/index.js";
import { loadingManager, tweenValue } from "./products/util.js";
import { buildOptions, formatPrice } from "./ui.js";
import { openAR } from "./ar.js";

const $ = (id) => document.getElementById(id);

// ---------- рендер ----------
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping; // Khronos PBR Neutral — честные цвета товара
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);

const labels = new CSS2DRenderer({ element: $("labels") });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.005, 100);
camera.position.set(2.4, 1.4, 3.2);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.7;
controls.maxPolarAngle = Math.PI * 0.5;

// постобработка: мягкое свечение (лампа, блики камней)
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.18, 0.5, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// свет и пол
const key = new THREE.DirectionalLight(0xffffff, 1.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 6;
key.shadow.bias = -0.0003;
scene.add(key, key.target);
const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShadowMaterial({ opacity: 0.18 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const pivot = new THREE.Group(); // сюда кладём товар — для анимации появления
scene.add(pivot);

// ---------- окружения ----------
const ENVS = [
  { id: "studio", label: "Студия", hdr: "studio_small_09", css: "radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1eee8 55%, #e4dfd6 100%)", intensity: 1.05 },
  { id: "warm", label: "Фотостудия", hdr: "brown_photostudio_02", css: "radial-gradient(120% 90% at 50% 35%, #fbf3ea 0%, #ead9c6 60%, #d6c0a6 100%)", intensity: 1.1 },
  { id: "lounge", label: "Гостиная", hdr: "lythwood_lounge", bg: true, blur: 0.55, intensity: 0.9, bgI: 0.35 },
  { id: "sunset", label: "Закат", hdr: "venice_sunset", bg: true, blur: 0.45, intensity: 0.9, bgI: 0.5 },
];
const hdrLoader = new HDRLoader();
const hdrCache = new Map();
let envId = "studio";
async function setEnv(id) {
  envId = id;
  const e = ENVS.find((x) => x.id === id);
  document.querySelectorAll(".env").forEach((b) => b.classList.toggle("active", b.dataset.id === id));
  let tex = hdrCache.get(e.hdr);
  if (!tex) {
    tex = await hdrLoader.loadAsync(`/assets/hdri/${e.hdr}.hdr`);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    hdrCache.set(e.hdr, tex);
  }
  scene.environment = tex;
  scene.background = e.bg ? tex : null;
  scene.backgroundBlurriness = e.blur ?? 0;
  scene.backgroundIntensity = e.bgI ?? 0.5;
  $("stage").style.background = e.css ?? "#111";
  $("stage").classList.toggle("dark-env", !!e.bg);
  applyMood();
}
for (const e of ENVS) {
  const b = document.createElement("button");
  b.className = "env"; b.textContent = e.label; b.dataset.id = e.id;
  b.onclick = () => setEnv(e.id);
  $("envbar").append(b);
}

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  labels.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas.parentElement);
resize();

// ---------- состояние ----------
let current = null, currentObj = null, state = {};
const cache = new Map();
let camTween = null, intro = null;

function visibleBox(obj) {
  const box = new THREE.Box3();
  obj.updateMatrixWorld(true);
  obj.traverseVisible((m) => { if (m.isMesh) box.expandByObject(m); });
  return box;
}
function flyTo(pos, target) {
  camTween = { t: 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pos, toT: target };
}
// камера и тень подстраиваются под размер товара и пропорции экрана
function frameProduct(p, obj) {
  pivot.scale.setScalar(1); pivot.rotation.y = 0;
  const box = visibleBox(obj);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const dir = new THREE.Vector3(...p.camera.pos).sub(new THREE.Vector3(...p.camera.target)).normalize();
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const hf = Math.atan(Math.tan(vf) * camera.aspect);
  const dist = (sphere.radius * (p.camera.pad ?? 1.3)) / Math.sin(Math.min(vf, hf));
  controls.minDistance = dist * 0.35; controls.maxDistance = dist * 2.2;
  camera.near = dist / 100; camera.far = dist * 50; camera.updateProjectionMatrix();
  flyTo(sphere.center.clone().addScaledVector(dir, dist), sphere.center.clone());
  const r = sphere.radius;
  key.position.set(r * 1.2, r * 5, r * 2);
  const s = key.shadow.camera;
  s.left = s.bottom = -r * 1.6; s.right = s.top = r * 1.6; s.near = r * 0.5; s.far = r * 12;
  s.updateProjectionMatrix();
  key.shadow.normalBias = r * 0.002;
  ground.scale.setScalar(r * 6);
  return box;
}

async function selectProduct(id, fromHash) {
  const p = PRODUCTS.find((x) => x.id === id) || PRODUCTS[0];
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.id === p.id));
  document.querySelector(".tab.active")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  if (currentObj) pivot.remove(currentObj);
  clearSpots(); clearDims();
  current = p;
  $("p-kicker").textContent = p.kicker;
  $("p-title").textContent = p.title;
  $("p-desc").textContent = p.desc;
  $("watermark").textContent = p.tab;
  state = Object.fromEntries(p.options.map((o) => [o.id, o.default ?? o.values?.[0]?.id ?? ""]));
  if (fromHash) Object.assign(state, fromHash);

  $("loader").classList.remove("hide");
  $("load-pct").textContent = "0%";
  let obj = cache.get(p.id);
  if (!obj) {
    try { obj = await p.load(); }
    catch (e) { console.error(e); $("load-text").textContent = "Не удалось загрузить модель"; return; }
    obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    cache.set(p.id, obj);
  }
  if (current !== p) return;
  currentObj = obj;
  pivot.add(obj);
  renderOptions();
  await p.apply(state, obj);
  const box = frameProduct(p, obj);
  buildSpots(p, box);
  if (dimsOn) buildDims(box);
  applyMood();
  updatePrice();
  $("loader").classList.add("hide");
  intro = { t: 0 };
}

function renderOptions() {
  buildOptions($("options"), current, state, async (id, val) => {
    state[id] = val;
    await current.apply(state, currentObj);
    renderOptions();
    updatePrice();
    applyMood();
    if (dimsOn) buildDims(visibleBox(currentObj));
  });
}

// «настроение»: у лампы при включённом свете сцена погружается в вечер
function applyMood() {
  const dim = current?.sceneDim?.(state) ?? 1;
  const e = ENVS.find((x) => x.id === envId);
  tweenValue(scene, "environmentIntensity", e.intensity * dim, 700);
  tweenValue(key, "intensity", 1.4 * dim, 700);
  tweenValue(bloom, "strength", dim < 1 ? 0.6 : e.bg ? 0 : 0.12, 700);
  $("stage").classList.toggle("evening", dim < 1);
}

function priceOf() {
  let sum = current.basePrice;
  for (const o of current.options) {
    if (o.showIf && !o.showIf(state)) continue;
    const v = o.values?.find((x) => x.id === state[o.id]);
    if (v?.price) sum += v.price;
    if ((o.type === "text" || o.type === "upload") && o.price && state[o.id]) sum += o.price;
  }
  return sum;
}
let shownPrice = 0;
function updatePrice() {
  const to = priceOf(), from = shownPrice, t0 = performance.now();
  (function step(now) {
    const e = Math.min(1, (now - t0) / 450);
    shownPrice = from + (to - from) * (1 - Math.pow(1 - e, 3));
    $("price").textContent = formatPrice(shownPrice);
    if (e < 1) requestAnimationFrame(step);
  })(t0);
  const shareState = Object.fromEntries(Object.entries(state).filter(([, v]) => typeof v === "string" && !v.startsWith("data:")));
  history.replaceState(null, "", "#" + encodeURIComponent(JSON.stringify({ p: current.id, s: shareState })));
}

// ---------- подсказки на товаре ----------
let spots = [], spotsOn = true;
function clearSpots() { spots.forEach((s) => { s.obj.removeFromParent(); s.el.remove(); }); spots = []; }
function buildSpots(p, box) {
  clearSpots();
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  for (const h of p.hotspots ?? []) {
    const el = document.createElement("div");
    el.className = "spot";
    el.innerHTML = `<button aria-label="${h.title}"></button><div class="spot-card"><b>${h.title}</b><span>${h.text}</span></div>`;
    el.querySelector("button").onclick = (e) => {
      e.stopPropagation();
      const open = el.classList.toggle("open");
      spots.forEach((s) => s.el !== el && s.el.classList.remove("open"));
      if (open) { controls.autoRotate = false; $("btn-rotate").classList.remove("on"); }
    };
    const obj = new CSS2DObject(el);
    obj.position.set(box.min.x + size.x * h.at[0], box.min.y + size.y * h.at[1], box.min.z + size.z * h.at[2]);
    obj.visible = spotsOn;
    scene.add(obj);
    spots.push({ obj, el, center });
  }
}
document.addEventListener("click", () => spots.forEach((s) => s.el.classList.remove("open")));

// ---------- габариты ----------
let dims = null, dimsOn = false;
function clearDims() {
  if (!dims) return;
  dims.traverse((o) => { if (o.isCSS2DObject) o.element.remove(); });
  dims.removeFromParent(); dims = null;
}
function fmtLen(m) { return m < 0.1 ? `${Math.round(m * 1000)} мм` : `${Math.round(m * 100)} см`; }
function buildDims(box) {
  clearDims();
  dims = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: "#16161a", transparent: true, opacity: 0.7, depthTest: false });
  const { min, max } = box, size = box.getSize(new THREE.Vector3());
  const off = Math.max(size.x, size.y, size.z) * 0.08;
  const seg = (a, b, text) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat); l.renderOrder = 10; dims.add(l);
    const dir = b.clone().sub(a).normalize(), tick = off * 0.35;
    const perp = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    for (const p of [a, b]) {
      const t = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p.clone().addScaledVector(perp, -tick), p.clone().addScaledVector(perp, tick)]), mat);
      t.renderOrder = 10; dims.add(t);
    }
    const el = document.createElement("div"); el.className = "dim"; el.textContent = text;
    const lab = new CSS2DObject(el); lab.position.copy(a).lerp(b, 0.5); dims.add(lab);
  };
  seg(new THREE.Vector3(min.x, min.y, max.z + off), new THREE.Vector3(max.x, min.y, max.z + off), fmtLen(size.x));
  seg(new THREE.Vector3(max.x + off, min.y, min.z), new THREE.Vector3(max.x + off, min.y, max.z), fmtLen(size.z));
  seg(new THREE.Vector3(max.x + off, min.y, min.z), new THREE.Vector3(max.x + off, max.y, min.z), fmtLen(size.y));
  scene.add(dims);
}

// ---------- вкладки ----------
for (const p of PRODUCTS) {
  const b = document.createElement("button");
  b.className = "tab"; b.textContent = p.tab; b.dataset.id = p.id;
  b.onclick = () => selectProduct(p.id);
  $("tabs").append(b);
}

// ---------- кнопки ----------
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2200);
}
$("btn-rotate").classList.add("on");
$("btn-rotate").onclick = (e) => { controls.autoRotate = !controls.autoRotate; e.currentTarget.classList.toggle("on", controls.autoRotate); };
$("btn-spots").onclick = (e) => { spotsOn = !spotsOn; e.currentTarget.classList.toggle("on", spotsOn); spots.forEach((s) => (s.obj.visible = spotsOn)); };
$("btn-dims").onclick = (e) => { dimsOn = !dimsOn; e.currentTarget.classList.toggle("on", dimsOn); dimsOn ? buildDims(visibleBox(currentObj)) : clearDims(); };
$("btn-shot").onclick = () => {
  draw();
  const a = document.createElement("a");
  a.download = `${current.id}.png`; a.href = canvas.toDataURL("image/png"); a.click();
  toast("Снимок сохранён");
};
$("btn-share").onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); toast("Ссылка на вашу сборку скопирована"); }
  catch { toast("Скопируйте адрес из строки браузера"); }
};
const modal = $("modal");
modal.addEventListener("click", (e) => { if (e.target === modal || e.target.dataset.close !== undefined) modal.classList.add("hidden"); });
$("btn-order").onclick = () => {
  const rows = current.options
    .filter((o) => !o.showIf || o.showIf(state))
    .map((o) => {
      let v = o.values?.find((x) => x.id === state[o.id])?.label ?? state[o.id];
      if (o.type === "upload") v = state[o.id] ? "загружен" : "—";
      return `<li><span>${o.label}</span><span>${v || "—"}</span></li>`;
    }).join("");
  $("modal-body").innerHTML = `
    <div class="kicker">${current.kicker}</div>
    <h2>${current.title}</h2>
    <ul class="summary">${rows}<li class="total"><span>Итого</span><span>${formatPrice(priceOf())}</span></li></ul>
    <p>Это демо: здесь заявка уходит в CRM, Telegram или корзину магазина.</p>
    <button class="primary" data-close>Отправить заявку</button>`;
  modal.classList.remove("hidden");
};
$("btn-ar").onclick = () => openAR(currentObj, current, modal, $("modal-body"));

loadingManager.onProgress = (_u, loaded, total) => { $("load-pct").textContent = Math.round((loaded / total) * 100) + "%"; };

// ---------- цикл ----------
const timer = new THREE.Timer();
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
function draw() { if (bloom.strength > 0.01) composer.render(); else renderer.render(scene, camera); }
renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  if (camTween) {
    camTween.t = Math.min(1, camTween.t + dt / 1.2);
    const e = 1 - Math.pow(1 - camTween.t, 3);
    camera.position.lerpVectors(camTween.fromP, camTween.toP, e);
    controls.target.lerpVectors(camTween.fromT, camTween.toT, e);
    if (camTween.t >= 1) camTween = null;
  }
  if (intro) {
    intro.t = Math.min(1, intro.t + dt / 0.9);
    const e = 1 - Math.pow(1 - intro.t, 4);
    pivot.scale.setScalar(0.94 + 0.06 * e);
    pivot.rotation.y = -0.45 * (1 - e);
    if (intro.t >= 1) intro = null;
  }
  current?.tick?.(currentObj, dt, state);
  controls.update();
  for (const s of spots) {
    tmp.copy(s.obj.position).sub(s.center);
    tmp2.copy(camera.position).sub(s.center);
    s.el.classList.toggle("back", tmp.dot(tmp2) < 0);
  }
  draw();
  labels.render(scene, camera);
});

let init = null;
try { init = JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch {}
setEnv("studio").then(() => selectProduct(init?.p ?? PRODUCTS[0].id, init?.s));
