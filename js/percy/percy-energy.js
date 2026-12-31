import { levelPerks } from "../base/rules.js";
// Energia Divina: stamina dos semideuses. Funções puras.
import { attrValue } from "../base/rules.js";
import { medalBonus } from "../champ/champ-medals.js";

export const ENERGY_BASE = 100, ENERGY_PER_CHA = 5, ENERGY_REFILL_MS = 5 * 3600000, ULT_COST = 85;

// relíquias de energia: basta carregar no inventário; cada tipo conta uma vez
export function itemEnergyBonus(char){
  const seen = new Map();
  (char.items || []).forEach((it) => { if (it.energyMax && (it.quantity ?? 1) > 0) seen.set(it.key || it.id, it.energyMax); });
  return [...seen.values()].reduce((a, b) => a + b, 0);
}
export const energyMax = (char) => Math.max(0, ENERGY_BASE + ENERGY_PER_CHA * (Number(attrValue(char, "carisma")) || 0) + itemEnergyBonus(char) + medalBonus(char).energy);

// guardamos o quanto foi gasto e quando; a barra enche por inteiro em 5 horas
export function energyUsed(char, now = Date.now()){
  const e = char.energy;
  if (!e) return 0;
  const max = energyMax(char);
  return Math.max(0, Math.min(max, e.used) - max * Math.max(0, now - e.at) / ENERGY_REFILL_MS);
}
export const energyNow = (char, now = Date.now()) => Math.floor(energyMax(char) - energyUsed(char, now));
export const spendEnergy = (char, cost, now = Date.now()) => ({ used: Math.min(energyMax(char), energyUsed(char, now) + (cost >= (char.impostor ? 43 : 85) && cost < 999 && (char.fx || []).some((f) => f.freeUlt) ? 0 : cost)), at: now });
export const gainEnergy = (char, amount, now = Date.now()) => ({ used: Math.max(0, energyUsed(char, now) - amount), at: now });

const avg = (dice) => {
  const m = /(\d*)d(\d+)(?:\s*\+\s*(\d+))?/.exec(String(dice || ""));
  return m ? (Number(m[1]) || 1) * (Number(m[2]) + 1) / 2 + Number(m[3] || 0) : Number(dice) || 0;
};
const round5 = (n) => Math.round(n / 5) * 5;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// peso da ação: dano, cura, número de alvos e efeitos
function weight(act){
  const spread = (n) => 1 + 0.2 * ((n || 1) - 1);
  const fx = [...(act.ap || []), ...(act.apAlly || []), ...(act.apSelf || [])];
  return avg(act.dmg) * spread(act.foe) + avg(act.heal || act.healS) * spread(act.ally)
    + fx.length * 5 + (fx.some((f) => f.blockAction) ? 10 : 0) + (fx.some((f) => f.absorb || f.dr) ? 5 : 0);
}

// custos fixos: o reforço de dano não encarece as habilidades
const FIXED = {"descarga:b":35,"correntes:c":30,"egide_t:b":25,"asas_eolo:b":30,"descarga:a":30,"correntes:a":25,"correntes:b":25,"ira:a":85,"egide_t:a":20,"asas_eolo:a":15,"selo_trovao:a":15,"selo_trovao:b":35,"pressao:a":30,"mares:a":25,"cataclismo:a":85,"tridente:a":15,"tridente:b":20,"tridente:c":10,"perola:a":25,"perola:b":15,"manopla_abismo:a":20,"maos:a":25,"manto:a":25,"julgamento:a":85,"bidente:a":15,"bidente:b":30,"bidente:c":10,"elmo_trevas:a":15,"anima:a":10,"anima:b":10,"grilhoes:a":25,"veu:a":25,"encruzilhada:a":85,"chave:a":10,"chave:b":10,"lamparina:a":15,"lamparina:b":10,"grimorio_h:a":15,"grimorio_h:b":20,"grimorio_h:c":10,"raizes:a":25,"essencia:a":25,"mae_terra:a":85,"foice:a":15,"foice:b":10,"semente:a":20,"manto_est:a":20,"furia:a":25,"furia:b":25,"furia:c":20,"resist_g:b":25,"carnificina:c":35,"lanca_d:c":30,"elmo_c:b":25,"bracadeiras:c":20,"resist_g:a":30,"carnificina:a":85,"carnificina:b":20,"lanca_d:a":15,"lanca_d:b":20,"elmo_c:a":15,"bracadeiras:a":15,"bracadeiras:b":25,"flecha:a":25,"asclepio:a":25,"apoteose_solar:a":85,"arco_delfos:a":15,"arco_delfos:b":20,"lira:a":15,"lira:b":15,"laurel:a":15,"refracao:a":25,"passagem:a":25,"apoteose_arco:a":85,"arco_pris:a":15,"arco_pris:b":15,"pingente:a":10,"pingente:b":10,"espelho_c:a":20,"metamorfose_f:a":25,"encantamento:a":25,"grande_feitico:a":85,"cajado_m:a":15,"cajado_m:b":15,"frasco:a":15,"grimorio_e:a":15,"grimorio_e:b":25,"grimorio_e:c":15,"punhos:a":25,"magnetismo:a":25,"magnetismo:b":25,"grande_forja:a":85,"martelo:a":15,"martelo:b":20,"automato:a":10,"automato:b":15,"manoplas:a":20,"encanto:a":25,"coracao:a":25,"coracao:b":20,"coracao:c":20,"fios:a":35,"rosa:d":20,"espelho_n:c":20,"euforia:a":85,"adaga_eros:a":15,"adaga_eros:b":20,"rosa:a":10,"rosa:b":10,"espelho_n:a":15,"espelho_n:b":10,"velocidade:a":25,"maos_lig:a":25,"transcendencia:a":85,"talarias:a":10,"caduceu:a":10,"caduceu:b":10,"adagas_l:a":10,"adagas_l:b":15,"delirio:a":25,"vinhas:a":25,"orgia:a":85,"tirso:a":15,"tirso:b":15,"mascara_t:a":15,"mascara_t:b":15,"calice:a":20,"calice:b":15,"analise:a":25,"analise:b":20,"arsenal:b":10,"arsenal:c":10,"arsenal:d":15,"coruja:a":20,"coruja:b":10,"coruja:c":15,"coruja:d":5,"elmo_coruja:b":15,"elmo_coruja:c":20,"elmo_coruja:d":30,"arsenal:a":25,"campo_perfeito:a":85,"egide_a:a":20,"egide_a:b":25,"egide_a:c":15,"lanca_p:a":15,"lanca_p:b":15,"lanca_p:c":15,"elmo_coruja:a":15,"sonolencia:a":25,"ilusao_s:a":25,"pesadelo:a":85,"cajado_h:a":15,"cajado_h:b":15,"cajado_h:c":25,"mascara_m:a":15,"mascara_m:b":15,"mascara_m:c":10,"ampulheta:a":20,"ampulheta:b":10,"ampulheta:c":15,"metamorfose_o:a":25,"metamorfose_o:b":25,"metamorfose_o:c":25,"arquitetura:a":25,"arquitetura:b":25,"arquitetura:c":25,"criador:a":85,"mascara_mf:a":15,"tear:a":20,"tear:b":20,"tear:c":15,"espelho_o:a":10,"espelho_o:b":10,"espelho_o:c":25};
export function energyCost(kind, entry, act, item, char){
  const n = baseCost(kind, entry, act, item);
  const c = Math.ceil(n * (1 - levelPerks(char).foco));
  return char?.impostor && /^(comum|ultimate|presente)$/.test(kind) ? Math.ceil(c / 2) : c;
}
function baseCost(kind, entry, act, item){
  if (entry && act && FIXED[`${entry.id}:${act.id}`] != null) return FIXED[`${entry.id}:${act.id}`];
  if (kind === "ultimate") return entry.acts[0] === act ? ULT_COST : 20;
  if (kind === "comum") return clamp(round5(18 + weight(act) * 0.8), 25, 40);
  if (kind === "presente") return clamp(round5(8 + weight(act) * 1.1), 10, 40);
  // objetos mágicos (armas, curas e consumíveis de uso único não gastam)
  if (kind === "item" && item && item.mg && !item.mg.consume && !item.mg.energy && !item.mg.free) return ({ 1: 10, 2: 20, 3: 30 })[item.tier || 2];
  return 0;
}
