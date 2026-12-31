// ============================================================
// REVERSE LIFE — motor de regras do sistema Percy Jackson
// Funções puras (sem DOM nem Firebase) para poder testar fora do navegador.
// Convenção: 1 ponto de dano = 1% de dano na ficha.
// ============================================================

import { ATTRS, attrValue, activeAttrEffectBonus, D20_TESTS, rollD20, fxRollFlag, maxDamageOf, passiveOf, impPct, impDr, impStats, levelPerks } from "../base/rules.js";
import { BLEED_CHANCE_CRIT_BONUS } from "../hunger/hunger-data.js";
import { gainEnergy } from "./percy-energy.js";

export const PUNCH = { id: "punch", l: "Soco", t: "forca", melee: true, foe: 1, dmg: "1d4" };

// dano fixo extra de armas vindo da passiva do distrito (Jogos Vorazes): atk = { range, tags }
export function passiveWeaponBonus(ch, atk){
  const p = passiveOf(ch);
  if (!p || !atk) return 0;
  let n = 0;
  if (p.dmg && p.dmg.melee && atk.range !== "ranged") n += p.dmg.melee;
  if (p.dmgTag && (atk.tags || []).some((t) => p.dmgTag.tags.includes(t))) n += p.dmgTag.n;
  return n;
}

const uid = () => `fx_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const attrLabel = (k) => (ATTRS.find((a) => a.key === k) || { label: k }).label;
export { attrLabel };

// ---------- dados ----------
export function rollDice(str, rng = Math.random){
  const parts = [];
  let total = 0;
  String(str || "0").replace(/\s+/g, "").split("+").filter(Boolean).forEach((term) => {
    const m = term.match(/^(\d*)d(\d+)$/i);
    if (m) {
      const n = parseInt(m[1] || "1", 10), s = parseInt(m[2], 10);
      const rolls = Array.from({ length: n }, () => 1 + Math.floor(rng() * s));
      const sum = rolls.reduce((a, b) => a + b, 0);
      total += sum;
      parts.push(`${n}d${s} (${rolls.join("+")})`);
    } else {
      const v = parseInt(term, 10) || 0;
      total += v;
      parts.push(String(v));
    }
  });
  return { total, text: parts.join(" + ") };
}

// ---------- efeitos ativos ----------
// Na iniciativa, a duração conta em rodadas: o efeito fica sem "until" enquanto tiver "rounds".
let inCombat = false;
export const setCombat = (v) => { inCombat = !!v; };
// Percy Jackson: efeitos duram rodadas também fora da iniciativa (lá, cada ação da ficha gasta 1)
let roundsMode = false;
export const setRoundsMode = (v) => { roundsMode = !!v; };
export const asRounds = (s) => !roundsMode ? s : String(s).replace(/(\(|por |marca de |dura |durante )(\d+) ?(min|h)\b/g, (_, p, n, u) => `${p}${roundsFor(u === "h" ? n * 60 : +n)} rodadas`);
export const roundsFor = (min) => (min <= 5 ? 2 : min <= 10 ? 3 : min <= 20 ? 4 : min <= 30 ? 5 : 6);
const toRounds = (f, ms) => { const { until, ...g } = f; const n = roundsFor(ms / 60000); return { ...g, ms, rounds: n, roundsMax: n }; };
// ---------- prazo máximo fora da iniciativa ----------
// Todo efeito sem relógio próprio (dura até uma ação, um golpe, uma barreira ou ser removido) ganha um
// limite de segurança fora do combate. O que acontecer primeiro encerra o efeito. Na iniciativa o limite
// sai do efeito; quando ela termina, a contagem recomeça do zero.
export const OUT_LIMIT_MS = 2 * 60 * 60 * 1000;
const lapsed = (f, now) => !!(f.limit && f.limit <= now);
const needsLimit = (f) => !(f.limit || f.until || f.ends || f.phase || (f.sched && f.sched.length));
export function limitFx(list, now = Date.now()){
  let changed = false;
  const fx = (list || []).map((f) => {
    if (inCombat || !needsLimit(f)) return f;
    changed = true;
    return { ...f, limit: now + OUT_LIMIT_MS };
  });
  return { fx, changed };
}
// tick = terminou uma rodada completa
export function combatFx(list, tick, now = Date.now()){
  return (list || []).map(({ limit, ...f }) => {
    if (f.rounds != null){
      if (!tick) return f;
      // veneno: cada rodada completa vale um tique (adianta o relógio dele em um intervalo)
      if (f.burn?.poison) f = { ...f, burnStart: f.burnStart - f.burn.every * 1000 };
      if (f.rounds > 1) return { ...f, rounds: f.rounds - 1 };
      const { rounds, ...g } = f; return { ...g, until: now - 1 };   // venceu: a limpeza normal remove
    }
    return f.until > now ? toRounds(f, f.until - now) : f;
  });
}
// fim do combate: o que sobrou volta a contar no relógio
export function clockFx(list, now = Date.now()){
  return (list || []).map((f) => {
    if (f.rounds == null || (roundsMode && !f.burn)) return f;
    const { rounds, roundsMax, ms, ...g } = f;
    return { ...g, until: now + Math.round(ms * rounds / roundsMax) };
  });
}
export function liveFx(char, now = Date.now()){
  return (char.fx || []).filter((f) => !(f.until && f.until <= now) && !lapsed(f, now));
}
export function fxMod(char, key, now = Date.now()){
  return activeAttrEffectBonus(char, key, now);
}
export function fxDmgBonus(char, melee, now = Date.now()){
  const out = [];
  liveFx(char, now).forEach((f) => {
    if (!f.dmgBonus) return;
    if (f.dmgBonus.all) out.push(f.dmgBonus.all);
    if (melee && f.dmgBonus.melee) out.push(f.dmgBonus.melee);
  });
  return out;
}
// valor efetivo do atributo (base + bônus/penalidades de efeitos)
export const effAttr = (char, key, now) => attrValue(char, key) + fxMod(char, key, now);

// ---------- gasto automático de "ações" dos efeitos ----------
// Regra: um efeito com contagem de ações gasta 1 quando a ação da própria ficha usa aquilo que ele modifica:
//   • modifica "ataque"            → gasta em ações de ataque (teste com dano/corpo a corpo/à distância)
//   • modifica um atributo         → gasta em ações que testam aquele atributo
//   • não modifica nada (Derrubado, Empurrado...) → gasta quando a ficha tenta qualquer ação
//   • bloqueia a ação (Atordoado, Petrificado...) → interceptado antes de rolar e consumido como ação perdida
//   • modifica só "percepção"      → não há teste de percepção no site: o narrador gasta (-1 ação)
// Efeitos com "tag" (Jogos Vorazes) ou agenda têm regras próprias e ficam de fora.
export function usageOf(act){
  const attrs = [];
  if (act && act.t) attrs.push(act.t);
  if (act && act.rs && act.rs.vs === "c" && act.rs.ca && !attrs.includes(act.rs.ca)) attrs.push(act.rs.ca);
  return { attrs, attack: !!(act && act.t && (act.dmg || act.melee || act.ranged)) };
}

const spendKeys = (f) => [...new Set([...Object.keys(f.m || {}).filter((k) => f.m[k]), ...(f.adv || []), ...(f.dis || []), ...(f.vs ? ["ataque"] : [])])].filter((k) => k !== "defesa");
const autoSpendable = (f) => f.acts != null && !f.dodge && !f.tag && !(f.sched && f.sched.length);

// Compatibilidade: fichas com o efeito já ativo antes deste campo existir.
const LEGACY_ACTION_BLOCKER = /^(?:atordoado|preso em ilusão|petrificado|paralisado(?: de medo)?|adormecido|inconsciente)\b|perde a próxima ação/i;
const blocksAction = (f) => !!(f && (f.blockAction || LEGACY_ACTION_BLOCKER.test(String(f.l || ""))));

export function actionBlockers(char, now = Date.now()){
  return liveFx(char, now).filter((f) => blocksAction(f) && (f.acts == null || f.acts > 0));
}

// O jogador perde uma ação inteira. Só os efeitos bloqueadores avançam; bônus e outros efeitos
// continuam intactos porque a ficha não chegou a executar a ação escolhida.
const byAction = (f) => roundsMode && !inCombat && f.rounds != null && !f.burn && !(f.sched && f.sched.length);
const stepRound = (f, now) => { if (f.rounds > 1) return { ...f, rounds: f.rounds - 1 }; const { rounds, ...g } = f; return { ...g, until: now - 1 }; };

export function consumeBlockedAction(char, now = Date.now()){
  const blocked = actionBlockers(char, now);
  if (!blocked.length) return { blocked, fx: char.fx || [] };
  const ids = new Set(blocked.filter((f) => f.acts != null));
  const timed = new Set(blocked.filter((f) => f.acts == null && byAction(f)));
  const fx = (char.fx || []).map((f) => timed.has(f) ? stepRound(f, now) : ids.has(f) ? { ...f, acts: f.acts - 1 } : f)
    .filter((f) => !(ids.has(f) && f.acts <= 0));
  return { blocked, fx };
}

// usage: { attrs: [atributos testados], attack: bool, skip: [ids de efeitos criados agora] }
export function spendFx(char, usage = {}, now = Date.now()){
  const attrs = usage.attrs || [];
  const skip = new Set(usage.skip || []);
  const spent = [];
  const fx = liveFx(char, now).map((f) => {
    if (byAction(f) && !skip.has(f.id)){
      spent.push({ id: f.id, l: f.l, left: f.rounds - 1, bad: !!f.bad });
      return stepRound(f, now);
    }
    if (!autoSpendable(f) || blocksAction(f) || skip.has(f.id)) return f;
    const keys = spendKeys(f);
    let hit;
    if (!keys.length) hit = true;
    else {
      const auto = keys.filter((k) => k !== "percepcao");
      hit = auto.some((k) => (k === "ataque" ? !!usage.attack : attrs.includes(k)));
    }
    if (!hit) return f;
    const left = Math.max(0, f.acts - 1);
    spent.push({ id: f.id, l: f.l, left, bad: !!f.bad });
    return { ...f, acts: left };
  }).filter((f) => !(autoSpendable(f) && f.acts <= 0));
  return { fx, spent };
}

// texto curto: com qual ação este efeito é gasto (mostrado no painel de efeitos)
export function fxSpendHint(f){
  if (f.rounds != null) return `dura mais ${f.rounds} ${f.rounds === 1 ? "rodada" : "rodadas"}${byAction(f) ? " (cada ação sua gasta 1)" : ""}`;
  if (blocksAction(f)) return f.acts != null ? "bloqueia ações; cada tentativa consome 1 ação do efeito" : "bloqueia ações enquanto o efeito estiver ativo";
  if (f.acts == null || f.tag || (f.sched && f.sched.length)) return "";
  const keys = spendKeys(f);
  if (!keys.length) return "gasta 1 ação em qualquer ação da ficha";
  const auto = keys.filter((k) => k !== "percepcao");
  if (!auto.length) return "o narrador gasta (-1 ação) quando a percepção for usada";
  const labels = [...new Set(auto.map((k) => (k === "ataque" ? "ataque" : `teste de ${attrLabel(k)}`)))];
  return `gasta 1 ação em: ${labels.join(" ou ")}`;
}

export function makeFx(def, src, now = Date.now()){
  const f = { id: uid(), l: roundsMode ? String(def.l).replace(/ \(\d+ (min|h)\)/, "") : def.l, src: src || "" };
  if (def.m) f.m = { ...def.m };
  if (def.min){
    if (inCombat || (roundsMode && !def.burn)) Object.assign(f, toRounds(f, def.min * 60000));
    else f.until = now + def.min * 60000;
  }
  if (def.acts) f.acts = def.acts;
  if (def.hits) f.hits = def.hits;
  if (def.absorb) f.absorb = def.absorb;
  if (def.dr != null) f.dr = def.dr;
  if (def.decoy > 0) f.decoy = def.decoy;          // imagens ilusórias: cada uma absorve um golpe inteiro
  if (def.vuln > 1) f.vuln = def.vuln;          // vida reduzida: o dano que chega ao corpo é multiplicado
  if (def.dmgBonus) f.dmgBonus = { ...def.dmgBonus };
  if (def.end) f.end = { ...def.end };
  if (def.burn) { f.burn = { d: def.burn.d || 1, g: def.burn.g || 0, every: def.burn.every || 30, ...(def.burn.poison ? { poison: true } : {}) }; f.burnStart = now; f.burnTicks = 0; }
  if (def.blockAction) f.blockAction = true;
  for (const k of ["adv", "dis", "retaliate", "rdt", "reflect", "only", "dodge", "breakOnAttack"]) if (def[k]) f[k] = def[k];
  if (def.vs) f.vs = { ...def.vs };            // bônus só contra alvos marcados (f.vs.ids)
  if (def.once) f.once = true;                 // gasto no primeiro golpe que usar o bônus
  if (def.extra) f.extra = def.extra;          // ações de item extras na iniciativa
  if (def.bad) f.bad = 1;
  if (def.group) f.group = def.group;            // só um efeito por grupo (ex.: faces do Frasco)
  if (def.look) f.look = def.look;
  if (def.noHarm) f.noHarm = true;              // não ataca quem encantou
  if (def.puppet) f.cmd = def.puppet;          // ordens que quem hipnotizou ainda pode dar
  if (def.noAttack) f.noAttack = true;          // não ataca ninguém              // aparência própria do efeito na ficha
  return f;
}

// remove efeitos vencidos; devolve dano de "fim de efeito" (ex.: Carnificina de Ares)
export function pruneFx(char, now = Date.now()){
  const gone = [], keep = [];
  (char.fx || []).forEach((f) => {
    const pending = f.sched && f.sched.length;     // efeitos agendados (Jogos Vorazes) só somem depois de cumpridos
    const dead = !pending && ((f.until && f.until <= now) || lapsed(f, now) || (f.acts != null && f.acts <= 0) || (f.hits != null && f.hits <= 0) || (f.absorb != null && f.absorb <= 0));
    (dead ? gone : keep).push(f);
  });
  const endDmg = gone.reduce((s, f) => s + ((((f.until && f.until <= now) || lapsed(f, now)) && f.end && f.end.dmg) || 0), 0);
  return { fx: keep, gone, endDmg, changed: gone.length > 0 };
}

// Queimadura progressiva (efeito "Em chamas"): a cada "every" segundos causa d + g×(tique-1) de dano
// direto (ignora couraça e armadura; monstros respeitam a resistência a fogo). Idempotente: guarda
// quantos tiques já foram cobrados em f.burnTicks, então rodar mais de uma vez não cobra em dobro.
export function burnTick(char, now = Date.now()){
  let dmg = 0, changed = false;
  const lines = [];
  const mult = char.resist && char.resist["fogo"] != null ? char.resist["fogo"] : 1;
  // o veneno nunca mata sozinho: para sempre em 1 ponto antes do limite
  let room = null;
  const fx = (char.fx || []).map((f) => {
    if (!f.burn || f.burnStart == null) return f;
    const every = Math.max(5, f.burn.every || 30) * 1000;
    const t = Math.min(now, f.until || (f.ms ? f.burnStart + f.ms : now));
    const due = Math.floor((t - f.burnStart) / every), done = f.burnTicks || 0;
    if (due <= done) return f;
    let sum = 0;
    for (let n = done; n < due; n++) sum += (f.burn.d || 1) + (f.burn.g || 0) * n;
    if (f.burn.poison) {
      room ??= Math.max(0, maxDamageOf(char, now) - (char.damage || 0) - 1);
      sum = Math.min(sum, room);
      room -= sum;
    } else sum = Math.round(sum * mult);
    dmg += sum; changed = true;
    if (sum) lines.push({ l: f.l, ticks: due - done, amount: sum, poison: !!f.burn.poison });
    return { ...f, burnTicks: due };
  });
  return { fx, dmg, changed, lines };
}
export const burnNext = (f) => (f.burn.d || 1) + (f.burn.g || 0) * (f.burnTicks || 0);

// Correio do Arco-Íris: efeitos que podem mudar de dono ("bad" = negativos, "good" = positivos).
// Ficam de fora os presos à própria ficha (fase de monstro, faces, vínculos, encantos, custo de poder).
export function movableFx(char, kind, now = Date.now()){
  return liveFx(char, now).filter((f) => !!f.bad === (kind === "bad") &&
    !(f.tag || (f.sched && f.sched.length) || f.phase || f.group || f.noRegen || f.noHarm || f.puppetBy || f.charm || f.dbl || f.freeUlt || f.borrowGod || /^inconsciente\b/i.test(String(f.l || ""))));
}

// reaplicar o mesmo efeito renova em vez de acumular
export function stackFx(list, added){
  const same = (a, b) => b.src && !b.tag && !(b.sched && b.sched.length) && a.src === b.src && a.l === b.l;
  return list.filter((a) => !added.some((b) => same(a, b) || (b.group && a.group === b.group))).concat(added);
}

// ---------- recarga ----------
export function cdKey(entryId, actId){ return `${entryId}:${actId}`; }
// act.cdg: várias ações dividindo a mesma recarga
const actKey = (entry, act) => cdKey(entry.id, act.cdg || act.id);

export function cdState(char, entry, act, now = Date.now()){
  const cds = char.cds || {};
  if (act && act.needGroup && !(char.fx || []).some((f) => f.group === act.needGroup && !(f.until && f.until <= now))) return { ready: false, manual: true, label: act.needGroup === "ares_sangue" ? "entre em fúria antes" : "beba uma face antes" };
  if (entry && entry.pool) {
    const p = cds[`pool:${entry.id}`];
    if (p && p.used >= entry.pool.n && p.readyAt > now) return { ready: false, until: p.readyAt, label: "recarregando" };
    return { ready: true };
  }
  const c = cds[actKey(entry, act)];
  if (c == null || c === 0) return { ready: true };
  if (c === "u") return { ready: false, manual: true, label: act.cd === "d" ? "usado hoje" : "usado no combate" };
  if (typeof c === "number" && c > now) return { ready: false, until: c, label: "recarga" };
  return { ready: true };
}

export function startCd(cds, entry, act, now = Date.now(), f = 1){
  const out = { ...(cds || {}) };
  if (entry.pool) {
    const k = `pool:${entry.id}`;
    const p0 = out[k];
    const recharged = p0 && p0.readyAt && p0.readyAt <= now;
    const p = (!p0 || recharged) ? { used: 0, readyAt: 0 } : p0;
    const used = p.used + 1;
    out[k] = { used, readyAt: used >= entry.pool.n ? now + entry.pool.rec * 60000 * f : 0 };
    return out;
  }
  if (typeof act.cd === "number") out[actKey(entry, act)] = now + act.cd * 60000 * f;
  else if (act.cd === "c" || act.cd === "d") out[actKey(entry, act)] = "u";
  return out;
}

// Cada ficha pode usar uma peça de armadura e um escudo ao mesmo tempo.
const defenseSlot = (item) => item && item.def
  ? (item.category === "escudo" ? "escudo" : "armadura")
  : null;

export function activeDefenseItems(items = []){
  const occupied = new Set();
  return (items || []).filter((item) => {
    if (!item.def || !item.def.equipped || item.def.broken) return false;
    const slot = defenseSlot(item);
    if (occupied.has(slot)) return false;
    occupied.add(slot);
    return true;
  }).sort((a, b) => (defenseSlot(a) === "escudo" ? 1 : 0) - (defenseSlot(b) === "escudo" ? 1 : 0));
}

export function isDefenseEquipped(item, items = []){
  return !!(item && item.def && activeDefenseItems(items).some((active) => active.id === item.id));
}

export function normalizeDefenseSlots(items = []){
  const occupied = new Set();
  return (items || []).map((item) => {
    if (!item.def || !item.def.equipped || item.def.broken) return item;
    const slot = defenseSlot(item);
    if (!occupied.has(slot)) { occupied.add(slot); return item; }
    return { ...item, def: { ...item.def, equipped: false } };
  });
}

export function setDefenseEquipped(items = [], itemId, equipped){
  const list = items || [];
  const target = list.find((item) => item.id === itemId && item.def);
  if (!target || (equipped && target.def.broken)) return list;
  const slot = defenseSlot(target);
  const next = list.map((item) => {
    if (!item.def) return item;
    if (item.id === itemId) return { ...item, def: { ...item.def, equipped: !!equipped } };
    if (equipped && defenseSlot(item) === slot && item.def.equipped) return { ...item, def: { ...item.def, equipped: false } };
    return item;
  });
  return normalizeDefenseSlots(next);
}

// ---------- dano recebido: reduções, barreiras e armaduras ----------
const DT_ALIAS = { radiante: "luminoso", arcano: "mágico", energia: "mágico" };
export const dtKey = (dt, magic) => { const k = String(dt || "").toLowerCase(); return DT_ALIAS[k] || k || (magic ? "mágico" : "físico"); };

export function resolveIncoming(char, amount, now = Date.now(), rng = Math.random, magic = false, dt = ""){
  const steps = [];
  let left = Math.max(0, Math.round(amount));
  let fx = (char.fx || []).map((f) => ({ ...f }));
  let items = normalizeDefenseSlots((char.items || []).map((i) => (i.def ? { ...i, def: { ...i.def } } : i)));
  if (left <= 0) return { final: 0, fx, items, steps };
  const live = (f) => !(f.until && f.until <= now);

  if (left > 0 && dtKey(dt, magic) === "fogo" && worn(char, "escamas_drakon")) {
    const half = Math.ceil(left / 2);
    steps.push(`escamas de drakon: fogo ${left} → ${half}`);
    left = half;
  }

  // -1) resistências do monstro por tipo de dano (0 = imune, <1 resiste, >1 vulnerável)
  if (char.resist && left > 0) {
    const key = dtKey(dt, magic), mult = char.resist[key];
    if (mult != null && mult !== 1) {
      left = Math.max(0, Math.round(left * mult));
      steps.push(mult === 0 ? `imune a ${key}` : mult < 1 ? `resiste a ${key} (×${mult})` : `vulnerável a ${key} (×${mult})`);
    }
  }
  // 0) couraça natural (monstros): reduz um valor fixo de cada golpe
  if (char.armor > 0 && left > 0) {
    const cut = Math.min(left, char.armor);
    left -= cut;
    steps.push(`couraça: -${cut}`);
  }
  if (char.impostor && left > 0) { const cut = Math.min(left, impDr(char)); left -= cut; steps.push(`impostor: -${cut}`); }
  if (left > 0 && !magic && worn(char, "pele_leao")) {
    const cut = Math.floor(left * 0.25);
    if (cut > 0) { left -= cut; steps.push(`pele de Nemeia: -${cut}`); }
  }
  // 1) redução por golpe (dr)
  fx.forEach((f) => {
    if (!live(f) || f.dr == null || left <= 0 || (f.only === "magico" && !magic)) return;
    const r = typeof f.dr === "number" ? f.dr : rollDice(f.dr, rng).total;
    const cut = Math.min(left, r);
    left -= cut;
    steps.push(`${f.l}: -${cut}`);
  });
  // 2) barreiras (absorb)
  fx.forEach((f) => {
    if (!live(f) || !(f.absorb > 0) || left <= 0) return;
    const take = Math.min(f.absorb, left);
    f.absorb -= take;
    left -= take;
    steps.push(`${f.l}: absorveu ${take}`);
  });
  // cada efeito com "hits" conta um golpe sofrido
  fx.forEach((f) => { if (live(f) && f.hits != null && !(f.only === "magico" && !magic)) f.hits -= 1; });
  // 3) armaduras e escudos equipados
  const defenseIds = new Set(activeDefenseItems(items).map((it) => it.id));
  items.forEach((it) => {
    if (!it.def || !defenseIds.has(it.id) || left <= 0) return;
    const take = Math.min(left, it.def.absorb || 0, it.def.hp);
    if (take <= 0) return;
    it.def.hp -= take;
    left -= take;
    steps.push(`${it.name}: absorveu ${take}`);
    if (it.def.hp <= 0) { it.def.hp = 0; it.def.broken = true; it.def.equipped = false; steps.push(`💥 ${it.name} quebrou!`); }
  });
  const lp = levelPerks(char);
  const armor = lp.couraca + ((char.damage || 0) >= maxDamageOf(char, now) / 2 ? lp.muralha : 0) + (magic ? lp.veu : 0);
  if (armor && left > 1) { const cut = Math.min(armor, left - 1); left -= cut; steps.push(`Dons de nível: -${cut}`); }
  // 4) vida reduzida (ex.: Metamorfose Forçada): o que passou pelas defesas é multiplicado.
  //    vuln 3 = o corpo tem só ⅓ da vida, então cada ponto que chega vale por três.
  const vuln = fx.reduce((m, f) => (live(f) && f.vuln > 1 ? Math.max(m, f.vuln) : m), 1);
  if (vuln > 1 && left > 0) {
    const amp = Math.round(left * vuln);
    steps.push(`${fx.find((f) => live(f) && f.vuln === vuln).l}: dano ×${String(vuln).replace(".", ",")} (${left} → ${amp})`);
    left = amp;
  }
  return { final: left, fx, items, steps, amplified: vuln > 1 ? vuln : 0 };
}

// aplica um "pacote" (dano, cura, efeitos) numa ficha; devolve o patch do Firestore
export function applyPacket(char, packet, now = Date.now(), rng = Math.random){
  const max = maxDamageOf(char);
  const before = Math.max(0, char.damage || 0);
  let damage = before;
  let fx = (char.fx || []).map((f) => ({ ...f }));
  let items = char.items;
  const steps = [];
  const patch = {};
  if (packet.energy > 0) patch.energy = gainEnergy(char, packet.energy, now);

  // imagens ilusórias (Passagem Prismática): o golpe atinge uma imagem, que se desfaz; sem dano e sem efeitos ruins
  let decoyHit = false;
  if (packet.dmg > 0 && !packet.pierce) {
    const img = fx.find((f) => f.decoy > 0 && !(f.until && f.until <= now));
    if (img) {
      img.decoy -= 1;
      decoyHit = true;
      steps.push(`🪞 o golpe atingiu uma imagem e ela se desfez (${img.decoy > 0 ? `restam ${img.decoy}` : "acabaram as imagens"})`);
      packet.dmg = 0;
      packet.fx = (packet.fx || []).filter((f) => !f.bad);
      if (img.decoy <= 0) fx = fx.filter((f) => f !== img);
    }
  }

  if (packet.dmg > 0) {
    const r = packet.pierce
      ? { final: Math.round(packet.dmg), fx, items: char.items || [], steps: ["ignora armadura"] }       // ex.: erva preta engolida
      : resolveIncoming({ ...char, fx }, packet.dmg, now, rng, !!packet.magic, packet.dt);
    fx = r.fx;
    items = r.items;
    steps.push(...r.steps);
    damage = Math.min(max, damage + r.final);
    if (r.items.some((it, i) => it !== (char.items || [])[i])) patch.items = r.items;
    packet.absorbed = Math.max(0, packet.dmg - r.final);
    packet.amplified = r.amplified || 0;
    packet.taken = r.final;
    // quem causou dano de verdade fica registrado (libera o "Absorver energia vital" do Bidente quando o alvo cair)
    if (packet.by && r.final > 0) patch.hitBy = { ...(char.hitBy || {}), [packet.by]: ((char.hitBy || {})[packet.by] || 0) + r.final };
    // sangramento (armas afiadas): só em fichas de personagem, só se o golpe causou dano de verdade
    if (packet.bleed > 0 && r.final > 0 && !char.hpMax && !char.bleeding && !worn(char, "pele_leao") && damage < max && rng() * 100 < packet.bleed) {
      patch.bleeding = { startedAt: now, ticksApplied: 0 };
      packet.bled = true;
      steps.push("🩸 o golpe abriu um sangramento");
    }
  }
  // monstro caiu agora: marca o golpe final (libera a recompensa)
  if (char.hpMax && before < max && damage >= max) { patch.fellAt = now; patch.killer = packet.by || ""; }
  // Ambrosia e néctar: repetir com o Calor Divino ainda ativo queima em vez de curar
  let heal = packet.heal;
  if (packet.divine) {
    if (fx.some((f) => String(f.l).startsWith("Calor Divino") && !(f.until && f.until <= now))) {
      heal = 0; damage = Math.min(max, damage + 10); packet.fx = []; packet.antidote = false;
      steps.push("🔥 excesso de alimento divino: queima por dentro (+10 de dano)");
    } else packet.fx = (packet.fx || []).concat([makeFx({ l: "Calor Divino (não repita)", min: 10 }, "Alimento divino", now)]);
  }
  // antídoto: tira o veneno inteiro (dano contínuo e penalidades)
  if (packet.antidote && fx.some((f) => f.burn?.poison)) {
    fx = fx.filter((f) => !f.burn?.poison);
    steps.push("🧴 o antídoto neutralizou o veneno");
  }
  if (packet.cleanse) {
    const match = packet.cleanse === "fogo" ? (f) => !!f.burn && !f.burn.poison
      : packet.cleanse === "mente" ? (f) => f.bad && /pres[oa]|amarrad|enrolad|ilus|fascin|hipnot|enlouq|p[âa]nico|apavorad|aterroriz|paralisad/i.test(String(f.l))
      : (f) => !!f.bad && !f.phase;
    const kept = fx.filter((f) => !match(f));
    if (kept.length < fx.length) steps.push(`✨ ${fx.length - kept.length} efeito(s) removido(s)`);
    fx = kept;
  }
  if (heal > 0) damage = Math.max(0, damage - heal);
  // monstros: dano do tipo certo suspende a regeneração (ex.: fogo cauteriza a Hidra)
  if (char.regen > 0 && (char.regenStop || []).length && packet.dmg > 0 && damage > before && char.regenStop.includes(dtKey(packet.dt, packet.magic)) && !fx.some((f) => f.noRegen)) {
    fx.push({ ...makeFx({ l: "Regeneração suspensa", bad: 1 }, "Regeneração", now), noRegen: true });
    steps.push("regeneração suspensa");
  }
  // monstros: Fase 2 automática ao cruzar o limite de vida
  let phase = null;
  if (char.enrage && char.hpMax > 0 && damage > before && damage < max && !fx.some((f) => f.phase)) {
    const thr = Math.ceil(max * (1 - (char.enrage.at || 50) / 100));
    if (before < thr && damage >= thr) {
      const e = char.enrage;
      fx.push({ ...makeFx({ l: e.l || "Fase 2: Fúria", m: e.m, dmgBonus: e.dmgBonus }, "Fase 2", now), phase: true });
      phase = e.l || "Fase 2: Fúria";
      steps.push(`😈 entrou na Fase 2: ${phase}`);
    }
  }
  const woke = heal > 0 && fx.some((f) => blocksAction(f) && /^inconsciente\b/i.test(String(f.l || "")));
  if (woke) fx = fx.filter((f) => !(blocksAction(f) && /^inconsciente\b/i.test(String(f.l || ""))));
  if (packet.stopBleed && char.bleeding) patch.bleeding = null;
  fx = stackFx(fx, packet.fx || []);
  if (packet.used && packet.used.length) fx = fx.filter((f) => !packet.used.includes(f.id));

  fx = pruneFx({ fx }, now).fx;
  patch.fx = fx;
  if (damage !== before) patch.damage = damage;
  if (before >= max && damage < max && (char.drained || Object.keys(char.hitBy || {}).length)) { patch.hitBy = {}; patch.drained = false; }   // levantou de novo: zera o registro
  return { patch, before, after: damage, max, steps, absorbed: packet.absorbed || 0, amplified: packet.amplified || 0, decoy: decoyHit, taken: packet.taken, bled: !!packet.bled, woke, phase };
}

// nova rodada do monstro: aplica a regeneração (a menos que esteja suspensa) e devolve o patch
export function monsterRound(char, now = Date.now()){
  const dmg = Math.max(0, char.damage || 0);
  if (!(char.regen > 0) || dmg >= maxDamageOf(char)) return { patch: null, healed: 0, blocked: false };
  const stop = (char.fx || []).find((f) => f.noRegen);
  if (stop) {
    const fx = (char.fx || []).filter((f) => f !== stop);
    return { patch: { fx }, healed: 0, blocked: true };
  }
  const healed = Math.min(char.regen, dmg);
  return { patch: healed ? { damage: dmg - healed } : null, healed, blocked: false };
}

// passivas de armaduras e escudos do Percy Jackson (valem só com a peça equipada)
const worn = (ch, key) => activeDefenseItems(ch.items || []).some((i) => i.key === key);

// ---------- planejamento de uma ação (poder, presente, soco, arma, objeto mágico) ----------
const DC_DEFAULT = "normal";

export function planAction({ caster, foes = [], allies = [], entry, act, dcKey = DC_DEFAULT, opts = {}, disadv = false, now = Date.now(), rng = Math.random, sanityOn = false, autoDefense = false, boost = false }){
  const testAttr = (ch, key) => sanityOn && !ch.isMonster && Math.round(ch.sanity || 0) >= 100 ? 0 : effAttr(ch, key, now);
  const src = entry.n || entry.name || act.l;
  const out = { src, act, test: null, failed: false, crit: false, mult: 1, targets: [], selfFx: [], selfPacket: null, lines: [] };

  // opções marcadas (alvo úmido, sem água etc.)
  const chosen = (act.opt || []).filter((o) => opts[o.id]);
  const mult = chosen.reduce((m, o) => m * (o.mult || 1), 1);
  const dmgDice = act.id === "punch" && caster.impostor ? impStats(caster.impostor.c || 0).punch : (chosen.find((o) => o.dmg) || {}).dmg || act.dmg;
  const pw = boost ? impPct(caster) : 1;
  const healAdd = chosen.map((o) => o.healAdd).filter(Boolean);
  const rsPen = chosen.reduce((s, o) => s + (o.rsPen || 0), 0);

  // Em Percy Jackson, um alvo hostil troca a dificuldade escolhida por uma disputa automática.
  // Poderes sem atributo explícito usam Intelecto; armas usam o atributo definido pela arma.
  const opposed = autoDefense && foes.length > 0 && !act.mark;
  // efeitos do conjurador que só valem contra alvos marcados (Análise, Ponto de ruptura)
  const marksOn = (foe) => liveFx(caster, now).filter((f) => f.vs && (f.vs.ids || []).includes(foe.id));
  const advMarked = foes.length > 0 && foes.every((foe) => marksOn(foe).some((f) => f.vs.adv));
  out.usedFx = [];
  const attackAttr = (act.rs && act.rs.vs === "c" && act.rs.ca) || act.t || act.attr || (act.ranged ? "agilidade" : act.melee ? "forca" : "intelecto");

  // teste do conjurador: contra dificuldade em ações sem alvo; ataque em ações hostis
  if (act.t || opposed) {
    const atkBonus = (act.dmg || act.melee || act.ranged || opposed) ? fxMod(caster, "ataque", now) : 0;
    const r = rollD20(opposed ? attackAttr : act.t, testAttr(caster, opposed ? attackAttr : act.t) + (act.tb || 0) + atkBonus + (opposed ? levelPerks(caster).mira : 0), opposed ? null : dcKey, rng,
      disadv || fxRollFlag(caster, "dis", opposed ? ["ataque", attackAttr] : [act.t], now),
      (opposed && advMarked) || fxRollFlag(caster, "adv", opposed ? ["ataque", attackAttr] : [act.t], now));
    out.test = r;
    out.attackAttr = opposed ? attackAttr : null;
    out.failed = !opposed && r.success === false;
    out.crit = r.die >= 20 - (opposed ? levelPerks(caster).destino : 0);
    out.mult = out.crit ? (act.ranged ? 3 : 2) : 1;
  }
  if (out.failed) { out.lines.push("O teste falhou: o efeito não se concretizou."); return out; }

  // bônus de dano de efeitos ativos (ex.: Fúria de Batalha) + Força nas armas corpo a corpo
  const meleeLike = !!act.melee;
  const extra = [];
  if (act.dmg || dmgDice) fxDmgBonus(caster, meleeLike, now).forEach((d) => extra.push(d));
  const forcaBonus = meleeLike ? effAttr(caster, "forca", now) : 0;
  const passiveFlat = act.hg ? passiveWeaponBonus(caster, { range: act.ranged ? "ranged" : "melee", tags: act.tags }) : levelPerks(caster).lamina;
  out.passiveFlat = passiveFlat;
  const bleedChance = act.bleed > 0 ? Math.min(95, act.bleed + (out.crit ? BLEED_CHANCE_CRIT_BONUS : 0)) : 0;

  // contestação (rs.vs === "c"): total do conjurador
  let casterContest = null;
  if (!opposed && act.rs && act.rs.vs === "c") {
    const ca = act.rs.ca || act.t;
    casterContest = (out.test && ca === act.t) ? out.test.total : rollD20(ca, testAttr(caster, ca), null, rng, disadv).total;
    out.contest = casterContest;
  }
  const dcMin = D20_TESTS.normal.min;

  foes.forEach((foe) => {
    const t = { target: foe, kind: "foe", dmg: null, heal: 0, fx: [], resist: null, resisted: false, lines: [] };
    if (opposed) {
      const defenseAttr = act.def || (act.rs && act.rs.a) || "agilidade";
      const aegis = caster.isMonster && worn(foe, "egide") ? (caster.tier === "comum" ? 6 : 3) : 0;
      const defenseBonus = testAttr(foe, defenseAttr) + rsPen + fxMod(foe, "defesa", now) + aegis + levelPerks(foe).esquiva;
      const edge = marksOn(foe).reduce((n, f) => n + (f.vs.atk || 0), 0);
      const r = rollD20(defenseAttr, defenseBonus, null, rng,
        fxRollFlag(foe, "dis", ["defesa", defenseAttr], now), fxRollFlag(foe, "adv", ["defesa", defenseAttr], now));
      t.hit = out.crit || r.total < out.test.total + edge;
      t.resisted = !t.hit;
      t.resist = { total: r.total, die: r.die, bonus: r.bonus, need: out.test.total + edge, attr: defenseAttr, contest: true, opposed: true };
    } else if (act.rs) {
      const r = rollD20(act.rs.a, testAttr(foe, act.rs.a) + rsPen, null, rng, false);
      const need = act.rs.vs === "c" ? casterContest + 1 : dcMin;
      t.resisted = r.total >= need;
      t.resist = { total: r.total, die: r.die, need, attr: act.rs.a, contest: act.rs.vs === "c" };
    }
    const dealDmg = (!opposed || t.hit) && dmgDice && (!act.dmgFail || !t.resisted);
    if (dealDmg) {
      const marked = (caster.impostor?.marks || []).includes(foe.id) ? [impStats(caster.impostor.c || 0).marks] : [];
      const breach = marksOn(foe).filter((f) => f.vs.dmg && !out.usedFx.includes(f.id));
      breach.forEach((f) => { if (f.once) out.usedFx.push(f.id); });
      const lv = levelPerks(caster), half = (c) => (c.damage || 0) >= maxDamageOf(c, now) / 2;
      const situ = (half(caster) ? lv.nemesis : 0) + (!(foe.damage > 0) ? lv.abertura : 0) + (half(foe) ? lv.carrasco : 0) + (foe.isMonster || foe.hpMax ? lv.gigantes : 0) + (out.crit ? lv.trovao : 0);
      const base = rollDice([...(situ ? [String(situ)] : []), dmgDice, ...extra, ...marked, ...breach.map((f) => f.vs.dmg)].join("+") + (forcaBonus ? `+${forcaBonus}` : "") + (passiveFlat ? `+${passiveFlat}` : ""), rng);
      const total = Math.max(0, Math.round(base.total * mult * out.mult * pw));
      t.dmg = { total, text: base.text, mult: mult * out.mult };
      // traição: o primeiro golpe em alguém com vínculo sai dobrado
      const bond = (a, b) => (a.bonds || []).some((x) => x.id === b.id && x.ok);
      if (caster.impostor && !caster.impostor.betrayed && !out.betrayed && (bond(caster, foe) || bond(foe, caster))) { t.dmg.total *= 2; out.betrayed = true; }
      if (bleedChance) t.bleed = bleedChance;
      if (act.pierce) t.pierce = true;
    }
    if ((!opposed || t.hit) && (!act.rs || !t.resisted)) (act.ap || []).forEach((d) => t.fx.push(makeFx(d, src, now)));
    else if ((opposed && t.resisted || !opposed && act.rs && t.resisted)) (act.apOk || []).forEach((d) => t.fx.push(makeFx(d, src, now)));
    if (out.crit && t.hit) (act.apCrit || []).forEach((d) => t.fx.push(makeFx(d, src, now)));
    if (!opposed || t.hit) (act.apAlways || []).forEach((d) => t.fx.push(makeFx(d, src, now)));
    if (worn(foe, "escudo_espelhado")) t.fx = t.fx.filter((f) => !/petrific/i.test(f.l));
    out.targets.push(t);
  });

  allies.forEach((al) => {
    const isSelf = al.id === caster.id;
    const t = { target: al, kind: isSelf ? "self" : "ally", dmg: null, heal: 0, healText: "", fx: [], stopBleed: !!act.stopBleed };
    const healDice = (isSelf && act.healS) ? act.healS : act.heal;
    if (healDice) {
      const r = rollDice([healDice, ...healAdd].join("+"), rng);
      t.heal = Math.round(r.total * pw) + levelPerks(caster).cura;
      t.healText = r.text;
    }
    (act.apAlly || []).forEach((d) => t.fx.push(makeFx(d, src, now)));
    out.targets.push(t);
  });

  // entrega de efeito: só muda de dono se o inimigo não se defender
  if (act.move) {
    const foeT = out.targets.find((t) => t.kind === "foe"), allyT = out.targets.find((t) => t.kind !== "foe");
    if (foeT && allyT && !foeT.resisted) {
      const [from, to] = act.move === "bad" ? [allyT, foeT] : [foeT, allyT];
      const f = movableFx(from.target, act.move, now).find((x) => x.id === opts.moveId);
      if (f) { to.fx.push({ ...f, id: uid() }); from.take = [f.id]; out.moved = f.l; }
    }
  }

  // efeitos e custo no próprio conjurador
  (act.apSelf || []).forEach((d) => {
    const f = makeFx(d, src, now);
    if (f.vs) { if (!foes.length) return; f.vs.ids = foes.map((x) => x.id); }
    out.selfFx.push(f);
  });
  out.cost = act.cost || 0;
  return out;
}

// ação de um objeto mágico a partir dos campos de "mg": dano, cura, efeitos em si/aliados/inimigos, consumo
export function magicAct(it){
  const mg = it.mg || {};
  const act = { id: "use", l: `Usar ${it.name}`, t: mg.attr || undefined };
  if (mg.dmg) { act.dmg = mg.dmg; act.foe = mg.foes || 1; if (mg.dt) act.dt = mg.dt; }
  if (mg.foe && mg.foe.length) { act.foe = mg.foes || 1; act.ap = mg.foe; }
  if (mg.heal || (mg.ally && mg.ally.length)) { act.ally = mg.allies || 1; act.self = 1; }
  if (mg.energy) { act.energy = mg.energy; act.ally = mg.allies || 1; act.self = 1; }
  if (mg.heal) act.heal = mg.heal;
  if (mg.ally && mg.ally.length) act.apAlly = mg.ally;
  if (mg.self && mg.self.length) act.apSelf = mg.self;
  if (mg.consume) act.consumeItem = true;
  if (mg.stopBleed) act.stopBleed = true;
  if (mg.cleanse) act.cleanse = mg.cleanse;
  act.note = !(act.energy || act.dmg || act.heal || act.foe || act.ally || act.apSelf);
  return act;
}

// item de cura: pode ir em você ou num aliado, com os extras de cada item
export function cureAct(it, fallback = 30){
  const c = it.cure || {};
  const act = { id: "use", l: `Usar ${it.name}`, heal: String(it.healPct ?? fallback), ally: 1, self: 1, stopBleed: true, consumeItem: true };
  if (c.cleanse) act.cleanse = c.cleanse;
  if (c.divine) act.divine = true;
  if (c.antidote) act.antidote = true;
  if (c.barrier) act.apAlly = [{ l: `Plumas de fênix (barreira ${c.barrier})`, absorb: c.barrier, min: 10 }];
  return act;
}

// ---------- texto auxiliar ----------
export function cdLabel(act){
  if (typeof act.cd === "number") return act.cd >= 60 ? `${act.cd / 60} h` : `${act.cd} min`;
  if (act.cd === "c") return "1x por combate";
  if (act.cd === "d") return "1x por dia";
  return "";
}

// ---- Bidente do Rei: "Absorver energia vital" só libera diante de uma criatura derrotada
// em que o portador causou dano (ele mesmo), ainda não absorvida e com energia vital.
const NO_VITAL = /morto|aut[ôo]mato|constructo|espectr|invoc|elemental/i;
export const hasVital = (c) => !(c.summon || c.drained || NO_VITAL.test(String(c.kind || "")));
export function drainTargets(list, meId){
  return (list || []).filter((c) => c && c.id !== meId && (c.damage || 0) >= maxDamageOf(c) && hasVital(c) && ((c.hitBy || {})[meId] || 0) > 0);
}
