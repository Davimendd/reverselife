// Vínculos (Percy Jackson): 3 por ficha, fúria divina e luto
import * as NRG from "./percy-energy.js";
import { maxExtra } from "./rules.js";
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
const dead = (c) => (c.damage || 0) >= 100 + maxExtra(c);
const mutual = (me, o) => (o.bonds || []).some((b) => b.id === me.id && b.ok);
const write = (c, fn) => C.api.mutateCharacter(C.campaign().id, c.id, fn);

export function bondsHtml(c){
  const mine = C.isMine(c), narr = C.isNarrator(), list = c.bonds || [], by = (id) => C.characters().find((x) => x.id === id);
  const others = C.characters().filter((x) => x.id !== c.id && !dead(x) && !list.some((b) => b.id === x.id));
  const ready = Date.now() - (c.bondAidAt || 0) >= 5 * H;
  const btn = (a, i, t) => `<button class="btn-mini" data-bond="${a}" data-c="${c.id}" data-i="${i}">${t}</button>`;
  const face = (x) => { const p = x.photoUrl; return `<span class="bk-face">${p ? `<img src="${esc(p)}" alt="">` : esc((x.fullName || "?")[0])}</span>`; };
  const card = (b, i) => {
    const o = by(b.id); if (!o) return "";
    const t = T[b.type], [ico, ...name] = t.n.split(" "), gold = b.ok && mutual(c, o);
    const state = dead(o) ? "fallen" : !b.ok ? "wait" : gold ? "gold" : "live";
    const label = { fallen: "O fio se partiu", wait: "Aguardando o narrador", gold: "Vínculo mútuo", live: "Desperto" }[state];
    return `<article class="bk bk-${b.type} ${state}">
      <div class="bk-thread">${face(c)}<span class="bk-line"><i>${ico}</i></span>${face(o)}</div>
      <h4>${esc(o.fullName)}</h4><p class="bk-kind">${name.join(" ")}, ${label.toLowerCase()}</p>
      ${b.note ? `<blockquote>${esc(b.note)}</blockquote>` : ""}
      <p class="bk-gain">Se cair, <b>${t.f}</b>: ${t.d}${gold ? ", e ainda +1 no atributo e +1d8 de dano" : ""}.</p>
      <div class="bk-actions">${!b.ok && narr ? btn("ok", i, "aprovar") : ""}
      ${b.ok && mine && !dead(o) && !dead(c) ? (ready ? btn("aid", i, "salvar (+3)") : "<small>socorro recarregando</small>") : ""}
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
    <div class="bk-terms"><p class="win"><b>Em vida</b> +3 no próximo teste para salvar o outro, a cada 5 h.</p>
    <p class="win"><b>Se cair</b> Fúria divina por 2 h, ou até o fim da iniciativa.</p>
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
  else {
    const o = C.characters().find((x) => x.id === list[i].id);
    await write(c, (d) => Date.now() - (d.bondAidAt || 0) < 5 * H ? null : { bondAidAt: Date.now(),
      fx: [...(d.fx || []), { id: `aid-${Date.now()}`, l: "Salvar o vínculo (+3)", src: "Vínculo", m: all(3), acts: 1, until: Date.now() + 600000 }] });
    C.log("🤝", `<b>${esc(c.fullName)}</b> se lança para salvar <b>${esc(o?.fullName)}</b> (+3).`);
    return;
  }
  await write(c, () => ({ bonds: list }));
}

async function rage(c, b, o){
  const t = T[b.type], gold = mutual(c, o);
  let done = false;
  await write(c, (d) => {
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
        if (b.ok && o && dead(o) && !(c.bondFired || []).includes(o.id)) await rage(c, b, o);
      }
      if ((c.fx || []).some((f) => f.bondFury)) await mourn(c);
    }
  } catch (e) { console.warn("vínculos:", e); }
  busy = false;
}
export function initBonds(ctx){ C = ctx; document.addEventListener("click", click); setInterval(tick, 3000); }
