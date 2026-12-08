// ============================================================
// REVERSE LIFE — emojis viram ícones SVG
// Os emojis mudam de desenho entre Android, iPhone e Windows. Este módulo troca, na tela, cada emoji
// conhecido (mapa em icon-set.js, gerado por tools/build-icons.mjs) por um ícone SVG próprio que usa a
// cor do texto (currentColor) e o tamanho da fonte (1.15em). Funciona para tudo o que o site desenha,
// inclusive conteúdo que aparece depois (um observador acompanha o DOM).
//   · não mexe em <option>, <textarea>, <input>, <title>, atributos (title/placeholder) nem em <svg>;
//   · textos de alert()/confirm() e o título da aba continuam com o emoji original (não aceitam SVG);
//   · ao copiar texto da tela, os ícones voltam a ser os emojis originais.
// Para desenhar ícones dentro de um <svg> (mapa da arena) use svgIconAt().
// ============================================================

import { ICON_PATHS, EMOJI_MAP } from "./icon-set.js";

const VS16 = /\uFE0F/g;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const keys = Object.keys(EMOJI_MAP).sort((a, b) => b.length - a.length);
const RE = new RegExp(`(?:${keys.map(esc).join("|")})\\uFE0F?`, "gu");
const SKIP = "svg, script, style, textarea, option, select, title, noscript, input, [data-no-ei], .ei";
const SVG_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';

const entryOf = (emoji) => EMOJI_MAP[emoji.replace(VS16, "")] || null;

// HTML do ícone (para usar em templates de JS): ico("🍖") ou ico("bow-arrow")
export function ico(emojiOrName, extraClass = "") {
  const e = entryOf(emojiOrName);
  const name = e ? e.i : emojiOrName;
  const paths = ICON_PATHS[name];
  if (!paths) return emojiOrName;
  const tone = e && e.t ? ` ei-${e.t}` : "";
  const label = e ? ` role="img" aria-label="${e.l}"` : ' aria-hidden="true"';
  return `<span class="ei${tone}${extraClass ? " " + extraClass : ""}"${label}${e ? ` data-e="${emojiOrName.replace(VS16, "")}"` : ""}><svg ${SVG_ATTRS}>${paths}</svg></span>`;
}

// ícone dentro de um <svg> maior (mapa): centrado em (cx, cy), com "size" unidades
export function svgIconAt(emoji, cx, cy, size = 12, cls = "", style = "") {
  const e = entryOf(emoji);
  const paths = e && ICON_PATHS[e.i];
  if (!paths) return "";
  return `<svg class="ei-s ${e.t ? `ei-${e.t}` : ""} ${cls}" ${style ? `style="${style}"` : ""} x="${(cx - size / 2).toFixed(1)}" y="${(cy - size / 2).toFixed(1)}" width="${size}" height="${size}" ${SVG_ATTRS}>${paths}</svg>`;
}
// ícone como imagem (url(data:...)) para usar em CSS: máscaras, marcas d'água
export function iconDataUri(emoji, color = "#fff") {
  const e = entryOf(emoji);
  const paths = e && ICON_PATHS[e.i];
  if (!paths) return "none";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
export const hasIcon = (emoji) => !!entryOf(emoji);
export const allMapped = () => keys.slice();

const protos = new Map();           // um molde por emoji: clonar é bem mais rápido que montar o HTML de novo
function makeSpan(doc, emoji) {
  const key = emoji.replace(VS16, "");
  let proto = protos.get(key);
  if (!proto || proto.ownerDocument !== doc) {
    const e = entryOf(emoji);
    proto = doc.createElement("span");
    proto.className = `ei${e.t ? ` ei-${e.t}` : ""}`;
    proto.setAttribute("role", "img");
    proto.setAttribute("aria-label", e.l);
    proto.setAttribute("data-e", key);
    proto.innerHTML = `<svg ${SVG_ATTRS}>${ICON_PATHS[e.i]}</svg>`;
    protos.set(key, proto);
  }
  return proto.cloneNode(true);
}

function replaceText(node) {
  const text = node.nodeValue;
  RE.lastIndex = 0;
  if (!RE.test(text)) return;
  RE.lastIndex = 0;
  const doc = node.ownerDocument, frag = doc.createDocumentFragment();
  let last = 0, m;
  while ((m = RE.exec(text))) {
    if (m.index > last) frag.appendChild(doc.createTextNode(text.slice(last, m.index)));
    frag.appendChild(makeSpan(doc, m[0]));
    last = m.index + m[0].length;
  }
  if (last < text.length) frag.appendChild(doc.createTextNode(text.slice(last)));
  node.parentNode.replaceChild(frag, node);
}

export function replaceEmojis(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (root.parentElement && !root.parentElement.closest(SKIP)) replaceText(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */, null);
  const found = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    RE.lastIndex = 0;
    if (RE.test(n.nodeValue) && n.parentElement && !n.parentElement.closest(SKIP)) found.push(n);
  }
  found.forEach(replaceText);
}

let started = false, obs = null;
export function initEmojiIcons(doc = document) {
  if (started) return;
  started = true;
  const body = doc.body;
  replaceEmojis(body);
  const view = doc.defaultView;
  if (view && view.MutationObserver) {
    obs = new view.MutationObserver((records) => {
      obs.disconnect();                                   // nossas próprias trocas não disparam de novo
      try {
        for (const r of records) {
          if (r.type === "characterData") replaceEmojis(r.target);
          else r.addedNodes.forEach((n) => replaceEmojis(n));
        }
      } catch (err) { console.warn("ícones:", err); }
      obs.observe(body, { childList: true, subtree: true, characterData: true });
    });
    obs.observe(body, { childList: true, subtree: true, characterData: true });
  }
  // copiar texto da tela devolve os emojis originais
  doc.addEventListener("copy", (ev) => {
    const sel = doc.getSelection && doc.getSelection();
    if (!sel || sel.isCollapsed || !ev.clipboardData) return;
    const box = doc.createElement("div");
    for (let i = 0; i < sel.rangeCount; i++) box.appendChild(sel.getRangeAt(i).cloneContents());
    if (!box.querySelector(".ei[data-e]")) return;
    box.querySelectorAll(".ei[data-e]").forEach((s) => s.replaceWith(doc.createTextNode(s.getAttribute("data-e"))));
    ev.clipboardData.setData("text/plain", box.textContent);
    ev.preventDefault();
  });
}
