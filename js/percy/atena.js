// Atena: poleiro da coruja (estado da companheira na ficha)
const owlSvg = `<svg viewBox="0 0 80 88" aria-hidden="true"><path class="wing l" d="M20 34Q2 52 14 74Q24 66 28 54Z"/><path class="wing r" d="M60 34Q78 52 66 74Q56 66 52 54Z"/><path class="body" d="M40 10Q54 10 66 4Q64 16 66 30Q68 74 40 80Q12 74 14 30Q16 16 14 4Q26 10 40 10Z"/><circle class="disc" cx="29" cy="30" r="12"/><circle class="disc" cx="51" cy="30" r="12"/><circle class="eye" cx="29" cy="30" r="5"/><circle class="eye" cx="51" cy="30" r="5"/><path class="beak" d="M36 38h8l-4 9Z"/><path class="feather" d="M30 54q5 5 10 0q5 5 10 0M34 64q6 5 12 0"/></svg>`;

export function atenaRoost(character, owl){
  let info = `<b>O poleiro está vazio</b><small>Use “Chamar a coruja” para liberar as utilidades.</small>`;
  if (owl) {
    const max = owl.hpMax || 45, hp = Math.max(0, max - (owl.damage || 0)), min = Math.max(1, Math.ceil((owl.summon.expiresAt - Date.now()) / 60000)), left = owl.actsLeft ?? 5;
    info = `<b>Coruja em campo</b><div class="owl-hp" role="meter" aria-label="vida da coruja" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${hp}"><i style="width:${hp / max * 100}%"></i></div><small>${hp}/${max} de vida, some em ${min} min</small><div class="owl-acts" role="img" aria-label="${left} de 5 ataques restantes">${Array.from({ length: 5 }, (_, i) => `<i class="${i < left ? "" : "spent"}"></i>`).join("")}</div>`;
  }
  return `<section class="sheet-section pz-section"><div class="owl-roost ${owl ? "awake" : ""}">${owlSvg}<div>${info}</div></div></section>`;
}
