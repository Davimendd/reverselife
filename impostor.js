// Impostor (Percy Jackson). O segredo fica em campaigns/{id}/impostor/{fichaId}:
// só narradores e o dono da ficha conseguem ler. Depois de revelado, ficha.impostor é público.
import { getDb, getFirestoreFns } from "./firebase-core.js";
import { showAlert, showConfirm } from "./dialogs.js";
import { applyPacket, rollDice } from "./percy-engine.js";
import * as NRG from "./percy-energy.js";
import { maxDamageOf } from "./rules.js";

const COOLDOWN = 30 * 60000;
const ACTS = {
  golpe: { n: "🗡️ Golpe nas sombras", d: "2d6 de dano, sem autor.", c: 10, target: 1 },
  sabotar: { n: "🔧 Sabotagem", d: "-10 de durabilidade na armadura ou escudo equipado.", c: 12, target: 1 },
  sussurro: { n: "🌀 Sussurros", d: "Drena 30 de Energia Divina.", c: 10, target: 1 },
  alibi: { n: "🎭 Álibi", d: "Finge ser vítima: golpe, sabotagem ou sussurros em você.", c: 8 }
};
// histórico (todos leem) e aviso na ficha da vítima; o álibi usa as mesmas frases
const OMENS = {
  golpe: { ico: "🗡️", t: "Golpe nas sombras", log: ["Uma lâmina sem dono brilhou na escuridão e encontrou %n.", "As tochas do acampamento tremeram. Quando a luz voltou, %n estava ferido.", "Ninguém ouviu passos, mas algo saiu das sombras e atacou %n."],
    you: "Algo saiu da escuridão e rasgou sua pele. Quando você se virou, não havia ninguém." },
  sabotar: { ico: "⛓️", t: "Sabotagem", log: ["Na calada da noite, mãos invisíveis afrouxaram as fivelas de %n.", "O bronze de %n amanheceu trincado. Ferrugem não age tão depressa.", "Alguém mexeu no equipamento de %n e apagou os próprios rastros."],
    you: "Seu equipamento está trincado, com correias cortadas. Alguém esteve perto demais enquanto você não olhava." },
  sussurro: { ico: "👁️", t: "Sussurros", log: ["Uma voz sem boca chamou %n pelo nome, e sua chama divina vacilou.", "%n parou de repente, pálido, ouvindo algo que mais ninguém ouvia.", "O vento trouxe sussurros até %n e levou embora parte de sua força."],
    you: "Uma voz sussurrou coisas que só você deveria saber. Sua energia divina se esvaiu com ela." }
};
const secrets = new Map(), offs = new Map(), draft = { t: "", r: 25 };
let C, fs, db, key = "", bar, busy = false;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cid = () => C.campaign().id;
const ref = (id) => fs.doc(db, "campaigns", cid(), "impostor", id);
const byId = (id) => C.characters().find((c) => c.id === id);
const mutate = (c, fn) => C.api.mutateCharacter(cid(), c.id, fn);
const dead = (c) => (c.damage || 0) >= maxDamageOf(c);

export function initImpostor(c){ C = c; }
export function stopImpostor(){
  offs.forEach((off) => off()); offs.clear(); secrets.clear(); key = ""; bar?.remove(); bar = null;
}
export const impostorTab = (ch) => secrets.has(ch.id) && (C.isNarrator() || C.isMine(ch));

export async function syncImpostor(anchor){
  const camp = C.campaign();
  if (!camp || !C.isPercy(camp)) return stopImpostor();
  db = await getDb(); if (!db) return;
  fs = await getFirestoreFns();
  if (C.campaign()?.id !== camp.id) return;
  const narr = C.isNarrator(), k = `${camp.id}:${narr}`;
  if (k !== key) { stopImpostor(); key = k; }
  const changed = () => { renderBar(); C.refresh(); };
  const fail = (e) => console.warn("Impostor:", e.code || e);
  if (narr && !offs.has("*")) offs.set("*", fs.onSnapshot(fs.collection(db, "campaigns", cid(), "impostor"), (s) => {
    secrets.clear(); s.docs.forEach((d) => secrets.set(d.id, d.data())); changed();
  }, fail));
  if (!narr) C.characters().filter((c) => C.isMine(c) && !offs.has(c.id)).forEach((c) => offs.set(c.id, fs.onSnapshot(ref(c.id), (s) => {
    const had = secrets.has(c.id);
    s.exists() ? secrets.set(c.id, s.data()) : secrets.delete(c.id);
    if (had || s.exists()) changed();
  }, fail)));
  if (narr && !bar) { bar = document.createElement("div"); bar.className = "imp-bar"; anchor.before(bar); renderBar(); }
  C.characters().forEach(revealScreen);
}

function renderBar(){
  if (!bar) return;
  const id = [...secrets.keys()][0], ch = id && byId(id);
  bar.innerHTML = `<span>${ch ? `Impostor: <b>${esc(ch.fullName)}</b>${ch.impostor ? " (revelado)" : " (em segredo)"}` : "Nenhum impostor sorteado."}</span>
    <button class="btn-mini" data-i="draw">${id ? "Sortear de novo" : "Sortear impostor"}</button>${id ? `<button class="btn-mini" data-i="clear">Cancelar impostor</button>` : ""}`;
  bar.querySelectorAll("button").forEach((b) => b.onclick = () => draw(b.dataset.i === "draw"));
}

async function draw(pickNew){
  if (!await showConfirm(pickNew ? "Sortear um impostor entre todas as fichas? O anterior perde os poderes." : "Cancelar o impostor atual?")) return;
  try {
    for (const id of secrets.keys()) await fs.deleteDoc(ref(id));
    for (const c of C.characters().filter((c) => c.impostor)) await mutate(c, () => ({ impostor: null }));
    const all = C.characters();
    if (!pickNew || !all.length) return;
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % all.length;
    await fs.setDoc(ref(all[n].id), { corruption: 0, marks: [], cds: {}, pacts: [] });
  } catch (e) { showAlert(`Não foi possível sortear. Confira se o novo firestore.rules foi publicado. (${esc(e.code || e.message)})`); }
}

export function impostorPane(ch){
  const s = secrets.get(ch.id); if (!s) return "";
  const mine = C.isMine(ch), narr = C.isNarrator(), shown = !!ch.impostor;
  const others = C.characters().filter((c) => c.id !== ch.id);
  const opts = others.filter((c) => !dead(c)).map((c) => `<option value="${c.id}">${esc(c.fullName)}</option>`).join("");
  const pacts = (s.pacts || []).map((p, i) => `<li>${esc(p.t)} <small>+${p.r}${p.done ? " · cumprido" : ""}</small>${narr && !p.done && !shown ? ` <button class="btn-mini" data-imp="done" data-n="${i}">cumprido</button> <button class="btn-mini" data-imp="drop" data-n="${i}">remover</button>` : ""}</li>`).join("");
  const marked = (s.marks || []).map((id) => esc(byId(id)?.fullName || "?")).join(", ");
  return `<section class="sheet-section imp">
    <b>${shown ? "🩸 Impostor revelado" : "🤫 Você é o impostor"}</b>
    <div class="imp-meter"><i style="width:${s.corruption}%"></i></div><small>Corrupção ${s.corruption}/100</small>
    ${shown ? "" : `${mine ? `<select data-imp-target>${opts}</select>
    <label>Álibi: fingir <select data-imp-alibi>${Object.entries(OMENS).map(([k, o]) => `<option value="${k}">${o.t}</option>`).join("")}</select></label>
    ${Object.entries(ACTS).map(([id, a]) => { const left = (s.cds?.[id] || 0) - Date.now(); return `<button class="imp-act" data-imp="${id}" ${left > 0 || dead(ch) ? "disabled" : ""}><b>${a.n}</b><small>${a.d} +${a.c}${left > 0 ? ` · recarga ${Math.ceil(left / 60000)} min` : ""}</small></button>`; }).join("")}` : ""}
    <div><b>Marcas da presa</b><br>${marked ? `${marked} <small>(+2d8 após a revelação)</small>` : mine ? `<small>Escolha 3 fichas. Não dá para trocar.</small>${others.map((c) => `<label><input type="checkbox" data-mark value="${c.id}"> ${esc(c.fullName)}</label>`).join("")}<button class="btn-mini" data-imp="mark">marcar</button>` : "ainda não escolhidas"}</div>`}
    <div><b>Pactos sombrios</b><ul>${pacts || "<li><small>nenhum pacto</small></li>"}</ul>
    ${narr && !shown ? `<input data-pact-t maxlength="200" placeholder="missão secreta" value="${esc(draft.t)}"><input data-pact-r type="number" min="5" max="100" value="${draft.r}"><button class="btn-mini" data-imp="pact">enviar pacto</button>` : ""}</div>
    ${mine && !shown && !dead(ch) ? `<button class="imp-reveal" data-imp="reveal">Revelar-se</button>` : ""}
  </section>`;
}

async function act(card, ch, id, n){
  const s = secrets.get(ch.id), save = (p) => fs.updateDoc(ref(ch.id), p);
  const q = (x) => card.querySelector(x);
  if (id === "done" || id === "drop") {
    const p = s.pacts[n];
    return save(id === "drop" ? { pacts: s.pacts.filter((_, i) => i !== n) }
      : { pacts: s.pacts.map((x, i) => i === n ? { ...x, done: true } : x), corruption: Math.min(100, s.corruption + p.r) });
  }
  if (id === "pact") {
    const t = draft.t.trim(); if (!t) return;
    await save({ pacts: [...(s.pacts || []), { t, r: Math.max(5, Math.min(100, Number(draft.r) || 25)) }] });
    draft.t = ""; return C.refresh();
  }
  if (id === "mark") {
    const m = [...card.querySelectorAll("[data-mark]:checked")].map((e) => e.value);
    const need = Math.min(3, C.characters().length - 1);
    if (m.length !== need) return showAlert(`Escolha exatamente ${need}.`);
    return save({ marks: m });
  }
  if (id === "reveal") {
    if (!await showConfirm(`Revelar-se com ${s.corruption} de Corrupção? Todos verão e não dá para voltar.`)) return;
    return mutate(ch, () => ({ impostor: { c: s.corruption, marks: s.marks || [], at: Date.now(), betrayed: false } }));
  }
  const a = ACTS[id], fake = id === "alibi", target = a.target ? byId(q("[data-imp-target]")?.value) : ch;
  const kind = fake ? q("[data-imp-alibi]").value : id, o = OMENS[kind];
  if (!target || !o || (s.cds?.[id] || 0) > Date.now()) return;
  let ok = true;
  await mutate(target, (d) => {
    ok = true;
    const omens = [...(d.omens || []), { id: `${Date.now()}${Math.random().toString(36).slice(2, 6)}`, k: kind, at: Date.now() }].slice(-10);
    if (kind === "sussurro") return { energy: NRG.spendEnergy(d, fake ? 10 : 30), omens };
    if (kind === "sabotar") {
      const it = (d.items || []).find((i) => i.def && i.def.equipped && !i.def.broken);
      if (!it) { ok = false; return null; }
      const hp = Math.max(0, it.def.hp - (fake ? 5 : 10));
      return { omens, items: d.items.map((i) => i === it ? { ...i, def: { ...i.def, hp, broken: !hp, equipped: !!hp } } : i) };
    }
    const r = applyPacket({ ...d, id: target.id }, { dmg: rollDice(fake ? "1d6" : "2d6").total, heal: 0, fx: [], used: [], src: "sombras" });
    return { ...r.patch, omens };
  });
  if (!ok) return showAlert("Essa ficha não tem armadura nem escudo equipado.");
  const line = o.log[Math.floor(Math.random() * o.log.length)];
  C.log(o.ico, line.replace("%n", `<b>${esc(target.fullName)}</b>`));
  await save({ corruption: Math.min(100, s.corruption + a.c), [`cds.${id}`]: Date.now() + COOLDOWN });
}

// avisos na aba Resumo: só o dono da ficha e os narradores veem
export function omensHtml(ch){
  if (!(C.isMine(ch) || C.isNarrator())) return "";
  return (ch.omens || []).slice().reverse().map((m) => { const o = OMENS[m.k]; return o ? `<div class="imp-omen" role="status">
    <span aria-hidden="true">${o.ico}</span><div><b>${o.t}</b><p>${o.you}</p><small>${new Date(m.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></div>
    <button type="button" data-omen="${esc(m.id)}" aria-label="Remover aviso">✕</button></div>` : ""; }).join("");
}

export function bindImpostor(card, ch){
  const t = card.querySelector("[data-pact-t]"), r = card.querySelector("[data-pact-r]");
  if (t) t.oninput = () => { draft.t = t.value; };
  if (r) r.oninput = () => { draft.r = r.value; };
  card.querySelectorAll("[data-omen]").forEach((b) => b.onclick = () => mutate(ch, (d) => ({ omens: (d.omens || []).filter((m) => m.id !== b.dataset.omen) }))
    .catch((e) => showAlert(`Não foi possível remover: ${esc(e.code || e.message)}`)));
  card.querySelectorAll("[data-imp]").forEach((b) => b.onclick = async () => {
    if (busy) return; busy = true;
    try { await act(card, byId(ch.id) || ch, b.dataset.imp, Number(b.dataset.n)); }
    catch (e) { showAlert(`A ação falhou: ${esc(e.code || e.message)}`); }
    finally { busy = false; }
  });
}

function revealScreen(ch){
  const at = ch.impostor?.at, k = `rl-imp-${ch.id}-${at}`;
  if (!at || Date.now() - at > 600000) return;
  try { if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); } catch { return; }
  const el = document.createElement("div");
  el.className = "imp-screen";
  el.setAttribute("role", "alert");
  el.innerHTML = `<div>${ch.photo ? `<img src="${esc(ch.photo)}" alt="">` : ""}<h2>${esc(ch.fullName)}</h2><p>era o impostor.</p><small>toque para fechar</small></div>`;
  el.onclick = () => el.remove();
  document.body.append(el);
  setTimeout(() => el.remove(), 8000);
}
