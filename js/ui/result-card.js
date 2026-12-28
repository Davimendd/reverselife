// ============================================================
// REVERSE LIFE — cartão de resultado (poderes, presentes, itens, armas, consertos, curas)
// Mostra o que importa primeiro: acertou ou errou, quanto de dano ou cura, quem recebeu o quê.
// Os cálculos ficam recolhidos em "ver detalhes".
// ============================================================

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (n) => Math.max(0, Math.min(100, Math.round(n)));

// ---------- veredito do topo ----------
const VERDICTS = {
  crit:     { cls: "crit",     ico: "★", label: "CRÍTICO!",        sub: "20 natural: dano dobrado (triplo à distância)" },
  hit:      { cls: "hit",      ico: "✔", label: "ACERTOU",         sub: "" },
  miss:     { cls: "miss",     ico: "✖", label: "ERROU",           sub: "o golpe passa longe" },
  fumble:   { cls: "fumble",   ico: "☠", label: "FALHA CRÍTICA",   sub: "1 natural: o pior dos resultados" },
  resisted: { cls: "resisted", ico: "🛡", label: "RESISTIU",        sub: "o alvo segurou o efeito" },
  success:  { cls: "hit",      ico: "✔", label: "SUCESSO",         sub: "" },
  fail:     { cls: "miss",     ico: "✖", label: "FALHOU",          sub: "o efeito não se concretizou" },
  heal:     { cls: "heal",     ico: "✚", label: "CURA APLICADA",   sub: "" },
  applied:  { cls: "applied",  ico: "✦", label: "EFEITO APLICADO", sub: "" },
  repair:   { cls: "heal",     ico: "🔧", label: "CONSERTADO",     sub: "" },
  stopped:  { cls: "miss",     ico: "⏸", label: "INTERROMPIDO",    sub: "" }
};
export const verdictOf = (key, over = {}) => ({ ...(VERDICTS[key] || VERDICTS.applied), ...over });

// ---------- peças pequenas ----------
const chip = (tone, html, title) => `<span class="rc-chip ${tone}"${title ? ` title="${esc(title)}"` : ""}>${html}</span>`;

// efeito → etiqueta (verde se bom, vermelha se ruim) com duração
export function fxChip(f, now = Date.now()){
  const bad = !!f.bad;
  const bits = [];
  if (f.rounds != null) bits.push(`${f.rounds} rodadas`);
  if (f.until) { const m = Math.max(1, Math.round((f.until - now) / 60000)); bits.push(m >= 60 ? `${Math.round(m / 6) / 10} h` : `${m} min`); }
  if (f.acts) bits.push(`${f.acts} ${f.acts > 1 ? "ações" : "ação"}`);
  if (f.hits) bits.push(`${f.hits} ${f.hits > 1 ? "golpes" : "golpe"}`);
  if (f.absorb) bits.push(`barreira ${f.absorb}`);
  const tail = bits.length ? ` <small>${bits.join(" · ")}</small>` : "";
  return chip(bad ? "bad" : "good", `<i aria-hidden="true">${bad ? "▼" : "▲"}</i><span>${esc(f.l)}${tail}</span>`);
}

// medidor de dano: do valor anterior ao novo (vermelho = mais dano, verde = menos dano)
function meter(before, after){
  const a = pct(before), b = pct(after), lo = Math.min(a, b), hi = Math.max(a, b);
  const tone = b > a ? "dmg" : (b < a ? "heal" : "");
  return `<div class="rc-meter" role="img" aria-label="dano de ${a}% para ${b}%">
    <i class="base" style="width:${lo}%"></i>${tone ? `<i class="delta ${tone}" style="left:${lo}%;width:${hi - lo}%"></i>` : ""}
    <span class="rc-meter-txt">dano ${a}% <em>→</em> <b>${b}%</b></span></div>`;
}

const BADGES = {
  hit:     ["💥", "ATINGIDO"],
  crit:    ["★", "ATINGIDO EM CHEIO"],
  dodge:   ["💨", "ESQUIVOU"],
  resist:  ["🛡", "RESISTIU"],
  decoy:   ["🪞", "IMAGEM DESFEITA"],
  heal:    ["✚", "CURADO"],
  buff:    ["▲", "RECEBEU"],
  energy:  ["⚡", "ENERGIA"],
  applied: ["✦", "AFETADO"],
  repair:  ["🔧", "CONSERTADO"]
};

// bloco de um alvo (quem sofreu / recebeu o quê)
export function targetHtml(t, now = Date.now()){
  const [bi, bl] = BADGES[t.outcome] || BADGES.applied;
  const roleLabel = t.role === "self" ? "você" : "";
  const num = [];
  if (t.outcome === "hit" || t.outcome === "crit") {
    const shown = t.queued ? t.rolled : t.applied;
    if (t.hasDmg) num.push(`<div class="rc-big dmg"><b>${t.mon ? "" : "−"}${esc(shown)}${t.mon ? "" : "%"}</b><small>${t.mon ? "de dano" : "de vida"}</small></div>`);
  }
  if (t.heal > 0 && !t.mon) num.push(`<div class="rc-big heal"><b>+${esc(Math.min(t.heal, t.before ?? t.heal))}%</b><small>de cura</small></div>`);
  else if (t.heal > 0) num.push(`<div class="rc-big heal"><b>+${esc(t.heal)}</b><small>de cura</small></div>`);
  if (t.energy > 0) num.push(`<div class="rc-big energy"><b>${t.energy >= 999 ? "CHEIA" : `+${esc(t.energy)}`}</b><small>de energia divina</small></div>`);
  if (t.repair) num.push(`<div class="rc-big heal"><b>+${esc(t.repair.gained)}</b><small>de durabilidade</small></div>`);

  const chips = [];
  if (t.defense) chips.push(chip("mute", `🛡 defesa ${esc(t.defense.attrLabel)} <b>${esc(t.defense.total)}</b> contra ataque <b>${esc(t.defense.need)}</b>`));
  if (t.resist && !t.defense) chips.push(chip("mute", `🧠 resistência ${esc(t.resist.attrLabel)} <b>${esc(t.resist.total)}</b>${t.resist.contest ? "" : ` (precisa ${esc(t.resist.need)}+)`}`));
  if (t.absorbed > 0) chips.push(chip("info", `🛡 −${esc(t.absorbed)} absorvido pela armadura`));
  if (t.pierce) chips.push(chip("warn", "🖤 ignorou armadura"));
  if (t.amplified) chips.push(chip("warn", `${t.amplified < 2 ? "🎯" : "🐾"} ×${esc(String(t.amplified).replace(".", ","))} ${t.amplified < 2 ? "falha exposta" : "forma animal"}`));
  if (t.bled) chips.push(chip("bad", "🩸 começou a sangrar"));
  if (t.stopBleed) chips.push(chip("good", "🩹 sangramento estancado"));
  if (t.woke) chips.push(chip("good", "👁 recobrou a consciência"));
  if (t.phase) chips.push(chip("bad", `😈 Fase 2: ${esc(t.phase)}`));
  if (t.queued) chips.push(chip("warn", "⏳ aguardando aplicação"));
  (t.fx || []).forEach((f) => chips.push(fxChip(f, now)));
  (t.extra || []).forEach((x) => chips.push(chip(x.tone || "mute", x.html)));

  const showMeter = !t.mon && t.before != null && t.after != null && t.before !== t.after && !t.queued;
  const dead = t.dead ? `<div class="rc-dead">☠ ${t.mon ? "foi derrotado" : "caiu"}</div>` : "";
  const nothing = !num.length && !chips.length && !t.dead
    ? `<div class="rc-none">${t.outcome === "dodge" ? "o golpe não encostou" : t.outcome === "resist" ? "nenhum efeito" : "sem efeito"}</div>` : "";
  return `<section class="rc-t out-${esc(t.outcome)} role-${esc(t.role || "foe")}${t.dead ? " is-dead" : ""}">
    <header><span class="rc-name">${t.mon ? `${esc(t.ico || "👹")} ` : ""}${esc(t.name)}${roleLabel ? ` <em>${roleLabel}</em>` : ""}</span><span class="rc-badge ${esc(t.outcome)}"><i aria-hidden="true">${bi}</i>${bl}</span></header>
    ${num.length ? `<div class="rc-nums">${num.join("")}</div>` : ""}
    ${showMeter ? meter(t.before, t.after) : ""}
    ${dead}${nothing}
    ${chips.length ? `<div class="rc-chips">${chips.join("")}</div>` : ""}
  </section>`;
}

// dado do teste
function dieHtml(d){
  if (!d) return "";
  return `<div class="rc-die ${d.tone || ""}" aria-label="resultado do dado">
    <small>D${esc(d.sides || 20)}</small><b>${esc(d.face)}</b>
    ${d.bonus != null ? `<span>${d.bonus >= 0 ? "+" : "−"}${Math.abs(d.bonus)} = <em>${esc(d.total)}</em></span>` : ""}
    ${d.note ? `<span class="need">${esc(d.note)}</span>` : ""}
  </div>`;
}

// ---------- o cartão ----------
// {
//   title, sub, icon, accent?        cabeçalho
//   verdict: "hit"|"miss"|... | {cls, ico, label, sub}
//   die: {face, bonus, total, note, tone}
//   narr: "frase"
//   targets: [ {...targetHtml} ]
//   self: { title?, chips: [{tone, html}] }      o que aconteceu com quem usou
//   details: "<div>…</div>"                      cálculos (recolhidos)
// }
export function resultCardHtml(r){
  const v = typeof r.verdict === "string" ? verdictOf(r.verdict) : verdictOf(r.verdict && r.verdict.key, r.verdict || {});
  const now = Date.now();
  const targets = (r.targets || []);
  const groups = [];
  const foes = targets.filter((t) => (t.role || "foe") === "foe");
  const friends = targets.filter((t) => t.role === "ally" || t.role === "self");
  if (foes.length) groups.push(`<div class="rc-group"><h4>${foes.length > 1 ? "Alvos" : "Alvo"}</h4>${foes.map((t) => targetHtml(t, now)).join("")}</div>`);
  if (friends.length) groups.push(`<div class="rc-group"><h4>${friends.length > 1 ? "Quem recebeu" : "Recebeu"}</h4>${friends.map((t) => targetHtml(t, now)).join("")}</div>`);
  const selfChips = (r.self && r.self.chips || []).filter(Boolean);
  const selfBlock = selfChips.length ? `<div class="rc-group rc-self"><h4>${esc((r.self && r.self.title) || "Em você")}</h4><div class="rc-chips">${selfChips.map((c) => c.raw || chip(c.tone || "mute", c.html, c.title)).join("")}</div></div>` : "";
  return `<div class="rc rc-${esc(v.cls)}"${r.accent ? ` style="--rc-accent:${esc(r.accent)}"` : ""}>
    <header class="rc-head">${r.icon ? `<span class="rc-icon" aria-hidden="true">${r.icon}</span>` : ""}<span class="rc-title">${esc(r.title)}</span>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</header>
    <div class="rc-top">${dieHtml(r.die)}<div class="rc-verdict"><span class="rc-v-ico" aria-hidden="true">${v.ico}</span><b>${esc(v.label)}</b>${v.sub ? `<small>${esc(v.sub)}</small>` : ""}</div></div>
    ${r.narr ? `<p class="rc-narr">“${esc(r.narr)}”</p>` : ""}
    ${groups.join("")}${selfBlock}
    ${r.details ? `<details class="rc-more"><summary>ver detalhes</summary><div class="rc-more-body">${r.details}</div></details>` : ""}
  </div>`;
}

// ---------- conserto (Kit de Ferramentas) ----------
export function repairCardHtml({ kitName, pieceName, owner, before, after, hpMax, gained, wasBroken, kitLeft, kitMax, roll, self }){
  const t = {
    name: `${pieceName}${owner ? ` — ${owner}` : ""}`, role: "ally", outcome: "repair", repair: { gained },
    extra: [
      wasBroken ? { tone: "good", html: "✔ voltou a funcionar" } : null,
      after >= hpMax ? { tone: "good", html: "✨ como nova" } : null
    ].filter(Boolean)
  };
  const dur = `<div class="rc-meter rc-dur" role="img" aria-label="durabilidade de ${before} para ${after} de ${hpMax}">
    <i class="base" style="width:${pct(hpMax ? (before / hpMax) * 100 : 0)}%"></i>
    <i class="delta heal" style="left:${pct(hpMax ? (before / hpMax) * 100 : 0)}%;width:${pct(hpMax ? ((after - before) / hpMax) * 100 : 0)}%"></i>
    <span class="rc-meter-txt">durabilidade ${before} <em>→</em> <b>${after}</b> / ${hpMax}</span></div>`;
  const pips = Array.from({ length: kitMax || 0 }, (_, i) => `<i class="${i < kitLeft ? "on" : ""}"></i>`).join("");
  const body = targetHtml(t).replace('</section>', `${dur}</section>`);
  const calc = `<div class="pz-line">1d6 (${roll.die}) + ${roll.flat} + ${roll.perInt}×Intelecto (${roll.intelecto}) = <b>${roll.raw}</b>${roll.minApplied ? ` → mínimo ${roll.restored}` : ""}</div>
    <div class="pz-line">Durabilidade: ${before} + ${gained} = ${after} (máx. ${hpMax})</div>`;
  return `<div class="rc rc-heal rc-forge" style="--rc-accent:#e8782e">
    <header class="rc-head"><span class="rc-icon" aria-hidden="true">🔧</span><span class="rc-title">${esc(kitName)}</span><small>conserto</small></header>
    <div class="rc-top"><div class="rc-die heal"><small>1D6</small><b>${esc(roll.die)}</b><span>+${roll.flat + roll.perInt * roll.intelecto} = <em>${esc(roll.restored)}</em></span></div>
      <div class="rc-verdict"><span class="rc-v-ico" aria-hidden="true">🔧</span><b>CONSERTADO</b><small>${wasBroken ? "a peça estava quebrada" : "peça restaurada"}</small></div></div>
    <div class="rc-group"><h4>Peça</h4>${body}</div>
    <div class="rc-group rc-self"><h4>Kit</h4><div class="rc-chips">${chip(kitLeft > 0 ? "mute" : "warn", `<span class="rc-pips">${pips}</span> ${kitLeft}/${kitMax} usos`)}${kitLeft === 0 ? chip("warn", "o kit se esgotou") : ""}${self && self.length ? self.map((c) => chip(c.tone || "mute", c.html)).join("") : ""}</div></div>
    <details class="rc-more"><summary>ver detalhes</summary><div class="rc-more-body">${calc}</div></details>
  </div>`;
}

// ---------- cura direta (item de cura do inventário) ----------
export function healCardHtml({ itemName, who, before, after, stoppedBleed, pctApplied, by }){
  const t = { name: who, role: "ally", outcome: "heal", heal: pctApplied, before, after, hasDmg: false, stopBleed: !!stoppedBleed };
  return resultCardHtml({
    title: itemName, sub: by ? `usado por ${by}` : "", icon: "💉", verdict: "heal", targets: [t],
    details: `<div class="pz-line">Dano: ${before}% − ${pctApplied}% = ${after}%</div>`
  });
}

// ---------- janela avulsa (para quem não tem o modal de ação) ----------
let host = null;
export function showResultOverlay(html, { title = "resultado" } = {}){
  if (!host) {
    host = document.createElement("div");
    host.className = "modal-overlay hidden pz-modal rc-overlay";
    host.addEventListener("click", (e) => { if (e.target === host) close(); });
    document.body.appendChild(host);
  }
  const close = () => { host.classList.add("hidden"); host.innerHTML = ""; };
  host.innerHTML = `<div class="modal-card"><div class="terminal-bar"><div class="terminal-dots"><span></span><span></span><span></span></div>
    <span class="terminal-title">/bin/${esc(title)}</span><button class="modal-close" data-rc-close aria-label="Fechar">✕</button></div>
    <div class="modal-body">${html}<button class="roll-btn" data-rc-close><span class="roll-btn-text">FECHAR</span></button></div></div>`;
  host.classList.remove("hidden");
  host.querySelectorAll("[data-rc-close]").forEach((b) => b.addEventListener("click", close));
}
