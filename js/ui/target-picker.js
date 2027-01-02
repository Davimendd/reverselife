// Seletor de alvos: cards, abas "Ameaças" / "Fichas" e resumo dos escolhidos.
import { maxDamageOf } from "../base/rules.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const isThreat = (c) => !!c.isMonster && !c.summon;   // invocados são aliados: ficam junto das fichas

function card(c, { name, meId, preSelf, narrator, uid, barred }){
  const me = c.id === meId, max = maxDamageOf(c);
  const hp = Math.max(0, max - (c.damage || 0)), pct = Math.round((hp / max) * 100);
  const dead = hp <= 0, no = !!barred?.has(c.id);
  const state = dead ? "caído" : pct > 66 ? "firme" : pct > 33 ? "ferido" : "por um fio";
  // jogadores não veem os pontos de vida dos monstros, só a barra (como no card do bestiário)
  const hpText = c.isMonster && !narrator && !(uid && c.summon?.ownerUid === uid) ? state : `${hp}/${max}`;
  const sub = [me ? "você" : "", c.summon ? "invocado" : "", isThreat(c) ? (c.kind || "Monstro") : "", isThreat(c) && narrator && !c.revealed ? "🙈 oculto" : "", no ? "🚫 alvo do último ataque" : ""].filter(Boolean).join(" · ");
  const avatar = c.isMonster ? esc(c.ico || "👹") : esc(String(c.fullName || "?").trim().charAt(0).toUpperCase());
  return `<label class="pz-pick ${isThreat(c) ? "threat" : ""} ${dead ? "dead" : ""} ${no ? "barred" : ""}">
    <input type="checkbox" data-pick="${name}" value="${esc(c.id)}" data-label="${esc(c.fullName)}" ${me && preSelf ? "checked" : ""} ${dead || no ? "disabled" : ""}>
    <span class="tp-avatar" aria-hidden="true">${avatar}</span>
    <span class="tp-main"><b>${esc(c.fullName)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}<span class="tp-bar ${pct > 66 ? "" : pct > 33 ? "mid" : "low"}"><i style="width:${pct}%"></i></span></span>
    <span class="tp-hp">${hpText}</span>
    <span class="tp-check" aria-hidden="true">✓</span>
  </label>`;
}

export function targetPickerHtml({ name, label, max, list, meId, preSelf = false, narrator = false, uid = null, threatsFirst = false, barred = null }){
  // você e os caídos vão para o fim de cada aba
  const rank = (c) => (((c.damage || 0) >= maxDamageOf(c)) ? 2 : (c.id === meId && !preSelf ? 1 : 0));
  const sorted = [...list].sort((a, b) => rank(a) - rank(b));
  const groups = [
    { key: "threat", title: "👹 Ameaças", items: sorted.filter(isThreat) },
    { key: "sheet", title: "👤 Fichas", items: sorted.filter((c) => !isThreat(c)) },
  ].filter((g) => g.items.length);
  if (!threatsFirst) groups.reverse();
  const tabs = groups.length > 1 ? `<div class="tp-tabs">${groups.map((g, i) => `<button type="button" class="tp-tab ${g.key} ${i ? "" : "on"}" data-tp-tab="${g.key}" aria-pressed="${!i}">${g.title} <span>${g.items.length}</span><em data-tp-count hidden></em></button>`).join("")}</div>` : "";
  const panes = groups.map((g, i) => `<div class="tp-pane" data-tp-pane="${g.key}" ${i ? "hidden" : ""}>${g.items.map((c) => card(c, { name, meId, preSelf, narrator, uid, barred })).join("")}</div>`).join("");
  return `<div class="pz-picker">
    <span class="modal-label">${label} <small data-tp-total>(0/${max})</small></span>
    ${tabs}
    <div class="pz-pick-list" data-max="${max}" data-name="${name}">${panes || "<em>ninguém disponível</em>"}</div>
    <div class="tp-chosen" data-tp-chosen></div>
  </div>`;
}

export function wireTargetPickers(root){
  root.querySelectorAll(".pz-picker").forEach((picker) => {
    const list = picker.querySelector(".pz-pick-list");
    if (!list) return;
    const max = parseInt(list.dataset.max, 10);
    const boxes = [...list.querySelectorAll("input[type=checkbox]")];
    const sync = () => {
      const chosen = boxes.filter((b) => b.checked);
      boxes.forEach((b) => {
        const card = b.closest(".pz-pick");
        // com limite 1, clicar em outro troca a escolha em vez de travar
        const off = card.classList.contains("dead") || card.classList.contains("barred");
        b.disabled = off || (max > 1 && !b.checked && chosen.length >= max);
        card.classList.toggle("on", b.checked);
        card.classList.toggle("full", b.disabled && !off);
      });
      const total = picker.querySelector("[data-tp-total]");
      if (total) total.textContent = `(${chosen.length}/${max})`;
      picker.querySelectorAll("[data-tp-tab]").forEach((tab) => {
        const n = picker.querySelectorAll(`[data-tp-pane="${tab.dataset.tpTab}"] input:checked`).length;
        const badge = tab.querySelector("[data-tp-count]");
        badge.hidden = !n; badge.textContent = `✓${n}`;
      });
      const box = picker.querySelector("[data-tp-chosen]");
      if (box) box.innerHTML = chosen.map((b) => `<button type="button" class="tp-chip" data-tp-remove="${esc(b.value)}" title="remover">${esc(b.dataset.label)} ✕</button>`).join("");
    };
    list.addEventListener("change", (e) => {
      if (max === 1 && e.target.checked) boxes.forEach((b) => { if (b !== e.target) b.checked = false; });
      sync();
    });
    picker.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-tp-tab]");
      if (tab) {
        picker.querySelectorAll("[data-tp-tab]").forEach((t) => { const on = t === tab; t.classList.toggle("on", on); t.setAttribute("aria-pressed", on); });
        picker.querySelectorAll("[data-tp-pane]").forEach((p) => { p.hidden = p.dataset.tpPane !== tab.dataset.tpTab; });
        list.scrollTop = 0;
      }
      const chip = e.target.closest("[data-tp-remove]");
      if (chip) { const b = boxes.find((x) => x.value === chip.dataset.tpRemove); if (b) b.checked = false; sync(); }
    });
    sync();
  });
}
