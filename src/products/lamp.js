import * as THREE from "three";
import { loadGLTF, fitToGround, stripLights, tweenValue } from "./util.js";

// Khronos «Stained Glass Lamp» — реальная лампа Тиффани: витраж с пропусканием света, эмиссия ламп.
// Фишка: свет включается по-настоящему — точечный источник внутри абажура + тёплое свечение витража, сцена темнеет.
const TEMPS = [
  { id: "2700", label: "Тёплый 2700K", hex: "#ffb46b" },
  { id: "3500", label: "Мягкий 3500K", hex: "#ffd3a0" },
  { id: "4500", label: "Нейтральный 4500K", hex: "#fff1de" },
];

export default {
  id: "lamp",
  tab: "Лампа",
  kicker: "Настольная лампа · Тиффани",
  title: "Лампа Тиффани",
  desc: "Витраж ручной сборки из цветного стекла, латунное основание. Включите свет — витраж загорится.",
  basePrice: 27900,
  camera: { pos: [0.55, 0.55, 1.05], target: [0, 0.3, 0] },
  options: [
    { id: "light", label: "Свет", type: "pill", default: "on", values: [{ id: "off", label: "Выключен" }, { id: "on", label: "Включён" }] },
    { id: "temp", label: "Лампочки", type: "pill", default: "2700", values: TEMPS, showIf: (s) => s.light === "on" },
    { id: "bulbs", label: "Комплект", type: "pill", values: [{ id: "none", label: "Без ламп" }, { id: "led", label: "LED E14 ×2", price: 900 }, { id: "smart", label: "Умные лампы ×2", price: 3400 }] },
  ],
  hotspots: [
    { at: [0.5, 0.82, 0.98], title: "Витраж", text: "Около 400 стёкол, спаянных медной лентой — техника Тиффани." },
    { at: [0.5, 0.1, 0.8], title: "Основание", text: "Литая бронза с патиной, вес 4,2 кг — лампа не опрокинется." },
  ],
  sceneDim: (s) => (s.light === "on" ? 0.35 : 1),

  async load() {
    const gltf = await loadGLTF("/assets/khr/StainedGlassLamp/StainedGlassLamp.gltf");
    stripLights(gltf.scene);
    const g = new THREE.Group(); g.add(gltf.scene);
    fitToGround(g, { height: 0.58 });
    this._emissive = [];
    gltf.scene.traverse((m) => {
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) if (mat.emissiveMap || mat.emissive?.getHex()) { mat.userData.e0 = mat.emissiveIntensity || 1; this._emissive.push(mat); }
    });
    const box = new THREE.Box3().setFromObject(g);
    this._light = new THREE.PointLight("#ffb46b", 0, 3, 2);
    this._light.position.set(0, box.max.y * 0.62, 0);
    this._light.castShadow = true;
    this._light.shadow.mapSize.set(1024, 1024);
    this._light.shadow.bias = -0.002;
    g.add(this._light);
    return g;
  },
  async apply(s) {
    const on = s.light === "on";
    const t = TEMPS.find((x) => x.id === s.temp) ?? TEMPS[0];
    this._light.color.set(t.hex);
    tweenValue(this._light, "intensity", on ? 1.6 : 0, 700);
    for (const m of this._emissive) tweenValue(m, "emissiveIntensity", on ? m.userData.e0 * 2.2 : 0, 700);
  },
};
