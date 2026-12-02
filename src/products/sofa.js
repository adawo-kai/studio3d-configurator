import * as THREE from "three";
import { loadGLTF, fitToGround, stripLights, setupVariants, findMaterial, setMetal } from "./util.js";

// Wayfair / Khronos «Glam Velvet Sofa»: настоящий бархат (sheen), 5 обивок вшиты в файл как варианты.
const FABRICS = [
  { id: "Champagne", label: "Шампань", hex: "#d6c3a2" },
  { id: "Pale Pink", label: "Пыльная роза", hex: "#e2b7b4" },
  { id: "Gray", label: "Серый", hex: "#8d8f93" },
  { id: "Navy", label: "Тёмно-синий", hex: "#26314d", price: 4000 },
  { id: "Black", label: "Чёрный", hex: "#1f1f22", price: 4000 },
];

export default {
  id: "sofa",
  tab: "Диван",
  kicker: "Бархатный диван · Glam",
  title: "Диван Glam Velvet",
  desc: "Бархат с ворсом, стёганая спинка, ножки из металла. Ткань переливается при повороте — как в жизни.",
  basePrice: 89900,
  camera: { pos: [1.6, 1.0, 2.6], target: [0, 0.4, 0] },
  options: [
    { id: "fabric", label: "Обивка · бархат", type: "swatch", values: FABRICS },
    { id: "legs", label: "Ножки", type: "pill", default: "brass", values: [
      { id: "brass", label: "Латунь" }, { id: "black", label: "Чёрный металл" }, { id: "chrome", label: "Хром", price: 2500 }] },
    { id: "delivery", label: "Доставка", type: "pill", values: [
      { id: "std", label: "До подъезда" }, { id: "lift", label: "С подъёмом", price: 1900 }, { id: "full", label: "Подъём + сборка", price: 3900 }] },
  ],
  hotspots: [
    { at: [0.5, 0.82, 0.62], title: "Бархат с ворсом", text: "Плотность 380 г/м², износостойкость 50 000 циклов Мартиндейла." },
    { at: [0.12, 0.05, 0.85], title: "Металлические ножки", text: "Сталь с покрытием — латунь, чёрный или хром." },
    { at: [0.5, 0.45, 0.95], title: "Сиденье", text: "Пружинный блок + ППУ высокой упругости, не продавливается." },
  ],

  async load() {
    const gltf = await loadGLTF("/assets/khr/GlamVelvetSofa.glb");
    stripLights(gltf.scene);
    this._v = setupVariants(gltf);
    this._legs = [findMaterial(gltf.scene, "GlamVelvetSofa_legs"), findMaterial(gltf.scene, "GlamVelvetSofa_feet")].filter(Boolean);
    const g = new THREE.Group(); g.add(gltf.scene);
    return fitToGround(g);
  },
  async apply(s) {
    await this._v.apply(s.fabric);
    for (const m of this._legs) setMetal(m, s.legs);
  },
};
