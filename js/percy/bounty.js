// Recompensas do sistema Percy Jackson: dracmas por abate, ajuda e suporte + itens largados.
import { maxDamageOf } from "../base/rules.js";
import { percyIcon } from "../ui/percy-item-icons.js";
import { PERCY_CATALOG, PERCY_BY_KEY, TIER_LABEL, buildPercyItem, addPercyItem } from "./percy-items.js";

// golpe = prêmio de quem dá o golpe final · ajuda = bolo dividido conforme o dano · drop = chance de item
export const BOUNTY = {
  comum:    { nome: "Comum",    golpe: 150,  ajuda: 200,  drop: 0.5, tiers: [1] },
  elite:    { nome: "Elite",    golpe: 500,  ajuda: 700,  drop: 0.7, tiers: [2] },
  chefe:    { nome: "Chefe",    golpe: 1500, ajuda: 2000, drop: 1,   tiers: [3] },
  lendario: { nome: "Lendário", golpe: 5000, ajuda: 7000, drop: 1,   tiers: [3, 4] },
};
const HEAL_PER_POINT = 5, BUFF = 60, DEBUFF = 80, MAX_FX = 3;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const fmt = (n) => Number(n || 0).toLocaleString("pt-BR");
const tierOf = (m) => BOUNTY[m.tier] || BOUNTY.comum;
const money = (c) => Math.floor(Number(c.drachmas) || 0);
const busy = new Set();

function rollLoot(t){
  if (Math.random() >= t.drop) return null;
  const pool = PERCY_CATALOG.filter((c) => t.tiers.includes(c.tier) && !c.unique);
  return pool.length ? { key: pool[Math.floor(Math.random() * pool.length)].key, takenBy: "", takenName: "" } : null;
}

// paga uma única vez por monstro caído (transação marca lootPaid)
export function settleBounties(ctx, monsters){
  const cid = ctx.campaign().id;
  for (const m of monsters || []) {
    if (m.summon || !m.fellAt || m.lootPaid || (m.damage || 0) < maxDamageOf(m) || busy.has(m.id)) continue;
    busy.add(m.id);
    const ids = [...new Set([...Object.keys(m.hitBy || {}), m.killer].filter(Boolean))];
    let done = null;
    ctx.api.bountyTx(cid, m.id, ids, (mon, chars) => {
      done = null;
      if (mon.lootPaid || (mon.damage || 0) < maxDamageOf(mon)) return null;
      const t = tierOf(mon), hits = mon.hitBy || {};
      const total = chars.reduce((s, c) => s + (hits[c.id] || 0), 0);
      const rewards = [], patches = {};
      for (const c of chars) {
        const final = c.id === mon.killer;
        const share = total ? Math.round(t.ajuda * (hits[c.id] || 0) / total) : 0;
        const amount = (final ? t.golpe : 0) + share;
        if (!amount) continue;
        patches[c.id] = { drachmas: money(c) + amount };
        rewards.push({ name: c.fullName, amount, final, dmg: hits[c.id] || 0 });
      }
      done = { rewards, loot: rollLoot(t) };
      return { monster: { lootPaid: true, rewards, loot: done.loot }, chars: patches };
    }).then((ok) => {
      if (!ok || !done) return;
      const name = `<b>${esc(m.ico || "")} ${esc(m.fullName)}</b>`;
      const list = done.rewards.map((r) => `<b>${esc(r.name)}</b> +${fmt(r.amount)} (${r.final ? "golpe final" : "ajuda"}, ${r.dmg} de dano)`).join("; ");
      ctx.log("🪙", `Recompensa por ${name}: ${list || "ninguém causou dano registrado"}.`);
      if (done.loot) ctx.log("🎁", `${name} deixou cair <b>${esc(PERCY_BY_KEY[done.loot.key].name)}</b>! O primeiro a pegar no bestiário fica com o item.`);
    }).catch((e) => console.error("recompensa:", e)).finally(() => busy.delete(m.id));
  }
}

export async function takeLoot(ctx, monsterId, characterId){
  let got = null;
  await ctx.api.bountyTx(ctx.campaign().id, monsterId, [characterId], (mon, [ch]) => {
    got = null;
    if (!ch || !mon.loot || mon.loot.takenBy) return null;
    const item = buildPercyItem(mon.loot.key);
    if (!item) return null;
    got = { who: ch.fullName, item: item.name, mon: mon.fullName };
    return { monster: { loot: { ...mon.loot, takenBy: ch.id, takenName: ch.fullName } }, chars: { [ch.id]: { items: addPercyItem(ch.items, item) } } };
  });
  if (got) ctx.log("🎒", `<b>${esc(got.who)}</b> pegou <b>${esc(got.item)}</b>, largado por <b>${esc(got.mon)}</b>.`);
  return !!got;
}

// suporte: curar aliados e aplicar efeitos, só durante a iniciativa de combate
export async function rewardSupport(ctx, caster, target, packet, res){
  if (!ctx.campaign().combat?.on || caster.isMonster || res.queued || res.decoy) return;
  const healed = !target.isMonster && target.id !== caster.id && packet.heal > 0 ? Math.max(0, res.before - res.after) : 0;
  const good = !target.isMonster && target.id !== caster.id;
  const count = Math.min(MAX_FX, (packet.fx || []).filter((f) => (target.isMonster ? f.bad && !target.summon : good && !f.bad)).length);
  const amount = Math.round(healed * HEAL_PER_POINT) + count * (target.isMonster ? DEBUFF : BUFF);
  if (!amount) return;
  try {
    await ctx.api.mutateCharacter(ctx.campaign().id, caster.id, (d) => ({ drachmas: money(d) + amount }));
    const why = [healed ? `curar ${healed}%` : "", count ? `${count} efeito(s)` : ""].filter(Boolean).join(" e ");
    ctx.log("🪙", `<b>${esc(caster.fullName)}</b> ganhou <b>${fmt(amount)}</b> dracmas de suporte por ${why} em <b>${esc(target.fullName)}</b>.`);
  } catch (e) { console.error("suporte:", e); }
}

export function bountyRulesHtml(){
  const rows = Object.values(BOUNTY).map((t) => `<tr><th>${t.nome}</th><td>${fmt(t.golpe)}</td><td>${fmt(t.ajuda)}</td><td>${t.drop * 100}% · ${t.tiers.map((x) => TIER_LABEL[x]).join(" ou ")}</td></tr>`).join("");
  return `<details class="bounty-rules"><summary>🪙 Como ganhar dracmas de ouro e itens</summary>
    <table><thead><tr><th>Ameaça</th><th>Golpe final</th><th>Bolo do dano</th><th>Chance e raridade do item</th></tr></thead><tbody>${rows}</tbody></table>
    <p><b>Golpe final:</b> ganha o prêmio do golpe mais a sua fatia do bolo. <b>Ajuda:</b> o bolo é dividido conforme o dano que cada um causou. Sem golpe final de um personagem (sangramento, fogo ou ajuste do narrador), só o bolo é pago.</p>
    <p><b>Suporte, somente com a iniciativa de combate ligada:</b> ${HEAL_PER_POINT} dracmas por 1% curado em um aliado, ${BUFF} por efeito positivo em aliado e ${DEBUFF} por efeito negativo em monstro (até ${MAX_FX} efeitos por alvo em cada ação). Curar ou fortalecer a si mesmo não conta.</p>
    <p><b>Itens:</b> caem no cartão do monstro derrotado. O primeiro a tocar em “Pegar” leva para a ficha.</p></details>`;
}

export function lootHtml(m, mine){
  if (m.summon) return "";
  const t = tierOf(m);
  if (!m.lootPaid) return `<p class="bounty-line">🪙 Golpe final ${fmt(t.golpe)} + bolo de ${fmt(t.ajuda)} dracmas</p>`;
  const paid = (m.rewards || []).map((r) => `<li>${esc(r.name)}: <b>+${fmt(r.amount)}</b>${r.final ? " (golpe final)" : ""}</li>`).join("");
  const c = m.loot && PERCY_BY_KEY[m.loot.key];
  const drop = !c ? `<p>Nenhum item caiu.</p>` : `<p>${percyIcon(c, "🎁")} <b>${esc(c.name)}</b> (${TIER_LABEL[c.tier]})<br><small>${esc(c.desc)}</small></p>${m.loot.takenBy
    ? `<p>Pego por <b>${esc(m.loot.takenName)}</b>.</p>`
    : mine.map((ch) => `<button type="button" class="btn-mini bounty-take" data-loot-take="${m.id}|${ch.id}">Pegar com ${esc(ch.fullName)}</button>`).join("")}`;
  return `<div class="bounty-box"><ul>${paid}</ul>${drop}</div>`;
}
