import * as THREE from "three";
import { loadGLTF, fitToGround } from "./util.js";

// Модель с расширением KHR_materials_variants: расцветки зашиты в сам файл, переключаем материалы примитивов.
export default {
  id: "shoe",
  tab: "Кроссовки",
  kicker: "Кроссовки",
  title: "Кеды в своей расцветке",
  desc: "Готовые расцветки из модели, размер и подарочная упаковка.",
  basePrice: 8900,
  camera: { pos: [0.42, 0.24, 0.5], target: [0, 0.07, 0], min: 0.25, max: 1.4 },
  hotspots: [
    { at: [0.5, 0.75, 0.6], title: "Дышащий трикотаж", text: "Верх из вязаного полиэстера — нога не потеет." },
    { at: [0.2, 0.08, 0.7], title: "Подошва", text: "Вспененный EVA: лёгкая и пружинит при каждом шаге." },
  ],
  options: [
    { id: "variant", label: "Расцветка", type: "swatch", values: [
      { id: "midnight", label: "Океан", css: "linear-gradient(135deg,#3f93c4 55%,#4a4a4e 55%)" },
      { id: "beach", label: "Пудра", css: "linear-gradient(135deg,#dcbcc0 55%,#4a4a4e 55%)" },
      { id: "street", label: "Графит + коралл", css: "linear-gradient(135deg,#46464a 55%,#f08a86 55%)", price: 1200 },
    ] },
    { id: "size", label: "Размер (EU)", type: "pill", default: "42", values: ["38", "39", "40", "41", "42", "43", "44", "45"].map((x) => ({ id: x, label: x })) },
    { id: "box", label: "Упаковка", type: "pill", values: [{ id: "std", label: "Стандартная" }, { id: "gift", label: "Подарочная", price: 900 }] },
  ],

  async load() {
    const gltf = await loadGLTF("/assets/shoe/MaterialsVariantsShoe.glb");
    const parser = gltf.parser, json = parser.json;
    this._variantNames = json.extensions?.KHR_materials_variants?.variants?.map((v) => v.name) ?? [];
    this._meshes = [];
    gltf.scene.traverse((m) => {
      if (!m.isMesh) return;
      const a = parser.associations.get(m);
      const prim = a && json.meshes[a.meshes]?.primitives[a.primitives ?? 0];
      const map = prim?.extensions?.KHR_materials_variants?.mappings;
      if (map) this._meshes.push({ mesh: m, map, original: m.material });
    });
    this._parser = parser;
    const holder = new THREE.Group();
    gltf.scene.rotation.y = -Math.PI / 2;
    holder.add(gltf.scene);
    return fitToGround(holder, { width: 0.3 });
  },

  async apply(s) {
    const vi = this._variantNames.indexOf(s.variant);
    for (const { mesh, map, original } of this._meshes) {
      const hit = map.find((m) => m.variants.includes(vi));
      mesh.material = hit ? await this._parser.getDependency("material", hit.material) : original;
    }
  },
};
