// Quem o monstro vai atacar: indicações, sorteio ponderado e regra de não repetir alvo.
// Só o narrador vê. Não grava nada: quem salva "lastTargets" é a execução do ataque.

const BASE = 10;                       // toda ficha de pé pode ser sorteada
const BIG_THREE = ["zeus", "poseidon", "hades"];
export const REASONS = {
  sangue:  { ico: "⚡", l: "Filho dos Três Grandes", w: 15 },
  dano:    { ico: "🎯", l: "Mais o feriu na rodada", w: 20 },
  fraco:   { ico: "🩸", l: "Presa quase caindo", w: 10 },
  rico:    { ico: "🪙", l: "Mais dracmas", w: 10 },
  nivel:   { ico: "⭐", l: "Maior nível", w: 10 },
  rancor:  { ico: "💢", l: "Mais o feriu na luta", w: 8 },
  inteiro: { ico: "💚", l: "Saúde intacta", w: 8 },
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);

// dano causado por uma ficha desde o começo da rodada dos jogadores (roundBase é gravado na virada)
const roundDmg = (m, id) => Math.max(0, ((m.hitBy || {})[id] || 0) - ((m.roundBase || {})[id] || 0));

// alvos que repetiriam o último ataque; libera o necessário quando não há outra opção
export function barredTargets(monster, alive, slots){
  const last = (monster.lastTargets || []).filter((id) => alive.some((c) => c.id === id));
  return new Set(last.slice(0, Math.max(0, alive.length - slots)));
}

// env: { godId(c), maxHp(c), out: [ids fora do combate], charmedBy: [ids que o monstro não pode atacar], slots }
export function analyzeTargets(monster, chars, env){
  const alive = chars.filter((c) => !c.isMonster && (c.damage || 0) < env.maxHp(c)
    && !(env.out || []).includes(c.id) && !(env.charmedBy || []).includes(c.id));
  const barred = barredTargets(monster, alive, env.slots || 1);
  const top = (fn) => { const best = Math.max(0, ...alive.map(fn)); return (c) => best > 0 && fn(c) === best; };
  const checks = {
    sangue: (c) => BIG_THREE.includes(env.godId(c)),
    dano: top((c) => roundDmg(monster, c.id)),
    fraco: (c) => (c.damage || 0) >= env.maxHp(c) * 0.7,
    rico: top((c) => Math.floor(Number(c.drachmas) || 0)),
    nivel: top((c) => c.upgrades?.level || 0),
    rancor: top((c) => (monster.hitBy || {})[c.id] || 0),
    inteiro: (c) => !(c.damage > 0),
  };
  const list = alive.map((c) => {
    const reasons = Object.keys(REASONS).filter((k) => checks[k](c));
    const weight = barred.has(c.id) ? 0 : reasons.reduce((s, k) => s + REASONS[k].w, BASE);
    return { c, reasons, weight, barred: barred.has(c.id) };
  });
  const total = list.reduce((s, x) => s + x.weight, 0);
  list.forEach((x) => { x.chance = total ? Math.round((x.weight / total) * 100) : 0; });
  return { list: list.sort((a, b) => b.weight - a.weight), barred };
}

// sorteia "n" fichas diferentes, cada uma proporcional ao seu peso
export function drawTargets(list, n, rng = Math.random){
  const pool = list.filter((x) => x.weight > 0), out = [];
  while (out.length < n && pool.length) {
    let r = rng() * pool.reduce((s, x) => s + x.weight, 0);
    let i = pool.findIndex((x) => (r -= x.weight) < 0);
    if (i < 0) i = pool.length - 1;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

const face = (x, cls = "mt-face") => `<span class="${cls}" aria-hidden="true">${x.photoUrl ? `<img src="${esc(x.photoUrl)}" alt="">` : esc(String(x.fullName || "?").trim().charAt(0).toUpperCase())}</span>`;

const row = (x, best) => `<button type="button" class="mt-row ${x.barred ? "barred" : ""}" data-mt-pick="${esc(x.c.id)}" ${x.barred ? "disabled" : ""}>
  ${face(x.c)}
  <span class="mt-name"><b>${esc(x.c.fullName)}</b><span class="mt-tags">${x.barred ? `<em class="mt-no">🚫 alvo do último ataque</em>` : ""}${x.reasons.map((k) => `<em class="mt-${k}">${REASONS[k].ico} ${REASONS[k].l}</em>`).join("")}</span></span>
  <span class="mt-chance">${x.barred ? "—" : `${x.chance}%`}</span>
  <span class="mt-thread" aria-hidden="true"><i style="width:${best ? Math.round((x.chance / best) * 100) : 0}%"></i></span></button>`;

export function suggestionsHtml({ list }, slots){
  if (!list.length) return "";
  const best = Math.max(...list.map((x) => x.chance));
  const main = list.filter((x) => x.reasons.length || x.barred).slice(0, 5);
  const rest = list.filter((x) => !main.includes(x));
  return `<div class="mt-box">
    <div class="mt-head"><div><h4>Quem o monstro fareja</h4><small>Toque num nome ou deixe o destino decidir.</small></div>
      <button type="button" class="mt-draw" data-mt-draw><span aria-hidden="true">🎲</span> Sortear ${slots > 1 ? "alvos" : "alvo"}</button></div>
    <p class="mt-result" data-mt-result aria-live="polite"></p>
    ${main.map((x) => row(x, best)).join("")}
    ${rest.length ? `<details class="mt-rest" ${main.length ? "" : "open"}><summary>Outras fichas (${rest.length})</summary>${rest.map((x) => row(x, best)).join("")}</details>` : ""}
  </div>`;
}

// a luz corre pelas fichas e vai freando até parar na sorteada
function spin(box, winnerId, done){
  const rows = [...box.querySelectorAll(".mt-row:not(.barred)")].filter((r) => r.offsetParent);
  const end = rows.findIndex((r) => r.dataset.mtPick === winnerId);
  if (rows.length < 2 || end < 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return; }
  const steps = rows.length * Math.max(2, Math.ceil(12 / rows.length)) + end;
  box.classList.add("spinning");
  let i = 0;
  const tick = () => {
    rows.forEach((r, n) => r.classList.toggle("lit", n === i % rows.length));
    if (i++ < steps) { setTimeout(tick, 45 + 260 * (i / steps) ** 3); return; }
    setTimeout(() => { box.classList.remove("spinning"); rows.forEach((r) => r.classList.remove("lit")); done(); }, 350);
  };
  tick();
}

// liga as indicações às caixas do seletor de alvos
export function wireSuggestions(root, { list }, slots, onDraw){
  const box = root.querySelector(".mt-box");
  if (!box) return;
  const boxes = () => [...root.querySelectorAll('input[data-pick="foe"]')];
  const set = (b, on) => { if (b && b.checked !== on && !(on && b.disabled)) { b.checked = on; b.dispatchEvent(new Event("change", { bubbles: true })); } };
  const find = (id) => boxes().find((b) => b.value === id);
  const result = box.querySelector("[data-mt-result]");
  box.addEventListener("click", (e) => {
    if (box.classList.contains("spinning")) return;
    const pick = e.target.closest("[data-mt-pick]");
    if (pick) { const b = find(pick.dataset.mtPick); if (b) set(b, !b.checked); return; }
    if (!e.target.closest("[data-mt-draw]")) return;
    const drawn = drawTargets(list, slots);
    if (!drawn.length) { result.textContent = "Nenhuma ficha disponível."; return; }
    // marca e registra na hora (não dá para fechar a janela e sortear escondido); a animação é só o suspense
    boxes().forEach((b) => set(b, false));
    drawn.forEach((x) => set(find(x.c.id), true));
    onDraw?.(drawn);
    result.textContent = "";
    const rest = box.querySelector(".mt-rest"); if (rest) rest.open = true;
    spin(box, drawn[0].c.id, () => { result.innerHTML = `O destino escolheu <b>${drawn.map((x) => esc(x.c.fullName)).join(", ")}</b>`; });
  });
  const mark = () => box.querySelectorAll("[data-mt-pick]").forEach((r) => r.classList.toggle("on", !!find(r.dataset.mtPick)?.checked));
  root.querySelector(".modal-body").addEventListener("change", mark);
  root.querySelector(".modal-body").addEventListener("click", () => setTimeout(mark));
}

// ---------- explicação para todos (bestiário e guia): usa os mesmos números do sorteio ----------
const WHEN = {
  sangue: "Filhos de Zeus, Poseidon ou Hades: o cheiro é mais forte.",
  dano: "Quem causou mais dano neste monstro na última rodada dos jogadores.",
  fraco: "Quem já perdeu 70% ou mais da vida.",
  rico: "Quem carrega mais dracmas de ouro.",
  nivel: "Quem tem o maior nível de ficha.",
  rancor: "Quem somou mais dano neste monstro na luta inteira.",
  inteiro: "Quem não sofreu nenhum dano.",
};
export function huntRulesHtml(){
  const top = Math.max(...Object.values(REASONS).map((r) => r.w));
  const rows = Object.entries(REASONS).map(([k, r]) => `<li><span class="mr-ico" aria-hidden="true">${r.ico}</span><span class="mr-text"><b>${r.l}</b><small>${WHEN[k]}</small></span><strong>+${r.w}</strong><span class="mt-thread" aria-hidden="true"><i style="width:${Math.round((r.w / top) * 100)}%"></i></span></li>`).join("");
  const ex = [["Emily", "filha de Zeus e ilesa", "10 + 15 + 8 = 33", 52], ["Ethan", "o mais rico, já ferido", "10 + 10 = 20", 32], ["Mason", "ferido, sem bônus", "10", 16]]
    .map(([n, w, c, pct]) => `<li><span class="mr-text"><b>${n}</b><small>${w}: ${c}</small></span><strong>${pct}%</strong><span class="mt-thread" aria-hidden="true"><i style="width:${pct}%"></i></span></li>`).join("");
  return `<div class="mt-how">
    <p class="mr-lead">Toda ficha de pé entra no sorteio com <b>${BASE} pontos</b>. Cada motivo abaixo soma mais, e os bônus acumulam.</p>
    <ul class="mr-list">${rows}</ul>
    <p class="mr-note">Em empate de dracmas, nível ou dano, todos os empatados ganham o bônus.</p>
    <h5>Sua chance é a sua parte do total</h5>
    <ul class="mr-list mr-ex">${ex}</ul>
    <h5>Regras da caçada</h5>
    <ul class="mr-rules">
      <li><b>Sem repetição:</b> o monstro não ataca o mesmo semideus duas vezes seguidas, a menos que não haja outra opção. Em ataques de área, o bloqueio libera o necessário para completar os alvos.</li>
      <li><b>Ficam de fora:</b> quem está caído, quem foi retirado da iniciativa e quem encantou o monstro.</li>
      <li><b>Tudo às claras:</b> todo sorteio aparece na tela e no histórico, com a chance e os motivos. O narrador pode escolher outro alvo, e se trocar o sorteado isso também vai para o histórico.</li>
    </ul></div>`;
}

const chips = (reasons) => reasons.length ? reasons.map((k) => `<em>${REASONS[k].ico} ${REASONS[k].l} +${REASONS[k].w}</em>`).join("") : "<em>sem bônus</em>";
export const lastDrawHtml = (d) => `<div class="mt-last"><small>🎲 Último sorteio</small>${d.picks.map((p) => `<div class="mt-lp"><b>${esc(p.name)}</b><strong>${p.chance}%</strong><span class="mt-thread" aria-hidden="true"><i style="width:${p.chance}%"></i></span><span class="mt-tags">${chips(p.reasons)}</span></div>`).join("")}</div>`;

export const reasonText = (reasons) => reasons.map((k) => `${REASONS[k].ico} ${REASONS[k].l} (+${REASONS[k].w})`).join(", ") || "sem bônus";

// aviso na tela de todos quando um sorteio acontece (só os recentes, uma vez cada)
const seen = new Set();
export function announceDraws(monsters, isMineId){
  for (const m of monsters || []) {
    const d = m.lastDraw;
    if (!d?.at || d.done || Date.now() - d.at > 60000) continue;
    const key = `${m.id}:${d.at}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const mine = d.picks.some((p) => isMineId(p.id));
    document.querySelector(".mt-toast")?.remove();
    const el = document.createElement("div");
    el.className = `mt-toast ${mine ? "mine" : ""}`;
    el.setAttribute("role", "status");
    el.innerHTML = `<div class="mt-eye" aria-hidden="true">${m.photoUrl ? `<img src="${esc(m.photoUrl)}" alt="">` : esc(m.ico || "👹")}</div>
      <p class="mt-who"><b>${esc(m.fullName)}</b> escolheu sua presa</p>
      ${d.picks.map((p) => `<div class="mt-prey"><strong>${esc(p.name)}</strong><span class="mt-odds">${p.chance}% de chance</span><span class="mt-tags">${chips(p.reasons)}</span></div>`).join("")}
      ${mine ? `<p class="mt-you">O destino escolheu você!</p>` : ""}<small>toque para fechar</small><span class="mt-timer" aria-hidden="true"></span>`;
    el.addEventListener("click", () => el.remove());
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 7000);
  }
}
