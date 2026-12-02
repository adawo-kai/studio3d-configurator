import * as THREE from "three";
import { tweenColor } from "./util.js";

// Кружка из кода: лейт-корпус, печать — канвас-текстура на внешней стенке (свой текст и логотип).
const COLORS = [
  { id: "white", label: "Белая", hex: "#f6f4ef" },
  { id: "black", label: "Чёрная", hex: "#1c1c1e", price: 150 },
  { id: "cream", label: "Кремовая", hex: "#efe2c6" },
  { id: "sage", label: "Шалфей", hex: "#a7b59c", price: 150 },
  { id: "sky", label: "Небесная", hex: "#a9c6df", price: 150 },
  { id: "coral", label: "Коралл", hex: "#ee8c74", price: 150 },
];
const INNER = [
  { id: "same", label: "Как снаружи", hex: "" },
  { id: "white", label: "Белая", hex: "#f6f4ef" },
  { id: "red", label: "Красная", hex: "#d8402f", price: 120 },
  { id: "yellow", label: "Жёлтая", hex: "#f1c232", price: 120 },
  { id: "black", label: "Чёрная", hex: "#1c1c1e", price: 120 },
];

const imgCache = new Map();
function loadImg(src) {
  if (!src) return Promise.resolve(null);
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  imgCache.set(src, p); return p;
}

async function printTexture(s, base) {
  const W = 2048, H = 900, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  const dark = new THREE.Color(base).getHSL({}).l < 0.45;
  const ink = s.ink === "auto" ? (dark ? "#f6f4ef" : "#1c1c1e") : s.ink;
  // печать по центру лицевой стороны (u≈0.25 — к камере, ручка сбоку)
  const cx = W * 0.25, cy = H * 0.5;
  const img = await loadImg(s.logo);
  let textY = cy;
  if (img) {
    const k = Math.min(360 / img.width, 360 / img.height);
    g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2 - (s.text ? 70 : 0), img.width * k, img.height * k);
    textY = cy + 230;
  }
  if (s.text) {
    g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    let size = img ? 80 : 120;
    g.font = `800 ${size}px Manrope, sans-serif`;
    while (g.measureText(s.text).width > 620 && size > 40) { size -= 6; g.font = `800 ${size}px Manrope, sans-serif`; }
    g.fillText(s.text, cx, textY);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export default {
  id: "mug",
  tab: "Кружка",
  kicker: "Мерч с принтом",
  title: "Кружка с вашим логотипом",
  desc: "Загрузите логотип, напишите текст — увидите печать на 3D-кружке.",
  basePrice: 690,
  camera: { pos: [0.05, 0.2, 0.62], target: [0, 0.075, 0], min: 0.3, max: 1.5 },
  hotspots: [
    { at: [0.3, 0.55, 0.98], title: "Печать", text: "Сублимация: не стирается в посудомойке, 300+ циклов." },
    { at: [0.98, 0.6, 0.5], title: "Керамика", text: "Белая глина, глазурь снаружи и внутри, можно в СВЧ." },
  ],
  options: [
    { id: "color", label: "Цвет кружки", type: "swatch", values: COLORS },
    { id: "inner", label: "Внутри", type: "swatch", values: INNER.map((v) => ({ ...v, css: v.hex || "conic-gradient(#ddd 0 25%,#fff 0 50%,#ddd 0 75%,#fff 0)" })) },
    { id: "text", label: "Надпись", type: "text", max: 22, placeholder: "Ваш текст", default: "STUDIO 3D" },
    { id: "ink", label: "Цвет печати", type: "swatch", default: "auto", values: [
      { id: "auto", label: "Авто", css: "linear-gradient(135deg,#1c1c1e 50%,#f6f4ef 50%)" },
      { id: "#d8402f", label: "Красный", hex: "#d8402f" }, { id: "#2d55d8", label: "Синий", hex: "#2d55d8" }, { id: "#c9a24a", label: "Золото", hex: "#c9a24a" }] },
    { id: "logo", label: "Логотип", type: "upload", price: 200 },
    { id: "volume", label: "Объём", type: "pill", default: "330", values: [{ id: "330", label: "330 мл" }, { id: "450", label: "450 мл", price: 120 }] },
    { id: "qty", label: "Тираж", type: "pill", default: "1", values: [{ id: "1", label: "1 шт" }, { id: "10", label: "10 шт", price: 5500 }, { id: "50", label: "50 шт", price: 24000 }] },
  ],

  async load() {
    const root = new THREE.Group();
    const R = 0.042, H = 0.095;
    this._outer = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
    this._inner = new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
    this._body = this._outer;
    // внешняя стенка с UV под печать
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.96, H, 128, 1, true), this._outer);
    wall.position.y = H / 2 + 0.004; root.add(wall);
    // кромка, дно, внутренняя стенка
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R - 0.0025, 0.0025, 12, 128), this._outer);
    lip.rotation.x = Math.PI / 2; lip.position.y = H + 0.004; root.add(lip);
    const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.005, R * 0.96 - 0.005, H - 0.006, 128, 1, true), this._inner);
    innerWall.material.side = THREE.BackSide; innerWall.position.y = H / 2 + 0.007; root.add(innerWall);
    const bottomIn = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96 - 0.005, 64), this._inner);
    bottomIn.rotation.x = -Math.PI / 2; bottomIn.position.y = 0.01; root.add(bottomIn);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.92, 0.006, 96), this._outer);
    foot.position.y = 0.003; root.add(foot);
    // ручка
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0065, 20, 64, Math.PI * 1.15), this._outer);
    handle.rotation.z = -Math.PI * 0.575; handle.position.set(R + 0.004, H / 2 + 0.004, 0);
    handle.scale.set(0.9, 1.15, 1);
    this._handle = handle; root.add(handle);
    // печать: внешняя стенка смотрит на камеру серединой u=0.25 → повернём так, чтобы ручка была справа
    wall.rotation.y = -Math.PI / 2;
    this._wall = wall; this._root = root;
    const wrap = new THREE.Group(); wrap.add(root);
    return wrap;
  },

  async apply(s) {
    const base = COLORS.find((c) => c.id === s.color).hex;
    const map = await printTexture(s, base);
    this._wall.material = this._wall.material === this._outer ? this._outer.clone() : this._wall.material;
    this._wall.material.map?.dispose();
    this._wall.material.map = map; this._wall.material.color.set("#ffffff"); this._wall.material.needsUpdate = true;
    // остальное — сплошным цветом
    this._outer.map = null; this._outer.color.set(base);
    const inn = INNER.find((c) => c.id === s.inner);
    tweenColor(this._inner.color, inn.hex || base);
    this._root.scale.y = s.volume === "450" ? 1.2 : 1;
  },
};
