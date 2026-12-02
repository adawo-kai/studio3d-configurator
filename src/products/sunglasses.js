import * as THREE from "three";
import { loadGLTF, fitToGround, meshesWithMaterial, tweenColor, tweenValue } from "./util.js";

// Khronos «Sunglasses»: линзы с иридесценцией (переливом) и объёмом. Свои опции: оправа и тип линз.
const FRAMES = [
  { id: "black", label: "Матовый чёрный", hex: "#1b1b1d", rough: 0.55 },
  { id: "gloss", label: "Глянцевый чёрный", hex: "#141416", rough: 0.12 },
  { id: "tortoise", label: "Черепаха", hex: "#6b3a1c", rough: 0.2, price: 1500 },
  { id: "crystal", label: "Прозрачная", hex: "#e8e4dc", rough: 0.05, glass: true, price: 2000 },
  { id: "gold", label: "Золото", hex: "#d9b35f", rough: 0.2, metal: true, price: 3500 },
];
const LENSES = [
  { id: "chameleon", label: "Хамелеон", tint: "#6b5d58", irid: 1 },
  { id: "smoke", label: "Дымчатые", tint: "#3c3c40", irid: 0 },
  { id: "brown", label: "Коричневые", tint: "#6b4426", irid: 0 },
  { id: "blue", label: "Зеркальные синие", tint: "#24456d", irid: 0.6, price: 2500 },
  { id: "rose", label: "Розовые", tint: "#c47c86", irid: 0.3, price: 2500 },
];

export default {
  id: "glasses",
  tab: "Очки",
  kicker: "Солнцезащитные очки",
  title: "Очки Prism",
  desc: "Линзы с эффектом хамелеона — цвет меняется от угла взгляда. Покрутите модель.",
  basePrice: 12900,
  camera: { pos: [0.16, 0.1, 0.3], target: [0, 0.03, 0] },
  options: [
    { id: "frame", label: "Оправа", type: "swatch", values: FRAMES },
    { id: "lens", label: "Линзы", type: "swatch", values: LENSES.map((l) => ({ ...l, css: l.irid ? `linear-gradient(135deg,${l.tint},#7a5fb0 45%,#3d8f8a 75%,${l.tint})` : l.tint })) },
    { id: "polar", label: "Поляризация", type: "pill", values: [{ id: "no", label: "Нет" }, { id: "yes", label: "Поляризация", price: 2900 }] },
    { id: "rx", label: "Диоптрии", type: "pill", values: [{ id: "no", label: "Без диоптрий" }, { id: "yes", label: "С диоптриями", price: 6500 }] },
  ],
  hotspots: [
    { at: [0.25, 0.6, 0.95], title: "Линзы UV400", text: "Блокируют 100% ультрафиолета, многослойное напыление." },
    { at: [0.95, 0.6, 0.4], title: "Пружинные шарниры", text: "Дужки не разбалтываются, подходят под широкое лицо." },
  ],

  async load() {
    const gltf = await loadGLTF("/assets/khr/SunglassesKhronos.glb");
    const s = gltf.scene;
    this._frame = meshesWithMaterial(s, (n) => /temples|earhooks|frame|nose/i.test(n) && !/lens/i.test(n));
    this._lens = meshesWithMaterial(s, (n) => /lens/i.test(n));
    for (const m of this._frame) m.material = new THREE.MeshPhysicalMaterial({ color: "#1b1b1d", roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    for (const m of this._lens) {
      const o = m.material;
      const p = o.isMeshPhysicalMaterial ? o.clone() : new THREE.MeshPhysicalMaterial();
      p.transmission = 0.55; p.roughness = 0.02; p.metalness = 0.1; p.thickness = 0.002; p.ior = 1.6;
      p.iridescenceIOR = 1.8; p.iridescenceThicknessMinimum = 180; p.iridescenceThicknessMaximum = 520;
      m.material = p;
    }
    const g = new THREE.Group(); g.add(s);
    return fitToGround(g, { width: 0.145 });
  },
  async apply(s) {
    const f = FRAMES.find((x) => x.id === s.frame), l = LENSES.find((x) => x.id === s.lens);
    for (const m of this._frame) {
      const mt = m.material;
      tweenColor(mt.color, f.hex);
      mt.roughness = f.rough; mt.metalness = f.metal ? 1 : 0;
      mt.transmission = f.glass ? 0.85 : 0; mt.thickness = 0.004;
    }
    for (const m of this._lens) {
      tweenColor(m.material.color, l.tint);
      tweenValue(m.material, "iridescence", l.irid, 400);
      m.material.metalness = s.lens === "blue" ? 0.5 : 0.1;
    }
  },
};
