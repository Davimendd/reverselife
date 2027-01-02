import { levelPerks, PERKS, PAIRS } from "../base/rules.js";
import { ARES_HELP } from "./ares-help.js";
import { rewardSupport } from "./bounty.js";
import { useSlot, isHostile, costBadge } from "../campanha/combat.js";
// ============================================================
// REVERSE LIFE — sistema Percy Jackson (interface e integração)
// Seções da ficha, modal de uso de poderes/armas, entrega de dano e efeitos
// (direto ou pela fila de "hits"), recargas, efeitos ativos e criação da ficha.
// Depende do motor em percy-engine.js e dos dados em olympus-data.js.
// ============================================================

import { showAlert, showConfirm } from "../base/dialogs.js";
import { ATTRS, attrValue, D20_TESTS, d20Message, maxDamageOf, rollD20, fxRollFlag, impStats } from "../base/rules.js";
import { GODS, GOD_BY_ID, godEntries, giftKey } from "./olympus-data.js";
import { atenaRoost } from "./atena.js";
import { SUMMON_TEMPLATES } from "../campanha/bestiary-data.js";
import * as EN from "./percy-engine.js";
import { openUpgrade, boostAct, canBoost, applyUpgrade as EU, levelBadge, openPerkChoice } from "./upgrades.js";
import { percyIcon } from "../ui/percy-item-icons.js";
import { migrateNarrativeItems, kitRepair, KIT_KEY, kitUsable, findKit, repairable, kitRepairRoll, spendKitCharge, refundKitCharge, applyRepair, wears, durMax, durLeft, isWorn, addWear, isBrokenPiece, repairCost, fixTargets, spendFixItem, applyFix, isAntidote, ANTIDOTE_NAMES } from "./percy-items.js";
import { resultCardHtml, repairCardHtml, fxChip } from "../ui/result-card.js";
import { icon } from "../ui/icons.js";
import { giftIcon } from "../ui/gift-icons.js";
import { intercept } from "./bonds.js";
import { initMarionete, puppetPanel, openPuppet, puppetSig } from "./marionete.js";
import * as NRG from "./percy-energy.js";
import { analyzeTargets, suggestionsHtml, wireSuggestions, reasonText } from "./monster-target.js";
import { playFx, fxEnabled, setFxEnabled } from "./percy-fx.js";
import { autoOpt, actWarnings } from "../campanha/scene.js";
import { targetPickerHtml, wireTargetPickers } from "../ui/target-picker.js";
import { isHungerCampaign, coatDice, cutSanity, discardItem, isInsane } from "../hunger/hunger-engine.js";
import { attackHeroHtml } from "../hunger/hunger-fx.js";
import { rollOverlay } from "../ui/dice3d.js";
import { lineFor, randomLine, PUNCH_LINES, WEAPON_LINES, MAGIC_ITEM_LINES, MONSTER_LINES, FAIL_LINES, CRIT_LINES } from "./olympus-lines.js";

let ctx = null;
const inflight = new Set();
// Sem narrador online, qualquer aba aberta na campanha aplica hits, fogo, efeitos e sangramento.
// Se as regras do Firestore ainda forem as antigas, a tentativa é negada: espera 1 min antes de tentar de novo (sem spam).
const denied = new Map();
const isDenied = (k) => (denied.get(k) || 0) > Date.now();
const markDenied = (k, e) => { if (/permission|insufficient/i.test(String((e && (e.code || e.message)) || ""))) denied.set(k, Date.now() + 60000); };

export const isPercy = (campaign) => !!(campaign && campaign.percyEnabled && campaign.diceSystem === "d20");
export const isHunger = (campaign) => isHungerCampaign(campaign);
// Percy Jackson e Jogos Vorazes compartilham o sistema de combate (testes, dano, efeitos, armas, bestiário)
export const combatOn = (campaign) => isPercy(campaign) || isHunger(campaign);
const HG_WEAPON_LINES = (n, ranged) => ranged
  ? [`${n} corta o ar e o silêncio da arena.`, `O disparo de ${n} ecoa entre as árvores.`, `Um tributo mira com ${n}, e o canhão do Capitólio ameaça soar.`]
  : [`${n} cai sobre o inimigo sem piedade.`, `O golpe de ${n} é seco e certeiro.`, `Na arena, só sobrevive quem acerta primeiro: ${n} faz o seu trabalho.`];
const cdf = (c, kind) => (c.impostor && /^(comum|ultimate|presente)$/.test(kind) ? 0.5 : 1) * (1 - levelPerks(c).ritmo);
export const godOf = (c) => (c && c.percy && GOD_BY_ID[c.percy.god]) || null;
export { EN };

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmtMs = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}:${String(r).padStart(2, "0")}`;
};
// alvos possíveis: fichas da campanha + monstros do bestiário (o jogador só vê os revelados)
const monstersNow = () => (ctx.monsters ? ctx.monsters() : []);
const allTargets = () => [...ctx.characters(), ...monstersNow()];
const canWrite = (ch) => (ch.isMonster ? ctx.isNarrator() : (ctx.isNarrator() || ctx.isMine(ch)));
const fresh = (ch) => allTargets().find((c) => c.id === ch.id) || ch;
const kindOf = (c) => (c && c.isMonster ? "monster" : undefined);
const mutateT = (c, fn) => ctx.api.mutateCharacter(ctx.campaign().id, c.id, fn, kindOf(c));
const isDead = (c) => (c.damage || 0) >= maxDamageOf(c);

export function initPercy(c){
  ctx = c;
  initMarionete({ all: allTargets, powers: commonPowers, fresh, mutate: mutateT, deliver, monsterAct, ensureModal, closeModal,
    log: (...a) => ctx.log(...a), describeError: (e, m) => ctx.describeError(e, m) });
  setInterval(tick, 1000);
}

// ============================================================
// seções da ficha
// ============================================================
const sectionTitle = (ico, text, extra = "") => `<div class="section-title">${icon(ico)}<span>${text}</span>${extra}</div>`;

const DT_ICON = { "arcano": "🔮", "mágico": "🔮", "energia": "💠", "impacto": "💥", "natural": "🌿", "necrótico": "💀", "radiante": "☀️", "elétrico": "⚡", "aquático": "💧", "luminoso": "✨", "psíquico": "🧠", "fogo": "🔥", "ígneo": "🔥", "sombrio": "🌑", "físico": "👊" };
const wasCooling = new Set();   // recargas vistas na tela, para o botão brilhar quando voltar

function actSeals(entry, act){
  const out = [], add = (t, title) => out.push(`<li title="${title}">${esc(t)}</li>`);
  const attr = (k) => ATTRS[k]?.label || ({ forca: "Força", agilidade: "Agilidade", vigor: "Vigor", carisma: "Carisma", intelecto: "Intelecto" })[k] || k;
  if (act.dmg) add(`⚔ ${act.dmg}`, "dano");
  if (act.heal || act.healS) add(`✚ ${act.heal || act.healS}`, "cura");
  if (act.dt) add(`${DT_ICON[act.dt] || "◆"} ${act.dt}`, "tipo de dano");
  if (act.rs) add(`🛡 ${attr(act.rs.a)} ${act.rs.vs === "c" ? "contra você" : "10+"}`, "teste de resistência");
  if (act.foe) add(`🎯 ${act.foe} ${act.foe > 1 ? "inimigos" : "inimigo"}`, "alvos");
  if (act.ally) add(`🤝 ${act.ally} ${act.ally > 1 ? "aliados" : "aliado"}`, "aliados");
  const cd = entry.pool ? "" : EN.cdLabel(act);
  if (cd) add(`⏱ ${cd}`, "recarga");
  return out.length ? `<ul class="pz-seals">${out.join("")}</ul>` : "";
}

function energyBar(character, now){
  const max = NRG.energyMax(character), cur = NRG.energyNow(character, now), bonus = NRG.itemEnergyBonus(character);
  const e = character.energy || { used: 0, at: now };
  return `<div class="pz-energy" data-max="${max}" data-used="${e.used}" data-at="${e.at}">
    <div class="pz-energy-head"><b>⚡ Energia Divina</b><span><b class="pz-energy-now">${cur}</b> / ${max}</span></div>
    <div class="pz-energy-track" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${cur}"><i style="width:${max ? cur / max * 100 : 0}%"></i></div>
    <small>recupera sozinha · cheia em até 5 h${bonus ? ` · +${bonus} de relíquias` : ""}</small>
  </div>`;
}
// enche a barra e libera os botões sem redesenhar a ficha
if (typeof document !== "undefined") setInterval(() => {
  document.querySelectorAll(".pz-energy").forEach((el) => {
    const max = +el.dataset.max, used = Math.max(0, +el.dataset.used - max * (Date.now() - +el.dataset.at) / NRG.ENERGY_REFILL_MS), cur = Math.floor(max - used);
    el.querySelector(".pz-energy-now").textContent = cur;
    el.querySelector("i").style.width = `${max ? cur / max * 100 : 0}%`;
    el.parentElement.parentElement.querySelectorAll("[data-en]").forEach((b) => {
      const low = +b.dataset.en > cur;
      b.classList.toggle("no-energy", low);
      if (!b.dataset.locked) b.disabled = low;
    });
  });
}, 5000);

import { CIRCE_HELP } from "./circe-help.js";

// cor de cada face do Frasco
const FACE_COLOR = { a: "#c3a6ff", b: "#ff7a45", c: "#6f7dff", d: "#ffd45e", e: "#7fe9ff" };
function flaskArt(entry, face){
  const act = face && entry.acts.find((a) => face.l.startsWith(a.l));
  const color = FACE_COLOR[act?.id] || "#3fbfa6";
  const min = face?.until ? Math.max(1, Math.ceil((face.until - Date.now()) / 60000)) : 0;
  return `<div class="flask ${face ? "on" : ""}" style="--liq:${color}">
    <svg viewBox="0 0 100 120" aria-hidden="true">
      <defs><clipPath id="flask-clip"><path d="M40 14h20v28l24 44a18 18 0 0 1-16 28H32a18 18 0 0 1-16-28l24-44z"/></clipPath></defs>
      <g clip-path="url(#flask-clip)"><path class="flask-liq" d="M-40 66q20-9 40 0t40 0 40 0 40 0 40 0v60H-40z"/>
        <circle class="bub" cx="38" cy="104" r="3"/><circle class="bub b2" cx="58" cy="108" r="4"/><circle class="bub b3" cx="50" cy="100" r="2"/></g>
      <path class="flask-glass" d="M40 14h20v28l24 44a18 18 0 0 1-16 28H32a18 18 0 0 1-16-28l24-44z"/>
      <rect class="flask-cork" x="36" y="4" width="28" height="11" rx="3"/>
      <text x="50" y="94" text-anchor="middle">${act ? act.l.split(" ")[0] : "🎭"}</text>
    </svg>
    <div><small>${face ? "Face vestida" : "Frasco cheio"}</small><b>${esc(act ? act.l.replace(/^\S+ /, "") : "Nenhuma face")}</b><span>${face ? `${min ? `⏳ ${min} min · ` : ""}pronta para estilhaçar` : "beba uma para começar"}</span></div>
  </div>`;
}
const circeTab = new Map();   // aba aberta em cada ficha
function circePanel(character, god, gift, pre){
  const list = [...god.powers.map((e) => ["comum", e]), ["ultimate", god.ult], ...(gift ? [["presente", gift]] : []),
    ...(character.fx || []).filter((f) => f.borrowGod).map((f) => ["comum", GOD_BY_ID[f.borrowGod].powers[0]])];
  const sel = list.some(([, e]) => e.id === circeTab.get(character.id)) ? circeTab.get(character.id) : list[0][1].id;
  const tabs = list.map(([, e]) => {
    const ready = e.acts.some((a) => EN.cdState(character, e, a, Date.now()).ready);
    return `<button type="button" class="circe-tab ${e.id === sel ? "on" : ""}" data-ctab="${character.id}|${e.id}"><i>${CIRCE_HELP[e.id]?.i || "✦"}</i><span>${esc(CIRCE_HELP[e.id]?.s || e.n)}</span><em class="${ready ? "ok" : ""}" title="${ready ? "pronto" : "recarregando"}"></em></button>`;
  }).join("");
  return `<section class="sheet-section pz-section circe-panel">${sectionTitle("vigor", "grimório de feitiços")}
    <div class="circe-tabs">${tabs}</div>
    ${list.map(([k, e]) => `<div class="pz-cards circe-page" data-cpage="${e.id}" ${e.id === sel ? "" : "hidden"}>${pre(k, e)}</div>`).join("")}
  </section>`;
}

// poder corrompido: rachaduras douradas (brilho por baixo, fio claro por cima, um pulso de luz correndo)
const CRACKS = ["M0 38 L34 52 46 44 71 70 66 92 94 118", "M46 44 L62 22 58 0", "M71 70 L104 62 118 74", "M300 96 L262 112 254 138 222 150 214 178", "M254 138 L276 160 300 164", "M222 150 L196 140", "M108 400 L118 366 104 346 128 318 122 300", "M128 318 L156 306 164 286", "M300 330 L272 318 268 296 244 288"];
const cracksSvg = () => `<svg class="corr-cracks" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">${["glow", "line", "run"].map((k) => CRACKS.map((d, i) => `<path class="${k}" pathLength="1" style="--i:${i}" d="${d}"/>`).join("")).join("")}</svg>`;
// o card do Correio: um selo de envelope partido com o arco-íris vazando
const correioSeal = `<div class="corr-seal" aria-hidden="true"><i></i><span>✉</span></div>`;

// Poseidon: "aquário" no topo do card, com um desenho por poder ou presente
const SEA_GLYPHS = {
  pressao: '<path d="M8 32h52M14 22h34M14 42h34"/><circle cx="72" cy="32" r="10"/>',
  mares: '<path d="M40 10C58 32 56 52 40 54S22 32 40 10ZM31 40q9 8 18 0"/>',
  cataclismo: '<path d="M6 54C14 14 50 2 66 22c-16-8-28 6-16 16 8 8 20 4 24-4-2 14-10 20-22 20Z"/>',
  tridente: '<path d="M40 58V8M22 10v12q0 14 18 14t18-14V10M34 16l6-9 6 9"/>',
  perola: '<path d="M10 36Q40-6 70 36M10 36q30 30 60 0M26 18l8 18M54 18l-8 18M40 14v22"/><circle cx="40" cy="42" r="8"/>',
  manopla_abismo: '<path d="M26 58V36L18 22l6-4 10 12V8h7v20-22h7v22-18h7v32l-8 16Z"/>',
};
function seaArt(id){
  const wave = (c) => `<svg class="${c}" viewBox="0 0 200 40" preserveAspectRatio="none"><path d="M0 20q25-16 50 0t50 0 50 0 50 0V40H0Z"/></svg>`;
  return `<div class="sea-art" aria-hidden="true">${wave("w1")}<svg class="glyph" viewBox="0 0 80 64">${SEA_GLYPHS[id] || ""}</svg>${wave("w2")}<i></i><i></i><i></i></div>`;
}

// selo lunar de cada poder e presente de Hécate
const HK_SEAL = {
  grilhoes: "M38 44a9 9 0 0 1 13 0l5 5a9 9 0 0 1-13 13M62 56a9 9 0 0 1-13 0l-5-5a9 9 0 0 1 13-13",
  pacto: "M50 26v48M28 74L50 50l22 24M38 34h24",
  encruzilhada: "M50 76V52L28 28M50 52V24M50 52l22-24M34 76h32",
  chave: "M50 24a11 11 0 1 0 .1 0M50 46v30h12M50 66h9",
  lamparina: "M50 24q18 22 0 38q-18-16 0-38M36 66h28l-5 12H41z",
  grimorio_h: "M50 34q-12-9-24-2v36q12-7 24 2q12-9 24-2V32q-12-7-24 2v36",
};
const hecateSeal = (id) => `<div class="hk-seal" aria-hidden="true"><svg viewBox="0 0 100 100"><circle class="ring" cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="39"/><path d="${HK_SEAL[id] || ""}"/></svg><i></i><i></i></div>`;

// Arte própria de cada carta de Apolo (traço dourado, só decoração).
const APOLO_ART = {
  flecha: `<circle class="sol" cx="160" cy="30" r="14"/><path class="voo" d="M8 46L138 32M138 32l-13-6m13 6l-11 9M8 46l-2-9m2 9l-4 8"/>`,
  asclepio: `<path d="M100 6v48"/><path class="voo" d="M88 52c30-6 30-14 12-18s-18-12 0-16 14-10 6-12"/><circle class="sol" cx="100" cy="7" r="4"/>`,
  sinfonia: [0,1,2].map((i) => `<path class="onda" style="--i:${i}" d="M4 ${18+i*12}q24-16 48 0t48 0t48 0t48 0"/>`).join(""),
  apoteose_solar: `<g class="raios">${Array.from({length:16},(_, i)=>`<path d="M100 30v-${i%2?20:28}" transform="rotate(${i*22.5} 100 30)"/>`).join("")}</g><circle class="sol" cx="100" cy="30" r="12"/>`,
  arco_delfos: `<circle class="halo" cx="96" cy="30" r="27"/><path class="grosso" d="M62 3q10 2 12 8q50 19 0 38q-2 6-12 8"/><path class="onda" d="M74 11L100 30 74 49"/><path class="voo" d="M52 30h112m0 0l-11-6m11 6l-11 6M52 30l-9-7m9 7l-9 7"/><path class="brilho" d="M176 12v10m-5-5h10M30 40v8m-4-4h8"/>`,
  lira: `<circle class="halo" cx="100" cy="30" r="28"/><path class="grosso" d="M78 4c-10 0-8 9-1 8c-20 24-4 42 23 42s43-18 23-42c7 1 9-8-1-8M74 17h52M86 54l-4 5h36l-4-5"/>${[0,1,2,3,4].map((i)=>`<path class="corda" style="--i:${i}" d="M${86+i*7} 17v33"/>`).join("")}${[[40,40,"♪"],[158,32,"♫"],[54,22,"♬"],[144,52,"♪"]].map(([x,y,n],i)=>`<text class="nota" style="--i:${i}" x="${x}" y="${y}">${n}</text>`).join("")}`,
  laurel: `<circle class="halo" cx="100" cy="30" r="24"/>`+[-1,1].map((s)=>`<path d="M100 55Q${100+s*50} 50 ${100+s*36} 5"/>`+[[12,52],[25,46],[34,37],[39,26],[39,15]].map(([dx,y],i)=>[-1,1].map((o)=>`<ellipse class="folha" style="--i:${i}" cx="${100+s*(dx+o*3)}" cy="${y+o*3}" rx="8" ry="3" transform="rotate(${-s*(20+i*16)+o*28} ${100+s*(dx+o*3)} ${y+o*3})"/>`).join("")).join("")).join("")+`<path class="brilho" d="M100 22v16m-8-8h16"/>`,
};
const apoloArt = (id) => `<svg class="ap-art" viewBox="0 0 200 60" aria-hidden="true">${APOLO_ART[id] || ""}</svg>`;

function entryCard(character, kind, entry, writable, now, god){
  const kindLabel = kind === "ultimate" ? "Ultimate" : kind === "presente" ? "Presente divino" : "Poder comum";
  let anyReady = !entry.acts.length;
  const help = god.id === "circe" ? CIRCE_HELP[entry.id] : null;
  const face = help && entry.id === "frasco" ? (character.fx || []).find((f) => f.group === "face" && !(f.until && f.until <= now)) : null;
  const acts = entry.acts.map((act) => {
    const st = EN.cdState(character, entry, act, now);
    const key = `${character.id}|${entry.id}|${act.id}`;
    const cost = NRG.energyCost(kind, entry, act, null, character), low = cost > NRG.energyNow(character, now);
    const noCorpse = !!act.needDefeated && !EN.drainTargets(allTargets(), character.id).length;
    const noOwl = !!act.needOwl && !owlOf(character);
    const blocked = !writable || !st.ready || noCorpse || noOwl;
    const lock = `${blocked || low ? "disabled" : ""} data-en="${cost}" ${blocked ? 'data-locked="1"' : ""}`;
    let cls = "", style = "", status = "";
    const lowCls = cost > NRG.energyNow(character, now) ? "no-energy" : "";
    if (noOwl && st.ready) status = `<span class="pz-cd manual">chame a coruja</span>`;
    else if (st.ready){
      anyReady = true;
      if (wasCooling.delete(key)) cls = "back";
    } else {
      wasCooling.add(key);
      cls = "cooling";
      if (st.until){
        const total = Math.max(st.until - now, (entry.pool ? entry.pool.rec : act.cd) * 60000);
        style = `style="--cd-total:${total}ms;--cd-gone:${-(total - (st.until - now))}ms"`;
        status = `<span class="pz-cd" data-until="${st.until}">${fmtMs(st.until - now)}</span>`;
      } else if (noCorpse && st.ready){
        status = `<span class="pz-cd manual" title="derrote uma criatura que você tenha ferido">☠ sem criatura derrotada</span>`;
      } else if (st.manual){
        status = `<span class="pz-cd manual">${st.label}</span>${writable ? `<button class="btn-mini pz-reset" data-pcd-reset="${entry.id}:${act.id}" title="recarregar">↺</button>` : ""}`;
      }
    }
    const flask = help && entry.id === "frasco";
    const hk = entry.id === "grimorio_h" && { a: ["chama", "🌖 Face da Chama"], b: ["guarda", "🌕 Face da Guardiã"], c: ["sombra", "🌘 Face da Sombra"] }[act.id];
    const head = hk ? `<h5 class="hk-face ${hk[0]}">${hk[1]}</h5>` : flask && act.id === "a" ? `<h5 class="flask-h">🎭 Vestir uma face</h5>` : flask && act.id === "f" ? `<h5 class="flask-h hit">💥 Atacar</h5>` : "";
    return `${head}<div class="pz-act-block ${flask && face?.l.startsWith(act.l) ? "worn" : ""}" ${flask ? `style="--face:${FACE_COLOR[act.id] || "#ff5ca0"}"` : ""}>${actSeals(entry, act)}<div class="pz-act-row">
      <button class="pz-act ${cls} ${lowCls}" ${style} data-pact="${kind}|${entry.id}|${act.id}" ${lock}><span>${esc(act.l)}</span> <small class="pz-cost">⚡${cost}</small></button>${status}
    </div>${help ? `<p class="circe-tip">${esc(help.a[act.id] || "")}</p>` : ""}${act.tip ? `<p class="hk-tip">${esc(act.tip)}</p>` : ""}${ARES_HELP[entry.id] ? `<p class="ares-dica">${esc(ARES_HELP[entry.id][act.id] || "")}</p>` : ""}</div>`;
  }).join("");
  let pool = "";
  if (entry.pool){
    const p = (character.cds || {})[`pool:${entry.id}`];
    const used = !p || (p.readyAt && p.readyAt <= now) ? 0 : p.used;
    const left = Math.max(0, entry.pool.n - used);
    pool = `<span class="pz-pool" aria-label="${left} de ${entry.pool.n} cargas"><b aria-hidden="true">${"●".repeat(left)}${"○".repeat(entry.pool.n - left)}</b> recarrega em ${entry.pool.rec} min</span>`;
  }
  const relic = kind === "presente" && god.id === "apolo" ? apoloArt(entry.id) : kind === "presente" && god.id !== "poseidon" ? `<div class="pz-relic" aria-hidden="true">${giftIcon(entry.id)}<i></i></div>` : "";
  const nota = entry.id === "sinfonia" ? (EN.liveFx(character, now).some((f) => String(f.l).startsWith("♫")) ? 2 : EN.liveFx(character, now).some((f) => String(f.l).startsWith("♪")) ? 1 : 0) : -1;
  const pauta = nota < 0 ? "" : `<div class="ap-pauta" role="img" aria-label="${nota} de 3 movimentos tocados">${["♪","♫","𝄞"].map((n, i) => `<i class="${i < nota ? "on" : i === nota ? "next" : ""}">${n}</i>`).join("")}</div>`;
  return `<article class="pz-card kind-${kind} ${god.id === "apolo" ? `apolo apolo-${entry.id}` : ""} ${god.id === "zeus" ? `zeus zeus-${entry.id}` : ""} ${help ? `circe circe-${entry.id}` : ""} ${god.id === "poseidon" ? `poseidon poseidon-${entry.id}` : ""} ${god.id === "hecate" ? `hecate hk-${entry.id}` : ""} ${god.id === "atena" ? `atena atena-${entry.id}` : ""} ${god.id === "afrodite" ? `afrodite afrodite-${entry.id}` : ""} ${ARES_HELP[entry.id] ? `ares ares-${entry.id}` : ""} ${anyReady ? "is-ready" : "is-spent"}${entry.corrupt ? " corrupted" : ""}">
    ${entry.corrupt ? cracksSvg() : ""}
    <span class="pz-mark" aria-hidden="true">${god.ico}</span>
    ${relic}
    ${god.id === "poseidon" ? seaArt(entry.id) : ""}
    ${god.id === "hecate" ? hecateSeal(entry.id) : ""}
    <header><b class="pz-name">${esc(entry.n)}${character.upgrades?.powers?.[entry.id] ? ` <small>nv ${character.upgrades.powers[entry.id]}</small>` : ""}</b><span class="pz-kind">${kind === "presente" ? "único na campanha" : kindLabel}</span>${costBadge(entry)}</header>
    ${entry.corrupt ? `<span class="corr-tag">⚠ Poder corrompido</span>${correioSeal}` : ""}
    <span class="pz-tags">${esc(entry.tags)}</span>${god.id === "apolo" && kind !== "presente" ? apoloArt(entry.id) : ""}${pauta}
    ${help && entry.id !== "frasco" ? `<div class="circe-orb" aria-hidden="true">${help.i}</div>` : ""}
    <p class="pz-desc">${esc(EN.asRounds(entry.d))}</p>
    ${help && entry.id === "frasco" ? flaskArt(entry, face) : ""}
    ${help ? `<details class="circe-info"><summary>ℹ️ Como funciona</summary><div class="circe-how">${help.how.map((h) => `<span>${esc(h)}</span>`).join("")}</div></details>` : ""}
    <details class="pz-fx"><summary>${ARES_HELP[entry.id] ? "Regras completas" : "ver efeitos"}</summary><ul>${entry.fx.map((l) => `<li>${esc(EN.asRounds(l))}</li>`).join("")}</ul></details>
    ${pool}
    <div class="pz-acts">${acts}</div>
    ${entry.id === "fios" ? puppetPanel(character, writable) : ""}
  </article>`;
}

export function fxChips(character, writable, now, opts = {}){
  let list = EN.liveFx(character, now);
  list = list.filter((f) => f.tag !== "hg_cooldown_fire" && f.tag !== "hg_cooldown_bowl");
  if (opts.noSched) list = list.filter((f) => !(f.sched && f.sched.length));     // efeitos com agenda ganham linha do tempo própria
  if (!list.length) return "";
  return `<div class="pz-fx-list">${list.map((f) => {
    const bits = [];
    if (f.fight) bits.push(`<em>até o fim da iniciativa</em>`);
    else if (f.rounds != null) bits.push(`<em>⏱ ${f.rounds} rod.</em>`);
    else if (f.until || f.ends) bits.push(`<em class="pz-timer" data-until="${f.until || f.ends}">${fmtMs((f.until || f.ends) - now)}</em>`);
    if (f.acts != null) bits.push(`<em>${f.acts} ${f.acts === 1 ? "ação" : "ações"}</em>`);
    if (f.limit) bits.push(`<em title="prazo máximo fora da iniciativa">⌛ <span class="pz-timer" data-until="${f.limit}">${fmtMs(f.limit - now)}</span></em>`);
    if (EN.actionBlockers({ fx: [f] }, now).length) bits.push(`<em>⛔ bloqueia ação</em>`);
    if (f.hits != null) bits.push(`<em>${f.hits} golpe${f.hits === 1 ? "" : "s"}</em>`);
    if (f.absorb != null) bits.push(`<em>barreira ${f.absorb}</em>`);
    if (f.sched && f.sched.length) { const nx = Math.min(...f.sched.map((e) => e.at)); bits.push(`<em class="pz-timer" data-until="${nx}" title="próxima etapa">⏱ ${fmtMs(nx - now)}</em>`); }
    if (f.dr != null) bits.push(`<em>-${f.dr} por golpe</em>`);
    if (f.decoy > 0) bits.push(`<em title="cada imagem absorve um golpe inteiro">🪞 ${f.decoy} ${f.decoy === 1 ? "imagem" : "imagens"}</em>`);
    if (f.vuln > 1) bits.push(`<em title="o dano que chega ao corpo é multiplicado">💔 dano ×${String(f.vuln).replace(".", ",")}</em>`);
    if (f.burn) bits.push(`<em title="dano do próximo tique (a cada ${f.burn.poison ? "10 min, ou a cada rodada na iniciativa" : `${f.burn.every}s`})">${f.burn.poison ? "🐍" : "🔥"} próximo -${EN.burnNext(f)}</em>`);
    if (f.burn && f.tried) bits.push(`<em title="só dá para tentar uma vez">já tentou ${f.burn.poison ? "expelir" : "apagar"}</em>`);
    const atn = !f.bad && /^(Análise Absoluta|Arsenal da Deusa|Coruja de Atena|Campo de Batalha Perfeito|Égide de Atena|Elmo da Coruja)$/.test(f.src || "");
    if (f.vs?.ids?.length) {
      const names = allTargets().filter((c) => f.vs.ids.includes(c.id)).map((c) => esc(c.fullName));
      if (names.length) bits.push(`<em class="atn-marks">🎯 contra ${names.join(", ")}</em>`);
    }
    return `<span class="pz-fxchip ${atn ? "atn " : ""}${f.bad ? "bad" : "good"}${f.look ? ` afro afro-${esc(f.look)}` : ""}" title="${esc(f.src || "")}">
      <span class="pz-fxl">${esc(f.l)}</span>${bits.join("")}
      ${writable && f.burn && !f.tried ? `<button class="btn-mini" data-fx-douse="${f.id}" title="${f.burn.poison ? "uma única tentativa: teste de Vigor (Difícil, 15+) para expelir o veneno" : "uma única tentativa: teste de Agilidade (Normal, 10+) para apagar o fogo"}">${f.burn.poison ? "🤢 expelir" : "🧯 apagar"}</button>` : ""}
      ${writable && f.acts != null ? `<button class="btn-mini" data-fx-act="${f.id}" title="gastar 1 ação">-1</button>` : ""}
      ${writable ? `<button class="btn-mini" data-fx-del="${f.id}" title="remover">✕</button>` : ""}
    </span>`;
  }).join("")}</div>`;
}

// seções específicas do sistema (substituem "necessidades" e "perfil")
export function percySections(character){
  const now = Date.now();
  const writable = canWrite(character);
  const god = godOf(character);
  if (!god) {
    return `<section class="sheet-section pz-section">
      ${sectionTitle("shield", "parente divino")}
      <p class="pz-empty">Esta ficha ainda não tem um parente divino.${ctx.isMine(character) ? " Clique em ✎ no topo da ficha para escolher o seu." : " O dono da ficha precisa escolher um."}</p>
    </section>`;
  }
  const pre = (kind, entry) => entryCard(character, kind, entry, writable, now, god);
  const gift = god.gifts.find((g) => g.id === character.percy.gift);
  return `
    <section class="sheet-section pz-section">
      ${sectionTitle("shield", "parente divino")}
      <div class="pz-god">
        <span class="pz-medal">${god.ico}</span>
        <div><b class="pz-god-name">${esc(god.n)}</b><small>${esc(god.tit)} · ${esc(god.dom)}</small></div>
      </div>
    </section>
    <section class="sheet-section pz-section">${energyBar(character, Date.now())}</section>
    ${god.id === "atena" ? atenaRoost(character, owlOf(character)) : ""}
    ${god.id === "circe" ? circePanel(character, god, gift, pre) : `<section class="sheet-section pz-section">
      ${sectionTitle("vigor", "poderes")}
      <div class="pz-cards">${god.powers.map((p) => pre("comum", p)).join("")}${(character.fx || []).filter((f) => f.borrowGod).map((f) => pre("comum", GOD_BY_ID[f.borrowGod].powers[0])).join("")}</div>
    </section>
    <section class="sheet-section pz-section">
      ${sectionTitle("vigor", "ultimate")}
      <div class="pz-cards">${pre("ultimate", god.ult)}</div>
    </section>
    <section class="sheet-section pz-section">
      ${sectionTitle("shield", "presente divino")}
      <div class="pz-cards">${gift ? pre("presente", gift) : `<p class="pz-empty">presente não encontrado.</p>`}</div>
    </section>`}
    <section class="sheet-section pz-section">
      ${sectionTitle("dice", "combate")}
      <div class="pz-acts pz-punch"><div class="pz-act-row"><button class="pz-act" data-pact="punch|punch|punch" ${writable ? "" : "disabled"}>👊 Soco<small>${character.impostor ? impStats(character.impostor.c || 0).punch : "1d4"} + Força</small></button></div>
      <span class="pz-hint">armas, armaduras e objetos mágicos ficam no inventário.</span></div>
    </section>`;
}

const spentLabel = (s) => `<b>${esc(s.l)}</b> (${s.left > 0 ? `restam ${s.left}` : "acabou"})`;

// ação feita fora do modal de poderes (usar item, testar atributo na ficha): gasta os efeitos que ela usa
export async function spendActionFx(character, usage = {}){
  try {
    const camp = ctx && ctx.campaign();
    if (!camp || !combatOn(camp) || !character) return;
    const cur = fresh(character);
    if (!EN.spendFx(cur, usage).spent.length) return;
    let res = null;
    await mutateT(cur, (data) => { res = EN.spendFx(data, usage, Date.now()); return res.spent.length ? { fx: res.fx } : null; });
    if (res && res.spent.length) ctx.log("⏳", `<b>${esc(cur.fullName)}</b> gastou ação de: ${res.spent.map(spentLabel).join("; ")}.`);
  } catch (e) { console.error("percy spendActionFx:", e); }
}

// Confere e consome atomicamente uma ação perdida por condição incapacitante.
// attempt { kind, entry, act }: a pessoa tentou um poder ou presente. Mesmo bloqueada, ele gasta
// Energia Divina e entra em recarga. Itens, soco e testes não gastam nada.
const POWER_KINDS = new Set(["comum", "presente", "ultimate"]);

export async function checkActionAllowed(character, authoritative = false, attempt = null){
  const camp = ctx && ctx.campaign();
  if (!camp || !isPercy(camp) || !character) return true;
  const cur = fresh(character);
  if (!EN.actionBlockers(cur).length && !authoritative) return true;
  // no combate, o bloqueio vale a rodada inteira e não gasta energia nem recarga
  if (camp.combat?.on && !cur.isMonster && EN.actionBlockers(cur).length) return useSlot(cur);
  const power = attempt && !cur.isMonster && POWER_KINDS.has(attempt.kind) ? attempt : null;
  let blocked = [], left = [], spent = null;
  try {
    await mutateT(cur, (data) => {
      const now = Date.now();
      const res = EN.consumeBlockedAction(data, now);
      blocked = res.blocked;
      spent = null;   // a transação pode repetir
      if (!blocked.length) return null;
      left = EN.actionBlockers({ fx: res.fx }, now);
      const patch = { fx: res.fx };
      if (power) {
        const nrg = NRG.energyCost(power.kind, power.entry, power.act, null, data);
        if (EN.cdState(data, power.entry, power.act, now).ready && nrg <= NRG.energyNow(data, now)) {
          patch.cds = EN.startCd(data.cds, power.entry, power.act, now, cdf(data, power.kind));
          if (nrg) patch.energy = NRG.spendEnergy(data, nrg, now);
          const after = EN.cdState({ cds: patch.cds }, power.entry, power.act, now);
          spent = { nrg, cooling: !after.ready };
        }
      }
      return patch;
    });
  } catch (e) {
    console.error("percy action blocker:", e);
    blocked = EN.actionBlockers(cur);
    if (!blocked.length) {
      showAlert("Não foi possível confirmar se a ação está liberada. A ação não foi executada.");
      return false;
    }
    showAlert(`⛔ ${cur.fullName} está impedido de agir por: ${blocked.map((f) => f.l).join("; ")}.\n\nNão foi possível registrar a tentativa: nada foi gasto e o bloqueio continua. Confira a conexão e tente de novo.`, { title: "/bin/acao_bloqueada" });
    return false;
  }
  if (!blocked.length) return true;
  const names = blocked.map((f) => esc(f.l)).join("; ");
  const who = `<b>${esc(cur.fullName)}</b>`;
  const cost = spent ? [spent.nrg ? `${spent.nrg} de Energia Divina` : "", spent.cooling ? "a recarga" : ""].filter(Boolean).join(" e ") : "";
  ctx.log("⛔", `${who} perdeu a ação por: ${names}.${cost ? ` <b>${esc(power.act.l)}</b> consumiu ${cost}.` : ""}`);
  showBlocked(cur, blocked, left, attempt, spent);
  return false;
}

// aviso detalhado de ação perdida
function showBlocked(character, blocked, left, attempt, spent){
  const foe = character.isMonster ? "o outro lado" : "o inimigo";
  let result;
  if (spent) {
    const parts = [];
    if (spent.nrg) parts.push(`gastou ${spent.nrg} de Energia Divina`);
    if (spent.cooling) parts.push("entrou em recarga");
    result = `"${attempt.act.l}" não teve efeito, mas ${parts.join(" e ") || "a ação foi perdida"}.`;
  } else if (attempt && attempt.kind === "item") {
    result = "Nada do inventário foi gasto (item, munição e cargas continuam iguais). Você apenas não agiu.";
  } else {
    result = "Nada foi gasto. Você apenas não agiu.";
  }

  let release;
  const acts = Math.max(0, ...left.map((f) => f.acts || 0));
  const fixed = left.filter((f) => f.acts == null);
  if (fixed.length) {
    const until = fixed.every((f) => f.until || f.limit) ? Math.max(...fixed.map((f) => f.until || f.limit)) : 0;
    release = `Você continua bloqueado. Desperdiçar ações não remove ${fixed.map((f) => f.l).join("; ")}: ${until ? `só sai quando o tempo acabar (faltam ${fmtMs(until - Date.now())})` : "só sai quando o efeito for removido"}.`;
    if (acts) release += ` Além disso, falta desperdiçar ${acts} ${acts === 1 ? "ação" : "ações"}.`;
  } else if (acts) {
    release = `Você continua bloqueado: falta desperdiçar ${acts} ${acts === 1 ? "ação" : "ações"}. O bloqueio só sai assim.`;
  } else {
    release = `O bloqueio saiu porque você desperdiçou esta ação. Ele só sai desse jeito. Aguarde ${foe} agir antes de tentar de novo.`;
  }

  showAlert(`⛔ ${character.fullName} perdeu a ação\n\nCausa: ${blocked.map((f) => f.l).join("; ")}.`, {
    title: "/bin/acao_bloqueada",
    sticky: true,
    sections: [
      fixed.length
        ? { h: "Você não pode agir enquanto este efeito durar.", t: "Não tente outra ação: tentar de novo não encurta o bloqueio e um poder ou presente ainda gasta energia e recarga.", strong: true }
        : { h: `Você não pode mais agir até ${foe} agir.`, t: `Passe a vez agora e só tente outra ação depois que ${foe} agir.`, strong: true },
      { h: "O que esta tentativa gastou", t: result },
      { h: "Quando o bloqueio sai", t: release },
    ],
  });
}

// ---------- efeitos ativos: painel em destaque no topo do Resumo ----------
function liveEffects(character, now){
  return EN.liveFx(character, now).filter((f) => f.tag !== "hg_cooldown_fire" && f.tag !== "hg_cooldown_bowl");
}

// resumo curto para o cabeçalho da ficha (visível mesmo com a ficha recolhida)
export function percyFxSummary(character){
  const list = liveEffects(character, Date.now());
  return { n: list.length, bad: list.filter((f) => f.bad).length };
}

// cartão do veneno: frasco que esvazia, as doses que faltam e como se curar
function poisonCard(character, f, writable, now){
  const { d = 3, g = 0, every = 600 } = f.burn, done = f.burnTicks || 0;
  const total = Math.max(done, Math.round(3600 / every));
  const left = total - done, next = f.burnStart + (done + 1) * every * 1000;
  const doses = Array.from({ length: total }, (_, i) => `<li class="${i < done ? "gone" : i === done ? "next" : ""}"><i></i><span>${d + g * i}</span></li>`).join("");
  const when = !left ? "O veneno já fez todo o estrago que podia."
    : f.rounds != null ? `<b>-${EN.burnNext(f)}</b> quando a rodada virar`
    : next <= (f.until || next) ? `<b>-${EN.burnNext(f)}</b> em <b class="pz-timer" data-until="${next}">${fmtMs(next - now)}</b>` : "O efeito está no fim.";
  const have = (character.items || []).filter((it) => isAntidote(it) && (it.quantity ?? 1) > 0 && !it.broken && !(it.mg?.charges <= 0));
  const canUse = writable && combatOn(ctx.campaign());
  const cures = have.map((it) => canUse ? `<button type="button" class="vn-cure" data-pitem-use="${it.id}">Usar ${esc(it.name)}</button>` : `<b class="vn-cure">${esc(it.name)}</b>`).join("");
  return `<article class="vn" style="--fill:${(left / total).toFixed(2)}" aria-label="envenenado">
    <header class="vn-head">
      <span class="vn-vial" aria-hidden="true"><span class="vn-liquid"><i></i><i></i><i></i></span></span>
      <div><h4>Veneno nas veias</h4><p>Força -2 e todo dano que você recebe vale ×${String(f.vuln || 1).replace(".", ",")}</p></div>
      ${f.rounds != null ? `<span class="vn-time">${f.rounds} rod.</span>` : f.until ? `<span class="vn-time pz-timer" data-until="${f.until}">${fmtMs(f.until - now)}</span>` : ""}
      ${writable ? `<button type="button" class="vn-x" data-fx-del="${f.id}" title="remover o efeito" aria-label="remover o veneno">✕</button>` : ""}
    </header>
    <ol class="vn-doses" aria-label="dano de cada dose">${doses}</ol>
    <p class="vn-next">${when}</p>
    <div class="vn-cures">
      <h5>Como se curar</h5>
      ${have.length ? `<div>${cures}</div>` : "<p>Sem antídoto na mochila. Peça a um aliado para usar um em você.</p>"}
      ${writable ? (f.tried ? `<p class="vn-tried">Você já tentou expelir. Agora só um antídoto.</p>` : `<button type="button" class="vn-expel" data-fx-douse="${f.id}">🤢 Expelir o veneno <small>Vigor 15+, uma tentativa</small></button>`) : ""}
      <details><summary>Quais itens servem?</summary><p>${esc(ANTIDOTE_NAMES().join(", "))}.</p></details>
    </div>
  </article>`;
}

export function percyEffects(character){
  const now = Date.now();
  const list = liveEffects(character, now);
  if (!list.length) return "";
  const writable = canWrite(character);
  const bad = list.filter((f) => f.bad).length;
  const card = (f) => {
    const pills = [];
    if (f.fight) pills.push(`<span class="fx-pill fx-time">⏱ até o fim da iniciativa</span>`);
    else if (f.rounds != null) pills.push(`<span class="fx-pill fx-time" title="rodadas restantes">⏱ <b>${f.rounds} rod.</b></span>`);
    else if (f.until || f.ends) pills.push(`<span class="fx-pill fx-time" title="tempo restante">⏱ <b class="pz-timer" data-until="${f.until || f.ends}">${fmtMs((f.until || f.ends) - now)}</b></span>`);
    if (f.limit) pills.push(`<span class="fx-pill fx-time" title="prazo máximo fora da iniciativa">⌛ some em <b class="pz-timer" data-until="${f.limit}">${fmtMs(f.limit - now)}</b></span>`);
    if (f.sched && f.sched.length) { const nx = Math.min(...f.sched.map((e) => e.at)); pills.push(`<span class="fx-pill fx-time" title="próxima etapa">⏱ próx. etapa <b class="pz-timer" data-until="${nx}">${fmtMs(nx - now)}</b></span>`); }
    if (f.acts != null) pills.push(`<span class="fx-pill">${f.acts} ${f.acts === 1 ? "ação" : "ações"}</span>`);
    if (EN.actionBlockers({ fx: [f] }, now).length) pills.push(`<span class="fx-pill">⛔ bloqueia ação</span>`);
    if (f.hits != null) pills.push(`<span class="fx-pill">${f.hits} golpe${f.hits === 1 ? "" : "s"}</span>`);
    if (f.absorb != null) pills.push(`<span class="fx-pill">🛡 barreira ${f.absorb}</span>`);
    if (f.dr != null) pills.push(`<span class="fx-pill">−${f.dr} por golpe</span>`);
    if (f.decoy > 0) pills.push(`<span class="fx-pill" title="cada imagem absorve um golpe inteiro">🪞 ${f.decoy} ${f.decoy === 1 ? "imagem" : "imagens"}</span>`);
    if (f.vuln > 1) pills.push(`<span class="fx-pill">💔 dano ×${String(f.vuln).replace(".", ",")}</span>`);
    if (f.burn) pills.push(`<span class="fx-pill">${f.burn.poison ? "🐍" : "🔥"} próximo -${EN.burnNext(f)}</span>`);
    if (f.burn && f.tried) pills.push(`<span class="fx-pill">já tentou ${f.burn.poison ? "expelir" : "apagar"}</span>`);
    return `<article class="fx-card ${f.bad ? "bad" : "good"}">
      <span class="fx-ico" aria-hidden="true">${f.bad ? "☠" : "✦"}</span>
      <div class="fx-body">
        <b class="fx-name">${esc(f.l)}</b>
        ${f.src ? `<small class="fx-src">${esc(f.src)}</small>` : ""}
        ${EN.fxSpendHint(f) ? `<small class="fx-hint">⏳ ${esc(EN.fxSpendHint(f))}</small>` : ""}
        ${pills.length ? `<div class="fx-pills">${pills.join("")}</div>` : ""}
      </div>
      ${writable ? `<div class="fx-actions">
        ${f.burn && !f.tried ? `<button class="btn-mini" data-fx-douse="${f.id}" title="${f.burn.poison ? "uma única tentativa: teste de Vigor (Difícil, 15+)" : "uma única tentativa: teste de Agilidade (Normal, 10+)"}">${f.burn.poison ? "🤢 expelir" : "🧯 apagar"}</button>` : ""}
        ${f.acts != null ? `<button class="btn-mini" data-fx-act="${f.id}" title="gastar 1 ação">-1 ação</button>` : ""}
        <button class="btn-mini" data-fx-del="${f.id}" title="remover o efeito" aria-label="remover ${esc(f.l)}">✕</button>
      </div>` : ""}
    </article>`;
  };
  return `<section class="sheet-section fx-panel ${bad ? "has-bad" : ""}" aria-label="efeitos ativos">
    <div class="section-title">${icon("activity")}<span>efeitos ativos</span><em class="fx-count">${list.length}</em></div>
    ${list.filter((f) => f.burn?.poison).map((f) => poisonCard(character, f, writable, now)).join("")}
    <div class="fx-grid">${list.filter((f) => !f.burn?.poison).map(card).join("")}</div>
  </section>`;
}

// personalidade: vai na aba Perfil da ficha
export function percyPersonality(character){
  return `<div class="pz-personality"><span class="trait-chip-label">${icon("user")} personalidade</span><p>${esc(character.personality || "—")}</p></div>`;
}

// ---------- dracmas de ouro: saldo no cabeçalho + bolsa acima das abas ----------
// moeda cunhada: aro serrilhado, coroa de louros e o delta. Só cores chapadas (ids de gradiente repetidos quebram em SVG oculto)
const LEAVES = [35, 60, 85, 110, 135].flatMap((a) => [a, -a]).map((a) => `<ellipse cx="32" cy="51" rx="4.6" ry="1.9" transform="rotate(${a} 32 32) rotate(${a > 0 ? 28 : -28} 32 51)"/>`).join("");
const COIN = `<svg class="dr-coin" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#8a6a14"/><circle cx="32" cy="32" r="29" fill="none" stroke="#f3da85" stroke-width="3" stroke-dasharray="2 2.04"/><circle cx="32" cy="32" r="26" fill="#d4af37"/><path d="M10 27A23 23 0 0 1 45 13" fill="none" stroke="#fbeeb4" stroke-width="3" stroke-linecap="round"/><path d="M54 37A23 23 0 0 1 19 51" fill="none" stroke="#9a7a1c" stroke-width="3" stroke-linecap="round"/><g fill="#6b5010">${LEAVES}</g><path d="M32 19 43.5 40h-23Z" fill="none" stroke="#4a3808" stroke-width="4" stroke-linejoin="round"/></svg>`;
const fmtDr = (n) => Number(n || 0).toLocaleString("pt-BR");
const drSeen = new Map();   // ficha → { n, delta, at } para mostrar o ganho/gasto recente
const drDraft = new Map();  // ficha → { to, amt } digitado, para um re-render não apagar
const drOpen = new Map();   // ficha → formulário aberto na bolsa ("send" | "set"), sobrevive ao re-render

function drChange(character){
  const n = character.drachmas || 0, now = Date.now();
  let s = drSeen.get(character.id);
  if (!s) s = { n, delta: 0, at: 0 };
  else if (s.n !== n) s = { n, delta: n - s.n, at: now };
  drSeen.set(character.id, s);
  return now - s.at < 6000 ? s.delta : 0;
}
const deltaHtml = (d) => d ? `<span class="dr-delta ${d > 0 ? "up" : "down"}">${d > 0 ? "+" : "−"}${fmtDr(Math.abs(d))}</span>` : "";

// selo do cabeçalho: visível mesmo com a ficha recolhida
export function percyPurseBadge(character){
  const n = character.drachmas || 0, d = drChange(character);
  return `<div class="dr-badge${d ? " changed" : ""}" title="${fmtDr(n)} dracmas de ouro" aria-label="${fmtDr(n)} dracmas de ouro">
    ${COIN}<span class="dr-badge-txt"><b>${fmtDr(n)}</b><small>dracmas</small></span>${deltaHtml(d)}</div>`;
}

// bolsa: fica acima das abas, à vista em qualquer uma delas
export function percyPurse(character){
  const n = character.drachmas || 0, d = drChange(character);
  const others = canWrite(character) ? ctx.characters().filter((c) => c.id !== character.id) : [];
  const narrator = ctx.isNarrator();
  const open = drOpen.get(character.id);
  const tab = (id, label) => `<button type="button" class="dr-btn dr-toggle${open === id ? " on" : ""}" data-dr-toggle="${id}" aria-expanded="${open === id}">${label}</button>`;
  const draft = drDraft.get(character.id) || {};
  const amt = draft.amt || "";
  const off = n > 0 ? "" : "disabled";
  return `<section class="dr-purse${d ? " changed" : ""}" aria-label="bolsa de dracmas">
    <div class="dr-main">
      ${COIN}
      <div class="dr-total"><b>${fmtDr(n)}</b><span>dracmas de ouro ${deltaHtml(d)}</span></div>
      <div class="dr-actions">${others.length ? tab("send", "Enviar") : ""}${narrator ? tab("set", "Ajustar") : ""}</div>
    </div>
    ${others.length ? `<div class="dr-form" data-dr-form="send" ${open === "send" ? "" : "hidden"}>
      <label class="dr-field">Para<select class="modal-select" data-drachma-to>${others.map((c) => `<option value="${esc(c.id)}" ${c.id === draft.to ? "selected" : ""}>${esc(c.fullName)}</option>`).join("")}</select></label>
      <div class="dr-qty">
        <button type="button" class="dr-btn" data-dr-step="-1" aria-label="uma a menos" ${off}>−</button>
        <input type="number" class="dr-input" min="1" max="${n}" step="1" inputmode="numeric" placeholder="0" aria-label="quantidade" value="${esc(String(amt))}" data-drachma-amt ${off}>
        <button type="button" class="dr-btn" data-dr-step="1" aria-label="uma a mais" ${off}>+</button>
      </div>
      <div class="dr-chips">${[10, 50, 100].map((v) => `<button type="button" class="dr-btn" data-dr-quick="${v}" ${n >= v ? "" : "disabled"}>${v}</button>`).join("")}<button type="button" class="dr-btn" data-dr-quick="${n}" ${off}>Tudo</button></div>
      <p class="dr-left" data-dr-left aria-live="polite"></p>
      <button type="button" class="dr-btn dr-go" data-drachma-send ${off}>Enviar dracmas</button>
    </div>` : ""}
    ${narrator ? `<div class="dr-form" data-dr-form="set" ${open === "set" ? "" : "hidden"}>
      <label class="dr-field">Novo saldo<input type="number" class="dr-input" min="0" inputmode="numeric" data-drachma-input value="${n}"></label>
      <button type="button" class="dr-btn dr-go" data-drachma-set>Definir saldo</button>
    </div>` : ""}
  </section>`;
}

// na aba Resumo fica só o nível
export function percyDrachmas(character, canChoose){ return levelBadge(character, canChoose); }

// bônus/penalidade de efeitos ao lado do atributo
export function attrBadge(character, key){
  if (!combatOn(ctx.campaign())) return "";
  const m = EN.fxMod(character, key);
  return m ? `<span class="pz-mod ${m > 0 ? "up" : "down"}" title="efeitos ativos">${m > 0 ? "+" : ""}${m}</span>` : "";
}
export const attrBonusOf = (character, key) => (combatOn(ctx.campaign()) ? EN.fxMod(character, key) : 0);

// ---------- itens do inventário ----------
// "etiquetas" do item (dano, sangramento, munição, durabilidade...): devolve só os chips; quem chama coloca no .item-tags
export function itemMeta(item, character){
  return (item.upLvl ? `<span class="pz-mod up">nv ${item.upLvl}</span>` : "") + itemTags(item, character);
}
function itemTags(item, character){
  const chips = [];
  const chip = (cls, html, title) => chips.push(`<span class="item-tag ${cls}"${title ? ` title="${esc(title)}"` : ""}>${html}</span>`);
  if (item.atk) {
    const a = item.atk;
    chip("dmg", `🎲 ${esc(a.coated ? coatDice(a.dmg) : a.dmg)}`, "dano");
    chip("", `${attrLabel(a.attr)}`, "atributo do teste");
    chip("", a.range === "ranged" ? "🎯 à distância" : "✊ corpo a corpo");
    if (a.bleed > 0) chip("bleed", `🩸 ${a.bleed}%`, "chance de causar sangramento");
    else if (a.bleed === 0) chip("mute", "sem sangramento");
    if (a.ammo != null) chip(a.ammo <= 0 ? "bad" : "", `🏹 ${a.ammo}/${a.ammoMax ?? a.ammo}`, "munição");
    if (a.coated) chip("poison", "🖤 envenenada: +1 dado", "o próximo ataque causa +1 dado de dano");
  }
  if (isPercy(ctx.campaign()) && wears(item)) {
    const left = durLeft(item), max = durMax(item);
    if (!left) chip("bad", "💥 quebrado: precisa de conserto");
    else chip(left <= max * 0.25 ? "bad" : "", `🔧 ${left}/${max}${item.wear < 0 ? ` · ✨ têmpera ${-item.wear}` : ""}`, "durabilidade");
  }
  if (item.def) {
    if (item.def.broken) chip("bad", "💥 quebrado");
    else {
      chip("", `🛡️ absorve ${item.def.absorb}`, "dano absorvido por golpe");
      chip("", `🔧 ${item.def.hp}/${item.def.hpMax}`, "durabilidade");
      if (EN.isDefenseEquipped(item, character && character.items || [])) chip("good", item.category === "escudo" ? "✔ escudo equipado" : "✔ armadura equipada");
    }
  }
  if (item.mg) {
    const en = NRG.energyCost("item", null, null, item, character);
    if (en && isPercy(ctx.campaign())) chip("mute", `⚡ ${en} de energia`, "Energia Divina gasta ao usar");
    {
      const raw = String(item.mg.text || ""), cut = raw.indexOf(": ");
      const head = cut > 0 && cut <= 34 ? raw.slice(0, cut) : "", body = head ? raw.slice(cut + 2) : raw;
      const extra = item.mg.dmg && !raw.includes(item.mg.dmg) ? ` · ${item.mg.dmg}` : "";
      chip("magic wide", `<span class="eff-ico" aria-hidden="true">✨</span><span class="eff-txt">${head ? `<b>${esc(head)}</b>` : ""}${esc(body + extra)}</span>`);
    }
    if (item.broken || (item.mg.charges != null && item.mg.charges <= 0)) chip("bad", item.mg.recharge ? "⏳ recarregando" : item.mg.repair ? "🪫 esgotado" : "💥 quebrado", item.mg.recharge ? "volta 5 h após o primeiro uso" : "os usos acabaram");
    else if (item.mg.charges != null) chip("", `🔋 ${item.mg.charges}/${item.mg.chargesMax ?? item.mg.charges} usos`, "usos restantes");
    if (item.mg.repair && !(item.broken || (item.mg.charges != null && item.mg.charges <= 0))) chip("good", "🔧 conserta armas, magia e defesas", "1d6 + 4 + 2×Intelecto de durabilidade");
    else if (item.mg.consume) chip("mute", "uso único", "consome 1 unidade ao usar");
  }
  if (item.category === "cura" && item.healPct) chip("good", `💉 cura ${item.healPct}%`, "reduz este % de dano ao usar");
  return chips.join("");
}
const attrLabel = EN.attrLabel;

export function itemActions(item, character){
  if (!combatOn(ctx.campaign()) || !canWrite(character)) return "";
  const out = [];
  if (item.category === "cura" && isPercy(ctx.campaign()) && item.quantity > 0) out.push(`<button class="btn-mini pz-use" data-pitem-use="${item.id}">💉 usar</button>`);
  if (item.atk) out.push(item.atk.ammo != null && item.atk.ammo <= 0 ? `<button class="btn-mini pz-use" disabled title="sem munição">⚔ sem munição</button>` : `<button class="btn-mini pz-use" data-pitem-use="${item.id}">⚔ atacar</button>`);
  if (item.fix) {
    if (item.uses) out.push(`<span class="item-tag">🔧 ${item.uses} usos</span>`);
    out.push(`<button class="btn-mini pz-use" data-fix-item="${item.id}">🔧 usar em…</button>`);
  }
  if (item.mg && item.mg.repair) {
    const out0 = item.broken || (item.mg.charges != null && item.mg.charges <= 0);
    out.push(out0 ? `<button class="btn-mini pz-use" disabled title="o kit se esgotou">🔧 esgotado</button>`
      : `<button class="btn-mini pz-use" data-kit-open="${item.id}" title="consertar uma peça (sua ou de um aliado)">🔧 consertar</button><button class="btn-mini" data-pitem-use="${item.id}" title="improvisar uma engenhoca: +3 Intelecto por 10 min (gasta 1 uso)">⚙ engenhoca</button>`);
  } else if (item.mg) out.push(item.broken || (item.mg.charges != null && item.mg.charges <= 0) ? `<button class="btn-mini pz-use" disabled title="sem cargas">${item.mg.recharge ? "⏳ recarregando" : "💥 quebrado"}</button>` : (item.mg.modes || [{ id: "use", l: "usar" }]).map((m) => `<button class="btn-mini pz-use" data-pitem-use="${item.id}" data-mode="${m.id}" title="${esc(m.text || "")}">✨ ${esc(m.l)}</button>`).join(""));
  if (item.atk && item.atk.ammo != null && ctx.isNarrator() && item.atk.ammo < (item.atk.ammoMax ?? item.atk.ammo)) out.push(`<button class="btn-mini" data-pitem-reload="${item.id}" title="repõe a munição desta arma">↻ repor munição</button>`);
  if (item.def && !item.def.broken) out.push(`<button class="btn-mini" data-pitem-equip="${item.id}" title="uma armadura e um escudo; equipar outra peça do mesmo tipo substitui a atual">${EN.isDefenseEquipped(item, character.items || []) ? "tirar" : "equipar"}</button>`);
  if (ctx.isNarrator() && repairable(item)) out.push(`<button class="btn-mini" data-pitem-repair="${item.id}" title="narrador: restaura toda a durabilidade, sem gastar o kit">reparar tudo</button>`);
  if (repairable(item) && (character.items || []).some(kitUsable))
    out.push(`<button class="btn-mini pz-use" data-pitem-fix="${item.id}" title="usa 1 uso do Kit de Ferramentas de Hefesto para restaurar durabilidade">🔧 consertar</button>`);
  return out.join("");
}

// controles extras do narrador
export function narratorControls(character){
  return `<div class="damage-tool"><span class="damage-tool-label">poderes e presentes</span>
    <button class="btn-mini" data-pcd-all>↺ recarregar tudo</button></div>`;
}

// ============================================================
// ligação dos botões da ficha
// ============================================================
let strikeAt = null;
function anvilStrike(){
  if (!strikeAt || !fxEnabled()) return;
  const el = document.createElement("div");
  el.className = "hef-strike";
  el.style.left = `${strikeAt.x}px`; el.style.top = `${strikeAt.y}px`;
  el.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 26}deg;--d:${40 + (i * 37) % 60}px"></i>`).join("");
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

function forgeCard(card, c){
  const hef = godOf(c)?.id === "hefesto";
  card.classList.toggle("hef", hef);
  card.querySelector(":scope > .hef-cracks")?.remove();
  card.querySelectorAll("article.item-row").forEach((row) => {
    const it = (c.items || []).find((i) => i.id === row.dataset.itemId);
    if (!it) return;
    if (it.magFrom) { row.classList.add("mag-taken"); row.insertAdjacentHTML("beforeend", `<span class="mag-seal">🧲 puxado de ${esc(it.magFrom)}</span>`); }
    if (Date.now() - (it.def?.weldedAt || 0) < 60000) row.classList.add("welded");
  });
  if (!hef) return;
  const now = Date.now();
  const labels = EN.liveFx(c, now).map((f) => String(f.l));
  const hot = labels.filter((l) => /^(🔥|🌋)/u.test(l)).length
    + Object.entries(c.cds || {}).filter(([k, v]) => /^(punhos|manoplas|martelo):/.test(k) && v > now).length;
  card.dataset.heat = labels.some((l) => l.startsWith("🛡️ Couraça")) ? 3 : Math.min(2, hot);
  const hurt = (c.damage || 0) / maxDamageOf(c);
  if (hurt >= 0.5) card.insertAdjacentHTML("beforeend", `<div class="hef-cracks ${hurt >= 0.8 ? "deep" : ""}" aria-hidden="true"></div>`);
}

export function bindCard(card, character){
  forgeCard(card, fresh(character));
  card.querySelectorAll("[data-mar]").forEach((b) => b.addEventListener("click", () => openPuppet(fresh(character), b.dataset.mar)));
  card.querySelectorAll("[data-ctab]").forEach((b) => b.addEventListener("click", () => {
    const [chId, id] = b.dataset.ctab.split("|");
    circeTab.set(chId, id);
    card.querySelectorAll("[data-ctab]").forEach((x) => x.classList.toggle("on", x === b));
    card.querySelectorAll("[data-cpage]").forEach((x) => { x.hidden = x.dataset.cpage !== id; });
  }));
  card.querySelectorAll("[data-lvl-open]").forEach((btn) => btn.addEventListener("click", () => {
    const n = Number(btn.dataset.lvlOpen), ch = fresh(character);
    openPerkChoice(ch, n, async (side) => {
      let done = false;
      await mutateT(ch, (data) => { const u = data.upgrades || {}; done = n <= (u.level || 0) && u.picks?.[n] == null; return done ? { upgrades: { ...u, picks: { ...u.picks, [n]: side } } } : null; });
      if (done) ctx.log("💠", `<b>${esc(ch.fullName)}</b> escolheu o dom <b>${PERKS[PAIRS[n - 1][side]].n}</b> no nível ${n}.`);
      return done;
    });
  }));
  card.querySelectorAll("[data-pitem-upgrade]").forEach((b) => b.addEventListener("click", () => {
    const ch = fresh(character), god = godOf(ch), itemId = b.dataset.pitemUpgrade;
    const name = (ch.items || []).find((i) => i.id === itemId)?.name;
    openUpgrade({ character: ch, itemId, powers: god ? godEntries(god.id).map((e) => e.entry).filter(canBoost) : [],
      save: async (target, label) => {
        let level = 0;
        await mutateT(ch, (data) => { const patch = EU(data, itemId, target); level = patch ? patch.upgrades.level : 0; return patch; });
        if (level) ctx.log("💠", `<b>${esc(ch.fullName)}</b> consumiu <b>${esc(name)}</b>${label ? ` em <b>${esc(label)}</b>` : ""} e subiu para o <b>nível ${level}</b>.`);
        return level;
      } });
  }));
  card.querySelectorAll("[data-pact]").forEach((b) => b.addEventListener("click", () => {
    const r = b.getBoundingClientRect();
    strikeAt = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }));
  card.querySelectorAll("[data-pact]").forEach((b) => b.addEventListener("click", () => {
    const [kind, entryId, actId] = b.dataset.pact.split("|");
    openAction(fresh(character), kind, entryId, actId);
  }));
  card.querySelectorAll("[data-pitem-use]").forEach((b) => b.addEventListener("click", () => {
    openAction(fresh(character), "item", b.dataset.pitemUse, b.dataset.mode || "use");
  }));
  const mut = (fn) => ctx.api.mutateCharacter(ctx.campaign().id, character.id, fn).catch((e) => console.error("percy:", e));
  card.querySelectorAll("[data-pcd-reset]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.pcdReset; mut((d) => { const c = { ...(d.cds || {}) }; delete c[k]; return { cds: c }; });
  }));
  const all = card.querySelector("[data-pcd-all]");
  if (all) all.addEventListener("click", () => { mut(() => ({ cds: {} })); ctx.log("↺", `<b>${esc(ctx.handle())}</b> recarregou os poderes de <b>${esc(character.fullName)}</b>.`); });
  card.querySelectorAll("[data-fx-del]").forEach((b) => b.addEventListener("click", () => mut((d) => ({ fx: (d.fx || []).filter((f) => f.id !== b.dataset.fxDel) }))));
  card.querySelectorAll("[data-fx-douse]").forEach((b) => b.addEventListener("click", () => douseFire(character, b.dataset.fxDouse)));
  card.querySelectorAll("[data-fx-act]").forEach((b) => b.addEventListener("click", () => mut((d) => ({
    fx: EN.pruneFx({ fx: (d.fx || []).map((f) => f.id === b.dataset.fxAct ? { ...f, acts: (f.acts || 1) - 1 } : f) }).fx
  }))));
  card.querySelectorAll("[data-pitem-equip]").forEach((b) => b.addEventListener("click", () => mut((d) => {
    const items = d.items || [];
    const item = items.find((i) => i.id === b.dataset.pitemEquip);
    return { items: EN.setDefenseEquipped(items, b.dataset.pitemEquip, !EN.isDefenseEquipped(item, items)) };
  })));
  card.querySelectorAll("[data-pitem-repair]").forEach((b) => b.addEventListener("click", () => mut((d) => ({
    items: (d.items || []).map((i) => i.id === b.dataset.pitemRepair ? (i.def ? { ...i, def: { ...i.def, hp: i.def.hpMax, broken: false } } : { ...i, wear: 0 }) : i)
  }))));
  card.querySelectorAll("[data-pitem-fix]").forEach((b) => b.addEventListener("click", () => openKitRepair(fresh(character), b.dataset.pitemFix)));
  const lit = EN.liveFx(fresh(character), Date.now()).map((f) => String(f.l));
  card.classList.toggle("fx-brasa", lit.some((l) => /^(🔥|🛡️ Couraça|🌋|🥵)/u.test(l)));
  card.classList.toggle("fx-ferro", lit.some((l) => /^(🧲|⛓️|🕸️|🦉)/u.test(l)));
  card.querySelectorAll("[data-fix-item]").forEach((b) => b.addEventListener("click", () => openFixItem(fresh(character), b.dataset.fixItem)));
  card.querySelectorAll("[data-kit-open]").forEach((b) => b.addEventListener("click", () => openKitRepair(fresh(character), null)));
  card.querySelectorAll("[data-pitem-reload]").forEach((b) => b.addEventListener("click", () => mut((d) => ({
    items: (d.items || []).map((i) => i.id === b.dataset.pitemReload && i.atk ? { ...i, atk: { ...i.atk, ammo: i.atk.ammoMax ?? i.atk.ammo } } : i)
  }))));
  card.querySelectorAll("[data-dr-toggle]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.drToggle, next = drOpen.get(character.id) === id ? null : id;
    drOpen.set(character.id, next);
    card.querySelectorAll("[data-dr-toggle]").forEach((x) => { const on = x.dataset.drToggle === next; x.classList.toggle("on", on); x.setAttribute("aria-expanded", String(on)); });
    card.querySelectorAll("[data-dr-form]").forEach((f) => { f.hidden = f.dataset.drForm !== next; });
  }));
  const qty = card.querySelector("[data-drachma-amt]");
  if (qty) {
    const to = card.querySelector("[data-drachma-to]"), left = card.querySelector("[data-dr-left]"), have = character.drachmas || 0;
    const sync = () => {
      const v = parseInt(qty.value, 10);
      drDraft.set(character.id, { to: to.value, amt: qty.value });
      left.textContent = !(v > 0) ? "Escolha a quantidade." : v > have ? `Você só tem ${fmtDr(have)}.` : `Vão sobrar ${fmtDr(have - v)} na bolsa.`;
      left.classList.toggle("bad", v > have);
    };
    const put = (v) => { qty.value = Math.max(0, Math.min(have, v)) || ""; sync(); };
    qty.addEventListener("input", sync);
    to.addEventListener("change", sync);
    card.querySelectorAll("[data-dr-step]").forEach((b) => b.addEventListener("click", () => put((parseInt(qty.value, 10) || 0) + Number(b.dataset.drStep))));
    card.querySelectorAll("[data-dr-quick]").forEach((b) => b.addEventListener("click", () => put(Number(b.dataset.drQuick))));
    sync();
  }
  const send = card.querySelector("[data-drachma-send]");
  if (send) send.addEventListener("click", async () => {
    const toSel = card.querySelector("[data-drachma-to]"), amtEl = card.querySelector("[data-drachma-amt]");
    const amt = parseInt(amtEl.value, 10), have = fresh(character).drachmas || 0;
    if (!toSel.value) return;
    if (!Number.isFinite(amt) || amt < 1) { showAlert("Informe quantas dracmas enviar (1 ou mais)."); return; }
    if (amt > have) { showAlert(`Dracmas insuficientes: esta ficha tem ${have}.`); return; }
    const target = ctx.characters().find((c) => c.id === toSel.value);
    if (!target) return;
    if (!await showConfirm(`Enviar ${amt} dracma${amt > 1 ? "s" : ""} de ${character.fullName} para ${target.fullName}?`)) return;
    send.disabled = true;
    try {
      await ctx.api.transferDrachmas(ctx.campaign().id, character.id, target.id, amt);
      ctx.log("🪙", `<b>${esc(character.fullName)}</b> enviou <b>${amt}</b> dracma${amt > 1 ? "s" : ""} de ouro para <b>${esc(target.fullName)}</b>.`);
      amtEl.value = "";
      drDraft.delete(character.id);
    } catch (e) {
      console.error(e);
      showAlert(e && e.message === "NO_DRACHMAS" ? "Dracmas insuficientes para enviar." : ctx.describeError(e, "não foi possível enviar as dracmas."));
    } finally { send.disabled = false; }
  });
  const set = card.querySelector("[data-drachma-set]");
  if (set) set.addEventListener("click", () => {
    const v = parseInt(card.querySelector("[data-drachma-input]").value, 10);
    if (!Number.isFinite(v) || v < 0) return;
    const old = character.drachmas || 0;
    mut(() => ({ drachmas: v }));
    ctx.log("🪙", `<b>${esc(ctx.handle())}</b> ajustou os dracmas de <b>${esc(character.fullName)}</b>: ${old} → ${v}.`);
  });
}

// ============================================================
// modal de uso (poder, presente, soco, arma, objeto mágico)
// ============================================================
let modalEl = null;
function ensureModal(){
  if (modalEl) return modalEl;
  modalEl = document.createElement("div");
  modalEl.className = "modal-overlay hidden pz-modal";
  modalEl.addEventListener("click", (e) => { if (e.target === modalEl) closeModal(); });
  document.body.appendChild(modalEl);
  return modalEl;
}
const closeModal = () => { if (modalEl) { modalEl.classList.add("hidden"); modalEl.innerHTML = ""; } };

// poderes comuns de um semideus, já com o nível das melhorias (usados pela marionete)
function commonPowers(c){
  const god = godOf(c);
  return god ? god.powers.flatMap((entry) => entry.acts.map((act) => ({ entry, act: boostAct(act, c.upgrades?.powers?.[entry.id] || 0) }))) : [];
}

export function monsterAct(atk){
  const targets = atk.targets === 0 ? 0 : (atk.targets || 1);
  const act = { id: atk.id, l: atk.name };
  if (targets > 0) { act.t = atk.attr || "forca"; act.foe = targets; }
  if (atk.dmg) { act.dmg = atk.dmg; act[atk.range === "ranged" ? "ranged" : "melee"] = true; }
  if (atk.dt) act.dt = atk.dt;
  if (atk.bleed) act.bleed = atk.bleed;
  if (atk.pierce) act.pierce = true;
  if (atk.once) act.cd = "c";
  if (atk.rs) act.rs = { a: atk.rs, vs: "dc" };
  const fxDef = (f, bad) => ({ l: f.l, ...(bad ? { bad: 1 } : {}),
    ...(f.min ? { min: f.min } : {}), ...(f.acts ? { acts: f.acts } : {}), ...(f.m ? { m: f.m } : {}), ...(f.blockAction ? { blockAction: true } : {}),
    ...(f.end ? { end: f.end } : {}), ...(f.burn ? { burn: f.burn } : {}), ...(f.dis ? { dis: f.dis } : {}), ...(f.adv ? { adv: f.adv } : {}),
    ...(f.dr ? { dr: f.dr } : {}), ...(f.absorb ? { absorb: f.absorb } : {}), ...(f.dmgBonus ? { dmgBonus: f.dmgBonus } : {}) });
  if (atk.fx && atk.fx.l) act.ap = [fxDef(atk.fx, true)];
  if (atk.selfFx && atk.selfFx.l) act.apSelf = [fxDef(atk.selfFx, false)];
  if (atk.heal) act.healS = atk.heal;
  if (!atk.dmg && !(atk.fx && atk.fx.l) && !(atk.selfFx && atk.selfFx.l) && !atk.heal) act.note = true;
  return act;
}

function resolveAction(character, kind, entryId, actId){
  if (kind === "mon") {
    const atk = (character.attacks || []).find((a) => a.id === actId);
    if (!atk) return null;
    const act = monsterAct(atk);
    act.l = "ataque";
    return { entry: { id: `mon:${character.id}`, n: atk.name, tags: "Monstro", d: "", fx: [], acts: [act] }, act, label: atk.name };
  }
  if (kind === "punch") return { entry: { id: "punch", n: "Soco", tags: "Combate", d: "", fx: [], acts: [EN.PUNCH] }, act: EN.PUNCH, label: "Soco" };
  if (kind === "item") {
    const it = (character.items || []).find((i) => i.id === entryId);
    if (!it) return null;
    const entry = { id: `item:${it.id}`, n: it.name, tags: "Item", d: it.description || "", fx: [], acts: [] };
    let act;
    if (isHunger(ctx.campaign()) && it.key === "erva_preta") act = { id: "use", l: "Ministrar Erva Preta (10 de dano)", t: "agilidade", foe: 1, dmg: "10", pierce: true, consumeItem: true, hg: true };
    else if (it.atk) act = { id: "use", l: `Atacar com ${it.name}`, t: it.atk.attr, [it.atk.range === "ranged" ? "ranged" : "melee"]: true, foe: 1, dmg: it.atk.coated ? coatDice(it.atk.dmg) : it.atk.dmg, ...(isHunger(ctx.campaign()) ? { hg: true, tags: it.atk.tags || [], coated: !!it.atk.coated, ammo: it.atk.ammo != null } : {}), ...(it.atk.dt ? { dt: it.atk.dt } : {}), bleed: it.atk.bleed || 0,
      ...(it.atk.fx ? { ap: [{ ...it.atk.fx, bad: 1 }] } : {}), ...(it.atk.crit ? { apCrit: [{ ...it.atk.crit, bad: 1 }] } : {}), ...(it.atk.selfFx ? { apSelf: [it.atk.selfFx] } : {}) };
    else if (it.category === "cura" && isPercy(ctx.campaign())) act = EN.cureAct(it, ctx.campaign().curePercent ?? 30);
    else if (it.mg?.modes) {
      // item de dois modos: junta a base (cargas, consumo) com o modo escolhido
      const mode = it.mg.modes.find((m) => m.id === actId) || it.mg.modes[0];
      act = { ...EN.magicAct({ ...it, mg: { ...it.mg, ...mode } }), id: mode.id, l: `${it.name}: ${mode.l}` };
    }
    else act = EN.magicAct(it);
    entry.acts = [act];
    return { entry, act, label: act.l, item: it };
  }
  const god = godOf(character);
  const lent = (character.fx || []).find((f) => f.borrowGod);
  const found = god && [...godEntries(god.id), ...(lent ? godEntries(lent.borrowGod) : [])].find((e) => e.entry.id === entryId);
  if (!found) return null;
  const act = found.entry.acts.find((a) => a.id === actId);
  return act ? { entry: found.entry, act: boostAct(act, character.upgrades?.powers?.[entryId] || 0), label: act.l } : null;
}

export async function openAction(character, kind, entryId, actId){
  const r = resolveAction(character, kind, entryId, actId);
  if (!r) return;
  const { entry, act } = r;
  if (act.pull) { openMagnet(character, kind, entry, act); return; }
  if (r.item && isPercy(ctx.campaign()) && isWorn(r.item)) { showAlert("Quebrou pelo desgaste. Conserte com o Kit de Ferramentas de Hefesto."); return; }
  if (r.item && r.item.broken) { showAlert("Este item quebrou e não pode mais ser usado."); return; }
  if (r.item && r.item.atk && r.item.atk.ammo != null && r.item.atk.ammo <= 0) { showAlert("Sem munição: peça ao narrador para repor."); return; }
  if (r.item && r.item.mg && r.item.mg.charges != null && r.item.mg.charges <= 0) { showAlert(r.item.mg.recharge ? "Sem cargas: o item recarrega 5 h após o primeiro uso." : "As cargas acabaram e o item quebrou."); return; }
  if (act.needOwl && !owlOf(character)) { showAlert("Sua coruja não está em campo. Chame-a primeiro."); return; }
  if (!await checkActionAllowed(character, false, { kind, entry, act })) return;
  const chars = ctx.characters();
  const mons = monstersNow().filter((m) => m.id !== character.id);
  const all = [...chars, ...mons];
  const now = Date.now();
  const insane = !!ctx.campaign().sanityEnabled && isInsane(character);
  const bonus = act.t ? (insane ? 0 : EN.effAttr(character, act.t, now)) + (act.tb || 0) + (act.dmg || act.melee || act.ranged ? EN.fxMod(character, "ataque", now) : 0) : 0;
  const autoDodge = isPercy(ctx.campaign()) && !!act.foe && !act.mark;
  const attackAttr = (act.rs && act.rs.vs === "c" && act.rs.ca) || act.t || act.attr || (act.ranged ? "agilidade" : act.melee ? "forca" : "intelecto");
  const attackBonus = (insane ? 0 : EN.effAttr(character, attackAttr, now)) + (act.tb || 0) + EN.fxMod(character, "ataque", now);
  const defenseAttr = act.def || (act.rs && act.rs.a) || "agilidade";
  const disadv = character.isMonster ? false : ctx.disadv(character);
  const lines = [];
  if (autoDodge) lines.push(`Ataque: <b>${attrLabel(attackAttr)}</b> (${attackBonus >= 0 ? "+" : ""}${attackBonus})${disadv ? " — com desvantagem" : ""}; cada alvo rola defesa automaticamente.`);
  else if (act.t) lines.push(`Teste: <b>${attrLabel(act.t)}</b> (${bonus >= 0 ? "+" : ""}${bonus})${disadv ? " — com desvantagem" : ""}`);
  if (insane) lines.push("🌀 INSANO: todos os atributos valem +0 nos testes; ao atacar, 50% de chance de atingir a si mesmo; ao usar item, 50% de chance de perdê-lo.");
  if (act.dmg) lines.push(`Dano: <b>${esc(act.dmg)}</b>${act.melee ? ` + Força (${EN.effAttr(character, "forca", now)})` : ""}${act.dt ? ` ${esc(act.dt)}` : ""} · crítico (20 natural): dano ×${act.ranged ? 3 : 2}`);
  if (act.needDefeated) lines.push("💀 Só funciona em uma criatura derrotada em que você causou dano (por você ou por outro golpe final), uma vez por criatura.");
  if (act.summon) lines.push(`✨ Convoca: ${act.summon.tpl.map((k) => SUMMON_TEMPLATES[k].fullName).join(" e ")} (cards próprios, ${act.summon.acts || 3} ataques cada, ${act.summon.min || 10} min).`);
  if (act.heal || act.healS) lines.push(`Cura: <b>${esc(act.healS && !act.heal ? act.healS : act.heal)}</b>${act.healS && !act.heal ? " em você" : ""}`);
  if (act.hg && act.tags && act.tags.length) lines.push(`Bônus de distrito pode somar dano fixo (tags da arma: ${act.tags.map(esc).join(", ")})`);
  if (act.bleed > 0) lines.push(`🩸 Chance de sangramento: <b>${act.bleed}%</b> (20 natural: +15)`);
  if (act.coated) lines.push("🖤 Arma envenenada com Erva Preta: +1 dado de dano neste ataque (efeito de uma vez só)");
  if (act.pierce) lines.push("🖤 Ignora armaduras e escudos");
  if (act.ammo) lines.push(`🏹 Gasta 1 munição (${r.item.atk.ammo}/${r.item.atk.ammoMax ?? r.item.atk.ammo})`);
  if (autoDodge) lines.push(`Defesa automática: <b>${attrLabel(defenseAttr)}</b>; empate favorece a esquiva. O padrão é Agilidade, salvo atributo definido pelo poder.`);
  else if (act.rs) lines.push(`Resistência do alvo: ${attrLabel(act.rs.a)} ${act.rs.vs === "c" ? "contra o seu teste" : "(Normal 10+)"}`);
  const nrg = isPercy(ctx.campaign()) && !character.isMonster ? NRG.energyCost(kind, entry, act, r.item, character) : 0;
  if (nrg) lines.push(`⚡ Energia Divina: <b>${nrg}</b> (você tem ${NRG.energyNow(fresh(character))})`);
  if (act.energy) lines.push(act.energy >= 999 ? "Restaura <b>toda</b> a Energia Divina" : `Restaura <b>${act.energy}</b> de Energia Divina`);
  if (act.cost) lines.push(`Custo: <b>${act.cost}%</b> de dano para você`);
  const cd = EN.cdLabel(act); if (cd) lines.push(`Recarga: ${cd}`);

  // monstro do narrador: indicações de quem atacar (e quem não pode ser repetido)
  const hunt = isPercy(ctx.campaign()) && character.isMonster && !character.summon && ctx.isNarrator() && act.foe
    ? analyzeTargets(fresh(character), chars, {
      godId: (c) => godOf(c)?.id, maxHp: maxDamageOf, slots: act.foe, out: ctx.campaign().combat?.out,
      charmedBy: EN.liveFx(fresh(character), now).map((f) => f.charm).filter(Boolean),
    }) : null;

  const pick = (name, label, max, withSelf, preSelf) => targetPickerHtml({
    name, label, max, preSelf, barred: name === "foe" ? hunt?.barred : null, meId: character.id, narrator: ctx.isNarrator(), uid: ctx.uid ? ctx.uid() : null,
    list: (name === "ally" ? chars : all).filter((c) => (withSelf || c.id !== character.id)),
    threatsFirst: !character.isMonster || !!character.summon,   // monstro atacando abre direto nas fichas
  });
  const corpses = act.needDefeated ? EN.drainTargets(allTargets(), character.id) : [];
  if (act.needDefeated && !corpses.length) { showAlert("Nenhuma criatura derrotada por perto: o Bidente só absorve energia vital de quem caiu depois de você tê-la ferido."); return; }
  const corpseHtml = act.needDefeated ? `<div class="pz-picker"><span class="modal-label">criatura derrotada <small>(escolha uma)</small></span><div class="pz-pick-list" data-max="1" data-name="corpse">${corpses.map((c) => `<label class="pz-pick"><input type="checkbox" data-pick="corpse" value="${c.id}" ${corpses.length === 1 ? "checked" : ""}> <span>${c.isMonster ? `${esc(c.ico || "👹")} ` : ""}${esc(c.fullName)}</span></label>`).join("")}</div></div>` : "";
  const showDc = !!act.t && !autoDodge;
  const html = `
    <div class="modal-card">
      <div class="terminal-bar"><div class="terminal-dots"><span></span><span></span><span></span></div>
        <span class="terminal-title">/bin/usar — ${esc(entry.n)}</span><button class="modal-close" data-pz-close aria-label="Fechar">✕</button></div>
      <div class="modal-body">
        <h3 class="pz-modal-title">${esc(r.label)}</h3>
        <ul class="pz-summary">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>
        ${showDc ? `<label class="modal-label">dificuldade do teste</label><select class="modal-select" data-pz-dc>${Object.entries(D20_TESTS).map(([k, t]) => `<option value="${k}">${t.label} (${t.min}+)</option>`).join("")}</select>` : ""}
        ${actWarnings(act, ctx.campaign(), character.id).map((w) => `<p class="pz-warn">⚠ ${esc(w)}</p>`).join("")}
        ${(act.opt || []).map((o) => { const a = autoOpt(o, ctx.campaign(), character.id); return `<label class="pz-opt"><input type="checkbox" data-opt="${o.id}" ${a ? "checked" : ""}> ${esc(o.l)}${a !== null ? ` <em class="pz-auto" title="preenchido pelo cenário da cena">${a ? "cenário" : "cenário: não"}</em>` : ""}</label>`; }).join("")}
        ${corpseHtml}
        ${hunt ? suggestionsHtml(hunt, act.foe) : ""}
        ${act.foe ? pick("foe", "alvos (quem sofre)", act.foe, true, false) : ""}
        ${act.ally ? pick("ally", act.move === "bad" ? "aliado que carrega o efeito" : act.move ? (act.cdg === "correio" ? "quem recebe a encomenda" : "quem recebe o efeito") : "aliados / quem recebe", act.ally, !!act.self, !!act.self) : ""}
        ${act.move ? `<label class="modal-label">${act.cdg === "correio" ? "efeito que vai na carta" : "efeito que muda de dono"}</label><select class="modal-select" data-pz-move></select>` : ""}
        <label class="pz-opt pz-fxopt"><input type="checkbox" data-pz-fx ${fxEnabled() ? "checked" : ""}> efeitos de tela e som</label>
        <p class="modal-error" data-pz-err></p>
        <div class="pz-result" data-pz-result></div>
        <button class="roll-btn" data-pz-go><span class="roll-btn-text">${act.note || (!act.t && !act.foe) ? "USAR" : "ROLAR"}</span></button>
      </div>
    </div>`;
  const m = ensureModal();
  m.innerHTML = html;
  m.classList.remove("hidden");
  m.querySelector("[data-pz-close]").addEventListener("click", closeModal);
  m.querySelector("[data-pz-fx]").addEventListener("change", (e) => setFxEnabled(e.target.checked));

  wireTargetPickers(m);   // abas, limite de seleção e resumo
  // cada sorteio é público: fica no monstro (aviso na tela de todos) e no histórico
  let draw = fresh(character).lastDraw;
  const monName = () => (fresh(character).revealed ? `<b>${esc(character.ico || "👹")} ${esc(character.fullName)}</b>` : "Uma <b>criatura oculta</b>");
  if (hunt) wireSuggestions(m, hunt, act.foe, (drawn) => {
    draw = { at: Date.now(), done: false, n: draw && !draw.done ? (draw.n || 1) + 1 : 1,
      picks: drawn.map((x) => ({ id: x.c.id, name: x.c.fullName, chance: x.chance, reasons: x.reasons })) };
    ctx.api.updateMonster(ctx.campaign().id, character.id, { lastDraw: draw }).catch((e) => console.error("sorteio:", e));
    ctx.log("🎯", `🎲 Sorteio${draw.n > 1 ? ` (${draw.n}ª tentativa)` : ""}: ${monName()} mira em ${draw.picks.map((p) => `<b>${esc(p.name)}</b> (${p.chance}%: ${esc(reasonText(p.reasons))})`).join("; ")}.`);
  });

  if (act.move) {
    const body = m.querySelector(".modal-body"), sel = m.querySelector("[data-pz-move]");
    const fill = () => {
      const side = act.move === "bad" ? "ally" : "foe";
      const id = body.querySelector(`input[data-pick="${side}"]:checked`)?.value;
      const c = all.find((x) => x.id === id), list = c ? EN.movableFx(fresh(c), act.move) : [], keep = sel.value;
      sel.innerHTML = list.length ? list.map((f) => `<option value="${esc(f.id)}">${esc(f.l)}</option>`).join("")
        : `<option value="">${c ? "nenhum efeito que possa viajar" : (side === "ally" ? "escolha o aliado primeiro" : "escolha o inimigo primeiro")}</option>`;
      if (list.some((f) => f.id === keep)) sel.value = keep;
    };
    body.addEventListener("change", (e) => { if (e.target !== sel) fill(); });
    body.addEventListener("click", (e) => { if (e.target.closest("[data-tp-remove]")) setTimeout(fill); });
    fill();
  }

  m.querySelector("[data-pz-go]").addEventListener("click", async (ev) => {
    const btn = ev.currentTarget;
    const errEl = m.querySelector("[data-pz-err]");
    const ids = (name) => [...m.querySelectorAll(`input[data-pick="${name}"]:checked`)].map((b) => b.value);
    const foes = ids("foe").map((id) => all.find((c) => c.id === id)).filter(Boolean);
    if (nrg > NRG.energyNow(fresh(character))) { errEl.textContent = `Energia Divina insuficiente: precisa de ${nrg}.`; return; }
    if (act.energy && !ids("ally").length) { errEl.textContent = "escolha quem vai receber a energia."; return; }
    const corpse = act.needDefeated ? corpses.find((c) => c.id === ids("corpse")[0]) : null;
    if (act.needDefeated && !corpse) { errEl.textContent = "escolha a criatura derrotada."; return; }
    const selfOnly = act.healS && !act.heal && !act.ally;
    const allies = selfOnly ? [fresh(character)] : ids("ally").map((id) => chars.find((c) => c.id === id)).filter(Boolean);
    if (act.needFx && foes.some((f) => !EN.liveFx(fresh(f), Date.now()).some((x) => String(x.l).startsWith(act.needFx)))) { errEl.textContent = `todos os alvos precisam ter "${act.needFx}".`; return; }
    if (act.needSelf && !EN.liveFx(fresh(character), Date.now()).some((x) => String(x.l).startsWith(act.needSelf))) { errEl.textContent = `ative antes: ${act.needSelf}.`; return; }
    if (act.mark && !act.ally && !foes.length) { errEl.textContent = "escolha pelo menos um inimigo para marcar."; return; }
    if (autoDodge && !foes.length) { errEl.textContent = "escolha pelo menos um alvo para resolver a defesa automática."; return; }
    if (act.dmg && !foes.length) { errEl.textContent = "escolha pelo menos um alvo para o ataque."; return; }
    if ((act.heal || act.healS) && !allies.length) { errEl.textContent = "escolha quem vai receber a cura."; return; }
    if (act.apAlly && !allies.length) { errEl.textContent = "escolha quem vai receber o efeito."; return; }
    if (act.ap && act.foe && !act.dmg && !foes.length) { errEl.textContent = "escolha pelo menos um alvo para o efeito."; return; }
    const opts = {}; m.querySelectorAll("[data-opt]").forEach((b) => { opts[b.dataset.opt] = b.checked; });
    if (act.move) {
      opts.moveId = m.querySelector("[data-pz-move]").value;
      if (!foes.length || !allies.length) { errEl.textContent = "escolha o inimigo e o aliado da entrega."; return; }
      if (foes[0].id === allies[0].id) { errEl.textContent = "remetente e destinatário precisam ser diferentes."; return; }
      if (!opts.moveId) { errEl.textContent = "não há efeito para entregar."; return; }
    }
    const dcSel = m.querySelector("[data-pz-dc]");
    btn.disabled = true; errEl.textContent = "";
    try {
      const resultHtml = await execute({ character: fresh(character), kind, entry, act, foes, allies, dcKey: dcSel ? dcSel.value : "normal", opts, corpse });
      // encerra o sorteio pendente e registra se o alvo foi trocado
      if (hunt && draw && !draw.done) {
        const same = draw.picks.length === foes.length && draw.picks.every((p) => foes.some((f) => f.id === p.id));
        if (!same) ctx.log("🎯", `${monName()} não atacou o sorteado: o narrador escolheu ${foes.map((f) => `<b>${esc(f.fullName)}</b>`).join(", ")}.`);
        draw = { ...draw, done: true };
        ctx.api.updateMonster(ctx.campaign().id, character.id, { lastDraw: draw }).catch((e) => console.error("sorteio:", e));
      }
      m.querySelector("[data-pz-result]").innerHTML = resultHtml;
      m.querySelector("[data-pz-result]").scrollIntoView({ block: "nearest", behavior: "smooth" });
      const fresh2 = btn.cloneNode(true);
      fresh2.querySelector(".roll-btn-text").textContent = "FECHAR";
      fresh2.disabled = false;
      fresh2.addEventListener("click", closeModal);
      btn.replaceWith(fresh2);
    } catch (err) {
      console.error("Falha ao usar a ação:", err);
      errEl.textContent = ctx.describeError(err, "erro ao executar.");
      btn.disabled = false;
    }
  });
}

// ============================================================
// Kit de Ferramentas de Hefesto: escolhe a peça (sua ou de um aliado), rola e mostra o conserto
// ============================================================
function openMagnet(holder, kind, entry, act){
  const h = fresh(holder);
  const nrg = NRG.energyCost(kind, entry, act, null, h);
  const list = ctx.characters().filter((c) => !c.isMonster && c.id !== h.id)
    .flatMap((c) => (c.items || []).filter((it) => /^(arma|escudo)$/.test(it.category) && !it.unique && it.key !== "espada_caneta").map((it) => ({ c, it })));
  const m = ensureModal();
  m.innerHTML = `<div class="modal-card forja-card"><div class="terminal-bar"><span class="terminal-title">/bin/magnetismo</span><button class="modal-close" data-pz-close aria-label="Fechar">✕</button></div>
    <div class="modal-body kit-modal"><h3 class="pz-modal-title">🧲 Puxar metal</h3><p>Role 1d6 + Intelecto. Com 5 ou mais, o item vai para a sua ficha.</p>
    <div class="kit-list">${list.map(({ c, it }, i) => `<label class="kit-piece"><input type="radio" name="mag" value="${i}"><span class="kp-ico">⚙️</span><span class="kp-main"><b>${esc(it.name)}</b><small>${esc(c.fullName)}</small></span></label>`).join("") || "<p>Nenhuma arma ou escudo ao alcance.</p>"}</div>
    <p class="modal-error" data-pz-err></p><button class="roll-btn" data-pz-go><span class="roll-btn-text">PUXAR</span></button></div></div>`;
  m.classList.remove("hidden");
  m.querySelector("[data-pz-close]").addEventListener("click", closeModal);
  const go = m.querySelector("[data-pz-go]"), err = m.querySelector("[data-pz-err]");
  go.addEventListener("click", async () => {
    const pick = list[m.querySelector('input[name="mag"]:checked')?.value];
    if (!pick) { err.textContent = "Escolha um item."; return; }
    go.disabled = true;
    try {
      const now = fresh(h);
      if (!EN.cdState(now, entry, act).ready) { err.textContent = "Magnetismo ainda em recarga."; return; }
      if (nrg > NRG.energyNow(now, Date.now())) { err.textContent = "Energia Divina insuficiente."; return; }
      if (!await checkActionAllowed(h, true, { kind, entry, act }) || !useSlot(h, "atk")) { go.disabled = false; return; }
      const total = 1 + Math.floor(Math.random() * 6) + EN.effAttr(h, "intelecto", Date.now());
      await mutateT(h, (d) => ({ cds: EN.startCd(d.cds, entry, act, Date.now(), cdf(d, kind)), energy: NRG.spendEnergy(d, nrg, Date.now()) }));
      let taken = null;
      if (total >= 5) {
        await mutateT(pick.c, (d) => { taken = (d.items || []).find((x) => x.id === pick.it.id); return taken ? { items: d.items.filter((x) => x.id !== pick.it.id) } : null; });
        if (taken) {
          // o Firestore recusa campos undefined: "def" só entra quando o item tem um
          const moved = { ...taken, id: `mag${Date.now()}`, magFrom: pick.c.fullName || "outra ficha", equipped: false };
          if (taken.def) moved.def = { ...taken.def, equipped: false };
          try { await mutateT(h, (d) => ({ items: [...(d.items || []), moved] })); }
          catch (e) {
            await mutateT(pick.c, (d) => ({ items: [...(d.items || []), taken] })); // devolve ao dono
            throw e;
          }
        }
      }
      const msg = taken ? `arrancou <b>${esc(taken.name)}</b> de <b>${esc(pick.c.fullName)}</b>` : `tentou puxar <b>${esc(pick.it.name)}</b> de <b>${esc(pick.c.fullName)}</b>, mas falhou`;
      ctx.log("🧲", `<b>${esc(h.fullName)}</b> ${msg} com Magnetismo (rolou ${total}).`);
      err.innerHTML = `Rolou ${total}: ${msg}.`;
      anvilStrike();
      playFx({ god: godOf(h), kind: "power", title: entry.n, fxId: entry.id });
    } catch (e) { console.error(e); err.textContent = `Não foi possível puxar o item (${e.code || e.message}).`; go.disabled = false; }
  });
}

// itens de reparo menores: escolhe a peça (sua ou de um aliado) e aplica
function openFixItem(holder, fixId){
  const h = fresh(holder);
  const item = (h.items || []).find((i) => i.id === fixId && i.fix);
  if (!item) return;
  const list = ctx.characters().filter((c) => !c.isMonster && (c.damage || 0) < maxDamageOf(c))
    .flatMap((c) => fixTargets(c.items, item.fix).map((it) => ({ c, it })));
  const m = ensureModal();
  m.innerHTML = `<div class="modal-card"><div class="terminal-bar"><span class="terminal-title">/bin/reparo</span><button class="modal-close" data-pz-close aria-label="Fechar">✕</button></div>
    <div class="modal-body kit-modal"><h3 class="pz-modal-title">🔧 ${esc(item.name)}</h3><p>${esc(item.description || "")}</p>
    <div class="kit-list">${list.map(({ c, it }, i) => `<label class="kit-piece"><input type="radio" name="fix" value="${i}"><span class="kp-ico">${it.atk ? "⚔️" : it.def ? "🛡️" : "✨"}</span><span class="kp-main"><b>${esc(it.name)}</b><small>${esc(c.fullName)}</small></span><span class="kp-hp">${it.def ? `${it.def.hp}/${it.def.hpMax}` : `${durLeft(it)}/${durMax(it)}`}</span></label>`).join("") || `<p class="pz-warn">Nenhuma peça pode receber este item agora.</p>`}</div>
    <p class="modal-error" data-pz-err></p><button class="roll-btn" data-pz-go ${list.length ? "" : "disabled"}><span class="roll-btn-text">USAR</span></button></div></div>`;
  m.classList.remove("hidden");
  m.querySelector("[data-pz-close]").addEventListener("click", closeModal);
  const go = m.querySelector("[data-pz-go]"), err = m.querySelector("[data-pz-err]");
  go.addEventListener("click", async () => {
    const pick = list[m.querySelector('input[name="fix"]:checked')?.value];
    if (!pick) { err.textContent = "Escolha uma peça."; return; }
    go.disabled = true;
    try {
      if (!await checkActionAllowed(h, true) || !useSlot(h, "item")) { go.disabled = false; return; }
      const self = pick.c.id === h.id;
      let done = null, used = null;
      // na própria ficha é uma gravação só; num aliado, aplica primeiro e só então gasta o item
      await mutateT(self ? h : pick.c, (d) => {
        done = applyFix(d.items, pick.it.id, item.fix);
        if (done.error) return null;
        return { items: self ? spendFixItem(done.items, fixId) : done.items };
      });
      if (!done || done.error) { err.textContent = done?.error || "não foi possível usar."; go.disabled = false; return; }
      if (!self) await mutateT(h, (d) => { used = true; return { items: spendFixItem(d.items, fixId) }; });
      const effect = item.fix.temper ? `${item.fix.temper} usos sem desgaste` : `durabilidade +${done.gained}`;
      ctx.log("🔧", `<b>${esc(h.fullName)}</b> usou <b>${esc(item.name)}</b> em <b>${esc(done.name)}</b>${self ? "" : ` de <b>${esc(pick.c.fullName)}</b>`}: ${effect}.`);
      closeModal();
      showAlert(`${done.name}: ${effect}.`);
    } catch (e) { console.error("reparo:", e); err.textContent = ctx.describeError(e, "erro ao usar o item."); go.disabled = false; }
  });
}

function openKitRepair(holder, presetItemId){
  const h = fresh(holder);
  if (!findKit(migrateNarrativeItems(h.items) || h.items)) { showAlert("O kit de ferramentas está esgotado."); return; }
  const chars = ctx.characters().filter((c) => !c.isMonster && (c.damage || 0) < maxDamageOf(c));
  const pieces = chars.flatMap((c) => (c.items || []).filter(repairable).map((it) => ({ c, it })));
  const kit = findKit(migrateNarrativeItems(h.items) || h.items);
  const left = kit.mg.charges, max = kit.mg.chargesMax ?? left;
  const pips = Array.from({ length: max }, (_, i) => `<i class="${i < left ? "on" : ""}"></i>`).join("");
  const int = EN.effAttr(h, "intelecto", Date.now());
  const lo = 5 + 2 * Math.max(0, int), hi = 10 + 2 * Math.max(0, int), forge = godOf(h)?.id === "hefesto";
  const rows = pieces.map(({ c, it }) => {
    const cur = it.def ? (it.def.hp || 0) : durLeft(it), top = it.def ? it.def.hpMax : durMax(it);
    const pctHp = top ? Math.round((cur / top) * 100) : 0;
    const sel = presetItemId ? (it.id === presetItemId && c.id === h.id) : pieces.length === 1;
    return `<label class="kit-piece ${isBrokenPiece(it) ? "broken" : ""}"><input type="radio" name="kitpiece" value="${esc(c.id)}|${esc(it.id)}" ${sel ? "checked" : ""}>
      <span class="kp-ico">${percyIcon(it, it.atk ? "⚔️" : !it.def ? "✨" : it.category === "escudo" ? "🔰" : "🛡️")}</span>
      <span class="kp-main"><b>${esc(it.name)}</b><small>${esc(c.fullName)}${c.id === h.id ? " (você)" : ""}</small>
        <span class="kp-bar"><i style="width:${pctHp}%"></i></span></span>
      <span class="kp-hp">${isBrokenPiece(it) ? "💥 quebrada · 2 usos" : `${cur}/${top}`}</span></label>`;
  }).join("");
  const m = ensureModal();
  m.innerHTML = `<div class="modal-card"><div class="terminal-bar"><div class="terminal-dots"><span></span><span></span><span></span></div>
    <span class="terminal-title">/bin/oficina_hefesto</span><button class="modal-close" data-pz-close aria-label="Fechar">✕</button></div>
    <div class="modal-body kit-modal">
      <h3 class="pz-modal-title">🔧 ${esc(kit.name)}</h3>
      <div class="kit-status"><span class="rc-pips">${pips}</span><b>${left}/${max} usos</b><small>1 uso por conserto, 2 se quebrada</small></div>
      <ul class="pz-summary"><li>Conserto: <b>1d6 + 4 + 2×Intelecto</b> (${esc(h.fullName)}: Intelecto ${int}) → restaura de <b>${lo}</b> a <b>${hi}</b> de durabilidade. ${forge ? "5 ou 6" : "6"} no dado: obra-prima (conserto total).</li></ul>
      ${pieces.length ? `<span class="modal-label">escolha a peça</span><div class="kit-list">${rows}</div>` : `<p class="pz-warn">Nada precisa de conserto agora.</p>`}
      <p class="modal-error" data-pz-err></p>
      <div class="pz-result" data-pz-result></div>
      <button class="roll-btn" data-pz-go ${pieces.length ? "" : "disabled"}><span class="roll-btn-text">CONSERTAR</span></button>
    </div></div>`;
  m.classList.remove("hidden");
  m.querySelector("[data-pz-close]").addEventListener("click", closeModal);
  const go = m.querySelector("[data-pz-go]");
  go.addEventListener("click", async () => {
    const errEl = m.querySelector("[data-pz-err]");
    const pick = m.querySelector('input[name="kitpiece"]:checked');
    if (!pick) { errEl.textContent = "escolha qual peça consertar."; return; }
    const [cid, iid] = pick.value.split("|");
    const target = ctx.characters().find((c) => c.id === cid);
    if (!target) return;
    const piece = (target.items || []).find((i) => i.id === iid);
    const cost = repairCost(piece);
    if ((findKit(fresh(h).items)?.mg.charges ?? cost) < cost && !(findKit(fresh(h).items)?.quantity > 1)) { errEl.textContent = "Peça quebrada precisa de 2 usos do kit."; return; }
    go.disabled = true; errEl.textContent = "";
    try {
      if (!await checkActionAllowed(h, true) || !useSlot(h, "item")) { go.disabled = false; return; }
      let spent = null, roll = null;
      // 1) gasta o uso do kit (e rola) na ficha de quem tem o kit
      await mutateT(h, (d) => {
        spent = spendKitCharge(d.items);
        if (!spent.error && cost > 1) spent = spendKitCharge(spent.items);
        if (spent.error) return null;
        roll = kitRepairRoll(EN.effAttr(d, "intelecto", Date.now()), Math.random, findKit(migrateNarrativeItems(d.items) || d.items), forge);
        return { items: spent.items };
      });
      if (!spent || spent.error) { errEl.textContent = (spent && spent.error) || "não foi possível usar o kit."; go.disabled = false; return; }
      // 2) aplica na peça escolhida (outra ficha ou a própria)
      let done = null;
      const apply = (d) => { done = applyRepair(d.items, iid, roll.restored, roll.masterwork); return done.error ? null : { items: done.items.map((x) => x.id === iid && x.def ? { ...x, def: { ...x.def, weldedAt: Date.now() } } : x) }; };
      try { await mutateT(target, apply); } catch (e) { done = { error: "falha ao gravar" }; console.error("kit:", e); }
      if (!done || done.error) {
        await mutateT(h, (d) => ({ items: cost > 1 ? refundKitCharge(refundKitCharge(d.items, spent.kitId), spent.kitId) : refundKitCharge(d.items, spent.kitId) })).catch(() => {});
        errEl.textContent = `Não foi possível consertar (${(done && done.error) || "erro"}). O uso do kit foi devolvido.`;
        go.disabled = false; return;
      }
      ctx.log("🔧", `<b>${esc(h.fullName)}</b> consertou ${target.id === h.id ? "" : `a peça de <b>${esc(target.fullName)}</b>: `}<b>${esc(done.name)}</b> com o Kit de Ferramentas: durabilidade +${done.gained} (${done.hp}/${done.hpMax})${spent.left != null ? `, restam ${spent.left} usos do kit` : ""}.`);
      m.querySelector("[data-pz-result]").innerHTML = repairCardHtml({ kitName: kit.name, pieceName: done.name, owner: target.id === h.id ? "" : target.fullName, before: done.before, after: done.hp, hpMax: done.hpMax, gained: done.gained, wasBroken: done.wasBroken, kitLeft: spent.left ?? 0, kitMax: spent.max ?? max, roll });
      m.querySelector(".kit-list")?.remove();
      const again = go.cloneNode(true);
      again.querySelector(".roll-btn-text").textContent = "FECHAR"; again.disabled = false;
      again.addEventListener("click", closeModal); go.replaceWith(again);
      m.querySelector("[data-pz-result]").scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch (err) {
      console.error("kit:", err);
      errEl.textContent = ctx.describeError(err, "erro ao consertar.");
      go.disabled = false;
    }
  });
}

// ---------- execução: rola, entrega e registra ----------
async function execute({ character, kind, entry, act, foes, allies, dcKey, opts, corpse }){
  if (!await checkActionAllowed(character, true, { kind, entry, act }) || !useSlot(character, kind !== "punch" && !isHostile(act, foes) ? "item" : "atk")) return `<div class="pz-line fail">A ação foi interrompida antes de ser executada.</div>`;
  const cid = ctx.campaign().id;
  const now = Date.now();
  const campaign = ctx.campaign();
  const insane = !!campaign.sanityEnabled && isInsane(character) && !character.isMonster;
  if (insane && kind === "item" && Math.random() < 0.5) {
    const item = (character.items || []).find((i) => `item:${i.id}` === entry.id);
    if (item) {
      await mutateT(character, (data) => ({ items: discardItem(data.items, item.id) }));
      ctx.log("🌀", `<b>${esc(character.fullName)}</b>, INSANO, quebrou ou jogou fora <b>${esc(item.name)}</b> antes de usar; o item foi perdido.`);
      return `<div class="pz-line fail">🌀 A insanidade fez você perder <b>${esc(item.name)}</b>. A ação foi interrompida.</div>`;
    }
  }
  const nrg = isPercy(campaign) && !character.isMonster ? NRG.energyCost(kind, entry, act, (character.items || []).find((i) => `item:${i.id}` === entry.id), character) : 0;
  if (nrg > NRG.energyNow(character, now)) return `<div class="pz-line fail">⚡ Energia Divina insuficiente: precisa de ${nrg}.</div>`;
  if (act.foe) {
    const mine = EN.liveFx(character, now);
    if (mine.some((f) => f.noAttack)) return `<div class="pz-line fail">💘 ${esc(character.fullName)} está em euforia e não consegue atacar nem usar habilidades ofensivas.</div>`;
    const loved = foes.find((t) => mine.some((f) => f.charm === t.id));
    if (loved) return `<div class="pz-line fail">💘 ${esc(character.fullName)} está fascinado e não consegue atacar ${esc(loved.fullName)}. Escolha outro alvo.</div>`;
  }
  if (act.move) {   // o efeito pode ter acabado enquanto a janela estava aberta
    const from = act.move === "bad" ? allies[0] : foes[0];
    if (!EN.movableFx(fresh(from), act.move, now).some((f) => f.id === opts.moveId)) return `<div class="pz-line fail">📭 Esse efeito já não está mais em ${esc(from.fullName)}. Nada foi gasto.</div>`;
  }
  if (act.needDefeated) {
    const ok = corpse && EN.drainTargets([fresh(corpse)], character.id).length;
    if (!ok) return `<div class="pz-line fail">Não há mais energia vital a absorver desta criatura.</div>`;
    await mutateT(corpse, () => ({ drained: true }));
    ctx.log("🩸", `<b>${esc(character.fullName)}</b> absorveu a energia vital de <b>${esc(corpse.ico || "")} ${esc(corpse.fullName)}</b>.`);
  }
  const selfAttack = insane && act.dmg && foes.some((f) => f.id !== character.id) && Math.random() < 0.5;
  const actualFoes = selfAttack ? [character] : foes;
  const plan = EN.planAction({ caster: character, foes: actualFoes, allies, entry, act, dcKey, opts, disadv: character.isMonster ? false : ctx.disadv(character), now, sanityOn: !!campaign.sanityEnabled, autoDefense: isPercy(campaign), boost: /^(comum|ultimate|presente)$/.test(kind) });
  const who = `<b>${esc(character.fullName)}</b>`;

  // vínculos: poder em dobro, ultimate sem custo e poder herdado valem uma vez
  const power = /^(comum|ultimate)$/.test(String(kind)), used = {};
  if (power && (character.fx || []).some((f) => f.dbl)) { used.dbl = 1; plan.targets.forEach((t) => { if (t.dmg) t.dmg.total *= 2; if (t.heal) t.heal *= 2; }); }
  if (kind === "ultimate") used.freeUlt = 1;
  // Dívida da Encruzilhada: dano causado (pelo semideus ou por criatura dele) abate 10 da cobrança
  const debtor = character.summon ? allTargets().find((c) => c.id === character.summon.ownerId) : character;
  const owes = (f) => f.end?.dmg > 0 && String(f.l).startsWith("Dívida");
  if (!plan.failed && debtor?.fx?.some(owes) && plan.targets.some((t) => t.kind === "foe" && t.dmg)) setTimeout(() => mutateT(debtor, (d) => ({ fx: (d.fx || []).map((f) => {
    if (!owes(f)) return f;
    const dmg = Math.max(0, f.end.dmg - 10);
    return { ...f, end: { ...f.end, dmg }, l: f.l.replace(/\(.*\)/, dmg ? `(cobra ${dmg} no fim)` : "(dívida paga)") };
  }) })).catch((e) => console.error("dívida:", e)), 400);
  const lentGod = (character.fx || []).find((f) => f.borrowGod)?.borrowGod;
  if (lentGod && godEntries(lentGod).some((e) => e.entry.id === entry.id)) used.borrowGod = 1;
  if (Object.keys(used).length && !plan.failed) setTimeout(() => mutateT(character, (d) => ({ fx: (d.fx || []).map((f) => { const g = { ...f }; Object.keys(used).forEach((k) => delete g[k]); return g; }) })), 1500);

  plan.targets.forEach((t) => (t.fx || []).forEach((f) => {
    if (f.cmd) { f.puppetBy = character.id; if (plan.crit) f.cmd += 1; f.l = `🩷 Hipnotizado por ${character.fullName}`; }
    if (!f.noHarm) return;
    f.charm = character.id;
    f.l = `💘 Fascinado por ${character.fullName} (não pode atacar)`;
  }));
  if (act.dmg) {
    const breaks = (x) => x.noAttack || x.charm === character.id;
    for (const t of actualFoes) {
      if (!(fresh(t).fx || []).some(breaks)) continue;
      try { await mutateT(t, (d) => ({ fx: (d.fx || []).filter((x) => !breaks(x)) })); }
      catch (err) { console.warn("encanto não removido", err); }
    }
  }

  // dado 3D do teste do conjurador (ataque ou poder): rola e fecha antes dos efeitos de tela
  if (plan.test && Array.isArray(plan.test.rolls)) {
    const tr = plan.test;
    const tone = tr.die === 20 ? "nat20" : (tr.die === 1 ? "nat1" : (tr.success === true ? "ok" : (tr.success === false ? "fail" : "")));
    const caption = [
      entry.n,
      act.l && act.l !== entry.n ? act.l : "",
      tr.success === true ? "sucesso" : (tr.success === false ? "falha" : ""),
      tr.advantage ? "vantagem" : tr.disadvantage ? "desvantagem" : ""
    ].filter(Boolean).join(" · ");
    try {
      await rollOverlay({ sides: 20, values: tr.rolls, keep: tr.rolls.length > 1 ? tr.rolls.indexOf(tr.die) : null, tone, big: tr.total, caption, hold: 1100, waitClose: true });
    } catch (err) {
      console.warn("Falha na animação do dado:", err);
    }
  }

  // efeitos de tela e som: um por deus; ultimate e 20 natural ocupam a tela inteira
  const godFx = (kind === "comum" || kind === "ultimate" || kind === "presente") ? godOf(character) : null;
  if (!plan.failed && godFx?.id === "hefesto") anvilStrike();
  if (!plan.failed) playFx({ god: godFx, monster: kind === "mon", kind: kind === "ultimate" ? "ultimate" : "power", crit: plan.crit, title: entry.n, fxId: godFx?.id === "poseidon" ? `${entry.id}-${act.id}` : entry.id });
  else if (plan.crit) playFx({ crit: true });
  const rows = [];
  const logs = [];
  const cardT = [];           // resumo por alvo para o cartão de resultado
  const selfChips = [];       // o que aconteceu com quem usou
  const attrName = (k) => attrLabel(k);

  // frase de invocação: uma linha de narração para o histórico e para o resultado
  let narr = "";
  const godN = godOf(character);
  if (plan.failed) narr = randomLine(FAIL_LINES);
  else if (kind === "punch") narr = randomLine(PUNCH_LINES);
  else if (kind === "mon") narr = randomLine(MONSTER_LINES(character.fullName, entry.n));
  else if (kind === "item") {
    const it = (character.items || []).find((i) => `item:${i.id}` === entry.id);
    narr = randomLine(it && it.atk ? (isHunger(ctx.campaign()) ? HG_WEAPON_LINES(entry.n, it.atk.range === "ranged") : WEAPON_LINES(entry.n, it.atk.range === "ranged")) : MAGIC_ITEM_LINES(entry.n));
  } else if (godN) narr = lineFor(godN.id, entry.id, act.id) || entry.d || "";
  if (plan.crit && !plan.failed) narr = `${narr} ${randomLine(CRIT_LINES)}`.trim();
  const narrHtml = narr ? `<span class="pz-narr">“${esc(narr)}”</span>` : "";

  if (selfAttack) rows.push(`<div class="pz-line fail">🌀 INSANO: você atacou a si mesmo!</div>`);
  if (plan.test) rows.push(`<div class="pz-line pz-test ${plan.failed ? "fail" : "ok"}${plan.crit ? " crit" : ""}">${plan.crit ? "★ 20 NATURAL — " : (plan.test.die === 1 ? "1 natural — " : "")}${esc(d20Message(plan.test))}</div>`);
  if (plan.contest != null) rows.push(`<div class="pz-line">Seu total para a contestação: <b>${plan.contest}</b></div>`);
  if (selfAttack) logs.push(`🌀 ${who}, INSANO, atacou a si mesmo.`);
  if (plan.failed) logs.push(`🎲 ${who} tentou <b>${esc(entry.n)}</b> (${esc(act.l)}), mas o teste falhou.${narrHtml ? `<br>${narrHtml}` : ""}`);

  // energia restaurada por consumíveis (antes dos alvos)
  if (act.energy && !plan.failed) for (const ally of allies) {
    const target = fresh(ally);
    const got = await deliver(fresh(character), { dmg: 0, heal: 0, stopBleed: false, fx: [], used: [], energy: act.energy, src: plan.src, bleed: 0, pierce: false }, target, entry, act);
    logs.push(got.log);
    cardT.push({ name: target.fullName, mon: false, role: target.id === character.id ? "self" : "ally", outcome: "energy", energy: act.energy, queued: !!got.queued });
    rows.push(`<div class="pz-line">${esc(target.fullName)}: <b>${act.energy >= 999 ? "energia cheia" : `+${act.energy} de energia`}</b>${got.queued ? " (aguardando aplicação)" : ""}</div>`);
  }
  // 1) alvos
  for (const t of plan.targets) {
    if (act.energy && !plan.failed && t.kind !== "foe" && !t.heal && !t.fx.length) continue;
    let target = fresh(t.target);
    const packet = { dt: act.dt || "", dmg: t.dmg ? t.dmg.total : 0, heal: t.heal || 0, stopBleed: !!t.stopBleed, fx: t.fx, src: plan.src, bleed: t.bleed || 0, pierce: !!t.pierce,
      by: character.isMonster ? character.summon?.ownerId : character.id,
      magic: ["mágico", "arcano", "luminoso", "radiante"].includes(act.dt),
      used: (t.resist && t.resist.opposed && t.resist.attr === "agilidade" ? EN.liveFx(target, now).filter((f) => f.dodge).map((f) => f.id) : []).concat(t.take || [], act.eatFx && !plan.failed && t.hit !== false ? EN.liveFx(target, now).filter((f) => String(f.l).startsWith(act.eatFx)).map((f) => f.id) : []) };
    if (t.kind !== "foe") { if (act.cleanse) packet.cleanse = act.cleanse; if (act.divine) packet.divine = true; if (act.antidote) packet.antidote = true; }
    target = intercept(character, target, packet);
    const hasEffect = packet.energy > 0 || packet.used.length || packet.dmg > 0 || packet.heal > 0 || packet.stopBleed || packet.fx.length || packet.cleanse || packet.divine || packet.antidote;
    const bits = [];
    if (t.resist && t.resist.opposed) bits.push(`defesa ${attrLabel(t.resist.attr)}: 1d20 (${t.resist.die}) + ${t.resist.bonus} = ${t.resist.total} vs ataque ${t.resist.need} → <b>${t.hit ? "atingido" : "esquivou"}</b>`);
    else if (t.resist) bits.push(`resistência ${attrLabel(t.resist.attr)}: ${t.resist.total}${t.resist.contest ? ` contra ${t.resist.need - 1}` : ` (precisa ${t.resist.need}+)`} → <b>${t.resisted ? "resistiu" : "falhou"}</b>`);
    if (t.dmg) bits.push(`dano <b>${t.dmg.total}</b> (${esc(t.dmg.text)}${t.dmg.mult > 1 ? ` ×${t.dmg.mult}` : ""})`);
    if (t.heal) bits.push(`cura <b>${t.heal}</b>`);
    if (t.fx.length) bits.push(t.fx.map((f) => esc(f.l)).join("; "));
    if (t.take) bits.push(`📮 perdeu: ${esc(plan.moved)}`);
    const header = `<b>${target.isMonster ? `${esc(target.ico || "👹")} ` : ""}${esc(target.fullName)}</b>`;
    let status = "";
    let delivered_ = null;
    const guard = EN.liveFx(fresh(target), now).filter((f) => f.retaliate).sort((a, b) => String(b.retaliate).localeCompare(String(a.retaliate)));
    const defenseLog = t.resist && t.resist.opposed
      ? `🛡️ ${header} rolou 1d20 (${t.resist.die}) + ${attrLabel(t.resist.attr)} (${t.resist.bonus}) = ${t.resist.total} contra ataque ${t.resist.need}: <b>${t.hit ? "atingido" : "esquivou"}</b>.`
      : "";
    if (hasEffect) {
      const delivered = await deliver(target, packet, character, entry, act);
      if (isPercy(ctx.campaign())) await rewardSupport(ctx, character, target, packet, delivered);
      status = delivered.queued ? ` <em class="pz-queued">⏳ aguardando ${ctx.isNarrator() ? "o dono da ficha" : "o narrador ou o dono da ficha"} aplicar</em>` : (delivered.steps && delivered.steps.length ? ` <em>(${delivered.steps.map(esc).join("; ")})</em>` : "");
      const moveLog = t.take ? `📮 ${esc(plan.moved)} foi arrancado de ${header} pelo arco-íris.` : "";
      const main = moveLog && !t.fx.length ? moveLog : delivered.log;
      logs.push(defenseLog ? `${defenseLog}<br>${main}` : main);
      delivered_ = delivered;
    } else if (defenseLog) logs.push(defenseLog);
    rows.push(`<div class="pz-line">${header}: ${bits.join(" · ") || "sem efeito"}${status}</div>`);
    // Égide Tempestuosa: quem acerta corpo a corpo leva o rebote
    const shield = packet.dmg > 0 && target.id !== character.id && guard.find((f) => (act.melee ? !f.reflect : (f.reflect && packet.magic)));
    if (shield) {
      const zap = EN.rollDice(shield.retaliate, Math.random).total;
      const back = await deliver(fresh(character), { dmg: zap, heal: 0, stopBleed: false, fx: [], used: [], magic: true, dt: shield.rdt || "elétrico", src: shield.src, bleed: 0, pierce: false }, target, { n: shield.src }, { l: "rebate" });
      logs.push(back.log);
      rows.push(`<div class="pz-line fail">${shield.reflect ? "🪞" : (shield.rdt ? "💀" : "⚡")} A ${esc(shield.src)} rebateu ${zap} de dano ${esc(shield.rdt || "elétrico")} em você.</div>`);
      selfChips.push({ tone: "bad", html: `${shield.reflect ? "🪞" : (shield.rdt ? "💀" : "⚡")} ${esc(shield.src)} rebateu <b>${zap}</b> de dano em você` });
    }
    {
      const d = delivered_ || {};
      let outcome;
      if (t.kind === "foe") {
        if (d.decoy) outcome = "decoy";
        else if (t.resist && t.resist.opposed && !t.hit) outcome = "dodge";
        else if (t.resisted && t.resist && !t.dmg) outcome = "resist";
        else outcome = t.dmg ? (plan.crit ? "crit" : "hit") : "applied";
      } else outcome = t.heal ? "heal" : (t.fx.length ? "buff" : "applied");
      const showFx = !(d.decoy) ? t.fx.filter((f) => outcome !== "resist" && outcome !== "dodge") : [];
      cardT.push({ name: target.fullName, ico: target.ico, mon: !!target.isMonster, role: t.kind === "foe" ? "foe" : (t.kind === "self" ? "self" : "ally"), outcome,
        hasDmg: !!t.dmg, rolled: t.dmg ? t.dmg.total : 0, applied: d.applied || 0, absorbed: d.absorbed || 0, pierce: !!t.pierce, bled: !!d.bled, queued: !!d.queued,
        heal: t.heal || 0, stopBleed: !!t.stopBleed, before: d.before, after: d.after, dead: !!d.dead, woke: !!d.woke, phase: d.phase, amplified: d.amplified, fx: showFx,
        defense: t.resist && t.resist.opposed ? { total: t.resist.total, need: t.resist.need, attrLabel: attrName(t.resist.attr) } : null,
        resist: t.resist && !t.resist.opposed ? { total: t.resist.total, need: t.resist.need, contest: !!t.resist.contest, attrLabel: attrName(t.resist.attr) } : null,
        extra: t.take ? [{ tone: "warn", html: `📮 perdeu: ${esc(plan.moved)}` }] : t.resisted && t.dmg && t.resist && !t.resist.opposed ? [{ tone: "warn", html: "🧠 resistiu ao efeito extra" }] : [] });
    }
  }

  if (kind === "item" && (character.items || []).some((i) => `item:${i.id}` === entry.id && i.key === "lamina_estigia")) {
    const drained = Math.ceil(cardT.reduce((n, x) => n + (x.role === "foe" ? x.applied || 0 : 0), 0) / 2);
    if (drained > 0) {
      const back = await deliver(fresh(character), { dmg: 0, heal: drained, stopBleed: false, fx: [], used: [], src: entry.n, bleed: 0, pierce: false }, character, entry, act);
      logs.push(back.log);
      selfChips.push({ tone: "good", html: `🖤 a lâmina devolveu <b>${drained}</b> de vida` });
    }
  }

  // 2) o próprio conjurador: recarga, efeitos próprios e custo (atômico)
  const selfFx = plan.selfFx;
  if (act.eatSelf && !plan.failed) plan.usedFx.push(...EN.liveFx(fresh(character), now).filter((f) => String(f.l).startsWith(act.needSelf)).map((f) => f.id));
  const cost = plan.failed ? 0 : plan.cost;
  let selfMsg = "";
  let frustration = null;
  let spendRes = null;
  const spendUsage = { ...EN.usageOf(act), skip: plan.targets.flatMap((t) => (t.fx || []).map((f) => f.id)) };
  await mutateT(character, (data) => {
    const t0 = Date.now();
    const patch = { cds: EN.startCd(data.cds, entry, act, t0, cdf(data, kind)) };
    // lembra quem o monstro atacou, para não repetir no próximo ataque
    if (character.isMonster && !character.summon && act.foe && foes.length && ctx.isNarrator()) patch.lastTargets = foes.filter((f) => !f.isMonster).map((f) => f.id);
    if (plan.betrayed) patch.impostor = { ...data.impostor, betrayed: true };
    if (character.isMonster && character.summon && !plan.failed) patch.actsLeft = Math.max(0, (data.actsLeft != null ? data.actsLeft : (character.summon.acts || 3)) - 1);
    if (entry.id === "punch" || String(entry.id).startsWith("item:") || (String(entry.id).startsWith("mon:") && !act.cd)) delete patch.cds;
    if (plan.failed && isHunger(ctx.campaign()) && !character.isMonster && (act.dmg || act.melee || act.ranged)) {
      const before = Math.max(0, Math.min(100, Math.round(data.sanity || 0)));
      const after = Math.min(100, before + cutSanity(data, 5));
      patch.sanity = after;
      frustration = { amount: after - before, insane: after >= 100 && before < 100 };
    }
    // munição gasta, cargas de objetos mágicos, itens de uso único (e, no Jogos Vorazes, erva preta e veneno)
    if (kind === "item") {
      const iid = String(entry.id).slice(5);
      const src = data.items || [];
      const used = src.find((it) => it.id === iid);
      const changes = used && (act.consumeItem || (used.mg && used.mg.charges != null) || (used.atk && (used.atk.ammo != null || used.atk.coated)) || (isPercy(campaign) && wears(used)));
      if (changes) patch.items = src.flatMap((orig) => {
        if (orig.id !== iid) return [orig];
        const it = isPercy(campaign) && !act.consumeItem ? addWear(orig, plan.test?.die === 1) : orig;
        if (act.consumeItem) return it.quantity > 1 ? [{ ...it, quantity: it.quantity - 1 }] : [];
        if (it.mg && it.mg.charges != null) {
          const charges = Math.max(0, it.mg.charges - 1);
          if (charges === 0 && it.quantity > 1 && !it.mg.recharge) return [{ ...it, quantity: it.quantity - 1, mg: { ...it.mg, charges: it.mg.chargesMax ?? it.mg.charges } }];
          return [{ ...it, mg: { ...it.mg, charges, ...(it.mg.recharge ? { usedAt: it.mg.usedAt || Date.now() } : {}) }, ...(charges === 0 ? { broken: true } : {}) }];
        }
        if (!it.atk) return [it];
        const atk = { ...it.atk };
        if (atk.ammo != null) atk.ammo = Math.max(0, atk.ammo - 1);
        if (atk.coated) delete atk.coated;
        return [{ ...it, atk }];
      });
    }

    if (nrg) patch.energy = NRG.spendEnergy(data, nrg, t0);

    // efeitos com "ações" que esta ação usa são gastos antes de entrarem os efeitos novos (os novos não são gastos na mesma ação)
    spendRes = EN.spendFx(data, spendUsage, t0);
    let kept = foes.length && (act.dmg || act.ap) ? spendRes.fx.filter((f) => !f.breakOnAttack) : spendRes.fx;
    if (!plan.failed && plan.usedFx.length) kept = kept.filter((f) => !plan.usedFx.includes(f.id));
    if (act.needGroup) kept = kept.filter((f) => f.group !== act.needGroup);   // a face é estilhaçada
    const fx = EN.stackFx(kept, plan.failed ? [] : selfFx);
    if ((selfFx.length && !plan.failed) || plan.usedFx.length || spendRes.spent.length || kept.length !== spendRes.fx.length) patch.fx = fx;
    if (cost) {
      const max = maxDamageOf(data), nd = (data.damage || 0) + cost;
      if (nd >= max) { patch.damage = Math.max(0, max - 1); patch.fx = (patch.fx || fx).concat([EN.makeFx({ l: "Inconsciente (custo do poder)", blockAction: true, bad: 1 }, entry.n, t0)]); selfMsg = ` — ficou <b>inconsciente</b> pelo custo`; }
      else { patch.damage = nd; selfMsg = ` — pagou ${cost}% de dano`; }
    }
    return patch;
  });
  if (!plan.failed && act.summon) {
    try {
      const made = await spawnSummons(character, entry, act);
      made.forEach((m) => { rows.push(`<div class="pz-line good">${esc(m.ico)} <b>${esc(m.fullName)}</b> surge: ${m.hpMax} de vida, ${act.summon.acts || 3} ataques, ${act.summon.min || 10} min.</div>`); selfChips.push({ tone: "good", html: `${esc(m.ico)} <b>${esc(m.fullName)}</b> surgiu <small>${m.hpMax} de vida · ${act.summon.acts || 3} ataques · ${act.summon.min || 10} min</small>` }); });
      if (made.length) ctx.log(entry.id === "coruja" ? "🦉" : "👻", `${who} convocou ${made.map((m) => `<b>${esc(m.ico)} ${esc(m.fullName)}</b>`).join(" e ")}!`);
    } catch (err) {
      console.error("percy convocação:", err);
      selfChips.push({ tone: "bad", html: "👻 os invocados não atenderam ao chamado" });
      rows.push(`<div class="pz-line fail">Os invocados não atenderam ao chamado (${esc(ctx.describeError(err, "erro ao convocar"))}). Peça ao narrador para publicar as regras novas do Firebase.</div>`);
    }
  }
  if (frustration) {
    rows.push(`<div class="pz-line">Frustração: +${frustration.amount}% de sanidade.</div>`);
    selfChips.push({ tone: "bad", html: `🌀 +${frustration.amount}% de sanidade${frustration.insane ? " — <b>INSANO</b>" : ""}` });
    logs.push(`🌀 ${who} recebeu +${frustration.amount}% de sanidade pela frustração do ataque.`);
    if (frustration.insane) logs.push(`🌀 ${who} perdeu o juízo e ficou <b>INSANO</b>.`);
  }
  if (spendRes && spendRes.spent.length) {
    spendRes.spent.forEach((s) => selfChips.push({ tone: "mute", html: `⏳ ${esc(s.l)}: ${s.left > 0 ? `restam ${s.left}` : "<b>acabou</b>"}` }));
    spendRes.spent.forEach((s) => rows.push(`<div class="pz-line">⏳ ${esc(s.l)}: gastou 1 ação${s.left > 0 ? ` (restam ${s.left})` : " — <b>o efeito acabou</b>"}.</div>`));
    logs.push(`⏳ ${who} gastou ação de: ${spendRes.spent.map(spentLabel).join("; ")}.`);
  }
  if (!plan.failed) {
    selfFx.forEach((f) => { rows.push(`<div class="pz-line good">Você ganhou: ${esc(f.l)}</div>`); selfChips.push({ raw: fxChip(f, now) }); });
    if (cost) { rows.push(`<div class="pz-line">Custo: ${cost}% de dano${selfMsg.includes("inconsciente") ? " — <b>inconsciente</b>" : ""}</div>`); selfChips.push({ tone: "bad", html: `💔 custou <b>${cost}%</b> de dano${selfMsg.includes("inconsciente") ? " — <b>inconsciente</b>" : ""}` }); }
    if (act.note) selfChips.push({ tone: "info", html: "📜 efeito narrativo: o narrador resolve" });
    if (act.note) rows.push(`<div class="pz-line">Efeito narrativo: o narrador resolve conforme a descrição do poder.</div>`);
    if (!plan.targets.length && !selfFx.length && !act.note) rows.push(`<div class="pz-line">Registrado.</div>`);
  }
  if (!plan.failed) logs.unshift(`${kind === "ultimate" ? "⚡" : kind === "presente" ? "🎁" : kind === "item" ? ((act.dmg || act.melee || act.ranged || act.rs) ? "⚔️" : "🎒") : "✨"} ${who} usou <b>${esc(entry.n)}</b> — ${esc(act.l)}${plan.test ? ` (${esc(d20Message(plan.test))}${plan.crit ? " ★ 20 natural" : ""})` : ""}${selfMsg}.${narrHtml ? `<br>${narrHtml}` : ""}`);
  logs.forEach((l) => { const m = l.match(/^(\S+)\s+([\s\S]*)$/); ctx.log(m ? m[1] : "🎲", m ? m[2] : l); });
  // ---- cartão de resultado ----
  if (nrg && !plan.failed) selfChips.unshift({ tone: "info", html: `⚡ −${nrg} de Energia Divina` });
  const cdTxt = EN.cdLabel(act);
  if (cdTxt && !plan.failed && entry.id !== "punch" && !String(entry.id).startsWith("item:")) selfChips.push({ tone: "mute", html: `⏱ recarga: ${esc(cdTxt)}` });
  const usedItem = kind === "item" ? (character.items || []).find((i) => `item:${i.id}` === entry.id) : null;
  if (usedItem && !plan.failed) {
    if (act.consumeItem) selfChips.push({ tone: "mute", html: "🧪 item consumido" });
    else if (usedItem.mg && usedItem.mg.charges != null) { const left = Math.max(0, usedItem.mg.charges - 1); selfChips.push({ tone: left ? "mute" : "warn", html: `🔋 restam <b>${left}</b>/${usedItem.mg.chargesMax ?? usedItem.mg.charges}${left ? "" : " — o item se esgotou"}` }); }
    else if (usedItem.atk && usedItem.atk.ammo != null) selfChips.push({ tone: usedItem.atk.ammo - 1 > 0 ? "mute" : "warn", html: `🏹 munição: <b>${Math.max(0, usedItem.atk.ammo - 1)}</b>/${usedItem.atk.ammoMax ?? usedItem.atk.ammo}` });
  }
  if (usedItem && isPercy(campaign) && !act.consumeItem && wears(usedItem)) {
    const left = durLeft(addWear(usedItem, plan.test?.die === 1));
    selfChips.push({ tone: left ? "mute" : "warn", html: left ? `🔧 durabilidade: <b>${left}</b>/${durMax(usedItem)}` : "💥 <b>quebrou</b>: precisa de conserto" });
  }
  if (selfAttack) selfChips.unshift({ tone: "bad", html: "🌀 INSANO: atacou a si mesmo" });
  const isAttack = !!(act.dmg || act.melee || act.ranged);
  const foesC = cardT.filter((x) => x.role === "foe");
  let vKey;
  if (plan.failed) vKey = plan.test && plan.test.die === 1 ? "fumble" : (isAttack ? "miss" : "fail");
  else if (foesC.length) {
    const landed = foesC.some((x) => ["hit", "crit", "applied"].includes(x.outcome));
    if (!landed) vKey = foesC.every((x) => x.outcome === "resist") ? "resisted" : (plan.test && plan.test.die === 1 ? "fumble" : "miss");
    else vKey = plan.crit ? "crit" : "hit";
  } else if (plan.test) vKey = plan.crit ? "crit" : "success";
  else vKey = cardT.some((x) => x.outcome === "heal") ? "heal" : "applied";
  const verdict = { key: vKey, ...(vKey === "crit" && !isAttack ? { sub: "20 natural" } : {}) };
  const tr = plan.test;
  const die = tr && Array.isArray(tr.rolls) ? { face: tr.die, bonus: tr.bonus, total: tr.total, tone: tr.die === 20 ? "nat20" : tr.die === 1 ? "nat1" : "",
    note: plan.targets.some((x) => x.resist && x.resist.opposed) ? "contra a defesa" : (tr.test ? `precisa ${tr.test.min}+` : "") } : null;
  const icoOf = kind === "punch" ? "✊" : kind === "mon" ? esc(character.ico || "👹") : kind === "item" ? (isAttack ? "⚔️" : "🎒") : kind === "ultimate" ? "⚡" : kind === "presente" ? "🎁" : (godN ? esc(godN.ico || "✨") : "✨");
  const detailsHtml = rows.join("");
  return resultCardHtml({ title: entry.n, sub: act.l && act.l !== entry.n ? act.l : "", icon: icoOf, accent: godN && (kind === "comum" || kind === "ultimate" || kind === "presente") ? godN.color : null,
    verdict, die, narr, targets: cardT, self: { title: character.isMonster ? "No monstro" : "Em você", chips: selfChips }, details: detailsHtml });
}

// entrega a um alvo: direto se tiver permissão, senão pela fila de hits
async function deliver(target, packet, caster, entry, act){
  const cid = ctx.campaign().id;
  const tname = `<b>${esc(target.fullName)}</b>`;
  const direct = true;     // Percy e Jogos Vorazes: o ataque é aplicado na hora, sem esperar dono ou narrador (a fila só vale se as regras antigas negarem)
  if (direct) {
    let res = null;
    try {
    await mutateT(target, (data) => { res = EN.applyPacket(data, { ...packet }, Date.now()); return res.patch; });
    return { queued: false, steps: res.steps, applied: Math.max(0, res.after - res.before), absorbed: res.absorbed || 0, bled: !!res.bled, before: res.before, after: res.after, max: res.max, decoy: !!res.decoy, woke: !!res.woke, phase: res.phase || null, amplified: res.amplified || 0, dead: res.after >= res.max && res.before < res.max, log: describeApplied(tname, { ...packet, bled: res.bled }, res, "", !!target.isMonster) };
    } catch (err) {
      // sem permissão de escrita (regras do Firestore antigas): cai na fila de hits
      if (canWrite(target) || !/permission|insufficient/i.test(String((err && (err.code || err.message)) || ""))) throw err;
    }
  }
  await ctx.api.createHit(cid, {
    targetId: target.id, targetKind: target.isMonster ? "monster" : "character", targetName: target.fullName, byName: caster.fullName, byHandle: ctx.handle(),
    src: packet.src, packet: { dt: packet.dt || "", dmg: packet.dmg, heal: packet.heal, stopBleed: packet.stopBleed, fx: packet.fx, src: packet.src, bleed: packet.bleed || 0, pierce: !!packet.pierce, magic: !!packet.magic, used: packet.used || [], energy: packet.energy || 0, cleanse: packet.cleanse || "", divine: !!packet.divine, antidote: !!packet.antidote },
  });
  return { queued: true, log: `⏳ ${tname} vai sofrer/receber os efeitos de <b>${esc(packet.src)}</b> (de <b>${esc(caster.fullName)}</b>) — aguardando aplicação.` };
}

// cria os guerreiros (cards de monstro) e dispensa os de uma convocação anterior do mesmo poder
async function spawnSummons(owner, entry, act){
  const cid = ctx.campaign().id, now = Date.now();
  const mine = (m) => m.summon && m.summon.ownerId === owner.id && m.summon.src === entry.id;
  for (const old of monstersNow().filter(mine)) await ctx.api.deleteMonster(cid, old.id).catch(() => {});
  const made = [];
  for (const key of act.summon.tpl) {
    const t = SUMMON_TEMPLATES[key];
    if (!t) continue;
    const data = { ...JSON.parse(JSON.stringify(t)), tpl: key, v: 1, revealed: true, actsLeft: act.summon.acts || 3,
      attacks: (t.attacks || []).map((a, i) => ({ ...a, id: `s${i}` })),
      summon: { ownerId: owner.id, ownerUid: ctx.uid ? ctx.uid() : "", ownerName: owner.fullName, src: entry.id, acts: act.summon.acts || 3, expiresAt: now + (act.summon.min || 10) * 60000 } };
    await ctx.api.createMonster(cid, data);
    made.push(data);
  }
  return made;
}
const fading = new Map();
// convocados: somem quando o tempo acaba, os ataques acabam ou depois de caírem (quem apaga é o dono ou o narrador)
function sweepSummons(now){
  const cid = ctx.campaign().id, uid = ctx.uid ? ctx.uid() : "";
  for (const m of monstersNow()) {
    if (!m.summon) continue;
    const mine = ctx.isNarrator() || (uid && m.summon.ownerUid === uid);
    if (!mine) continue;
    const over = isDead(m) || m.actsLeft === 0;
    if (over && !fading.has(m.id)) fading.set(m.id, now);
    const gone = (m.summon.expiresAt || 0) <= now || (over && now - fading.get(m.id) > 5000);
    if (!gone || fading.get(`del:${m.id}`)) continue;
    fading.set(`del:${m.id}`, now);
    ctx.api.deleteMonster(cid, m.id).catch((e) => console.error("percy convocado:", e));
    if (uid && m.summon.ownerUid === uid) ctx.log("💨", `<b>${esc(m.ico || "")} ${esc(m.fullName)}</b> ${isDead(m) ? "foi dissipado" : m.tpl === "coruja_atena" ? "voltou aos céus" : "se desfez nas sombras"}.`);
  }
}
// assinatura das criaturas derrotadas ainda absorvíveis (a ficha redesenha o botão do Bidente quando muda)
// imagens prismáticas ativas (Íris): quantas, para a ficha mostrar os reflexos
export function percyDecoys(character){
  return EN.liveFx(character, Date.now()).reduce((n, f) => n + (f.decoy > 0 ? f.decoy : 0), 0);
}
export function percyGhosts(character){
  const n = Math.min(2, percyDecoys(character));
  return Array.from({ length: n }, (_, i) => `<img class="pz-ghost g${i + 1}" src="${esc(character.photoUrl)}" alt="" aria-hidden="true">`).join("");
}
const owlOf = (c) => monstersNow().find((m) => m.summon && m.summon.ownerId === c.id && m.summon.src === "coruja" && !isDead(m) && m.actsLeft !== 0 && m.summon.expiresAt > Date.now());
export const drainSig = () => puppetSig() + monstersNow().filter((m) => m.summon?.src === "coruja").map((m) => `${m.id}:${m.damage || 0}:${m.actsLeft}`).join() + allTargets().filter((c) => isDead(c) && c.hitBy && !c.drained && !c.summon).map((c) => c.id).sort().join(",");

function describeApplied(tname, packet0, res, via, mon){
  const packet = res.decoy ? { ...packet0, dmg: 0, fx: (packet0.fx || []).filter((f) => !f.bad) } : packet0;
  const bits = [];
  if (res.decoy) bits.push(`🪞 o golpe atingiu uma <b>imagem prismática</b>, que se desfez sem causar dano${(res.steps || []).some((x) => /restam/.test(x)) ? ` (${res.steps.find((x) => /restam/.test(x)).match(/restam \d+/)[0]})` : ""}`);
  // monstros: sem % nem vida restante (o narrador decide o que o grupo sabe)
  if (packet.dmg > 0) {
    const took = res.taken != null ? res.taken : packet.dmg - (res.absorbed || 0);
    const note = res.amplified ? ` (${res.amplified < 2 ? "🎯 falha exposta" : "🐾 forma animal"}: ×${String(res.amplified).replace(".", ",")})` : (res.absorbed ? ` (${res.absorbed} absorvido)` : "");
    bits.push(mon ? `sofreu <b>${took}</b> de dano${note}` : `sofreu <b>${took}%</b> de dano${note} — agora em ${res.after}%`);
  }
  if (packet.heal > 0) bits.push(mon ? `se recuperou` : `recuperou <b>${Math.min(packet.heal, res.before)}%</b> de dano — agora em ${res.after}%`);
  if (packet.energy > 0) bits.push("recuperou Energia Divina");
  if (packet.stopBleed) bits.push("teve o sangramento estancado");
  if (res.bled) bits.push("🩸 começou a sangrar");
  if (res.woke) bits.push("recobrou a consciência");
  if (res.phase) bits.push(`😈 entrou na <b>Fase 2</b>: ${esc(res.phase)}`);
  if (packet.fx && packet.fx.length) bits.push(`recebeu: ${packet.fx.map((f) => esc(f.l)).join("; ")}`);
  const dead = res.after >= res.max && res.before < res.max ? (mon ? " ☠️ foi derrotado!" : " ☠️ morreu.") : "";
  return `${packet.dmg > 0 ? "🩸" : "💚"} ${tname}: ${bits.join(", ")}${via ? ` <small>(${via})</small>` : ""}${dead}`;
}

// ============================================================
// fila de hits (ataques entre fichas) e passagem do tempo
// ============================================================
export function onHits(hits){
  if (!ctx || !combatOn(ctx.campaign())) return;
  (hits || []).filter((h) => !h.applied && !inflight.has(h.id) && !isDenied(`hit:${h.id}`)).forEach((h) => {
    const target = allTargets().find((c) => c.id === h.targetId);
    if (!target) return;
    inflight.add(h.id);
    let res = null;
    ctx.api.applyHit(ctx.campaign().id, h.id, h.targetId, (data, hit) => { res = EN.applyPacket(data, { ...hit.packet }, Date.now()); return res.patch; }, h.targetKind === "monster" ? "monster" : undefined)
      .then((done) => { if (done && res) { const l = describeApplied(`<b>${target.isMonster ? `${esc(target.ico || "👹")} ` : ""}${esc(target.fullName)}</b>`, h.packet, res, `${esc(h.src || "ataque")} de <b>${esc(h.byName || "?")}</b>`, !!target.isMonster); const m = l.match(/^(\S+)\s+([\s\S]*)$/); ctx.log(m[1], m[2]); } })
      .catch((e) => { markDenied(`hit:${h.id}`, e); console.error("percy hit:", e); })
      .finally(() => inflight.delete(h.id));
  });
}

// Tentativa única de apagar "Em chamas": teste de Agilidade (Normal, 10+). Sucesso apaga o efeito;
// falha marca o efeito como "já tentou" (não dá para repetir). Vale para fichas e monstros.
const dousing = new Set();
export async function douseFire(character, fxId){
  const ch = fresh(character), now = Date.now();
  const f = EN.liveFx(ch, now).find((x) => x.id === fxId);
  if (!f || !f.burn || f.tried || dousing.has(fxId)) return;
  const poison = !!f.burn.poison, attr = poison ? "vigor" : "agilidade";
  if (EN.actionBlockers(ch, now).length) { showAlert(`⛔ Esta ficha está impedida de agir, então não dá para tentar ${poison ? "expelir o veneno" : "apagar o fogo"}.\n\nNada foi gasto. Esta tentativa não conta como ação desperdiçada: o bloqueio continua.`, { title: "/bin/acao_bloqueada" }); return; }
  dousing.add(fxId);
  try {
    const camp = ctx.campaign();
    const insane = !!camp.sanityEnabled && isInsane(ch) && !ch.isMonster;
    const bonus = insane ? 0 : EN.effAttr(ch, attr, now);
    const dis = (ch.isMonster ? false : ctx.disadv(ch)) || fxRollFlag(ch, "dis", [attr], now);
    const r = rollD20(attr, bonus, poison ? "dificil" : "normal", Math.random, dis, fxRollFlag(ch, "adv", [attr], now));
    try {
      const tone = r.die === 20 ? "nat20" : (r.die === 1 ? "nat1" : (r.success ? "ok" : "fail"));
      await rollOverlay({ sides: 20, values: r.rolls, keep: r.rolls.length > 1 ? r.rolls.indexOf(r.die) : null, tone, big: r.total, caption: `${poison ? "Expelir o veneno" : "Apagar o fogo"} · ${r.success ? "sucesso" : "falha"}`, hold: 1000, waitClose: true });
    } catch (e) { console.warn("animação do dado:", e); }
    let applied = false;
    await mutateT(ch, (data) => {
      const cur = (data.fx || []).find((x) => x.id === fxId);
      applied = !!(cur && cur.burn && !cur.tried);        // outra aba pode ter resolvido antes
      if (!applied) return null;
      return { fx: r.success ? data.fx.filter((x) => x.id !== fxId) : data.fx.map((x) => (x.id === fxId ? { ...x, tried: true } : x)) };
    });
    if (applied) ctx.log(poison ? "🐍" : r.success ? "🧯" : "🔥", poison
      ? `<b>${esc(ch.fullName)}</b> ${r.success ? "expeliu o veneno" : "tentou expelir o veneno e <b>falhou</b>"} (${esc(d20Message(r))}).`
      : r.success
      ? `<b>${esc(ch.fullName)}</b> apagou o fogo (${esc(d20Message(r))}).`
      : `<b>${esc(ch.fullName)}</b> tentou apagar o fogo e <b>falhou</b> (${esc(d20Message(r))}). O fogo continua a queimar.`);
  } finally { dousing.delete(fxId); }
}

let refreshTimer = null;
const pruning = new Set();
function tick(){
  if (!ctx) return;
  const camp = ctx.campaign();
  if (!combatOn(camp)) return;
  const now = Date.now();
  let expired = false;
  document.querySelectorAll("[data-until]").forEach((el) => {
    const u = parseInt(el.dataset.until, 10);
    if (u <= now) expired = true; else el.textContent = fmtMs(u - now);
  });
  allTargets().forEach((c) => {
    if (pruning.has(c.id) || isDenied(`fx:${c.id}`)) return;
    if (canWrite(c) && !c.isMonster && migrateNarrativeItems(c.items)) {           // itens narrativos antigos ganham a função nova
      pruning.add(c.id);
      ctx.api.mutateCharacter(camp.id, c.id, (data) => { const m = migrateNarrativeItems(data.items); return m ? { items: m } : null; }, kindOf(c))
        .catch((e) => console.error("percy itens:", e)).finally(() => pruning.delete(c.id));
      return;
    }
    if (isDead(c)) return;
    const r = EN.pruneFx(c, now), b = EN.burnTick(c, now);
    const stamp = !camp.combat?.on && canWrite(c) && EN.limitFx(c.fx, now).changed;     // começa a contar o prazo máximo
    if (!r.changed && !b.changed && !stamp) return;
    pruning.add(c.id);
    let done = null;      // só quem realmente gravou registra no histórico (vários navegadores abertos não duplicam)
    ctx.api.mutateCharacter(camp.id, c.id, (data) => {
      const t = Date.now();
      const bt = EN.burnTick(data, t);
      const lim = stamp ? EN.limitFx(bt.fx, t) : { fx: bt.fx, changed: false };
      const p = EN.pruneFx({ ...data, fx: lim.fx }, t);
      if (!p.changed && !bt.changed && !lim.changed) { done = null; return null; }
      const patch = { fx: p.fx };
      const nextMax = maxDamageOf({ ...data, fx: p.fx }, t);
      const nextDamage = Math.min(nextMax, Math.max(0, (data.damage || 0) + bt.dmg + p.endDmg));
      if (bt.dmg || p.endDmg || nextDamage !== (data.damage || 0)) patch.damage = nextDamage;
      done = { burn: bt, endDmg: p.endDmg, gone: p.gone, dead: nextDamage >= nextMax && (data.damage || 0) < nextMax };
      return patch;
    }, kindOf(c)).then((applied) => {
      if (!applied || !done) return;
      const unit = c.isMonster ? "" : "%";
      done.burn.lines.forEach((ln) => ctx.log(ln.poison ? "🐍" : "🔥", `<b>${esc(c.fullName)}</b> ${ln.poison ? "sentiu o veneno avançar" : "queimou"} e sofreu <b>${ln.amount}${unit}</b> de dano (${esc(ln.l)}${ln.ticks > 1 ? `, ${ln.ticks} tiques` : ""}).`));
      if (done.endDmg) ctx.log("🩸", `<b>${esc(c.fullName)}</b> sofreu <b>${done.endDmg}${unit}</b> de dano pelo fim de <b>${esc((done.gone.find((f) => f.end) || {}).l || "efeito")}</b>.`);
      if (done.dead) ctx.log("☠️", c.isMonster ? `<b>${esc(c.fullName)}</b> foi derrotado!` : `<b>${esc(c.fullName)}</b> sucumbiu às chamas.`);
    }).catch((e) => { markDenied(`fx:${c.id}`, e); console.error("percy prune:", e); }).finally(() => pruning.delete(c.id));
  });
  try { sweepSummons(now); } catch (e) { console.error(e); }
  if (expired && !refreshTimer) refreshTimer = setTimeout(() => { refreshTimer = null; ctx.refresh(); }, 400);
}


// ---------- cena de reivindicação (escuro, símbolo brilhando, nome e poderes um a um) ----------
export function playClaimScene(godId, giftId){
  const god = GOD_BY_ID[godId];
  const gift = god && god.gifts.find((g) => g.id === giftId);
  if (!god) return Promise.resolve();
  return new Promise((resolve) => {
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = [
      ...god.powers.map((p) => ({ k: "Poder comum", e: p })),
      { k: "Ultimate", e: god.ult },
      ...(gift ? [{ k: "Presente divino", e: gift }] : []),
    ];
    const el = document.createElement("div");
    el.className = "pz-claim";
    el.style.setProperty("--god", god.color);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", `Reivindicação por ${god.n}`);
    el.innerHTML = `
      <div class="pz-claim-light"></div>
      <button type="button" class="pz-claim-skip">pular</button>
      <div class="pz-claim-stage">
        <p class="pz-claim-omen">Um sinal surge sobre a sua cabeça...</p>
        <div class="pz-claim-sym">${god.ico}</div>
        <p class="pz-claim-lead">Você foi reivindicado por</p>
        <h2 class="pz-claim-name">${esc(god.n)}</h2>
        <p class="pz-claim-title">${esc(god.tit)} · ${esc(god.dom)}</p>
        <div class="pz-claim-powers">${items.map((it) => `<div class="pz-claim-pw"><span>${it.k}</span><b>${esc(it.e.n)}</b><small>${esc(it.e.tags)}</small></div>`).join("")}</div>
        <button type="button" class="roll-btn pz-claim-go"><span class="roll-btn-text">CONTINUAR</span></button>
      </div>`;
    document.body.appendChild(el);

    const q = (sel) => el.querySelector(sel);
    const timers = [];
    let finished = false;
    const at = (ms, fn) => timers.push(setTimeout(fn, reduce ? Math.min(ms, 400) : ms));
    const tick = () => { try { import("../base/sound.js").then((m) => m.playDiceTick()).catch(() => {}); } catch { /* sem som */ } };
    const on = (sel, cls = "on") => { const n = q(sel); if (n) n.classList.add(cls); };
    const showAll = () => {
      timers.forEach(clearTimeout);
      el.classList.add("on");
      ["sym", "lead", "name", "title"].forEach((n) => on(`.pz-claim-${n}`));
      q(".pz-claim-omen").classList.add("off");
      el.querySelectorAll(".pz-claim-pw").forEach((n) => n.classList.add("on"));
      q(".pz-claim-go").classList.add("on");
      q(".pz-claim-skip").hidden = true;
    };
    const close = () => {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      document.removeEventListener("keydown", onKey);
      el.classList.add("out");
      setTimeout(() => { el.remove(); resolve(); }, reduce ? 0 : 500);
    };
    const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter") { if (q(".pz-claim-go").classList.contains("on")) close(); else showAll(); } };
    document.addEventListener("keydown", onKey);
    q(".pz-claim-skip").addEventListener("click", showAll);
    q(".pz-claim-go").addEventListener("click", close);

    requestAnimationFrame(() => el.classList.add("on"));                        // a tela escurece
    at(700, () => on(".pz-claim-omen"));
    at(2600, () => { q(".pz-claim-omen").classList.add("off"); on(".pz-claim-sym"); tick(); });   // o símbolo brilha
    at(4600, () => on(".pz-claim-lead"));
    at(5400, () => { on(".pz-claim-name"); tick(); });                          // o nome do deus
    at(6400, () => on(".pz-claim-title"));
    items.forEach((_, i) => at(7600 + i * 1100, () => { el.querySelectorAll(".pz-claim-pw")[i].classList.add("on"); tick(); }));   // poderes, um a um
    at(7600 + items.length * 1100 + 700, () => { on(".pz-claim-go"); q(".pz-claim-skip").hidden = true; });
  });
}

// ============================================================
// criação da ficha: o semideus começa indeterminado e é reivindicado por um parente divino
// ============================================================
export function takenGifts(characters, exceptId){
  const m = {};
  (characters || []).forEach((c) => { if (c.percy && c.percy.gift && c.id !== exceptId) m[giftKey(c.percy.god, c.percy.gift)] = c.fullName; });
  return m;
}

export function mountCharBlock(el, characters, current){
  const taken = takenGifts(characters, current && current.id);
  const already = !!(current && current.percy);                 // ficha que já foi reivindicada
  const sel = { god: already ? current.percy.god : null, gift: already ? current.percy.gift : null };
  let stage = already ? "claimed" : "idle";                     // idle (indeterminado) → choosing → claimed
  el.hidden = false;

  const claimedHtml = () => {
    const g = GOD_BY_ID[sel.god];
    const gf = g.gifts.find((x) => x.id === sel.gift);
    return `<div class="pz-claimed" style="--god:${g.color}">
      <span class="pz-medal">${g.ico}</span>
      <div><b class="pz-god-name">${esc(g.n)}</b><small>${esc(g.tit)} · reivindicado</small>
        <span class="pz-claimed-gift">presente divino: <b>${esc(gf ? gf.n : "?")}</b></span></div>
      <button type="button" class="btn-mini" data-replay>rever a cena</button>
    </div>`;
  };

  const draw = () => {
    if (stage === "idle") {
      el.innerHTML = `<span class="modal-label">parente divino</span>
        <div class="pz-unknown">
          <span class="pz-medal unknown">?</span>
          <div><b>Semideus indeterminado</b><small>Seu pai ou mãe divino ainda não o reivindicou. Quando o sinal vier, os deuses do Olimpo se revelam.</small></div>
        </div>
        <button type="button" class="roll-btn small-btn pz-wait" data-reveal><span class="roll-btn-text">AGUARDAR O SINAL</span></button>`;
      el.querySelector("[data-reveal]").addEventListener("click", () => { stage = "choosing"; draw(); });
      return;
    }
    if (stage === "claimed") {
      el.innerHTML = `<span class="modal-label">parente divino</span>${claimedHtml()}`;
      el.querySelector("[data-replay]").addEventListener("click", () => playClaimScene(sel.god, sel.gift));
      return;
    }
    const g = sel.god ? GOD_BY_ID[sel.god] : null;
    el.innerHTML = `
      <span class="modal-label">quem o reivindica? escolha o seu pai ou mãe divino</span>
      <div class="pz-gods">${GODS.map((x) => `<button type="button" class="pz-godbtn ${sel.god === x.id ? "on" : ""}" style="--god:${x.color}" data-god="${x.id}">
        <span class="pz-medal">${x.ico}</span><b>${esc(x.n)}</b></button>`).join("")}</div>
      ${g ? `<div class="pz-godinfo" style="--god:${g.color}">
        <b>${esc(g.n)}</b> — ${esc(g.tit)}<small>${esc(g.dom)}</small>
        <ul><li><b>Poderes comuns:</b> ${g.powers.map((p) => esc(p.n)).join(" · ")}</li><li><b>Ultimate:</b> ${esc(g.ult.n)}</li></ul>
        <span class="modal-label">presente divino (apenas um por ficha — nenhum outro semideus da campanha poderá tê-lo)</span>
        <div class="pz-gifts">${g.gifts.map((gf) => {
          const by = taken[giftKey(g.id, gf.id)];
          return `<button type="button" class="pz-giftbtn ${sel.gift === gf.id ? "on" : ""}" data-gift="${gf.id}" ${by ? "disabled" : ""}>
            <b>${esc(gf.n)}</b><small>${esc(gf.tags)}</small><span>${esc(gf.d)}</span>${by ? `<em>já reservado por ${esc(by)}</em>` : ""}</button>`;
        }).join("")}</div></div>` : `<p class="modal-rules">toque em um deus para conhecer os poderes e presentes dele.</p>`}
      <div class="pz-claim-actions">
        <button type="button" class="btn-mini" data-back>voltar</button>
        <button type="button" class="roll-btn small-btn pz-confirm" data-confirm ${sel.god && sel.gift ? "" : "disabled"}><span class="roll-btn-text">CONFIRMAR REIVINDICAÇÃO</span></button>
      </div>
      <p class="modal-rules">a escolha é definitiva: depois de confirmada, não dá para trocar de parente divino.</p>`;
    el.querySelectorAll("[data-god]").forEach((b) => b.addEventListener("click", () => { sel.god = b.dataset.god; sel.gift = null; draw(); }));
    el.querySelectorAll("[data-gift]").forEach((b) => b.addEventListener("click", () => { sel.gift = b.dataset.gift; draw(); }));
    el.querySelector("[data-back]").addEventListener("click", () => { stage = "idle"; sel.god = null; sel.gift = null; draw(); });
    el.querySelector("[data-confirm]").addEventListener("click", async () => {
      if (!(sel.god && sel.gift)) return;
      await playClaimScene(sel.god, sel.gift);
      stage = "claimed";
      draw();
    });
  };
  draw();
  return {
    get: () => ({ god: sel.god, gift: sel.gift }),
    validate: () => (stage !== "claimed" ? "aguarde o sinal e confirme a reivindicação do seu parente divino." : ""),
    locked: already,
  };
}

// ============================================================
// campos extras do item (arma, armadura/escudo, objeto mágico)
// ============================================================
export function mountItemFields(el){
  el.innerHTML = `
    <div data-pf="arma" hidden>
      <label class="modal-label">atributo do ataque</label>
      <select class="modal-select" data-pf-attr>${ATTRS.map((a) => `<option value="${a.key}">${a.label}</option>`).join("")}</select>
      <label class="modal-label">dado de dano (ex.: 1d6, 1d10+2)</label>
      <div class="modal-input-row"><span class="prompt">&gt;</span><input type="text" class="modal-input" data-pf-dmg maxlength="20" placeholder="1d6"></div>
      <label class="modal-label">tipo</label>
      <select class="modal-select" data-pf-range><option value="melee">corpo a corpo (soma a Força no dano; crítico ×2)</option><option value="ranged">à distância (sem Força; crítico ×3)</option></select>
    </div>
    <div data-pf="defesa" hidden>
      <p class="modal-rules">Você pode equipar uma armadura e um escudo. Equipar outro do mesmo tipo substitui o atual.</p>
      <label class="modal-label">absorve por golpe</label>
      <div class="modal-input-row"><span class="prompt">&gt;</span><input type="number" class="modal-input" data-pf-absorb min="1" value="3"></div>
      <label class="modal-label">durabilidade total (quebra ao chegar a zero)</label>
      <div class="modal-input-row"><span class="prompt">&gt;</span><input type="number" class="modal-input" data-pf-hp min="1" value="12"></div>
    </div>
    <div data-pf="magico" hidden>
      <label class="modal-label">efeito do objeto mágico</label>
      <textarea class="modal-textarea" data-pf-text maxlength="200" placeholder="o que o objeto faz..."></textarea>
      <label class="modal-label">atributo do teste (opcional)</label>
      <select class="modal-select" data-pf-mattr><option value="">sem teste</option>${ATTRS.map((a) => `<option value="${a.key}">${a.label}</option>`).join("")}</select>
      <label class="modal-label">dado de dano (opcional)</label>
      <div class="modal-input-row"><span class="prompt">&gt;</span><input type="text" class="modal-input" data-pf-mdmg maxlength="20" placeholder="2d6"></div>
    </div>`;
  const q = (s) => el.querySelector(s);
  const okDice = (s) => /^\s*(\d*d\d+|\d+)(\s*\+\s*(\d*d\d+|\d+))*\s*$/i.test(s);
  return {
    show(category){
      q('[data-pf="arma"]').hidden = category !== "arma";
      q('[data-pf="defesa"]').hidden = !(category === "armadura" || category === "escudo");
      q('[data-pf="magico"]').hidden = category !== "magico";
    },
    read(category){
      if (category === "arma") {
        const dmg = q("[data-pf-dmg]").value.trim();
        if (!okDice(dmg)) return { error: "informe o dado de dano da arma (ex.: 1d6)." };
        return { extra: { atk: { attr: q("[data-pf-attr]").value, dmg, range: q("[data-pf-range]").value } } };
      }
      if (category === "armadura" || category === "escudo") {
        const absorb = parseInt(q("[data-pf-absorb]").value, 10), hp = parseInt(q("[data-pf-hp]").value, 10);
        if (!(absorb >= 1) || !(hp >= 1)) return { error: "informe quanto absorve por golpe e a durabilidade (números maiores que zero)." };
        return { extra: { def: { absorb, hp, hpMax: hp, equipped: true, broken: false } } };
      }
      if (category === "magico") {
        const text = q("[data-pf-text]").value.trim();
        if (!text) return { error: "descreva o efeito do objeto mágico." };
        const dmg = q("[data-pf-mdmg]").value.trim();
        if (dmg && !okDice(dmg)) return { error: "dado de dano inválido (ex.: 2d6)." };
        return { extra: { mg: { text, attr: q("[data-pf-mattr]").value || "", dmg } } };
      }
      return { extra: {} };
    },
  };
}

