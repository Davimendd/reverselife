// ============================================================
// REVERSE LIFE — efeitos de tela e som ao usar poderes (sistema Percy Jackson)
// Cada deus tem o seu efeito. Ultimates e 20 naturais ocupam a tela inteira
// por cerca de um segundo, com título e som próprios.
// Respeita "movimento reduzido" do sistema e pode ser desligado pelo jogador.
// ============================================================

import { GOD_BY_ID } from "./olympus-data.js";
import { playGodSfx, playCritSfx } from "../base/sound.js";

const KEY = "rl_fx_off";
export const fxEnabled = () => localStorage.getItem(KEY) !== "1";
export const setFxEnabled = (on) => localStorage.setItem(KEY, on ? "0" : "1");
const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// partículas por deus: glifo e quantidade
const PARTICLES = {
  demeter: { g: "🍃", n: 16 }, hefesto: { g: "✦", n: 26 }, afrodite: { g: "💗", n: 16 },
  dionisio: { g: "●", n: 18 }, hipnos: { g: "z", n: 10 }, morfeu: { g: "✧", n: 14 }, circe: { g: "✦", n: 12 }, hades: { g: "💀", n: 8 }, iris: { g: "✦", n: 12 },
};
// Circe: cada feitiço tem os seus próprios símbolos (chave = id do poder)
const CIRCE_GLYPHS = {
  cajado_m: ["🐍", "✦", "◈"],
  grimorio_e: ["📜", "🌿", "✧"],
  frasco: ["🎭", "🧪", "🪞", "✦", "✧"],
  metamorfose_f: ["🐀", "🐸", "🐦‍⬛", "✦", "✦"],
  encantamento: ["✧", "◈", "❖", "✦"],
  grande_feitico: ["✦", "✧", "☾", "❂", "✺"],
};
// Hades: símbolos de cada poder
const HADES_GLYPHS = {
  maos: ["🦴", "🦴", "💀", "✦"],
  manto: ["●", "◐", "◍", "✦"],
  julgamento: ["💀", "⚖", "👻", "✦"],
  bidente: ["🩸", "✦", "✧"],
  elmo_trevas: ["◌", "◍", "✦"],
};
// Íris: símbolos de cada poder
const IRIS_GLYPHS = {
  refracao: ["✦", "✧", "◆", "❖"],
  correio: ["✉", "✦", "✧", "✉"],
  passagem: ["◇", "◈", "✧", "✦"],
  apoteose_arco: ["✦", "✧", "☀", "❂", "🌈"],
  arco_pris: ["✦", "➳", "✧"],
  espelho_c: ["◇", "◈", "✧"],
  pingente: ["✦", "✧", "◆"],
};
const AFRO_GLYPHS = { encanto: ["💘","✨"], coracao: ["💔","🥀"], fios: ["🩷","➰","✨"], euforia: ["💗","🌸","✨"], adaga_eros: ["🏹","💘"], rosa: ["🌹","🌸"], espelho_n: ["🪞","✨"] };
const ARES_GLYPHS = { furia: { g: "▲", n: 16 }, resist_g: { g: "⬢", n: 10 }, carnificina: { g: "✖", n: 24 }, lanca_d: { g: "➤", n: 9 }, elmo_c: { g: "⚔", n: 10 }, bracadeiras: { g: "✸", n: 14 } };
// Ares: uma cena desenhada para cada poder e presente
function aresScene(id){
  const defs = '<defs><linearGradient id="aresBz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3ad"/><stop offset=".4" stop-color="#b9752f"/><stop offset="1" stop-color="#3d1d0c"/></linearGradient></defs>';
  const art = {
    furia: '<path class="olho" d="M30 90L90 108 78 122 40 112ZM210 90L150 108 162 122 200 112Z"/><circle class="onda" cx="120" cy="110" r="50"/><circle class="onda d2" cx="120" cy="110" r="50"/>',
    resist_g: '<g class="selo"><path class="bronze" d="M120 35L185 60V115Q180 175 120 205 60 175 55 115V60Z"/><path class="risco" pathLength="1" d="M128 40L108 92 135 112 104 148 122 200"/></g><circle class="onda d2" cx="120" cy="120" r="70"/>',
    carnificina: '<path class="risco" pathLength="1" d="M45 25Q120 100 150 215"/><path class="risco d2" pathLength="1" d="M90 15Q165 95 190 205"/><path class="risco d3" pathLength="1" d="M15 55Q80 125 105 225"/><circle class="onda d3" cx="120" cy="120" r="80"/>',
    lanca_d: '<g class="voa"><path class="haste" d="M-60 180L150 75"/><path class="bronze" d="M140 62L215 42 166 101 158 80Z"/></g><circle class="onda d3" cx="200" cy="50" r="30"/>',
    elmo_c: '<g class="selo"><path class="bronze" d="M60 200V110Q60 55 120 55T180 110V200H145V130L120 110 95 130V200Z"/><path class="crista" d="M55 75Q70 5 150 15 200 30 195 100 165 45 55 75Z"/></g><circle class="onda" cx="120" cy="130" r="80"/><circle class="onda d2" cx="120" cy="130" r="80"/>',
    bracadeiras: '<g class="esq"><path class="bronze" d="M20 85H95L105 155H30Z"/></g><g class="dir"><path class="bronze" d="M220 85H145L135 155H210Z"/></g><path class="estouro" d="M120 45L134 100 190 80 148 120 195 165 134 142 120 200 106 142 45 165 92 120 50 80 106 100Z"/>',
  }[id];
  const brasas = Array.from({ length: 34 }, () => `<b style="left:${Math.random() * 100}%;--s:${3 + Math.random() * 7}px;--x:${Math.random() * 120 - 60}px;animation-delay:${Math.random() * .5}s"></b>`).join("");
  return art ? `<div class="ares-brasas">${brasas}</div><svg class="ares-cena" viewBox="0 0 240 240" aria-hidden="true">${defs}${art}</svg>` : "";
}
const FX_VARIANTS = { ares: ARES_GLYPHS, afrodite: AFRO_GLYPHS, circe: CIRCE_GLYPHS, hades: HADES_GLYPHS, iris: IRIS_GLYPHS };
// Íris: o arco-íris se desenha, as duas imagens se separam do corpo, a flecha risca a tela
const RAINBOW = ["#ff4d4d", "#ffa64d", "#ffe14d", "#59d96b", "#4db8ff", "#6a5cff", "#c05cff"];
function irisExtra(fxId){
  if (fxId === "apoteose_arco") return `<svg class="pzfx-arc" viewBox="0 0 200 110" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${RAINBOW.map((c, i) => `<path d="M ${12 + i * 5} 108 A ${88 - i * 5} ${88 - i * 5} 0 0 1 ${188 - i * 5} 108" stroke="${c}" style="--i:${i}"/>`).join("")}</svg>`;
  if (fxId === "passagem") return `<span class="pzfx-twin t1"></span><span class="pzfx-twin t2"></span><span class="pzfx-twin t0"></span>`;
  if (fxId === "correio") return `<svg class="pzfx-arc" viewBox="0 0 200 110" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${RAINBOW.map((c, i) => `<path d="M ${12 + i * 3} 108 A ${88 - i * 3} ${88 - i * 3} 0 0 1 ${188 - i * 3} 108" stroke="${c}" style="--i:${i}"/>`).join("")}</svg><span class="pzfx-letter">💌</span><svg class="corr-cracks" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true"><path class="line" d="M0 38 L34 52 46 44 71 70 66 92 94 118 150 200 122 300 128 318 104 346 108 400"/><path class="line" d="M300 96 L262 112 254 138 222 150 214 178 150 200 244 288 268 296 300 330"/></svg>`;
  if (fxId === "refracao") return `<span class="pzfx-beam" style="--r:-18deg"></span><span class="pzfx-beam" style="--r:0deg"></span><span class="pzfx-beam" style="--r:18deg"></span>`;
  return "";
}
// elementos extras de Hades: mãos de ossos subindo, rachadura e guerreiros espectrais
function hadesExtra(fxId){
  if (fxId === "maos") return [18, 50, 82].map((x, i) => `<span class="pzfx-hand" style="--x:${x}%;--d:${i * 0.12}s">✋</span>`).join("");
  if (fxId === "julgamento") return `<svg class="pzfx-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="50,100 47,86 54,74 46,60 53,48 49,36 55,24 50,10 52,0"/><polyline points="47,86 34,80 28,68"/><polyline points="53,48 68,42 76,30"/><polyline points="46,60 30,56 20,46"/></svg><span class="pzfx-ghost g1">🗡️</span><span class="pzfx-ghost g2">🔱</span>`;
  return "";
}
// Poseidon: uma cena de água própria para cada ação
function poseidonScene(id){
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const bolhas = (n) => many(n, () => `<span class="pos-b" style="left:${Math.random() * 100}%;--s:${5 + Math.random() * 18}px;--d:${(Math.random() * .4).toFixed(2)}s"></span>`);
  const onda = (i) => `<svg class="pos-wave" style="--i:${i}" viewBox="0 0 400 200" preserveAspectRatio="none"><path d="M0 90C50 20 110 10 150 55C130 45 112 55 112 72C150 120 230 130 300 80S380 60 400 75V200H0Z"/></svg>`;
  const aneis = (cls) => many(3, (i) => `<span class="${cls}" style="--d:${i * .12}s"></span>`);
  const cena = {
    "pressao-a": `<span class="pos-jato"></span>${aneis("pos-hit")}`,
    "pressao-b": `<span class="pos-orbe">${bolhas(9)}</span>`,
    "mares-a": `<span class="pos-vortice"></span>${bolhas(14)}`,
    "mares-b": `${aneis("pos-hit pos-puxa")}<span class="pos-vortice"></span>`,
    "cataclismo-a": many(3, onda) + bolhas(24),
    "tridente-b": `<span class="pos-coluna"></span>${bolhas(12)}`,
    "perola-a": `<span class="pos-perola"></span>${aneis("pos-hit")}`,
    "pressao-c": many(2, onda) + aneis("pos-hit"),
    "tridente-c": `<span class="pos-vortice"></span>${aneis("pos-hit pos-puxa")}`,
    "tridente-d": `<span class="pos-jato"></span><span class="pos-coluna"></span>`,
    "perola-c": `<span class="pos-orbe"></span>`,
    "manopla_abismo-a": `<span class="pos-orbe">${bolhas(6)}</span>`,
    "manopla_abismo-b": `<span class="pos-jato"></span>`,
    "manopla_abismo-c": `<span class="pos-jato"></span>${aneis("pos-hit pos-puxa")}`,
  }[id] || bolhas(12);
  return `<div class="pos-cena">${cena}</div>`;
}
// deuses cujo ultimate faz a tela tremer
const SHAKE = new Set(["zeus", "ares", "poseidon", "hefesto", "hades"]);

function hecateScene(id){
  const art = {
    grilhoes: '<path class="hk-draw chain" d="M0 20L200 180M200 20L0 180M0 100H200"/>',
    pacto: '<circle class="hk-draw" cx="100" cy="100" r="70"/><g class="hk-turn"><path class="hk-draw" d="M70 50h60L70 150h60z"/></g>',
    encruzilhada: '<path class="hk-draw" d="M100 200V105L25 20M100 105V5M100 105L175 20"/><circle class="hk-draw" cx="100" cy="105" r="42"/>',
    chave: '<g class="hk-turn"><path class="hk-draw" d="M100 40a22 22 0 1 0 .1 0M100 84v80h22M100 142h16"/></g>',
    lamparina: '<path class="hk-draw" d="M100 45q35 45 0 80q-35-35 0-80M70 135h60l-10 25H80z"/>',
    grimorio_h: '<path class="hk-draw" d="M100 70Q70 50 30 65v80q40-12 70 10q30-22 70-10V65q-40-15-70 5v85"/>',
  }[id] || "";
  return `<svg class="hk-scene" viewBox="0 0 200 200">${art}</svg><span class="hk-trio"><i>🌒</i><i>🌕</i><i>🌘</i></span>`;
}

function particles(godId, big, fxId){
  const p = PARTICLES[godId];
  if (!p) return "";
  const set = (FX_VARIANTS[godId] || {})[fxId];
  const n = Math.round(p.n * (big ? 1.6 : 1) * (set ? 1.5 : 1));
  return Array.from({ length: n }, () => {
    const x = Math.random() * 100, dx = (Math.random() - 0.5) * 24, s = 14 + Math.random() * 20;
    const d = Math.random() * 0.5, t = 0.8 + Math.random() * 0.6;
    const g = set ? set[Math.floor(Math.random() * set.length)] : p.g;
    return `<span class="pzfx-p" style="--x:${x}%;--dx:${dx}vw;--s:${s}px;--d:${d}s;--t:${t}s">${g}</span>`;
  }).join("");
}

// círculo rúnico da Circe (Grande Feitiço): dois anéis, hexagrama e runas girando
function runeCircle(){
  const RUNES = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ";
  const txt = Array.from(RUNES).map((c, i) => {
    const a = (i / RUNES.length) * Math.PI * 2, x = 50 + 41 * Math.cos(a), y = 50 + 41 * Math.sin(a);
    return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" transform="rotate(${(a * 180 / Math.PI + 90).toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})">${c}</text>`;
  }).join("");
  const tri = (off) => Array.from({ length: 3 }, (_, i) => {
    const a = off + (i / 3) * Math.PI * 2;
    return `${(50 + 31 * Math.cos(a)).toFixed(2)},${(50 + 31 * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return `<svg class="pzfx-rune" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="36"/><polygon points="${tri(-Math.PI / 2)}"/><polygon points="${tri(Math.PI / 2)}"/>${txt}</svg>`;
}

// cena própria de cada poder e presente de Zeus
function zeusScene(id){
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const svg = (body) => `<svg class="zfx zfx-${id}" viewBox="-50 -50 100 100" aria-hidden="true">${body}</svg>`;
  const zig = (a, len) => `<polyline pathLength="100" transform="rotate(${a})" points="0,0 ${len * .25},-4 ${len * .4},3 ${len * .65},-5 ${len * .75},2 ${len},0"/>`;
  const hex = (r) => `<polygon points="${many(6, (i) => `${r * Math.sin(i * Math.PI / 3)},${-r * Math.cos(i * Math.PI / 3)} `)}"/>`;
  const bolt = `<path class="fill" d="M4-24L-11 4h9l-6 20L13-6H3z"/>`;
  if (id === "descarga") return svg(many(9, (i) => zig(i * 40, 30 + (i % 3) * 8)));
  if (id === "correntes") return svg(many(5, (i) => `<circle pathLength="100" r="${10 + i * 8}" style="stroke-dasharray:60 40;--d:${i * .07}s"/>`));
  if (id === "ira") return svg(many(7, (i) => `<ellipse class="cloud" cx="${i * 17 - 51}" cy="${-42 + (i % 2) * 6}" rx="16" ry="9"/>`) + [60, 90, 120].map((a) => `<g transform="translate(0 -40)">${zig(a, 80)}</g>`).join(""));
  if (id === "egide_t") return svg(hex(34) + hex(27) + `<circle r="17"/>` + bolt);
  if (id === "asas_eolo") return svg([1, -1].map((s) => `<g transform="scale(${s} 1)">${many(5, (i) => `<path pathLength="100" d="M3 ${i * 5}Q${24 - i * 2} ${-26 + i * 8} ${46 - i * 6} ${-20 + i * 9}"/>`)}</g>`).join(""));
  return svg(`<circle pathLength="100" r="30"/><circle r="22" style="stroke-dasharray:4 5"/>` + many(4, (i) => `<path d="M0-44v16" transform="rotate(${i * 90})"/>`) + bolt);
}

// relâmpagos em zigue-zague (Zeus)
function bolts(big){
  const make = () => {
    let x = 15 + Math.random() * 70, pts = [`${x},0`];
    for (let y = 8; y <= 100; y += 8 + Math.random() * 6) { x += (Math.random() - 0.5) * 16; pts.push(`${Math.max(2, Math.min(98, x)).toFixed(1)},${y.toFixed(1)}`); }
    return `<polyline points="${pts.join(" ")}" pathLength="100" vector-effect="non-scaling-stroke"/>`;
  };
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: big ? 3 : 1 }, make).join("")}</svg>`;
}

// kind: "power" | "ultimate"; god: objeto do deus (ou null); crit: 20 natural; title: nome do poder
export function playFx({ god = null, kind = "power", crit = false, title = "", monster = false, fxId = "" } = {}){
  if (!fxEnabled()) return;
  const g = monster ? GOD_BY_ID.ares : (god && (GOD_BY_ID[god.id || god] || god));
  const big = kind === "ultimate";
  if (!g && !crit) return;

  // som
  if (g) playGodSfx(g.id, big);
  if (crit) setTimeout(playCritSfx, g ? (big ? 600 : 260) : 0);

  // visual
  const dur = g && g.id === "ares" ? (big ? 2200 : 1500) : big || (crit && !g) ? 1400 : (crit ? 1100 : 950);
  const el = document.createElement("div");
  const fxKey = g && ((FX_VARIANTS[g.id] || {})[fxId] || g.id === "zeus" && fxId) ? ` fx-${fxId}` : "";     // variação por poder (Circe, Hades)
  el.className = `pzfx kind-${big ? "ultimate" : "power"}${g ? ` pzfx-${g.id}` : ""}${fxKey}${crit ? " is-crit" : ""}`;
  el.style.setProperty("--god", g ? g.color : "#ffd24a");
  el.style.setProperty("--dur", `${dur}ms`);
  el.setAttribute("aria-hidden", "true");
  const lines = [];
  if (big && title) lines.push(`<small>ULTIMATE</small><b>${esc(title)}</b>`);
  else if (g && g.id === "ares" && title) lines.push(`<b>${esc(title)}</b>`);
  if (crit) lines.push(`<em>★ 20 NATURAL ★</em>`);
  el.innerHTML = `
    <i class="l1"></i><i class="l2"></i><i class="l3"></i>
    ${crit ? `<i class="lc"></i>` : ""}
    ${g && g.id === "zeus" ? (fxKey ? zeusScene(fxId) : "") + (!fxKey || big ? bolts(big) : "") : ""}
    ${fxKey && g.id === "circe" && fxId === "grande_feitico" ? runeCircle() : ""}
    ${g && g.id === "circe" ? `<span class="circe-sigil">${({ metamorfose_f: "🐖", encantamento: "🌀", grande_feitico: "🍷", cajado_m: "🐍", frasco: "🎭", grimorio_e: "📜" })[fxId] || "🧪"}</span>` : ""}
    ${fxKey && g.id === "ares" ? aresScene(fxId) : ""}
    ${fxKey && g.id === "hades" ? hadesExtra(fxId) : ""}
    ${fxKey && g.id === "iris" ? irisExtra(fxId) : ""}
    ${g && g.id === "hecate" ? hecateScene(fxId) + particles(g.id, big, fxId) : g && g.id === "poseidon" ? poseidonScene(fxId) : g ? particles(g.id, big, fxId) : ""}
    ${lines.length ? `<div class="pzfx-title">${lines.join("")}</div>` : ""}`;
  document.body.appendChild(el);

  if (big && g && SHAKE.has(g.id) && !reduced()) {
    document.body.classList.add("pzfx-shake");
    setTimeout(() => document.body.classList.remove("pzfx-shake"), 650);
  }
  setTimeout(() => el.remove(), dur + 80);
}
