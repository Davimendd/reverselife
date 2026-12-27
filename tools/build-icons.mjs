// Gera ../icon-set.js a partir de tools/icon-map.mjs + lucide-static (npm i lucide-static).
// Uso:  cd <projeto> && npm i --no-save lucide-static && node tools/build-icons.mjs
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
import { MAP, CUSTOM } from "./icon-map.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const lucide = path.resolve(process.argv[2] || path.join(here, "..", "node_modules", "lucide-static", "icons"));
const names = [...new Set(Object.values(MAP).map((v) => v[0]))].sort();
const inner = {};
const missing = [];
for (const n of names) {
  if (CUSTOM[n]) { inner[n] = CUSTOM[n]; continue; }
  const f = path.join(lucide, n + ".svg");
  if (!fs.existsSync(f)) { missing.push(n); continue; }
  const svg = fs.readFileSync(f, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const body = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
  inner[n] = body.replace(/\s*\n\s*/g, "").replace(/ \/>/g, "/>").trim();
}
if (missing.length) { console.error("ícones ausentes:", missing.join(", ")); process.exit(1); }
const emap = {};
for (const [emoji, [i, t, l]] of Object.entries(MAP)) emap[emoji] = { i, ...(t ? { t } : {}), l };
const out = `// ARQUIVO GERADO por tools/build-icons.mjs — não edite à mão (edite tools/icon-map.mjs).
// Ícones: Lucide (https://lucide.dev), licença ISC, © Lucide Contributors; ícones próprios desenhados para este projeto.
export const ICON_PATHS = ${JSON.stringify(inner, null, 1)};
export const EMOJI_MAP = ${JSON.stringify(emap, null, 1)};
`;
fs.writeFileSync(path.join(here, "..", "js", "ui", "icon-set.js"), out);
console.log(`icon-set.js: ${names.length} ícones, ${Object.keys(emap).length} emojis mapeados, ${(out.length / 1024).toFixed(1)} KB`);
