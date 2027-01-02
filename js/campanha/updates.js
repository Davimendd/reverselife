// ============================================================
// Notificações da campanha: lista de atualizações do sistema.
//
// PARA ANUNCIAR UMA ATUALIZAÇÃO NOVA: acrescente um item no
// COMEÇO de UPDATES, com um "id" que nunca foi usado, e aumente
// o CACHE_NAME no sw.js. O selo de "novo" aparece sozinho.
//   sistemas: "percy" | "hunger" | "d20" | "d6" | "todos"
//
// Não usa o Firestore (não gasta a cota diária). O que já foi
// visto fica guardado neste aparelho, por conta.
// ============================================================
import { showLevelNews } from "../percy/news.js";
import { isPercy, isHunger } from "../percy/percy.js";

export const UPDATES = [
  {
    id: "sorteio-visual", sistemas: ["percy"], tag: "Bestiário",
    titulo: "A caçada ganhou visual novo",
    texto: ["Indicações com retrato e barra de chance, sorteio animado, aviso de tela redesenhado e regras mais fáceis de ler."],
  },
  {
    id: "sorteio-explicado", sistemas: ["percy"], tag: "Bestiário",
    titulo: "Sorteio dos monstros à vista de todos",
    texto: ["Cada sorteio agora aparece na tela, no card do monstro e no histórico, com a chance e os motivos do escolhido.", "Veja as regras e os bônus no bestiário (“Quem os monstros atacam”) ou em Guias > Caçada."],
  },
  {
    id: "monstros-cacam", sistemas: ["percy"], tag: "Bestiário",
    titulo: "Os monstros agora escolhem a presa",
    texto: ["Ao atacar com um monstro, o narrador vê indicações de alvo e pode sortear. Filhos dos Três Grandes, quem mais o feriu, os mais ricos, os de maior nível e outros chamam mais atenção.", "Um monstro não ataca o mesmo semideus duas vezes seguidas, a menos que não haja outra opção."],
  },
  {
    id: "monstros-reforcados", sistemas: ["percy"], tag: "Bestiário",
    titulo: "Os monstros ficaram mais fortes",
    texto: ["Todos os modelos ganharam mais vida, couraça, atributos e dano, para acompanhar os itens e dons de nível.", "Narradores: use o botão “reforçar todos os monstros” no bestiário para atualizar os que já estão na campanha."],
  },
  {
    id: "missoes-so-em-grupo", sistemas: ["percy"], tag: "Missões Divinas",
    titulo: "Agora todas as missões são em grupo",
    texto: [
      "As 24 missões individuais viraram missões para duplas, trios ou quartetos, com o mesmo deus, título e raridade.",
      "Se uma missão individual já estava no quadro, ela continua até ser feita ou o tempo dela acabar.",
    ],
  },
  {
    id: "precos-15", sistemas: ["percy"], tag: "Empório",
    titulo: "Preços reajustados",
    texto: ["Os itens do Empório ficaram cerca de 15% mais caros, e os baratos muito úteis (curas, antídotos, controle e itens de uso repetível) subiram mais, a partir da próxima leva. A venda continua pagando metade do preço do catálogo, então também rende um pouco mais."],
  },
  {
    id: "arsenal-rodizio", sistemas: ["percy"], tag: "Empório",
    titulo: "Arsenal novo e prateleiras mais variadas",
    texto: ["8 armas, 5 armaduras e 5 escudos novos. As defesas novas mudam atributos enquanto equipadas.", "O Empório agora faz rodízio: um item só repete depois que todos os da mesma raridade passaram por lá.", "A romã virou o Pacto de Tânatos."],
  },
  {
    id: "itens-dois-modos", sistemas: ["percy"], tag: "Itens",
    titulo: "Itens com dois modos e 8 relíquias novas",
    texto: ["Mapa do Acampamento, Lanterna de Hefesto, Flauta de Pã, Colar de Harmonia, Tirso, Cálice de Vinho e Corda de Seda agora têm dois modos: escolha no botão, na hora de usar. Quem já tinha o item recebe a novidade.", "Novos no Empório de Hermes e nos drops: Moeda de Jano, Frasco do Rio Lete, Dentes de Drakon, Romã de Perséfone, Asas de Ícaro, Espelho de Narciso, Ampulheta de Cronos e Presa da Quimera."],
  },
  {
    id: "icones-emporio-celular", sistemas: ["percy"], tag: "Empório",
    titulo: "Ícones ajustados no celular",
    texto: ["Corrigido: os ícones dos itens não passam mais da moldura no Empório de Hermes."],
  },
  {
    id: "icones-itens-percy", sistemas: ["percy"], tag: "Itens",
    titulo: "Cada item com seu ícone",
    texto: ["Os itens de Percy Jackson agora têm um desenho próprio no inventário, no Empório de Hermes e nos drops de monstros.", "Cada ícone tem a cor do material, e a moldura indica a raridade: cinza (comum), bronze (raro) e dourada com gemas (lendário)."],
  },
  {
    id: "apolo-sinfonia", sistemas: ["percy"], tag: "Apolo",
    titulo: "Apolo afinou a lira",
    texto: ["Novo poder: Sinfonia do Sol, um combo em três movimentos.", "Novas ações na Flecha, no Toque de Asclépio, no Arco, na Lira e no Laurel.", "Apoteose Solar: cura de 6d10 para 5d10, mas os aliados ganham um manto que queima atacantes.", "Visual novo: cada carta de Apolo ganhou uma arte animada, e os efeitos dele têm auras próprias nas fichas.", "Corrigido: a Sinfonia do Sol agora aparece em Apolo, e as descrições dos poderes e presentes foram reescritas.", "Os presentes de Apolo ganharam cartas de relíquia, com cores próprias e arte maior.", "Botões das cartas de Apolo mais legíveis, e cada presente agora tem um único desenho."]
  },
  {
    id: "emporio-banca", sistemas: ["percy"], tag: "Empório de Hermes",
    titulo: "O Empório ganhou uma banca nova",
    texto: ["Toldo, balcão e mercadorias com visual novo, com a raridade destacada em cada peça."]
  },
  {
    id: "narradores-nas-regras", sistemas: ["todos"], tag: "Campanha",
    titulo: "Narradores agora ficam nas regras",
    texto: ["A linha de narradores e co-narradores foi para a aba de regras e recolhe junto com ela."]
  },
  {
    id: "itens-de-reparo", sistemas: ["percy"], tag: "Empório de Hermes",
    titulo: "Novos itens de reparo",
    texto: [
      "Pedra de Amolar, Rebites e Tiras de Couro, Graxa do Chalé Nove, Solda de Bronze Celestial e Martelo de Ciclope de Bolso.",
      "Toda nova leva do Empório traz pelo menos um item de reparo. O Kit de Hefesto continua sendo o mais forte."
    ]
  },
  {
    id: "desgaste-e-forja", sistemas: ["percy"], tag: "Itens",
    titulo: "Armas agora desgastam",
    texto: [
      "Armas e objetos mágicos permanentes têm durabilidade: 15, 25 ou 40 usos, conforme o nível. Um 1 natural gasta 3. Zerou, quebrou até ser consertado.",
      "O Kit de Ferramentas de Hefesto conserta tudo, tem 8 usos e custa 25 dracmas. Peça quebrada gasta 2 usos; 6 no dado é obra-prima (filhos de Hefesto: 5 ou 6)."
    ]
  },
  {
    id: "mais-missoes-em-grupo", sistemas: ["percy"], tag: "Missões Divinas",
    titulo: "Muito mais missões em grupo",
    texto: [
      "A maioria das Missões Divinas agora é para duplas, trios ou quartetos, com dezenas de aventuras novas.",
      "Ainda saem algumas missões individuais, uma por divindade."
    ]
  },
  {
    id: "missao-grupo-tempo-extra", sistemas: ["percy"], tag: "Missões Divinas",
    titulo: "Missão em grupo ganha tempo extra",
    texto: [
      "Se uma missão em conjunto já foi começada e o tempo acabar com partes faltando, ela recebe mais tempo: metade do intervalo normal.",
      "Isso acontece uma única vez por missão. Se ninguém tiver feito nenhuma parte, não há tempo extra."
    ]
  },
  {
    id: "missao-pai-divino", sistemas: ["percy"], tag: "Missões Divinas",
    titulo: "Missão do seu pai ou mãe divina paga mais dracmas",
    texto: [
      "Quando a missão é do seu parente divino, você recebe 50% a mais sobre a recompensa em dracmas."
    ]
  },
  {
    id: "niveis-e-dons", sistemas: ["percy"], tag: "Progressão",
    titulo: "Níveis, dons e títulos",
    texto: ["Itens especiais sobem o nível da ficha, cada nível dá um título e libera a escolha de um dom."],
    acao: { rotulo: "Abrir aviso completo", abrir: (uid) => showLevelNews(uid, { force: true }) }
  }
];

const systemOf = (c) => isPercy(c) ? "percy" : isHunger(c) ? "hunger" : c?.diceSystem === "d20" ? "d20" : "d6";
const updatesFor = (c) => {
  const sys = systemOf(c);
  return UPDATES.filter((u) => u.sistemas.includes("todos") || u.sistemas.includes(sys));
};

const keyOf = (uid) => `rl_notificacoes_vistas:${uid || "local"}`;
const memory = new Map();   // reserva para quando o navegador não deixa guardar
function readSeen(uid){
  try { return new Set(JSON.parse(localStorage.getItem(keyOf(uid))) || []); }
  catch (e) { return new Set(memory.get(keyOf(uid)) || []); }
}
function writeSeen(uid, seen){
  memory.set(keyOf(uid), [...seen]);
  try { localStorage.setItem(keyOf(uid), JSON.stringify([...seen])); } catch (e) { /* fica só na memória */ }
}

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

let campaign = null, uid = null, closePanel = null;

// Chamado sempre que o cabeçalho da campanha é desenhado (e com null ao sair).
export function syncUpdates(nextCampaign, nextUid){
  campaign = nextCampaign; uid = nextUid;
  if (!campaign && closePanel) closePanel();
  paintBadge();
}

function paintBadge(){
  const btn = document.getElementById("updatesBtn");
  if (!btn || !campaign) return;
  const seen = readSeen(uid);
  const n = updatesFor(campaign).filter((u) => !seen.has(u.id)).length;
  const badge = btn.querySelector(".updates-badge");
  badge.hidden = !n;
  badge.textContent = n;
  btn.classList.toggle("has-new", !!n);
  btn.setAttribute("aria-label", n ? `Notificações da campanha, ${n} nova${n > 1 ? "s" : ""}` : "Notificações da campanha");
}

function openPanel(){
  if (!campaign || closePanel) return;
  const list = updatesFor(campaign);
  const seen = readSeen(uid);
  const before = document.activeElement;

  const overlay = el("div", "modal-overlay updates-overlay");
  const card = el("div", "modal-card updates-card");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-label", "Notificações da campanha");
  const bar = el("div", "terminal-bar");
  const x = el("button", "modal-close", "✕");
  x.type = "button"; x.setAttribute("aria-label", "Fechar");
  bar.append(el("span", "terminal-title", "Notificações da campanha"), x);
  const body = el("div", "updates-list");
  if (!list.length) body.append(el("p", "updates-empty", "Nenhuma atualização para este sistema ainda."));

  list.forEach((u) => {
    const isNew = !seen.has(u.id);
    const item = el("details", isNew ? "updates-item is-new" : "updates-item");
    item.open = isNew;
    const head = el("summary");
    const title = el("span", "updates-title");
    title.append(el("small", "", u.tag), el("b", "", u.titulo));
    head.append(title);
    if (isNew) head.append(el("em", "updates-new", "novo"));
    item.append(head);
    u.texto.forEach((t) => item.append(el("p", "", t)));
    if (u.acao){
      const go = el("button", "btn-mini", u.acao.rotulo);
      go.type = "button";
      go.onclick = () => { const who = uid; closePanel(); u.acao.abrir(who); };
      item.append(go);
    }
    body.append(item);
  });

  const onKey = (e) => { if (e.key === "Escape") closePanel(); };
  closePanel = () => {
    closePanel = null;
    document.removeEventListener("keydown", onKey);
    overlay.remove();
    if (before?.isConnected) before.focus({ preventScroll: true });
  };
  x.onclick = () => closePanel();
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  document.addEventListener("keydown", onKey);
  card.append(bar, body);
  overlay.append(card);
  document.body.append(overlay);
  x.focus({ preventScroll: true });

  list.forEach((u) => seen.add(u.id));
  writeSeen(uid, seen);
  paintBadge();
}

document.getElementById("updatesBtn")?.addEventListener("click", openPanel);
