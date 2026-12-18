// Energia Divina: stamina dos semideuses. Funções puras.
import { attrValue } from "./rules.js";

export const ENERGY_BASE = 100, ENERGY_PER_CHA = 5, ENERGY_REFILL_MS = 5 * 3600000, ULT_COST = 85, ITEM_BONUS_CAP = 60;

// relíquias de energia: basta carregar no inventário; cada tipo conta uma vez
export function itemEnergyBonus(char){
  const seen = new Map();
  (char.items || []).forEach((it) => { if (it.energyMax && (it.quantity ?? 1) > 0) seen.set(it.key || it.id, it.energyMax); });
  return Math.min(ITEM_BONUS_CAP, [...seen.values()].reduce((a, b) => a + b, 0));
}
export const energyMax = (char) => Math.max(0, ENERGY_BASE + ENERGY_PER_CHA * (Number(attrValue(char, "carisma")) || 0) + itemEnergyBonus(char));

// guardamos o quanto foi gasto e quando; a barra enche por inteiro em 5 horas
export function energyUsed(char, now = Date.now()){
  const e = char.energy;
  if (!e) return 0;
  const max = energyMax(char);
  return Math.max(0, Math.min(max, e.used) - max * Math.max(0, now - e.at) / ENERGY_REFILL_MS);
}
export const energyNow = (char, now = Date.now()) => Math.floor(energyMax(char) - energyUsed(char, now));
export const spendEnergy = (char, cost, now = Date.now()) => ({ used: Math.min(energyMax(char), energyUsed(char, now) + cost), at: now });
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

export function energyCost(kind, entry, act, item){
  if (kind === "ultimate") return entry.acts[0] === act ? ULT_COST : 20;
  if (kind === "comum") return clamp(round5(18 + weight(act) * 0.8), 25, 40);
  if (kind === "presente") return clamp(round5(8 + weight(act) * 1.1), 10, 40);
  // objetos mágicos (armas, curas e consumíveis de uso único não gastam)
  if (kind === "item" && item && item.mg && !item.mg.consume && !item.mg.energy) return ({ 1: 10, 2: 20, 3: 30 })[item.tier || 2];
  return 0;
}
