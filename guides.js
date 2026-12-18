import { GODS } from "./olympus-data.js";
import { energyCost } from "./percy-energy.js";

const host = document.getElementById("tabGuides");
const navGuides = document.getElementById("navGuides");
const navCampaigns = document.getElementById("navCampaigns");
const tabCampaigns = document.getElementById("tabCampaigns");
if (!host || !navGuides || !navCampaigns || !tabCampaigns) throw new Error("Aba de guias não encontrada.");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : "";
const steps = [
  { icon: "⚓", title: "Uma origem divina", text: "Cada semideus escolhe um dos 16 deuses como parente divino. Essa linhagem concede dois poderes comuns e um ultimate. Na reivindicação, a ficha também escolhe um presente entre três opções desse deus. Cada presente é único na campanha.", q: "Quantos poderes comuns sua linhagem concede?", opts: ["Um", "Dois", "Três"], answer: 1, explain: "Isso mesmo: dois poderes comuns, um ultimate e a escolha de um presente divino." },
  { icon: "🎲", title: "Como os testes são resolvidos", text: "Quando você usa um poder contra um inimigo, o site rola 1d20 + seu atributo de ataque. Cada alvo rola 1d20 + sua defesa, geralmente Agilidade. Seu resultado precisa superar a defesa; no empate, o alvo se protege. Se o poder pedir um teste de dificuldade em vez de um oponente, a dificuldade aparece na tela de uso.", q: "No empate entre ataque e defesa, quem leva vantagem?", opts: ["O atacante", "A defesa", "O maior atributo"], answer: 1, explain: "A defesa vence os empates. Contra inimigos, o atacante precisa obter um total maior." },
  { icon: "⚡", title: "Acertar e causar dano", text: "Os dados de dano são indicados em cada habilidade. Um ponto de dano vale 1% de dano na ficha. Um 20 natural no ataque é crítico: dobra o dano de um poder ou arma corpo a corpo e triplica o dano de uma arma à distância. A cura reduz o dano acumulado.", q: "O que acontece quando sai 20 natural?", opts: ["A recarga é anulada", "O dano recebe o multiplicador crítico", "O alvo perde a próxima ação"], answer: 1, explain: "O 20 natural multiplica o dano. Efeitos extras só acontecem quando a habilidade os descreve." },
  { icon: "🛡️", title: "Segurar o impacto", text: "Ao receber dano, primeiro entram as reduções por golpe. Depois absorvem as barreiras, a armadura equipada e o escudo equipado, nessa ordem. Armadura e escudo perdem durabilidade igual ao dano que absorvem; quando a durabilidade chega a zero, quebram.", q: "Qual é a ordem depois das reduções por golpe?", opts: ["Armadura, barreira, escudo", "Barreira, armadura, escudo", "Escudo, armadura, barreira"], answer: 1, explain: "Primeiro a barreira; depois a armadura; por fim o escudo." },
  { icon: "🌊", title: "Energia divina", text: "Usar uma habilidade consome energia. A capacidade começa em 100 pontos, aumenta em 5 por ponto de Carisma e pode receber bônus de relíquias, limitados a +60. Poderes comuns custam de 25 a 40; presentes, de 10 a 40; e ultimates custam 85. A barra se recompõe por completo em cinco horas.", q: "Quanto custa ativar um ultimate?", opts: ["40 de energia", "60 de energia", "85 de energia"], answer: 2, explain: "O ultimate custa 85 pontos. Reserve energia para o momento em que precisar virar o rumo da batalha." },
  { icon: "🌧️", title: "A cena também importa", text: "O ambiente pode alterar ou habilitar opções: chuva e tempestade podem deixar um alvo úmido; proximidade de água ou um terreno seco pode mudar certas habilidades. O narrador define a cena e seus marcadores. A janela do poder pode sugerir opções automaticamente, mas o narrador decide requisitos que dependem da ficção.", q: "Quem define as condições da cena da campanha?", opts: ["O narrador", "O primeiro jogador a agir", "O resultado do dado"], answer: 0, explain: "O narrador configura o lugar e suas condições; o site usa esses marcadores nas opções compatíveis." }
];
let view = "journey";
let stepIndex = 0;
let selectedGod = GODS[0].id;
let query = "";

function switchTab(which) {
  const guideOn = which === "guides";
  tabCampaigns.classList.toggle("active", !guideOn);
  host.classList.toggle("active", guideOn);
  host.hidden = !guideOn;
  navGuides.classList.toggle("active", guideOn);
  navCampaigns.classList.toggle("active", !guideOn);
  navGuides.setAttribute("aria-selected", String(guideOn));
  navCampaigns.setAttribute("aria-selected", String(!guideOn));
  if (guideOn) render();
}
navGuides.addEventListener("click", () => switchTab("guides"));
navCampaigns.addEventListener("click", () => switchTab("campaigns"));

function actionInfo(entry, kind) {
  if (!entry.acts?.length) return "";
  return `<ul class="guide-action-list">${entry.acts.map((act) => {
    const info = [];
    if (act.t) info.push(`Teste de ${cap(act.t)}`);
    if (act.foe) info.push(`até ${act.foe} ${act.foe === 1 ? "alvo hostil" : "alvos hostis"}`);
    if (act.ally) info.push(`até ${act.ally} ${act.ally === 1 ? "aliado" : "aliados"}`);
    const cost = energyCost(kind, entry, act);
    if (cost) info.push(`${cost} de energia`);
    if (act.cd === "c") info.push("uma vez por combate");
    else if (act.cd === "d") info.push("uma vez por dia");
    else if (typeof act.cd === "number") info.push(`recarga de ${act.cd} min`);
    const opts = (act.opt || []).map((opt) => `<span class="guide-option">${esc(opt.l)}</span>`).join("");
    return `<li><b>${esc(act.l)}</b>${info.length ? `<small>${info.map(esc).join(" · ")}</small>` : ""}${opts}</li>`;
  }).join("")}</ul>`;
}

function entryCard(entry, kind) {
  const name = `${kind}-${entry.id}`;
  return `<details class="guide-power" id="${esc(name)}"><summary><span class="guide-power-kind">${kind === "comum" ? "Poder" : kind === "ultimate" ? "Ultimate" : "Presente"}</span><span class="guide-power-name">${esc(entry.n)}</span><span class="guide-chevron" aria-hidden="true">⌄</span></summary><div class="guide-power-body"><p class="guide-narrative">${esc(entry.d)}</p><p class="guide-subhead">O que faz no jogo</p><ul class="guide-effects">${(entry.fx || []).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>${actionInfo(entry, kind)}</div></details>`;
}

function renderTutorial() {
  const step = steps[stepIndex];
  const pct = Math.round((stepIndex + 1) / steps.length * 100);
  return `<section class="guide-journey" aria-live="polite"><div class="guide-step-top"><span class="guide-step-mark">${step.icon}</span><div><span class="guide-kicker">JORNADA DO SEMIDEUS · ETAPA ${String(stepIndex + 1).padStart(2, "0")} DE ${String(steps.length).padStart(2, "0")}</span><h2>${esc(step.title)}</h2></div></div><div class="guide-progress" role="progressbar" aria-label="Progresso do tutorial" aria-valuenow="${stepIndex + 1}" aria-valuemin="1" aria-valuemax="${steps.length}"><i style="width:${pct}%"></i></div><p class="guide-step-text">${esc(step.text)}</p><div class="guide-quiz" data-quiz><p>${esc(step.q)}</p><div class="guide-answers">${step.opts.map((opt, i) => `<button type="button" data-answer="${i}">${esc(opt)}</button>`).join("")}</div><p class="guide-feedback" aria-live="polite"></p></div><div class="guide-step-controls"><button type="button" class="guide-back" data-step="back" ${stepIndex === 0 ? "disabled" : ""}>← voltar</button><button type="button" class="guide-next" data-step="next">${stepIndex === steps.length - 1 ? "explorar o panteão" : "próximo ensinamento →"}</button><button type="button" class="guide-skip" data-view="pantheon">ir direto aos deuses</button></div></section>`;
}

function renderGod() {
  const god = GODS.find((g) => g.id === selectedGod) || GODS[0];
  return `<section class="guide-god-detail" style="--god-color:${esc(god.color || "#d5b56c")}"><div class="guide-god-heading"><span class="guide-god-sigil" aria-hidden="true">${esc(god.ico)}</span><div><span class="guide-kicker">${esc(god.tit)}</span><h2>${esc(god.n)}</h2><p>${esc(god.dom)}</p></div></div><div class="guide-god-intro"><span>✦</span><p>Filhos de ${esc(god.n)} carregam uma herança ligada a ${esc(god.dom.toLowerCase())}. Abra cada bênção para ver seu efeito e como descrevê-la em cena.</p></div><h3>Habilidades da linhagem</h3><div class="guide-power-group"><h4>✧ Poderes comuns</h4>${god.powers.map((e) => entryCard(e, "comum")).join("")}</div><div class="guide-power-group"><h4>⚡ Ultimate</h4>${entryCard(god.ult, "ultimate")}</div><div class="guide-power-group"><h4>🎁 Presentes divinos <small>escolha um; cada presente só pode pertencer a uma ficha da campanha</small></h4>${god.gifts.map((e) => entryCard(e, "presente")).join("")}</div></section>`;
}

function renderPantheon() {
  const matches = GODS.filter((g) => `${g.n} ${g.dom} ${g.tit}`.toLowerCase().includes(query.trim().toLowerCase()));
  return `<section class="guide-pantheon"><div class="guide-pantheon-head"><div><span class="guide-kicker">ARQUIVO DO ACAMPAMENTO</span><h2>Escolha sua linhagem</h2><p>Toque em um deus para consultar poderes, ultimate e presentes.</p></div><label class="guide-search"><span aria-hidden="true">⌕</span><input type="search" id="guideSearch" placeholder="buscar deus ou domínio..." value="${esc(query)}" aria-label="Buscar um deus"></label></div><div class="guide-god-layout"><nav class="guide-god-list" aria-label="Deuses disponíveis">${matches.length ? matches.map((g) => `<button type="button" class="guide-god-pick ${g.id === selectedGod ? "selected" : ""}" data-god="${esc(g.id)}" style="--god-color:${esc(g.color || "#d5b56c")}"><span>${esc(g.ico)}</span><span><b>${esc(g.n)}</b><small>${esc(g.dom)}</small></span><i aria-hidden="true">›</i></button>`).join("") : `<p class="guide-no-results">Nenhum deus encontrado. Tente buscar pelo domínio.</p>`}</nav><div class="guide-god-content">${renderGod()}</div></div></section>`;
}

function render() {
  const guidePanel = view === "journey" ? renderTutorial() : renderPantheon();
  host.innerHTML = `<div class="guide-world"><header class="guide-hero"><div class="guide-hero-symbol" aria-hidden="true"><span>✦</span><i>⚡</i></div><div class="guide-hero-copy"><span class="guide-kicker">ACAMPAMENTO MEIO-SANGUE · MANUAL DO SEMIDEUS</span><h1>Crônicas do Olimpo</h1><p>Aprenda a sobreviver às suas primeiras profecias. Comece pelo treinamento ou consulte direto os dons de cada deus.</p></div><div class="guide-hero-stamp">ΧΑΟΣ<br><small>OLYMPIAN<br>ARCHIVES</small></div></header><div class="guide-switch" role="tablist" aria-label="Modo do guia"><button type="button" role="tab" aria-selected="${view === "journey"}" class="${view === "journey" ? "on" : ""}" data-view="journey">🏕️ Tutorial interativo</button><button type="button" role="tab" aria-selected="${view === "pantheon"}" class="${view === "pantheon" ? "on" : ""}" data-view="pantheon">⚱️ Consultar os deuses</button></div><div class="guide-body">${guidePanel}</div><footer class="guide-footer"><span>✦</span> Regras do sistema Percy Jackson de Reverse Life. A descrição narrativa é sua: os efeitos e limites seguem as regras listadas em cada bênção.</footer></div>`;
}

host.addEventListener("click", (event) => {
  const viewBtn = event.target.closest("[data-view]");
  if (viewBtn) { view = viewBtn.dataset.view; render(); return; }
  const stepBtn = event.target.closest("[data-step]");
  if (stepBtn) {
    stepIndex = stepBtn.dataset.step === "next" ? Math.min(steps.length - 1, stepIndex + 1) : Math.max(0, stepIndex - 1);
    if (stepIndex === steps.length - 1 && view === "journey" && stepBtn.textContent.includes("explorar")) view = "pantheon";
    render(); return;
  }
  const answerBtn = event.target.closest("[data-answer]");
  if (answerBtn) {
    const quiz = answerBtn.closest("[data-quiz]");
    const correct = Number(answerBtn.dataset.answer) === steps[stepIndex].answer;
    quiz.querySelectorAll("[data-answer]").forEach((btn) => { btn.disabled = true; btn.classList.toggle("correct", Number(btn.dataset.answer) === steps[stepIndex].answer); btn.classList.toggle("wrong", btn === answerBtn && !correct); });
    quiz.querySelector(".guide-feedback").textContent = `${correct ? "✓ Muito bem! " : "↻ Quase. "}${steps[stepIndex].explain}`;
    quiz.querySelector(".guide-feedback").classList.add(correct ? "is-correct" : "is-hint");
    return;
  }
  const godBtn = event.target.closest("[data-god]");
  if (godBtn) { selectedGod = godBtn.dataset.god; render(); return; }
});
host.addEventListener("input", (event) => {
  if (event.target.id === "guideSearch") { const pos = event.target.selectionStart; query = event.target.value; render(); const input = host.querySelector("#guideSearch"); input?.focus(); input?.setSelectionRange(pos, pos); }
});

render();
