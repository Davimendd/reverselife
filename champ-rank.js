const PRIZE = [100, 75, 50, 30, 30, 30, 30];
const COMPS = [["ctf", "Bandeira"], ["prova", "Campeões"], ["chale", "Chalés"]];
export function rankHtml(rank, { nm, face, mine, medals }){
  if (!rank.length) return `<section class="rk"><h4>Ranking do acampamento</h4><p class="rk-empty">O mural está em branco. Encerrem uma competição para gravar os primeiros nomes.</p></section>`;
  const top = rank[0].sum || 1;
  // empates dividem a mesma posição na tela
  const place = (r) => rank.findIndex((x) => x.sum === r.sum) + 1;
  const podium = [1, 0, 2].filter((i) => rank[i]).map((i) => `<li class="s${i + 1}">${i ? "" : `<i class="rk-crown">👑</i>`}<div class="rk-face">${face(rank[i].id)}</div><span>${nm(rank[i].id)}</span><div class="rk-step"><b>${place(rank[i])}º</b><strong>${rank[i].sum}</strong><small>pontos</small></div></li>`).join("");
  const rows = rank.map((r) => {
    const p = place(r), won = medals(r.id);
    const bar = COMPS.map(([k]) => (r[k] > 0 ? `<i class="${k}" style="width:${(r[k] / top) * 100}%"></i>` : "")).join("");
    return `<li class="${mine(r.id) ? "me" : ""} p${p}"><b class="rk-pos">${p}º</b><div class="rk-face">${face(r.id)}</div><div class="rk-info"><span>${nm(r.id)}${mine(r.id) ? " <em>você</em>" : ""}</span><div class="rk-bar">${bar}</div><small>${COMPS.map(([k, n]) => `<u class="${k}">${n} ${r[k] || 0}</u>`).join("")}</small></div><div class="rk-total"><strong>${r.sum}</strong><small>${p === 1 ? "líder" : `${r.sum - rank[0].sum} pts`}</small><small>🪙 ${PRIZE[p - 1] || 15}${won ? ` · 🎖️ ${won}` : ""}</small></div></li>`;
  }).join("");
  return `<section class="rk"><h4>Ranking do acampamento</h4><ol class="rk-podium">${podium}</ol><ol class="rk-list">${rows}</ol><p class="rk-note">As dracmas mostram o prêmio se a premiação fosse feita agora. Medalhas contam as já conquistadas.</p></section>`;
}
