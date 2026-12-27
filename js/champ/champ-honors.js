// Mural das 5 medalhas de honra de Quíron, visível para todos.
import { HONORS, honorBonusText, assignHonors, hasHonor } from "./champ-medals.js";

export function currentHonors(camp, who, rank){
  const sum = (id) => rank.find((r) => r.id === id)?.sum || 0;
  return assignHonors(camp.champBest, (id) => who(id) && !hasHonor(who(id)), sum);
}

export function honorsHtml(camp, rank, { who, nm, face, mine }){
  const live = currentHonors(camp, who, rank), last = camp.champHonors?.won || {};
  const open = Object.keys(live).length > 0;
  const cards = HONORS.map((h) => {
    const now = live[h.attr], old = !open && last[h.attr], e = now || old;
    const has = e && who(e.id);
    return `<li class="hn-${h.attr} ${has ? "" : "empty"} ${has && mine(e.id) ? "me" : ""}"><div class="hn-medal" aria-hidden="true">${h.icon}</div><h5>${h.title}</h5><small>maior teste de ${h.label}</small>${has ? `<div class="hn-face">${face(e.id)}</div><b>${nm(e.id)}${mine(e.id) ? " <em>você</em>" : ""}</b><strong>${e.v}</strong><span class="hn-tag">${now ? "vai receber" : "já recebeu"}</span>` : `<div class="hn-face">?</div><b>Sem dono</b><span class="hn-tag">ninguém testou</span>`}<p>${honorBonusText(h)} na ficha</p></li>`;
  }).join("");
  return `<section class="hn"><h4>Medalhas de Honra de Quíron</h4><p>${open ? "Quem lidera agora recebe na premiação. Um maior teste pode mudar tudo." : "O maior teste de cada atributo vale uma medalha."} Cada semideus só pode ter uma: quem já tem uma passa a vez ao próximo.</p><ul>${cards}</ul></section>`;
}

let shown = 0;
export function honorsSplash(camp, { who, nm, face }){
  const last = camp.champHonors;
  if (!last || shown === last.at || Date.now() - last.at > 10 * 60000) return;
  shown = last.at;
  const rows = HONORS.filter((h) => last.won?.[h.attr] && who(last.won[h.attr].id)).map((h) => `<li><i>${h.icon}</i><div class="hn-face">${face(last.won[h.attr].id)}</div><div><b>${nm(last.won[h.attr].id)}</b><small>${h.title} · ${honorBonusText(h)}</small></div></li>`).join("");
  if (!rows) return;
  const el = document.createElement("div");
  el.className = "hn-splash"; el.setAttribute("role", "dialog");
  el.innerHTML = `<div><h3>Quíron entrega as honras</h3><ul>${rows}</ul><button type="button">Fechar</button></div>`;
  el.querySelector("button").onclick = () => el.remove();
  document.body.append(el);
}
