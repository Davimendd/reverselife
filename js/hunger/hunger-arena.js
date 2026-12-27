// ============================================================
// REVERSE LIFE — painel da arena (Jogos Vorazes)
// Cornucópia (estoque limitado, resetável), presentes de patrocinadores (drops sorteados por local,
// manuais ou automáticos), locais da arena (norte, sul, leste, oeste), eventos por região e o
// banquete da Última Ceia. Reivindicar um item exige colar um texto de cena (mín. 10 letras).
// ============================================================

import { showConfirm } from "../base/dialogs.js";
import { D20_TESTS, maxDamageOf, carryCapacity, itemsCarried } from "../base/rules.js";
import { REGIONS, REGION_BY_ID, CORNUCOPIA, regionLabel, WEAPONS, SUPPLIES, SPONSOR_POOL, THREAT_BY_ID, DISTRICT_BY_N } from "./hunger-data.js";
import { ARENA_EVENTS, EVENT_BY_ID, PLANTS, ZONES, buildBanquet, poisonResult, rollPoison, goodDishResult, BANQUET_BY_ID, BANQUET_BY_NAME } from "./hunger-events.js";
import * as HE from "./hunger-engine.js";
import { getCtx, toast, openModal, closeModal, modalBar, errMsg, hungerItemMeta, setTributeRegion } from "./hunger.js";
import { esc, fmtMs } from "../percy/percy.js";
import { parachuteFx, eventFx, bombImpactFx, eventAlertFx } from "./hunger-fx.js";
import { getMapRoot, updateMap, isMapFullscreen, mapCfg } from "./hunger-map.js";

let ctx = null;
let data = { stock: null, drops: [], loaded: false };
let autoTimer = null;
let seeding = false;
// efeitos de tela: o primeiro retrato da campanha só "marca" o que já existia (sem animar)
let primed = { events: false, drops: false };
const seenEvents = new Set();
const seenDrops = new Set();
const glow = new Map();        // id do presente -> quando caiu (brilho dourado por alguns segundos)
const GLOW_MS = 7000;
// menus recolhíveis: lembram o que o usuário deixou aberto (a Cornucópia começa fechada)
const store = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } };
let cornOpen = store("rl_corn_open", "0") === "1";
let narrOpen = store("rl_narr_open", "0") === "1";
let narrTab = store("rl_narr_tab", "presentes");
let bqClosedEv = store("rl_bq_closed", "");      // banquete recolhido na tela (só para este usuário)
let bqOpenEv = store("rl_bq_open", "");
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignora */ } };

export function initArena(){
  ctx = getCtx();
  autoTimer = setInterval(() => { autoTick(); needsTick(); }, 5000);
  setInterval(updateClocks, 1000);      // cronômetros da arena: batem a cada segundo, sem redesenhar o painel
  document.addEventListener("hg-map-fs-exit", () => renderArena());      // painel pendente enquanto o mapa estava em tela cheia
}
const camp = () => ctx.campaign();
const active = () => !!(ctx && HE.isHungerCampaign(camp()));
const cid = () => camp().id;
const hostEl = () => document.getElementById("arenaPanel");

export function setArenaData(patch){
  data = { ...data, ...patch };
  if (patch.drops) detectNewDrops(patch.drops);
  renderArena();
  maybeSeed();
}
export function resetArenaData(){
  data = { stock: null, drops: [], loaded: false };
  primed = { events: false, drops: false };
  seenEvents.clear(); seenDrops.clear(); glow.clear();
  tickDenied.needs = 0; tickDenied.drop = 0;
}

// paraquedas novo (ou revelado) -> animação na tela de todo mundo
function detectNewDrops(list){
  if (!active()) return;
  const vis = list.filter((d) => d.kind !== "dish" && !d.hidden && d.qty > 0);
  if (!primed.drops) { vis.forEach((d) => seenDrops.add(d.id)); primed.drops = true; return; }
  vis.filter((d) => !seenDrops.has(d.id)).forEach((d) => {
    seenDrops.add(d.id);
    glow.set(d.id, Date.now());
    parachuteFx(d.name, `${d.locName || "?"}${d.region && d.region !== "cornucopia" ? ` · ${regionLabel(d.region)}` : ""}`);
    setTimeout(() => renderArena(), GLOW_MS + 100);
  });
}
// evento novo -> clima ao fundo (e o impacto da bomba, 1 minuto depois do alerta)
function detectNewEvents(){
  const list = eventsOf();
  if (!primed.events) { list.forEach((e) => seenEvents.add(e.id)); primed.events = true; return; }
  list.filter((e) => !seenEvents.has(e.id)).forEach((e) => {
    seenEvents.add(e.id);
    if (!isLive(e)) return;
    eventAlertFx(EVENT_BY_ID[e.type], e);          // 2 s em tela cheia antes de virar o banner
    eventFx(e.type);
    if (e.type === "bomba") { const wait = e.startedAt + 60000 - Date.now(); if (wait > 0) setTimeout(bombImpactFx, wait); }
  });
}

// o mapa acompanha a posição dos tributos sem redesenhar o painel todo
export function refreshMap(){
  if (active()) updateMap({ drops: data.drops });
}

// primeira vez com o sistema ligado: monta o estoque inicial da Cornucópia
async function maybeSeed(){
  if (!active() || !ctx.isNarrator() || !data.loaded || seeding) return;
  const init = HE.initialStock();
  const cur = data.stock && data.stock.stock;
  // estoque ainda não existe: monta do zero; já existe mas falta item novo do catálogo: acrescenta só o que falta
  const missing = cur ? Object.keys(init).filter((k) => cur[k] === undefined) : null;
  if (cur && !missing.length) return;
  seeding = true;
  try { await ctx.api.seedCornucopia(cid(), cur ? { ...cur, ...Object.fromEntries(missing.map((k) => [k, init[k]])) } : init, true); } catch (e) { console.error("seed:", e); }
  seeding = false;
}

const locsOf = () => camp().arenaLocs || [];
const eventsOf = () => camp().arenaEvents || [];
const isLive = (e) => !e.endedAt && Date.now() < e.startedAt + e.durationMin * 60000;
const mine = () => ctx.characters().filter((c) => ctx.isNarrator() || ctx.isMine(c));
const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// ============================================================
// render
// ============================================================
export function renderArena(){
  const host = hostEl();
  if (!host) return;
  if (!active()) { host.hidden = true; host.innerHTML = ""; return; }
  if (isMapFullscreen()) { updateMap({ drops: data.drops }); return; }     // não derruba a tela cheia do mapa
  const narr = ctx.isNarrator();
  const c = camp();
  host.hidden = false;
  detectNewEvents();
  const now = Date.now();
  const live = eventsOf().filter(isLive);
  const sponsors = data.drops.filter((d) => d.source !== "ceia" && !d.hidden && d.qty > 0);
  const dishes = data.drops.filter((d) => d.kind === "dish");
  const hidden = narr ? data.drops.filter((d) => d.hidden && d.qty > 0) : [];

  host.innerHTML = `
    <div class="ht-panel-bar hg-bar"><div class="terminal-dots"><span></span><span></span><span></span></div><span class="ht-panel-title">/arena/jogos_vorazes</span><span class="rules-summary">${live.length ? `🚨 ${live.length} evento${live.length > 1 ? "s" : ""} ativo${live.length > 1 ? "s" : ""}` : "arena calma"}</span></div>
    <div class="ht-panel-body hg-body">
      ${live.map((e) => eventBanner(e, narr, now)).join("")}

      ${clocksHtml(c)}

      <section class="hg-block hg-sponsor ${[...glow.values()].some((t) => Date.now() - t < GLOW_MS) ? "hg-glow" : ""}">
        <h3>🪂 Presentes de Patrocinadores <small>${sponsors.length ? `${sponsors.length} no ar` : "nada caiu ainda"}</small></h3>
        <p class="hg-hint">Cada paraquedas fica no local onde caiu. Reivindique como na Cornucópia.</p>
        <div class="hg-loot">${sponsors.length ? sponsors.map((d) => lootRow(d, narr)).join("") : `<p class="empty-state">nenhum paraquedas prateado caiu. Fique de olho no céu.</p>`}</div>
      </section>

      ${cornucopiaBox(narr)}

      <details class="hg-block hg-map" open>
        <summary><h3>🗺️ Mapa da arena <small>toque, arraste e use o zoom</small></h3></summary>
        <div data-hg-map-slot></div>
      </details>

      ${banquetSection(dishes)}

      ${hidden.length ? `<section class="hg-block hg-hidden"><h3>🕵️ Escondidos (só o narrador vê)</h3><div class="hg-loot">${hidden.map((d) => `
        <div class="hg-loot-row"><span class="hg-loot-ico">${HE.itemInfo(d.key).ico}</span><div class="hg-loot-info"><b>${esc(d.name)}</b><small>${esc(d.locName || "")} · ${esc(regionLabel(d.region))} · x${d.qty}</small></div>
        <button class="btn-mini" data-hg-reveal="${d.id}">revelar aos jogadores</button><button class="btn-mini" data-hg-dropdel="${d.id}">🗑️</button></div>`).join("")}</div></section>` : ""}

      <details class="hg-block hg-locs">
        <summary><h3>🗺️ Locais da arena <small>norte · sul · leste · oeste</small></h3></summary>
        ${locsHtml(narr)}
      </details>

      ${narr ? narratorTools(c) : ""}

      <details class="hg-block hg-guide">
        <summary><h3>📜 Guia das regras do Jogos Vorazes</h3></summary>
        ${guideHtml()}
      </details>
      <p class="rules-error" id="hgError"></p>
    </div>`;
  bind(host);
  const slot = host.querySelector("[data-hg-map-slot]");
  if (slot) { slot.replaceWith(getMapRoot()); updateMap({ drops: data.drops }); }
}

// ============================================================
// relógios da arena: quando cai o próximo presente e quando cai a fome/sede (visível a todos)
// ============================================================
const CLOCK_R = 52, CLOCK_C = 2 * Math.PI * CLOCK_R;
const hhmm = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
function clockDay(t){
  const d = new Date(t), n = new Date();
  const dd = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
  return dd === 0 ? "hoje" : dd === 1 ? "amanhã" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
function clockCd(ms){
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
  const p = (x) => String(x).padStart(2, "0");
  return h > 0 ? `${p(h)}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
function everyLabel(min){
  const m = Math.round(min);
  return m >= 60 && m % 60 === 0 ? `a cada ${m / 60} h` : (m > 60 ? `a cada ${Math.floor(m / 60)} h ${m % 60} min` : `a cada ${m} min`);
}
// os dois relógios que estão ligados (ou nenhum)
function clockDefs(c){
  const out = [];
  const a = c.hgAuto, n = c.hgNeeds;
  if (a && a.on && a.nextAt && a.everyMin) out.push({ id: "drop", ico: "🪂", title: "Próximo presente de patrocinador", next: a.nextAt, every: a.everyMin,
    chips: `<span class="hg-chip">sorteado entre erva, bebida e comida</span>` });
  if (n && n.on && n.nextAt && n.everyMin) {
    const h = n.hunger || 0, t = n.thirst || 0;
    out.push({ id: "needs", ico: "🍗", title: "Próxima queda de fome e sede", next: n.nextAt, every: n.everyMin,
      chips: `${h ? `<span class="hg-chip hg-chip-h">−${h} 🍗 fome</span>` : ""}${t ? `<span class="hg-chip hg-chip-t">−${t} 💧 sede</span>` : ""}` || `<span class="hg-chip">sem perda configurada</span>` });
  }
  return out;
}
function clockCard(d, now){
  return `<div class="hg-clock hg-clock-${d.id}" data-hg-clock="${d.id}">
    <div class="hg-clock-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="trk" cx="60" cy="60" r="${CLOCK_R}"></circle>
        <circle class="bar" cx="60" cy="60" r="${CLOCK_R}" stroke-dasharray="${CLOCK_C.toFixed(1)}" stroke-dashoffset="${CLOCK_C.toFixed(1)}"></circle>
      </svg>
      <span class="hg-clock-ico">${d.ico}</span>
    </div>
    <div class="hg-clock-info">
      <small class="hg-clock-title">${d.title}</small>
      <b class="hg-clock-cd" data-cd>--:--</b>
      <span class="hg-clock-at">cai às <b data-at>${hhmm(d.next)}</b> <em data-day>${clockDay(d.next)}</em></span>
      <span class="hg-clock-meta"><span class="hg-chip hg-chip-every">⏱ ${everyLabel(d.every)}</span>${d.chips}</span>
    </div>
  </div>`;
}
function clocksHtml(c){
  const defs = clockDefs(c);
  if (!defs.length) return "";
  const now = Date.now();
  return `<section class="hg-block hg-clocks" data-hg-clocks="${defs.map((d) => d.id).join(",")}">
    <h3>⏳ Relógios da arena <small>${defs.length === 2 ? "presentes · fome e sede" : (defs[0].id === "drop" ? "presentes" : "fome e sede")}</small></h3>
    <div class="hg-clock-grid">${defs.map((d) => clockCard(d, now)).join("")}</div>
  </section>`;
}
function updateClocks(){
  if (!active()) return;
  const host = hostEl();
  if (!host || host.hidden) return;
  const defs = clockDefs(camp());
  const have = (host.querySelector("[data-hg-clocks]") || { dataset: { hgClocks: "" } }).dataset.hgClocks;
  if (have !== defs.map((d) => d.id).join(",")) { renderArena(); return; }     // ligou/desligou um relógio
  const now = Date.now();
  defs.forEach((d) => {
    const el = host.querySelector(`[data-hg-clock="${d.id}"]`);
    if (!el) return;
    const total = d.every * 60000, left = d.next - now;
    const frac = Math.min(1, Math.max(0, 1 - left / total));
    const bar = el.querySelector(".bar");
    if (bar) bar.style.strokeDashoffset = String(CLOCK_C * (1 - frac));
    const cd = el.querySelector("[data-cd]");
    const overdue = left < -20000;
    if (cd) cd.textContent = left <= 0 ? (overdue ? "aguardando" : "agora!") : clockCd(left);
    el.classList.toggle("soon", left > 0 && left <= 60000);
    el.classList.toggle("due", left <= 0);
    const at = el.querySelector("[data-at]"), day = el.querySelector("[data-day]");
    const atTxt = hhmm(d.next);
    if (at && at.textContent !== atTxt) at.textContent = atTxt;
    if (day) { const dt = clockDay(d.next); if (day.textContent !== dt) day.textContent = dt; }
    el.title = overdue ? "precisa de alguém com a campanha aberta para acontecer" : "";
  });
}

const err = (m) => { const e = document.getElementById("hgError"); if (e) e.textContent = m || ""; if (m) toast(`⚠ ${esc(m)}`); };

function eventBanner(rec, narr, now){
  const ev = EVENT_BY_ID[rec.type];
  if (!ev) return "";
  const end = rec.startedAt + rec.durationMin * 60000;
  const left = end - now;
  const pct = Math.max(0, Math.min(100, (left / (rec.durationMin * 60000)) * 100));
  const first = (ev.desc.match(/^[^.]+\./) || [ev.desc])[0];
  return `<div class="hg-alert ${now - rec.startedAt < 2500 ? "fresh" : ""}" style="--ev:${ev.color}" data-hg-event="${rec.id}">
    <span class="hg-alert-ico">${ev.ico}</span>
    <div class="hg-alert-body">
      <div class="hg-alert-top">
        <b class="hg-alert-title">${esc(ev.name)}</b>
        <span class="hg-alert-region">região <b>${esc(regionLabel(rec.region)).toUpperCase()}</b></span>
        <span class="hg-alert-left"><b class="hg-next" data-hg-next="${end}">${fmtMs(left)}</b> restantes</span>
      </div>
      <div class="hg-timebar" data-hg-bar data-start="${rec.startedAt}" data-end="${end}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p class="hg-alert-sum">${esc(first)}</p>
      <details class="hg-alert-more"><summary>efeitos e equipamentos que ajudam</summary>
        <p>${esc(ev.desc)}</p>
        <h5>O que acontece</h5><ul>${ev.cons.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
        <h5>Regras e proteções</h5><ul>${ev.mech.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
      </details>
      ${narr ? `<div class="hg-alert-tools"><button class="btn-mini pz-use" data-hg-apply="${rec.id}">aplicar nas fichas</button><button class="btn-mini" data-hg-endev="${rec.id}">encerrar</button></div>` : `<small class="hg-hint">Quem está na região ${esc(regionLabel(rec.region))} sofre os efeitos. Procure abrigo!</small>`}
    </div>
  </div>`;
}

function lootRow(d, narr){
  const info = HE.itemInfo(d.key);
  return `<div class="hg-loot-row ${glow.has(d.id) && Date.now() - glow.get(d.id) < GLOW_MS ? "hg-glow" : ""}">
    <span class="hg-loot-ico">${info.ico}</span>
    <div class="hg-loot-info"><b>${esc(d.name)}</b><small>📍 ${esc(d.locName || "?")} · ${esc(regionLabel(d.region))} · x${d.qty}</small><small class="hg-desc">${esc(info.desc)}</small></div>
    <button class="btn-mini pz-use" data-hg-claim="drops|${d.id}">reivindicar</button>
    ${narr ? `<button class="btn-mini" data-hg-dropdel="${d.id}" title="remover">🗑️</button>` : ""}
  </div>`;
}

// ---------- banquete da Última Ceia ----------
function bqCard(d){
  const meta = BANQUET_BY_ID[d.dishId] || BANQUET_BY_NAME[d.name] || {};
  const heal = d.heal ?? meta.heal, bonus = d.bonus || (meta.bonus && meta.bonus.text) || "";
  const tot = d.portions || meta.portions || d.qty || 1, out = d.qty <= 0;
  const dots = Array.from({ length: tot }, (_, i) => `<i class="${i < d.qty ? "on" : ""}"></i>`).join("");
  return `<article class="bq-card ${d.hot || meta.hot ? "hot" : ""} ${out ? "out" : ""}">
    <div class="bq-plate"><span class="bq-ico">${esc(d.ico || meta.ico || "🍽️")}</span><i class="steam"></i><i class="steam s2"></i><i class="steam s3"></i></div>
    <b class="bq-name">${esc(d.name)}</b>
    ${heal ? `<span class="bq-heal" title="cura anunciada">💚 +${heal}% de vida</span>` : ""}
    ${bonus ? `<p class="bq-bonus">✨ ${esc(bonus)}</p>` : ""}
    <div class="bq-foot"><span class="hg-dots" title="${d.qty} de ${tot} porções">${dots}</span><button class="btn-mini pz-use" data-hg-eat="${d.id}" ${out ? "disabled" : ""}>${out ? "acabou" : (d.drink ? "beber" : "comer")}</button></div>
  </article>`;
}
function banquetSection(dishes){
  if (!dishes.length) return "";
  const rec = eventsOf().find((e) => e.type === "ceia");
  const evId = dishes[0].evId || (rec && rec.id) || "ceia";
  const isDrink = (d) => d.drink || (BANQUET_BY_ID[d.dishId] || {}).drink;
  const foods = dishes.filter((d) => !isDrink(d)), drinks = dishes.filter(isDrink);
  const left = dishes.reduce((a, d) => a + Math.max(0, d.qty), 0), total = dishes.reduce((a, d) => a + (d.portions || d.qty || 0), 0);
  const allOut = left <= 0;
  // fechado se o usuário recolheu esse banquete (ou se acabou tudo e ele não o reabriu)
  const closed = bqClosedEv === evId || (allOut && bqOpenEv !== evId);
  return `<details class="hg-block hg-banquet" data-hg-bq data-ev="${esc(evId)}" ${closed ? "" : "open"}>
    <summary class="bq-sum">
      <span class="bq-candle">🕯️</span>
      <div class="bq-sum-title"><h3>Banquete da Última Ceia</h3><small>${rec ? `região ${esc(regionLabel(rec.region))} · ` : ""}${allOut ? "todas as porções foram servidas" : `${left} de ${total} porções restantes`}</small></div>
      <span class="bq-pill"><em class="when-closed">abrir</em><em class="when-open">recolher</em><i>▾</i></span>
    </summary>
    <p class="bq-tag">Tudo parece delicioso e promete fortalecer. Mas nada na arena é de graça… e ninguém sabe o que há em cada porção.</p>
    ${allOut ? `<p class="bq-over">🍽️ O banquete acabou: não sobrou nenhuma porção.</p>` : ""}
    <div class="bq-sec"><span>🍽️ Pratos</span></div>
    <div class="bq-grid">${foods.map(bqCard).join("")}</div>
    ${drinks.length ? `<div class="bq-sec"><span>🥂 Bebidas</span></div><div class="bq-grid">${drinks.map(bqCard).join("")}</div>` : ""}
    <div class="bq-tools">
      <button type="button" class="bq-close" data-hg-bq-close>▲ recolher o banquete</button>
      ${ctx.isNarrator() ? `<button type="button" class="bq-remove" data-hg-bq-remove title="apaga o banquete para todos">🗑️ remover o banquete</button>` : ""}
    </div>
  </details>`;
}

// ---------- Cornucópia: prateleira com filtros e busca ----------
const corn = { cat: "todos", q: "", onlyAvail: false };
const CORN_CATS = [["todos", "Todos"], ["arma", "🗡️ Armas"], ["comida", "🍗 Comida e água"], ["cura", "💉 Cura"], ["equip", "🎒 Equipamento"]];
const catOf = (x) => (x.atk ? "arma" : ({ alimento: "comida", bebida: "comida", cura: "cura" }[x.category] || "equip"));
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const shortName = (n) => String(n).replace(/\s*\(.*?\)\s*/g, " ").trim();

function cardTags(x){
  const t = [];
  const chip = (c, h) => t.push(`<span class="item-tag ${c}">${h}</span>`);
  if (x.atk) {
    chip("dmg", `🎲 ${esc(x.atk.dmg)}`);
    chip("", x.atk.range === "ranged" ? "🎯 distância" : "✊ corpo a corpo");
    chip(x.atk.bleed > 0 ? "bleed" : "mute", x.atk.bleed > 0 ? `🩸 ${x.atk.bleed}%` : "sem sangue");
    if (x.atk.ammo) chip("", `🏹 ${x.atk.ammo}`);
  } else {
    if (x.uses > 1) chip("", `🔸 ${x.uses} usos`);
    if (x.heal) chip("good", `💉 +${x.heal} HP`);
    if (x.capBonus) chip("good", `🎒 +${x.capBonus} espaço`);
    if (x.def) chip("", `🛡️ ${x.def.absorb} · 🔧 ${x.def.hp}`);
    if (x.unique) chip("warn", "única");
    const ft = x.fn && x.fn.type;
    if (ft === "drink" || ft === "eat") chip("warn", `⚠ ${HE.INFECTION_CHANCE}% infecção`);
  }
  return t.join("");
}

function shelfCards(){
  const stock = (data.stock && data.stock.stock) || {};
  const init = HE.initialStock();
  const q = norm(corn.q.trim());
  const all = [...WEAPONS, ...SUPPLIES];
  const list = all.filter((x) => (corn.cat === "todos" || catOf(x) === corn.cat) && (!q || norm(x.name).includes(q) || norm(x.desc).includes(q)) && (!corn.onlyAvail || (stock[x.key] ?? 0) > 0));
  const cards = list.map((x) => {
    const tot = init[x.key] ?? x.n, n = stock[x.key] ?? tot;       // item novo que ainda não está no estoque salvo = estoque cheio
    const out = n <= 0;
    const dots = Array.from({ length: tot }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
    return `<article class="hg-card cat-${catOf(x)} ${out ? "out" : ""}" title="${esc(x.name)}">
      <div class="hg-card-ico">${HE.itemInfo(x.key).ico}</div>
      <b class="hg-card-name">${esc(shortName(x.name))}</b>
      <div class="item-tags">${cardTags(x)}</div>
      <p class="hg-card-desc">${esc(x.desc)}</p>
      <div class="hg-card-foot">
        <span class="hg-dots" title="${n} de ${tot} disponíveis" aria-label="${n} de ${tot} disponíveis">${dots}</span>
        <button class="btn-mini pz-use" data-hg-claim="arena|${x.key}" ${out ? "disabled" : ""}>${out ? "esgotado" : "pegar"}</button>
      </div>
    </article>`;
  }).join("");
  return { html: cards || `<p class="empty-state hg-shelf-empty">nada encontrado com esse filtro.</p>`, shown: list.length, total: all.length };
}

function cornucopiaHtml(narr){
  if (!(data.stock && data.stock.stock)) return `<p class="empty-state">${data.loaded ? "preparando a Cornucópia…" : "carregando…"}</p>`;
  const sc = shelfCards();
  return `<div class="hg-corn-body">
    <details class="hg-howto"><summary>como pegar um item</summary>
      <p>Toque em <b>pegar</b>, escolha a ficha e escreva (ou cole) um trecho da cena com pelo menos 10 letras. Quem reivindicar primeiro leva, e o item precisa caber no inventário.</p>
    </details>
    <div class="hg-filters">
      <input type="search" class="modal-input hg-search" data-hg-q placeholder="🔍 buscar item…" value="${esc(corn.q)}" autocomplete="off">
      <div class="hg-chips" role="tablist">${CORN_CATS.map(([id, l]) => `<button type="button" class="hg-chip ${corn.cat === id ? "on" : ""}" data-hg-cat="${id}">${l}</button>`).join("")}</div>
      <label class="hg-check"><input type="checkbox" data-hg-avail ${corn.onlyAvail ? "checked" : ""}> só disponíveis</label>
      <small class="hg-hint" data-hg-shown>${sc.shown} de ${sc.total} itens</small>
    </div>
    <div class="hg-shelf" data-hg-shelf>${sc.html}</div>
    ${narr ? `<div class="hg-corn-tools"><button class="btn-mini" data-hg-reset>↺ resetar a Cornucópia</button><small class="hg-hint">volta o estoque ao início (as fichas não mudam)</small></div>` : ""}
  </div>`;
}

// atualiza só a prateleira (a busca não perde o foco nem o texto)
function refreshShelf(){
  const host = hostEl();
  if (!host) return;
  const shelf = host.querySelector("[data-hg-shelf]");
  if (!shelf) return;
  const sc = shelfCards();
  shelf.innerHTML = sc.html;
  const c = host.querySelector("[data-hg-shown]"); if (c) c.textContent = `${sc.shown} de ${sc.total} itens`;
  host.querySelectorAll("[data-hg-cat]").forEach((b) => b.classList.toggle("on", b.dataset.hgCat === corn.cat));
  bindClaims(shelf);
}
function bindClaims(root){
  root.querySelectorAll("[data-hg-claim]").forEach((b) => b.addEventListener("click", () => { const [col, id] = b.dataset.hgClaim.split("|"); openClaim(col, id); }));
}

function locsHtml(narr){
  const locs = locsOf();
  const by = (r) => locs.filter((l) => l.region === r);
  return `<div class="hg-locs-body">
    <div class="hg-loc-grid">
      <div class="hg-loc-col cornucopia"><b>🏺 Cornucópia</b><small>local fixo, no centro da arena</small></div>
      ${REGIONS.map((r) => `<div class="hg-loc-col"><b>🧭 ${r.label}</b>${by(r.id).map((l) => `<div class="hg-loc-item ${l.blocked ? "blocked" : ""}"><span>${l.blocked ? "🚫 " : ""}${esc(l.name)}${l.blocked ? " <em>(bloqueado)</em>" : ""}</span>${narr ? `<button class="btn-mini" data-hg-locblock="${l.id}" title="${l.blocked ? "liberar a rota" : "bloquear a rota (vulcão)"}">${l.blocked ? "liberar" : "🚫"}</button><button class="btn-mini" data-hg-locdel="${l.id}" title="remover">✕</button>` : ""}${l.desc ? `<small>${esc(l.desc)}</small>` : ""}</div>`).join("") || `<small class="hg-hint">nenhum local</small>`}</div>`).join("")}
    </div>
    ${narr ? `<div class="hg-loc-add">
      <input type="text" class="modal-input" data-hg-locname maxlength="40" placeholder="nome do local (ex.: Lago Seco)">
      <select class="modal-select" data-hg-locregion>${REGIONS.map((r) => `<option value="${r.id}">${r.label}</option>`).join("")}</select>
      <input type="text" class="modal-input" data-hg-locdesc maxlength="80" placeholder="descrição curta (opcional)">
      <button class="btn-mini pz-use" data-hg-locadd>+ adicionar local</button>
    </div>` : ""}
  </div>`;
}

// Cornucópia em destaque: cartão dourado que abre e fecha (começa fechada para não cansar a rolagem)
function cornucopiaBox(narr){
  const stock = data.stock && data.stock.stock;
  let sub = data.loaded ? "preparando…" : "carregando…", pct = 0;
  if (stock) {
    const init = HE.initialStock();
    const tot = Object.values(init).reduce((a, b) => a + b, 0), have = Object.keys(init).reduce((a, k) => a + Math.max(0, stock[k] ?? init[k]), 0);
    pct = tot ? Math.round((have / tot) * 100) : 0;
    sub = `${have} de ${tot} itens disponíveis · ${WEAPONS.length} armas · ${SUPPLIES.length} suprimentos`;
  }
  return `<details class="hg-corn-box" data-hg-corn ${cornOpen ? "open" : ""}>
    <summary class="hg-corn-head">
      <span class="hg-corn-ico">🏺</span>
      <span class="hg-corn-title"><b>Cornucópia</b><small>${esc(sub)}</small></span>
      <span class="hg-corn-meter" aria-hidden="true" title="${pct}% do estoque"><i style="width:${pct}%"></i></span>
      <span class="hg-corn-act"><em class="when-closed">abrir</em><em class="when-open">recolher</em><i>▾</i></span>
    </summary>
    ${cornucopiaHtml(narr)}
    <button type="button" class="hg-corn-close" data-hg-corn-close>▲ recolher a Cornucópia</button>
  </details>`;
}

// painel do narrador: um menu só, com abas (presentes, eventos e histórico)
function narratorTools(c){
  const auto = c.hgAuto || {};
  const hist = eventsOf();
  const liveNow = hist.filter(isLive);
  const tab = ["presentes", "eventos", "fome", "historico"].includes(narrTab) ? narrTab : "presentes";
  const nd = c.hgNeeds || {};
  const ndUnit = nd.unit === "h" ? "h" : "min";
  const ndVal = nd.every || (ndUnit === "h" ? 1 : 30);
  const tabBtn = (id, label) => `<button type="button" class="ctl-tab ${tab === id ? "on" : ""}" role="tab" data-ntab-btn="${id}">${label}</button>`;
  const pane = (id, html) => `<div class="hg-ntab" data-ntab="${id}" ${tab === id ? "" : "hidden"}>${html}</div>`;
  return `<details class="hg-block hg-narr" data-hg-narr ${narrOpen ? "open" : ""}>
    <summary><h3>🎛️ Painel do narrador <small>${liveNow.length ? `${liveNow.length} evento${liveNow.length > 1 ? "s" : ""} ativo${liveNow.length > 1 ? "s" : ""} · ` : ""}presentes · eventos · histórico</small></h3></summary>
    <div class="ctl-tabs" role="tablist">${tabBtn("presentes", "🪂 Presentes")}${tabBtn("eventos", `⚡ Eventos${liveNow.length ? ` (${liveNow.length})` : ""}`)}${tabBtn("fome", "🍗 Fome e sede")}${tabBtn("historico", "📜 Histórico")}</div>

    ${pane("presentes", `
      <div class="nf-grid">
        <label class="nf"><span>item</span><select class="modal-select" data-hg-dropitem><option value="">sorteado (erva, bebida ou comida)</option>${SPONSOR_POOL.map((p) => `<option value="${p.key}">${esc(HE.itemInfo(p.key).name)}</option>`).join("")}</select></label>
        <label class="nf"><span>local</span><select class="modal-select" data-hg-droploc><option value="">sorteado</option>${HE.dropLocations(locsOf()).map((l) => `<option value="${l.id}">${esc(l.name)}${l.region !== "cornucopia" ? ` (${esc(regionLabel(l.region))})` : ""}</option>`).join("")}</select></label>
      </div>
      <button class="roll-btn nf-go" data-hg-dropnow><span class="roll-btn-text">🪂 SOLTAR PRESENTE AGORA</span></button>
      <div class="nf-auto">
        <label class="hg-check"><input type="checkbox" data-hg-auto ${auto.on ? "checked" : ""}> sorteio automático a cada</label>
        <input type="number" class="damage-input" min="1" max="1440" value="${auto.everyMin || 60}" data-hg-everymin> <span>min</span>
        <button class="btn-mini" data-hg-autosave>salvar</button>
      </div>
      <small class="hg-hint">${auto.on ? `Próximo drop às ${new Date(auto.nextAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Roda enquanto a campanha estiver aberta na aba de qualquer pessoa (narrador ou jogador).` : "Sorteio automático desligado."}</small>`)}

    ${pane("eventos", `
      ${liveNow.length ? `<div class="nf-live">${liveNow.map((e) => { const ev = EVENT_BY_ID[e.type]; return ev ? `<div class="nf-live-row" style="--ev:${ev.color}"><span>${ev.ico} <b>${esc(ev.name)}</b> <small>${esc(regionLabel(e.region))}</small></span><span><button class="btn-mini pz-use" data-hg-apply="${e.id}">aplicar</button><button class="btn-mini" data-hg-endev="${e.id}">encerrar</button></span></div>` : ""; }).join("")}</div>` : ""}
      <div class="nf-grid">
        <label class="nf"><span>evento</span><select class="modal-select" data-hg-evtype><option value="">sorteado</option>${ARENA_EVENTS.map((e) => `<option value="${e.id}">${e.ico} ${esc(e.name)}</option>`).join("")}</select></label>
        <label class="nf"><span>região</span><select class="modal-select" data-hg-evregion><option value="">sorteada</option>${REGIONS.map((r) => `<option value="${r.id}">${r.label}</option>`).join("")}</select></label>
        <label class="nf nf-min"><span>minutos</span><input type="number" class="damage-input" min="1" max="240" data-hg-evmin placeholder="padrão" title="duração (vazio = padrão do evento)"></label>
      </div>
      <button class="roll-btn nf-go" data-hg-evgo><span class="roll-btn-text">⚡ LANÇAR EVENTO</span></button>`)}

    ${pane("fome", `
      <div class="nd-block">
        <b>⚡ Ajuste imediato <small>(todas as fichas vivas, ao mesmo tempo)</small></b>
        <div class="nf-grid">
          <label class="nf"><span>o que muda</span><select class="modal-select" data-nd-what><option value="both">🍗💧 fome e sede</option><option value="hunger">🍗 só fome</option><option value="thirst">💧 só sede</option></select></label>
          <label class="nf"><span>quantos níveis</span><select class="modal-select" data-nd-amt><option>1</option><option>2</option><option>3</option></select></label>
        </div>
        <div class="nd-btns">
          <button class="roll-btn nd-down" data-nd-apply="-1"><span class="roll-btn-text">− DIMINUIR EM TODOS</span></button>
          <button class="btn-mini nd-up" data-nd-apply="1">+ aumentar em todos</button>
        </div>
      </div>
      <div class="nd-block">
        <b>⏱️ Queda automática <small>(a cada tanto tempo, em todas as fichas)</small></b>
        <label class="hg-check"><input type="checkbox" data-nd-on ${nd.on ? "checked" : ""}> ligar a queda automática</label>
        <div class="nd-auto">
          <span>a cada</span>
          <input type="number" class="damage-input" min="1" max="999" value="${ndVal}" data-nd-every>
          <select class="modal-select nd-unit" data-nd-unit><option value="min" ${ndUnit === "min" ? "selected" : ""}>minutos</option><option value="h" ${ndUnit === "h" ? "selected" : ""}>horas</option></select>
        </div>
        <div class="nd-auto">
          <span>cada ficha perde</span>
          <label class="nd-lvl">🍗 <select class="modal-select" data-nd-h>${[0, 1, 2, 3].map((n) => `<option ${(nd.hunger ?? 1) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="nd-lvl">💧 <select class="modal-select" data-nd-t>${[0, 1, 2, 3].map((n) => `<option ${(nd.thirst ?? 1) === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <span>níveis</span>
        </div>
        <button class="btn-mini pz-use" data-nd-save>salvar queda automática</button>
        <small class="hg-hint">${nd.on ? `Próxima queda às ${new Date(nd.nextAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Roda enquanto a campanha estiver aberta na aba de qualquer pessoa (narrador ou jogador); se ficar fechada por muito tempo, recupera no máximo 3 quedas de uma vez.` : "Queda automática desligada."}</small>
      </div>`)}

    ${pane("historico", hist.length ? hist.slice(0, 8).map((e) => { const ev = EVENT_BY_ID[e.type]; return `<div class="hg-hist"><span>${ev ? ev.ico : "•"} ${esc(ev ? ev.name : e.type)} <small>${esc(regionLabel(e.region))}</small></span><small>${isLive(e) ? "ativo" : "encerrado"}</small>${ev ? `<button class="btn-mini" data-hg-apply="${e.id}">aplicar</button>` : ""}</div>`; }).join("") : `<p class="hg-hint">nenhum evento ainda.</p>`)}
  </details>`;
}

function guideHtml(){
  return `<div class="hg-guide-body">
    <p><b>Vida e sanidade.</b> "HP" são pontos de % de vida (1 ponto = 1% de dano). Sanidade em % (100% = insano). Testes: D20 + atributo (Normal 10+, Difícil 15+, Arriscado 18+).</p>
    <p><b>Ataques.</b> Toque em ⚔ atacar na arma do inventário, escolha o alvo (tributos ou Ameaças) e a dificuldade. O teste, o dano e os efeitos são aplicados na hora. Corpo a corpo soma a Força; à distância não. 20 natural: dano ×2 (×3 à distância) e +15 de chance de sangramento.</p>
    <p><b>Sangramento.</b> Cada arma afiada tem uma chance de abrir sangramento (5% a cada 10 min, por 1 h). Martelo quase nunca; bastão nunca; foice e machado de lenhador são as piores.</p>
    <p><b>Infecção.</b> Toda água e comida tem 15% de chance de infectar (3% com Antisséptico; 50% se contaminada pela Chuva Escarlate). Purificar a água (pastilhas ou fervendo) e cozinhar a comida zeram o risco. A infecção tira 2% a cada 30 min e <b>só a Erva Vermelha cura</b>.</p>
    <p><b>Erva Preta.</b> Engolida à força: 10 de dano ignorando armadura. Numa arma: +1 dado de dano no próximo ataque (uma vez só). Não se mistura com as outras ervas.</p>
    <p><b>Inventário.</b> 5 itens + 2 por ponto de Força. A Mochila dá +5 (uma por inventário e não ocupa espaço).</p>
    <p><b>Distritos.</b> Máximo de 3 tributos por distrito. Cada um tem uma passiva própria (veja o cabeçalho do grupo).</p>
    <p><b>Eventos.</b> Atingem uma região inteira. Todos os eventos (menos A Última Ceia) causam dano de sanidade, informado em cada um.</p>
  </div>`;
}

// ============================================================
// ligações
// ============================================================
function bind(host){
  bindClaims(host);
  const cornBox = host.querySelector("[data-hg-corn]");
  if (cornBox) cornBox.addEventListener("toggle", () => { cornOpen = cornBox.open; save("rl_corn_open", cornOpen ? "1" : "0"); });
  const cornClose = host.querySelector("[data-hg-corn-close]");
  if (cornClose) cornClose.addEventListener("click", () => { cornBox.open = false; if (cornBox.scrollIntoView) cornBox.scrollIntoView({ block: "center", behavior: "smooth" }); });
  const bq = host.querySelector("[data-hg-bq]");
  if (bq) {
    bq.addEventListener("toggle", () => {
      const ev = bq.dataset.ev;
      if (bq.open) { bqOpenEv = ev; bqClosedEv = ""; } else { bqClosedEv = ev; bqOpenEv = ""; }
      save("rl_bq_closed", bqClosedEv); save("rl_bq_open", bqOpenEv);
    });
    const bc = bq.querySelector("[data-hg-bq-close]");
    if (bc) bc.addEventListener("click", () => { bq.open = false; if (bq.scrollIntoView) bq.scrollIntoView({ block: "center", behavior: "smooth" }); });
    const br = bq.querySelector("[data-hg-bq-remove]");
    if (br) br.addEventListener("click", removeBanquet);
  }
  const narrBox = host.querySelector("[data-hg-narr]");
  if (narrBox) narrBox.addEventListener("toggle", () => { narrOpen = narrBox.open; save("rl_narr_open", narrOpen ? "1" : "0"); });
  host.querySelectorAll("[data-ntab-btn]").forEach((b) => b.addEventListener("click", () => {
    narrTab = b.dataset.ntabBtn; save("rl_narr_tab", narrTab);
    host.querySelectorAll("[data-ntab-btn]").forEach((x) => x.classList.toggle("on", x === b));
    host.querySelectorAll("[data-ntab]").forEach((p) => { p.hidden = p.dataset.ntab !== narrTab; });
  }));
  host.querySelectorAll("[data-hg-cat]").forEach((b) => b.addEventListener("click", () => { corn.cat = b.dataset.hgCat; refreshShelf(); }));
  const qi = host.querySelector("[data-hg-q]");
  if (qi) qi.addEventListener("input", () => { corn.q = qi.value; refreshShelf(); });
  const av = host.querySelector("[data-hg-avail]");
  if (av) av.addEventListener("change", () => { corn.onlyAvail = av.checked; refreshShelf(); });
  host.querySelectorAll("[data-hg-eat]").forEach((b) => b.addEventListener("click", () => openEat(b.dataset.hgEat)));
  host.querySelectorAll("[data-hg-dropdel]").forEach((b) => b.addEventListener("click", async () => { try { await ctx.api.deleteDrop(cid(), b.dataset.hgDropdel); } catch (e) { err(errMsg(e)); } }));
  host.querySelectorAll("[data-hg-reveal]").forEach((b) => b.addEventListener("click", async () => {
    const d = data.drops.find((x) => x.id === b.dataset.hgReveal);
    try { await ctx.api.updateDrop(cid(), b.dataset.hgReveal, { hidden: false }); ctx.log("🪂", `Algo foi encontrado na arena: <b>${esc(d.name)}</b> em <b>${esc(d.locName || "?")}</b> (${esc(regionLabel(d.region))}).`); } catch (e) { err(errMsg(e)); }
  }));
  host.querySelectorAll("[data-hg-apply]").forEach((b) => b.addEventListener("click", () => openApply(b.dataset.hgApply)));
  host.querySelectorAll("[data-hg-endev]").forEach((b) => b.addEventListener("click", () => endEvent(b.dataset.hgEndev)));
  const q = (s) => host.querySelector(s);
  const reset = q("[data-hg-reset]");
  if (reset) reset.addEventListener("click", async () => {
    if (!await showConfirm("Resetar a Cornucópia?\n\nO estoque volta ao início da edição (todas as armas e suprimentos disponíveis de novo). As fichas dos jogadores não são alteradas.")) return;
    try { await ctx.api.seedCornucopia(cid(), HE.initialStock()); ctx.log("🏺", `<b>${esc(ctx.handle())}</b> resetou a <b>Cornucópia</b>: um novo estoque de armas e suprimentos está disponível.`); } catch (e) { err(errMsg(e)); }
  });
  const add = q("[data-hg-locadd]");
  if (add) add.addEventListener("click", async () => {
    const name = q("[data-hg-locname]").value.trim();
    if (name.length < 2) { err("dê um nome ao local."); return; }
    const loc = { id: uid("loc"), name, region: q("[data-hg-locregion]").value, desc: q("[data-hg-locdesc]").value.trim() };
    try { await ctx.api.patchCampaign(cid(), { arenaLocs: [...locsOf(), loc] }); ctx.log("🗺️", `Novo local na arena: <b>${esc(name)}</b> (${esc(regionLabel(loc.region))}).`); } catch (e) { err(errMsg(e)); }
  });
  host.querySelectorAll("[data-hg-locdel]").forEach((b) => b.addEventListener("click", async () => {
    try { await ctx.api.patchCampaign(cid(), { arenaLocs: locsOf().filter((l) => l.id !== b.dataset.hgLocdel) }); } catch (e) { err(errMsg(e)); }
  }));
  host.querySelectorAll("[data-hg-locblock]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.hgLocblock, l = locsOf().find((x) => x.id === id);
    if (!l) return;
    try {
      await ctx.api.patchCampaign(cid(), { arenaLocs: locsOf().map((x) => (x.id === id ? { ...x, blocked: !x.blocked } : x)) });
      ctx.log(l.blocked ? "🛤️" : "🚫", l.blocked ? `A rota para <b>${esc(l.name)}</b> foi liberada.` : `A rota para <b>${esc(l.name)}</b> foi <b>bloqueada</b> (${esc(regionLabel(l.region))}).`);
    } catch (e) { err(errMsg(e)); }
  }));
  const dn = q("[data-hg-dropnow]");
  if (dn) dn.addEventListener("click", async () => {
    try { await doDrop(q("[data-hg-dropitem]").value || null, q("[data-hg-droploc]").value || null, "narrador"); } catch (e) { err(errMsg(e)); }
  });
  const asv = q("[data-hg-autosave]");
  if (asv) asv.addEventListener("click", async () => {
    const on = q("[data-hg-auto]").checked, every = Math.max(1, Math.min(1440, parseInt(q("[data-hg-everymin]").value, 10) || 60));
    try {
      await ctx.api.patchCampaign(cid(), { hgAuto: { on, everyMin: every, nextAt: Date.now() + every * 60000 } });
      ctx.log("⏱️", `<b>${esc(ctx.handle())}</b> ${on ? `ligou o sorteio automático de presentes: um paraquedas a cada <b>${every} min</b>` : "desligou o sorteio automático de presentes"}.`);
    } catch (e) { err(errMsg(e)); }
  });
  host.querySelectorAll("[data-nd-apply]").forEach((b) => b.addEventListener("click", async () => {
    const sign = parseInt(b.dataset.ndApply, 10), amt = parseInt(q("[data-nd-amt]").value, 10) || 1, what = q("[data-nd-what]").value;
    b.disabled = true;
    try { await adjustNeeds(what === "thirst" ? 0 : sign * amt, what === "hunger" ? 0 : sign * amt, "narrador"); } catch (e) { err(errMsg(e)); }
    b.disabled = false;
  }));
  const ndSave = q("[data-nd-save]");
  if (ndSave) ndSave.addEventListener("click", async () => {
    const on = q("[data-nd-on]").checked, unit = q("[data-nd-unit]").value, every = Math.max(1, Math.min(999, parseInt(q("[data-nd-every]").value, 10) || 1));
    const h = parseInt(q("[data-nd-h]").value, 10) || 0, t = parseInt(q("[data-nd-t]").value, 10) || 0;
    if (on && !h && !t) { err("escolha pelo menos 1 nível de fome ou de sede para cair."); return; }
    const everyMin = unit === "h" ? every * 60 : every;
    try {
      await ctx.api.patchCampaign(cid(), { hgNeeds: { on, every, unit, everyMin, hunger: h, thirst: t, nextAt: Date.now() + everyMin * 60000 } });
      ctx.log("⏳", on ? `<b>${esc(ctx.handle())}</b> ligou a queda automática: a cada <b>${every} ${unit === "h" ? "hora(s)" : "min"}</b>, cada ficha perde ${h ? `${h} de fome` : ""}${h && t ? " e " : ""}${t ? `${t} de sede` : ""}.` : `<b>${esc(ctx.handle())}</b> desligou a queda automática de fome e sede.`);
    } catch (e) { err(errMsg(e)); }
  });
  const go = q("[data-hg-evgo]");
  if (go) go.addEventListener("click", () => {
    const type = q("[data-hg-evtype]").value || ARENA_EVENTS[Math.floor(Math.random() * ARENA_EVENTS.length)].id;
    const cfgMap = mapCfg(camp());
    const region = q("[data-hg-evregion]").value || (type === "vulcao" && cfgMap.volcano ? cfgMap.volcano : REGIONS[Math.floor(Math.random() * REGIONS.length)].id);   // a erupção acontece onde o vulcão do mapa está
    const min = parseInt(q("[data-hg-evmin]").value, 10) || null;
    startEvent(type, region, min).catch((e) => err(errMsg(e)));
  });
}

// ============================================================
// presentes (drops)
// ============================================================
const dropAnnounce = (info, loc) => ctx.log("🪂", `<b>PRESENTE DE PATROCINADOR!</b> Um paraquedas prateado desce com <b>${esc(info.name)}</b> em <b>${esc(loc.name)}</b>${loc.region !== "cornucopia" ? ` (região ${esc(regionLabel(loc.region))})` : ""}. Corra para reivindicar!`);
const dropDoc = (k, info, loc) => ({ key: k, kind: "item", name: info.name, qty: 1, locId: loc.id, locName: loc.name, region: loc.region, source: "sponsor", hidden: false });

// presente manual (só o narrador chama)
async function doDrop(key, locId){
  const k = key || HE.rollSponsorKey();
  const loc = locId ? HE.dropLocations(locsOf()).find((l) => l.id === locId) : HE.pickLocation(locsOf());
  const info = HE.itemInfo(k);
  await ctx.api.createDrop(cid(), dropDoc(k, info, loc));
  dropAnnounce(info, loc);
  return loc;
}
// presente do sorteio automático: vira a rodada e cria o paraquedas juntos (claimAutoDrop); null = outra aba já fez
async function autoDrop(){
  const k = HE.rollSponsorKey();
  const loc = HE.pickLocation(locsOf());
  const info = HE.itemInfo(k);
  const claim = await ctx.api.claimAutoDrop(cid(), Date.now(), dropDoc(k, info, loc));
  if (claim) dropAnnounce(info, loc);
  return claim;
}

// o narrador tira o banquete da tela de todos quando quiser (os efeitos já aplicados nas fichas continuam)
async function removeBanquet(){
  const dishes = data.drops.filter((d) => d.kind === "dish");
  if (!dishes.length) return;
  const left = dishes.reduce((a, d) => a + Math.max(0, d.qty), 0);
  if (!await showConfirm(`Remover o banquete da Última Ceia?\n\n${left ? `Ainda há ${left} porções que ninguém comeu: elas somem para todos.` : "Todas as porções já foram servidas."}\nOs efeitos já aplicados nas fichas continuam, e os antídotos escondidos não são afetados.`)) return;
  try {
    for (const d of dishes) await ctx.api.deleteDrop(cid(), d.id);
    ctx.log("🧹", `<b>${esc(ctx.handle())}</b> mandou recolher o <b>banquete</b>: a mesa foi levada pelos Idealizadores.`);
    toast("🧹 Banquete removido.");
  } catch (e) { err(errMsg(e)); }
}

// ---------- fome e sede de todas as fichas ----------
async function adjustNeeds(dh, dt, origin){
  const targets = ctx.characters().filter((c) => (c.damage || 0) < maxDamageOf(c));
  if (!targets.length) { toast("⚠ Não há fichas vivas para ajustar."); return; }
  const empty = [];
  const deaths = [];
  const penaltyPct = Math.max(0, Number(camp().htDamagePenalty ?? 10) || 0);
  let penaltyCount = 0;
  for (const c of targets) {
    let after = null;
    await ctx.api.mutateCharacter(cid(), c.id, (d) => {
      const oldH = d.hunger ?? 3, oldT = d.thirst ?? 3;
      const h = Math.max(0, Math.min(3, oldH + dh)), t = Math.max(0, Math.min(3, oldT + dt));
      const hungerOverrun = dh < 0 ? Math.max(0, -dh - oldH) : 0;
      const thirstOverrun = dt < 0 ? Math.max(0, -dt - oldT) : 0;
      const oldDamage = Math.max(0, Number(d.damage) || 0), maxDamage = maxDamageOf(d);
      const newDamage = Math.min(maxDamage, oldDamage + (hungerOverrun + thirstOverrun) * penaltyPct);
      after = { h, t, oldDamage, newDamage };
      const patch = {};
      if (h !== (d.hunger ?? 3)) patch.hunger = h;
      if (t !== (d.thirst ?? 3)) patch.thirst = t;
      if (newDamage !== oldDamage) patch.damage = newDamage;
      return Object.keys(patch).length ? patch : null;
    });
    if (after && after.newDamage > after.oldDamage) {
      penaltyCount++;
      if (after.newDamage >= maxDamageOf(c) && after.oldDamage < maxDamageOf(c)) deaths.push(c.fullName);
    }
    if (after && (after.h === 0 || after.t === 0)) empty.push(`${c.fullName} (${after.h === 0 ? "🍗0" : ""}${after.h === 0 && after.t === 0 ? " " : ""}${after.t === 0 ? "💧0" : ""})`);
  }
  const part = (n, ico, nome) => (n ? `${n > 0 ? "recuperaram" : "perderam"} ${Math.abs(n)} ${Math.abs(n) > 1 ? "níveis" : "nível"} de ${nome}` : "");
  const what = [part(dh, "🍗", "fome"), part(dt, "💧", "sede")].filter(Boolean).join(" e ");
  ctx.log((dh < 0 || dt < 0) ? "🥀" : "🍽️", `${origin === "auto" ? "<b>A arena cobra seu preço:</b>" : `<b>${esc(ctx.handle())}</b> ajustou:`} todas as fichas vivas ${what}.${empty.length ? ` ⚠ No limite: ${empty.map(esc).join(", ")}.` : ""}`);
  if (penaltyCount) ctx.log("🥀", `${penaltyCount} ficha${penaltyCount === 1 ? "" : "s"} já sem fome ou sede sofreu${penaltyCount === 1 ? "" : "ram"} dano automático (${penaltyPct}% por nível perdido além de zero).`);
  deaths.forEach((name) => ctx.log("☠️", `<b>${esc(name)}</b> morreu.`));
  toast(`🍗💧 ${targets.length} ficha${targets.length > 1 ? "s" : ""} atualizada${targets.length > 1 ? "s" : ""}.`);
}

// Os relógios rodam na aba de QUALQUER pessoa com a campanha aberta (narrador ou jogador). Para não cair duas vezes,
// quem chega primeiro reivindica a rodada numa transação (claimTick) e os outros veem o nextAt já adiantado.
// O narrador age na hora; os jogadores esperam alguns segundos de "carência" (assim o narrador, se estiver online, vai primeiro).
const GRACE_MS = 3000 + Math.floor(Math.random() * 4000);
const tickDenied = { needs: 0, drop: 0 };     // até quando o jogador não tenta de novo (regras antigas ou relógio do aparelho fora do horário do servidor)
const DENIED_COOLDOWN = 90000;
const isDenied = (e) => /permission|insufficient/i.test(String((e && (e.code || e.message)) || ""));
const dueFor = (cfg) => !!(cfg && cfg.on && cfg.everyMin && cfg.nextAt && Date.now() >= cfg.nextAt + (ctx.isNarrator() ? 0 : GRACE_MS));

let needsBusy = false;
async function needsTick(){
  if (!active() || needsBusy || !dueFor(camp().hgNeeds)) return;
  if (!ctx.isNarrator() && Date.now() < tickDenied.needs) return;
  needsBusy = true;
  try {
    const claim = await ctx.api.claimTick(cid(), "hgNeeds", Date.now());       // marca antes: evita cair duas vezes
    if (claim) {
      const missed = Math.min(3, Math.floor((Date.now() - claim.prevNextAt) / claim.every) + 1);
      await adjustNeeds(-(claim.cfg.hunger || 0) * missed, -(claim.cfg.thirst || 0) * missed, "auto");
    }
  } catch (e) {
    if (!ctx.isNarrator() && isDenied(e)) { tickDenied.needs = Date.now() + DENIED_COOLDOWN; console.warn("queda automática: o Firestore não liberou ainda (regras antigas ou relógio do aparelho fora de hora); tenta de novo em instantes."); }
    else console.error("queda automática:", e);
  }
  needsBusy = false;
}

let autoBusy = false;
async function autoTick(){
  if (!active() || autoBusy || !dueFor(camp().hgAuto)) return;
  if (!ctx.isNarrator() && Date.now() < tickDenied.drop) return;
  autoBusy = true;
  try {
    await autoDrop();                                                           // vira a rodada e cria o paraquedas na mesma transação
  } catch (e) {
    if (!ctx.isNarrator() && isDenied(e)) { tickDenied.drop = Date.now() + DENIED_COOLDOWN; console.warn("sorteio automático: o Firestore não liberou ainda (regras antigas ou relógio do aparelho fora de hora); tenta de novo em instantes."); }
    else console.error("auto drop:", e);
  }
  autoBusy = false;
}

// ============================================================
// reivindicar (Cornucópia e drops) e comer (banquete)
// ============================================================
const letters = (s) => (s.match(/\S/g) || []).length;

// ---------- escolha da ficha em cards (só as fichas criadas pelo próprio usuário) ----------
const lastPick = {};
const ownChars = () => ctx.characters().filter((c) => ctx.isMine(c));
const letters_ = letters;

// por que esta ficha NÃO pode pegar o item (vazio = pode)
function whyNot(c, proto){
  if ((c.damage || 0) >= maxDamageOf(c)) return "caiu na arena";
  if (proto && proto.unique && (c.items || []).some((x) => x.key === proto.key)) return "já tem este item (único)";
  if (proto && !proto.noSlot && itemsCarried(c.items || []) + (proto.quantity || 1) > carryCapacity(c)) return "inventário cheio";
  return "";
}
function pickCard(c, o = {}){
  const d = c.district ? DISTRICT_BY_N[c.district] : null;
  const max = maxDamageOf(c), dmg = c.damage || 0, pct = Math.min(100, Math.round((dmg / max) * 100));
  const used = itemsCarried(c.items || []), cap = carryCapacity(c);
  const reg = o.region !== undefined ? o.region : (c.region || "");
  return `<button type="button" class="hg-pc ${o.selected ? "on" : ""} ${o.reason ? "off" : ""} ${o.far ? "far" : ""}" data-pc="${esc(c.id)}" aria-pressed="${!!o.selected}" ${o.reason ? 'aria-disabled="true"' : ""} style="--dist:${d ? d.color : "#888"}">
    <span class="pc-av">${c.photoUrl ? `<img src="${esc(c.photoUrl)}" alt="">` : (d ? d.ico : "?")}</span>
    <span class="pc-main">
      <b>${esc(c.fullName)}</b>
      <small>${d ? `Distrito ${d.n} · ${esc(d.sector)}` : "sem distrito"}</small>
      <span class="pc-bar" title="dano ${pct}%"><i class="${pct >= 80 ? "crit" : pct >= 50 ? "hurt" : ""}" style="width:${pct}%"></i></span>
      <span class="pc-chips">
        <em class="${o.far ? "bad" : (o.needRegion ? "ok" : "")}">📍 ${reg ? esc(regionLabel(reg)) : "sem posição"}</em>
        <em class="${used >= cap ? "bad" : ""}">🎒 ${used}/${cap}</em>
        <em>🍗 ${c.hunger ?? 3}</em><em>💧 ${c.thirst ?? 3}</em>
      </span>
      ${o.far ? `<span class="pc-note bad">🧭 longe do presente: toque para ir até lá</span>` : ""}
      ${o.reason ? `<span class="pc-note bad">⛔ ${esc(o.reason)}</span>` : ""}
    </span>
    <span class="pc-check" aria-hidden="true">✔</span>
  </button>`;
}

// ============================================================
// reivindicar (Cornucópia e presentes). Presentes só podem ser pegos por quem está na região onde caíram.
// ============================================================
function openClaim(col, id){
  const drop = col === "drops" ? data.drops.find((x) => x.id === id) : null;
  if (col === "drops" && !drop) return;
  const key = col === "arena" ? id : drop.key;
  const info = HE.itemInfo(key);
  const proto = HE.buildItem(key, 1);
  const list = ownChars();
  if (!list.length) { toast("⚠ Você precisa de uma ficha sua nesta campanha para reivindicar itens."); return; }

  const moved = {};                                   // posição já alterada pelo botão "ir até lá" (antes do site atualizar)
  const regionOf = (c) => (moved[c.id] !== undefined ? moved[c.id] : (c.region || ""));
  const needRegion = drop ? drop.region : null;
  let sel = lastPick.claim && list.some((c) => c.id === lastPick.claim) ? lastPick.claim : (list.length === 1 ? list[0].id : null);
  let scene = "", step = "pick", farId = null, flash = "";

  const draw = () => {
    if (step === "far") {
      const c = list.find((x) => x.id === farId);
      const here = regionOf(c);
      const m = openModal(`${modalBar("/bin/reivindicar — longe demais")}<div class="modal-body hg-far">
        <div class="hg-far-ico">📍</div>
        <h3 class="pz-modal-title">Está longe!</h3>
        <p class="modal-rules"><b>${esc(c.fullName)}</b> está ${here ? `em <b>${esc(regionLabel(here))}</b>` : "sem posição na arena"}, mas o presente <b>${esc(info.name)}</b> caiu em <b>${esc(drop.locName || "?")}</b>, na região <b>${esc(regionLabel(needRegion))}</b>.</p>
        <p class="modal-rules">Vá até lá para poder reivindicar. A mudança de posição vale para o mapa e para a ficha.</p>
        <button class="roll-btn" data-hg-go-region><span class="roll-btn-text">🧭 IR PARA ${esc(regionLabel(needRegion)).toUpperCase()} AGORA</span></button>
        <button class="btn-mini hg-far-back" data-hg-back>‹ voltar à escolha da ficha</button>
        <p class="modal-error" data-hg-err></p>
      </div>`, "hg-claim-card");
      m.querySelector("[data-hg-back]").addEventListener("click", () => { step = "pick"; draw(); });
      m.querySelector("[data-hg-go-region]").addEventListener("click", async (ev) => {
        const btn = ev.currentTarget; btn.disabled = true;
        try {
          await setTributeRegion(c, needRegion);
          moved[c.id] = needRegion; sel = c.id; lastPick.claim = c.id;
          flash = `✅ ${c.fullName} chegou em ${regionLabel(needRegion)}. Agora é só pegar!`;
          step = "pick"; draw();
        } catch (e) { m.querySelector("[data-hg-err]").textContent = errMsg(e); btn.disabled = false; }
      });
      return;
    }

    const cards = list.map((c) => {
      const reason = whyNot(c, proto);
      const far = !!needRegion && !reason && regionOf(c) !== needRegion;
      return pickCard(c, { selected: sel === c.id, reason, far, needRegion: !!needRegion && !far, region: regionOf(c) });
    }).join("");
    const m = openModal(`${modalBar(`/bin/reivindicar — ${info.name}`)}<div class="modal-body">
      <h3 class="pz-modal-title">${info.ico} ${esc(info.name)}</h3>
      <p class="modal-rules">${esc(info.desc)}</p>
      ${drop ? `<p class="hg-claim-where">📍 Caiu em <b>${esc(drop.locName || "?")}</b> · região <b>${esc(regionLabel(drop.region))}</b>. Só quem está lá consegue pegar.</p>` : ""}
      <span class="modal-label">quem pega o item (suas fichas)</span>
      <div class="hg-pick-grid" role="group">${cards}</div>
      ${flash ? `<p class="hg-claim-flash">${esc(flash)}</p>` : ""}
      <label class="modal-label">cena (escreva ou cole o trecho em que o seu tributo pega o item — mínimo 10 letras)</label>
      <textarea class="modal-textarea" data-hg-scene maxlength="600" placeholder="Corro até a boca da Cornucópia, desvio de um tributo e agarro…">${esc(scene)}</textarea>
      <small class="hg-hint"><span data-hg-count>${letters_(scene)}</span>/10 letras</small>
      <p class="modal-error" data-hg-err></p>
      <button class="roll-btn" data-hg-go><span class="roll-btn-text">REIVINDICAR</span></button>
    </div>`, "hg-claim-card");
    const ta = m.querySelector("[data-hg-scene]"), cnt = m.querySelector("[data-hg-count]");
    ta.addEventListener("input", () => { scene = ta.value; cnt.textContent = letters_(scene); });
    m.querySelectorAll("[data-pc]").forEach((b) => b.addEventListener("click", () => {
      const c = list.find((x) => x.id === b.dataset.pc);
      if (whyNot(c, proto)) { m.querySelector("[data-hg-err]").textContent = `${c.fullName}: ${whyNot(c, proto)}.`; return; }
      flash = "";
      if (needRegion && regionOf(c) !== needRegion) { farId = c.id; step = "far"; draw(); return; }     // longe: abre a tela "ir até a região"
      sel = c.id; draw();
    }));
    m.querySelector("[data-hg-go]").addEventListener("click", async (ev) => {
      const btn = ev.currentTarget, e = m.querySelector("[data-hg-err]");
      scene = ta.value.trim();
      if (!sel) { e.textContent = "escolha qual ficha vai pegar o item."; return; }
      if (letters_(scene) < 10) { e.textContent = "escreva uma cena com pelo menos 10 letras."; return; }
      const ch = list.find((c) => c.id === sel);
      btn.disabled = true; e.textContent = "reivindicando…";
      try {
        await ctx.api.claimLoot(cid(), {
          col, id: col === "arena" ? "cornucopia" : id, key, characterId: sel, initial: HE.initialStock()[key],
          fn: (charData, srcData) => {
            if (col === "drops" && srcData.region && charData.region !== srcData.region) throw new Error("TOO_FAR");     // confere de novo na hora de gravar
            return { items: HE.addItemChecked(charData, HE.buildItem(key, 1)) };
          },
        });
        lastPick.claim = sel;
        closeModal();
        const where = col === "arena" ? "da Cornucópia" : "do presente de patrocinador";
        ctx.log("🏺", `<b>${esc(ch.fullName)}</b> reivindicou <b>${esc(info.name)}</b> ${where}: <i>“${esc(scene.length > 140 ? scene.slice(0, 140) + "…" : scene)}”</i>`);
        toast(`✅ ${esc(ch.fullName)} pegou ${esc(info.name)}.`);
      } catch (er) { e.textContent = errMsg(er); btn.disabled = false; }
    });
  };
  draw();
}

function openEat(dropId){
  const d = data.drops.find((x) => x.id === dropId);
  if (!d) return;
  const list = ownChars();
  if (!list.length) { toast("⚠ Você precisa de uma ficha sua para participar do banquete."); return; }
  const dish = BANQUET_BY_ID[d.dishId] || BANQUET_BY_NAME[d.name] || { name: d.name, ico: d.ico, heal: d.heal || 0, bonus: { text: d.bonus || "" }, drink: d.drink };
  const verb = dish.drink ? "beber" : "comer";
  let sel = lastPick.eat && list.some((c) => c.id === lastPick.eat) ? lastPick.eat : (list.length === 1 ? list[0].id : null);
  const draw = () => {
    const m = openModal(`${modalBar("/bin/banquete")}<div class="modal-body">
      <div class="bq-modal-dish ${dish.hot ? "hot" : ""}">
        <div class="bq-plate big"><span class="bq-ico">${esc(dish.ico || "🍽️")}</span><i class="steam"></i><i class="steam s2"></i><i class="steam s3"></i></div>
        <div>
          <h3 class="pz-modal-title">${esc(dish.name)}</h3>
          ${dish.heal ? `<span class="bq-heal">💚 +${dish.heal}% de vida</span>` : ""}
          ${dish.bonus && dish.bonus.text ? `<p class="bq-bonus">✨ ${esc(dish.bonus.text)}</p>` : ""}
          <small class="hg-hint">${dish.drink ? "Uma bebida" : "Um prato"} dos Idealizadores. Cheira bem… mas ninguém garante que esteja limpo.</small>
        </div>
      </div>
      <span class="modal-label">quem vai ${verb} (suas fichas)</span>
      <div class="hg-pick-grid" role="group">${list.map((c) => pickCard(c, { selected: sel === c.id, reason: (c.damage || 0) >= maxDamageOf(c) ? "caiu na arena" : "" })).join("")}</div>
      <p class="modal-error" data-hg-err></p>
      <button class="roll-btn" data-hg-go><span class="roll-btn-text">${verb.toUpperCase()}</span></button></div>`, "hg-claim-card");
    m.querySelectorAll("[data-pc]").forEach((b) => b.addEventListener("click", () => { const c = list.find((x) => x.id === b.dataset.pc); if ((c.damage || 0) >= maxDamageOf(c)) return; sel = c.id; draw(); }));
    m.querySelector("[data-hg-go]").addEventListener("click", async (ev) => {
      const btn = ev.currentTarget, e = m.querySelector("[data-hg-err]");
      if (!sel) { e.textContent = `escolha qual ficha vai ${verb}.`; return; }
      const ch = list.find((c) => c.id === sel);
      btn.disabled = true;
      let res = null, ap = null, level = null;
      try {
        await ctx.api.claimLoot(cid(), {
          col: "drops", id: dropId, key: d.key, characterId: sel,
          fn: (charData, src) => {
            const now = Date.now();
            level = rollPoison();                                            // o veneno é sorteado AGORA: ninguém sabia antes
            res = level ? poisonResult(level, src.evId || "") : goodDishResult(dish, src.evId || "");
            res.src = "A Última Ceia";
            ap = HE.applyResult(charData, res, now);
            const patch = { ...ap.patch };
            if (dish.drink) patch.thirst = 3; else patch.hunger = 3;           // sacia mesmo quando está envenenado
            if (!level && res.thirstFull) patch.thirst = 3;
            if (!level && res.stopBleed && charData.bleeding) patch.bleeding = null;
            return patch;
          },
        });
        lastPick.eat = sel;
        closeModal();
        const who = `<b>${esc(ch.fullName)}</b>`;
        ctx.log(dish.drink ? "🥂" : "🍽️", `${who} ${dish.drink ? "bebeu" : "comeu"} <b>${esc(dish.name)}</b> do banquete.`);
        if (level) {
          toast("😋 Delicioso…");                                            // finge que era bom
          setTimeout(() => { toast("🤢 Algo está errado com essa porção…"); ctx.log("🤢", `${who} começa a passar mal… ${esc(res.lines.join(" "))}`); }, 3500);
        } else {
          toast(`😋 ${esc(ch.fullName)}: +${dish.heal}% de vida${dish.bonus && dish.bonus.text ? ` · ${esc(dish.bonus.text)}` : ""}`);
          ctx.log("💚", `${who} se sente revigorado: ${esc(res.lines.join(" "))}`);
        }
      } catch (er) { e.textContent = errMsg(er); btn.disabled = false; }
    });
  };
  draw();
}

// ============================================================
// eventos da arena
// ============================================================
async function startEvent(type, region, minutes){
  const ev = EVENT_BY_ID[type];
  const rec = { id: uid("ev"), type, region, startedAt: Date.now(), durationMin: minutes || ev.durationMin, endedAt: null, by: ctx.handle() };
  await ctx.api.patchCampaign(cid(), { arenaEvents: [rec, ...eventsOf()].slice(0, 12) });
  ctx.log("🚨", `<b>ALERTA DA ARENA: ${esc(ev.name)}</b> atinge a região <b>${esc(regionLabel(region)).toUpperCase()}</b>! ${esc(ev.desc)}`);

  if (ev.spawn) {
    const T = THREAT_BY_ID[ev.spawn.template];
    for (let i = 1; i <= ev.spawn.n; i++) {
      const { id, ico, fullName, ...rest } = T;
      const mid = await ctx.api.createMonster(cid(), { ...JSON.parse(JSON.stringify(rest)), ico, fullName: `${fullName} ${i}`, attacks: T.attacks.map((a, k) => ({ ...a, id: `at_${Date.now().toString(36)}${i}${k}` })) });
      await ctx.api.updateMonster(cid(), mid, { revealed: true });
    }
    ctx.log("🐇", `<b>${ev.spawn.n} ${esc(T.fullName)}s</b> foram soltos na arena e caçam os tributos. Veja em <b>Ameaças</b>.`);
  }
  if (ev.banquet) {
    // o cardápio todo vai para a mesa; o veneno NÃO é definido aqui: é sorteado quando alguém come
    for (const d of buildBanquet()) await ctx.api.createDrop(cid(), { key: "banquete", kind: "dish", dishId: d.id, name: d.name, ico: d.ico, drink: !!d.drink, hot: !!d.hot, heal: d.heal, bonus: d.bonusText, qty: d.portions, portions: d.portions, evId: rec.id, locId: "ceia", locName: "Banquete", region, source: "ceia", hidden: false });
    const locs = HE.dropLocations(locsOf()).filter((l) => l.id !== "cornucopia");
    const pool = locs.length ? locs : HE.dropLocations(locsOf());
    for (let i = 0; i < 2; i++) {
      const l = pool[Math.floor(Math.random() * pool.length)];
      await ctx.api.createDrop(cid(), { key: "antidoto", kind: "item", name: "Antídoto", qty: 1, locId: l.id, locName: l.name, region: l.region, source: "antidoto", hidden: true, evId: rec.id });
    }
    ctx.log("🍽️", `Um <b>banquete</b> foi servido na região <b>${esc(regionLabel(region))}</b>: pratos e bebidas que prometem fortalecer. Os Idealizadores sorriem… e ninguém sabe o que há em cada porção.`);
  }
  openApply(rec.id);
}

async function endEvent(evId){
  const rec = eventsOf().find((e) => e.id === evId);
  if (!rec || !await showConfirm(`Encerrar este evento?\n\nOs efeitos e as etapas agendadas deste evento serão removidos de todas as fichas.`)) return;
  try {
    await ctx.api.patchCampaign(cid(), { arenaEvents: eventsOf().map((e) => (e.id === evId ? { ...e, endedAt: Date.now() } : e)) });
    for (const c of ctx.characters()) {
      if ((c.fx || []).some((f) => f.ev === evId)) await ctx.api.mutateCharacter(cid(), c.id, (d) => ({ fx: (d.fx || []).filter((f) => f.ev !== evId) }));
    }
    const ev = EVENT_BY_ID[rec.type];
    ctx.log("🌤️", `O evento <b>${esc(ev ? ev.name : "")}</b> terminou na região <b>${esc(regionLabel(rec.region))}</b>.`);
  } catch (e) { err(errMsg(e)); }
}

// janela do narrador: escolhe as fichas na região e aplica
function optInput(o, charId){
  const k = `${charId}|${o.id}`;
  if (o.type === "bool") return `<label class="hg-check"><input type="checkbox" data-hg-opt="${k}" ${o.def ? "checked" : ""}> ${esc(o.label)}</label>`;
  if (o.type === "plant") return `<label class="hg-opt">${esc(o.label)} <select class="modal-select" data-hg-opt="${k}"><option value="random">aleatória</option>${PLANTS.map((p) => `<option value="${p.id}">${p.ico} ${esc(p.name)}</option>`).join("")}</select></label>
    <label class="hg-check"><input type="checkbox" data-hg-opt="${charId}|ate"> comeu o fruto</label>`;
  if (o.type === "zone") return `<label class="hg-opt">${esc(o.label)} <select class="modal-select" data-hg-opt="${k}">${Object.entries(ZONES).map(([z, l]) => `<option value="${z}" ${z === o.def ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  return "";
}

function openApply(evId){
  const rec = eventsOf().find((e) => e.id === evId);
  if (!rec) return;
  const ev = EVENT_BY_ID[rec.type];
  const chars = ctx.characters();
  const inRegion = (c) => c.region === rec.region;
  const m = openModal(`${modalBar(`/bin/evento — ${ev.name}`)}<div class="modal-body hg-apply">
    <h3 class="pz-modal-title">${ev.ico} ${esc(ev.name)} — ${esc(regionLabel(rec.region))}</h3>
    <p class="modal-rules">${esc(ev.desc)}</p>
    <ul class="pz-summary">${ev.cons.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
    <p class="hg-hint">🌀 Dano de sanidade: ${ev.sanity ? `<b>${ev.sanity}%</b>${ev.id === "canarios" ? " (para quem for acertado)" : ""}` : "<b>nenhum</b> (a Última Ceia é a exceção)"}. Cada ficha rola os testes sozinha e os equipamentos entram na conta.</p>
    ${ev.banquet ? `<p class="hg-hint">O banquete já está na arena: os tributos escolhem os pratos no painel. Não há nada a aplicar aqui.</p>` : `
    <div class="hg-apply-bar"><button class="btn-mini" data-hg-all>todas as fichas</button><button class="btn-mini" data-hg-region>só quem está em ${esc(regionLabel(rec.region))}</button><button class="btn-mini" data-hg-none>nenhuma</button></div>
    <div class="hg-apply-list">${chars.map((c) => {
      return `<div class="hg-apply-row"><label class="hg-check"><input type="checkbox" data-hg-pick="${c.id}" ${inRegion(c) ? "checked" : ""}> <b>${esc(c.fullName)}</b>${c.district ? ` <small>D${c.district}</small>` : ""} <small class="hg-where">${c.region ? esc(regionLabel(c.region)) : "posição ?"}</small></label>
        <div class="hg-opts">${(ev.opts || []).map((o) => optInput(o, c.id)).join("")}</div></div>`;
    }).join("") || `<p class="empty-state">nenhuma ficha na campanha.</p>`}</div>
    <button class="roll-btn" data-hg-go><span class="roll-btn-text">APLICAR O EVENTO NAS FICHAS</span></button>
    ${(ev.followUps || []).map((f) => `<button class="btn-mini hg-follow" data-hg-follow="${f.id}">${esc(f.label)}</button>`).join("")}`}
    <p class="modal-error" data-hg-err></p>
    <div class="pz-result hg-result" data-hg-result></div>
  </div>`, "hg-apply-card");
  const picks = () => [...m.querySelectorAll("[data-hg-pick]")].filter((b) => b.checked).map((b) => b.dataset.hgPick);
  const optsOf = (charId) => {
    const o = {};
    m.querySelectorAll(`[data-hg-opt^="${charId}|"]`).forEach((el) => { const k = el.dataset.hgOpt.split("|")[1]; o[k] = el.type === "checkbox" ? el.checked : el.value; });
    return o;
  };
  const q = (s) => m.querySelector(s);
  if (ev.banquet) return;
  q("[data-hg-all]").addEventListener("click", () => m.querySelectorAll("[data-hg-pick]").forEach((b) => { b.checked = true; }));
  q("[data-hg-none]").addEventListener("click", () => m.querySelectorAll("[data-hg-pick]").forEach((b) => { b.checked = false; }));
  q("[data-hg-region]").addEventListener("click", () => m.querySelectorAll("[data-hg-pick]").forEach((b) => { const c = ctx.characters().find((x) => x.id === b.dataset.hgPick); b.checked = !!c && inRegion(c); }));
  const run = async (followUp) => {
    const ids = picks();
    if (!ids.length) { q("[data-hg-err]").textContent = "escolha pelo menos uma ficha."; return; }
    q("[data-hg-err]").textContent = "";
    m.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try {
      const html = await applyEvent(rec, ev, ids.map((id) => ({ id, opt: optsOf(id) })), followUp);
      q("[data-hg-result]").innerHTML = html;
    } catch (e) { q("[data-hg-err]").textContent = errMsg(e); }
    m.querySelectorAll("button").forEach((b) => { b.disabled = false; });
  };
  q("[data-hg-go]").addEventListener("click", () => run(null));
  m.querySelectorAll("[data-hg-follow]").forEach((b) => b.addEventListener("click", () => run((ev.followUps || []).find((f) => f.id === b.dataset.hgFollow))));
}

async function applyEvent(rec, ev, picks, followUp){
  const rows = [];
  for (const p of picks) {
    const ch = ctx.characters().find((c) => c.id === p.id);
    if (!ch) continue;
    let res = null, ap = null;
    await ctx.api.mutateCharacter(cid(), ch.id, (d) => {
      const o = { now: Date.now(), rng: Math.random, minutes: rec.durationMin, evId: rec.id, opt: p.opt };
      res = followUp ? followUp.resolve(d, o) : ev.resolve(d, o);
      res.src = ev.name;
      ap = HE.applyResult(d, res, o.now);
      return ap.patch;
    });
    const bits = [];
    if (ap.after !== ap.before) bits.push(`vida ${ap.before}% → <b>${ap.after}%</b>`);
    if (ap.sAfter !== ap.sBefore) bits.push(`sanidade ${ap.sBefore}% → <b>${ap.sAfter}%</b>`);
    if (ap.bled) bits.push("🩸 começou a sangrar");
    if (ap.lost.length) bits.push(`perdeu: ${ap.lost.map(esc).join(", ")}`);
    if (ap.contaminated) bits.push(`${ap.contaminated} item(ns) de água/comida contaminados`);
    if (res.fx.length) bits.push(`recebeu: ${res.fx.map((f) => esc(f.l)).join("; ")}`);
    const lines = (res.lines || []).map(esc).join(" ");
    rows.push(`<div class="pz-line"><b>${esc(ch.fullName)}</b>: ${bits.join(" · ") || "sem efeito imediato"}<br><small>${lines}</small></div>`);
    ctx.log(ev.ico, `<b>${esc(ch.fullName)}</b> — <b>${esc(followUp ? followUp.label.split(":")[0] : ev.name)}</b>: ${bits.join(", ") || "sem efeito imediato"}. <small>${lines}</small>`);
    if (ap.died) ctx.log("☠️", `<b>${esc(ch.fullName)}</b> morreu.`);
    if (ap.mad) ctx.log("🌀", `<b>${esc(ch.fullName)}</b> perdeu o juízo e ficou <b>INSANO</b>.`);
  }
  return rows.join("");
}
