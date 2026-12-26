// Medalhas do acampamento: 5 honras de Quíron (uma por atributo) e o pódio. Regras puras.
export const HONORS = [
  { attr: "forca", title: "Coragem", label: "Força", icon: "🦁" },
  { attr: "agilidade", title: "Destreza", label: "Agilidade", icon: "🪶" },
  { attr: "vigor", title: "Perseverança", label: "Vigor", icon: "🛡️" },
  { attr: "carisma", title: "Liderança", label: "Carisma", icon: "👑" },
  { attr: "intelecto", title: "Inteligência", label: "Intelecto", icon: "🦉" },
];
export const PLACE_BONUS = [
  { mark: "🥇", energy: 25, text: "+25 de Energia Divina máxima" },
  { mark: "🥈", hp: 10, text: "+10 no limite de vida" },
  { mark: "🥉", slots: 2, text: "+2 espaços no inventário" },
];
export const honorBonusText = (h) => `+1 de ${h.label}`;
export const honorMedal = (h) => `🎖️ Honra de Quíron: ${h.title}`;

// reconhece também as "menções honrosas" antigas
export const honorOf = (text) => (String(text).startsWith("🎖️") ? HONORS.find((h) => String(text).endsWith(h.title)) : null);
export const hasHonor = (ch) => (ch?.medals || []).some((m) => String(m).startsWith("🎖️"));
export const medalBonusText = (text) => {
  const h = honorOf(text);
  if (h) return honorBonusText(h);
  return PLACE_BONUS.find((p) => String(text).startsWith(p.mark))?.text || "";
};

// Só a primeira honra vale; cada colocação conta uma vez (medalhas repetidas não acumulam).
export function medalBonus(ch){
  const list = ch?.medals || [], out = { attr: {}, energy: 0, hp: 0, slots: 0 };
  if (!list.length) return out;
  const first = list.find((m) => String(m).startsWith("🎖️")), h = first && honorOf(first);
  if (h) out.attr[h.attr] = 1;
  PLACE_BONUS.forEach((p) => {
    if (!list.some((m) => String(m).startsWith(p.mark))) return;
    out.energy += p.energy || 0; out.hp += p.hp || 0; out.slots += p.slots || 0;
  });
  return out;
}

// best = { fichaId: { atributo: maior teste } }. O maior resultado escolhe primeiro;
// quem já ficou com uma honra sai da disputa e a próxima passa ao seguinte.
export function assignHonors(best, eligible, tiebreak = () => 0){
  const all = [];
  Object.entries(best || {}).forEach(([id, attrs]) => {
    if (!eligible(id) || !attrs || typeof attrs !== "object") return;
    HONORS.forEach((h) => { if (Number.isFinite(attrs[h.attr])) all.push({ attr: h.attr, id, v: attrs[h.attr] }); });
  });
  all.sort((a, b) => b.v - a.v || tiebreak(b.id) - tiebreak(a.id) || a.id.localeCompare(b.id));
  const out = {}, taken = new Set();
  all.forEach((e) => { if (!out[e.attr] && !taken.has(e.id)) { out[e.attr] = { id: e.id, v: e.v }; taken.add(e.id); } });
  return out;
}

// prêmios em dracmas
export const CTF_WIN_DRACHMAS = 60;
export const prizeFor = (place) => [300, 220, 160][place - 1] || (place <= 7 ? 90 : 50);
