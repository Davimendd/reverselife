import { PLACE_BONUS, honorOf, prizeFor } from "./champ-medals.js";
const COMPS = [["ctf", "Bandeira"], ["prova", "Campeões"], ["chale", "Chalés"]];
export function rankHtml(rank, { nm, face, mine, medals }){
  if (!rank.length) return `<section class="rk"><h4>Ranking do acampamento</h4><p class="rk-empty">O mural está em branco. Encerrem uma competição para gravar os primeiros nomes.</p></section>`;
  const top = rank[0].sum || 1;
  // empates dividem a mesma posição na tela
  const place = (r) => rank.findIndex((x) => x.sum === r.sum) + 1;
  const best = Object.fromEntries(COMPS.map(([k]) => [k, Math.max(0, ...rank.map((r) => r[k] || 0))]));
  const chips = (list) => list.map((m) => { const h = honorOf(m); return `<i title="${h ? h.title : ""}">${h ? h.icon : m.split(" ")[0]}</i>`; }).join("");
  const podium = [1, 0, 2].filter((i) => rank[i]).map((i) => { const r = rank[i], p = place(r); return `<li class="s${i + 1}">${i ? "" : `<span class="rk-crown">👑</span>`}<div class="rk-face">${face(r.id)}</div><span class="rk-name">${nm(r.id)}</span><div class="rk-step"><b>${p}º</b><strong>${r.sum}</strong><small>pontos</small></div><p class="rk-gift">🪙 ${prizeFor(p)}<small>${PLACE_BONUS[p - 1]?.text || ""}</small></p></li>`; }).join("");
  const rows = rank.map((r) => {
    const p = place(r), won = medals(r.id);
    const comps = COMPS.map(([k, n]) => `<div class="${k} ${best[k] && r[k] === best[k] ? "best" : ""}"><small>${n}</small><b>${r[k] || 0}</b></div>`).join("");
    return `<li class="${mine(r.id) ? "me" : ""} p${p}"><b class="rk-pos">${p}º</b><div class="rk-face">${face(r.id)}</div><div class="rk-info"><span>${nm(r.id)}${mine(r.id) ? " <em>você</em>" : ""}${won.length ? `<span class="rk-chips">${chips(won)}</span>` : ""}</span><div class="rk-bar"><i style="width:${(r.sum / top) * 100}%"></i></div></div><div class="rk-total"><strong>${r.sum}</strong><small>${p === 1 ? "líder" : `faltam ${rank[0].sum - r.sum}`}</small><small>🪙 ${prizeFor(p)}</small></div><div class="rk-comps">${comps}</div></li>`;
  }).join("");
  return `<section class="rk"><h4>Ranking do acampamento</h4><ol class="rk-podium">${podium}</ol><ul class="rk-prizes">${PLACE_BONUS.map((b, i) => `<li><b>${b.mark} ${i + 1}º</b>${b.text}</li>`).join("")}</ul><ol class="rk-list">${rows}</ol><p class="rk-note">★ marca o melhor de cada competição. As dracmas mostram o prêmio se a premiação fosse feita agora.</p></section>`;
}
