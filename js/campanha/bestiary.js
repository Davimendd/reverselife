import { summonState } from "./combat.js";
// ============================================================
// REVERSE LIFE — bestiário (fichas de monstros do narrador)
// Seção própria da campanha (sistema Percy Jackson). Monstros usam a mesma mecânica das
// fichas: atacam com testes de atributo e dados de dano, sofrem dano, têm efeitos e couraça.
// O narrador controla tudo; os jogadores só veem monstros revelados e podem atacá-los.
// ============================================================

import { showConfirm, showAlert } from "../base/dialogs.js";
import { applyAura } from "../ui/fx-aura.js";
import { ATTRS, maxDamageOf } from "../base/rules.js";
import { combatOn, isHunger, fxChips, openAction, douseFire, esc, fmtMs } from "../percy/percy.js";
import { THREAT_TEMPLATES } from "../hunger/hunger-data.js";
import { MONSTER_TEMPLATES, TEMPLATE_BY_ID, TIERS, RESIST_TYPES, DAMAGE_TYPES } from "./bestiary-data.js";
import { explain, narration } from "./monster-lore.js";
import * as EN from "../percy/percy-engine.js";
import { isPercy } from "../percy/percy.js";
import { huntRulesHtml, announceDraws, lastDrawHtml } from "../percy/monster-target.js";
import { settleBounties, takeLoot, bountyRulesHtml, lootHtml } from "../percy/bounty.js";

let ctx = null;
const openPowers = new Set();   // mantém o painel aberto quando o card é redesenhado

// cards minimizados: preferência de quem está vendo, guardada neste aparelho
const MIN_KEY = "rl_mon_min";
const minimized = (() => { try { return new Set(JSON.parse(localStorage.getItem(MIN_KEY) || "[]")); } catch { return new Set(); } })();
function setMin(cards, on){
  cards.forEach((c) => {
    c.classList.toggle("is-min", on);
    const b = c.querySelector(".mon-min");
    b.textContent = on ? "▸" : "▾"; b.setAttribute("aria-expanded", !on);
    on ? minimized.add(c.dataset.mon) : minimized.delete(c.dataset.mon);
  });
  try { localStorage.setItem(MIN_KEY, JSON.stringify([...minimized])); } catch {}
}
const isTitan = (m) => m.tpl === "hyperion";

// foto reduzida no navegador e salva no próprio documento (sem Firebase Storage)
async function toPhoto(file){
  const img = await createImageBitmap(file);
  const k = Math.min(1, 720 / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.72);
}
function zoomPhoto(m){
  const d = document.createElement("dialog");
  d.className = "mon-zoom";
  d.innerHTML = `<img src="${esc(m.photoUrl)}" alt=""><b>${esc(m.fullName)}</b>`;
  d.onclick = () => d.close();
  d.onclose = () => d.remove();
  document.body.appendChild(d); d.showModal();
}
export function initBestiary(c){ ctx = c; }

const ATTR_OPTS = ATTRS.map((a) => `<option value="${a.key}">${a.label}</option>`).join("");
const MOD_KEYS = [["", "sem modificador"], ...ATTRS.map((a) => [a.key, a.label]), ["ataque", "ataques"], ["percepcao", "percepção"]];
const okDice = (s) => !s || /^\s*(\d*d\d+|\d+)(\s*\+\s*(\d*d\d+|\d+))*\s*$/i.test(s);
const hg = () => isHunger(ctx.campaign());
const templates = () => (hg() ? THREAT_TEMPLATES : MONSTER_TEMPLATES);
const tplById = (id) => templates().find((t) => t.id === id);
const visible = (m) => ctx.isNarrator() || !!m.revealed;
// convocados (guerreiros espectrais etc.): o dono usa o card, mesmo sem ser o narrador
const isOwner = (m) => !!(m.summon && ctx.uid && m.summon.ownerUid && m.summon.ownerUid === ctx.uid());

function statusWord(m){
  const max = maxDamageOf(m), p = (m.damage || 0) / max;
  if (p >= 1) return ["derrotado", "dead"];
  if (p >= 0.75) return ["quase morto", "crit"];
  if (p >= 0.5) return ["muito ferido", "bad"];
  if (p >= 0.25) return ["ferido", "hurt"];
  if (p > 0) return ["arranhado", "ok"];
  return ["ileso", "ok"];
}

const FIELDS = ["fullName", "kind", "ico", "attrs", "hpMax", "armor", "attacks", "tier", "color", "desc", "tactics", "actions", "resist", "regen", "regenStop", "enrage", "traits", "tpl", "v", "photoUrl", "photoY"];
const snapshot = (m) => JSON.parse(JSON.stringify(Object.fromEntries(FIELDS.filter((k) => m[k] !== undefined).map((k) => [k, m[k]]))));
const withIds = (attacks) => (attacks || []).map((a, i) => ({ ...a, id: a.id || `at_${Date.now().toString(36)}${i}` }));
const tplOf = (m) => (m.tpl && TEMPLATE_BY_ID[m.tpl]) || (!hg() && MONSTER_TEMPLATES.find((t) => t.fullName === m.fullName)) || null;
const outdated = (m) => { const t = !hg() && tplOf(m); return !!(t && t.v && (m.v || 0) < t.v); };
// troca os números pelos do modelo atual; nome, foto e dano sofrido ficam
const upgradePatch = (m, t) => ({ ...snapshot({ ...t, fullName: m.fullName, tpl: t.id, v: t.v, attacks: withIds(t.attacks) }), cds: {} });
const upgradable = (list) => list.filter((m) => !m.summon && outdated(m) && (m.damage || 0) < maxDamageOf(m));
const phaseThreshold = (m) => (m.enrage ? Math.ceil(maxDamageOf(m) * (1 - (m.enrage.at || 50) / 100)) : null);
const inPhase2 = (m) => { const t = phaseThreshold(m); return t != null && (m.damage || 0) >= t; };
const fmtMult = (n) => String(n).replace(".", ",");

function resistChips(m){
  const r = m.resist || {};
  const out = Object.keys(r).filter((k) => r[k] !== 1).map((k) => {
    const t = RESIST_TYPES.find((x) => x.k === k) || { ico: "✦", k };
    const v = r[k];
    const cls = v === 0 ? "imm" : v < 1 ? "res" : "vul";
    const txt = v === 0 ? "imune" : v < 1 ? "resiste" : `vulnerável ×${fmtMult(v)}`;
    return `<span class="mon-res ${cls}" title="${esc(t.k)}: dano ×${fmtMult(v)}">${t.ico} <b>${esc(t.k)}</b> ${txt}</span>`;
  });
  return out.length ? `<div class="mon-resists">${out.join("")}</div>` : "";
}

function attackBtn(m, a, locked, dead){
  const used = (m.cds || {})[EN.cdKey(`mon:${m.id}`, a.id)] === "u";
  const dt = DAMAGE_TYPES.find((d) => d.k === (a.dt || ""));
  const tags = [
    a.dmg ? esc(a.dmg) : (a.heal ? `cura ${esc(a.heal)}` : "efeito"),
    a.targets === 0 ? "em si" : (a.targets > 1 ? `${a.targets} alvos` : ""),
    a.dt ? esc(dt ? dt.l : a.dt) : "",
    a.pierce ? "ignora armadura" : "",
    a.once ? "1x" : "",
  ].filter(Boolean).join(" · ");
  return `<span class="mon-atk-wrap">
    <button type="button" class="pz-act mon-atk ${a.phase === 2 ? "is-p2" : ""} ${locked ? "is-locked" : ""} ${used ? "is-used" : ""}" data-mon-atk="${m.id}|${a.id}" ${dead || locked || used ? "disabled" : ""} title="${esc(a.fx && a.fx.l ? a.fx.l : a.name)}">
      <span class="mon-atk-n">${locked ? "🔒 " : ""}${esc(a.name)}</span><small>${locked ? `libera na Fase 2` : (used ? "usado neste combate" : tags)}</small>
    </button>${used ? `<button type="button" class="btn-mini mon-rearm" data-mon-rearm="${m.id}|${a.id}" title="liberar de novo">↺</button>` : ""}
  </span>`;
}

function cardHtml(m, narr, now){
  const max = maxDamageOf(m), dmg = m.damage || 0, hp = Math.max(0, max - dmg);
  const pct = Math.min(100, Math.round((dmg / max) * 100));
  const [word, cls] = statusWord(m);
  const dead = dmg >= max;
  const tier = TIERS[m.tier];
  const color = m.color || "#d81e1e";
  const p2 = !dead && inPhase2(m);
  const attrs = ATTRS.map((a) => `<span class="mon-attr"><small>${a.label.slice(0, 3).toUpperCase()}</small><b>${(m.attrs && m.attrs[a.key]) || 0}</b></span>`).join("");
  const atks = m.attacks || [];
  const own = narr || isOwner(m);
  const spent = m.summon && m.actsLeft === 0;
  const attacks = atks.map((a) => attackBtn(m, a, a.phase === 2 && !p2, dead || spent)).join("");
  const summonBar = m.summon ? `<div class="mon-summon"><span>${m.tpl === "coruja_atena" ? "🦉 companheira de" : "👻 invocado por"} <b>${esc(m.summon.ownerName || "?")}</b></span>${own ? `<span title="ataques restantes">⚔ <b>${m.actsLeft != null ? m.actsLeft : (m.summon.acts || 3)}</b> ataques</span>` : ""}<span title="some quando o tempo acabar">⏳ <em data-until="${m.summon.expiresAt}">${fmtMs(Math.max(0, m.summon.expiresAt - now))}</em></span>${isOwner(m) ? `<button type="button" class="btn-mini" data-mon-dismiss="${m.id}" title="dispensar o guerreiro">dispensar</button>` : ""}</div>` : "";
  const tick = m.enrage ? `<i class="mon-tick" style="left:${Math.max(2, Math.min(98, m.enrage.at || 50))}%" title="Fase 2 abaixo de ${m.enrage.at || 50}% de vida"></i>` : "";
  const stats = [
    m.armor ? `<span class="mon-chip armor" title="reduz cada golpe sofrido">🛡 couraça <b>-${m.armor}</b></span>` : "",
    m.actions > 1 ? `<span class="mon-chip act" title="quantas vezes age por rodada">⚡ <b>${m.actions}</b> ações/rodada</span>` : "",
    m.regen ? `<span class="mon-chip regen" title="recupera vida a cada nova rodada">💚 regenera <b>${m.regen}</b>/rodada</span>` : "",
    m.enrage ? `<span class="mon-chip p2 ${p2 ? "on" : ""}" title="${esc(m.enrage.l || "Fase 2")}">😈 Fase 2 ${p2 ? "ativa" : `abaixo de ${m.enrage.at || 50}%`}</span>` : "",
  ].join("");
  const traits = narr && (m.desc || m.tactics || (m.traits && m.traits.length)) ? `<details class="mon-lore"><summary>traços e tática</summary>
      ${m.desc ? `<p class="mon-desc">${esc(m.desc)}</p>` : ""}
      ${m.tactics ? `<p class="mon-tactics"><b>Tática:</b> ${esc(m.tactics)}</p>` : ""}
      ${(m.traits || []).length ? `<ul class="mon-traits">${m.traits.map((t) => `<li><b>${esc(t.n)}.</b> ${esc(t.d || "")}</li>`).join("")}</ul>` : ""}
    </details>` : "";
  return `<article class="mon-card ${isTitan(m) ? "is-titan" : ""} ${minimized.has(m.id) ? "is-min" : ""} ${m.summon ? "is-summon" : ""} ${dead ? "is-dead" : ""} ${m.revealed ? "" : "is-hidden"} ${p2 ? "is-enraged" : ""} tier-${m.tier || "none"}" data-mon="${m.id}" style="--mc:${esc(color)}">
    ${narr && tier ? `<span class="mon-tier" style="--tc:${tier.color}">${tier.label}</span>` : ""}
    <div class="mon-art ${m.photoUrl ? "has-photo" : ""}">
      ${m.photoUrl ? `<button type="button" class="mon-pic" data-mon-zoom="${m.id}" aria-label="Ampliar foto"><img src="${esc(m.photoUrl)}" alt="${esc(m.fullName)}" style="object-position:50% ${Number(m.photoY ?? 30)}%"></button>` : ""}
      <span class="mon-ico">${esc(m.ico || "👹")}</span>
      ${narr ? `<label class="mon-cam">📷 ${m.photoUrl ? "trocar" : "adicionar foto"}<input type="file" accept="image/*" data-mon-photo="${m.id}" hidden></label>` : ""}
      ${dead ? `<span class="mon-stamp">derrotado</span>` : ""}
    </div>
    <header>
      <button type="button" class="btn-mini mon-min" aria-label="Minimizar ou expandir ficha" aria-expanded="${!minimized.has(m.id)}">${minimized.has(m.id) ? "▸" : "▾"}</button>
      <div class="mon-title"><b class="mon-name">${esc(m.fullName)}</b><small>${esc(m.kind || "Monstro")}</small></div>
      ${narr ? `<button type="button" class="btn-mini mon-vis ${m.revealed ? "on" : ""}" data-mon-reveal="${m.id}" title="${m.revealed ? "esconder dos jogadores" : "revelar aos jogadores"}">${m.revealed ? "👁 revelado" : "🙈 oculto"}</button>` : ""}
    </header>
    ${p2 && !narr ? `<div class="mon-rage">😈 enfurecido!</div>` : ""}
    <div class="mon-hp ${cls}">
      <div class="mon-bar"><div class="mon-bar-fill" style="width:${100 - pct}%"></div>${narr ? tick : ""}</div>
      <span class="mon-hp-text">${own ? `vida <b>${hp}</b> / ${max}` : ""}${own ? " · " : ""}${word}</span>
    </div>
    ${narr ? `<div class="mon-attrs">${attrs}</div><div class="mon-stats">${stats}</div>${resistChips(m)}` : ""}
    ${outdated(m) && narr ? `<button type="button" class="mon-upgrade" data-mon-upgrade="${m.id}">⬆ há uma versão mais forte deste modelo — atualizar ficha</button>` : ""}
    ${isPercy(ctx.campaign()) && m.lastDraw?.picks ? lastDrawHtml(m.lastDraw) : ""}
    ${isPercy(ctx.campaign()) ? lootHtml(m, ctx.characters().filter((c) => ctx.isMine(c) && (c.damage || 0) < maxDamageOf(c))) : ""}
    ${fxChips(m, narr, now)}
    ${summonBar}
    ${own ? `<div class="mon-attacks">${attacks || `<em class="pz-hint">sem ataques cadastrados</em>`}</div>` : ""}
    ${narr && atks.length ? `<details class="mon-lore mon-powers" ${openPowers.has(m.id) ? "open" : ""}><summary>poderes e narrações</summary>${atks.map((a) => `<section><b>${esc(a.name)}</b><p>${esc(explain(a))}</p><blockquote>${esc(narration(m, a))}</blockquote></section>`).join("")}</details>` : ""}
    ${narr ? `${traits}
      <div class="mon-tools">
        <span class="mon-tools-label">vida</span>
        <button type="button" class="btn-mini" data-mon-dmg="${m.id}|10">-10</button>
        <button type="button" class="btn-mini" data-mon-dmg="${m.id}|5">-5</button>
        <button type="button" class="btn-mini" data-mon-dmg="${m.id}|-5">+5</button>
        <button type="button" class="btn-mini" data-mon-dmg="${m.id}|-10">+10</button>
        ${m.regen ? `<button type="button" class="btn-mini" data-mon-round="${m.id}" title="aplica a regeneração (suspensa se levou dano que cauteriza)">⏱ nova rodada</button>` : ""}
        <button type="button" class="btn-mini" data-mon-restore="${m.id}" title="vida cheia, sem efeitos e ataques liberados">↺ restaurar</button>
        <button type="button" class="btn-mini" data-mon-edit="${m.id}">✎</button>
        <button type="button" class="btn-mini" data-mon-dup="${m.id}" title="duplicar">⧉</button>
        <button type="button" class="btn-mini" data-mon-del="${m.id}" title="excluir">🗑️</button>
      </div>` : ""}
  </article>`;
}

// ---------- seção ----------
let lastAll = [];
// invocados moram na ficha de quem os chamou, não no bestiário
// retrato do Cão Negro de Hécate (desenho próprio)
const HOUND = `<svg class="hound" viewBox="0 0 100 100" aria-hidden="true"><circle class="moon" cx="50" cy="46" r="38"/><path class="fur" d="M22 8l17 24q11-6 22 0L78 8l4 34-8 8 5 10-11 4-6 22-12 10-12-10-6-22-11-4 5-10-8-8z"/><path class="eye" d="M32 46l13 5-10 4zM68 46l-13 5 10 4z"/><path class="nose" d="M43 74h14l-7 9z"/></svg>`;

export function mountSummons(card, ownerId){
  card.dataset.summonHost = ownerId;
  card.querySelector(":scope > .pz-summons")?.remove();
  const mine = lastAll.filter((m) => m.summon?.ownerId === ownerId && visible(m));
  if (!mine.length) return;
  const box = document.createElement("div");
  box.className = "pz-summons";
  box.innerHTML = `<h5>Suas criaturas</h5>${mine.map((m, i) => {
    const max = m.hpMax || 40, hp = Math.max(0, max - (m.damage || 0)), st = summonState(m);
    const can = ctx.isNarrator() || isOwner(m), off = !hp || m.actsLeft === 0;
    const dog = m.tpl === "cao_hecate", nth = mine.slice(0, i + 1).filter((x) => x.tpl === m.tpl).length;
    const acts = m.actsLeft ?? m.summon.acts ?? 3, total = m.summon.acts ?? 3;
    return `<div class="pz-pet ${off ? "off" : ""} ${dog ? "dog" : ""} ${st.ok ? "ready" : ""}" data-mon="${m.id}">
      ${dog ? HOUND : ""}
      <b>${dog ? "" : esc(m.ico || "")} ${esc(m.fullName)}${dog ? ` ${["I", "II", "III", "IV"][nth - 1] || nth}` : ""}</b><em>${esc(hp ? st.tag[1] : "caída")}</em>
      <span class="hpbar" role="img" aria-label="vida ${hp} de ${max}"><i style="width:${Math.round(hp / max * 100)}%"></i></span>
      <span>❤ ${hp}/${max} · <u title="ataques restantes">${"●".repeat(Math.max(0, acts))}${"○".repeat(Math.max(0, total - acts))}</u></span>
      ${can ? `<div>${(m.attacks || []).map((a) => attackBtn(m, a, false, off)).join("")}<button type="button" class="btn-mini" data-mon-dismiss="${m.id}">dispensar</button></div>` : ""}
    </div>`; }).join("")}`;
  card.appendChild(box);
  bind(box, lastAll);
}

export function renderBestiary(host, monsters){
  if (!host || !ctx) return;
  const camp = ctx.campaign();
  const narr = ctx.isNarrator();
  lastAll = monsters || [];
  document.querySelectorAll("[data-summon-host]").forEach((c) => mountSummons(c, c.dataset.summonHost));
  const list = (monsters || []).filter((m) => !m.summon && visible(m)).sort((a, b) => isTitan(b) - isTitan(a));
  if (!combatOn(camp) || (!narr && !list.length)) { host.hidden = true; host.innerHTML = ""; return; }
  host.hidden = false;
  const now = Date.now();
  if (isPercy(camp)) settleBounties(ctx, monsters);
  host.innerHTML = `
    <div class="panel-label campaigns-head bestiary-head">
      <span>${hg() ? "07" : "06"}</span>
      <h2>${hg() ? "ameaças" : "bestiário"}</h2>
      ${narr ? `<button class="roll-btn small-btn" data-mon-new><span class="roll-btn-text">${hg() ? "+ AMEAÇA" : "+ MONSTRO"}</span></button>` : ""}
    </div>
    <p class="bestiary-note">${narr ? (hg() ? "Seu espaço reservado: NPCs inimigos e bestantes ocultos só aparecem para você. Revele-os quando entrarem em cena. Atacam e são atacados com a mesma mecânica das fichas (D20 + atributos)." : "Seu espaço reservado: monstros ocultos só aparecem para você. Revele-os quando entrarem em cena. Atacam e são atacados com a mesma mecânica das fichas.") : (hg() ? "Ameaças reveladas pelo narrador. Escolha-as como alvo ao atacar com uma arma do inventário." : "Criaturas que o narrador revelou. Você pode escolhê-las como alvo ao atacar ou usar poderes.")}</p>
    ${isPercy(camp) ? `<details class="mt-rules"><summary>🎲 Quem os monstros atacam: indicações e sorteio</summary>${huntRulesHtml()}</details>${bountyRulesHtml()}` : ""}
    ${narr && upgradable(list).length ? `<div class="mon-bulk"><button type="button" class="btn-mini" data-mon-upgrade-all>⬆ reforçar todos os monstros (${upgradable(list).length})</button></div>` : ""}
    ${list.length > 1 ? `<div class="mon-bulk"><button type="button" class="btn-mini" data-min-all="1">▸ minimizar todas</button><button type="button" class="btn-mini" data-min-all="">▾ expandir todas</button></div>` : ""}
    <div class="bestiary-grid">${list.length ? list.map((m) => cardHtml(m, narr, now)).join("") : `<p class="empty-state">${hg() ? "nenhuma ameaça ainda. Use <b>+ AMEAÇA</b> e comece por um dos modelos." : "nenhum monstro no bestiário ainda. Use <b>+ MONSTRO</b> e comece por um dos modelos."}</p>`}</div>`;
  host.querySelectorAll("article.mon-card[data-mon]").forEach((c) => {
    const m = list.find((x) => x.id === c.dataset.mon);
    // jogadores veem as auras dos monstros revelados, assim como os chips de efeito
    if (m) applyAura(c, m, { dead: c.classList.contains("is-dead") });
  });
  if (isPercy(camp)) announceDraws(list, (id) => ctx.characters().some((c) => c.id === id && ctx.isMine(c)));
  bind(host, monsters);
}

function bind(host, monsters){
  const cid = ctx.campaign().id;
  const find = (id) => (monsters || []).find((m) => m.id === id);
  const mut = (id, fn) => ctx.api.mutateCharacter(cid, id, fn, "monster").catch((e) => console.error("bestiário:", e));

  host.querySelectorAll(".mon-min").forEach((b) => b.addEventListener("click", () => { const c = b.closest(".mon-card"); setMin([c], !c.classList.contains("is-min")); }));
  host.querySelectorAll("[data-min-all]").forEach((b) => b.addEventListener("click", () => setMin(host.querySelectorAll(".mon-card"), !!b.dataset.minAll)));
  host.querySelectorAll(".mon-powers").forEach((d) => d.addEventListener("toggle", () => { const id = d.closest("[data-mon]").dataset.mon; d.open ? openPowers.add(id) : openPowers.delete(id); }));
  const nb = host.querySelector("[data-mon-new]");
  if (nb) nb.addEventListener("click", () => openEditor(null));

  host.querySelectorAll("[data-mon-zoom]").forEach((b) => b.addEventListener("click", () => { const m = find(b.dataset.monZoom); if (m) zoomPhoto(m); }));
  host.querySelectorAll("[data-mon-photo]").forEach((i) => i.addEventListener("change", async () => {
    const file = i.files[0]; if (!file) return;
    try { await ctx.api.updateMonster(cid, i.dataset.monPhoto, { photoUrl: await toPhoto(file), photoY: 30 }); }
    catch (e) { console.error(e); showAlert("Não foi possível salvar essa foto. Tente uma imagem JPG ou PNG."); }
  }));
  host.querySelectorAll("[data-mon-atk]").forEach((b) => b.addEventListener("click", () => {
    const [id, atkId] = b.dataset.monAtk.split("|");
    const m = find(id);
    if (m) openAction(m, "mon", m.id, atkId);
  }));
  host.querySelectorAll("[data-mon-dismiss]").forEach((b) => b.addEventListener("click", async () => {
    const m = find(b.dataset.monDismiss); if (!m) return;
    await ctx.api.deleteMonster(cid, m.id).catch((e) => console.error(e));
    ctx.log("💨", `<b>${esc(m.ico || "")} ${esc(m.fullName)}</b> foi dispensado e voltou às sombras.`);
  }));
  host.querySelectorAll("[data-mon-reveal]").forEach((b) => b.addEventListener("click", () => {
    const m = find(b.dataset.monReveal);
    if (!m) return;
    mut(m.id, () => ({ revealed: !m.revealed }));
    if (!m.revealed) ctx.log("👹", `Um(a) <b>${esc(m.ico || "")} ${esc(m.fullName)}</b> surge diante do grupo!`);
  }));
  host.querySelectorAll("[data-mon-dmg]").forEach((b) => b.addEventListener("click", () => {
    const [id, d] = b.dataset.monDmg.split("|");
    const m = find(id); if (!m) return;
    const delta = parseInt(d, 10), max = maxDamageOf(m), before = m.damage || 0;
    mut(id, (data) => {
      const damage = Math.max(0, Math.min(max, (data.damage || 0) + delta));
      return { damage, ...((data.damage || 0) < max && damage >= max ? { fellAt: Date.now(), killer: "" } : {}) };
    });
    if (before < max && before + delta >= max) ctx.log("☠️", `<b>${esc(m.ico || "")} ${esc(m.fullName)}</b> foi derrotado!`);
  }));
  host.querySelectorAll("[data-mon-restore]").forEach((b) => b.addEventListener("click", () => mut(b.dataset.monRestore, () => ({ damage: 0, fx: [], cds: {}, hitBy: {}, drained: false, fellAt: 0, killer: "", lootPaid: false, loot: null, rewards: [], lastTargets: [], roundBase: {}, lastDraw: null }))));
  host.querySelectorAll("[data-loot-take]").forEach((b) => b.addEventListener("click", async () => {
    const [id, chId] = b.dataset.lootTake.split("|");
    b.disabled = true;
    try { if (!await takeLoot(ctx, id, chId)) showAlert("Alguém pegou esse item antes."); }
    catch (e) { console.error(e); b.disabled = false; showAlert("Não foi possível pegar o item. Confira a conexão e tente de novo."); }
  }));
  host.querySelectorAll("[data-mon-edit]").forEach((b) => b.addEventListener("click", () => openEditor(find(b.dataset.monEdit))));
  host.querySelectorAll("[data-mon-dup]").forEach((b) => b.addEventListener("click", async () => {
    const m = find(b.dataset.monDup); if (!m) return;
    const copy = { ...snapshot(m), fullName: `${m.fullName} (cópia)` };
    await ctx.api.createMonster(cid, copy).catch((e) => console.error(e));
  }));
  host.querySelectorAll("[data-mon-rearm]").forEach((b) => b.addEventListener("click", () => {
    const [id, atkId] = b.dataset.monRearm.split("|");
    mut(id, (d) => { const cds = { ...(d.cds || {}) }; delete cds[EN.cdKey(`mon:${id}`, atkId)]; return { cds }; });
  }));
  host.querySelectorAll("[data-mon-round]").forEach((b) => b.addEventListener("click", () => {
    const m = find(b.dataset.monRound); if (!m) return;
    let r = null;
    mut(m.id, (d) => { r = EN.monsterRound(d); return r.patch; }).then(() => {
      if (!r) return;
      if (r.blocked) ctx.log("🔥", `<b>${esc(m.ico || "")} ${esc(m.fullName)}</b> estava cauterizado(a) e <b>não regenerou</b> nesta rodada.`);
      else if (r.healed) ctx.log("💚", `<b>${esc(m.ico || "")} ${esc(m.fullName)}</b> regenerou suas feridas.`);
    });
  }));
  host.querySelectorAll("[data-mon-upgrade]").forEach((b) => b.addEventListener("click", async () => {
    const m = find(b.dataset.monUpgrade); const t = m && tplOf(m); if (!t) return;
    if (!await showConfirm(`Atualizar "${m.fullName}" para o modelo atual? Vida máxima, atributos, resistências, fase 2 e ataques serão substituídos (o dano sofrido é mantido).`)) return;
    await ctx.api.updateMonster(cid, m.id, upgradePatch(m, t)).catch((e) => console.error(e));
  }));
  host.querySelector("[data-mon-upgrade-all]")?.addEventListener("click", async () => {
    const old = upgradable((monsters || []).filter(visible));
    if (!await showConfirm(`Reforçar ${old.length} monstro(s) com o modelo atual? Vida, couraça, atributos e ataques serão substituídos, inclusive ajustes feitos à mão. Nome, foto e dano sofrido são mantidos; derrotados não mudam.`)) return;
    for (const m of old) await ctx.api.updateMonster(cid, m.id, upgradePatch(m, tplOf(m))).catch((e) => console.error(e));
  });
  host.querySelectorAll("[data-mon-del]").forEach((b) => b.addEventListener("click", async () => {
    const m = find(b.dataset.monDel); if (!m) return;
    if (!await showConfirm(`Excluir "${m.fullName}" ${hg() ? "das ameaças" : "do bestiário"}? Isso não pode ser desfeito.`)) return;
    await ctx.api.deleteMonster(cid, m.id).catch((e) => console.error(e));
  }));
  // efeitos ativos no monstro
  host.querySelectorAll("[data-fx-del]").forEach((b) => b.addEventListener("click", () => {
    const card = b.closest("[data-mon]");
    mut(card.dataset.mon, (d) => ({ fx: (d.fx || []).filter((f) => f.id !== b.dataset.fxDel) }));
  }));
  host.querySelectorAll("[data-fx-douse]").forEach((b) => b.addEventListener("click", () => {
    const m = find(b.closest("[data-mon]").dataset.mon); if (m) douseFire(m, b.dataset.fxDouse);
  }));
  host.querySelectorAll("[data-fx-act]").forEach((b) => b.addEventListener("click", () => {
    const card = b.closest("[data-mon]");
    mut(card.dataset.mon, (d) => ({ fx: (d.fx || []).map((f) => (f.id === b.dataset.fxAct ? { ...f, acts: (f.acts || 1) - 1 } : f)).filter((f) => !(f.acts != null && f.acts <= 0)) }));
  }));
}

// ---------- editor ----------
const DT_OPTS = (cur) => DAMAGE_TYPES.map((d) => `<option value="${d.k}" ${d.k === (cur || "") ? "selected" : ""}>${d.l}</option>`).join("");

function attackRow(a = {}){
  const fx = a.fx || {}, sf = a.selfFx || {};
  const modKey = fx.m ? Object.keys(fx.m)[0] : "";
  const sKey = sf.m ? Object.keys(sf.m)[0] : "";
  const modOpts = (cur) => MOD_KEYS.map(([k, l]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${l}</option>`).join("");
  return `<div class="mon-atk-row">
    <div class="mon-atk-top">
      <input type="text" class="modal-input" data-f="name" maxlength="40" placeholder="nome do ataque" value="${esc(a.name || "")}">
      <button type="button" class="btn-mini" data-rm title="remover ataque">✕</button>
    </div>
    <div class="mon-atk-grid">
      <label>teste<select class="modal-select" data-f="attr">${ATTR_OPTS.replace(`value="${a.attr || "forca"}"`, `value="${a.attr || "forca"}" selected`)}</select></label>
      <label>dano (ex.: 2d6)<input type="text" class="modal-input" data-f="dmg" maxlength="20" placeholder="vazio = só efeito" value="${esc(a.dmg || "")}"></label>
      <label>tipo de dano<select class="modal-select" data-f="dt">${DT_OPTS(a.dt)}</select></label>
      <label>alcance<select class="modal-select" data-f="range"><option value="melee" ${a.range !== "ranged" ? "selected" : ""}>corpo a corpo</option><option value="ranged" ${a.range === "ranged" ? "selected" : ""}>à distância</option></select></label>
      <label>alvos (0 = só em si)<input type="number" class="modal-input" data-f="targets" min="0" max="8" value="${a.targets === 0 ? 0 : (a.targets || 1)}"></label>
      <label>% sangramento<input type="number" class="modal-input" data-f="bleed" min="0" max="95" value="${a.bleed || 0}"></label>
      <label>defesa do alvo<select class="modal-select" data-f="rs"><option value="">padrão</option>${ATTR_OPTS.replace(`value="${a.rs || ""}"`, `value="${a.rs}" selected`)}</select></label>
      <label>cura em si (ex.: 3d10)<input type="text" class="modal-input" data-f="heal" maxlength="20" value="${esc(a.heal || "")}"></label>
    </div>
    <div class="mon-checks">
      <label><input type="checkbox" data-f="once" ${a.once ? "checked" : ""}> 1x por combate</label>
      <label><input type="checkbox" data-f="phase2" ${a.phase === 2 ? "checked" : ""}> só na Fase 2</label>
      <label><input type="checkbox" data-f="pierce" ${a.pierce ? "checked" : ""}> ignora couraça/armadura</label>
    </div>
    <div class="mon-atk-fx">
      <span class="modal-label">efeito em quem for atingido (opcional)</span>
      <input type="text" class="modal-input" data-f="fxl" maxlength="70" placeholder="ex.: Veneno (-2 Vigor)" value="${esc(fx.l || "")}">
      <div class="mon-atk-grid">
        <label>modificador<select class="modal-select" data-f="fxk">${modOpts(modKey)}</select></label>
        <label>valor<input type="number" class="modal-input" data-f="fxv" value="${modKey ? fx.m[modKey] : -2}"></label>
        <label>duração<select class="modal-select" data-f="fxd"><option value="min" ${!fx.acts ? "selected" : ""}>minutos</option><option value="acts" ${fx.acts ? "selected" : ""}>ações</option></select></label>
        <label>quantidade<input type="number" class="modal-input" data-f="fxn" min="1" value="${fx.acts || fx.min || 5}"></label>
        <label>dano ao fim<input type="number" class="modal-input" data-f="fxend" min="0" value="${(fx.end && fx.end.dmg) || 0}"></label>
      </div>
      <span class="modal-label">queimadura progressiva (para "Em chamas"; 0 = desligada)</span>
      <div class="mon-atk-grid">
        <label>1º tique<input type="number" class="modal-input" data-f="bd" min="0" value="${(fx.burn && fx.burn.d) || 0}"></label>
        <label>+ por tique<input type="number" class="modal-input" data-f="bg" min="0" value="${(fx.burn && fx.burn.g) || 0}"></label>
        <label>tique a cada (s)<input type="number" class="modal-input" data-f="be" min="5" value="${(fx.burn && fx.burn.every) || 30}"></label>
      </div>
      <label class="mon-inl"><input type="checkbox" data-f="fxblock" ${fx.blockAction ? "checked" : ""}> este efeito bloqueia a próxima ação</label>
    </div>
    <div class="mon-atk-fx">
      <span class="modal-label">efeito no próprio monstro (opcional)</span>
      <input type="text" class="modal-input" data-f="sfl" maxlength="70" placeholder="ex.: Escudo de ossos (-5 por golpe)" value="${esc(sf.l || "")}">
      <div class="mon-atk-grid">
        <label>modificador<select class="modal-select" data-f="sfk">${modOpts(sKey)}</select></label>
        <label>valor<input type="number" class="modal-input" data-f="sfv" value="${sKey ? sf.m[sKey] : 2}"></label>
        <label>redução por golpe<input type="number" class="modal-input" data-f="sfdr" min="0" value="${sf.dr || 0}"></label>
        <label>duração (min)<input type="number" class="modal-input" data-f="sfmin" min="1" value="${sf.min || 5}"></label>
      </div>
    </div>
  </div>`;
}

const traitRow = (t = {}) => `<div class="mon-trait-row">
  <input type="text" class="modal-input" data-t="n" maxlength="40" placeholder="traço" value="${esc(t.n || "")}">
  <input type="text" class="modal-input" data-t="d" maxlength="220" placeholder="o que ele faz" value="${esc(t.d || "")}">
  <button type="button" class="btn-mini" data-rm-trait title="remover">✕</button></div>`;

function openEditor(monster){
  const editing = !!monster;
  const base = monster || { fullName: "", kind: "", ico: "👹", tier: "", color: "#d81e1e", attrs: { forca: 3, agilidade: 3, vigor: 3, carisma: 1, intelecto: 1 }, hpMax: 120, armor: 2, attacks: [{ name: "Ataque", attr: "forca", dmg: "2d8", range: "melee", targets: 1 }] };
  let tplRef = monster ? { tpl: monster.tpl, v: monster.v } : {};
  let host = document.getElementById("monsterModal");
  if (!host) { host = document.createElement("div"); host.id = "monsterModal"; host.className = "modal-overlay hidden"; document.body.appendChild(host); host.addEventListener("click", (e) => { if (e.target === host) host.classList.add("hidden"); }); }
  host.innerHTML = `
    <div class="modal-card mon-editor">
      <div class="terminal-bar"><div class="terminal-dots"><span></span><span></span><span></span></div>
        <span class="terminal-title">/bin/${editing ? "editar" : "novo"}_monstro</span><button class="modal-close" data-mm-close aria-label="Fechar">✕</button></div>
      <div class="modal-body">
        ${editing ? "" : `<label class="modal-label">começar de um modelo</label>
        <select class="modal-select" data-mm-tpl><option value="">em branco</option>${templates().map((t) => `<option value="${t.id}">${t.ico} ${esc(t.fullName)} — ${esc(t.kind)}${t.tier ? ` · ${TIERS[t.tier].label}` : ""}</option>`).join("")}</select>`}
        <div class="mon-photo-edit">
          <div class="mon-photo-prev" data-mm-prev></div>
          <div class="mon-photo-ctl">
            <label class="btn-mini">📷 escolher foto<input type="file" accept="image/*" data-mm-file hidden></label>
            <button type="button" class="btn-mini" data-mm-nophoto>remover foto</button>
            <label>enquadramento vertical<input type="range" min="0" max="100" data-mm-y></label>
          </div>
        </div>
        <div class="mon-form" data-mm-form></div>
        <p class="modal-error" data-mm-err></p>
        <button class="roll-btn" data-mm-save><span class="roll-btn-text">${editing ? "SALVAR" : "ADICIONAR AO BESTIÁRIO"}</span></button>
      </div>
    </div>`;
  host.classList.remove("hidden");
  const q = (s) => host.querySelector(s);
  const fill = (d) => {
    const en = d.enrage || {}, em = en.m || {};
    const rs = d.resist || {};
    q("[data-mm-form]").innerHTML = `
      <div class="mon-top-grid">
        <label>ícone<input type="text" class="modal-input" data-m="ico" maxlength="4" value="${esc(d.ico || "👹")}"></label>
        <label class="wide">nome<input type="text" class="modal-input" data-m="fullName" maxlength="50" value="${esc(d.fullName || "")}"></label>
      </div>
      <label class="modal-label">tipo</label>
      <div class="modal-input-row"><span class="prompt">&gt;</span><input type="text" class="modal-input" data-m="kind" maxlength="50" placeholder="ex.: Besta do labirinto" value="${esc(d.kind || "")}"></div>
      <div class="mon-top-grid">
        <label>nível de ameaça<select class="modal-select" data-m="tier"><option value="">nenhum</option>${Object.entries(TIERS).map(([k, t]) => `<option value="${k}" ${k === d.tier ? "selected" : ""}>${t.label}</option>`).join("")}</select></label>
        <label>cor do monstro<input type="color" class="modal-input mon-color" data-m="color" value="${esc(d.color || "#d81e1e")}"></label>
      </div>
      <div class="mon-top-grid">
        <label>vida (pontos)<input type="number" class="modal-input" data-m="hpMax" min="1" value="${d.hpMax || 120}"></label>
        <label>couraça (reduz cada golpe)<input type="number" class="modal-input" data-m="armor" min="0" value="${d.armor || 0}"></label>
        <label>ações por rodada (lembrete)<input type="number" class="modal-input" data-m="actions" min="1" max="6" value="${d.actions || 1}"></label>
        <label>regeneração por rodada<input type="number" class="modal-input" data-m="regen" min="0" value="${d.regen || 0}"></label>
      </div>
      <span class="modal-label">dano que suspende a regeneração</span>
      <div class="mon-checks">${RESIST_TYPES.map((t) => `<label><input type="checkbox" data-stop="${t.k}" ${(d.regenStop || []).includes(t.k) ? "checked" : ""}> ${t.ico} ${esc(t.k)}</label>`).join("")}</div>
      <span class="modal-label">atributos (sem limite de pontos)</span>
      <div class="mon-attr-grid">${ATTRS.map((a) => `<label>${a.label}<input type="number" class="modal-input" data-attr="${a.key}" min="0" max="15" value="${(d.attrs && d.attrs[a.key]) ?? 1}"></label>`).join("")}</div>
      <span class="modal-label">resistências e fraquezas por tipo de dano</span>
      <div class="mon-res-grid">${RESIST_TYPES.map((t) => { const v = rs[t.k] == null ? 1 : rs[t.k]; const o = (val, l) => `<option value="${val}" ${val === v ? "selected" : ""}>${l}</option>`; return `<label>${t.ico} ${esc(t.k)}<select class="modal-select" data-res="${t.k}">${o(1, "normal")}${o(0, "imune")}${o(0.5, "resiste (×0,5)")}${o(1.5, "vulnerável (×1,5)")}${o(2, "muito vulnerável (×2)")}</select></label>`; }).join("")}</div>
      <div class="mon-p2-box">
        <label class="mon-inl"><input type="checkbox" data-en="on" ${d.enrage ? "checked" : ""}> 😈 Fase 2 automática (o monstro fica mais forte ao perder vida)</label>
        <div class="mon-atk-grid">
          <label>entra com vida abaixo de (%)<input type="number" class="modal-input" data-en="at" min="5" max="95" value="${en.at || 50}"></label>
          <label>nome da fase<input type="text" class="modal-input" data-en="l" maxlength="40" value="${esc(en.l || "Fúria")}"></label>
          <label>dado extra de dano<input type="text" class="modal-input" data-en="dmg" maxlength="12" placeholder="ex.: 1d6" value="${esc((en.dmgBonus && (en.dmgBonus.all || en.dmgBonus.melee)) || "")}"></label>
          <label>extra só corpo a corpo?<select class="modal-select" data-en="melee"><option value="all">todo dano</option><option value="melee" ${en.dmgBonus && en.dmgBonus.melee && !en.dmgBonus.all ? "selected" : ""}>só corpo a corpo</option></select></label>
        </div>
        <div class="mon-attr-grid six">${[...ATTRS.map((a) => [a.key, a.label]), ["ataque", "Ataques"]].map(([k, l]) => `<label>+${l}<input type="number" class="modal-input" data-enm="${k}" value="${em[k] || 0}"></label>`).join("")}</div>
      </div>
      <span class="modal-label">traços (lembretes narrativos)</span>
      <div data-mm-traits>${(d.traits || []).map(traitRow).join("")}</div>
      <button type="button" class="btn-mini" data-mm-addtrait>+ traço</button>
      <label class="modal-label">descrição</label>
      <textarea class="modal-input mon-text" data-m="desc" maxlength="300" rows="2">${esc(d.desc || "")}</textarea>
      <label class="modal-label">tática / fraquezas (só o narrador vê)</label>
      <textarea class="modal-input mon-text" data-m="tactics" maxlength="300" rows="2">${esc(d.tactics || "")}</textarea>
      <span class="modal-label">ataques e habilidades</span>
      <div data-mm-atks>${(d.attacks || []).map(attackRow).join("")}</div>
      <button type="button" class="btn-mini" data-mm-addatk>+ ataque</button>`;
    wireRows();
  };
  const wireRows = () => {
    host.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => b.closest(".mon-atk-row").remove());
    host.querySelectorAll("[data-rm-trait]").forEach((b) => b.onclick = () => b.closest(".mon-trait-row").remove());
    q("[data-mm-addatk]").onclick = () => { q("[data-mm-atks]").insertAdjacentHTML("beforeend", attackRow({})); wireRows(); };
    q("[data-mm-addtrait]").onclick = () => { q("[data-mm-traits]").insertAdjacentHTML("beforeend", traitRow({})); wireRows(); };
  };
  fill(base);
  let photoUrl = base.photoUrl || "", photoY = base.photoY ?? 30;
  const showPhoto = () => {
    q("[data-mm-prev]").innerHTML = photoUrl ? `<img src="${esc(photoUrl)}" alt="prévia" style="object-position:50% ${Number(photoY)}%">` : "sem foto<br>clique ou arraste";
    q("[data-mm-nophoto]").hidden = q("[data-mm-y]").parentElement.hidden = !photoUrl;
    q("[data-mm-y]").value = photoY;
  };
  const pick = async (file) => {
    if (!file) return;
    try { photoUrl = await toPhoto(file); photoY = 30; q("[data-mm-err]").textContent = ""; showPhoto(); }
    catch (e) { q("[data-mm-err]").textContent = "não consegui ler essa imagem. Use JPG ou PNG."; }
  };
  const prev = q("[data-mm-prev]");
  q("[data-mm-file]").onchange = (e) => pick(e.target.files[0]);
  prev.onclick = () => q("[data-mm-file]").click();
  prev.ondragover = (e) => e.preventDefault();
  prev.ondrop = (e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); };
  q("[data-mm-nophoto]").onclick = () => { photoUrl = ""; showPhoto(); };
  q("[data-mm-y]").oninput = (e) => { photoY = Number(e.target.value); showPhoto(); };
  showPhoto();
  q("[data-mm-close]").onclick = () => host.classList.add("hidden");
  const tpl = q("[data-mm-tpl]");
  if (tpl) tpl.onchange = () => {
    const t = tplById(tpl.value);
    tplRef = t && t.v ? { tpl: t.id, v: t.v } : {};
    fill(t || { ...base, fullName: "", kind: "" });
  };

  q("[data-mm-save]").onclick = async () => {
    const err = q("[data-mm-err]"); err.textContent = "";
    const val = (k) => q(`[data-m="${k}"]`).value.trim();
    const fullName = val("fullName");
    const hpMax = parseInt(val("hpMax"), 10), armor = parseInt(val("armor"), 10) || 0;
    if (fullName.length < 2) { err.textContent = "informe o nome do monstro."; return; }
    if (!(hpMax >= 1)) { err.textContent = "a vida precisa ser de pelo menos 1 ponto."; return; }
    const attrs = {}; ATTRS.forEach((a) => { attrs[a.key] = Math.max(0, parseInt(q(`[data-attr="${a.key}"]`).value, 10) || 0); });
    const attacks = [];
    for (const row of host.querySelectorAll(".mon-atk-row")) {
      const g = (k) => row.querySelector(`[data-f="${k}"]`).value.trim();
      const chk = (k) => row.querySelector(`[data-f="${k}"]`).checked;
      const name = g("name");
      if (!name) { err.textContent = "todo ataque precisa de um nome."; return; }
      if (!okDice(g("dmg"))) { err.textContent = `dado de dano inválido em "${name}" (ex.: 2d6).`; return; }
      if (!okDice(g("heal"))) { err.textContent = `dado de cura inválido em "${name}" (ex.: 3d10).`; return; }
      const tg = parseInt(g("targets"), 10);
      const atk = { id: `at_${Date.now().toString(36)}${attacks.length}`, name, attr: g("attr"), dmg: g("dmg"), range: g("range"), targets: Number.isNaN(tg) ? 1 : Math.min(8, Math.max(0, tg)) };
      if (g("dt")) atk.dt = g("dt");
      if (g("rs")) atk.rs = g("rs");
      if (g("heal")) atk.heal = g("heal");
      if (parseInt(g("bleed"), 10) > 0) atk.bleed = Math.min(95, parseInt(g("bleed"), 10));
      if (chk("once")) atk.once = true;
      if (chk("phase2")) atk.phase = 2;
      if (chk("pierce")) atk.pierce = true;
      if (g("fxl")) {
        const n = Math.max(1, parseInt(g("fxn"), 10) || 1), k = g("fxk"), v = parseInt(g("fxv"), 10) || 0, end = parseInt(g("fxend"), 10) || 0, bd = parseInt(g("bd"), 10) || 0;
        atk.fx = { l: g("fxl"), ...(g("fxd") === "acts" ? { acts: n } : { min: n }), ...(k && v ? { m: { [k]: v } } : {}), ...(chk("fxblock") ? { blockAction: true } : {}), ...(end > 0 ? { end: { dmg: end } } : {}), ...(bd > 0 ? { burn: { d: bd, g: Math.max(0, parseInt(g("bg"), 10) || 0), every: Math.max(5, parseInt(g("be"), 10) || 30) } } : {}) };
      }
      if (g("sfl")) {
        const k = g("sfk"), v = parseInt(g("sfv"), 10) || 0, dr = parseInt(g("sfdr"), 10) || 0;
        atk.selfFx = { l: g("sfl"), min: Math.max(1, parseInt(g("sfmin"), 10) || 5), ...(k && v ? { m: { [k]: v } } : {}), ...(dr > 0 ? { dr } : {}) };
      }
      attacks.push(atk);
    }
    const resist = {};
    host.querySelectorAll("[data-res]").forEach((sel) => { const v = parseFloat(sel.value); if (v !== 1) resist[sel.dataset.res] = v; });
    const regenStop = [...host.querySelectorAll("[data-stop]:checked")].map((c) => c.dataset.stop);
    const regen = Math.max(0, parseInt(val("regen"), 10) || 0);
    let enrage = null;
    if (q('[data-en="on"]').checked) {
      const m = {}; host.querySelectorAll("[data-enm]").forEach((i) => { const v = parseInt(i.value, 10) || 0; if (v) m[i.dataset.enm] = v; });
      const dice = q('[data-en="dmg"]').value.trim();
      if (!okDice(dice)) { err.textContent = "dado extra da Fase 2 inválido (ex.: 1d6)."; return; }
      enrage = { at: Math.min(95, Math.max(5, parseInt(q('[data-en="at"]').value, 10) || 50)), l: q('[data-en="l"]').value.trim() || "Fúria", m, ...(dice ? { dmgBonus: { [q('[data-en="melee"]').value]: dice } } : {}) };
    }
    const traits = [...host.querySelectorAll(".mon-trait-row")].map((r) => ({ n: r.querySelector('[data-t="n"]').value.trim(), d: r.querySelector('[data-t="d"]').value.trim() })).filter((t) => t.n);
    const data = { fullName, kind: val("kind"), ico: val("ico") || "👹", tier: val("tier"), color: val("color") || "#d81e1e", desc: val("desc"), tactics: val("tactics"),
      photoUrl, photoY, hpMax, armor, actions: Math.min(6, Math.max(1, parseInt(val("actions"), 10) || 1)), regen, regenStop: regen ? regenStop : [], resist, enrage, traits, attrs, attacks,
      ...(tplRef.tpl ? { tpl: tplRef.tpl, v: tplRef.v } : {}) };
    const btn = q("[data-mm-save]"); btn.disabled = true;
    try {
      const cid = ctx.campaign().id;
      if (editing) await ctx.api.updateMonster(cid, monster.id, data);
      else await ctx.api.createMonster(cid, data);
      host.classList.add("hidden");
    } catch (e) {
      console.error(e);
      err.textContent = ctx.describeError(e, "não foi possível salvar o monstro.");
    } finally { btn.disabled = false; }
  };
}
