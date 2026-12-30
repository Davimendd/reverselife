// Impostor (Percy Jackson). O segredo fica em campaigns/{id}/impostor/{fichaId}:
// só narradores e o dono da ficha conseguem ler. Depois de revelado, ficha.impostor é público.
import { getDb, getFirestoreFns, getAuthInstance } from "../base/firebase-core.js";
import { showAlert, showConfirm } from "../base/dialogs.js";
import { applyPacket, rollDice, makeFx } from "./percy-engine.js";
import * as NRG from "./percy-energy.js";
import { maxDamageOf, impStats, BLEED_TICKS, BLEED_TICK_DAMAGE } from "../base/rules.js";

const COOLDOWN = 30 * 60000, DECAY = 3 * 3600000, DECAY_PTS = 10;
// a humanidade cobra: -10 de Corrupção a cada 3 h (calculado na hora, sem precisar do site aberto)
const periods = (s, now = Date.now()) => Math.floor(Math.max(0, now - (s.decayAt || now)) / DECAY);
const corr = (s) => Math.max(0, (s.corruption || 0) - DECAY_PTS * periods(s));
// ao ganhar Corrupção, consolida as quedas sem perder o tempo já contado
const gain = (s, pts) => {
  const now = Date.now(), k = corr(s);
  return { corruption: Math.min(100, k + pts), decayAt: k && s.decayAt ? s.decayAt + periods(s, now) * DECAY : now };
};
const ACTS = {
  golpe: { n: "🗡️ Golpe nas sombras", d: "4d8 de dano sem autor, pode sangrar e deixa -2 Agilidade por 30 min.", c: 4, target: 1 },
  sabotar: { n: "🔧 Sabotagem", d: "-25 de durabilidade na armadura e no escudo equipados e -3 defesa por 5 rodadas.", c: 5, target: 1 },
  sussurro: { n: "🌀 Sussurros", d: "Drena 60 de Energia Divina e deixa -3 Intelecto e -2 ataque por 5 rodadas.", c: 4, target: 1 },
  veneno: { n: "🐍 Veneno na taça", d: "2d6 que ignora armadura e mais 33 em 1 h, piorando a cada 10 min (ou por rodada). -2 Força e dano recebido ×1,25.", c: 6, target: 1 },
  alibi: { n: "🎭 Álibi", d: "Finge ser vítima: golpe, sabotagem, sussurros ou veneno em você.", c: 2 }
};
// efeito que fica na vítima (o álibi deixa o mesmo, para convencer)
const SCARS = {
  golpe: { l: "Ferida das sombras (-2 Agilidade)", m: { agilidade: -2 }, min: 30, bad: 1 },
  sabotar: { l: "Fivelas cortadas (-3 defesa)", m: { defesa: -3 }, min: 30, bad: 1 },
  sussurro: { l: "Mente assombrada (-3 Intelecto, -2 ataque)", m: { intelecto: -3, ataque: -2 }, min: 30, bad: 1 },
  veneno: { l: "Veneno nas veias (-2 Força, dano recebido ×1,25)", m: { forca: -2 }, vuln: 1.25, min: 60, bad: 1, burn: { d: 3, g: 1, every: 600, poison: true } }
};
// histórico (todos leem) e aviso na ficha da vítima; o álibi usa as mesmas frases
const OMENS = {
  golpe: { ico: "🗡️", t: "Golpe nas sombras", log: ["Uma lâmina sem dono brilhou na escuridão e encontrou %n.", "As tochas do acampamento tremeram. Quando a luz voltou, %n estava ferido.", "Ninguém ouviu passos, mas algo saiu das sombras e atacou %n.", "O chão bebeu o sangue de %n antes que alguém percebesse o corte.", "Um grito curto ecoou na floresta. %n voltou sozinho, sangrando e sem saber explicar.", "Algo que usa um rosto conhecido cravou as garras em %n.", "A névoa se fechou ao redor de %n. Quando abriu, havia sangue.", "%n sentiu uma respiração na nuca. Depois, a dor.", "Alguém sorriu no escuro enquanto %n caía de joelhos."],
    you: "Algo saiu da escuridão e rasgou sua pele. Quando você se virou, não havia ninguém." },
  sabotar: { ico: "⛓️", t: "Sabotagem", log: ["Na calada da noite, mãos invisíveis afrouxaram as fivelas de %n.", "O bronze de %n amanheceu trincado. Ferrugem não age tão depressa.", "Alguém mexeu no equipamento de %n e apagou os próprios rastros.", "Algo raspou metal a noite inteira. Era o equipamento de %n.", "Um rebite sumiu, depois outro. Quem tocou nas coisas de %n conhece o acampamento bem demais.", "%n encontrou marcas de unhas no próprio equipamento.", "Enquanto %n dormia, alguém ficou parado ao lado da cama. Trabalhando.", "A proteção de %n rachou sozinha. Ou alguém quer que pareça assim.", "Há uma digital estranha na fivela partida de %n. Ela já está sumindo."],
    you: "Seu equipamento está trincado, com correias cortadas. Alguém esteve perto demais enquanto você não olhava." },
  sussurro: { ico: "👁️", t: "Sussurros", log: ["Uma voz sem boca chamou %n pelo nome, e sua chama divina vacilou.", "%n parou de repente, pálido, ouvindo algo que mais ninguém ouvia.", "O vento trouxe sussurros até %n e levou embora parte de sua força.", "A voz de um amigo chamou %n da floresta. O amigo estava dormindo.", "%n ouviu o próprio nome vindo de dentro da parede.", "Algo contou um segredo a %n. O rosto dele perdeu a cor.", "As velas apagaram uma a uma enquanto %n escutava o que não devia.", "%n jura que alguém cochichou: “eu sei onde você dorme”.", "Por um instante, a sombra de %n se moveu antes dele. E falou."],
    you: "Uma voz sussurrou coisas que só você deveria saber. Sua energia divina se esvaiu com ela." },
  veneno: { ico: "🐍", t: "Veneno na taça", log: ["O néctar de %n tinha um gosto amargo demais.", "%n ergueu a taça no jantar. Minutos depois, as mãos não paravam de tremer.", "Alguém passou pela mesa de %n antes de todos chegarem. A taça já esperava.", "As veias de %n escureceram sob a pele, e ninguém viu quem serviu a bebida.", "%n tossiu sangue perto da fogueira. A conversa morreu na mesma hora.", "Um cheiro de flores mortas saiu do cantil de %n, tarde demais.", "A ambrosia de %n foi trocada por algo que apenas se parece com ela.", "%n caiu de joelhos com a garganta em brasa. A taça rolou vazia pelo chão.", "Uma serpente não faria melhor: o veneno já corre no sangue de %n."],
    you: "Um gosto metálico sobe pela sua garganta. Havia algo na sua taça, e agora corre em suas veias. Procure um antídoto: os nomes aparecem junto do efeito na sua ficha." }
};
const secrets = new Map(), offs = new Map(), draft = { t: "", r: 10, target: "", alibi: "golpe", marks: new Set(), h: 0, m: 0 };
let C, fs, db, key = "", bar, busy = false, timer = 0;
const HIDDEN_HOUR = "O impostor programou essa ação em um horário desconhecido.";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cid = () => C.campaign().id;
const ref = (id) => fs.doc(db, "campaigns", cid(), "impostor", id);
const byId = (id) => C.characters().find((c) => c.id === id);
const mutate = (c, fn) => C.api.mutateCharacter(cid(), c.id, fn);
const dead = (c) => (c.damage || 0) >= maxDamageOf(c);

export function initImpostor(c){ C = c; }
export function stopImpostor(){
  clearInterval(timer); timer = 0;
  offs.forEach((off) => off()); offs.clear(); secrets.clear(); key = ""; bar?.remove(); bar = null;
  document.querySelector(".imp-draw")?.remove();
}
export const impostorTab = (ch) => secrets.has(ch.id) && (C.isNarrator() || C.isMine(ch));

export async function syncImpostor(anchor){
  const camp = C.campaign();
  if (!camp || !C.isPercy(camp)) return stopImpostor();
  db = await getDb(); if (!db) return;
  const uid = (await getAuthInstance())?.currentUser?.uid || "";
  if (C.campaign()?.id !== camp.id) return;
  drawScreen(C.campaign().impostorDraw, uid);
  fs = await getFirestoreFns();
  if (C.campaign()?.id !== camp.id) return;
  const narr = C.isNarrator(), k = `${camp.id}:${narr}`;
  if (k !== key) { stopImpostor(); key = k; }
  const changed = () => { renderBar(); C.refresh(); };
  const fail = (e) => console.warn("Impostor:", e.code || e);
  if (narr && !offs.has("*")) offs.set("*", fs.onSnapshot(fs.collection(db, "campaigns", cid(), "impostor"), (s) => {
    secrets.clear(); s.docs.forEach((d) => secrets.set(d.id, d.data())); s.docs.forEach(startClock); changed();
  }, fail));
  if (!narr) C.characters().filter((c) => C.isMine(c) && !offs.has(c.id)).forEach((c) => offs.set(c.id, fs.onSnapshot(ref(c.id), (s) => {
    const had = secrets.has(c.id);
    s.exists() ? secrets.set(c.id, s.data()) : secrets.delete(c.id);
    if (s.exists()) startClock(s);
    if (had || s.exists()) changed();
  }, fail)));
  if (narr && !bar) { bar = document.createElement("div"); bar.className = "imp-bar"; anchor.before(bar); renderBar(); }
  C.characters().forEach(revealScreen);
  if (!timer) timer = setInterval(runQueue, 5000);
}

// impostores sorteados antes desta versão começam a contar agora
const startClock = (d) => { if (!d.data().decayAt) fs.updateDoc(ref(d.id), { decayAt: Date.now() }).catch(() => {}); };

// brasas subindo pela tela
const embers = (n = 36) => `<div class="imp-embers" aria-hidden="true">${Array.from({ length: n }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;animation-delay:-${(Math.random() * 6).toFixed(1)}s;animation-duration:${(3 + Math.random() * 4).toFixed(1)}s;--x:${Math.round(Math.random() * 120 - 60)}px"></i>`).join("")}</div>`;

function remorse(target, self){
  const el = document.createElement("div");
  el.className = "imp-screen imp-remorse";
  el.setAttribute("role", "alertdialog");
  el.innerHTML = `<div><span aria-hidden="true">🕯️</span><h2>Sua mão hesita</h2>
    <p>${self ? "Há algo em você que ainda quer viver." : `Você vê o rosto de <b>${esc(target.fullName)}</b> e se lembra das noites ao redor da mesma fogueira.`}</p>
    <p>Apesar da corrupção, ainda existe uma parte humana em você. O remorso segura a lâmina: você não consegue matar ${self ? "a si mesmo" : "outro semideus"}.</p>
    <button>baixar a lâmina</button></div>`;
  el.querySelector("button").onclick = () => el.remove();
  document.body.append(el);
  el.querySelector("button").focus();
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
    if (!pickNew || !all.length) return await C.api.patchCampaign(cid(), { impostorDraw: null });
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % all.length;
    await fs.setDoc(ref(all[n].id), { corruption: 0, marks: [], cds: {}, pacts: [], decayAt: Date.now() });
    await C.api.patchCampaign(cid(), { impostorDraw: Date.now() });
    C.log("🌑", "<b>Há um impostor entre nós.</b> Alguém neste acampamento não é quem diz ser.");
  } catch (e) { showAlert(`Não foi possível sortear. Confira se o novo firestore.rules foi publicado. (${esc(e.code || e.message)})`); }
}

const face = (c) => (c.photo ? `<img src="${esc(c.photo)}" alt="">` : `<i>${esc((c.fullName || "?")[0])}</i>`);
const STAGES = ["Latente", "Desperto", "Voraz", "Consumado"];

export function impostorPane(ch){
  const s = secrets.get(ch.id); if (!s) return "";
  const mine = C.isMine(ch), narr = C.isNarrator(), shown = !!ch.impostor, k = shown ? ch.impostor.c : corr(s), pw = impStats(k);
  const next = DECAY - (Math.max(0, Date.now() - (s.decayAt || Date.now())) % DECAY);
  const others = C.characters().filter((c) => c.id !== ch.id);
  const pick = (c, type, on, attr) => `<label class="imp-who"><input type="${type}" name="imp-${type}-${ch.id}" value="${c.id}" ${attr} ${on ? "checked" : ""}><span>${face(c)}<small>${esc(c.fullName)}</small></span></label>`;
  const acts = Object.entries(ACTS).map(([id, a]) => {
    const left = (s.cds?.[id] || 0) - Date.now(), [ico, ...name] = a.n.split(" ");
    const queued = (s.queue || []).some((x) => x.id === id);
    return `<div class="imp-card${left > 0 ? " cooling" : ""}"><span class="imp-ico" aria-hidden="true">${ico}</span><b>${name.join(" ")}</b><p>${a.d}</p>
      ${id === "alibi" ? `<select data-imp-alibi aria-label="O que fingir">${Object.entries(OMENS).map(([v, o]) => `<option value="${v}" ${draft.alibi === v ? "selected" : ""}>${o.t}</option>`).join("")}</select>` : ""}
      <button type="button" data-imp="${id}" ${queued || left > 0 || dead(ch) ? "disabled" : ""}>${queued ? "programada" : left > 0 ? `recarga: ${Math.ceil(left / 60000)} min` : `agir (+${a.c})`}</button></div>`;
  }).join("");
  const pacts = (s.pacts || []).map((p, i) => `<li class="${p.done ? "done" : ""}"><span>${esc(p.t)}</span><em>${p.done ? "cumprido" : `+${p.r}`}</em>${narr && !p.done && !shown ? `<button class="btn-mini" data-imp="done" data-n="${i}">cumprido</button><button class="btn-mini" data-imp="drop" data-n="${i}">remover</button>` : ""}</li>`).join("");
  const marked = (s.marks || []).map(byId).filter(Boolean);
  const when = (at) => new Date(at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const queue = (s.queue || []).map((x) => `<li><span>${ACTS[x.id].n}${x.id === "alibi" ? ` (${OMENS[x.kind].t})` : ` em ${esc(byId(x.target)?.fullName || "?")}`}</span><em>${when(x.at)}</em>${mine ? `<button class="btn-mini" data-imp="cancel" data-n="${x.at}">cancelar</button>` : ""}</li>`).join("");
  const delay = `<div class="imp-new imp-delay"><span>⏱️ Agir daqui a</span><label><input type="number" data-imp-h min="0" max="24" value="${draft.h}"> h</label><label><input type="number" data-imp-m min="0" max="59" value="${draft.m}"> min</label><small>0 h 0 min = agora. A ação programada roda quando você ou o narrador estiver com a campanha aberta.</small></div>`;
  return `<section class="sheet-section imp">
    <header class="imp-head"><span aria-hidden="true">🎭</span><div><h3>${shown ? "A máscara caiu" : "Você é o impostor"}</h3><p>${shown ? "Todos sabem o que você é." : "Ninguém além do narrador sabe. Mantenha assim."}</p></div></header>
    <div class="imp-gauge"><div><b>Corrupção</b><span>${STAGES[Math.min(3, Math.floor(k / 33.4))]}, ${k}/100</span></div>
      <div class="imp-meter"><i style="width:${k}%"></i></div>
      <small>${shown ? "Seus bônus" : "Ao se revelar"}: vida +${Math.round((pw.pct - 1) * 100)}%, poderes ×${pw.pct.toFixed(2).replace(".", ",")}, redução de ${pw.dr} por golpe, soco ${pw.punch}, marcas +${pw.marks}.</small></div>
    ${shown ? "" : `<p class="imp-human">🕯️ <b>Lute contra sua humanidade.</b> A Corrupção cai ${DECAY_PTS} a cada 3 horas.${k ? ` Próxima queda em ${Math.floor(next / 3600000)} h ${Math.floor(next / 60000) % 60} min.` : ""}</p>`}
    ${shown ? "" : `${mine ? `<h4>Escolha a vítima</h4><div class="imp-row">${others.filter((c) => !dead(c)).map((c) => pick(c, "radio", draft.target === c.id, "data-imp-target")).join("")}</div>
      ${delay}<div class="imp-grid">${acts}</div>` : ""}
      ${queue ? `<h4>Ações programadas</h4><ul class="imp-pacts">${queue}</ul>` : ""}
      ${s.report ? `<p class="imp-human">📜 ${esc(s.report)}</p>` : ""}
      <h4>Marcas da presa</h4>
      ${marked.length ? `<div class="imp-row">${marked.map((c) => `<span class="imp-who marked"><span>${face(c)}<small>${esc(c.fullName)}</small></span></span>`).join("")}</div>`
        : mine ? `<small>Escolha 3 (+${pw.marks} de dano após a revelação, cresce com a Corrupção). Não dá para trocar.</small><div class="imp-row">${others.map((c) => pick(c, "checkbox", draft.marks.has(c.id), "data-mark")).join("")}</div><button class="btn-mini" data-imp="mark">selar as marcas</button>` : "<small>ainda não escolhidas</small>"}`}
    <h4>Pactos sombrios</h4><ul class="imp-pacts">${pacts || "<li><span>Nenhum pacto por enquanto.</span></li>"}</ul>
    ${narr && !shown ? `<div class="imp-new"><input data-pact-t maxlength="200" placeholder="missão secreta" value="${esc(draft.t)}"><input data-pact-r type="number" min="5" max="100" value="${draft.r}" aria-label="Corrupção do pacto"><button class="btn-mini" data-imp="pact">enviar pacto</button></div>` : ""}
    ${mine && !shown && !dead(ch) ? `<button class="imp-reveal" data-imp="reveal">Revelar-se</button>` : ""}
  </section>`;
}

async function act(card, ch, id, n){
  const s = secrets.get(ch.id), save = (p) => fs.updateDoc(ref(ch.id), p);
  const q = (x) => card.querySelector(x);
  if (id === "done" || id === "drop") {
    const p = s.pacts[n];
    return save(id === "drop" ? { pacts: s.pacts.filter((_, i) => i !== n) }
      : { pacts: s.pacts.map((x, i) => i === n ? { ...x, done: true } : x), ...gain(s, p.r) });
  }
  if (id === "pact") {
    const t = draft.t.trim(); if (!t) return;
    await save({ pacts: [...(s.pacts || []), { t, r: Math.max(5, Math.min(100, Number(draft.r) || 10)) }] });
    draft.t = ""; return C.refresh();
  }
  if (id === "mark") {
    const m = [...card.querySelectorAll("[data-mark]:checked")].map((e) => e.value);
    const need = Math.min(3, C.characters().length - 1);
    if (m.length !== need) return showAlert(`Escolha exatamente ${need}.`);
    return save({ marks: m });
  }
  if (id === "reveal") {
    if (!await showConfirm(`Revelar-se com ${corr(s)} de Corrupção? Todos verão, as ações programadas são canceladas e não dá para voltar.`)) return;
    await save({ queue: [] });
    return mutate(ch, () => ({ impostor: { c: corr(s), marks: s.marks || [], at: Date.now(), betrayed: false } }));
  }
  if (id === "cancel") {
    const item = (s.queue || []).find((x) => x.at === n); if (!item) return;
    return save({ queue: s.queue.filter((x) => x.at !== n), [`cds.${item.id}`]: 0 });
  }
  const a = ACTS[id], target = a.target ? byId(q("[data-imp-target]:checked")?.value) : ch;
  const kind = id === "alibi" ? q("[data-imp-alibi]").value : id;
  if (!target) return showAlert("Escolha a vítima primeiro.");
  if (!OMENS[kind] || (s.cds?.[id] || 0) > Date.now() || (s.queue || []).some((x) => x.id === id)) return;
  const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const wait = Math.min(1440, num(draft.h, 24) * 60 + num(draft.m, 59));
  if (wait) {
    await save({ queue: [...(s.queue || []), { id, kind, target: target.id, at: Date.now() + wait * 60000 }], report: "", [`cds.${id}`]: Date.now() + COOLDOWN });
    draft.h = 0; draft.m = 0;
    return C.refresh();
  }
  const res = await perform(ch, id, kind, target, false);
  if (res === "spared") return remorse(target, target.id === ch.id);
  if (res === "noarmor") return showAlert("Essa ficha não tem armadura nem escudo equipado.");
  await save({ ...gain(s, a.c), report: "", [`cds.${id}`]: Date.now() + COOLDOWN });
}

// aplica a ação na vítima e escreve o histórico; devolve "ok", "spared", "noarmor" ou "gone"
async function perform(ch, id, kind, target, planned){
  const fake = id === "alibi", o = OMENS[kind];
  let res = "gone";
  await mutate(target, (d) => {
    res = "ok";
    const omens = [...(d.omens || []), { id: `${Date.now()}${Math.random().toString(36).slice(2, 6)}`, k: kind, at: Date.now(), ...(planned ? { p: 1 } : {}) }].slice(-10);
    // no álibi o veneno não cresce (3 por tique)
    const scar = makeFx(fake && kind === "veneno" ? { ...SCARS.veneno, burn: { ...SCARS.veneno.burn, g: 0 } } : SCARS[kind], "sombras");
    const hit = (dmg, extra = {}) => applyPacket({ ...d, id: target.id }, { dmg, heal: 0, fx: [scar], used: [], src: "sombras", ...extra });
    if (kind === "sussurro") return { ...hit(0).patch, energy: NRG.spendEnergy(d, fake ? 20 : 60), omens };
    if (kind === "sabotar") {
      const worn = (i) => i.def && i.def.equipped && !i.def.broken;
      if (!(d.items || []).some(worn)) { res = "noarmor"; return null; }
      const items = d.items.map((i) => {
        if (!worn(i)) return i;
        const hp = Math.max(0, i.def.hp - (fake ? 10 : 25));
        return { ...i, def: { ...i.def, hp, broken: !hp, equipped: !!hp } };
      });
      return { ...hit(0).patch, omens, items };
    }
    const r = kind === "veneno" ? hit(rollDice(fake ? "1d6" : "2d6").total, { pierce: true })
      : hit(rollDice(fake ? "2d6" : "4d8").total, { bleed: fake ? 25 : 60 });
    // a parte humana não deixa o golpe matar, nem na hora nem pelo sangramento que ele abrir
    if ((r.patch.damage ?? d.damage ?? 0) >= maxDamageOf(d)) { res = "spared"; return null; }
    if (r.after + BLEED_TICKS * BLEED_TICK_DAMAGE >= r.max) delete r.patch.bleeding;
    return { ...r.patch, omens };
  });
  if (res === "ok") {
    const line = o.log[Math.floor(Math.random() * o.log.length)].replace("%n", `<b>${esc(target.fullName)}</b>`);
    C.log(o.ico, planned ? `${line} <i>${HIDDEN_HOUR}</i>` : line);
  }
  return res;
}

// ações programadas: quem pode ler o segredo (dono da ficha ou narrador) executa na hora marcada.
// A transação retira o item da fila antes de agir, para duas abas não repetirem a ação.
async function runQueue(){
  if (busy || !fs || !C.campaign() || !C.characters().length) return;
  for (const [id, s] of secrets) {
    const ch = byId(id), item = (s.queue || []).find((x) => x.at <= Date.now());
    if (!item || !ch || !(C.isNarrator() || C.isMine(ch))) continue;
    busy = true;
    const edit = (fn) => fs.runTransaction(db, async (tx) => {
      const snap = await tx.get(ref(id)); if (!snap.exists()) return false;
      const patch = fn(snap.data()); if (!patch) return false;
      tx.update(ref(id), patch); return true;
    });
    try {
      const mineNow = await edit((d) => (d.queue || []).some((x) => x.at === item.at) ? { queue: d.queue.filter((x) => x.at !== item.at) } : null);
      if (mineNow && !ch.impostor) {
        const target = byId(item.target);
        const res = dead(ch) || !target ? "gone" : await perform(ch, item.id, item.kind, target, true)
          .catch(async (e) => { await edit((d) => ({ queue: [...(d.queue || []), item] })); throw e; });
        const why = { spared: "sua parte humana não deixou o golpe matar.", noarmor: "a vítima não tinha armadura nem escudo equipado.", gone: "não era mais possível agir." }[res];
        await edit((d) => why ? { report: `${ACTS[item.id].n} programado não aconteceu: ${why}` } : gain(d, ACTS[item.id].c));
      }
    } catch (e) { console.warn("Impostor (ação programada):", e.code || e); }
    finally { busy = false; }
  }
}

// avisos na aba Resumo: só o dono da ficha e os narradores veem
export function omensHtml(ch){
  if (!(C.isMine(ch) || C.isNarrator())) return "";
  return (ch.omens || []).slice().reverse().map((m) => { const o = OMENS[m.k]; return o ? `<div class="imp-omen" role="status">
    <span aria-hidden="true">${o.ico}</span><div><b>${o.t}</b><p>${o.you}</p>${m.p ? `<p>${HIDDEN_HOUR}</p>` : ""}<small>${new Date(m.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></div>
    <button type="button" data-omen="${esc(m.id)}" aria-label="Remover aviso">✕</button></div>` : ""; }).join("");
}

export function bindImpostor(card, ch){
  const t = card.querySelector("[data-pact-t]"), r = card.querySelector("[data-pact-r]");
  card.querySelectorAll("[data-imp-target]").forEach((e) => e.onchange = () => { draft.target = e.value; });
  card.querySelectorAll("[data-mark]").forEach((e) => e.onchange = () => { e.checked ? draft.marks.add(e.value) : draft.marks.delete(e.value); });
  const al = card.querySelector("[data-imp-alibi]");
  if (al) al.onchange = () => { draft.alibi = al.value; };
  const dh = card.querySelector("[data-imp-h]"), dm = card.querySelector("[data-imp-m]");
  if (dh) dh.oninput = () => { draft.h = dh.value; };
  if (dm) dm.oninput = () => { draft.m = dm.value; };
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
  el.className = "imp-screen imp-unmask";
  el.setAttribute("role", "alert");
  const img = ch.photo ? `<img src="${esc(ch.photo)}" alt="">` : `<i>${esc((ch.fullName || "?")[0])}</i>`;
  el.innerHTML = `${embers(50)}<div class="imp-flash"></div><div class="imp-stage">
    <div class="imp-portrait"><span class="imp-wave"></span><span class="imp-wave"></span>
      <div class="imp-face">${img}<div class="imp-half l">${img}</div><div class="imp-half r">${img}</div></div><span class="imp-slash"></span></div>
    <h2>${esc(ch.fullName)}</h2><p class="imp-was">era o impostor.</p><small>toque para fechar</small></div>`;
  el.onclick = () => el.remove();
  document.body.append(el);
  setTimeout(() => el.remove(), 11000);
}

// cerimônia do sorteio: toda conta que entrar na campanha vê uma vez; o destino só aparece para quem tocar
function drawScreen(at, uid){
  const list = C.characters(), k = `rl-imp-draw-${uid}-${cid()}-${at}`;
  if (!at || !list.length || document.querySelector(`.imp-draw[data-k="${k}"]`)) return;
  try { if (localStorage.getItem(k)) return; } catch {}
  document.querySelector(".imp-screen")?.remove();
  const el = document.createElement("div");
  el.className = "imp-screen imp-draw"; el.dataset.k = k;
  el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Sorteio do impostor");
  const size = Math.max(34, Math.min(64, Math.floor(620 / list.length)));
  el.innerHTML = `${embers()}<div class="imp-stage"><p class="imp-omin">As Parcas estão tecendo o destino…</p>
    <div class="imp-loom" style="--s:${size}px"><b class="imp-thread" aria-hidden="true"></b><em aria-hidden="true">👁️</em>
      ${list.map((c, i) => `<span class="imp-tarot" style="--a:${i * 360 / list.length}deg;--i:${i}"><span><span>${face(c)}</span><span aria-hidden="true">🎭</span></span></span>`).join("")}</div>
    <p class="imp-name" aria-hidden="true"></p>
    <div class="imp-end" hidden><div class="imp-mask" aria-hidden="true">🎭</div><h2>Há um impostor entre nós</h2><p>Olhe bem para quem está ao seu lado.</p>
    <button data-fate>ver meu destino</button> <button data-close>fechar</button></div></div>`;
  document.body.append(el);
  const q = (x) => el.querySelector(x), cards = [...el.querySelectorAll(".imp-tarot")], loom = q(".imp-loom");
  const seen = () => { try { localStorage.setItem(k, "1"); } catch {} };
  const end = () => { if (!el.isConnected) return; loom.remove(); q(".imp-omin").remove(); q(".imp-name").remove(); q(".imp-end").hidden = false; el.classList.add("struck"); seen(); };
  // o fio gira sempre no mesmo sentido, cada vez mais devagar
  let step = 0, last = 0, angle = 0;
  const spin = () => {
    if (!el.isConnected) return;
    const jump = 1 + Math.floor(Math.random() * Math.max(1, cards.length - 1));
    cards[last].classList.remove("on");
    last = (last + jump) % cards.length; angle += (jump % cards.length || cards.length) * 360 / cards.length;
    cards[last].classList.add("on");
    q(".imp-thread").style.transform = `rotate(${angle}deg)`;
    q(".imp-name").textContent = list[last].fullName || "?";
    if (++step < 24) return setTimeout(spin, 90 + step * step * 0.8);
    // suspense: o fio se rompe e todas as cartas viram máscaras, sem entregar ninguém
    setTimeout(() => { cards[last].classList.remove("on"); loom.classList.add("cut"); q(".imp-name").textContent = "O fio foi cortado."; setTimeout(end, 2200); }, 1000);
  };
  matchMedia("(prefers-reduced-motion: reduce)").matches ? end() : setTimeout(spin, 900);
  q("[data-close]").onclick = () => el.remove();
  q("[data-fate]").onclick = (e) => {
    const me = [...secrets.keys()].map(byId).find((c) => c && C.isMine(c));
    e.target.replaceWith(Object.assign(document.createElement("p"), { className: "imp-fate", textContent: me ? `É você. ${me.fullName} é o impostor. Não conte a ninguém.`
      : C.isNarrator() ? "Você narra esta história. O nome está no painel acima das fichas." : "Você não foi escolhido. Por enquanto, confie em ninguém." }));
  };
}
