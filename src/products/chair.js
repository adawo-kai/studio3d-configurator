import * as THREE from "three";
import { loadGLTF, fitToGround, stripLights, setupVariants } from "./util.js";

// Wayfair / Khronos «Sheen Chair»: бархат Mystere, деревянный каркас.
export default {
  id: "chair",
  tab: "Кресло",
  kicker: "Кресло · бархат Mystere",
  title: "Кресло Mystere",
  desc: "Компактное кресло с бархатной обивкой и каркасом из массива. Два цвета ткани с подобранным деревом.",
  basePrice: 32900,
  camera: { pos: [1.1, 0.85, 1.6], target: [0, 0.35, 0] },
  options: [
    { id: "fabric", label: "Обивка", type: "swatch", values: [
      { id: "Mango Velvet", label: "Манго · дуб", css: "linear-gradient(135deg,#e39a3b 60%,#7a4a2a 60%)" },
      { id: "Peacock Velvet", label: "Павлин · чёрное дерево", css: "linear-gradient(135deg,#1f6b6e 60%,#1a1a1a 60%)", price: 3000 }] },
    { id: "pillow", label: "Декоративная подушка", type: "pill", values: [{ id: "no", label: "Без подушки" }, { id: "yes", label: "Добавить", price: 1900 }] },
    { id: "protect", label: "Защита ткани", type: "pill", values: [{ id: "no", label: "Нет" }, { id: "yes", label: "Пропитка от пятен", price: 2400 }] },
  ],
  hotspots: [
    { at: [0.5, 0.62, 0.75], title: "Бархат Mystere", text: "Мягкий ворс, отливает на свету. Можно чистить влажной губкой." },
    { at: [0.85, 0.06, 0.85], title: "Массив дерева", text: "Каркас из бука, тонировка под дуб или чёрное дерево." },
  ],

  async load() {
    const gltf = await loadGLTF("/assets/khr/SheenChair.glb");
    stripLights(gltf.scene);
    this._v = setupVariants(gltf);
    const g = new THREE.Group(); g.add(gltf.scene);
    fitToGround(g);
    // декоративная подушка: скруглённый куб с бархатом
    const geo = new THREE.BoxGeometry(0.36, 0.3, 0.1, 24, 24, 8);
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 - 0.55 * Math.pow(Math.max(Math.abs(v.x) / 0.18, Math.abs(v.y) / 0.15), 3);
      v.z *= Math.max(0.15, k);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    this._pillowMat = new THREE.MeshPhysicalMaterial({ color: "#efe7da", roughness: 0.9, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color("#ffffff") });
    this._pillow = new THREE.Mesh(geo, this._pillowMat);
    this._pillow.position.set(0, 0.5, -0.06);
    this._pillow.rotation.set(-0.28, 0.12, 0.05);
    g.add(this._pillow);
    return g;
  },
  async apply(s) {
    await this._v.apply(s.fabric);
    this._pillow.visible = s.pillow === "yes";
    this._pillowMat.color.set(s.fabric === "Mango Velvet" ? "#f1e6d3" : "#d9c7a6");
  },
};
