// ============================================================
// REVERSE LIFE — regras de jogo (lógica pura, sem DOM nem Firebase)
// Atributos, estados do corpo, sangramento, testes de D20 e ervas.
// ============================================================

import { DISTRICT_BY_N } from "../hunger/hunger-data.js";
import { medalBonus } from "../champ/champ-medals.js";

export const ATTR_POINTS_TOTAL = 10;
export const ATTR_MAX = 5;

export const ATTRS = [
  { key: "forca", label: "Força", icon: "💪", desc: "Ações de força bruta, dano corpo a corpo e capacidade de carregar itens." },
  { key: "agilidade", label: "Agilidade", icon: "⚡", desc: "Reflexos, esquiva, ataques à distância e iniciativa." },
  { key: "vigor", label: "Vigor", icon: "🫀", desc: "Resistência física e fortitude. Cada ponto aumenta em 5% o limite de dano." },
  { key: "carisma", label: "Carisma", icon: "🗣️", desc: "Força de vontade, persuasão, diplomacia e resistência mental." },
  { key: "intelecto", label: "Intelecto", icon: "🧠", desc: "Raciocínio, conhecimento e poder de investigação." }
];

// passivas de distrito (sistema Jogos Vorazes): só valem com o sistema ligado na campanha aberta
let passivesOn = false;
export function setPassivesActive(on){ passivesOn = !!on; }
export function passiveOf(character){
  if (!passivesOn || !character || !character.district) return null;
  const d = DISTRICT_BY_N[character.district];
  return d ? d.passive : null;
}
export function passiveAttrBonus(character, key){
  const p = passiveOf(character);
  return (p && p.attr && p.attr[key]) || 0;
}
// níveis (Percy Jackson): um título por nível e uma escolha permanente entre 2 dons
export const LEVELS = ["Campista","Iniciado do Chalé","Aprendiz de Quíron","Escudeiro","Herói","Caçador de Monstros","Guardião da Colina","Veterano do Labirinto","Argonauta","Campeão do Olimpo","Flagelo de Titãs","Portador do Icor","Andarilho do Submundo","Voz do Oráculo","Lenda Viva","Escolhido dos Deuses","Constelação","Herdeiro do Olimpo","Semideus Supremo","Apoteose","Desperto","Guardião do Fogo de Héstia","Sentinela do Olimpo","Herói das Constelações","Domador de Quimeras","Matador de Hidras","Andarilho do Tártaro","Tecelão do Destino","Arauto das Moiras","Lâmina Celestial","Conquistador do Labirinto","Coroado de Louros","Herdeiro de Héracles","Sombra de Cronos","Guardião das Eras","Soberano dos Heróis","Eleito do Conselho","Quase Olimpiano","Imortal em Vigília","Lenda Primordial"];
export const levelTitle = (lv = 0) => (lv ? LEVELS[Math.min(lv, LEVELS.length) - 1] : "Recém-chegado");
export const PERKS = {
  lamina: { n: "Lâmina afiada", d: "+2 de dano nos seus golpes", v: 2 },
  couraca: { n: "Couraça", d: "-2 de dano em cada golpe recebido (mínimo 1)", v: 2 },
  mira: { n: "Olho de caçador", d: "+1 nas rolagens de ataque", v: 1 },
  esquiva: { n: "Pés ligeiros", d: "+1 nas rolagens de defesa", v: 1 },
  foco: { n: "Mente focada", d: "poderes e presentes custam 5% menos energia", v: 0.05 },
  ritmo: { n: "Sangue pulsante", d: "recargas 5% mais curtas", v: 0.05 },
  cura: { n: "Mãos de Apolo", d: "+3 nas curas dos seus poderes e itens mágicos", v: 3 },
  nemesis: { n: "Fúria de Nêmesis", d: "+4 de dano enquanto você estiver com metade da vida ou menos", v: 4, novo: true },
  abertura: { n: "Primeiro sangue", d: "+5 de dano contra um alvo ainda ileso", v: 5, novo: true },
  carrasco: { n: "Fio das Moiras", d: "+4 de dano contra um alvo com metade da vida ou menos", v: 4, novo: true },
  gigantes: { n: "Matador de gigantes", d: "+3 de dano contra monstros", v: 3, novo: true },
  muralha: { n: "Última muralha", d: "com metade da vida ou menos, -3 de dano por golpe recebido", v: 3, novo: true },
  veu: { n: "Véu da Névoa", d: "-3 de dano de golpes mágicos", v: 3, novo: true },
  destino: { n: "Dado viciado de Tique", d: "seu acerto crítico nos ataques começa 1 número antes (19, 18...)", v: 1, novo: true },
  trovao: { n: "Golpe trovejante", d: "+6 de dano nos seus acertos críticos", v: 6, novo: true },
};
export const PAIRS = ("lamina/couraca mira/esquiva foco/ritmo cura/lamina couraca/mira esquiva/foco ritmo/cura lamina/mira couraca/esquiva mira/foco esquiva/ritmo foco/cura ritmo/lamina cura/couraca lamina/esquiva couraca/foco mira/ritmo esquiva/cura foco/lamina ritmo/couraca" + " nemesis/muralha abertura/carrasco veu/gigantes destino/trovao nemesis/abertura muralha/veu carrasco/gigantes trovao/nemesis abertura/muralha destino/carrasco veu/nemesis gigantes/abertura muralha/trovao carrasco/veu nemesis/gigantes destino/abertura trovao/veu muralha/carrasco gigantes/trovao abertura/nemesis").split(" ").map((p) => p.split("/"));
export function levelPerks(ch){
  const out = Object.fromEntries(Object.keys(PERKS).map((k) => [k, 0]));
  const u = ch?.upgrades || {};
  PAIRS.forEach((pair, i) => { const k = pair[(u.picks || {})[i + 1]]; if (k && i < (u.level || 0)) out[k] += PERKS[k].v; });
  return out;
}

export function maxExtra(character){
  const p = passiveOf(character);
  return ((p && p.maxDmg) || 0) + (character && !character.hpMax ? medalBonus(character).hp + (character.upgrades?.hp || 0) : 0);
}

// valor base do atributo (a passiva do distrito entra aqui: vale em testes, dano, carga e vida)
export function attrValue(character, key){
  const v = character && character.attrs ? Number(character.attrs[key]) : 0;
  return (Number.isFinite(v) ? v : 0) + passiveAttrBonus(character, key) + (medalBonus(character).attr[key] || 0) + (character?.upgrades?.attrs?.[key] || 0);
}

// Modificadores temporários de ficha também afetam os cálculos derivados do atributo.
export function activeAttrEffectBonus(character, key, now = Date.now()){
  // armaduras e escudos equipados (e inteiros) também somam ou tiram atributo
  const gear = ((character && character.items) || []).reduce((sum, it) => sum + (it.def?.equipped && !it.def.broken ? Number(it.def.m?.[key]) || 0 : 0), 0);
  return gear + ((character && character.fx) || []).reduce((sum, fx) => {
    if (!fx || (fx.until && fx.until <= now) || (fx.limit && fx.limit <= now)) return sum;
    const n = Number(fx.m && fx.m[key]);
    return sum + (Number.isFinite(n) ? n : 0);
  }, 0);
}

export function effectiveAttrValue(character, key, now = Date.now()){
  return attrValue(character, key) + activeAttrEffectBonus(character, key, now);
}

export function validateAttrs(attrs){
  const values = ATTRS.map((a) => Number(attrs[a.key]) || 0);
  const total = values.reduce((s, v) => s + v, 0);
  if (values.some((v) => v < 0 || v > ATTR_MAX)) return { ok: false, total, error: `cada atributo vai de 0 a ${ATTR_MAX}.` };
  if (total !== ATTR_POINTS_TOTAL) return { ok: false, total, error: `distribua exatamente ${ATTR_POINTS_TOTAL} pontos (faltam ${ATTR_POINTS_TOTAL - total}).` };
  return { ok: true, total };
}

// ---------- vida / estados do corpo ----------
// impostor revelado: bônus base + extra conforme a Corrupção
// k = Corrupção (0 a 100) no momento da revelação
export const impStats = (k = 0) => ({
  pct: 1.7 + 0.8 * k / 100,                 // vida, dano e cura dos poderes: ×1,7 a ×2,5
  dr: 12 + Math.round(18 * k / 100),        // redução por golpe: 12 a 30
  marks: `${3 + Math.floor(k / 33)}d8`,     // dano extra nas marcas: 3d8 a 6d8
  punch: `${3 + Math.floor(k / 50)}d8`,     // soco: 3d8 a 5d8
});
export const impPct = (c) => (c && c.impostor ? impStats(c.impostor.c || 0).pct : 1);
export const impDr = (c) => (c && c.impostor ? impStats(c.impostor.c || 0).dr : 0);

export function maxDamageOf(character, now = Date.now()){
  // monstros do bestiário têm vida própria (hpMax); fichas usam 100% + 5 por ponto de Vigor efetivo
  if (character && character.hpMax > 0) return character.hpMax;
  return Math.round((100 + 5 * Math.max(0, effectiveAttrValue(character, "vigor", now)) + maxExtra(character)) * impPct(character));
}

// Normal / Mancando / No Chão — os limites acompanham o Vigor efetivo
export function bodyState(damage, character, now = Date.now()){
  const v = Math.max(0, effectiveAttrValue(character, "vigor", now));
  const ex = maxExtra(character);
  const max = maxDamageOf(character, now);
  const bonus = max - 100; // os limites acompanham a vida extra
  if (damage >= max) return { key: "morto", label: "Morto", icon: "☠️", desc: "O personagem não resistiu." };
  if (damage > 80 + bonus) return { key: "chao", label: "No Chão", icon: "🧎", desc: "Não consegue nem andar: só se arrasta ou é carregado por outro jogador (que terá movimento limitado)." };
  if (damage > 50 + bonus) return { key: "mancando", label: "Mancando", icon: "🦯", desc: "Movimento limitado, precisa de ajuda para concluir algumas ações e luta em desvantagem." };
  return { key: "normal", label: "Normal", icon: "🧍", desc: "Apto a qualquer ação e a lutar normalmente, com apenas limitações narrativas se necessário." };
}

// ---------- sanidade ----------
export const SANITY_MAX = 100;
export const INSANE_DESC = "Perdeu completamente o juízo: não consegue lutar direito, pode ferir os próprios colegas e chama atenção.";

// ---------- sangramento (1h, 5% a cada 10 min, total 30%) ----------
export const BLEED_TICK_MS = 10 * 60 * 1000;
export const BLEED_TICKS = 6;
export const BLEED_TICK_DAMAGE = 5;

export function bleedProgress(bleeding, now){
  if (!bleeding) return null;
  const elapsed = Math.min(BLEED_TICKS, Math.max(0, Math.floor((now - bleeding.startedAt) / BLEED_TICK_MS)));
  const msLeft = Math.max(0, bleeding.startedAt + BLEED_TICKS * BLEED_TICK_MS - now);
  return { elapsedTicks: elapsed, appliedTicks: bleeding.ticksApplied || 0, msLeft };
}

// devolve null quando não há nada a aplicar; senão o patch a gravar
export function computeBleedTicks(character, now){
  const b = character.bleeding;
  if (!b) return null;
  const { elapsedTicks, appliedTicks } = bleedProgress(b, now);
  if (elapsedTicks <= appliedTicks) return null;

  const n = elapsedTicks - appliedTicks;
  const max = maxDamageOf(character);
  const oldDamage = Math.min(max, Math.max(0, Math.round(character.damage || 0)));
  const newDamage = Math.min(max, oldDamage + n * BLEED_TICK_DAMAGE);
  const finished = elapsedTicks >= BLEED_TICKS || newDamage >= max;

  return {
    patch: {
      damage: newDamage,
      bleeding: finished ? null : { startedAt: b.startedAt, ticksApplied: elapsedTicks }
    },
    ticks: n, finished, oldDamage, newDamage, max
  };
}

// ---------- testes de D20 ----------
export const D20_TESTS = {
  normal: { label: "Normal", min: 10 },
  dificil: { label: "Difícil", min: 15 },
  arriscado: { label: "Arriscado", min: 18 }
};

// attrKey = null → d20 puro; testKey = null → sem teste (só o resultado)
// disadvantage (true ou o motivo, ex.: "Mancando") → rola 2d20 e fica com o menor
export function rollD20(attrKey, attrBonus, testKey, rng = Math.random, disadvantage = false, advantage = false){
  const roll = () => 1 + Math.floor(rng() * 20);
  if (advantage && disadvantage) advantage = disadvantage = false;   // uma anula a outra
  const rolls = disadvantage || advantage ? [roll(), roll()] : [roll()];
  const die = advantage ? Math.max(...rolls) : Math.min(...rolls);
  const bonus = attrKey ? attrBonus : 0;
  const total = die + bonus;
  const test = testKey && D20_TESTS[testKey] ? D20_TESTS[testKey] : null;
  return { die, rolls, disadvantage: !!disadvantage, advantage: !!advantage, disadvantageReason: typeof disadvantage === "string" ? disadvantage : "", bonus, total, attrKey, test, success: test ? total >= test.min : null };
}

export function d20Message(r){
  const attr = r.attrKey ? ATTRS.find((a) => a.key === r.attrKey) : null;
  const dice = r.advantage ? `2d20 com vantagem (${r.rolls.join(" e ")} → vale o maior: ${r.die})` : r.disadvantage ? `2d20 (${r.rolls.join(" e ")} → vale o menor: ${r.die})` : `1d20 (${r.die})`;
  const calc = attr ? `${dice} + ${attr.label} (${r.bonus}) = ${r.total}` : (r.disadvantage ? `${dice} = ${r.total}` : `1d20 = ${r.die}`);
  const dis = r.disadvantage ? ` — com desvantagem${r.disadvantageReason ? ` (${r.disadvantageReason})` : ""}` : "";
  if (!r.test) return calc + dis;
  return `${calc}${dis} — teste ${r.test.label} (≥${r.test.min}): ${r.success ? "SUCESSO" : "FALHA"}`;
}

// ---------- carga (só em campanhas D20): 5 itens + 2 por ponto de Força ----------
export const CARRY_BASE = 5;
export const CARRY_PER_STRENGTH = 2;
export function carryCapacity(character){
  const bonus = ((character && character.items) || []).reduce((s, it) => s + (Number(it.capBonus) || 0), 0);
  return CARRY_BASE + CARRY_PER_STRENGTH * attrValue(character, "forca") + bonus + medalBonus(character).slots;
}
// itens "vestidos" (ex.: mochila) não ocupam espaço
export function itemsCarried(items){
  return (items || []).reduce((sum, it) => sum + (it.noSlot ? 0 : (Number(it.quantity) || 0)), 0);
}

// ---------- ervas ----------
export const HERBS = {
  erva_verde: { label: "Erva Verde", icon: "🌿", short: "verde" },
  erva_vermelha: { label: "Erva Vermelha", icon: "🌺", short: "vermelha" },
  erva_azul: { label: "Erva Azul", icon: "🫐", short: "azul" }
};
export const HERB_SANITY_RESTORE = 20;

// misturas: 2 ervas = +25% de eficiência, 3 ervas = +35% (valores arredondados)
export const HERB_MIX_BONUS = { 2: 25, 3: 35 };
export function herbMixBonus(types){ return HERB_MIX_BONUS[types.length] || 0; }
const boosted = (base, bonus) => Math.round(base * (100 + bonus) / 100);

// efeitos de 1 a 3 ervas: cura (vida), para sangramento, sanidade restaurada
// healPct = % de cura base da campanha (itens de cura); a mistura aplica o bônus por cima
export function herbEffect(types, healPct = 0){
  const has = (t) => types.includes(t);
  const bonus = herbMixBonus(types);
  return {
    heal: has("erva_verde"),
    healAmount: has("erva_verde") ? boosted(healPct, bonus) : 0,
    stopBleed: has("erva_vermelha"),
    sanity: has("erva_azul") ? boosted(HERB_SANITY_RESTORE, bonus) : 0,
    bonus,
    mixed: types.length > 1
  };
}

export function herbEffectText(types, healPct){
  const e = herbEffect(types, healPct);
  const parts = [];
  if (e.heal) parts.push(`restaura ${e.healAmount}% de vida`);
  if (e.stopBleed) parts.push("para o sangramento");
  if (e.sanity) parts.push(`restaura ${e.sanity}% de sanidade`);
  if (types.length === 1 && types[0] === "erva_verde") parts.push("não impede o sangramento");
  return parts.join(", ");
}

// vantagem/desvantagem vinda de efeitos ativos: kind = "adv" | "dis"
export function fxRollFlag(ch, kind, keys, now = Date.now()){
  return ((ch && ch.fx) || []).some((f) => !(f.until && f.until <= now) && !(f.limit && f.limit <= now) && (f[kind] || []).some((k) => keys.includes(k)));
}
