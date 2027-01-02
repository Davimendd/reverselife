// Iniciativa de combate: rodada dos jogadores × rodada das ameaças.
// Cada ficha guarda turn = { r: "idDoCombate:rodada", atk, items, lost }.
// Regra: no máximo 1 ataque e atk + items <= 2.
import { medalBonusText, honorOf } from "../champ/champ-medals.js";
import { renderChamp } from "../champ/champ.js";
import * as EN from "../percy/percy-engine.js";
import { showAlert, showConfirm } from "../base/dialogs.js";

let ctx = null, tab = "chars", busy = false;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const cfg = () => ctx?.campaign()?.combat;
const on = () => !!cfg()?.on;
const keyOf = (c) => `${c.id}:${c.round}`;
const fresh = (ch) => ctx.characters().find((x) => x.id === ch.id) || ch;
const out = (ch) => (cfg()?.out || []).includes(ch.id);
const threats = () => on() && cfg().turn === "threats";

function state(ch){
  const c = cfg(), t = ch.turn?.r === keyOf(c) ? ch.turn : { atk: 0, items: 0, lost: false };
  const blockers = EN.actionBlockers(ch);
  const lost = t.lost || (!t.atk && !t.items && blockers.length > 0);
  const used = t.atk + t.items;
  const max = 2 + (EN.liveFx(ch).some((f) => f.extra) ? 1 : 0);
  const s = { atk: t.atk, items: t.items, lost, why: blockers.map((f) => f.l).join("; "), dead: ctx.isDead(ch) };
  s.canAtk = !s.dead && !lost && !blockers.length && !t.atk && used < max;
  s.canItem = !s.dead && !lost && !blockers.length && used < max;
  s.max = max;
  s.tag = s.dead ? ["off", "caído"] : lost ? ["lock", "ação bloqueada"] : (!s.canAtk && !s.canItem) ? ["done", "ações esgotadas"]
    : !used ? ["wait", "ainda não agiu"] : t.atk ? ["part", "atacou · resta 1 item"] : ["part", "usou item · falta atacar ou outro item"];
  return s;
}

// Só é ataque o que mira ou causa algo em inimigos; reforço e cura gastam uma ação de item.
export const isHostile = (act, foes) => !(act.mark && act.ally) && !!(act.foe || act.dmg || act.melee || act.ranged || act.rs || act.summon || foes?.length);
export function costBadge(entry){
  if (!on()) return "";
  const n = (entry.acts || []).filter((a) => isHostile(a)).length;
  const [cls, text] = !n ? ["buff", "🎒 gasta ação de item"] : n === entry.acts.length ? ["atk", "⚔️ gasta o ataque"] : ["mix", "⚔️ ou 🎒 conforme a opção"];
  return `<span class="cb-cost ${cls}">${text}</span>`;
}

// Confere o limite e já registra a ação. type: "atk", "item" ou nada (só confere).
export function useSlot(ch, type){
  if (ctx && on() && ch?.summon){
    const s = summonState(ch);
    if (!s.ok && !ctx.isNarrator()){ showAlert(`${ch.fullName}: ${s.tag[1]}.`); return false; }
    if (type) ctx.api.mutateCharacter(ctx.campaign().id, ch.id, () => ({ turn: { r: keyOf(cfg()) } }), "monster").catch((e) => console.error("combate:", e));
    return true;
  }
  if (!ctx || !on() || !ch || ch.isMonster) return true;
  const cur = fresh(ch), narr = ctx.isNarrator();
  if (threats()) {
    if (narr) return true;
    showAlert("É a rodada das ameaças. Espere o narrador devolver a vez aos jogadores."); return false;
  }
  if (out(cur)) return true;
  const s = state(cur);
  const ok = type === "atk" ? s.canAtk : type === "item" ? s.canItem : (s.canAtk || s.canItem);
  if (!ok) {
    showAlert(s.lost || s.why ? `⛔ ${cur.fullName} perdeu a ação desta rodada${s.why ? ` (${s.why})` : ""}. O efeito só passa depois da rodada das ameaças.`
      : type === "atk" && s.canItem ? `${cur.fullName} já atacou nesta rodada. Ainda pode usar 1 item.` : `${cur.fullName} já não tem ações nesta rodada.`);
    return false;
  }
  if (type) {
    const turn = { r: keyOf(cfg()), atk: s.atk + (type === "atk" ? 1 : 0), items: s.items + (type === "item" ? 1 : 0), lost: false };
    cur.turn = turn;
    ctx.api.patchCharacter(ctx.campaign().id, cur.id, { turn }).catch((e) => console.error("combate:", e));
  }
  return true;
}

// cada criatura invocada tem o próprio turno (1 ataque por rodada), liberado depois do ataque do dono
export function summonState(m){
  if (!on()) return { ok: true, tag: ["wait", "pronta"] };
  const c = cfg(), owner = ctx.characters().find((x) => x.id === m.summon.ownerId);
  const no = (cls, text) => ({ ok: false, tag: [cls, text] });
  if (m.actsLeft === 0) return no("off", "sem ataques");
  if (m.turn?.r === keyOf(c)) return no("done", "já atacou");
  if (EN.actionBlockers(m).length) return no("lock", "ação bloqueada");
  if (threats()) return no("off", "aguardando os jogadores");
  if (owner && !out(owner) && state(owner).canAtk) return no("part", `age depois de ${owner.fullName}`);
  return { ok: true, tag: ["wait", "pode atacar"] };
}

const patchCombat = (combat) => ctx.api.patchCampaign(ctx.campaign().id, { combat });

// converte/desconta as durações de fichas e monstros
async function syncFx(change){
  const cid = ctx.campaign().id;
  for (const [list, kind] of [[ctx.characters(), undefined], [ctx.monsters(), "monster"]]) {
    for (const x of list) {
      if (!x.fx?.length && !(kind && x.summon)) continue;
      await ctx.api.mutateCharacter(cid, x.id, (d) => change(d, kind), kind);
    }
  }
}
// invocações não vencem pelo relógio durante o combate (o limite de ataques continua)
const turnFx = (tick, since) => syncFx((d) => {
  const patch = { fx: EN.combatFx(d.fx, tick) };
  if (d.summon?.expiresAt && since) patch.summon = { ...d.summon, expiresAt: d.summon.expiresAt + (Date.now() - since) };
  return patch;
});

// foto do dano sofrido por cada monstro no começo da rodada dos jogadores (base para "quem mais o feriu")
async function markRound(campId){
  for (const m of ctx.monsters() || []) {
    if (m.summon || JSON.stringify(m.roundBase || {}) === JSON.stringify(m.hitBy || {})) continue;
    await ctx.api.updateMonster(campId, m.id, { roundBase: m.hitBy || {} }).catch((e) => console.warn("rodada:", e));
  }
}

async function command(cmd, id){
  if (busy || !ctx.isNarrator()) return;
  busy = true;
  const camp = ctx.campaign(), c = cfg();
  try {
    if (cmd === "start") {
      await patchCombat({ on: true, id: Date.now(), at: Date.now(), round: 1, turn: "players", out: [] });
      EN.setCombat(true);
      await turnFx(false);
      await markRound(camp.id);
      ctx.log("⚔️", "A <b>iniciativa de combate</b> começou: rodada dos jogadores.");
    } else if (cmd === "stop") {
      if (!await showConfirm("Encerrar o combate e liberar todas as fichas?")) return;
      await patchCombat({ on: false });
      EN.setCombat(false);
      await syncFx((d) => ({ fx: EN.clockFx(d.fx) }));
      ctx.log("🏳️", "O combate terminou.");
    } else if (cmd === "out") {
      const list = c.out || [];
      await patchCombat({ ...c, out: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
    } else if (c.turn === "players") {
      // quem está bloqueado e não agiu perde esta rodada inteira
      for (const ch of ctx.characters()) {
        if (!out(ch) && state(ch).lost) await ctx.api.patchCharacter(camp.id, ch.id, { turn: { r: keyOf(c), atk: 0, items: 0, lost: true } });
      }
      await turnFx(false, c.at);
      await patchCombat({ ...c, turn: "threats", at: Date.now() });
      ctx.log("👹", `Rodada ${c.round}: vez das <b>ameaças</b>.`);
    } else {
      // só agora o efeito gasta a ação perdida
      for (const ch of ctx.characters()) {
        if (ch.turn?.r === keyOf(c) && ch.turn.lost) await ctx.api.patchCharacter(camp.id, ch.id, { fx: EN.consumeBlockedAction(ch).fx });
      }
      await turnFx(true, c.at);
      await markRound(camp.id);
      await patchCombat({ ...c, turn: "players", round: c.round + 1, at: Date.now() });
      ctx.log("🛡️", `Rodada ${c.round + 1}: vez dos <b>jogadores</b>.`);
    }
  } catch (e) { console.error(e); showAlert("Não foi possível atualizar o combate. Confira a conexão e tente de novo."); }
  finally { busy = false; }
}

const SWORD = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4l-1 5-9 9-4-4 9-9zM5 13l6 6M3 21l4-4"/></svg>`;
const BAG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1.500 13h-15zM9 8V6a3 3 0 016 0v2"/></svg>`;
const SKULL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a8 8 0 00-5 14v4h10v-4a8 8 0 00-5-14zM9 11h.010M15 11h.010M11 17v4M14 17v4"/></svg>`;
const SHIELD = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/></svg>`;
const slot = (icon, used, label) => `<span class="cb-slot ${used ? "used" : ""}" title="${label}: ${used ? "gasto" : "disponível"}">${icon}<small>${label}</small></span>`;
const GROUPS = [["Ainda podem agir", ["wait", "part"]], ["Bloqueados", ["lock"]], ["Já concluíram", ["done"]], ["Caídos", ["off"]]];

function card({ ch, s, out: o }, narr, t){
  const name = String(ch.fullName || "?");
  const max = ctx.maxHp(ch), hurt = Math.min(100, Math.round(((ch.damage || 0) / max) * 100));
  const frozen = t && !s.dead && !s.lost;
  const items = Array.from({ length: Math.max(s.items, s.max - (s.atk ? 1 : 0)) }, (_, i) => s.items > i);
  return `<article class="cb-card ${o ? "off" : frozen ? "frozen" : s.tag[0]}">
    <div class="cb-face">${ch.photoUrl ? `<img src="${esc(ch.photoUrl)}" alt="">` : esc(name[0])}</div>
    <div class="cb-info"><strong>${esc(name)}</strong>
      <span class="cb-tag">${o ? "fora do combate" : frozen ? "aguardando a vez" : s.tag[1]}</span>
      ${s.lost && s.why ? `<small>${esc(s.why)}</small>` : ""}
      <div class="cb-hp" title="dano: ${hurt}% do limite"><i style="width:${100 - hurt}%" class="${hurt >= 75 ? "low" : hurt >= 50 ? "mid" : ""}"></i></div></div>
    ${o || s.dead ? "" : `<div class="cb-slots">${slot(SWORD, s.atk, "ataque")}${items.map((u) => slot(BAG, u, "item/reforço")).join("")}</div>`}
    ${narr ? `<button class="cb-out" data-cb="out" data-id="${esc(ch.id)}" title="${o ? "incluir no combate" : "tirar do combate"}">${o ? "＋" : "✕"}</button>` : ""}
  </article>`;
}

// anúncio em tela cheia quando a vez muda
let seen = null;
function announce(){
  const c = cfg(), id = ctx.campaign().id;
  const now = on() ? `${id}|${c.id}|${c.round}|${c.turn}` : `${id}|off`;
  const changed = seen && seen !== now && seen.startsWith(`${id}|`) && on();
  seen = now;
  if (!changed) return;
  document.querySelector(".cb-splash")?.remove();
  const el = document.createElement("div");
  el.className = `cb-splash ${threats() ? "threats" : ""}`;
  el.setAttribute("role", "status");
  el.innerHTML = `<div>${threats() ? SKULL : SHIELD}<b>${threats() ? "Vez das ameaças" : "Vez dos jogadores"}</b><span>rodada ${c.round}</span></div>`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1600);
}

let rulesOpen = false;

export function renderCombat(){
  const champ = $("champPane"), camp = ctx?.campaign();
  if (champ) { champ.hidden = !camp || ctx.classic() || ctx.threatsLabel(); if (!champ.hidden) renderChamp(champ, camp, ctx).catch((e) => console.error(e)); }
  EN.setRoundsMode(!!camp && !ctx.classic() && !ctx.threatsLabel());
  EN.setCombat(on());
  const view = $("campaignDetailView"), pane = $("cbPane");
  if (!ctx?.campaign() || !pane) return;
  const narr = ctx.isNarrator(), c = cfg(), t = threats();
  announce();
  // a aba do bestiário só existe quando a seção tem algo para mostrar a este usuário
  const monBtn = $("cbTabs").querySelector('[data-tab="mon"]'), host = $("bestiarySection");
  monBtn.hidden = host.hidden;
  monBtn.textContent = ctx.threatsLabel() ? "Ameaças" : "Bestiário";
  if (tab === "mon" && host.hidden) tab = "chars";
  view.classList.toggle("cb-on", tab === "combat");
  view.classList.toggle("cb-mon", tab === "mon");
  view.classList.toggle("cb-locked", t && !narr);
  $("cbTabs").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $("cbDot").className = on() ? (t ? "red" : "blue") : "";
  if (!on()) {
    pane.innerHTML = `<div class="cb-idle"><div class="cb-duel">${SHIELD}<em>×</em>${SKULL}</div><h3>O campo está em silêncio</h3>
      ${narr ? `<p>Inicie o combate para alternar entre jogadores e ameaças.</p><button class="cb-main" data-cb="start">Iniciar combate</button>` : `<p>O narrador inicia o combate quando a hora chegar.</p>`}</div>`;
    return;
  }
  const rows = ctx.characters().map((ch) => ({ ch, s: state(ch), out: out(ch) }))
    .sort((a, b) => String(a.ch.fullName).localeCompare(b.ch.fullName));
  const live = rows.filter((r) => !r.out && !r.s.dead);
  const done = live.filter((r) => ["done", "lock"].includes(r.s.tag[0])).length;
  const section = (title, list) => list.length ? `<h4 class="cb-head">${title}<span>${list.length}</span></h4><div class="cb-grid">${list.map((r) => card(r, narr, t)).join("")}</div>` : "";
  pane.innerHTML = `<div class="cb-arena ${t ? "threats" : "players"}">
      <div class="cb-side p">${SHIELD}<b>Jogadores</b><small>${live.length} em combate</small></div>
      <div class="cb-round"><small>rodada</small><b>${c.round}</b></div>
      <div class="cb-side t">${SKULL}<b>Ameaças</b><small>${t ? "agindo agora" : "aguardando"}</small></div>
      <p>${t ? (narr ? "As fichas estão travadas. Aja e depois devolva a vez." : "Suas ações voltam quando a vez retornar.") : "Cada ficha: 1 ataque e 1 item, ou 2 itens sem atacar. Poderes de reforço ou cura contam como item."}</p>
      ${narr ? `<div class="cb-cmd"><button class="cb-main" data-cb="turn">${t ? "Devolver aos jogadores" : "Passar para as ameaças"}</button><button class="cb-ghost" data-cb="stop">Encerrar combate</button></div>` : ""}
    </div>
    <details class="cb-rules"${rulesOpen ? " open" : ""}><summary>O que gasta cada ação?</summary>
      <p><b>⚔️ Ataque (1 por rodada):</b> soco, armas e todo poder, presente ou item que atinge, causa efeito em ameaças ou convoca quem ataca.</p>
      <p><b>🎒 Item (até 2 sem atacar):</b> itens comuns e também poderes e presentes que só reforçam ou curam, na própria ficha ou em aliados.</p></details>
    ${t || !live.length ? "" : `<div class="cb-track" title="${done} de ${live.length} concluíram">${live.map((r) => `<i class="${r.s.tag[0]}" title="${esc(r.ch.fullName)}: ${r.s.tag[1]}"></i>`).join("")}</div>
    <p class="cb-summary">${done === live.length ? "Todos concluíram. A rodada pode passar para as ameaças." : `${done} de ${live.length} concluíram`}</p>`}
    ${t ? section("Jogadores em espera", rows.filter((r) => !r.out)) : GROUPS.map(([title, tags]) => section(title, rows.filter((r) => !r.out && tags.includes(r.s.tag[0])))).join("")}
    ${summonRows()}
    ${section("Fora do combate", rows.filter((r) => r.out))}`;
}

function summonRows(){
  const list = ctx.monsters().filter((m) => m.summon && !ctx.isDead(m));
  if (!list.length) return "";
  return `<h4 class="cb-head">Criaturas invocadas<span>${list.length}</span></h4><div class="cb-grid">${list.map((m) => { const s = summonState(m); return `<div class="cb-summon ${s.tag[0]}"><b>${esc(m.ico || "")} ${esc(m.fullName)}</b><small>de ${esc(m.summon.ownerName)}</small><em>${esc(s.tag[1])}</em></div>`; }).join("")}</div>`;
}

const PODIUM = { "🥇": ["ouro", "1º"], "🥈": ["prata", "2º"], "🥉": ["bronze", "3º"] };
const openMedals = new Set();   // lembra quais fichas estão com as medalhas abertas
function medals(ch){
  const box = document.createElement("details");
  box.open = openMedals.has(ch.id);
  box.addEventListener("toggle", () => openMedals[box.open ? "add" : "delete"](ch.id));
  box.className = "cp-medals"; box.setAttribute("aria-label", "Medalhas");
  box.innerHTML = `<summary><span class="md-row"></span><span class="md-count"></span></summary><ul></ul>`;
  box.querySelector(".md-count").textContent = ch.medals.length === 1 ? "1 medalha" : `${ch.medals.length} medalhas`;
  const row = box.querySelector(".md-row");
  const list = box.querySelector("ul");
  ch.medals.forEach((text, i) => {
    const icon = Object.keys(PODIUM).find((k) => text.startsWith(k)), honor = honorOf(text);
    const [kind, mark] = icon ? PODIUM[icon] : [`honra ${honor ? honor.attr : ""}`, honor ? honor.icon : "★"];
    const name = icon ? "Pódio do acampamento" : honor ? honor.title : text.replace("🎖️", "").replace("Menção honrosa:", "").trim();
    const sub = icon ? `${mark} lugar` : "Honra de Quíron";
    const bonus = medalBonusText(text);
    const li = document.createElement("li");
    li.className = kind;
    const mini = document.createElement("i");
    mini.className = `md-disc ${kind}`; mini.title = [name, sub, bonus].filter(Boolean).join(" · ");
    mini.innerHTML = "<b></b>"; mini.firstChild.textContent = mark; row.append(mini);
    li.innerHTML = `<i class="md-disc" aria-hidden="true"><b></b></i><div class="md-text"><small></small><strong></strong>${bonus ? "<em></em>" : ""}</div>`;
    li.querySelector("b").textContent = mark;
    li.querySelector("small").textContent = sub;
    li.querySelector("strong").textContent = name;
    if (bonus) li.querySelector("em").textContent = bonus;
    if (ctx?.isNarrator()) {
      const x = document.createElement("button");
      x.type = "button"; x.textContent = "×"; x.title = "Remover medalha"; x.setAttribute("aria-label", `Remover: ${text}`);
      x.addEventListener("click", (e) => { e.stopPropagation(); removeMedal(ch, i, text); });
      li.append(x);
    }
    list.append(li);
  });
  box.addEventListener("click", (e) => e.stopPropagation());
  return box;
}
async function removeMedal(ch, i, text){
  if (!await showConfirm(`Remover "${text}" de ${ch.fullName}?`)) return;
  const now = [...(fresh(ch).medals || [])];
  if (now[i] !== text) return;
  now.splice(i, 1);
  try { await ctx.api.patchCharacter(ctx.campaign().id, ch.id, { medals: now }); }
  catch (e) { console.error(e); showAlert("Não foi possível remover a medalha."); }
}

// Faixa na própria ficha; no D6/D20 é por ela que se registra o ataque.
export function decorateCombat(card, ch){
  if (ch.medals?.length) card.append(medals(ch));
  if (!ctx || !on() || out(ch)) return;
  const s = state(ch), t = threats(), mine = ctx.isNarrator() || ctx.isMine(ch);
  const el = document.createElement("div");
  el.className = `cb-strip ${t ? "lock" : s.tag[0]}`;
  el.innerHTML = `<span>${t ? "Vez das ameaças" : s.tag[1]}</span>${!t && mine && ctx.classic() && s.canAtk ? `<button type="button" class="cb-ghost">⚔️ Atacar</button>` : ""}`;
  el.querySelector("button")?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (useSlot(ch, "atk")) ctx.log("⚔️", `<b>${esc(ch.fullName)}</b> atacou.`);
  });
  card.prepend(el);
}

// Trava geral: na vez das ameaças o jogador só navega.
const FREE = "#cbTabs,#backToCampaigns,.modal-close,[data-sheet-tab],[data-ctl-tab],[data-rules-toggle],#charToolbar *,#eventMoreBtn,[class*='event-filter'],summary,#champPane *,[class*='dialog']";
function guard(e){
  if (!ctx?.campaign() || !threats() || ctx.isNarrator()) return;
  const el = e.target.closest?.("button,input,select,textarea,label,[role=button]");
  if (!el || el.closest(FREE) || !el.closest("#campaignDetailView,[class*='modal']")) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.type === "click") showAlert("É a rodada das ameaças. Suas ações voltam quando o narrador devolver a vez.");
}

export function initCombat(c){
  ctx = c;
  ["click", "change"].forEach((type) => document.addEventListener(type, guard, true));
  $("cbTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; renderCombat(); } });
  $("cbPane").addEventListener("toggle", (e) => { if (e.target.matches(".cb-rules")) rulesOpen = e.target.open; }, true);
  $("cbPane").addEventListener("click", (e) => { const b = e.target.closest("[data-cb]"); if (b) command(b.dataset.cb, b.dataset.id); });
}
export function resetCombatTab(){ tab = "chars"; }
