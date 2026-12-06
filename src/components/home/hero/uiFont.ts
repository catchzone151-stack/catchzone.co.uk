/**
 * The font the hero's canvas-drawn UI uses: the page's own family, read once
 * fonts are ready. Kept free of three.js so the page can call it before the
 * WebGL chunk loads.
 */
let fontFamily = "system-ui, sans-serif";

export function resolveUiFont() {
  if (typeof document === "undefined") return;
  const el = document.querySelector(".cz-home") ?? document.documentElement;
  const value = getComputedStyle(el).getPropertyValue("--font-sans").trim();
  if (value) fontFamily = value;
}

export function uiFontFamily() {
  return fontFamily;
}
