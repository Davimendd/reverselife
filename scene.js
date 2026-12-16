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
  if (Array.isArray(campaign.scenes) && campaign.scenes.length) return campaign.scenes.map(cleanScene);
  // Campanhas existentes mantêm o cenário antigo como cena geral.
  return [cleanScene({ id: "default", name: campaign.scene?.name || "Cena geral", tags: campaign.scene?.tags || [], characterIds: [] })];
}
export function sceneOf(campaign, charId){
  const scenes = scenesOf(campaign);
  return (charId && scenes.find((s) => s.characterIds.includes(charId))) || scenes[0] || cleanScene();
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
function cardOptions(scenes, selected){ return scenes.map((s) => `<option value="${esc(s.id)}" ${selected === s.id ? "selected" : ""}>${esc(s.name || "Cena sem nome")}</option>`).join(""); }
export function renderScene(host, campaign){
  if (!host) return;
  if (!campaign || !isPercy(campaign)){ host.hidden = true; host.innerHTML = ""; return; }
  const narr = ctx.isNarrator(), scenes = scenesOf(campaign), chars = ctx.characters?.() || [];
  let draftScenes = scenes;
  host.hidden = false;
  const current = scenes[0];
  const cardMapping = chars.map((c) => `<label class="scene-assignee"><span>${esc(c.fullName || c.name || "Ficha")}</span><select data-assign="${esc(c.id)}">${cardOptions(scenes, sceneOf(campaign, c.id).id)}</select></label>`).join("");
  host.innerHTML = `<div class="scene-head"><span class="scene-title">🎬 Cenários da campanha</span><span class="scene-hint">Cada ficha usa as condições da cena atribuída.</span></div>
    <div class="scene-list">${scenes.map((s) => `<article class="scene-editor" data-scene="${esc(s.id)}"><div class="scene-editor-head"><span class="scene-index">📍 CENA</span><input class="scene-name" data-name="${esc(s.id)}" maxlength="60" placeholder="Nome do lugar" value="${esc(s.name)}">${narr && scenes.length > 1 ? `<button class="btn-mini scene-delete" data-delete="${esc(s.id)}">Excluir</button>` : ""}</div>
    ${narr ? `<div class="scene-tags">${SCENE_TAGS.map((t) => `<button type="button" class="scene-tag ${s.tags.includes(t.id) ? "on" : ""}" data-tag="${esc(s.id)}:${t.id}" aria-pressed="${s.tags.includes(t.id)}"><span>${t.ico}</span>${t.label}</button>`).join("")}</div>` : `<div class="scene-tags readonly">${SCENE_TAGS.filter((t) => s.tags.includes(t.id)).map((t) => `<span class="scene-tag on"><span>${t.ico}</span>${t.label}</span>`).join("") || `<em class="scene-hint">Sem condições especiais</em>`}</div>`}
    </article>`).join("")}</div>
    ${narr ? `<div class="scene-assignments"><div class="scene-assign-title">👥 Fichas em cada cena</div>${cardMapping || `<span class="scene-hint">Nenhuma ficha na campanha ainda.</span>`}</div>
    <div class="scene-foot"><button type="button" class="btn-mini" data-create>＋ Criar cena</button><label class="scene-amb"><input type="checkbox" data-amb ${ambientOn() ? "checked" : ""}> efeitos visuais de fundo</label></div>` : `<div class="scene-foot"><label class="scene-amb"><input type="checkbox" data-amb ${ambientOn() ? "checked" : ""}> efeitos visuais de fundo</label></div>`}`;
  const commit = (next) => { draftScenes = next; const live = ctx.campaign(); if (live) live.scenes = next; clearTimeout(saveTimer); saveTimer = setTimeout(async () => {
    try { await ctx.api.patchCampaign(campaign.id, { scenes: next }); ctx.log("🎬", `Cenários atualizados: ${next.map(describe).join("; ")}.`); ctx.refresh?.(); }
    catch (e) { console.error("cenários:", e); }
  }, 180); };
  if (narr) {
    host.querySelectorAll("[data-tag]").forEach((b) => b.addEventListener("click", () => { const [id, tag] = b.dataset.tag.split(":"); const next = draftScenes.map((s) => s.id === id ? { ...s, tags: s.tags.includes(tag) ? s.tags.filter((x) => x !== tag) : [...s.tags, tag] } : s); b.classList.toggle("on"); commit(next); }));
    host.querySelectorAll("[data-name]").forEach((input) => input.addEventListener("change", () => commit(draftScenes.map((s) => s.id === input.dataset.name ? { ...s, name: input.value.trim() } : s))));
    host.querySelectorAll("[data-assign]").forEach((sel) => sel.addEventListener("change", () => { const next = draftScenes.map((s) => ({ ...s, characterIds: s.characterIds.filter((id) => id !== sel.dataset.assign) })); const target = next.find((s) => s.id === sel.value); if (target) target.characterIds.push(sel.dataset.assign); commit(next); }));
    host.querySelectorAll("[data-delete]").forEach((b) => b.addEventListener("click", () => { const next = draftScenes.filter((s) => s.id !== b.dataset.delete); const removed = draftScenes.find((s) => s.id === b.dataset.delete); if (removed) next[0].characterIds.push(...removed.characterIds); commit(next); }));
    host.querySelector("[data-create]").addEventListener("click", () => commit([...draftScenes, cleanScene({ name: `Cena ${draftScenes.length + 1}` })]));
  }
  host.querySelector("[data-amb]").addEventListener("change", (e) => { localStorage.setItem("rl_ambient_off", e.target.checked ? "0" : "1"); ctx.refresh?.(); });
  host.querySelectorAll(".scene-editor").forEach((el, i) => el.style.setProperty("--scene-accent", ["#e8b957", "#64b4e8", "#ba82e8", "#72c995"][i % 4]));
}
export function applyAmbient(campaign){ /* Os efeitos agora são aplicados dentro das fichas, nunca sobre textos globais. */ }
export function sceneVisual(campaign, charId){
  const s = sceneOf(campaign, charId), cls = s.tags.filter((t) => ["chuva", "tempestade", "noite", "sol", "sombra"].includes(t));
  return ambientOn() && cls.length ? cls.map((t) => `scene-${t}`).join(" ") : "";
}
