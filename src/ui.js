export const formatPrice = (n) => new Intl.NumberFormat("ru-RU").format(Math.round(n)) + " ₽";

const plus = (p) => (p ? `<small>${p > 0 ? "+" : "−"}${formatPrice(Math.abs(p))}</small>` : "");

export function buildOptions(root, product, state, onChange) {
  root.innerHTML = "";
  for (const o of product.options) {
    if (o.showIf && !o.showIf(state)) continue;
    const sec = document.createElement("section");
    sec.className = "opt";
    const cur = o.values?.find((v) => v.id === state[o.id]);
    sec.innerHTML = `<div class="opt-head"><h3>${o.label}</h3><span>${cur ? cur.label + (cur.price ? " · +" + formatPrice(cur.price) : "") : o.note ?? ""}</span></div>`;

    if (o.type === "swatch") {
      const w = document.createElement("div"); w.className = "swatches";
      for (const v of o.values) {
        const b = document.createElement("button");
        b.className = "sw" + (v.id === state[o.id] ? " active" : "");
        b.style.background = v.css ?? v.hex;
        b.title = v.label;
        b.onclick = () => onChange(o.id, v.id);
        w.append(b);
      }
      sec.append(w);
    } else if (o.type === "pill") {
      const w = document.createElement("div"); w.className = "pills";
      for (const v of o.values) {
        const b = document.createElement("button");
        b.className = "pill" + (v.id === state[o.id] ? " active" : "");
        b.innerHTML = v.label + plus(v.price);
        b.onclick = () => onChange(o.id, v.id);
        w.append(b);
      }
      sec.append(w);
    } else if (o.type === "text") {
      const i = document.createElement("input");
      i.className = "text-in"; i.maxLength = o.max ?? 16; i.placeholder = o.placeholder ?? "";
      i.value = state[o.id] ?? "";
      let t;
      i.oninput = () => { clearTimeout(t); t = setTimeout(() => onChange(o.id, i.value).then(() => {
        const n = root.querySelector(`[data-opt="${o.id}"]`); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length);
      }), 250); };
      i.dataset.opt = o.id;
      sec.append(i);
      if (o.price) sec.querySelector(".opt-head span").textContent = "+" + formatPrice(o.price);
    } else if (o.type === "upload") {
      const w = document.createElement("div"); w.className = "upload";
      w.innerHTML = `<label>${state[o.id] ? "Заменить логотип" : "Загрузить логотип (PNG/JPG)"}<input type="file" accept="image/*"></label>`;
      w.querySelector("input").onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader(); r.onload = () => onChange(o.id, r.result); r.readAsDataURL(f);
      };
      if (state[o.id]) {
        const x = document.createElement("button"); x.className = "pill"; x.textContent = "Убрать";
        x.onclick = () => onChange(o.id, ""); w.append(x);
      }
      sec.append(w);
      if (o.price) sec.querySelector(".opt-head span").textContent = "+" + formatPrice(o.price);
    }
    root.append(sec);
  }
}
