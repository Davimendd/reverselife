// Regras das missões divinas: raridades, sorteio e chamado de sangue. O catálogo fica em joint-missions.js.
export const MISSION_TIERS = {
  comum: { label: "Comum", reward: 10, minLetters: 20, icon: "▫️" },
  rara: { label: "Rara", reward: 30, minLetters: 40, icon: "🔷" },
  lendaria: { label: "Lendária", reward: 50, minLetters: 60, icon: "🌟" },
};

// Chance de cada raridade no sorteio (em %).
export const TIER_WEIGHTS = { comum: 60, rara: 30, lendaria: 10 };
export const RECENT_LIMIT = 20;   // quantos títulos ficam fora do sorteio (mesmo limite das regras)

// Sorteia primeiro a raridade, depois uma missão dela que não tenha saído há pouco.
export function pickMission(pool, recent = [], random = Math.random) {
  let roll = random() * 100, tier = "comum";
  for (const [id, weight] of Object.entries(TIER_WEIGHTS)) { if (roll < weight) { tier = id; break; } roll -= weight; }
  const ofTier = pool.filter((x) => x.tier === tier), fresh = ofTier.filter((x) => !recent.includes(x.title));
  const list = fresh.length ? fresh : ofTier;
  return list[Math.floor(random() * list.length)];
}

// Histórico de títulos já sorteados, contando a missão atual.
export function recentTitles(state) {
  const list = [...(state?.recent || [])], current = state?.mission?.title;
  if (current && !list.includes(current)) list.push(current);
  return list.slice(-RECENT_LIMIT);
}

// Chamado de sangue: +50% quando a missão é do pai ou mãe divino da ficha.
export const isBloodCall = (character, mission) => !!mission && character?.percy?.god === mission.godId;
export const bloodBonus = (character, mission) => (isBloodCall(character, mission) ? MISSION_TIERS[mission.tier].reward / 2 : 0);

const MOTHERS = ["demeter", "atena", "hecate", "circe", "afrodite", "iris"];
export const bloodCallText = (godId) => (MOTHERS.includes(godId) ? "Sua mãe está chamando" : "Seu pai está chamando");

// Missão em conjunto começada e incompleta ganha metade do intervalo, uma única vez.
export function extendedState(state, now) {
  if (!state?.mission?.parts || state.completed || state.extended || !Object.keys(state.done || {}).length) return null;
  return { ...state, extended: true, nextAt: now + state.intervalMinutes * 30000 };
}

// Deuses que só aparecem nas missões (ainda não têm ficha de poderes em olympus-data.js).
export const MISSION_GODS = [
  { id:"hera", n:"Hera", ico:"🦚", color:"#4fb3a9" },
  { id:"artemis", n:"Ártemis", ico:"🏹", color:"#b8c9e8" },
  { id:"hestia", n:"Héstia", ico:"🔥", color:"#e8884a" },
  { id:"nemesis", n:"Nêmesis", ico:"⚖️", color:"#a8324a" },
  { id:"nike", n:"Nike", ico:"🏆", color:"#d9c36a" },
  { id:"tique", n:"Tique", ico:"🍀", color:"#5fbf6a" },
  { id:"persefone", n:"Perséfone", ico:"🌺", color:"#d46a9f" },
  { id:"pa", n:"Pã", ico:"🌿", color:"#7a9e4a" },
];
