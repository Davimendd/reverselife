// aviso único da novidade dos níveis (aparece até a pessoa fechar; lembrado por conta neste aparelho)
import { SPECIAL_ITEMS, upgradeText, specialIcon, domIcon, domColor } from "./upgrades.js";
import { PERKS, LEVELS } from "../base/rules.js";

export function showLevelNews(uid){
  const key = `rl_news_dons_novos:${uid || "local"}`;
  try { if (localStorage.getItem(key)) return; } catch (e) { /* sem armazenamento: mostra mesmo assim */ }
  if (document.querySelector(".news-veil")) return;
  const veil = document.createElement("div");
  veil.className = "news-veil";
  const steps = [["Consiga um item especial", "Ele aparece raramente no Empório de Hermes, e o narrador também pode entregar."], ["Consuma no inventário", "Toque em “Consumir e subir de nível”. Para arma ou poder, escolha qual recebe a melhoria."], ["Escolha seu dom", "Na faixa de nível, no topo da ficha aberta, toque numa opção e depois em “Confirmar escolha”."]];
  const tabs = ["Como funciona", "Itens", "Dons", "Títulos"];
  veil.innerHTML = `<div class="news-box" role="dialog" aria-modal="true" aria-labelledby="newsTitle">
    <header><div class="news-sky" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 47) % 97}%;top:${(i * 29) % 88}%;--d:${(i % 7) / 3}s"></i>`).join("")}</div>
      <div class="news-emblem" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14 1L5 14h6l-2 9 10-14h-6z"/></svg></div>
      <h2 id="newsTitle">8 dons novos entre os níveis 21 e ${LEVELS.length}</h2>
      <p>Sua ficha sobe de nível, ganha um título e desperta um dom que você escolhe.</p></header>
    <div class="news-meander" aria-hidden="true"></div>
    <nav>${tabs.map((t, i) => `<button type="button" data-tab="${i}" aria-pressed="${!i}">${t}</button>`).join("")}</nav>
    <div class="news-body">
      <section data-page="0"><ol class="news-steps">${steps.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("")}</ol>
        <p class="news-note">O item é gasto e a melhoria é permanente. São ${LEVELS.length} níveis, cada um com um título e uma escolha de dom. Do 21 em diante, as escolhas trazem 8 dons novos, que dependem da situação do combate. Se sua ficha já tinha nível, as escolhas antigas esperam por você.</p></section>
      <section data-page="1" hidden><ul class="news-items">${SPECIAL_ITEMS.map((i) => `<li>${specialIcon(i.upgrade)}<b>${i.name}</b><span>${upgradeText(i.upgrade)}</span><small>${i.price} dracmas (base)</small></li>`).join("")}</ul></section>
      <section data-page="2" hidden><p class="news-note">Cada nível mostra dois dons. Você fica com um e o outro daquele nível se perde. Repetir um dom soma o efeito.</p>
        <ul class="news-perks">${Object.entries(PERKS).map(([k, p]) => `<li style="--d:${domColor(k)}">${domIcon(k)}<div><b>${p.n}${p.novo ? " <small>novo, níveis 21+</small>" : ""}</b><span>${p.d}</span></div></li>`).join("")}</ul></section>
      <section data-page="3" hidden><ol class="news-titles">${LEVELS.map((t, i) => `<li class="${i >= 20 ? "novo" : ""}"><span>${i + 1}</span>${t}${i >= 20 ? "<small>novo</small>" : ""}</li>`).join("")}</ol></section>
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
