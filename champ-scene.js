// Cenários da Prova dos Campeões e do Desafio dos Chalés (só visual).
import { HONORS } from "./champ-medals.js";
export const MAT_ATTR = { tabua: "intelecto", corda: "vigor", escudo: "carisma" };
export const attrLabel = (k) => HONORS.find((h) => h.attr === k)?.label || k;

const head = (kicker, text) => `<header><small>${kicker}</small><b>${text}</b></header>`;

export function sceneHtml(c, { face, nm, mine, spots, mat }){
  const list = Object.entries(c.p).sort((a, b) => b[1].pts - a[1].pts);
  const lead = list[0]?.[1].pts || 0;
  const card = ([id, p], extra = "") => `<li class="${mine(id) ? "me" : ""} ${p.pts && p.pts === lead ? "lead" : ""} ${p.down ? "down" : ""}"><div class="ar-face">${face(id)}</div><span>${nm(id)}</span><strong>${p.pts}<small> pts</small></strong>${extra}</li>`;
  const cards = (extra) => `<ul class="ar-cards">${list.map((e) => card(e, extra?.(e[1]))).join("")}</ul>`;

  if (c.type === "prova") {
    if (c.stage === 0) {
      const t = (d, n, pts) => `<div class="ar-butt d${d}"><i></i><b>${n}</b><small>teste ${d} · ${pts} pts</small></div>`;
      return `<div class="ar ar-range">${head("Campo de tiro", "Escolha o seu alvo")}<div class="ar-field">${t(10, "Perto", 5)}${t(15, "Médio", 10)}${t(18, "Longe", 13)}</div>${cards()}</div>`;
    }
    if (c.stage === 1) {
      const lanes = list.map(([id, p]) => { const pct = Math.min(100, p.pts / 60 * 100); return `<li class="${mine(id) ? "me" : ""}"><span>${nm(id)}</span><div class="ar-track"><em style="width:${pct}%"></em><u style="left:${pct}%">${face(id)}</u></div><strong>${p.pts}</strong></li>`; }).join("");
      return `<div class="ar ar-course">${head("Pista de obstáculos", "Corrida até a bandeira de chegada")}<div class="ar-marks"><span>🌿 Largada</span><span>🪵 Troncos</span><span>🔥 Fogo</span><span>🏁 Chegada</span></div><ol class="ar-lanes">${lanes}</ol></div>`;
    }
    const pips = (p) => `<div class="ar-hp" aria-label="fôlego ${p.hp}">${[0, 1, 2].map((i) => `<i class="${i < p.hp ? "on" : ""}"></i>`).join("")}</div><small>${p.down ? "na enfermaria" : `duelos ${p.duels || 0}/2`}</small>`;
    return `<div class="ar ar-duel">${head("Arena dos duelos", "Aço contra aço, sem sangue")}<div class="ar-swords" aria-hidden="true">⚔️</div>${cards(pips)}</div>`;
  }

  if (c.stage === 0) return `<div class="ar ar-oracle">${head("Caverna de Delfos", "O Oráculo propõe uma charada")}<div class="ar-orb" aria-hidden="true"><i></i><i></i><i></i>🔮</div><p>A fumaça verde sobe. Só o narrador conhece a resposta.</p>${cards()}</div>`;
  if (c.stage === 1) {
    const cell = (x) => { const yes = c.foundSpot === x, no = !yes && c.out?.includes(x); return `<span class="${yes ? "yes" : no ? "no" : ""}"><b>${yes ? "🏺" : no ? "✖" : "？"}</b><small>${x}</small></span>`; };
    const left = spots.length - new Set(c.out || []).size;
    return `<div class="ar ar-map">${head("Mapa do artefato", c.found ? "Artefato encontrado!" : `${left} locais ainda por vasculhar`)}<div class="ar-compass" aria-hidden="true">🧭</div><div class="ar-grid">${spots.map(cell).join("")}</div><p>Letra é a linha, número é a coluna.</p>${cards()}</div>`;
  }
  const need = list.length * 2, done = Math.min(need, c.cross), pct = need ? done / need * 100 : 0;
  const planks = Array.from({ length: need }, (_, i) => `<i class="${i < done ? "on" : ""}"></i>`).join("");
  const icons = { tabua: "🪵", corda: "🪢", escudo: "🛡️" };
  return `<div class="ar ar-river">${head("Desfiladeiro", done >= need ? "O grupo atravessou!" : `${done} de ${need} passos`)}<div class="ar-gorge"><div class="ar-bridge">${planks}</div><span style="left:${pct}%">🏃</span></div><ul class="ar-mats">${Object.entries(mat).map(([k, n]) => `<li class="${c.mat[k] ? "" : "out"}"><b>${icons[k]}</b><span>${n}</span><strong>×${c.mat[k]}</strong><small>testa ${attrLabel(MAT_ATTR[k])}</small></li>`).join("")}</ul>${cards()}</div>`;
}
