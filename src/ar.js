// AR: экспортируем текущую сборку в GLB (Android / WebXR) и USDZ (iPhone Quick Look) и показываем в <model-viewer>.
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { USDZExporter } from "three/addons/exporters/USDZExporter.js";

let mvLoaded = null;
const urls = [];

export async function openAR(obj, product, modal, body, toast) {
  if (!obj) return;
  body.innerHTML = `<h2>Посмотреть у себя</h2><p>Готовим 3D-модель вашей сборки…</p>`;
  modal.classList.remove("hidden");
  try {
    // готовая сборка model-viewer со своим three внутри (npm-пакет конфликтует по версии three)
    mvLoaded ??= customElements.get("model-viewer") ? Promise.resolve() : new Promise((res, rej) => {
      const sc = document.createElement("script"); sc.type = "module";
      sc.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
      sc.onload = res; sc.onerror = () => rej(new Error("нет сети для model-viewer")); document.head.append(sc);
    });
    const [glb, usdz] = await Promise.all([
      new GLTFExporter().parseAsync(obj, { binary: true }),
      new USDZExporter().parseAsync(obj).catch(() => null),
    ]);
    await mvLoaded;
    urls.splice(0).forEach(URL.revokeObjectURL);
    const glbUrl = URL.createObjectURL(new Blob([glb], { type: "model/gltf-binary" }));
    const usdzUrl = usdz ? URL.createObjectURL(new Blob([usdz], { type: "model/vnd.usdz+zip" })) : "";
    urls.push(glbUrl, usdzUrl);
    const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    body.innerHTML = `
      <h2>Посмотреть у себя</h2>
      <model-viewer src="${glbUrl}" ${usdzUrl ? `ios-src="${usdzUrl}"` : ""} ar ar-modes="webxr scene-viewer quick-look"
        ar-scale="fixed" camera-controls auto-rotate shadow-intensity="1" environment-image="neutral" exposure="1"></model-viewer>
      <p>${mobile ? "Нажмите значок AR в углу модели и наведите камеру на пол или стол — " + product.kicker.toLowerCase() + " появится в натуральную величину." : "AR работает на телефоне: откройте эту страницу на смартфоне и нажмите «AR». Здесь можно покрутить экспортированную модель."}</p>
      <button class="primary" data-close>Готово</button>`;
  } catch (e) {
    console.error(e);
    body.innerHTML = `<h2>AR недоступен</h2><p>Не получилось подготовить модель: ${e.message}</p><button class="primary" data-close>Закрыть</button>`;
  }
}
