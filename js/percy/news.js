// Aviso do sistema de níveis (lembrado por conta neste aparelho).
import { SPECIAL_ITEMS, upgradeText, specialIcon, domIcon, domColor } from "./upgrades.js";
import { PERKS, LEVELS } from "../base/rules.js";

export function showLevelNews(uid, { force = false } = {}){
  const key = `rl_news_niveis_guiados_v2:${uid || "local"}`;
  try { if (!force && localStorage.getItem(key)) return; } catch (e) { /* sem armazenamento: mostra mesmo assim */ }
  if (document.querySelector(".news-veil")) return;
  const veil = document.createElement("div");
  veil.className = "news-veil";
  const steps = [
    ["Suba de nível", "Consiga um item especial no Empório de Hermes, onde ele aparece raramente, ou receba um do narrador. No inventário, toque em “Consumir e subir de nível” e confirme. Cada uso aumenta o nível da ficha em 1."],
    ["Receba um título", `Cada um dos ${LEVELS.length} níveis tem um título, de ${LEVELS[0]} a ${LEVELS[LEVELS.length - 1]}. Ele aparece no selo da ficha e muda conforme você sobe de nível.`],
    ["Escolha um dom", "Cada nível libera duas opções. Abra a ficha, vá à faixa de nível no topo, toque em um dom e confirme a escolha. Ela é permanente e a outra opção daquele nível se perde. Dons repetidos acumulam seus efeitos."],
    ["Aproveite os itens especiais", "Além de subir o nível, cada item concede uma melhoria permanente de atributo, vida, arma ou poder. Para armas e poderes, escolha qual será melhorado ao consumir o item. Consulte a aba Itens para ver os efeitos."]
  ];
  const tabs = ["Como funciona", "Itens", "Dons", "Títulos"];
  veil.innerHTML = `<div class="news-box" role="dialog" aria-modal="true" aria-labelledby="newsTitle">
    <header><div class="news-sky" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 47) % 97}%;top:${(i * 29) % 88}%;--d:${(i % 7) / 3}s"></i>`).join("")}</div>
      <div class="news-emblem" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14 1L5 14h6l-2 9 10-14h-6z"/></svg></div>
      <h2 id="newsTitle">Níveis, dons e títulos</h2>
      <p>Conheça a progressão da sua ficha e descubra como os itens especiais ajudam a evoluir.</p></header>
    <div class="news-meander" aria-hidden="true"></div>
    <nav>${tabs.map((t, i) => `<button type="button" data-tab="${i}" aria-pressed="${!i}">${t}</button>`).join("")}</nav>
    <div class="news-body">
      <section data-page="0"><ol class="news-steps">${steps.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("")}</ol>
        <p class="news-note">Se sua ficha já tinha nível, as escolhas pendentes continuam disponíveis na faixa de nível. O item é gasto ao ser consumido.</p></section>
      <section data-page="1" hidden><p class="news-note">Cada uso consome uma unidade e sobe a ficha em 1 nível. A melhoria indicada permanece com o personagem.</p><ul class="news-items">${SPECIAL_ITEMS.map((i) => `<li>${specialIcon(i.upgrade)}<b>${i.name}</b><span>${upgradeText(i.upgrade)}</span><small>${i.price} dracmas (base)</small></li>`).join("")}</ul></section>
      <section data-page="2" hidden><p class="news-note">Cada nível mostra dois dons. Você fica com um e o outro daquele nível se perde. Repetir um dom soma o efeito. A partir do nível 21, entram 8 dons novos, com efeitos ligados à situação do combate.</p>
        <ul class="news-perks">${Object.entries(PERKS).map(([k, p]) => `<li style="--d:${domColor(k)}">${domIcon(k)}<div><b>${p.n}${p.novo ? " <small>novo, níveis 21+</small>" : ""}</b><span>${p.d}</span></div></li>`).join("")}</ul></section>
      <section data-page="3" hidden><p class="news-note">Os títulos acompanham o nível da ficha. Antes do primeiro item especial, o título é Recém-chegado.</p><ol class="news-titles">${LEVELS.map((t, i) => `<li class="${i >= 20 ? "novo" : ""}"><span>${i + 1}</span>${t}${i >= 20 ? "<small>novo</small>" : ""}</li>`).join("")}</ol></section>
    </div>
    <button type="button" class="news-close">Entendi, fechar aviso</button></div>`;
  veil.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => {
    veil.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    veil.querySelectorAll("[data-page]").forEach((x) => { x.hidden = x.dataset.page !== b.dataset.tab; });
    veil.querySelector(".news-body").scrollTop = 0;
  }));
  const close = () => { try { localStorage.setItem(key, "1"); } catch (e) { /* ignora */ } document.removeEventListener("keydown", esc); veil.remove(); };
  const esc = (ev) => { if (ev.key === "Escape") close(); };
  veil.querySelector(".news-close").onclick = close;
  document.addEventListener("keydown", esc);
  document.body.appendChild(veil);
  veil.querySelector(".news-close").focus({ preventScroll: true });
}
