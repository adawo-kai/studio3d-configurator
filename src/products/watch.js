import * as THREE from "three";
import { loadGLTF, fitToGround, setupVariants } from "./util.js";

// Khronos «Chronograph Watch»: настоящая модель хронографа, 4 исполнения вшиты как варианты.
// Фишка: стрелки идут по реальному времени.
export default {
  id: "watch",
  tab: "Часы",
  kicker: "Хронограф · спортивные",
  title: "Хронограф Commerce",
  desc: "Карбоновый ремешок, сапфировое стекло, хронограф. Стрелки показывают ваше текущее время.",
  basePrice: 34900,
  camera: { pos: [0.12, 0.16, 0.32], target: [0, 0.07, 0] },
  options: [
    { id: "variant", label: "Исполнение", type: "swatch", values: [
      { id: "Surgical White", label: "Surgical White", css: "linear-gradient(135deg,#f2f2f0 55%,#9aa0a6 55%)" },
      { id: "Midnight Gold", label: "Midnight Gold", css: "linear-gradient(135deg,#15171c 55%,#d9b35f 55%)", price: 6000 },
      { id: "Commerce Green", label: "Commerce Green", css: "linear-gradient(135deg,#1f5a3c 55%,#c9ccd1 55%)", price: 3000 },
      { id: "Khronos Red", label: "Khronos Red", css: "linear-gradient(135deg,#c2232c 55%,#222 55%)", price: 3000 }] },
    { id: "engrave", label: "Гравировка на крышке", type: "text", max: 20, placeholder: "Например: С днём рождения", price: 1500 },
    { id: "box", label: "Футляр", type: "pill", values: [{ id: "std", label: "Картонный" }, { id: "wood", label: "Деревянный", price: 2900 }] },
  ],
  hotspots: [
    { at: [0.5, 0.62, 0.95], title: "Сапфировое стекло", text: "Не царапается ключами и песком, антибликовое покрытие." },
    { at: [0.95, 0.55, 0.7], title: "Хронограф", text: "Секундомер с точностью 1/10 с — кнопки старт/стоп и сброс." },
    { at: [0.5, 0.05, 0.5], title: "Карбоновый ремешок", text: "Лёгкий, не впитывает пот, застёжка-бабочка." },
  ],

  async load() {
    const gltf = await loadGLTF("/assets/khr/ChronographWatch.glb");
    this._v = setupVariants(gltf);
    const s = gltf.scene;
    this._hands = { h: s.getObjectByName("Hand Hours"), m: s.getObjectByName("Hand Minutes"), s: s.getObjectByName("Hand Seconds") };
    for (const k in this._hands) if (this._hands[k]) this._hands[k].userData.q0 = this._hands[k].quaternion.clone();
    // ось вращения стрелок = направление, вдоль которого у стрелки почти нет толщины (нормаль циферблата)
    const hand = this._hands.m;
    const mesh = hand?.isMesh ? hand : hand?.getObjectByProperty("isMesh", true);
    if (mesh) {
      const bb = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position).getSize(new THREE.Vector3());
      this._axis = bb.x < bb.y && bb.x < bb.z ? new THREE.Vector3(1, 0, 0) : bb.y < bb.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    }
    const g = new THREE.Group(); g.add(s);
    return fitToGround(g, { height: 0.15 });
  },
  async apply(s) { await this._v.apply(s.variant); },
  tick() {
    if (!this._axis) return;
    const d = new Date();
    const sec = d.getSeconds() + d.getMilliseconds() / 1000, min = d.getMinutes() + sec / 60, hr = (d.getHours() % 12) + min / 60;
    const set = (o, frac) => { if (!o) return; o.quaternion.copy(o.userData.q0).multiply(new THREE.Quaternion().setFromAxisAngle(this._axis, -frac * Math.PI * 2)); };
    set(this._hands.s, sec / 60); set(this._hands.m, min / 60); set(this._hands.h, hr / 12);
  },
};
