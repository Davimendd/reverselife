import { GODS } from "./olympus-data.js";
import { energyCost } from "./percy-energy.js";

import { huntRulesHtml } from "./monster-target.js";
const host = document.getElementById("tabGuides");
const navGuides = document.getElementById("navGuides");
const navCampaigns = document.getElementById("navCampaigns");
const tabCampaigns = document.getElementById("tabCampaigns");
if (!host || !navGuides || !navCampaigns || !tabCampaigns) throw new Error("Aba de guias não encontrada.");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : "";
const sceneName = (tag) => ({ agua: "água próxima", chuva: "chuva", tempestade: "tempestade", sombra: "sombras", vegetacao: "vegetação", seco: "ambiente seco", artificial: "superfície artificial", fogo: "fogo próximo", sol: "sol forte", noite: "noite" })[tag] || tag;
const SV={ok:'<path d="M5 12l4 4 10-9"/>',0:'<path d="M3 9l9-5 9 5M5 9v10M9.5 9v10M14.5 9v10M19 9v10M3 20h18"/>',1:'<path d="M20 4l-9 9M11 13l-2-2M9 11L5 15M5 15l4 4M4 20l3-3M15 9l-2-2"/>',2:'<path d="M4 9h13c0 2-2 3-4 3v3h3v3H8v-3h3v-3C8 12 5 11 4 9zM17 9h3"/>',3:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M7 12h10"/>',4:'<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',5:'<path d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7S5 17 2 12z"/><circle cx="12" cy="12" r="3"/>'};
const svg = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SV[k] || ""}</svg>`;
const temple = '<svg viewBox="0 0 220 150" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M10 52L110 8l100 44zM22 58h176M30 64v62M66 64v62M102 64v62M138 64v62M174 64v62M14 126h192M6 136h208M6 144h208"/><path d="M110 24v18M96 40h28" opacity=".6"/></svg>';
const steps = [
  { icon: "⚓", title: "Uma origem divina", text: "Cada semideus escolhe um dos 16 deuses como parente divino. Essa linhagem concede poderes comuns (dois, ou três no caso de Íris) e um ultimate. Na reivindicação, a ficha também escolhe um presente entre três opções desse deus. Cada presente é único na campanha.", q: "Quantos poderes comuns sua linhagem concede?", opts: ["Um", "Dois", "Três"], answer: 1, explain: "Isso mesmo: em geral dois poderes comuns (Íris tem três), um ultimate e a escolha de um presente divino." },
  { icon: "🎲", title: "Como os testes são resolvidos", text: "Quando você usa um poder contra um inimigo, o site rola 1d20 + seu atributo de ataque. Cada alvo rola 1d20 + sua defesa, geralmente Agilidade. Seu resultado precisa superar a defesa; no empate, o alvo se protege. Se o poder pedir um teste de dificuldade em vez de um oponente, a dificuldade aparece na tela de uso.", q: "No empate entre ataque e defesa, quem leva vantagem?", opts: ["O atacante", "A defesa", "O maior atributo"], answer: 1, explain: "A defesa vence os empates. Contra inimigos, o atacante precisa obter um total maior." },
  { icon: "⚡", title: "Acertar e causar dano", text: "Os dados de dano são indicados em cada habilidade. Um ponto de dano vale 1% de dano na ficha. Um 20 natural no ataque é crítico: dobra o dano de um poder ou arma corpo a corpo e triplica o dano de uma arma à distância. A cura reduz o dano acumulado.", q: "O que acontece quando sai 20 natural?", opts: ["A recarga é anulada", "O dano recebe o multiplicador crítico", "O alvo perde a próxima ação"], answer: 1, explain: "O 20 natural multiplica o dano. Efeitos extras só acontecem quando a habilidade os descreve." },
  { icon: "🛡️", title: "Segurar o impacto", text: "Ao receber dano, primeiro entram as reduções por golpe. Depois absorvem as barreiras, a armadura equipada e o escudo equipado, nessa ordem. Armadura e escudo perdem durabilidade igual ao dano que absorvem; quando a durabilidade chega a zero, quebram.", q: "Qual é a ordem depois das reduções por golpe?", opts: ["Armadura, barreira, escudo", "Barreira, armadura, escudo", "Escudo, armadura, barreira"], answer: 1, explain: "Primeiro a barreira; depois a armadura; por fim o escudo." },
  { icon: "🌊", title: "Energia divina", text: "Usar uma habilidade consome energia. A capacidade começa em 100 pontos, aumenta em 5 por ponto de Carisma e pode receber bônus de relíquias, limitados a +60. Poderes comuns custam de 25 a 40; presentes, de 10 a 40; e ultimates custam 85. A barra se recompõe por completo em cinco horas.", q: "Quanto custa ativar um ultimate?", opts: ["40 de energia", "60 de energia", "85 de energia"], answer: 2, explain: "O ultimate custa 85 pontos. Reserve energia para o momento em que precisar virar o rumo da batalha." },
  { icon: "🌧️", title: "A cena também importa", text: "O ambiente pode alterar ou habilitar opções: chuva e tempestade podem deixar um alvo úmido; proximidade de água ou um terreno seco pode mudar certas habilidades. O narrador define a cena e seus marcadores. A janela do poder pode sugerir opções automaticamente, mas o narrador decide requisitos que dependem da ficção.", q: "Quem define as condições da cena da campanha?", opts: ["O narrador", "O primeiro jogador a agir", "O resultado do dado"], answer: 0, explain: "O narrador configura o lugar e suas condições; o site usa esses marcadores nas opções compatíveis." }
];
let view = "journey";
const loadJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
let stepIndex = Math.max(0, Math.min(steps.length - 1, Number(loadJSON("rl-guide-progress", 0)) || 0));
let selectedGod = GODS[0].id;
let query = "";
let category = "todas";
let favoritesOnly = false;
let quickRead = true;
let compareIds = [GODS[0].id, GODS[1].id];
let sceneTags = new Set();
let drill = null;
let glossaryTerm = "";
let favorites = new Set(loadJSON("rl-guide-favorites", []));
let completedSteps = new Set(loadJSON("rl-guide-completed", []));

const glossary = {
  teste: "Uma rolagem de 1d20 somada ao atributo indicado. Contra dificuldade, o total precisa alcançar o valor exigido; contra um inimigo, compara-se com a defesa do alvo.",
  atributo: "Uma característica da ficha, como Força, Agilidade, Intelecto, Vigor ou Carisma. O poder indica qual atributo entra no teste.",
  defesa: "A rolagem que tenta evitar um ataque. O padrão é 1d20 + Agilidade; alguns poderes definem outra defesa. Empates favorecem a defesa.",
  "20 natural": "Quando o dado mostra 20 antes de somar o atributo, o ataque acerta como crítico. O dano dobra; armas à distância causam dano triplo.",
  dano: "Cada ponto de dano corresponde a 1% na ficha. A cura diminui o dano acumulado. A defesa aplica reduções, barreiras, armadura e escudo na ordem da regra.",
  recarga: "O intervalo ou limite de usos antes que a mesma habilidade possa ser usada novamente. Pode ser contado em minutos (ou horas, como as recargas de 5 h), ou uma vez por combate.",
  barreira: "Uma proteção temporária que absorve dano antes de ele chegar à armadura, ao escudo e à ficha.",
  "marcador de cena": "Uma condição definida pelo narrador para o lugar atual, como chuva, tempestade, água próxima, sombras ou vegetação. Algumas habilidades leem esses marcadores e habilitam opções.",
  "energia divina": "O recurso gasto ao ativar poderes e presentes. Sua capacidade depende do Carisma e de relíquias; a barra se recompõe por completo após cinco horas."
};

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
    if (act.need?.length) info.push(`pede ${act.need.map(sceneName).join(" / ")}`);
    if (act.not?.length) info.push(`pode ser impedido por ${act.not.map(sceneName).join(" / ")}`);
    const cost = energyCost(kind, entry, act);
    if (cost) info.push(`${cost} de energia`);
    if (act.cd === "c") info.push("uma vez por combate");
    else if (act.cd === "d") info.push("uma vez por dia");
    else if (typeof act.cd === "number") info.push(`recarga de ${act.cd} min`);
    const opts = (act.opt || []).map((opt) => `<span class="guide-option">${esc(opt.l)}</span>`).join("");
    return `<li><b>${esc(act.l)}</b>${info.length ? `<small>${info.map(esc).join(" · ")}</small>` : ""}${opts}</li>`;
  }).join("")}</ul>`;
}

function roleOf(god) {
  const entries = [...god.powers, god.ult, ...god.gifts];
  const damage = entries.filter((e) => e.acts?.some((a) => a.dmg)).length;
  const control = entries.filter((e) => /controle|furtividade|ilusão|sono|medo|encantamento/i.test(`${e.tags} ${e.n}`) || e.acts?.some((a) => a.ap?.some((f) => f.bad || f.blockAction))).length;
  const support = entries.filter((e) => e.acts?.some((a) => a.heal || a.healS || a.ally || a.apAlly?.length || a.apSelf?.some((f) => f.absorb || f.dr))).length;
  const mobility = entries.filter((e) => /mobilidade|velocidade|viagem|transporte|voo|exploração/i.test(`${e.tags} ${e.n} ${e.d}`)).length;
  const roles = [];
  if (damage >= 4) roles.push("Dano");
  if (control >= 3) roles.push("Controle");
  if (support >= 2) roles.push("Suporte");
  if (mobility >= 1) roles.push("Mobilidade");
  return roles.length ? roles : ["Versátil"];
}

function labelForTerm(term, text = term) {
  return `<button type="button" class="guide-term-link" data-term="${esc(term)}">${esc(text)}</button>`;
}

function renderRoute() {
  const places = ["Pavilhão", "Arena", "Forja", "Enfermaria", "Lago", "Oráculo"];
  return `<div class="guide-route" aria-label="Trilha de treinamento do Acampamento Meio-Sangue">${places.map((place, i) => `<button type="button" class="guide-route-stop ${i === stepIndex ? "current" : ""} ${completedSteps.has(i) ? "cleared" : ""}" data-route-step="${i}" aria-label="Etapa ${i + 1}: ${esc(place)}"><span>${completedSteps.has(i) ? svg("ok") : svg(i)}</span><small>${esc(place)}</small></button>${i < places.length - 1 ? `<i class="guide-route-path ${completedSteps.has(i) ? "lit" : ""}" aria-hidden="true"></i>` : ""}`).join("")}</div>`;
}

function renderGlossary() {
  const terms = Object.keys(glossary);
  return `<section class="guide-glossary"><span class="guide-kicker">Oráculo de delfos, consulta rápida</span><h2>Glossário do semideus</h2><p>Toque em um termo para revelar sua explicação. Os termos destacados nas fichas de poderes também abrem esta explicação.</p><div class="guide-glossary-grid">${terms.map((term) => `<button type="button" class="guide-glossary-term ${glossaryTerm === term ? "selected" : ""}" data-term="${esc(term)}">${esc(cap(term))}</button>`).join("")}</div>${glossaryTerm ? `<article class="guide-glossary-answer"><span>${esc(cap(glossaryTerm))}</span><p>${esc(glossary[glossaryTerm])}</p></article>` : `<p class="guide-glossary-prompt">Escolha um termo acima.</p>`}</section>`;
}

function entryCard(entry, kind, godId) {
  const name = `${kind}-${entry.id}`;
  const key = `${godId}:${kind}:${entry.id}`;
  if (favoritesOnly && !favorites.has(key)) return "";
  return `<details class="guide-power ${quickRead ? "quick" : ""}" id="${esc(name)}" ${quickRead ? "" : "open"}><summary><span class="guide-power-kind">${kind === "comum" ? "Poder" : kind === "ultimate" ? "Ultimate" : "Presente"}</span><span class="guide-power-name">${esc(entry.n)}</span><span class="guide-chevron" aria-hidden="true">⌄</span></summary><button type="button" class="guide-star ${favorites.has(key) ? "saved" : ""}" data-favorite="${esc(key)}" aria-label="${favorites.has(key) ? "Remover dos" : "Adicionar aos"} favoritos">${favorites.has(key) ? "★" : "☆"}</button><div class="guide-power-body"><p class="guide-narrative">${esc(entry.d)}</p><p class="guide-subhead">O que faz no jogo</p><ul class="guide-effects">${(entry.fx || []).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>${actionInfo(entry, kind)}<div class="guide-power-terms">${labelForTerm("recarga")} · ${labelForTerm("teste")} · ${labelForTerm("dano")}</div></div></details>`;
}

function renderTutorial() {
  const step = steps[stepIndex];
  const pct = Math.round((stepIndex + 1) / steps.length * 100);
  return `${renderRoute()}<section class="guide-journey" aria-live="polite"><div class="guide-step-top"><span class="guide-step-mark">${svg(stepIndex)}</span><div><span class="guide-kicker">Etapa ${stepIndex + 1} de ${steps.length}</span><h2>${esc(step.title)}</h2></div></div><div class="guide-progress" role="progressbar" aria-label="Progresso do tutorial" aria-valuenow="${completedSteps.size}" aria-valuemin="0" aria-valuemax="${steps.length}"><i style="width:${Math.round(completedSteps.size / steps.length * 100)}%"></i></div><p class="guide-step-text">${esc(step.text)}</p><p class="guide-inline-terms">Veja também: ${labelForTerm("teste")} · ${labelForTerm("defesa")} · ${labelForTerm("energia divina")}</p><div class="guide-quiz" data-quiz><p>${esc(step.q)}</p><div class="guide-answers">${step.opts.map((opt, i) => `<button type="button" data-answer="${i}">${esc(opt)}</button>`).join("")}</div><p class="guide-feedback" aria-live="polite"></p></div><div class="guide-step-controls"><button type="button" class="guide-back" data-step="back" ${stepIndex === 0 ? "disabled" : ""}>← voltar</button><button type="button" class="guide-next" data-step="next">${stepIndex === steps.length - 1 ? "explorar o panteão" : "próximo ensinamento →"}</button><button type="button" class="guide-skip" data-view="pantheon">ir direto aos deuses</button></div></section>`;
}

function renderGod() {
  const god = GODS.find((g) => g.id === selectedGod) || GODS[0];
  const all = [...god.powers.map((e) => [e, "comum"]), [god.ult, "ultimate"], ...god.gifts.map((e) => [e, "presente"])];
  const favoriteEntries = all.filter(([e, kind]) => favorites.has(`${god.id}:${kind}:${e.id}`));
  return `<section class="guide-god-detail" style="--god-color:${esc(god.color || "#d5b56c")}"><div class="guide-god-heading"><span class="guide-god-sigil" aria-hidden="true">${esc(god.ico)}</span><div><span class="guide-kicker">${esc(god.tit)}</span><h2>${esc(god.n)}</h2><p>${esc(god.dom)}</p></div></div><div class="guide-god-intro"><p>Filhos de ${esc(god.n)} carregam uma herança ligada a ${esc(god.dom.toLowerCase())}. Abra cada bênção para ver seus efeitos e a forma de descrevê-los em cena.</p><div class="guide-role-pills">${roleOf(god).map((r) => `<span>${esc(r)}</span>`).join("")}</div></div><div class="guide-reading-tools"><label><input type="checkbox" data-quick-read ${quickRead ? "checked" : ""}> leitura rápida</label><label><input type="checkbox" data-favorites-only ${favoritesOnly ? "checked" : ""}> ★ só favoritos (${favoriteEntries.length})</label></div><h3>Habilidades da linhagem</h3><div class="guide-power-group"><h4>Poderes comuns</h4>${god.powers.map((e) => entryCard(e, "comum", god.id)).join("")}</div><div class="guide-power-group"><h4>Ultimate</h4>${entryCard(god.ult, "ultimate", god.id)}</div><div class="guide-power-group"><h4>Presentes divinos <small>escolha um; cada presente só pode pertencer a uma ficha da campanha</small></h4>${god.gifts.map((e) => entryCard(e, "presente", god.id)).join("")}</div>${favoriteEntries.length ? `<div class="guide-fav-shelf"><h4>★ Suas bênçãos favoritas</h4>${favoriteEntries.map(([e, kind]) => `<button type="button" data-favorite-jump="${esc(`${kind}-${e.id}`)}">${esc(e.n)} <small>${esc(kind === "comum" ? "Poder" : kind === "ultimate" ? "Ultimate" : "Presente")}</small></button>`).join("")}</div>` : ""}</section>`;
}

function renderPantheon() {
  const matches = GODS.filter((g) => {
    const text = `${g.n} ${g.dom} ${g.tit} ${[...g.powers, g.ult, ...g.gifts].map((e) => `${e.n} ${e.tags}`).join(" ")}`.toLowerCase();
    const fav = [...g.powers.map((e) => `comum:${e.id}`), `ultimate:${g.ult.id}`, ...g.gifts.map((e) => `presente:${e.id}`)].some((k) => favorites.has(`${g.id}:${k}`));
    return text.includes(query.trim().toLowerCase()) && (category === "todas" || roleOf(g).includes(category)) && (!favoritesOnly || fav);
  });
  return `<section class="guide-pantheon"><div class="guide-pantheon-head"><div><span class="guide-kicker">Arquivo do acampamento</span><h2>Escolha sua linhagem</h2><p>Toque em um deus para consultar poderes, ultimate e presentes.</p></div><label class="guide-search"><span aria-hidden="true">⌕</span><input type="search" id="guideSearch" placeholder="buscar deus ou domínio..." value="${esc(query)}" aria-label="Buscar um deus"></label></div><div class="guide-filters" role="group" aria-label="Filtrar por estilo"><span>Estilo</span>${["todas", "Dano", "Controle", "Suporte", "Mobilidade"].map((c) => `<button type="button" class="${category === c ? "on" : ""}" data-category="${esc(c)}">${esc(cap(c))}</button>`).join("")}<button type="button" class="guide-fav-filter ${favoritesOnly ? "on" : ""}" data-toggle-favorites>★ ${favoritesOnly ? "só favoritos" : "favoritos"}</button></div><div class="guide-god-layout"><nav class="guide-god-list" aria-label="Deuses disponíveis">${matches.length ? matches.map((g) => `<button type="button" class="guide-god-pick ${g.id === selectedGod ? "selected" : ""}" data-god="${esc(g.id)}" style="--god-color:${esc(g.color || "#d5b56c")}"><span>${esc(g.ico)}</span><span><b>${esc(g.n)}</b><small>${esc(g.dom)}</small></span><i aria-hidden="true">›</i></button>`).join("") : `<p class="guide-no-results">Nenhum deus combina com os filtros. Experimente outro domínio ou estilo.</p>`}</nav><div class="guide-god-content ${quickRead ? "quick-mode" : "full-mode"}">${renderGod()}</div></div></section>`;
}

function renderTraining() {
  const tagLabels = [["chuva", "Chuva"], ["tempestade", "Tempestade"], ["agua", "Água natural"], ["sombra", "Sombras"], ["vegetacao", "Vegetação"], ["seco", "Ambiente seco"], ["artificial", "Superfície artificial"]];
  const conditional = [];
  for (const god of GODS) for (const [entry, kind] of [...god.powers.map((e) => [e, "comum"]), [god.ult, "ultimate"], ...god.gifts.map((e) => [e, "presente"])]) for (const act of entry.acts || []) {
    if (act.need?.length && act.need.every((t) => sceneTags.has(t))) conditional.push({ god: god.n, entry: entry.n, opt: `${act.l}: condição narrativa atendida` });
    if (act.not?.some((t) => sceneTags.has(t))) conditional.push({ god: god.n, entry: entry.n, opt: `${act.l}: a condição marcada pode impedir o uso` });
    for (const opt of act.opt || []) {
      const req = opt.auto?.on || [];
      const absent = opt.auto?.unless || [];
      const on = req.some((t) => sceneTags.has(t)) || (absent.length && !absent.some((t) => sceneTags.has(t)) && sceneTags.size > 0);
      if (on) conditional.push({ god: god.n, entry: entry.n, opt: opt.l });
    }
  }
  const uniqueOptions = [...new Map(conditional.map((x) => [`${x.god}|${x.entry}|${x.opt}`, x])).values()];
  return `<section class="guide-training"><span class="guide-kicker">Arena de treinamento, exemplo didático</span><h2>Pratique uma rolagem</h2><p>Esta simulação usa números fixos para demonstrar a disputa. Eles são um exemplo, não os atributos de uma ficha real. Em jogo, use o teste e os valores que o site mostrar.</p><div class="guide-drill-layout"><article class="guide-drill-card"><span>Encontro de treino</span><h3>Semideus contra sátiro veterano</h3><p>Seu ataque de treino: <b>1d20 + 4</b>. Defesa ilustrativa do adversário: <b>1d20 + 3</b>. Se o ataque superar a defesa, causa <b>2d8</b> de dano de treino. Empate favorece a defesa.</p><button type="button" class="guide-roll-btn" data-roll-drill>rolar a disputa</button>${drill ? `<div class="guide-roll-result ${drill.hit ? "hit" : "miss"}"><span>ataque ${drill.a}</span><b>${drill.totalA} ${drill.hit ? ">" : "≤"} ${drill.totalD}</b><span>defesa ${drill.d}</span><p>${drill.hit ? `Acertou e causou ${drill.damage} de dano no exemplo.` : "A defesa venceu; o ataque não acertou."}${drill.crit ? " 20 natural: dano crítico dobrado." : ""}</p></div>` : ""}<small class="guide-drill-foot">O dado é demonstrativo. O combate real rola ataque, defesa e efeitos pela ficha e pelas regras da campanha.</small></article><article class="guide-scene-card"><span>Cenário da cena</span><h3>O ambiente muda as opções</h3><p>Marque as condições e veja as opções automáticas que podem aparecer em poderes reais.</p><div class="guide-scene-tags">${tagLabels.map(([tag, label]) => `<label><input type="checkbox" data-scene-tag="${tag}" ${sceneTags.has(tag) ? "checked" : ""}> ${label}</label>`).join("")}</div><div class="guide-scene-results">${uniqueOptions.length ? `<b>Opções compatíveis com estas condições</b>${uniqueOptions.slice(0, 8).map((o) => `<p><strong>${esc(o.god)}</strong> · ${esc(o.entry)}: ${esc(o.opt)}</p>`).join("")}` : `<p>Marque chuva, tempestade, água ou outra condição para ver exemplos compatíveis.</p>`}</div></article></div></section>`;
}

function renderCompare() {
  const opts = (selected) => GODS.map((g) => `<option value="${esc(g.id)}" ${selected === g.id ? "selected" : ""}>${esc(g.n)}</option>`).join("");
  const gods = compareIds.map((id) => GODS.find((g) => g.id === id) || GODS[0]);
  return `<section class="guide-compare"><span class="guide-kicker">Sabedoria de atena, escolha com intenção</span><h2>Compare linhagens</h2><p>Veja os estilos que se destacam em cada herança e compare os poderes disponíveis.</p><div class="guide-compare-picks"><label>Primeira linhagem<select data-compare="0">${opts(compareIds[0])}</select></label><span>VS</span><label>Segunda linhagem<select data-compare="1">${opts(compareIds[1])}</select></label></div><div class="guide-compare-grid">${gods.map((g) => `<article class="guide-compare-card" style="--god-color:${esc(g.color || "#d5b56c")}"><div class="guide-compare-title"><span>${esc(g.ico)}</span><div><small>${esc(g.tit)}</small><h3>${esc(g.n)}</h3></div></div><p>${esc(g.dom)}</p><div class="guide-role-pills">${roleOf(g).map((r) => `<span>${esc(r)}</span>`).join("")}</div><h4>Herança disponível</h4><ul>${g.powers.map((e) => `<li><b>${esc(e.n)}</b><small>Poder comum</small></li>`).join("")}<li><b>${esc(g.ult.n)}</b><small>Ultimate · custo de 85 energia</small></li>${g.gifts.map((e) => `<li><b>${esc(e.n)}</b><small>Presente divino</small></li>`).join("")}</ul></article>`).join("")}</div><p class="guide-compare-note">Os estilos são inferidos dos efeitos descritos no sistema e servem como orientação; consulte cada habilidade para os números, limites e condições.</p></section>`;
}

function renderBonds() {
  const sec = [["Criando um vínculo", ["Na aba Perfil da ficha, escolha outro semideus, o tipo de laço e, se quiser, escreva o que os une. Cada ficha tem até três vínculos, e cada um só vale depois que o narrador aprovar. Aprovado, apenas o narrador pode desfazê-lo.", "O vínculo tem direção: quem declara é quem protege, reanima e sente a perda. Se os dois se escolherem, o fio fica dourado (vínculo mútuo)."]], ["Proteger", ["No cartão do vínculo, aperte proteger. O próximo ataque contra essa pessoa feito pelo sistema atinge você, com 40% menos dano, junto com os efeitos do golpe. A guarda dura até receber o ataque ou por 1 hora, e vale para um vínculo por vez. Só é possível proteger uma vez a cada 30 minutos. Você pode cair no lugar do outro."]], ["Reanimação", ["Quando um vínculo seu chega ao limite de dano, a ficha dele mostra uma contagem de 10 minutos. Você tem uma única tentativa: 1d20 + Carisma, precisando de 15 ou mais. O vínculo mútuo dá +3, e o 20 natural sempre funciona. No sucesso, ele volta com 99% de dano. Se ninguém conseguir, a morte se torna oficial ao fim dos 10 minutos."]], ["Fúria divina", ["Oficializada a morte, a fúria desperta por 2 horas. Se houver iniciativa de combate, dura até ela encerrar.", "Irmão de armas (Vingança) dá +3 de Força e +2d8 de dano. Amor (Desespero) dá +2 de Carisma, enche a energia e dobra o próximo poder. Protegido (Nunca mais) dá +3 de Vigor e reduz 2d6 de cada golpe. Mentor (Legado) dá +3 de Intelecto e empresta, uma vez, o primeiro poder comum do deus do mentor.", "No vínculo mútuo, o atributo ganha mais 1 ponto e você causa mais 1d8 de dano. Se outro vínculo morrer durante a fúria, suas recargas zeram, a energia enche e a próxima ultimate não custa energia."]], ["Luto", ["Quando a fúria acaba, começa o Luto, que dura 6 horas: -4 em todos os atributos, desvantagem nos testes, energia zerada e, se a sanidade estiver ativa, mais 30% de sanidade perdida. Não há como resistir à fúria nem escapar do Luto, então escolha seus vínculos com cuidado."]]];
  return `<section class="guide-journey"><h2>Vínculos: os fios do destino</h2>${sec.map(([t, ps]) => `<h3>${t}</h3>${ps.map((p) => `<p class="guide-step-text">${p}</p>`).join("")}`).join("")}</section>`;
}

function renderHunt() {
  return `<section class="guide-journey"><h2>A caçada: quem os monstros atacam</h2>${huntRulesHtml()}</section>`;
}

function render() {
  const panels = { hunt: renderHunt, journey: renderTutorial, pantheon: renderPantheon, training: renderTraining, compare: renderCompare, glossary: renderGlossary, bonds: renderBonds };
  const guidePanel = (panels[view] || renderTutorial)();
  const routes = [["journey", "Treinar"], ["pantheon", "Panteão"], ["training", "Arena"], ["compare", "Comparar"], ["glossary", "Glossário"], ["bonds", "Vínculos"], ["hunt", "Caçada"]];
  host.innerHTML = `<div class="guide-world"><header class="guide-hero"><div class="guide-hero-symbol">${temple}</div><div class="guide-hero-copy"><span class="guide-kicker">Acampamento meio-sangue, manual do semideus</span><h1>Crônicas do Olimpo</h1><p>Aprenda a sobreviver às suas primeiras profecias. Treine na arena, consulte as linhagens e compare as bênçãos do Olimpo.</p></div></header><div class="guide-switch" role="tablist" aria-label="Seções do guia">${routes.map(([id, label]) => `<button type="button" role="tab" aria-selected="${view === id}" class="${view === id ? "on" : ""}" data-view="${id}">${label}</button>`).join("")}</div><div class="guide-body">${guidePanel}</div><footer class="guide-footer"><span>✦</span> Regras do sistema Percy Jackson de Reverse Life. A descrição narrativa é sua: os efeitos e limites seguem as regras listadas em cada bênção.</footer></div>`;
}

host.addEventListener("click", (event) => {
  const viewBtn = event.target.closest("[data-view]");
  if (viewBtn) { view = viewBtn.dataset.view; render(); return; }
  const routeBtn = event.target.closest("[data-route-step]");
  if (routeBtn) { stepIndex = Number(routeBtn.dataset.routeStep); localStorage.setItem("rl-guide-progress", String(stepIndex)); view = "journey"; render(); return; }
  const stepBtn = event.target.closest("[data-step]");
  if (stepBtn) {
    stepIndex = stepBtn.dataset.step === "next" ? Math.min(steps.length - 1, stepIndex + 1) : Math.max(0, stepIndex - 1);
    localStorage.setItem("rl-guide-progress", String(stepIndex));
    if (stepIndex === steps.length - 1 && view === "journey" && stepBtn.textContent.includes("explorar")) view = "pantheon";
    render(); return;
  }
  const answerBtn = event.target.closest("[data-answer]");
  if (answerBtn) {
    const quiz = answerBtn.closest("[data-quiz]");
    const correct = Number(answerBtn.dataset.answer) === steps[stepIndex].answer;
    completedSteps.add(stepIndex);
    localStorage.setItem("rl-guide-completed", JSON.stringify([...completedSteps]));
    quiz.querySelectorAll("[data-answer]").forEach((btn) => { btn.disabled = true; btn.classList.toggle("correct", Number(btn.dataset.answer) === steps[stepIndex].answer); btn.classList.toggle("wrong", btn === answerBtn && !correct); });
    quiz.querySelector(".guide-feedback").textContent = `${correct ? "✓ Muito bem! " : "↻ Quase. "}${steps[stepIndex].explain}`;
    quiz.querySelector(".guide-feedback").classList.add(correct ? "is-correct" : "is-hint");
    const stop = host.querySelector(`.guide-route-stop[data-route-step="${stepIndex}"]`); if (stop) { stop.classList.add("cleared"); stop.querySelector("span").innerHTML = svg("ok"); }
    const bar = host.querySelector(".guide-progress i"); if (bar) bar.style.width = `${Math.round(completedSteps.size / steps.length * 100)}%`;
    return;
  }
  const godBtn = event.target.closest("[data-god]");
  if (godBtn) { selectedGod = godBtn.dataset.god; render(); return; }
  const catBtn = event.target.closest("[data-category]");
  if (catBtn) { category = catBtn.dataset.category; render(); return; }
  if (event.target.closest("[data-toggle-favorites]")) { favoritesOnly = !favoritesOnly; render(); return; }
  const favBtn = event.target.closest("[data-favorite]");
  if (favBtn) { const key = favBtn.dataset.favorite; favorites.has(key) ? favorites.delete(key) : favorites.add(key); localStorage.setItem("rl-guide-favorites", JSON.stringify([...favorites])); render(); return; }
  const jumpBtn = event.target.closest("[data-favorite-jump]");
  if (jumpBtn) { const detail = host.querySelector(`#${CSS.escape(jumpBtn.dataset.favoriteJump)}`); if (detail) { detail.open = true; detail.scrollIntoView({ behavior: "smooth", block: "center" }); } return; }
  const termBtn = event.target.closest("[data-term]");
  if (termBtn) { glossaryTerm = termBtn.dataset.term; view = "glossary"; render(); return; }
  const rollBtn = event.target.closest("[data-roll-drill]");
  if (rollBtn) { const a = 1 + Math.floor(Math.random() * 20), d = 1 + Math.floor(Math.random() * 20), totalA = a + 4, totalD = d + 3, hit = totalA > totalD, crit = a === 20; const damage = hit ? Array.from({ length: 2 }, () => 1 + Math.floor(Math.random() * 8)).reduce((x, y) => x + y, 0) * (crit ? 2 : 1) : 0; drill = { a, d, totalA, totalD, hit, crit, damage }; render(); return; }
});
host.addEventListener("input", (event) => {
  if (event.target.id === "guideSearch") { const pos = event.target.selectionStart; query = event.target.value; render(); const input = host.querySelector("#guideSearch"); input?.focus(); input?.setSelectionRange(pos, pos); }
});
host.addEventListener("change", (event) => {
  if (event.target.matches("[data-scene-tag]")) { event.target.checked ? sceneTags.add(event.target.dataset.sceneTag) : sceneTags.delete(event.target.dataset.sceneTag); render(); }
  if (event.target.matches("[data-compare]")) { compareIds[Number(event.target.dataset.compare)] = event.target.value; render(); }
  if (event.target.matches("[data-quick-read]")) { quickRead = event.target.checked; render(); }
  if (event.target.matches("[data-favorites-only]")) { favoritesOnly = event.target.checked; render(); }
});

render();
