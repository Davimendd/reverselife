import { isWorn } from "./percy-items.js";
// ============================================================
// AFRODITE — Fios do Desejo: invadir a ficha de um inimigo hipnotizado.
// O efeito no alvo guarda quem segura os fios (puppetBy) e quantas ordens restam (cmd).
// ============================================================
import * as EN from "./percy-engine.js";
import { maxDamageOf, d20Message } from "../base/rules.js";
import { useSlot } from "../campanha/combat.js";
import { playFx } from "./percy-fx.js";
import { GOD_BY_ID } from "./olympus-data.js";

let H = null;   // ajudantes de percy.js
export function initMarionete(helpers){ H = helpers; }

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isDown = (c) => (c.damage || 0) >= maxDamageOf(c);
const strings = (target, casterId) => EN.liveFx(target, Date.now()).find((f) => f.puppetBy === casterId && f.cmd > 0);
const puppetsOf = (casterId) => H.all().filter((c) => !isDown(c) && strings(c, casterId));
const face = (c) => esc(c.isMonster ? (c.ico || "👹") : String(c.fullName || "?").trim().charAt(0).toUpperCase());

export const puppetSig = () => H ? H.all().flatMap((c) => (c.fx || []).filter((f) => f.puppetBy).map((f) => `${c.id}:${f.id}:${f.cmd}:${c.damage || 0}`)).join() : "";

export function puppetPanel(caster, writable){
  const list = puppetsOf(caster.id);
  if (!list.length) return `<p class="mar-empty">Nenhum coração preso aos seus fios. Hipnotize um inimigo para abrir a ficha dele.</p>`;
  return `<div class="mar-stage">${list.map((t) => {
    const f = strings(t, caster.id);
    return `<div class="mar-doll"><span class="mar-face" aria-hidden="true">${face(t)}</span>
      <div><b>${esc(t.fullName)}</b><small>${"♥".repeat(f.cmd)} ${f.cmd} ${f.cmd === 1 ? "ordem" : "ordens"}</small></div>
      <button type="button" class="mar-open" data-mar="${esc(t.id)}" ${writable ? "" : "disabled"}>Invadir ficha</button></div>`;
  }).join("")}</div>`;
}

// poder de semideus que a marionete consegue usar: precisa ferir ou marcar um inimigo sem depender de mecânica própria do dono
const canPuppet = (a) => !!a.foe && !!(a.dmg || a.ap) && !(a.note || a.move || a.summon || a.pull || a.mark || a.needFx || a.needSelf || a.needGroup || a.needOwl || a.needDefeated || (a.ap || []).some((d) => d.puppet));

// ataques que a marionete sabe fazer: os dela (monstro) ou os poderes comuns, as armas e o soco (ficha)
// ultimate e presente ficam com o dono, como os golpes únicos dos monstros
function arsenal(t){
  const out = [];
  if (t.isMonster) (t.attacks || []).forEach((a) => {
    if (a.targets === 0 || a.once) return;   // bônus próprios e golpes únicos ficam com o dono
    const act = H.monsterAct(a);
    if (act.dmg || act.ap) out.push({ name: a.name, act });
  });
  else {
    H.powers(t).forEach(({ entry, act }) => { if (canPuppet(act)) out.push({ name: `${entry.n}: ${act.l}`, act }); });
    (t.items || []).forEach((it) => {
      if (!it.atk || it.broken || isWorn(it) || it.atk.ammo === 0) return;
      out.push({ name: it.name, itemId: it.id, act: { id: "use", l: it.name, t: it.atk.attr, [it.atk.range === "ranged" ? "ranged" : "melee"]: true, foe: 1, dmg: it.atk.dmg } });
    });
  }
  if (!out.length || !t.isMonster) out.push({ name: "Soco", act: EN.PUNCH });
  return out;
}

export function openPuppet(caster, targetId){
  const t = H.all().find((c) => c.id === targetId);
  const f = t && strings(t, caster.id);
  if (!f) return;
  const max = maxDamageOf(t), hp = Math.max(0, max - (t.damage || 0));
  const moves = arsenal(t);
  const victims = [t, ...H.all().filter((c) => c.id !== t.id && c.id !== caster.id && !isDown(c)).sort((a, b) => !!b.isMonster - !!a.isMonster)];
  const radio = (name, value, main, sub, on) => `<label class="mar-choice"><input type="radio" name="${name}" value="${esc(value)}" ${on ? "checked" : ""}><span><b>${main}</b><small>${sub}</small></span></label>`;
  const m = H.ensureModal();
  m.innerHTML = `<div class="modal-card mar-modal">
    <div class="terminal-bar"><div class="terminal-dots"><span></span><span></span><span></span></div>
      <span class="terminal-title">/mente/${esc(t.fullName)} — invadida</span><button class="modal-close" data-mar-close aria-label="Fechar">✕</button></div>
    <div class="modal-body">
      <div class="mar-sheet">
        <span class="mar-face big" aria-hidden="true">${face(t)}</span>
        <div><h3>${esc(t.fullName)}</h3><p>Vida ${hp}/${max} · ${f.cmd} ${f.cmd === 1 ? "ordem restante" : "ordens restantes"}</p></div>
        <ul>${["forca", "agilidade", "vigor", "carisma", "intelecto"].map((k) => `<li><small>${EN.attrLabel(k)}</small><b>${EN.effAttr(t, k, Date.now())}</b></li>`).join("")}</ul>
      </div>
      <fieldset><legend>O que a marionete faz</legend>
        ${moves.map((x, i) => radio("move", i, esc(x.name), x.act.dmg ? `dano ${esc(x.act.dmg)}` : "aplica efeito", !i)).join("")}
        ${radio("move", "guard", "Baixar a guarda", "desvantagem na defesa e -6 Agilidade por 3 ações", false)}
        ${radio("move", "free", "Cortar os fios", "solta o alvo agora", false)}
      </fieldset>
      <fieldset data-mar-victims><legend>Contra quem</legend>
        ${victims.map((c, i) => radio("victim", c.id, c.id === t.id ? "Contra si mesmo" : esc(c.fullName), c.id === t.id ? "acerta sem defesa" : (c.isMonster ? "ameaça" : "ficha aliada"), !i)).join("")}
      </fieldset>
      <p class="modal-error" data-mar-err></p>
      <div data-mar-result></div>
      <button class="roll-btn" data-mar-go><span class="roll-btn-text">ORDENAR</span></button>
    </div></div>`;
  m.classList.remove("hidden");
  const move = () => m.querySelector('input[name="move"]:checked').value;
  m.querySelector("[data-mar-close]").addEventListener("click", H.closeModal);
  m.querySelector(".modal-body").addEventListener("change", () => { m.querySelector("[data-mar-victims]").hidden = isNaN(+move()); });
  m.querySelector("[data-mar-go]").addEventListener("click", async (ev) => {
    const btn = ev.currentTarget, err = m.querySelector("[data-mar-err]");
    btn.disabled = true; err.textContent = "";
    try {
      const html = await command(caster, t.id, move(), moves, m.querySelector('input[name="victim"]:checked')?.value);
      if (!html){ btn.disabled = false; return; }
      m.querySelector("[data-mar-result]").innerHTML = html;
      const done = btn.cloneNode(true);
      done.disabled = false; done.querySelector(".roll-btn-text").textContent = "FECHAR";
      done.addEventListener("click", H.closeModal);
      btn.replaceWith(done);
    } catch (e) {
      console.error("marionete:", e);
      err.textContent = H.describeError(e, "a ordem não chegou.");
      btn.disabled = false;
    }
  });
}

async function command(caster, targetId, move, moves, victimId){
  const me = H.fresh(caster), puppet = H.fresh({ id: targetId });
  const f = strings(puppet, me.id);
  if (!f || isDown(puppet)) return `<div class="pz-line fail">Os fios já se romperam.</div>`;
  if (isDown(me) || EN.actionBlockers(me).length || EN.liveFx(me, Date.now()).some((x) => x.noAttack)) return `<div class="pz-line fail">Você não está em condições de dar ordens agora.</div>`;
  const who = `<b>${esc(me.fullName)}</b>`, doll = `<b>${esc(puppet.fullName)}</b>`;

  if (move === "free"){
    await H.mutate(puppet, (d) => ({ fx: (d.fx || []).filter((x) => x.id !== f.id) }));
    H.log("✂️", `${who} cortou os fios e libertou ${doll}.`);
    return `<div class="pz-line">Os fios foram cortados.</div>`;
  }
  const pick = move === "guard" ? null : moves[+move];
  const victim = pick && H.all().find((c) => c.id === victimId);
  if (pick && (!victim || isDown(victim))) return `<div class="pz-line fail">Esse alvo já não está de pé.</div>`;
  if (!useSlot(me, "item")) return "";   // o transe já custou o ataque; a ordem gasta uma ação de item

  // gasta a ordem numa transação; sem ordens, os fios somem
  let spent = false;
  await H.mutate(puppet, (d) => {
    spent = false;
    const cur = (d.fx || []).find((x) => x.id === f.id);
    if (!cur || !(cur.cmd > 0)) return null;
    spent = true;
    let fx = d.fx.flatMap((x) => x.id !== f.id ? [x] : (x.cmd > 1 ? [{ ...x, cmd: x.cmd - 1 }] : []));
    if (!pick) fx = EN.stackFx(fx, [EN.makeFx({ l: "🫦 Guarda baixa (-6 Agilidade)", m: { agilidade: -6 }, dis: ["defesa"], acts: 3, min: 10, bad: 1, look: "marionete" }, "Fios do Desejo")]);
    return { fx };
  });
  if (!spent) return `<div class="pz-line fail">Os fios já se romperam.</div>`;
  playFx({ god: GOD_BY_ID.afrodite, title: "Fios do Desejo", fxId: "fios" });

  if (!pick){
    H.log("🫦", `${who} mandou ${doll} baixar a guarda, e o corpo obedeceu.`);
    return `<div class="pz-line good">${doll} baixou a guarda.</div>`;
  }

  const self = victim.id === puppet.id;
  const act = { ...pick.act };
  delete act.cd; delete act.apSelf; delete act.healS;
  if (self){ delete act.t; delete act.rs; }
  // a marionete age pelo comando, então o próprio transe não a bloqueia
  const actor = { ...H.fresh(puppet), fx: (H.fresh(puppet).fx || []).filter((x) => x.id !== f.id) };
  const plan = EN.planAction({ caster: actor, foes: [H.fresh(victim)], entry: { n: pick.name }, act, autoDefense: !self });
  const hit = plan.targets[0];
  const landed = !plan.failed && hit && (self || hit.hit !== false);
  // encantos usados pela marionete protegem ela, não quem segura os fios
  (hit?.fx || []).forEach((x) => { if (x.noHarm){ x.charm = puppet.id; x.l = `💘 Fascinado por ${puppet.fullName} (não pode atacar)`; } });
  const rows = [];
  if (plan.test) rows.push(`<div class="pz-line">${esc(d20Message(plan.test))}</div>`);
  if (landed){
    const dmg = hit.dmg ? hit.dmg.total : 0;
    const res = await H.deliver(H.fresh(victim), { dt: act.dt || "", dmg, heal: 0, stopBleed: false, fx: hit.fx, used: [], src: pick.name, bleed: hit.bleed || 0, pierce: !!hit.pierce, by: me.id, magic: ["mágico", "arcano", "luminoso", "radiante"].includes(act.dt) }, me, { n: pick.name }, act);
    H.log("🫦", `${who} puxou os fios: ${doll} atacou ${self ? "<b>a si mesmo</b>" : `<b>${esc(victim.fullName)}</b>`} com <b>${esc(pick.name)}</b>.`);
    H.log("💥", res.log);
    rows.push(`<div class="pz-line good">${self ? `${doll} se feriu` : `<b>${esc(victim.fullName)}</b> foi atingido`}${dmg ? `: <b>${dmg}</b> de dano` : ""}${res.queued ? " (aguardando aplicação)" : ""}</div>`);
  } else {
    H.log("🫦", `${who} puxou os fios, mas <b>${esc(victim.fullName)}</b> escapou de ${doll}.`);
    rows.push(`<div class="pz-line fail"><b>${esc(victim.fullName)}</b> escapou do golpe.</div>`);
  }
  if (pick.itemId) await H.mutate(puppet, (d) => ({ items: (d.items || []).map((i) => i.id === pick.itemId && i.atk && i.atk.ammo != null ? { ...i, atk: { ...i.atk, ammo: Math.max(0, i.atk.ammo - 1) } } : i) }));
  return rows.join("");
}
