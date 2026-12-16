// Cenários por cena, com atribuição individual de fichas.
const isPercy = (c) => !!(c && c.percyEnabled && c.diceSystem === "d20");
export const SCENE_TAGS = [
  { id: "agua", ico: "🌊", label: "Perto de água" }, { id: "chuva", ico: "🌧️", label: "Chovendo" },
  { id: "tempestade", ico: "⛈️", label: "Tempestade" }, { id: "sombra", ico: "🌑", label: "Sombras" },
  { id: "vegetacao", ico: "🌿", label: "Vegetação" }, { id: "seco", ico: "🏜️", label: "Ambiente seco" },
  { id: "sol", ico: "☀️", label: "Sol forte" }, { id: "noite", ico: "🌙", label: "Noite" },
  { id: "fogo", ico: "🔥", label: "Fogo por perto" }, { id: "artificial", ico: "🏢", label: "Superfície artificial" },
];
const TAG_BY_ID = Object.fromEntries(SCENE_TAGS.map((t) => [t.id, t]));
let ctx = null;
export function initScene(c){ ctx = c; }
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cleanScene = (s = {}) => ({ id: String(s.id || `scene-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`), name: String(s.name || "").slice(0, 60), tags: (s.tags || []).filter((t) => TAG_BY_ID[t]), characterIds: Array.isArray(s.characterIds) ? s.characterIds : [] });
export function scenesOf(campaign){
  if (!campaign) return [];
  let list;
  if (Array.isArray(campaign.scenes) && campaign.scenes.length) list = campaign.scenes.map(cleanScene);
  // Campanhas existentes mantêm o cenário antigo como cena geral.
  else list = [cleanScene({ id: "default", name: campaign.scene?.name || "Cena geral", tags: campaign.scene?.tags || [], characterIds: [] })];
  // A primeira cena é a "geral": quem não foi movido para outra cena está nela, então ela nunca guarda lista de fichas.
  list[0] = { ...list[0], characterIds: [] };
  return list;
}
// índice ficha -> cena, guardado enquanto a lista de cenas for a mesma (evita refazer a conta a cada ficha)
let indexCache = { key: null, map: null, scenes: null };
function sceneIndex(campaign){
  const key = campaign && (campaign.scenes || campaign.scene || campaign);
  if (indexCache.key === key && indexCache.map && indexCache.cid === campaign?.id) return indexCache;
  const scenes = scenesOf(campaign), map = new Map();
  scenes.forEach((sc, i) => { if (i > 0) sc.characterIds.forEach((id) => { if (!map.has(id)) map.set(id, sc); }); });
  indexCache = { key, map, scenes, cid: campaign?.id };
  return indexCache;
}
export function sceneOf(campaign, charId){
  const idx = sceneIndex(campaign);
  return (charId && idx.map.get(charId)) || idx.scenes[0] || cleanScene();
}
export const sceneTags = (campaign, charId) => new Set(sceneOf(campaign, charId).tags);
export const sceneConfigured = (campaign, charId) => sceneTags(campaign, charId).size > 0;
const labelOf = (id) => TAG_BY_ID[id] ? `${TAG_BY_ID[id].ico} ${TAG_BY_ID[id].label}` : id;
export function autoOpt(opt, campaign, charId){
  if (!opt?.auto || !isPercy(campaign)) return null;
  const tags = sceneTags(campaign, charId); if (!tags.size) return null;
  if (opt.auto.on) return opt.auto.on.some((t) => tags.has(t));
  if (opt.auto.unless) return !opt.auto.unless.some((t) => tags.has(t));
  return null;
}
export function actWarnings(act, campaign, charId){
  if (!isPercy(campaign) || !(act.need || act.not)) return [];
  const tags = sceneTags(campaign, charId); if (!tags.size) return [];
  const out = [], bad = (act.not || []).filter((t) => tags.has(t));
  if (bad.length) out.push(`O cenário (${bad.map(labelOf).join(", ")}) não combina com este poder — o narrador decide se funciona.`);
  if (act.need && !act.need.some((t) => tags.has(t))) out.push(`Este poder pede: ${act.need.map(labelOf).join(" ou ")}. O cenário atual não indica isso — confirme com o narrador.`);
  return out;
}
const ambientOn = () => localStorage.getItem("rl_ambient_off") !== "1";
const describe = (s) => `${s.name || "Cena"}${s.tags.length ? ` — ${s.tags.map(labelOf).join(", ")}` : " — sem condições especiais"}`;
let saveTimer = null;
const ACCENTS = ["#e8b957", "#64b4e8", "#ba82e8", "#72c995"];
const accentOf = (campaign, sceneId) => ACCENTS[Math.max(0, scenesOf(campaign).findIndex((x) => x.id === sceneId)) % ACCENTS.length];
const nameOf = (c) => c.fullName || c.name || "Ficha";
const sceneLabel = (sc) => sc.name || "Cena sem nome";

// ---------- estado de tela (sobrevive às re-renderizações do painel) ----------
let viewFilter = "";                 // "" = todas as fichas; senão, id da cena
let picker = null;                   // { sceneId, q, sel:Set } — seletor de fichas aberto
let expanded = new Set();            // cenas com a lista completa de fichas aberta
export const getSceneFilter = () => viewFilter;

// ---------- consultas ----------
export function sceneFilterMatches(campaign, charId){
  if (!viewFilter || !isPercy(campaign)) return true;
  if (!scenesOf(campaign).some((x) => x.id === viewFilter)) return true;     // cena apagada: ignora o filtro
  return sceneOf(campaign, charId).id === viewFilter;
}
// etiqueta "📍 cena" que aparece no cabeçalho da ficha (só quando a campanha tem mais de uma cena)
export function sceneBadge(campaign, charId, canMove){
  if (!isPercy(campaign) || scenesOf(campaign).length < 2) return "";
  const sc = sceneOf(campaign, charId);
  return `<${canMove ? "button type=\"button\"" : "span"} class="state-pill secondary state-scene ${canMove ? "movable" : ""}" ${canMove ? `data-scene-pill title="Mudar esta ficha de cena"` : `title="Cena em que a ficha está"`} style="--scene-accent:${accentOf(campaign, sc.id)}">📍 <span class="pill-text">${esc(sceneLabel(sc))}</span>${canMove ? " ▾" : ""}</${canMove ? "button" : "span"}>`;
}

// ---------- gravação ----------
function commit(next, message){
  const live = ctx.campaign(); if (!live) return;
  live.scenes = next;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await ctx.api.patchCampaign(live.id, { scenes: next }); if (message) ctx.log("🎬", message); ctx.refresh?.(); }
    catch (e) { console.error("cenários:", e); }
  }, 180);
  ctx.refresh?.();
}
// move várias fichas de uma vez; mandar para a cena 0 (geral) apenas tira a ficha das outras
function withMoved(scenes, ids, targetId){
  const set = new Set(ids);
  const next = scenes.map((sc) => ({ ...sc, characterIds: sc.characterIds.filter((id) => !set.has(id)) }));
  const idx = next.findIndex((sc) => sc.id === targetId);
  if (idx > 0) next[idx].characterIds.push(...ids);
  return next;
}
// quem entra e quem sai de uma cena numa gravação só (quem sai volta para a cena geral)
function applyRoster(sceneId, addIds, removeIds){
  const campaign = ctx.campaign(); if (!campaign) return;
  const scenes = scenesOf(campaign), target = scenes.find((x) => x.id === sceneId); if (!target) return;
  let next = scenes;
  if (removeIds.length) next = withMoved(next, removeIds, scenes[0].id);
  if (addIds.length) next = withMoved(next, addIds, sceneId);
  const parts = [addIds.length ? `+${addIds.length}` : "", removeIds.length ? `−${removeIds.length}` : ""].filter(Boolean).join(" / ");
  commit(next, `Fichas de <b>${esc(sceneLabel(target))}</b> atualizadas (${parts}).`);
}
export function moveCharacters(ids, sceneId){
  const campaign = ctx.campaign(); if (!campaign || !ids.length) return;
  const scenes = scenesOf(campaign), target = scenes.find((x) => x.id === sceneId); if (!target) return;
  const chars = ctx.characters?.() || [];
  const names = ids.map((id) => nameOf(chars.find((c) => c.id === id) || {}));
  const who = names.length > 3 ? `${names.slice(0, 3).join(", ")} e mais ${names.length - 3}` : names.join(", ");
  commit(withMoved(scenes, ids, sceneId), `${who} ${ids.length > 1 ? "foram para" : "foi para"} <b>${esc(sceneLabel(target))}</b>.`);
}

// ---------- menu rápido (etiqueta da ficha) ----------
let openMenu = null;
function closeMenu(){ if (openMenu) { openMenu.remove(); openMenu = null; document.removeEventListener("pointerdown", onOutside, true); } }
function onOutside(e){ if (openMenu && !openMenu.contains(e.target)) closeMenu(); }
export function openSceneMenu(anchor, charId){
  closeMenu();
  const campaign = ctx.campaign(); if (!campaign || !ctx.isNarrator()) return;
  const scenes = scenesOf(campaign), cur = sceneOf(campaign, charId).id;
  const m = document.createElement("div");
  m.className = "scene-menu"; m.setAttribute("role", "menu");
  m.innerHTML = scenes.map((sc, i) => `<button type="button" role="menuitem" class="scene-menu-item ${sc.id === cur ? "on" : ""}" data-to="${esc(sc.id)}" style="--scene-accent:${ACCENTS[i % 4]}"><i></i>${esc(sceneLabel(sc))}${sc.id === cur ? " ✓" : ""}</button>`).join("");
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  m.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - m.offsetWidth - 8))}px`;
  m.style.top = `${Math.min(r.bottom + 4, window.innerHeight - m.offsetHeight - 8)}px`;
  m.addEventListener("click", (e) => { const b = e.target.closest("[data-to]"); if (!b) return; closeMenu(); if (b.dataset.to !== cur) moveCharacters([charId], b.dataset.to); });
  openMenu = m;
  setTimeout(() => document.addEventListener("pointerdown", onOutside, true), 0);
}

// ---------- painel ----------
function chipHtml(c, mine, removable){
  return `<span class="scene-chip ${mine ? "mine" : ""}" title="${esc(nameOf(c))}"><span class="scene-chip-name">${esc(nameOf(c))}</span>${removable ? `<button type="button" class="scene-chip-x" data-unassign="${esc(c.id)}" aria-label="Tirar ${esc(nameOf(c))} desta cena">×</button>` : ""}</span>`;
}
function rosterHtml(campaign, sc, i, chars, narr){
  const here = chars.filter((c) => sceneOf(campaign, c.id).id === sc.id);
  const mine = (c) => !!ctx.isMine?.(c);
  const LIMIT = 10, open = expanded.has(sc.id), shown = open ? here : here.slice(0, LIMIT);
  const manage = narr ? `<button type="button" class="btn-mini" data-pick="${esc(sc.id)}">👥 Escolher fichas</button>` : "";
  let body;
  if (i === 0) {
    body = `<span class="scene-hint">${here.length ? "Quem não foi movido para outra cena fica aqui." : "Ninguém aqui agora."}</span>`;
    // na cena geral só listamos as fichas do próprio usuário (ou ninguém), para a lista nunca crescer com a campanha
    const own = here.filter(mine);
    if (own.length && !narr) body += `<div class="scene-chips">${own.map((c) => chipHtml(c, true, false)).join("")}</div>`;
    return `<div class="scene-roster"><div class="scene-roster-head"><span class="scene-count">👥 ${here.length} ${here.length === 1 ? "ficha" : "fichas"}</span>${manage}</div>${body}</div>`;
  }
  body = here.length
    ? `<div class="scene-chips">${shown.map((c) => chipHtml(c, mine(c), narr)).join("")}${here.length > LIMIT ? `<button type="button" class="scene-chip more" data-more="${esc(sc.id)}">${open ? "mostrar menos" : `+${here.length - LIMIT}`}</button>` : ""}</div>`
    : `<span class="scene-hint">Nenhuma ficha aqui.${narr ? " Use “Escolher fichas”." : ""}</span>`;
  return `<div class="scene-roster"><div class="scene-roster-head"><span class="scene-count">👥 ${here.length} ${here.length === 1 ? "ficha" : "fichas"}</span>${manage}</div>${body}</div>`;
}
function pickerHtml(campaign, sc){
  return `<div class="scene-picker" data-picker="${esc(sc.id)}">
    <div class="scene-picker-bar"><input type="search" class="scene-picker-search" data-psearch placeholder="buscar ficha pelo nome..." autocomplete="off" spellcheck="false" value="${esc(picker.q)}">
      <button type="button" class="btn-mini" data-pall>marcar visíveis</button><button type="button" class="btn-mini" data-pnone>limpar visíveis</button></div>
    <div class="scene-picker-list" data-plist></div>
    <div class="scene-picker-foot"><span class="scene-hint" data-psum></span><span><button type="button" class="btn-mini" data-pcancel>Cancelar</button> <button type="button" class="btn-mini scene-apply" data-papply>Aplicar</button></span></div></div>`;
}
function drawPickerList(host, campaign, sc){
  const chars = ctx.characters?.() || [], q = picker.q.trim().toLowerCase();
  const list = chars.filter((c) => !q || nameOf(c).toLowerCase().includes(q)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), "pt-BR"));
  const CAP = 150;
  host.querySelector("[data-plist]").innerHTML = list.slice(0, CAP).map((c) => {
    const where = sceneOf(campaign, c.id);
    return `<label class="scene-pick-row"><input type="checkbox" value="${esc(c.id)}" ${picker.sel.has(c.id) ? "checked" : ""}><span class="scene-pick-name">${esc(nameOf(c))}</span><span class="scene-pick-where" style="--scene-accent:${accentOf(campaign, where.id)}">${where.id === sc.id ? "aqui" : esc(sceneLabel(where))}</span></label>`;
  }).join("") + (list.length > CAP ? `<div class="scene-hint scene-pick-cap">Mostrando ${CAP} de ${list.length}: use a busca para achar as outras.</div>` : "") + (list.length ? "" : `<div class="scene-hint scene-pick-cap">Nenhuma ficha encontrada.</div>`);
  const was = new Set(chars.filter((c) => sceneOf(campaign, c.id).id === sc.id).map((c) => c.id));
  const add = [...picker.sel].filter((id) => !was.has(id)).length, rem = [...was].filter((id) => !picker.sel.has(id)).length;
  host.querySelector("[data-psum]").textContent = `${picker.sel.size} nesta cena${add || rem ? ` (${add ? `+${add}` : ""}${add && rem ? " " : ""}${rem ? `−${rem}` : ""})` : ""}`;
  host._visible = list.slice(0, CAP).map((c) => c.id);
}
function bindPicker(host, campaign, sc){
  const root = host.querySelector(`[data-picker="${CSS.escape(sc.id)}"]`); if (!root) return;
  drawPickerList(root, campaign, sc);
  root.querySelector("[data-psearch]").addEventListener("input", (e) => { picker.q = e.target.value; drawPickerList(root, campaign, sc); });
  root.querySelector("[data-plist]").addEventListener("change", (e) => { const b = e.target; if (b.type !== "checkbox") return; b.checked ? picker.sel.add(b.value) : picker.sel.delete(b.value); drawPickerList(root, campaign, sc); });
  root.querySelector("[data-pall]").addEventListener("click", () => { (root._visible || []).forEach((id) => picker.sel.add(id)); drawPickerList(root, campaign, sc); });
  root.querySelector("[data-pnone]").addEventListener("click", () => { (root._visible || []).forEach((id) => picker.sel.delete(id)); drawPickerList(root, campaign, sc); });
  root.querySelector("[data-pcancel]").addEventListener("click", () => { picker = null; renderScene(host, ctx.campaign()); });
  root.querySelector("[data-papply]").addEventListener("click", () => {
    const chars = ctx.characters?.() || [], was = new Set(chars.filter((c) => sceneOf(campaign, c.id).id === sc.id).map((c) => c.id));
    const toAdd = [...picker.sel].filter((id) => !was.has(id)), toRemove = [...was].filter((id) => !picker.sel.has(id));
    picker = null;
    if (!toAdd.length && !toRemove.length) { renderScene(host, ctx.campaign()); return; }
    applyRoster(sc.id, toAdd, toRemove);
  });
}

export function renderScene(host, campaign){
  if (!host) return;
  if (!campaign || !isPercy(campaign)){ host.hidden = true; host.innerHTML = ""; return; }
  const narr = ctx.isNarrator(), scenes = scenesOf(campaign), chars = ctx.characters?.() || [];
  if (viewFilter && !scenes.some((x) => x.id === viewFilter)) viewFilter = "";
  if (picker && !scenes.some((x) => x.id === picker.sceneId)) picker = null;
  host.hidden = false;
  const countIn = (sc) => chars.filter((c) => sceneOf(campaign, c.id).id === sc.id).length;
  const tabs = scenes.length > 1 ? `<div class="scene-tabs" role="tablist" aria-label="Ver fichas por cena"><span class="scene-tabs-label">Ver fichas:</span>
      <button type="button" class="scene-tab ${viewFilter ? "" : "on"}" data-view="">Todas · ${chars.length}</button>
      ${scenes.map((sc, i) => `<button type="button" class="scene-tab ${viewFilter === sc.id ? "on" : ""}" data-view="${esc(sc.id)}" style="--scene-accent:${ACCENTS[i % 4]}">${esc(sceneLabel(sc))} · ${countIn(sc)}</button>`).join("")}</div>` : "";
  const collapsed = localStorage.getItem("rl_scenes_collapsed") === "1";
  host.innerHTML = `<details class="scene-fold" ${collapsed ? "" : "open"}><summary class="scene-head"><span class="scene-title">🎬 Cenários da campanha</span><span class="scene-hint">Cada ficha usa as condições da cena em que está. Quem não foi movido fica na primeira cena.</span><span class="scene-fold-mark" aria-hidden="true">⌄</span></summary><div class="scene-fold-body">
    ${tabs}
    <div class="scene-list">${scenes.map((s, i) => `<article class="scene-editor" data-scene="${esc(s.id)}" style="--scene-accent:${ACCENTS[i % 4]}"><div class="scene-editor-head"><span class="scene-index">${i === 0 ? "📍 CENA GERAL" : "📍 CENA"}</span><input class="scene-name" data-name="${esc(s.id)}" maxlength="60" placeholder="Nome do lugar" value="${esc(s.name)}" ${narr ? "" : "readonly"}>${narr && scenes.length > 1 && i > 0 ? `<button class="btn-mini scene-delete" data-delete="${esc(s.id)}">Excluir</button>` : ""}</div>
    ${narr ? `<div class="scene-tags">${SCENE_TAGS.map((t) => `<button type="button" class="scene-tag ${s.tags.includes(t.id) ? "on" : ""}" data-tag="${esc(s.id)}:${t.id}" aria-pressed="${s.tags.includes(t.id)}"><span>${t.ico}</span>${t.label}</button>`).join("")}</div>` : `<div class="scene-tags readonly">${SCENE_TAGS.filter((t) => s.tags.includes(t.id)).map((t) => `<span class="scene-tag on"><span>${t.ico}</span>${t.label}</span>`).join("") || `<em class="scene-hint">Sem condições especiais</em>`}</div>`}
    ${scenes.length > 1 || narr ? rosterHtml(campaign, s, i, chars, narr) : ""}
    ${narr && picker && picker.sceneId === s.id ? pickerHtml(campaign, s) : ""}
    </article>`).join("")}</div>
    <div class="scene-foot">${narr ? `<button type="button" class="btn-mini" data-create>＋ Criar cena</button>` : ""}<label class="scene-amb"><input type="checkbox" data-amb ${ambientOn() ? "checked" : ""}> efeitos visuais de fundo</label></div></div></details>`;
  host.querySelector(".scene-fold").addEventListener("toggle", (e) => localStorage.setItem("rl_scenes_collapsed", e.currentTarget.open ? "0" : "1"));

  host.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => { viewFilter = b.dataset.view; renderScene(host, campaign); ctx.refresh?.(); }));
  host.querySelectorAll("[data-more]").forEach((b) => b.addEventListener("click", () => { const id = b.dataset.more; expanded.has(id) ? expanded.delete(id) : expanded.add(id); renderScene(host, campaign); }));
  if (narr) {
    host.querySelectorAll("[data-tag]").forEach((b) => b.addEventListener("click", () => { const [id, tag] = b.dataset.tag.split(":"); const cur = scenesOf(ctx.campaign()); b.classList.toggle("on"); commit(cur.map((s) => s.id === id ? { ...s, tags: s.tags.includes(tag) ? s.tags.filter((x) => x !== tag) : [...s.tags, tag] } : s), `Cenário atualizado: ${describe(cur.find((s) => s.id === id) || {})}`); }));
    host.querySelectorAll("[data-name]").forEach((input) => input.addEventListener("change", () => { const cur = scenesOf(ctx.campaign()); commit(cur.map((s) => s.id === input.dataset.name ? { ...s, name: input.value.trim() } : s)); }));
    host.querySelectorAll("[data-unassign]").forEach((b) => b.addEventListener("click", () => moveCharacters([b.dataset.unassign], scenesOf(ctx.campaign())[0].id)));
    host.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
      const sc = scenes.find((x) => x.id === b.dataset.pick);
      if (picker && picker.sceneId === sc.id) { picker = null; }
      else picker = { sceneId: sc.id, q: "", sel: new Set(chars.filter((c) => sceneOf(campaign, c.id).id === sc.id).map((c) => c.id)) };
      renderScene(host, campaign);
    }));
    if (picker) { const sc = scenes.find((x) => x.id === picker.sceneId); if (sc) bindPicker(host, campaign, sc); }
    host.querySelectorAll("[data-delete]").forEach((b) => b.addEventListener("click", () => { const cur = scenesOf(ctx.campaign()); const removed = cur.find((s) => s.id === b.dataset.delete); if (!removed) return; if (viewFilter === removed.id) viewFilter = ""; commit(cur.filter((s) => s.id !== removed.id), `A cena <b>${esc(sceneLabel(removed))}</b> foi removida; as fichas voltaram para a cena geral.`); }));
    const create = host.querySelector("[data-create]");
    if (create) create.addEventListener("click", () => { const cur = scenesOf(ctx.campaign()); commit([...cur, cleanScene({ name: `Cena ${cur.length + 1}` })], `Nova cena criada.`); });
  }
  host.querySelector("[data-amb]").addEventListener("change", (e) => { localStorage.setItem("rl_ambient_off", e.target.checked ? "0" : "1"); ctx.refresh?.(); });
}
export function applyAmbient(campaign){ /* Os efeitos agora são aplicados dentro das fichas, nunca sobre textos globais. */ }
export function sceneVisual(campaign, charId){
  const s = sceneOf(campaign, charId), cls = s.tags.filter((t) => ["chuva", "tempestade", "noite", "sol", "sombra"].includes(t));
  return ambientOn() && cls.length ? cls.map((t) => `scene-${t}`).join(" ") : "";
}
