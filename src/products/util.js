import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// общий менеджер загрузки — для процентов на экране загрузки
export const loadingManager = new THREE.LoadingManager();
const gltfLoader = new GLTFLoader(loadingManager);
export const loadGLTF = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));

/** Масштабирует объект до нужной высоты/ширины (в метрах), ставит на пол, центрирует по X/Z. */
export function fitToGround(obj, { height, width } = {}) {
  obj.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const k = height ? height / size.y : width ? width / Math.max(size.x, size.z) : 1;
  obj.scale.multiplyScalar(k);
  obj.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
  return obj;
}

/** Убираем источники света, зашитые в glTF (KHR_lights_punctual), — у нас свой студийный свет. */
export function stripLights(root) {
  const lights = [];
  root.traverse((o) => { if (o.isLight) lights.push(o); });
  lights.forEach((l) => l.parent.remove(l));
}

/** Варианты материалов KHR_materials_variants: список имён + переключение. */
export function setupVariants(gltf) {
  const parser = gltf.parser, json = parser.json;
  const names = json.extensions?.KHR_materials_variants?.variants?.map((v) => v.name) ?? [];
  const items = [];
  gltf.scene.traverse((m) => {
    if (!m.isMesh) return;
    const a = parser.associations.get(m);
    const prim = a && json.meshes[a.meshes]?.primitives[a.primitives ?? 0];
    const map = prim?.extensions?.KHR_materials_variants?.mappings;
    if (map) items.push({ mesh: m, map, original: m.material });
  });
  return {
    names,
    async apply(name) {
      const vi = names.indexOf(name);
      await Promise.all(items.map(async ({ mesh, map, original }) => {
        const hit = map.find((x) => x.variants.includes(vi));
        mesh.material = hit ? await parser.getDependency("material", hit.material) : original;
        mesh.material.envMapIntensity = 1;
      }));
    },
  };
}

/** Плавная смена цвета материала. */
const tweens = new Set();
export function tweenColor(color, hex, ms = 350) {
  const from = color.clone(), to = new THREE.Color(hex), t0 = performance.now();
  for (const x of tweens) if (x.color === color) tweens.delete(x);
  tweens.add({ color, step(now) { const e = Math.min(1, (now - t0) / ms); color.lerpColors(from, to, 1 - Math.pow(1 - e, 3)); return e < 1; } });
}
export function tweenValue(obj, key, to, ms = 600) {
  const from = obj[key], t0 = performance.now();
  for (const x of tweens) if (x.obj === obj && x.key === key) tweens.delete(x);
  tweens.add({ obj, key, step(now) { const e = Math.min(1, (now - t0) / ms); obj[key] = from + (to - from) * (1 - Math.pow(1 - e, 3)); return e < 1; } });
}
(function loop(now) {
  for (const tw of tweens) if (!tw.step(now)) tweens.delete(tw);
  requestAnimationFrame(loop);
})(performance.now());

export const metals = {
  steel: { color: "#c9ccd1", roughness: 0.22 },
  gold: { color: "#f0c56b", roughness: 0.16 },
  rose: { color: "#eab29b", roughness: 0.18 },
  white: { color: "#e6e4df", roughness: 0.14 },
  platinum: { color: "#d4d6da", roughness: 0.1 },
  black: { color: "#2a2a2d", roughness: 0.35 },
  brass: { color: "#d2ad62", roughness: 0.28 },
  chrome: { color: "#eef0f3", roughness: 0.05 },
};
export function setMetal(mat, key) {
  const m = metals[key];
  tweenColor(mat.color, m.color);
  mat.roughness = m.roughness;
  mat.metalness = 1;
}

export function findMaterial(root, name) {
  let found = null;
  root.traverse((m) => { if (!found && m.isMesh && m.material?.name === name) found = m.material; });
  return found;
}
export function meshesWithMaterial(root, test) {
  const out = [];
  root.traverse((m) => { if (m.isMesh && test(m.material?.name ?? "", m)) out.push(m); });
  return out;
}
