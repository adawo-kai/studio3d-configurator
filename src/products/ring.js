import * as THREE from "three";
import { setMetal, tweenColor } from "./util.js";

// Кольцо из кода: шинка (профиль вращения), огранка «бриллиант» (лейт с 16 гранями), крапановая касть.
const STONES = [
  { id: "diamond", label: "Бриллиант", hex: "#ffffff", ior: 2.42, disp: 6, attn: "#ffffff", price: 15000 },
  { id: "ruby", label: "Рубин", hex: "#ff2a4d", ior: 1.77, disp: 1, attn: "#c3002b", price: 7000 },
  { id: "sapphire", label: "Сапфир", hex: "#2f5bff", ior: 1.77, disp: 1, attn: "#0d2a9e", price: 9000 },
  { id: "emerald", label: "Изумруд", hex: "#1fd08a", ior: 1.58, disp: 0.6, attn: "#047a4a", price: 10000 },
  { id: "none", label: "Без камня", hex: "#dddddd" },
];

function brilliantGeometry() {
  // профиль: площадка → корона → рундист → павильон → калетта
  const R = 1;
  const p = [[0, 0.32], [0.55, 0.32], [0.98, 0.06], [1, 0], [0.98, -0.03], [0, -0.86]].map(([x, y]) => new THREE.Vector2(x * R, y * R));
  const g = new THREE.LatheGeometry(p, 16).toNonIndexed();
  g.computeVertexNormals(); // плоские грани
  return g;
}

export default {
  id: "ring",
  tab: "Кольцо",
  kicker: "Помолвочное кольцо",
  title: "Помолвочное кольцо Solitaire",
  desc: "Металл, камень, каратность и гравировка внутри — как в ювелирном бутике.",
  basePrice: 49000,
  camera: { pos: [2.2, 2.6, 6.8], target: [0, 1.3, 0], min: 3, max: 12 },
  hotspots: [
    { at: [0.5, 0.97, 0.5], title: "Камень", text: "Сертификат GIA/МГУ, огранка «круглый бриллиант», 57 граней." },
    { at: [0.05, 0.4, 0.5], title: "Шинка", text: "Комфортная посадка: внутренняя сторона скруглена." },
  ],
  options: [
    { id: "metal", label: "Металл", type: "swatch", default: "gold", values: [
      { id: "gold", label: "Жёлтое золото 585", hex: "#f0c56b" },
      { id: "white", label: "Белое золото 585", hex: "#e6e4df", price: 2000 },
      { id: "rose", label: "Красное золото 585", hex: "#eab29b" },
      { id: "platinum", label: "Платина 950", hex: "#d4d6da", price: 18000 }] },
    { id: "stone", label: "Камень", type: "pill", values: STONES.map(({ id, label, price }) => ({ id, label, price })) },
    { id: "carat", label: "Размер камня", type: "pill", default: "1", showIf: (s) => s.stone !== "none", values: [
      { id: "0.5", label: "0.5 ct" }, { id: "1", label: "1 ct", price: 45000 }, { id: "1.5", label: "1.5 ct", price: 98000 }] },
    { id: "setting", label: "Касты", type: "pill", showIf: (s) => s.stone !== "none", values: [{ id: "4", label: "4 крапана" }, { id: "6", label: "6 крапанов", price: 2500 }] },
    { id: "size", label: "Размер кольца", type: "pill", default: "17", values: ["15", "16", "16.5", "17", "17.5", "18", "19"].map((x) => ({ id: x, label: x })) },
    { id: "engrave", label: "Гравировка внутри", type: "text", max: 18, placeholder: "Навсегда · 02.12.26", price: 2000 },
  ],

  async load() {
    const root = new THREE.Group();
    this._metal = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.15, clearcoat: 0.2 });
    // шинка: прямоугольный профиль со скруглениями вокруг оси Y, потом ставим кольцо вертикально
    const prof = [];
    const rIn = 0.9, rOut = 1.06, hw = 0.13;
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; prof.push(new THREE.Vector2(rOut - 0.04 + Math.cos(a) * 0.04 + Math.cos(a) * 0.0, Math.sin(a) * hw)); }
    for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 + (i / 16) * Math.PI; prof.push(new THREE.Vector2(rIn + 0.03 + Math.cos(a) * 0.03, Math.sin(a) * hw)); }
    prof.push(prof[0].clone());
    const band = new THREE.Mesh(new THREE.LatheGeometry(prof, 160), this._metal);
    band.rotation.x = Math.PI / 2;
    root.add(band);
    // касть + камень сверху
    const top = new THREE.Group(); top.position.y = rOut - 0.02; root.add(top);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.12, 32), this._metal);
    basket.position.y = 0.05; top.add(basket);
    this._gemMat = new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.6, roughness: 0, metalness: 0, ior: 2.42, dispersion: 6, specularIntensity: 1, envMapIntensity: 1.6, flatShading: true });
    this._gem = new THREE.Mesh(brilliantGeometry(), this._gemMat);
    top.add(this._gem);
    this._prongs = new THREE.Group(); top.add(this._prongs);
    this._top = top;
    root.position.y = 1.06; // стоит на ребре
    root.rotation.y = -0.35;
    const wrap = new THREE.Group(); wrap.add(root);
    wrap.scale.setScalar(0.01); // модель в мм×0.1 → метры: реальный размер кольца
    return wrap;
  },

  async apply(s) {
    setMetal(this._metal, s.metal);
    const st = STONES.find((x) => x.id === s.stone);
    const has = s.stone !== "none";
    this._gem.visible = has; this._prongs.visible = has;
    this._top.children[0].visible = has;
    if (!has) return;
    const k = { "0.5": 0.24, "1": 0.3, "1.5": 0.345 }[s.carat] ?? 0.3;
    this._gem.scale.setScalar(k);
    this._gem.position.y = 0.2 + k * 0.86;
    tweenColor(this._gemMat.color, st.hex);
    this._gemMat.attenuationColor.set(st.attn);
    this._gemMat.attenuationDistance = s.stone === "diamond" ? Infinity : 0.35;
    this._gemMat.ior = st.ior; this._gemMat.dispersion = st.disp;
    // крапаны
    this._prongs.clear();
    const n = Number(s.setting) || 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      // крапан: от касты вверх по рундисту и загибается на корону
      const yG = this._gem.position.y, r0 = 0.11, r1 = k * 1.0;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(r0, 0.08, 0), new THREE.Vector3(r1 * 0.75, yG - k * 0.5, 0),
        new THREE.Vector3(r1 * 1.02, yG, 0), new THREE.Vector3(r1 * 0.88, yG + k * 0.2, 0)]);
      const pr = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.024, 10), this._metal);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), this._metal);
      tip.position.copy(curve.getPoint(1)); pr.add(tip);
      pr.rotation.y = -a;
      this._prongs.add(pr);
    }
  },
};
