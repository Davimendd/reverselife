// ============================================================
// REVERSE LIFE — efeitos de tela e som ao usar poderes (sistema Percy Jackson)
// Cada deus tem o seu efeito. Ultimates e 20 naturais ocupam a tela inteira
// por cerca de um segundo, com título e som próprios.
// Respeita "movimento reduzido" do sistema e pode ser desligado pelo jogador.
// ============================================================

import { GOD_BY_ID } from "./olympus-data.js";
import { playGodSfx, playCritSfx } from "./sound.js";

const KEY = "rl_fx_off";
export const fxEnabled = () => localStorage.getItem(KEY) !== "1";
export const setFxEnabled = (on) => localStorage.setItem(KEY, on ? "0" : "1");
const reduced = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// partículas por deus: glifo e quantidade
const PARTICLES = {
  demeter: { g: "🍃", n: 16 }, hefesto: { g: "✦", n: 26 }, afrodite: { g: "💗", n: 16 },
  dionisio: { g: "●", n: 18 }, hipnos: { g: "z", n: 10 }, morfeu: { g: "✧", n: 14 }, circe: { g: "✦", n: 12 },
};
// Circe: cada feitiço tem os seus próprios símbolos (chave = id do poder)
const CIRCE_GLYPHS = {
  metamorfose_f: ["🐀", "🐸", "🐦‍⬛", "✦", "✦"],
  encantamento: ["✧", "◈", "❖", "✦"],
  grande_feitico: ["✦", "✧", "☾", "❂", "✺"],
};
// deuses cujo ultimate faz a tela tremer
const SHAKE = new Set(["zeus", "ares", "poseidon", "hefesto", "hades"]);

function particles(godId, big, fxId){
  const p = PARTICLES[godId];
  if (!p) return "";
  const set = godId === "circe" && CIRCE_GLYPHS[fxId];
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
  const dur = big || (crit && !g) ? 1400 : (crit ? 1100 : 950);
  const el = document.createElement("div");
  const fxKey = g && g.id === "circe" && CIRCE_GLYPHS[fxId] ? ` fx-${fxId}` : "";     // variação por feitiço (Circe)
  el.className = `pzfx kind-${big ? "ultimate" : "power"}${g ? ` pzfx-${g.id}` : ""}${fxKey}${crit ? " is-crit" : ""}`;
  el.style.setProperty("--god", g ? g.color : "#ffd24a");
  el.style.setProperty("--dur", `${dur}ms`);
  el.setAttribute("aria-hidden", "true");
  const lines = [];
  if (big && title) lines.push(`<small>ULTIMATE</small><b>${esc(title)}</b>`);
  if (crit) lines.push(`<em>★ 20 NATURAL ★</em>`);
  el.innerHTML = `
    <i class="l1"></i><i class="l2"></i><i class="l3"></i>
    ${crit ? `<i class="lc"></i>` : ""}
    ${g && g.id === "zeus" ? bolts(big) : ""}
    ${fxKey && fxId === "grande_feitico" ? runeCircle() : ""}
    ${g ? particles(g.id, big, fxId) : ""}
    ${lines.length ? `<div class="pzfx-title">${lines.join("")}</div>` : ""}`;
  document.body.appendChild(el);

  if (big && g && SHAKE.has(g.id) && !reduced()) {
    document.body.classList.add("pzfx-shake");
    setTimeout(() => document.body.classList.remove("pzfx-shake"), 650);
  }
  setTimeout(() => el.remove(), dur + 80);
}
