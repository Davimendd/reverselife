// Iniciativa de combate: rodada dos jogadores × rodada das ameaças.
// Cada ficha guarda turn = { r: "idDoCombate:rodada", atk, items, lost }.
// Regra: no máximo 1 ataque e atk + items <= 2.
import * as EN from "./percy-engine.js";
import { showAlert, showConfirm } from "./dialogs.js";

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
  const s = { atk: t.atk, items: t.items, lost, why: blockers.map((f) => f.l).join("; "), dead: ctx.isDead(ch) };
  s.canAtk = !s.dead && !lost && !blockers.length && !t.atk && used < 2;
  s.canItem = !s.dead && !lost && !blockers.length && used < 2;
  s.tag = s.dead ? ["off", "caído"] : lost ? ["lock", "ação bloqueada"] : (!s.canAtk && !s.canItem) ? ["done", "ações esgotadas"]
    : !used ? ["wait", "ainda não agiu"] : t.atk ? ["part", "atacou · resta 1 item"] : ["part", "usou item · falta atacar ou outro item"];
  return s;
}

// Confere o limite e já registra a ação. type: "atk", "item" ou nada (só confere).
export function useSlot(ch, type){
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

const patchCombat = (combat) => ctx.api.patchCampaign(ctx.campaign().id, { combat });

async function command(cmd, id){
  if (busy || !ctx.isNarrator()) return;
  busy = true;
  const camp = ctx.campaign(), c = cfg();
  try {
    if (cmd === "start") {
      await patchCombat({ on: true, id: Date.now(), round: 1, turn: "players", out: [] });
      ctx.log("⚔️", "A <b>iniciativa de combate</b> começou: rodada dos jogadores.");
    } else if (cmd === "stop") {
      if (!await showConfirm("Encerrar o combate e liberar todas as fichas?")) return;
      await patchCombat({ on: false });
      ctx.log("🏳️", "O combate terminou.");
    } else if (cmd === "out") {
      const list = c.out || [];
      await patchCombat({ ...c, out: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
    } else if (c.turn === "players") {
      // quem está bloqueado e não agiu perde esta rodada inteira
      for (const ch of ctx.characters()) {
        if (!out(ch) && state(ch).lost) await ctx.api.patchCharacter(camp.id, ch.id, { turn: { r: keyOf(c), atk: 0, items: 0, lost: true } });
      }
      await patchCombat({ ...c, turn: "threats" });
      ctx.log("👹", `Rodada ${c.round}: vez das <b>ameaças</b>.`);
    } else {
      // só agora o efeito gasta a ação perdida
      for (const ch of ctx.characters()) {
        if (ch.turn?.r === keyOf(c) && ch.turn.lost) await ctx.api.patchCharacter(camp.id, ch.id, { fx: EN.consumeBlockedAction(ch).fx });
      }
      await patchCombat({ ...c, turn: "players", round: c.round + 1 });
      ctx.log("🛡️", `Rodada ${c.round + 1}: vez dos <b>jogadores</b>.`);
    }
  } catch (e) { console.error(e); showAlert("Não foi possível atualizar o combate. Confira a conexão e tente de novo."); }
  finally { busy = false; }
}

const pips = (icon, used, max, label) => `<span class="cb-pips" title="${label}: ${used} de ${max}"><i>${icon}</i>${Array.from({ length: max }, (_, i) => `<b class="${i < used ? "used" : ""}"></b>`).join("")}</span>`;
const ORDER = { wait: 0, part: 1, lock: 2, done: 3, off: 4 };

export function renderCombat(){
  const view = $("campaignDetailView"), pane = $("cbPane");
  if (!ctx?.campaign() || !pane) return;
  const narr = ctx.isNarrator(), c = cfg();
  view.classList.toggle("cb-on", tab === "combat");
  view.classList.toggle("cb-locked", threats() && !narr);
  $("cbTabs").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  $("cbDot").className = on() ? (threats() ? "red" : "blue") : "";
  if (!on()) {
    pane.innerHTML = `<div class="cb-idle"><div class="cb-emblem">⚔️</div><h3>Sem combate no momento</h3>
      ${narr ? `<p>Ao iniciar, a campanha passa a alternar entre jogadores e ameaças.</p><button class="cb-main" data-cb="start">Iniciar combate</button>` : `<p>O narrador inicia o combate quando a hora chegar.</p>`}</div>`;
    return;
  }
  const rows = ctx.characters().map((ch) => ({ ch, s: state(ch), out: out(ch) }))
    .sort((a, b) => a.out - b.out || ORDER[a.s.tag[0]] - ORDER[b.s.tag[0]] || String(a.ch.fullName).localeCompare(b.ch.fullName));
  const live = rows.filter((r) => !r.out && !r.s.dead);
  const done = live.filter((r) => ["done", "lock"].includes(r.s.tag[0])).length;
  const t = threats();
  pane.innerHTML = `<div class="cb-banner ${t ? "threats" : "players"}">
      <div class="cb-round"><b>${c.round}</b><small>rodada</small></div>
      <div class="cb-title"><h3>${t ? "Vez das ameaças" : "Vez dos jogadores"}</h3>
        <p>${t ? (narr ? "As fichas dos jogadores estão travadas. Aja e depois devolva a vez." : "Suas ações estão travadas até a vez voltar.") : "1 ataque + 1 item, ou até 2 itens sem atacar."}</p></div>
      ${narr ? `<div class="cb-cmd"><button class="cb-main" data-cb="turn">${t ? "Devolver aos jogadores" : "Passar para as ameaças"}</button><button class="cb-ghost" data-cb="stop">Encerrar combate</button></div>` : ""}
    </div>
    ${t ? "" : `<div class="cb-progress"><div style="width:${live.length ? (done / live.length) * 100 : 0}%"></div></div>
    <p class="cb-summary">${done} de ${live.length} fichas concluíram. ${live.filter((r) => r.s.tag[0] === "wait").length} ainda não agiram.</p>`}
    <div class="cb-grid">${rows.map(({ ch, s, out: o }) => {
      const img = ch.photoUrl;
      return `<article class="cb-card ${o ? "off" : t && !s.dead && !s.lost ? "frozen" : s.tag[0]}">
        <div class="cb-face">${img ? `<img src="${esc(img)}" alt="">` : esc(String(ch.fullName || "?")[0])}</div>
        <div class="cb-info"><strong>${esc(ch.fullName)}</strong>
          <span class="cb-tag">${o ? "fora do combate" : t && !s.dead && !s.lost ? "aguardando a vez" : s.tag[1]}</span>
          ${s.lost && s.why ? `<small>${esc(s.why)}</small>` : ""}
          <div>${pips("⚔️", s.atk, 1, "ataque")}${pips("🎒", s.items, s.atk ? 1 : 2, "itens")}</div></div>
        ${narr ? `<button class="cb-ghost cb-out" data-cb="out" data-id="${esc(ch.id)}" title="${o ? "incluir no combate" : "tirar do combate"}">${o ? "＋" : "✕"}</button>` : ""}
      </article>`; }).join("") || "<p>Nenhuma ficha nesta campanha.</p>"}</div>`;
}

// Faixa na própria ficha; no D6/D20 é por ela que se registra o ataque.
export function decorateCombat(card, ch){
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
const FREE = "#cbTabs,#backToCampaigns,.modal-close,[data-sheet-tab],[data-ctl-tab],[data-rules-toggle],#characterSearch,#eventMoreBtn,[class*='event-filter'],summary,[class*='dialog']";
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
  $("cbPane").addEventListener("click", (e) => { const b = e.target.closest("[data-cb]"); if (b) command(b.dataset.cb, b.dataset.id); });
}
export function resetCombatTab(){ tab = "chars"; }
