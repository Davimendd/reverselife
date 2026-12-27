// Campeonatos do acampamento. Escolhas secretas, reveladas juntas pelo narrador.
import { getDb, getFirestoreFns, getAuthInstance } from "../base/firebase-core.js";
import { attrValue } from "../base/rules.js";
import { GOD_BY_ID } from "../percy/olympus-data.js";
import { showAlert, showConfirm } from "../base/dialogs.js";
import { PERKS, perkText } from "./champ-perks.js";
import { rankHtml } from "./champ-rank.js";
import { applyDraft, canPick, canDrop, size } from "./champ-draft.js";
import { helpHtml } from "./champ-help.js";
import { HONORS, honorMedal, honorBonusText, medalBonusText, prizeFor, CTF_WIN_DRACHMAS } from "./champ-medals.js";
import { honorsHtml, honorsSplash, currentHonors } from "./champ-honors.js";
import { sceneHtml, MAT_ATTR, attrLabel } from "./champ-scene.js";
import { advanceStageScores, competitionPoints, adjustCompetitionScore } from "./champ-score.js";

const ZONES = ["Base Vermelha", "Bosque Vermelho", "Riacho", "Bosque Azul", "Base Azul"];
const CHATS = ["Floresta 1", "Floresta 2", "Praia", "Floresta 3", "Floresta 4"];
const ROLES = { atk: "Atacante", gua: "Guardião", bat: "Batedor", est: "Estrategista", cur: "Curandeiro" };
const TEAM = { r: "Ares", a: "Atena" }, foe = (t) => (t === "r" ? "a" : "r"), home = (t) => (t === "r" ? 0 : 4);
const NAMES = { ctf: "Caça Bandeiras", prova: "Prova dos Campeões", chale: "Desafio dos Chalés" };
const STAGES = { ctf: ["Partida"], prova: ["Tiro ao Alvo", "Obstáculos", "Duelo"], chale: ["Enigma do Oráculo", "Artefato Perdido", "Travessia Impossível"] };

const MAT = { tabua: "Tábua", corda: "Corda", escudo: "Escudo" };
const SPOTS = ["A1","A2","A3","B1","B2","B3","C1","C2","C3"];
let helpOpen = false, seenWin = "", seenStart = "";
let ctx, db, fs, uid, camp = null, subs = [], choices = {}, busy = false;
const C = () => camp?.champ, key = (c) => `${c.id}:${c.stage}:${c.round}`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const chars = () => ctx.characters(), who = (id) => chars().find((x) => x.id === id);
const nm = (id) => esc(who(id)?.fullName || "?");
const d20 = () => 1 + Math.floor(Math.random() * 20);
const save = (patch) => ctx.api.patchCampaign(camp.id, patch);

export async function renderChamp(host, campaign, context){
  ctx = context;
  db ||= await getDb(); fs ||= await getFirestoreFns(); uid = (await getAuthInstance())?.currentUser?.uid;
  const sig = `${campaign.id}|${ctx.isNarrator()}|${chars().filter((c) => c.creatorUid === uid).map((c) => c.id)}`;
  camp = campaign;
  if (host.dataset.sig !== sig) {
    host.dataset.sig = sig; subs.forEach((u) => u()); choices = {};
    const col = fs.collection(db, "campaigns", camp.id, "champChoices"), fail = (e) => console.error("campeonato:", e);
    subs = ctx.isNarrator()
      ? [fs.onSnapshot(col, (s) => { choices = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); draw(host); }, fail)]
      : chars().filter((c) => c.creatorUid === uid).map((c) => fs.onSnapshot(fs.doc(col, c.id), (d) => { choices[c.id] = d.data(); draw(host); }, fail));
    host.onclick = (e) => { const b = e.target.closest("[data-ch]"); if (b) act(host, b); };
  }
  draw(host);
}

const opt = (v, t) => `<option value="${v}">${t}</option>`;
const help = (type) => helpHtml(type, helpOpen);
const powers = (id) => GOD_BY_ID[who(id)?.percy?.god]?.powers || [];
function extras(c, id){
  const used = c.p[id].used || [], pw = powers(id).map((p, i) => [p.name || p.l || p.n || `Poder ${i + 1}`, i]).filter(([n]) => !used.includes(n));
  const it = used.includes("item") ? [] : who(id)?.items || [];
  return `<select data-f="pw">${opt("", "sem poder")}${pw.map(([n, i]) => opt(i, "✨ " + esc(n))).join("")}</select><select data-f="it">${opt("", "sem item")}${it.map((x) => opt(esc(x.name), "🎒 " + esc(x.name))).join("")}</select>`;
}
function perkHint(id, pw, it){
  const p = pw !== "" && pw != null ? powers(id)[+pw] : null, item = it ? (who(id)?.items || []).find((x) => x.name === it) : null;
  return [p && perkText(p.id), item && (perkText(item.key) || "Este item dá só o +2.")].filter(Boolean).join(" ");
}
function cheer(c, id){
  return `<div class="cp-form" data-id="${id}"><b>${nm(id)}</b> na torcida<select data-f="t">${Object.keys(c.p).map((x) => opt(x, nm(x))).join("")}</select><input type="hidden" data-f="a" value="cheer"><button data-ch="send">${choices[id]?.k === key(c) ? "Trocar torcida" : "Torcer"}</button></div>`;
}
const visible = (c, p) => {
  if (ctx.isNarrator()) return true;
  const mine = Object.entries(c.p).filter(([id]) => who(id)?.creatorUid === uid).map(([, m]) => m);
  return !mine.length || mine.some((m) => m.team === p.team || Math.abs(m.pos - p.pos) <= (m.role === "bat" ? 2 : 1));
};
const ICON = { adv: "👣", back: "↩️", atk: "⚔️", guard: "🛡️", grab: "🚩", trap: "🕸️", heal: "🌿", help: "🤝", 10: "🎯", 15: "🏹", 18: "🦅", tabua: "🪵", corda: "🪢", escudo: "🛡️" };
const face = (id) => who(id)?.photoUrl ? `<img src="${esc(who(id).photoUrl)}" alt="">` : `<i>${esc((who(id)?.fullName || "?")[0])}</i>`;
// troca a lista de ações por botões grandes, mais fáceis de tocar
const HINT = { adv: "Anda 1 zona rumo à base inimiga", back: "Anda 1 zona rumo à sua base", atk: "Força contra a Agilidade de um inimigo na sua zona", guard: "Ataca um inimigo que esteja ou entre na sua zona", grab: "Pega a bandeira inimiga (Agilidade 15) ou devolve a sua", trap: "Deixa uma armadilha escondida nesta zona", heal: "Recupera um aliado ferido (Carisma 10)", help: "Dá bônus a um aliado na sua zona" };
function goal(c, id){
  const p = c.p[id], enemy = c.flag[foe(p.team)], mine = c.flag[p.team];
  if (enemy.by === id) return "Você está com a bandeira! Recue até a sua base para vencer.";
  if (mine.by) return `Alerta: ${nm(mine.by)} está levando a sua bandeira. Ataque ou proteja o caminho.`;
  if (mine.pos !== home(p.team)) return "Sua bandeira está caída. Vá até ela e use “Pegar ou devolver”.";
  if (enemy.by) return `${nm(enemy.by)} está com a bandeira inimiga. Proteja quem a carrega.`;
  if (p.pos === enemy.pos) return "A bandeira inimiga está aqui. Use “Pegar ou devolver”.";
  return `A bandeira inimiga está a ${Math.abs(enemy.pos - p.pos)} zona(s) de você.`;
}
const KIND = [[/\(\+\d+\)|decifrou|encontrou/, "heal", "⭐"], [/errou|quebrou|hesitou|sem material/, "miss", "💨"], [/🏆|🚩|bandeira/, "flag", "🚩"], [/armadilha/i, "trap", "🕸️"], [/acertou|caiu|enfermaria/, "hit", "💥"], [/desviou|não |perdeu/, "miss", "💨"], [/recuperou|apoiou/, "heal", "🌿"], [/✨|🎒/, "power", "✨"], [/avançou|recuou/, "move", "👣"]];
function results(c){
  return `<h4>${c.round > 1 ? `O que aconteceu na rodada ${c.round - 1}` : "Antes de começar"}</h4><ol class="cp-log">${(c.log || []).map((l) => { const [, k, i] = KIND.find(([r]) => r.test(l)) || [0, "", "📯"]; return `<li class="${k}"><i>${i}</i><div>${l}</div></li>`; }).join("")}</ol>`;
}
const STAGE_HINT = {
  "prova0": { 10: "Fácil: vale 5 pontos", 15: "Médio: vale 10 pontos", 18: "Difícil: vale 13 pontos" },
  "prova1": { 10: "Precisa de 10: vale 6 pontos", 15: "Precisa de 15: vale 12 pontos" },
  "chale2": { tabua: "Montar a passarela: Intelecto", corda: "Balançar sobre o vão: Vigor", escudo: "Guiar o grupo: Carisma" },
};
const hint = (v) => { const c = C(); return c.type === "ctf" ? HINT[v] : STAGE_HINT[c.type + c.stage]?.[v]; };
const GOAL = {
  prova: ["Escolha a distância do seu tiro. Vale o teste de Agilidade.", "Escolha a rota. A arriscada vale o dobro, mas é mais difícil.", "Escolha quem desafiar. Derrube o fôlego dele para marcar mais."],
  chale: ["Leia a charada do narrador e envie sua resposta em segredo.", "Escolha um quadrado do mapa. As pistas aparecem nos resultados.", "Escolha um material. Cada sucesso leva o grupo mais perto da outra margem."],
};
const scene = (c) => sceneHtml(c, { face, nm, mine: (id) => who(id)?.creatorUid === uid, spots: SPOTS, mat: MAT });
function scoreControls(c){
  return `<details class="cp-score-controls"><summary>Ajustar pontos dos participantes</summary><p>Adicione ou retire pontos da competição. A redução usa primeiro os pontos da etapa e depois os anteriores.</p><div>${Object.entries(c.p).filter(([id]) => who(id)).map(([id, p]) => `<div class="cp-score-row" data-score-id="${esc(id)}"><span><b>${nm(id)}</b><small>Etapa: ${p.pts || 0} · Total: ${competitionPoints(p)}</small></span><input type="number" min="1" step="1" value="1" aria-label="Quantidade de pontos para ${nm(id)}"><button data-ch="score-minus" aria-label="Diminuir pontos de ${nm(id)}">−</button><button data-ch="score-plus" aria-label="Aumentar pontos de ${nm(id)}">+</button></div>`).join("")}</div></details>`;
}
const draft = {};
const sentAct = (c, id) => choices[id]?.k === key(c) && choices[id].a !== "team";
function restore(host){
  host.querySelectorAll(".cp-form").forEach((box) => {
    const id = box.dataset.id, k = key(C()), sent = sentAct(C(), id) ? choices[id] : {};
    box.querySelectorAll("[data-f]").forEach((el) => {
      const v = draft[k + id + el.dataset.f] ?? sent[el.dataset.f];
      if (v == null || el.type === "hidden") return;
      if (el.type === "radio") el.checked = el.value === String(v); else el.value = v;
    });
  });
}
function tiles(host){
  host.querySelectorAll('select[data-f="a"]').forEach((sel) => {
    const box = document.createElement("div"); box.className = "cp-tiles"; box.setAttribute("role", "radiogroup");
    const name = "a-" + sel.closest("[data-id]").dataset.id;
    box.innerHTML = [...sel.options].map((o, i) => `<label><input type="radio" data-f="a" name="${name}" value="${o.value}" ${i ? "" : "checked"}><span><b>${ICON[o.value] || "📍"}</b>${esc(o.text)}${hint(o.value) ? `<small>${hint(o.value)}</small>` : ""}</span></label>`).join("");
    sel.replaceWith(box);
  });
}
function fanfare(){
  try {
    const a = new AudioContext();
    [392, 523, 659, 784].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.18; o.type = "sawtooth"; o.frequency.value = f; g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.4); });
    setTimeout(() => a.close(), 1500);
  } catch {}
}
function cue(c){
  if (!c?.on) return;
  if (seenStart !== c.id) { seenStart = c.id; fanfare(); }
  if (!c.win || seenWin === c.id) return;
  seenWin = c.id; fanfare();
  const el = document.createElement("div");
  el.className = `cp-splash ${c.win}`; el.setAttribute("role", "status");
  el.innerHTML = `<div><i>⚑</i><b>Vitória de ${TEAM[c.win]}</b><span>a bandeira é nossa</span></div>`;
  el.onclick = () => el.remove(); document.body.append(el); setTimeout(() => el.remove(), 4000);
}
function form(c, id){
  const p = c.p[id], sent = sentAct(c, id);
  if (p.down) return `<p><b>${nm(id)}</b> está na enfermaria nesta rodada.</p>`;
  const others = Object.keys(c.p).filter((x) => x !== id && (c.type !== "ctf" || c.p[x].pos === p.pos));
  let f = "";
  if (c.type === "ctf") f = `<select data-f="a">${opt("adv", "Avançar")}${opt("back", "Recuar")}${opt("atk", "Atacar")}${opt("guard", "Proteger a zona")}${opt("grab", "Pegar ou devolver bandeira")}${opt("trap", "Armar armadilha")}${opt("heal", "Cuidar de um aliado")}${opt("help", "Apoiar um aliado")}</select><select data-f="t">${opt("", "Em quem? (atacar ou apoiar)")}${others.map((x) => opt(x, (c.p[x].team === p.team ? "aliado: " : "inimigo: ") + nm(x))).join("")}</select>`;
  else if (c.type === "prova") f = c.stage === 0 ? `<select data-f="a">${opt(10, "Alvo perto (10)")}${opt(15, "Alvo médio (15)")}${opt(18, "Alvo longe (18)")}</select>`
    : c.stage === 1 ? `<select data-f="a">${opt(10, "Rota segura (10)")}${opt(15, "Rota arriscada (15)")}</select>`
    : (p.duels || 0) >= 2 ? "<small>Você já fez seus 2 duelos.</small>" : `<select data-f="t">${others.filter((x) => !c.p[x].down).map((x) => opt(x, "Desafiar " + nm(x))).join("")}</select>`;
  else f = c.stage === 0 ? `<input data-f="t" maxlength="120" placeholder="Sua resposta ao enigma">`
    : c.stage === 1 ? `<select data-f="a">${SPOTS.map((x) => opt(x, "Procurar em " + x)).join("")}</select>`
    : `<select data-f="a">${Object.entries(MAT).map(([k, n]) => opt(k, `${n} (restam ${c.mat[k]})`)).join("")}</select>`;
  return `<div class="cp-form" data-id="${id}"><b>${nm(id)}</b>${c.type === "ctf" ? `<small>${TEAM[p.team]}, ${ROLES[p.role]}, ${ZONES[p.pos]}, fôlego ${p.hp}</small><p class="cp-goal">${goal(c, id)}</p>` : ""}${f}${extras(c, id)}<p class="cp-perk" aria-live="polite"></p><button data-ch="send">${sent ? "Trocar escolha" : "Enviar em segredo"}</button>${sent ? "<small>Escolha guardada.</small>" : ""}</div>`;
}

// escolha de time antes da partida: cada um grava a sua, o narrador publica para todos
const teamOf = (c, id) => (!c.cap && choices[id]?.k === key(c) && choices[id].a === "team" && (choices[id].lv || 0) === (c.lv || 0) ? choices[id].t : c.p[id].team);
function lobby(c, narr){
  const ids = Object.keys(c.p), mine = ids.filter((id) => who(id)?.creatorUid === uid);
  const isCap = (id) => c.cap?.r === id || c.cap?.a === id;
  const chip = (id) => `<span class="cp-chip">${face(id)}${nm(id)}${isCap(id) ? " 👑" : ""}</span>`;
  const side = (t) => { const l = ids.filter((id) => teamOf(c, id) === t); return `<section class="cp-side ${t}"><i>${t === "r" ? "⚔️" : "🦉"}</i><h4>${TEAM[t]}</h4><small>${l.length} semideus(es)</small>${l.map(chip).join("") || "<em>Ninguém ainda</em>"}</section>`; };
  const free = ids.filter((id) => !teamOf(c, id));
  return `<div class="cp-title ctf"><h4>Escolha o seu lado</h4><span>${NAMES.ctf}</span><b>Preparação</b></div><div class="cp-versus">${side("r")}<b>VS</b>${side("a")}</div>`
    + (c.cap ? mine.filter(isCap).map((id) => draftPanel(c, id, free)).join("") + `<p class="cp-free">Os representantes (👑) montam as equipes. A diferença entre os lados é de no máximo 1.</p>`
      : mine.map((id) => `<div class="cp-pick" data-id="${id}"><b>${nm(id)}, por quem você luta?</b>${["r", "a"].map((t) => `<button class="${t}" data-ch="team" data-v="${t}" aria-pressed="${teamOf(c, id) === t}">${TEAM[t]}</button>`).join("")}</div>`).join(""))
    + (narr ? capSetup(c, ids) : "")
    + (free.length ? `<p class="cp-free">Ainda sem time: ${free.map(nm).join(", ")}</p>` : "")
    + (narr ? `<div class="cp-narr"><button class="go" data-ch="begin">Começar partida</button><button data-ch="cancel">Cancelar</button></div><small>Quem ficar sem time vai para o lado com menos gente.</small>` : "<p>Aguarde o narrador começar a partida.</p>");
}

function draftPanel(c, cap, free){
  const t = c.cap.r === cap ? "r" : "a", squad = Object.keys(c.p).filter((id) => c.p[id].team === t && id !== cap);
  const btn = (id, drop, ok) => `<button data-ch="${drop ? "drop" : "recruit"}" data-v="${id}" ${ok ? "" : "disabled"}>${drop ? "Dispensar" : "Recrutar"} ${nm(id)}</button>`;
  return `<div class="cp-form cp-draft ${t}" data-id="${cap}"><b>Sua equipe de ${TEAM[t]}</b><small>${size(c.p, "r")} de Ares, ${size(c.p, "a")} de Atena</small>${free.length ? (canPick(c.p, t) ? "" : "<p>Agora é a vez do outro representante.</p>") : "<p>Não há mais ninguém sem time.</p>"}<div>${free.map((id) => btn(id, false, canPick(c.p, t))).join("")}${squad.map((id) => btn(id, true, canDrop(c.p, t))).join("")}</div><small>As escolhas entram quando o narrador está com esta tela aberta.</small></div>`;
}
function capSetup(c, ids){
  const sel = (t) => `<label>Representante de ${TEAM[t]} <select data-cap-${t}>${ids.map((id, i) => `<option value="${id}" ${(c.cap ? c.cap[t] === id : i === (t === "r" ? 0 : 1)) ? "selected" : ""}>${nm(id)}</option>`).join("")}</select></label>`;
  return `<div class="cp-narr">${sel("r")}${sel("a")}<button data-ch="caps">${c.cap ? "Trocar representantes" : "Definir representantes"}</button>${c.cap ? `<button data-ch="nocaps">Voltar à escolha livre</button>` : ""}<small>Definir ou trocar representantes zera as equipes.</small></div>`;
}

function draw(host){
  const c = C(), narr = ctx.isNarrator(), rank = Object.entries(camp.champRank || {}).filter(([id]) => who(id)).map(([id, v]) => ({ id, ...v, sum: (v.ctf || 0) + (v.prova || 0) + (v.chale || 0) })).sort((a, b) => b.sum - a.sum);
  const now = c?.on ? key(c) : "";
  host.dataset.type = c?.on && c.type !== "ctf" ? c.type : "";
  if (host.dataset.k === now && host.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
  host.dataset.k = now;
  let h = `<header class="cp-hero"><h3>Campeonatos do acampamento</h3><p>Glória, dracmas e medalhas para quem se destacar.</p></header>`;
  h += help(c?.on && c.type);
  cue(c);
  if (!c?.on) h += narr ? `<div class="cp-cards">${[["ctf", "🚩", "Duas equipes, uma bandeira em cada lado."], ["prova", "🏛️", "Alvos, obstáculos e duelos, cada um por si."], ["chale", "📜", "Enigma, artefato e travessia em grupo."]].map(([k, i, d]) => `<button class="${k}" data-ch="start" data-v="${k}"><i>${i}</i><b>${NAMES[k]}</b><span>${d}</span></button>`).join("")}</div>` : "<p>Nenhum campeonato em andamento.</p>";
  else if (c.lobby) {
    h += lobby(c, narr);
    const moved = Object.keys(c.p).filter((id) => teamOf(c, id) !== c.p[id].team);
    if (narr && c.cap) { const n = structuredClone(c); if (applyDraft(n, choices)) save({ champ: n }).catch((e) => console.error(e)); }
    else if (narr && moved.length) { const n = structuredClone(c); moved.forEach((id) => { n.p[id].team = teamOf(c, id); }); save({ champ: n }).catch((e) => console.error(e)); }
  }
  else {
    h += `<div class="cp-title ${c.type}"><h4>${STAGES[c.type][c.stage]}</h4><span>${NAMES[c.type]}</span><b>Rodada ${c.round}${c.type === "ctf" ? " de 10" : ""}</b></div>`;
    const steps = c.type === "ctf" ? Array.from({ length: 10 }, (_, i) => [i + 1, c.round - 1]) : STAGES[c.type].map((n) => [n, c.stage]);
    h += `<ol class="cp-steps-bar">${steps.map(([t, now], i) => `<li class="${i < now ? "done" : i === now ? "now" : ""}">${t}</li>`).join("")}</ol>`;
    if (c.type !== "ctf") h += `${scene(c)}<p class="cp-goal">${GOAL[c.type][c.stage]}</p>`;
    if (c.type === "ctf") h += `<div class="cp-map">${ZONES.map((z, i) => `<div class="z${i}"><small>${z}</small><p class="cp-chat">Chat: ${CHATS[i]}</p>${["r", "a"].map((t) => c.flag[t].pos === i && !c.flag[t].by ? `<em class="${t}">⚑</em>` : "").join("")}${Object.entries(c.p).filter(([, p]) => p.pos === i && visible(c, p)).map(([id, p]) => `<span class="${p.team} ${p.down ? "down" : ""} ${who(id)?.creatorUid === uid ? "me" : ""}">${face(id)}${nm(id)}${c.flag[foe(p.team)].by === id ? " ⚑" : ""}${p.down ? " ✚" : ""}</span>`).join("")}</div>`).join("")}</div>`;
    if (c.win) h += `<p class="cp-goal">🏆 Vitória de ${TEAM[c.win]}! Aguarde o narrador encerrar a competição.</p>`;
    else h += chars().filter((x) => x.creatorUid === uid).map((x) => (c.p[x.id] ? form(c, x.id) : cheer(c, x.id))).join("");
    if (narr) {
      const sent = Object.keys(c.p).filter((id) => sentAct(c, id));
      h += `<div class="cp-narr"><div class="cp-ready"><progress max="${Object.keys(c.p).length}" value="${sent.length}"></progress>${sent.length} de ${Object.keys(c.p).length} já escolheram</div>`;
      if (c.type === "chale" && c.stage === 0) h += sent.map((id) => `<label><input type="checkbox" data-ok="${id}"> ${nm(id)}: ${esc(choices[id].t)}</label>`).join("") + "<small>Marque as respostas certas antes de revelar.</small>";
      h += `<button data-ch="reveal">Revelar rodada</button>${c.stage < STAGES[c.type].length - 1 ? `<button data-ch="next">Próxima prova</button>` : ""}<button data-ch="end">Encerrar competição</button></div>`;
      h += scoreControls(c);
    }
    h += results(c);
  }
  const view = { who, nm, face, mine: (id) => who(id)?.creatorUid === uid, medals: (id) => who(id)?.medals || [] };
  h += honorsHtml(camp, rank, view) + rankHtml(rank, view);
  honorsSplash(camp, view);
  if (narr && rank.length && !c?.on) h += `<div class="cp-narr"><small>A premiação entrega dracmas, medalhas de pódio e as honras mostradas acima.</small><button data-ch="award">Fazer a premiação</button></div>`;
  const marked = [...host.querySelectorAll("[data-ok]:checked")].map((x) => x.dataset.ok), picks = ["data-cap-r", "data-cap-a"].map((a) => [a, host.querySelector(`[${a}]`)?.value]);
  const sameRound = host.dataset.marks === now;
  host.dataset.marks = now;
  const scoreOpen = host.querySelector(".cp-score-controls")?.open;
  const amounts = new Map([...host.querySelectorAll("[data-score-id]")].map((row) => [row.dataset.scoreId, row.querySelector("input").value]));
  host.innerHTML = h;
  if (scoreOpen) { const panel = host.querySelector(".cp-score-controls"); if (panel) panel.open = true; }
  host.querySelectorAll("[data-score-id]").forEach((row) => { if (amounts.has(row.dataset.scoreId)) row.querySelector("input").value = amounts.get(row.dataset.scoreId); });
  if (sameRound) host.querySelectorAll("[data-ok]").forEach((x) => { x.checked = marked.includes(x.dataset.ok); });
  picks.forEach(([a, v]) => { const el = host.querySelector(`[${a}]`); if (el && v) el.value = v; });
  tiles(host);
  if (c?.on) restore(host);
  const showPerk = (box) => { const out = box?.querySelector(".cp-perk"); if (out) out.textContent = perkHint(box.dataset.id, box.querySelector('[data-f="pw"]')?.value, box.querySelector('[data-f="it"]')?.value); };
  host.querySelectorAll(".cp-form").forEach(showPerk);
  host.onchange = (e) => { const box = e.target.closest(".cp-form"); showPerk(box); if (box && C()?.on) draft[key(C()) + box.dataset.id + e.target.dataset.f] = e.target.value; };
  host.querySelector(".cp-help").ontoggle = (e) => { helpOpen = e.target.open; };
}

function resolve(c, ok){
  // ficha excluída no meio da competição sai do campeonato (bandeira e armadilhas junto)
  Object.keys(c.p).filter((id) => !who(id)).forEach((id) => delete c.p[id]);
  ["r", "a"].forEach((t) => { const f = c.flag[t]; if (f.by && !c.p[f.by]) f.by = ""; });
  c.traps = (c.traps || []).filter((t) => c.p[t.by]);
  let dice = [];
  const log = [], say = (t) => { log.push(dice.length ? `${t}<small>${dice.join(" · ")}</small>` : t); dice = []; }, ids = Object.keys(c.p), pick = {}; const best = camp.champBest && !("id" in camp.champBest) ? structuredClone(camp.champBest) : {};
  ids.forEach((id) => { if (who(id) && !c.p[id].down && sentAct(c, id)) pick[id] = choices[id]; });
  const boost = {}, perks = {}, shielded = new Set();
  const ctxOf = (id) => (c.type === "ctf" ? pick[id]?.a : c.type[0] + c.stage);
  const perk = (id, fx, where = ctxOf(id)) => (perks[id] || []).reduce((n, k) => n + (k.fx === fx && k.ctx === where ? k.n : 0), 0);
  Object.entries(pick).forEach(([id, ch]) => {
    const p = c.p[id]; p.used ||= []; boost[id] = 0;
    const pw = ch.pw !== "" && ch.pw != null ? powers(id)[+ch.pw] : null;
    if (pw) { const n = pw.name || pw.l || pw.n || `Poder ${+ch.pw + 1}`; boost[id] += +ch.pw >= 2 ? 8 : 4; p.used.push(n); if (PERKS[pw.id]) (perks[id] ||= []).push(PERKS[pw.id]); say(`✨ ${nm(id)} invocou ${esc(n)}.`); }
    if (ch.it) { boost[id] += 2; p.used.push("item"); const k = PERKS[(who(id)?.items || []).find((x) => x.name === ch.it)?.key]; if (k) (perks[id] ||= []).push(k); say(`🎒 ${nm(id)} usou ${esc(ch.it)}.`); }
    const heal = perk(id, "h"); if (heal) p.hp = Math.min(c.type === "ctf" ? 2 : 3, p.hp + heal);
  });
  Object.entries(choices).forEach(([, ch]) => { if (ch.a === "cheer" && ch.k === key(c) && c.p[ch.t]) boost[ch.t] = (boost[ch.t] || 0) + 1; });
  const roll = (id, attr, bonus = 0, def = false) => { const w = def ? "def" : ctxOf(id), die = perk(id, "r", w) ? Math.max(d20(), d20()) : d20();
    const v = die + attrValue(who(id), attr) + bonus + perk(id, "b", w) + (boost[id] || 0); const top = (best[id] ||= {}); if (!(top[attr] >= v)) top[attr] = v;
    dice.push(`${nm(id)}: d20 + bônus = ${v} (${attr === "forca" ? "Força" : attr[0].toUpperCase() + attr.slice(1)})`); return v; };
  const pts = (id, n) => { c.p[id].pts += n; };
  const hurt = (id, from) => {
    const p = c.p[id];
    if (!shielded.has(id) && (perk(id, "s") || perk(id, "s", "def"))) { shielded.add(id); return void say(`🛡️ ${nm(id)} bloqueou o dano.`); }
    p.hp -= 1 + perk(from, "d"); say(`${nm(from)} acertou ${nm(id)}.`);
    if (p.hp > 0) return;
    p.down = 2; p.hp = c.type === "ctf" ? 2 : 3;
    if (c.type === "ctf") { const f = c.flag[foe(p.team)]; if (f.by === id) { f.by = ""; f.pos = p.pos; pts(from, 15); say("A bandeira caiu."); } p.pos = home(p.team); }
    say(`${nm(id)} caiu e vai para a enfermaria.`);
  };
  if (c.type === "ctf") {
    const by = (a) => Object.keys(pick).filter((id) => pick[id].a === a && !c.p[id].down);
    ids.forEach((id) => pts(id, 2));
    by("help").forEach((id) => { const t = pick[id].t; if (c.p[t]?.team === c.p[id].team && c.p[t].pos === c.p[id].pos) { boost[t] = (boost[t] || 0) + (c.p[id].role === "est" ? 5 : 3) + perk(id, "a"); say(`${nm(id)} apoiou ${nm(t)}.`); } });
    by("trap").forEach((id) => { c.traps.push({ z: c.p[id].pos, team: c.p[id].team, by: id }); say(`${nm(id)} preparou algo em segredo.`); });
    by("guard").forEach((id) => say(`${nm(id)} ficou de guarda em ${ZONES[c.p[id].pos]}.`));
    by("heal").forEach((id) => { const me = c.p[id], al = ids.find((x) => x !== id && c.p[x].team === me.team && (c.p[x].down || c.p[x].hp < 2)); if (al && roll(id, "carisma", me.role === "cur" ? 5 : 0) >= 10) { c.p[al].down = 0; c.p[al].hp = 2; pts(id, 10); say(`${nm(id)} recuperou ${nm(al)}.`); } else say(al ? `${nm(id)} não conseguiu cuidar de ${nm(al)}.` : `${nm(id)} não achou aliado ferido.`); });
    const river = (id) => (c.p[id].pos === 2 && who(id)?.percy?.god === "poseidon" ? 3 : 0);
    by("atk").forEach((id) => { const t = pick[id].t, me = c.p[id]; if (!t || me.down || c.p[t]?.team === me.team || c.p[t]?.down || c.p[t].pos !== me.pos) return void say(`${nm(id)} não tinha um alvo ao alcance.`); if (roll(id, "forca", river(id)) > roll(t, "agilidade", (pick[t]?.a === "guard" ? 3 : 0) + river(t), true)) hurt(t, id); else say(`${nm(t)} desviou de ${nm(id)}.`); });
    ["adv", "back"].forEach((a) => by(a).forEach((id) => {
      const p = c.p[id]; p.pos = Math.max(0, Math.min(4, p.pos + (p.team === "r" ? 1 : -1) * (a === "adv" ? 1 : -1) * (1 + perk(id, "z"))));
      say(`${nm(id)} ${a === "adv" ? "avançou" : "recuou"} para ${ZONES[p.pos]}.`);
      const i = c.traps.findIndex((t) => t.z === p.pos && t.team !== p.team);
      if (i >= 0 && !perk(id, "t")) { const t = c.traps.splice(i, 1)[0]; if (roll(id, "intelecto", p.role === "bat" ? 6 : 0) < (c.p[t.by].role === "est" ? 18 : 15)) { pts(t.by, 10); say("Uma armadilha disparou!"); hurt(id, t.by); } else say(`${nm(id)} percebeu uma armadilha.`); }
      const f = c.flag[foe(p.team)]; if (f.by === id) f.pos = p.pos;
    }));
    by("guard").forEach((g) => {
      const G = c.p[g]; if (G.down) return;
      const near = ids.filter((x) => c.p[x].team !== G.team && c.p[x].pos === G.pos && !c.p[x].down);
      const t = near.find((x) => c.flag[G.team].by === x) || near[0];
      if (!t) return void say(`${nm(g)} vigiou, mas nenhum inimigo apareceu.`);
      if (roll(g, "forca", G.role === "gua" ? 3 : 0) > roll(t, "agilidade", 0, true)) hurt(t, g); else say(`${nm(t)} passou pela guarda de ${nm(g)}.`);
    });
    by("grab").forEach((id) => {
      const p = c.p[id], mine = c.flag[p.team], f = c.flag[foe(p.team)];
      if (!mine.by && mine.pos === p.pos && mine.pos !== home(p.team)) { mine.pos = home(p.team); pts(id, 20); say(`${nm(id)} devolveu a bandeira à base.`); }
      else if (!f.by && f.pos === p.pos) { if (roll(id, "agilidade", p.role === "atk" ? 3 : 0) >= 15) { f.by = id; say(`🚩 ${nm(id)} pegou a bandeira de ${TEAM[foe(p.team)]}!`); } else say(`${nm(id)} não conseguiu pegar a bandeira (precisava de 15).`); }
      else say(`${nm(id)} não achou bandeira para pegar aqui.`);
    });
    (Math.random() < 0.5 ? ["r", "a"] : ["a", "r"]).forEach((t) => {
      const f = c.flag[foe(t)];
      c.far[t] = Math.max(c.far[t], Math.abs(f.pos - home(foe(t))));
      if (!c.win && f.by && f.pos === home(t)) { c.win = t; pts(f.by, 50); say(`🏆 A equipe de ${TEAM[t]} capturou a bandeira!`); }
    });
    if (!c.win && c.round >= 10) {
      const sum = (t) => Object.values(c.p).reduce((n, p) => n + (p.team === t ? p.pts : 0), 0);
      c.win = c.far.r !== c.far.a ? (c.far.r > c.far.a ? "r" : "a") : sum("r") !== sum("a") ? (sum("r") > sum("a") ? "r" : "a") : Math.random() < 0.5 ? "r" : "a"; say(`🏆 Tempo esgotado: vitória de ${TEAM[c.win]}.`); }
  } else {
    Object.entries(pick).forEach(([id, ch]) => {
      if (c.type === "prova" && c.stage < 2) {
        const dt = +ch.a, v = roll(id, "agilidade"), hit = v >= dt, n = hit ? (c.stage ? (dt > 10 ? 12 : 6) : dt - 5) : 0;
        pts(id, n); say(`${nm(id)}: ${v} contra ${dt}, ${hit ? `acertou (+${n})` : "errou"}.`);
      } else if (c.type === "prova") {
        const t = ch.t; if (!c.p[t] || c.p[t].down || c.p[id].down || (c.p[id].duels || 0) >= 2) return;
        c.p[id].duels = (c.p[id].duels || 0) + 1;
        if (roll(id, "forca") > roll(t, "agilidade", 0, true)) { const before = c.p[t].hp; hurt(t, id); if (c.p[t].down || c.p[t].hp < before) pts(id, c.p[t].down ? 25 : 8); } else say(`${nm(t)} defendeu o golpe de ${nm(id)}.`);
      } else if (c.stage === 0) {
        if (ok.has(id)) { pts(id, 30); say(`${nm(id)} decifrou o enigma.`); }
      } else if (c.stage === 1) {
        const spot = choices._mapa?.spot; if (c.found) return;
        if (perk(id, "c") && spot) say(`${nm(id)} recebeu uma pista: o artefato está na linha ${spot[0]}.`);
        if (ch.a === spot) { c.found = true; c.foundSpot = spot; pts(id, 40); say(`🏺 ${nm(id)} encontrou o artefato em ${spot}!`); return; }
        (c.out ||= []).push(ch.a);
        if (roll(id, "intelecto") >= 15) say(`${nm(id)} achou uma pista: o artefato ${Math.random() < 0.5 ? `está na linha ${spot[0]}` : `está na coluna ${spot[1]}`}.`);
        else say(`${nm(id)} não achou nada em ${ch.a}.`);
      } else {
        c.mat[ch.a] += perk(id, "q");
        if (!c.mat[ch.a]) return void say(`${nm(id)} ficou sem material.`);
        const v = roll(id, MAT_ATTR[ch.a]);
        if (v >= 12) { pts(id, 10); c.cross += 1 + perk(id, "x"); } else if (v < 8 && !perk(id, "k")) c.mat[ch.a]--;
        say(`${nm(id)} com ${MAT[ch.a].toLowerCase()}: ${v >= 12 ? "avançou" : v < 8 ? "quebrou o material" : "hesitou"}.`);
      }
    });
    if (c.type === "chale" && c.stage === 2) say(`Travessia: ${Math.min(c.cross, ids.length * 2)} de ${ids.length * 2}.`);
  }
  Object.keys(perks).forEach((id) => { const n = perk(id, "p"); if (n && (ctxOf(id) !== "c0" || ok.has(id))) { pts(id, n); say(`${nm(id)} ganhou +${n} pela utilidade escolhida.`); } });
  ids.forEach((id) => { if (c.p[id].down) c.p[id].down--; });
  c.round++; c.log = log.length ? log : ["Nada aconteceu nesta rodada."];
  return best;
}

async function act(host, b){
  if (busy) return; busy = true;
  const cmd = b.dataset.ch, c = C() && structuredClone(C());
  try {
    if (cmd === "team") {
      const id = b.closest("[data-id]").dataset.id, data = { uid, k: key(c), a: "team", t: b.dataset.v, lv: c.lv || 0 };
      await fs.setDoc(fs.doc(db, "campaigns", camp.id, "champChoices", id), data);
      choices[id] = data; draw(host);
    } else if (cmd === "recruit" || cmd === "drop") {
      const id = b.closest("[data-id]").dataset.id, data = { uid, k: key(c), a: "team", t: c.cap.r === id ? "r" : "a", want: b.dataset.v, drop: cmd === "drop", lv: c.lv };
      await fs.setDoc(fs.doc(db, "campaigns", camp.id, "champChoices", id), data);
      choices[id] = data; b.blur(); draw(host);
    } else if (cmd === "send") {
      const box = b.closest(".cp-form"), v = (f) => (box.querySelector(`[data-f="${f}"]:checked`) || box.querySelector(`[data-f="${f}"]`))?.value || "";
      if (C().type === "ctf" && ["atk", "help"].includes(v("a"))) {
        const me = C().p[box.dataset.id], t = C().p[v("t")];
        if (!t || (t.team === me.team) !== (v("a") === "help")) return void showAlert(v("a") === "atk" ? "Escolha um inimigo na sua zona para atacar." : "Escolha um aliado na sua zona para apoiar.");
      }
      await fs.setDoc(fs.doc(db, "campaigns", camp.id, "champChoices", box.dataset.id), { uid, k: key(c), a: v("a"), t: v("t"), pw: v("pw"), it: v("it") });
      document.activeElement?.blur();
    } else if (!ctx.isNarrator()) return;
    else if (cmd === "score-plus" || cmd === "score-minus") {
      if (!c?.on || c.lobby) return;
      const row = b.closest("[data-score-id]"), id = row?.dataset.scoreId, amount = Number(row?.querySelector("input").value);
      if (!c.p[id] || !Number.isSafeInteger(amount) || amount < 1) return void showAlert("Informe uma quantidade inteira maior que zero.");
      if (!adjustCompetitionScore(c.p[id], cmd === "score-plus" ? amount : -amount)) return void showAlert("Não foi possível ajustar essa quantidade de pontos.");
      b.blur();
      await save({ champ: c });
      draw(host);
    } else if (cmd === "start") {
      const type = b.dataset.v, p = {}, roles = Object.keys(ROLES);
      const list = chars().filter((x) => !ctx.isDead(x)).sort(() => Math.random() - 0.5);
      if (list.length < 2) return void showAlert("São necessários pelo menos 2 semideuses.");
      list.forEach((x, i) => { const team = type === "ctf" ? "" : i % 2 ? "a" : "r"; p[x.id] = { team, role: roles[Math.floor(i / 2) % 5], pos: home(team), hp: type === "ctf" ? 2 : 3, down: 0, pts: 0 }; });
      await fs.setDoc(fs.doc(db, "campaigns", camp.id, "champChoices", "_mapa"), { uid, spot: SPOTS[Math.floor(Math.random() * 9)] });
      await save({ champ: { on: true, lobby: type === "ctf", type, id: Date.now(), stage: 0, round: 1, p, traps: [], cross: 0, out: [], found: false, mat: { tabua: 4, corda: 3, escudo: 3 }, win: "", far: { r: 0, a: 0 }, flag: { r: { by: "", pos: 0 }, a: { by: "", pos: 4 } }, log: ["Quíron abre a competição."] } });
      ctx.log("📯", `Quíron anuncia: começou o <b>${NAMES[type]}</b>!`);
    } else if (cmd === "caps" || cmd === "nocaps") {
      const r = host.querySelector("[data-cap-r]").value, a = host.querySelector("[data-cap-a]").value;
      if (cmd === "caps" && r === a) return void showAlert("Escolha um representante diferente para cada time.");
      Object.values(c.p).forEach((m) => { m.team = ""; });
      c.lv = Date.now();
      if (cmd === "caps") { c.cap = { r, a }; c.p[r].team = "r"; c.p[a].team = "a"; } else delete c.cap;
      b.blur();
      await save({ champ: c });
    } else if (cmd === "begin") {
      const ids = Object.keys(c.p), count = { r: 0, a: 0 }, roles = Object.keys(ROLES);
      ids.forEach((id) => { c.p[id].team = teamOf(C(), id); if (c.p[id].team) count[c.p[id].team]++; });
      ids.filter((id) => !c.p[id].team).forEach((id) => { const t = count.r <= count.a ? "r" : "a"; c.p[id].team = t; count[t]++; });
      if (!count.r || !count.a) return void showAlert("Cada time precisa de pelo menos 1 semideus.");
      if (Math.abs(count.r - count.a) > 1) return void showAlert(`Times desequilibrados: ${count.r} de Ares e ${count.a} de Atena. A diferença pode ser de no máximo 1.`);
      const n = { r: 0, a: 0 };
      ids.forEach((id) => { const m = c.p[id]; m.role = roles[n[m.team]++ % roles.length]; m.pos = home(m.team); });
      c.lobby = false;
      await save({ champ: c });
    } else if (cmd === "cancel") {
      await save({ champ: { on: false } });
    } else if (cmd === "reveal") {
      if (c.win) return void showAlert("A partida já tem vencedor. Encerre a competição.");
      const best = resolve(c, new Set([...host.querySelectorAll("[data-ok]:checked")].map((x) => x.dataset.ok)));
      await save({ champ: c, champBest: best });
      c.log.forEach((l) => ctx.log("🏕️", l.replace(/<small>.*<\/small>/, "")));
    } else if (cmd === "next") {
      if (c.stage >= STAGES[c.type].length - 1) return;
      advanceStageScores(c.p);
      c.stage++; c.round = 1; c.log = [`Começa a prova: ${STAGES[c.type][c.stage]}.`];
      await save({ champ: c });
    } else if (cmd === "end") {
      if (!await showConfirm("Encerrar e somar os pontos ao ranking?")) return;
      const rank = structuredClone(camp.champRank || {});
      for (const [id, p] of Object.entries(c.p)) {
        const won = c.type === "ctf" && c.win === p.team;
        (rank[id] ||= {})[c.type] = (rank[id][c.type] || 0) + Math.min(100, competitionPoints(p) + (won ? 25 : 0));
        if (won && who(id)) await ctx.api.patchCharacter(camp.id, id, { drachmas: (who(id).drachmas || 0) + CTF_WIN_DRACHMAS });
      }
      await save({ champ: { on: false }, champRank: rank });
    } else if (cmd === "award") {
      if (!await showConfirm("Entregar dracmas e medalhas e zerar o ranking?")) return;
      const rows = Object.entries(camp.champRank).filter(([id]) => who(id)).map(([id, v]) => [id, Object.values(v).reduce((s, n) => s + n, 0)]).sort((a, b) => b[1] - a[1]);
      const won = currentHonors(camp, who, rows.map(([id, sum]) => ({ id, sum })));
      const places = {};
      rows.forEach(([id, sum], i) => { places[id] = i && sum === rows[i - 1][1] ? places[rows[i - 1][0]] : i + 1; });   // empate divide a colocação
      const ids = new Set([...rows.map(([id]) => id), ...Object.values(won).map((w) => w.id)]);
      for (const id of ids) {
        const ch = who(id); if (!ch) continue;
        const place = places[id], medals = [...(ch.medals || [])], patch = { medals };
        if (place <= 3) medals.push(`${["🥇", "🥈", "🥉"][place - 1]} ${place}º lugar do acampamento`);
        HONORS.filter((h) => won[h.attr]?.id === id).forEach((h) => medals.push(honorMedal(h)));
        if (place) patch.drachmas = (ch.drachmas || 0) + prizeFor(place);
        await ctx.api.patchCharacter(camp.id, id, patch);
      }
      await save({ champRank: {}, champBest: null, champHonors: { at: Date.now(), won } });
      HONORS.filter((h) => won[h.attr]).forEach((h) => ctx.log("🎖️", `Quíron honra <b>${nm(won[h.attr].id)}</b> pela ${h.title}: ${honorBonusText(h)}.`));
      rows.filter(([id]) => places[id] <= 3).forEach(([id]) => ctx.log("🏅", `<b>${nm(id)}</b> ficou em ${places[id]}º lugar: ${medalBonusText(["🥇", "🥈", "🥉"][places[id] - 1])}.`));
    }
  } catch (e) { console.error(e); showAlert("Não foi possível salvar. Confira a conexão e se as novas regras do Firestore foram publicadas."); }
  finally { busy = false; }
}
