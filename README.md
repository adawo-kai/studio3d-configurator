<div align="center">

# Studio 3D — конфигуратор товаров

**Соберите товар в 3D прямо в браузере:** цвет, материал, опции, цена на лету, AR в комнате и ссылка на готовую сборку.

Three.js · Vite · glTF PBR · KHR_materials_variants · WebXR / Quick Look

![Диван Glam Velvet](docs/sofa.png)

</div>

---

## Что умеет

| | |
|---|---|
| 🛋 **Настоящие модели** | Сканы и PBR-модели уровня e-commerce: бархат с ворсом (sheen), витражное стекло, сапфировое стекло, металл. |
| 🎨 **Варианты материалов** | Обивки и исполнения зашиты прямо в glTF (`KHR_materials_variants`) и переключаются мгновенно. |
| ✦ **Подсказки на товаре** | Точки прямо на 3D-модели: нажали — открылась карточка с характеристикой. Прячутся, когда точка уходит за модель. |
| ↔ **Габариты** | Размерные линии по ширине, высоте и глубине в мм/см. |
| 🌅 **4 окружения** | Студия, фотостудия, гостиная и закат: HDR-освещение и размытый фон. |
| 💡 **Живой свет** | Лампа включается, витраж светится, сцена уходит в вечер; меняется цветовая температура. |
| ⌚ **Реальное время** | Стрелки часов идут по вашему текущему времени. |
| ✍️ **Персонализация** | Гравировка, надпись и свой логотип на кружке. Текст рисуется на модели. |
| ◎ **AR в комнате** | Модель экспортируется на лету в GLB/USDZ: Android — Scene Viewer, iPhone — Quick Look. |
| 🔗 **Ссылка на сборку** | Вся конфигурация хранится в URL, ей можно поделиться. Есть снимок PNG и оформление заказа. |

<p align="center">
  <img src="docs/lamp.png" width="49%" />
  <img src="docs/watch.png" width="49%" />
  <img src="docs/glasses.png" width="49%" />
  <img src="docs/ring.png" width="49%" />
</p>

## Товары

| Товар | Модель | Что настраивается |
|---|---|---|
| Диван Glam Velvet | Wayfair / Khronos | 5 бархатных обивок, ножки (латунь / чёрный / хром), доставка |
| Кресло Mystere | Wayfair / Khronos | 2 бархата с деревом, декоративная подушка, защита ткани |
| Лампа Тиффани | Khronos | свет вкл/выкл, 2700–4500K, комплект ламп |
| Хронограф | Khronos | 4 исполнения, гравировка, футляр |
| Очки Prism | Khronos | 5 оправ, 5 линз (хамелеон, зеркальные), поляризация, диоптрии |
| Кроссовки | Shopify / Khronos | 3 расцветки |
| Кольцо Solitaire | процедурное | металл, камень, карат, касты, размер, гравировка |
| Кружка | процедурная | цвет, внутри, надпись, свой логотип, объём |

## Запуск

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # статическая сборка в dist/
```

Бэкенд не нужен: сайт целиком статический, деплоится на Vercel, Netlify или GitHub Pages.

## Как добавить товар

1. Положите `.glb` в `public/assets/`.
2. Создайте `src/products/<id>.js`. В нём: `options` (swatch / pill / text / upload), `hotspots`, `load()` и `apply(state)`.
3. Добавьте товар в `src/products/index.js`.

Камера, тень, габариты и AR подстраиваются под модель автоматически.

<p align="center"><img src="docs/mobile.png" width="260" /></p>

## Лицензии ассетов

- **GlamVelvetSofa**: © 2021 Wayfair, CC BY 4.0 ([Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets)).
- **SheenChair**: Wayfair, CC0.
- **ChronographWatch**, **SunglassesKhronos**: Khronos Group, CC BY 4.0, с логотипами Khronos.
- **StainedGlassLamp**: Khronos glTF-Sample-Assets, CC BY 4.0.
- **MaterialsVariantsShoe**: © 2020 Shopify Inc., CC BY 4.0.
- **HDRI**: [Poly Haven](https://polyhaven.com), CC0 (studio_small_09, brown_photostudio_02, lythwood_lounge, venice_sunset).

Код — MIT.
