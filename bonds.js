// Vínculos (Percy Jackson): 3 por ficha, fúria divina e luto
import * as NRG from "./percy-energy.js";
import { maxDamageOf } from "./rules.js";
import { effAttr } from "./percy-engine.js";
import { playFx } from "./percy-fx.js";
let C, seen = new Set();
const H = 3600000, A = ["forca","agilidade","vigor","carisma","intelecto"];
const all = (n) => Object.fromEntries(A.map((k) => [k, n]));
const T = {
  irmao: { n: "⚔️ Irmão de armas", f: "Vingança", m: { forca: 3 }, d: "+3 Força e +2d8 de dano" },
  amor: { n: "❤️ Amor", f: "Desespero", m: { carisma: 2 }, d: "+2 Carisma, energia cheia e próximo poder em dobro" },
  protegido: { n: "🛡️ Protegido", f: "Nunca mais", m: { vigor: 3 }, d: "+3 Vigor e redução de 2d6 em cada golpe sofrido" },
  mentor: { n: "🦉 Mentor", f: "Legado", m: { intelecto: 3 }, d: "+3 Intelecto e um poder comum do mentor, uma vez" }
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const dead = (c) => (c.damage || 0) >= maxDamageOf(c);
const mutual = (me, o) => (o.bonds || []).some((b) => b.id === me.id && b.ok);
const write = (c, fn) => C.api.mutateCharacter(C.campaign().id, c.id, fn);

const WAIT = 600000;
const bonders = (c) => C.characters().filter((o) => !dead(o) && !(o.bondFired || []).includes(c.id) && (o.bonds || []).some((x) => x.ok && x.id === c.id));
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const sinceOf = (c, list) => Math.min(...list.map((o) => o.bondWait?.[c.id] || Date.now()));

// card de quem caiu e tem alguém ligado a ele
export function waitHtml(c){
  if (!C || !C.isPercy(C.campaign()) || !dead(c)) return "";
  const list = bonders(c); if (!list.length) return "";
  const since = sinceOf(c, list), until = since + WAIT;
  return `<div class="bk-wait" role="status"><b>Aguardando a reanimação do vínculo</b>
    <span class="bk-clock" data-until="${until}">${clock(until - Date.now())}</span>
    ${list.filter((o) => C.isMine(o)).map((o) => o.bondTried?.[c.id] === since ? `<small>${esc(o.fullName)} já tentou.</small>`
      : `<button class="btn-mini" data-bond="revive" data-c="${o.id}" data-i="${c.id}">${esc(o.fullName)}: tentar reanimar</button>`).join("")}</div>`;
}

// quem protege recebe o golpe no lugar, com 40% a menos de dano
export function intercept(attacker, target, packet){
  if (!(packet.dmg > 0) || attacker.id === target.id || target.isMonster) return target;
  const g = C.characters().find((o) => !dead(o) && o.id !== attacker.id && (o.fx || []).some((f) => f.guard === target.id));
  if (!g) return target;
  packet.dmg = Math.ceil(packet.dmg * 0.6);
  packet.used = [`guard-${g.id}`];
  C.log("🛡️", `<b>${esc(g.fullName)}</b> entra na frente de <b>${esc(target.fullName)}</b> e toma o golpe (${packet.dmg} de dano).`);
  return g;
}

async function revive(o, id){
  const c = C.characters().find((x) => x.id === id), list = c && bonders(c);
  if (!c || !dead(c)) return;
  const since = sinceOf(c, list);
  if (Date.now() - since >= WAIT) return;
  let free = false;
  await write(o, (d) => d.bondTried?.[id] === since ? null : (free = true, { bondTried: { ...d.bondTried, [id]: since } }));
  if (!free) return;
  const die = 1 + Math.floor(Math.random() * 20), bonus = effAttr(o, "carisma") + (mutual(o, c) ? 3 : 0);
  const ok = die === 20 || die + bonus >= 15;
  if (ok) await write(c, () => ({ damage: Math.floor(maxDamageOf(c) * 0.99), bleeding: null }));
  C.log(ok ? "💫" : "🥀", `<b>${esc(o.fullName)}</b> tentou reanimar <b>${esc(c.fullName)}</b>: ${die} + ${bonus} = ${die + bonus} (precisa 15). <b>${ok ? "O coração volta a bater!" : "Falhou."}</b>`);
}

export function bondsHtml(c){
  const mine = C.isMine(c), narr = C.isNarrator(), list = c.bonds || [], by = (id) => C.characters().find((x) => x.id === id);
  const others = C.characters().filter((x) => x.id !== c.id && !dead(x) && !list.some((b) => b.id === x.id));
  const btn = (a, i, t) => `<button class="btn-mini" data-bond="${a}" data-c="${c.id}" data-i="${i}">${t}</button>`;
  const face = (x) => { const p = x.photoUrl; return `<span class="bk-face">${p ? `<img src="${esc(p)}" alt="">` : esc((x.fullName || "?")[0])}</span>`; };
  const card = (b, i) => {
    const o = by(b.id); if (!o) return "";
    const t = T[b.type], [ico, ...name] = t.n.split(" "), gold = b.ok && mutual(c, o);
    const state = dead(o) ? "fallen" : !b.ok ? "wait" : gold ? "gold" : "live";
    const label = { fallen: (c.bondFired || []).includes(b.id) ? "O fio se partiu" : "À beira da morte", wait: "Aguardando o narrador", gold: "Vínculo mútuo", live: "Desperto" }[state];
    return `<article class="bk bk-${b.type} ${state}">
      <div class="bk-thread">${face(c)}<span class="bk-line"><i>${ico}</i></span>${face(o)}</div>
      <h4>${esc(o.fullName)}</h4><p class="bk-kind">${name.join(" ")}, ${label.toLowerCase()}</p>
      ${b.note ? `<blockquote>${esc(b.note)}</blockquote>` : ""}
      <p class="bk-gain">Se cair, <b>${t.f}</b>: ${t.d}${gold ? ", e ainda +1 no atributo e +1d8 de dano" : ""}.</p>
      <div class="bk-actions">${!b.ok && narr ? btn("ok", i, "aprovar") : ""}
      ${b.ok && mine && !dead(o) && !dead(c) ? ((c.fx || []).some((f) => f.guard === o.id) ? "<small>protegendo: o próximo golpe é seu</small>" : (Date.now() - (c.bondGuardAt || 0) >= 1800000 ? btn("aid", i, "proteger") : `<small>proteger de novo em <span class="bk-clock bk-cd" data-until="${c.bondGuardAt + 1800000}">${clock(c.bondGuardAt + 1800000 - Date.now())}</span></small>`)) : ""}
      ${narr || (mine && !b.ok) ? btn("del", i, "desfazer") : ""}</div></article>`;
  };
  return `<section class="sheet-section bonds"><div class="section-title"><span>fios do destino</span><em class="fx-count">${list.length}/3</em></div>
  ${list.map(card).join("")}
  ${Array.from({ length: Math.max(0, 3 - list.length) }, () => `<div class="bk-empty">Fio ainda não tecido</div>`).join("")}
  ${mine && list.length < 3 && others.length ? `<div class="bond-new">
    <select class="modal-select" data-bf="id" aria-label="ficha">${others.map((o) => `<option value="${o.id}">${esc(o.fullName)}</option>`).join("")}</select>
    <select class="modal-select" data-bf="type" aria-label="tipo">${Object.entries(T).map(([k, t]) => `<option value="${k}">${t.n}</option>`).join("")}</select>
    <input class="modal-input" data-bf="note" maxlength="80" placeholder="o que os une?">
    ${btn("add", 0, "tecer vínculo")}</div>` : ""}
  <details><summary>O que se ganha e o que se arrisca</summary>
    <div class="bk-terms"><p class="win"><b>Em vida</b> Proteger: você toma o próximo ataque contra o outro, com 40% menos dano (vale por 1 h, um vínculo por vez, e só pode ser usado a cada 30 min). Se ele cair, você tem 10 min para uma tentativa de reanimação (d20 + Carisma, precisa 15; +3 se mútuo). Se der certo, ele volta com 99% de dano.</p>
    <p class="win"><b>Se não voltar em 10 min</b> Fúria divina por 2 h, ou até o fim da iniciativa.</p>
    <p class="lose"><b>Depois</b> Luto por 6 h: -4 em tudo, desvantagem, energia zerada e +30% de sanidade perdida (se ativa).</p></div>
    <ul>${Object.values(T).map((t) => `<li><b>${t.n}</b>: ${t.d}.</li>`).join("")}</ul>
    <p>Mútuo dá +1 no atributo e +1d8. Uma segunda perda durante a fúria zera recargas, enche a energia e libera a ultimate sem custo. Aprovado o vínculo, só o narrador desfaz.</p>
  </details></section>`;
}

async function click(e){
  const el = e.target.closest("[data-bond]"); if (!el) return;
  const c = C.characters().find((x) => x.id === el.dataset.c); if (!c) return;
  const act = el.dataset.bond, i = +el.dataset.i, list = [...(c.bonds || [])];
  if (act === "add") {
    const v = (k) => el.parentElement.querySelector(`[data-bf="${k}"]`).value;
    list.push({ id: v("id"), type: v("type"), note: v("note").trim(), ok: false });
  } else if (act === "ok") list[i] = { ...list[i], ok: true };
  else if (act === "del") list.splice(i, 1);
  else if (act === "revive") return revive(c, el.dataset.i);
  else {
    const o = C.characters().find((x) => x.id === list[i].id);
    let used = false;
    await write(c, (d) => Date.now() - (d.bondGuardAt || 0) < 1800000 ? null : (used = true, { bondGuardAt: Date.now(), fx: [...(d.fx || []).filter((f) => !f.guard), { id: `guard-${c.id}`, l: `Protegendo ${o.fullName}`, src: "Vínculo", guard: o.id, until: Date.now() + 3600000 }] }));
    if (!used) return;
    C.log("🛡️", `<b>${esc(c.fullName)}</b> fica de guarda por <b>${esc(o.fullName)}</b>.`);
    return;
  }
  // desfazer também zera a marca de "já teve fúria", para o vínculo poder ser refeito
  const gone = act === "del" ? c.bonds[i].id : null;
  await write(c, (d) => ({ bonds: list, ...(gone ? { bondFired: (d.bondFired || []).filter((x) => x !== gone) } : {}) }));
}

async function rage(c, b, o){
  const t = T[b.type], gold = mutual(c, o);
  let done = false;
  await write(c, (d) => {
    done = false;
    if ((d.bondFired || []).includes(o.id)) return null;
    done = true;
    const now = Date.now(), again = (d.fx || []).some((f) => f.bondFury), fight = !!C.campaign().combat?.on;
    const m = { ...t.m }; if (gold) Object.keys(m).forEach((k) => m[k]++);
    const dice = (b.type === "irmao" ? 2 : 0) + (gold ? 1 : 0);
    const f = { id: `fury-${o.id}`, l: `Fúria divina: ${t.f}`, src: "Vínculo", m, bondFury: true, fight, ends: now + 2 * H,
      ...(dice ? { dmgBonus: { all: `${dice}d8` } } : {}), ...(b.type === "protegido" ? { dr: "2d6" } : {}),
      ...(b.type === "amor" ? { dbl: true } : {}), ...(again ? { freeUlt: true } : {}),
      ...(b.type === "mentor" && o.percy?.god ? { borrowGod: o.percy.god } : {}) };
    return { bondFired: [...(d.bondFired || []), o.id], fx: [...(d.fx || []), f],
      ...(b.type === "amor" || again ? { energy: NRG.gainEnergy(d, 9999, now) } : {}), ...(again ? { cds: {} } : {}) };
  });
  if (done) C.log("🔥", `<b>${esc(c.fullName)}</b> perdeu <b>${esc(o.fullName)}</b>: a fúria divina desperta (${t.f}).`);
}

async function mourn(c){
  const fight = !!C.campaign().combat?.on;
  let ended = false;
  await write(c, (d) => {
    ended = false;
    const now = Date.now(), keep = [], over = [];
    let changed = false;
    (d.fx || []).forEach((f) => {
      if (!f.bondFury) return keep.push(f);
      if (fight && !f.fight) { changed = true; return keep.push({ ...f, fight: true }); }
      ((f.fight ? !fight : f.ends <= now) ? over : keep).push(f);
    });
    if (!over.length) return changed ? { fx: keep } : null;
    ended = true;
    keep.push({ id: "luto", l: "Luto (-4 em tudo, desvantagem)", src: "Vínculo", m: all(-4), dis: [...A, "ataque"], bad: 1, until: now + 6 * H });
    return { fx: keep.filter((f, i) => f.id !== "luto" || i === keep.length - 1), energy: NRG.spendEnergy(d, 9999, now),
      ...(C.campaign().sanityEnabled ? { sanity: Math.min(100, (d.sanity || 0) + 30) } : {}) };
  });
  if (ended) C.log("🥀", `A fúria de <b>${esc(c.fullName)}</b> se apaga. Começa o <b>Luto</b>.`);
}

function screen(c, f){
  const d = document.createElement("div");
  d.className = "bond-screen";
  d.innerHTML = `<div><b>${esc(f.l)}</b><span>${esc(c.fullName)}</span></div>`;
  d.onclick = () => d.remove();
  document.body.append(d);
  setTimeout(() => d.remove(), 3500);
}

let busy = false;
async function tick(){
  const camp = C.campaign();
  if (busy || !camp || !C.isPercy(camp)) return;
  busy = true;
  try {
    for (const c of C.characters()) {
      if (!(C.isMine(c) || C.isNarrator())) continue;
      for (const f of c.fx || []) if (f.bondFury && C.isMine(c) && !seen.has(c.id + f.id)) { seen.add(c.id + f.id); screen(c, f); playFx({ god: c.percy?.god, kind: "ultimate", title: "Fúria divina" }); }
      if (dead(c)) continue;
      for (const b of c.bonds || []) {
        const o = C.characters().find((x) => x.id === b.id);
        if (!b.ok || !o || (c.bondFired || []).includes(o.id)) continue;
        const since = c.bondWait?.[o.id];
        if (dead(o) && !since) await write(c, (d) => ({ bondWait: { ...d.bondWait, [o.id]: Date.now() } }));
        else if (dead(o) && Date.now() - since >= WAIT) await rage(c, b, o);
        else if (!dead(o) && since) await write(c, (d) => { const w = { ...d.bondWait }; delete w[o.id]; return { bondWait: w }; });
      }
      if ((c.fx || []).some((f) => f.bondFury)) await mourn(c);
    }
  } catch (e) { console.warn("vínculos:", e); }
  busy = false;
}
export function initBonds(ctx){ C = ctx; document.addEventListener("click", click); setInterval(tick, 3000); setInterval(() => document.querySelectorAll(".bk-clock").forEach((e) => { e.textContent = clock(e.dataset.until - Date.now()); }), 1000); }
