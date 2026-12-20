// ============================================================
// REVERSE LIFE — modelos do bestiário (monstros da mitologia grega)
// O narrador escolhe um modelo e ajusta o que quiser antes de salvar.
// Dano: 1 ponto = 1 ponto de vida do monstro (vida fixa, em pontos).
//
// Ficha:  tier (comum | elite | chefe | lendario) · color · desc · tactics · actions (ações por rodada, lembrete)
//   resist {tipo: multiplicador}   0 = imune · 0.5 = resiste · 1.5 / 2 = vulnerável (tipo do dano do ataque; arma/soco = "físico")
//   regen (vida por rodada, botão "nova rodada") · regenStop [tipos que cauterizam e suspendem a regeneração por 1 rodada]
//   enrage {at: % de vida restante, l, m: {atributo|ataque: n}, dmgBonus: {all|melee: dados}}  → Fase 2 automática
//   traits [{n, d}] traços narrativos · v (versão do modelo; fichas antigas mostram "atualizar")
//
// Ataque: name · attr · dmg · range (melee soma a Força) · targets (0 = só em si) · dt (tipo do dano) · bleed (%)
//   rs (atributo de defesa do alvo) · pierce (ignora couraça/armadura) · once (1x por combate) · phase (2 = só na Fase 2)
//   fx {l, min | acts, m, blockAction, dis, adv, end:{dmg}, burn:{d, g, every}}  (burn = queimadura progressiva: d + g×(tique-1) a cada "every" s; o alvo tenta apagar 1x com Agilidade)  efeito em quem for atingido
//   selfFx {l, min, m, dr, absorb, dmgBonus}  efeito no próprio monstro · heal (dados de cura em si)
// ============================================================

export const TIERS = {
  comum:    { label: "Comum",    rank: 1, color: "#9aa3ad" },
  elite:    { label: "Elite",    rank: 2, color: "#e0a23a" },
  chefe:    { label: "Chefe",    rank: 3, color: "#e0503a" },
  lendario: { label: "Lendário", rank: 4, color: "#c77dff" },
};

export const RESIST_TYPES = [
  { k: "físico", ico: "⚔️", l: "físico (armas e soco)" },
  { k: "impacto", ico: "🪨", l: "impacto" },
  { k: "fogo", ico: "🔥", l: "fogo" },
  { k: "elétrico", ico: "⚡", l: "elétrico" },
  { k: "aquático", ico: "💧", l: "aquático" },
  { k: "natural", ico: "🌿", l: "natural / veneno" },
  { k: "necrótico", ico: "💀", l: "necrótico" },
  { k: "luminoso", ico: "☀️", l: "luminoso / radiante" },
  { k: "psíquico", ico: "🧠", l: "psíquico" },
  { k: "mágico", ico: "✨", l: "mágico / arcano" },
];
export const DAMAGE_TYPES = [{ k: "", l: "físico" }, ...RESIST_TYPES.filter((t) => t.k !== "físico").map((t) => ({ k: t.k, l: t.k }))];

// Convocados (cards próprios, criados por poderes). Vida bem baixa de propósito: caem em poucos golpes.
export const SUMMON_TEMPLATES = {
  guerreiro_lamina: { ico: "🗡️", tier: "comum", color: "#7a5cc0", fullName: "Guerreiro Espectral — Lâmina", kind: "Espectro convocado",
    desc: "Soldado de um exército esquecido, de armadura rachada e olhos de chama pálida. Responde só ao Rei dos Mortos.",
    tactics: "Frágil, mas golpeia sem hesitar. Luz e impacto o dissipam; veneno e mente não o afetam.",
    attrs: { forca: 4, agilidade: 3, vigor: 2, carisma: 0, intelecto: 0 }, hpMax: 40, armor: 0, actions: 1,
    resist: { necrótico: 0, psíquico: 0, natural: 0, luminoso: 1.5, impacto: 1.5 },
    traits: [{ n: "Sem energia vital", d: "Não pode ser absorvido pelo Bidente e se dissipa ao ser derrotado." }],
    attacks: [{ name: "Corte espectral", attr: "forca", dmg: "2d6", range: "melee", targets: 1, dt: "necrótico", fx: { l: "Ferida espectral (-2 ataques)", min: 3, m: { ataque: -2 } } }] },
  guerreiro_lanca: { ico: "🔱", tier: "comum", color: "#8f6fe0", fullName: "Guerreiro Espectral — Lança", kind: "Espectro convocado",
    desc: "Lanceiro de um exército esquecido: atinge de longe e desaparece antes do revide.",
    tactics: "Ataca à distância. Luz e impacto o dissipam; veneno e mente não o afetam.",
    attrs: { forca: 2, agilidade: 5, vigor: 2, carisma: 0, intelecto: 0 }, hpMax: 40, armor: 0, actions: 1,
    resist: { necrótico: 0, psíquico: 0, natural: 0, luminoso: 1.5, impacto: 1.5 },
    traits: [{ n: "Sem energia vital", d: "Não pode ser absorvido pelo Bidente e se dissipa ao ser derrotado." }],
    attacks: [{ name: "Lança espectral", attr: "agilidade", dmg: "2d6", range: "ranged", targets: 1, rs: "agilidade", dt: "necrótico", fx: { l: "Frio espectral (-2 Agilidade)", min: 3, m: { agilidade: -2 } } }] },
};

export const MONSTER_TEMPLATES = [
  { id: "furia", v: 2, ico: "🦇", tier: "elite", color: "#c0392b", fullName: "Fúria", kind: "Espírito alado da vingança",
    desc: "Asas de morcego, chicote em chamas e uma voz que lembra cada culpa que você tentou esquecer.",
    tactics: "Atordoa a mente do grupo e some no ar. Frágil à luz do sol e a raios; imune a ataques psíquicos.",
    attrs: { forca: 5, agilidade: 8, vigor: 5, carisma: 7, intelecto: 6 }, hpMax: 200, armor: 3, actions: 2,
    resist: { psíquico: 0, necrótico: 0.5, luminoso: 1.5, elétrico: 1.5 },
    enrage: { at: 50, l: "Frenesi das Fúrias", m: { agilidade: 2, forca: 2, ataque: 2 }, dmgBonus: { all: "1d6" } },
    traits: [{ n: "Voadora", d: "Paira fora do alcance de quem não voa; só ataques à distância ou poderes a atingem sem um bom plano." }, { n: "Remorso", d: "Ao derrubar alguém, sussurra seus piores erros: o narrador pode exigir um teste de Carisma contra pânico." }],
    attacks: [
      { name: "Garras de bronze", attr: "agilidade", dmg: "3d6", range: "melee", targets: 1, bleed: 30, dt: "" },
      { name: "Açoite de remorso", attr: "carisma", dmg: "3d6", range: "ranged", targets: 3, rs: "intelecto", dt: "psíquico", fx: { l: "Remorso (-3 Intelecto, -2 Carisma)", min: 10, m: { intelecto: -3, carisma: -2 } } },
      { name: "Grito aterrador", attr: "carisma", dmg: "", range: "ranged", targets: 4, rs: "vigor", once: true, fx: { l: "Aterrorizado (-4 nos ataques)", min: 5, m: { ataque: -4 } } },
      { name: "Revoada dilacerante", attr: "agilidade", dmg: "4d6", range: "melee", targets: 3, bleed: 25, phase: 2, rs: "agilidade" },
    ] },
  { id: "minotauro", v: 2, ico: "🐂", tier: "elite", color: "#a0522d", fullName: "Minotauro", kind: "Besta do labirinto",
    desc: "Duas vezes a altura de um homem, músculos de touro e uma fúria que nunca aprendeu a parar.",
    tactics: "Bate forte e investe em linha reta. Burro: sofre mais de poderes psíquicos. Resiste a pancadas, não a lâminas.",
    attrs: { forca: 10, agilidade: 3, vigor: 9, carisma: 2, intelecto: 2 }, hpMax: 280, armor: 5, actions: 1,
    resist: { impacto: 0.5, psíquico: 1.5 },
    enrage: { at: 40, l: "Fúria Cega", m: { forca: 3, agilidade: 2, ataque: 2 }, dmgBonus: { melee: "1d8" } },
    traits: [{ n: "Sentido do Labirinto", d: "Não se perde nem é surpreendido em corredores, túneis ou cavernas." }, { n: "Pele de touro", d: "A couraça natural reduz cada golpe; armas pesadas e poderes passam melhor." }],
    attacks: [
      { name: "Chifrada", attr: "forca", dmg: "3d10", range: "melee", targets: 1, bleed: 20 },
      { name: "Investida do Labirinto", attr: "forca", dmg: "4d8", range: "melee", targets: 2, rs: "forca", once: true, fx: { l: "Derrubado pela investida", acts: 1 } },
      { name: "Destruir tudo", attr: "forca", dmg: "3d10", range: "melee", targets: 3, bleed: 25, phase: 2, rs: "agilidade" },
    ] },
  { id: "hidra", v: 2, ico: "🐍", tier: "chefe", color: "#2e8b57", fullName: "Hidra de Lerna", kind: "Serpente de muitas cabeças",
    desc: "Cada pescoço cortado vira dois. O hálito apodrece pedra e o sangue corrói aço.",
    tactics: "Regenera 15 de vida por rodada. Fogo cauteriza e suspende a regeneração por 1 rodada. Veneno não funciona; água a protege.",
    attrs: { forca: 8, agilidade: 5, vigor: 11, carisma: 3, intelecto: 4 }, hpMax: 380, armor: 4, actions: 2,
    resist: { fogo: 1.5, natural: 0, aquático: 0.5 }, regen: 15, regenStop: ["fogo"],
    enrage: { at: 50, l: "Cabeças Duplicadas", m: { forca: 2, ataque: 1 }, dmgBonus: { all: "1d6" } },
    traits: [{ n: "Regeneração", d: "Recupera 15 de vida a cada nova rodada, a menos que tenha sofrido dano de fogo desde a última." }, { n: "Sangue ácido", d: "Armas que a ferem de perto podem corroer: o narrador pode pedir teste do item." }],
    attacks: [
      { name: "Mordidas múltiplas", attr: "forca", dmg: "3d8", range: "melee", targets: 3, bleed: 20 },
      { name: "Cuspe ácido", attr: "agilidade", dmg: "3d8", range: "ranged", targets: 2, rs: "agilidade", dt: "natural", fx: { l: "Queimadura ácida (-3 Vigor)", min: 10, m: { vigor: -3 } } },
      { name: "Névoa venenosa", attr: "vigor", dmg: "2d6", range: "ranged", targets: 8, rs: "vigor", dt: "natural", once: true, fx: { l: "Envenenado (-3 Força, -3 Agilidade)", min: 10, m: { forca: -3, agilidade: -3 } } },
      { name: "Tempestade de presas", attr: "forca", dmg: "4d8", range: "melee", targets: 4, bleed: 30, phase: 2, rs: "agilidade" },
    ] },
  { id: "quimera", v: 2, ico: "🦁", tier: "elite", color: "#d9822b", fullName: "Quimera", kind: "Fera de três cabeças",
    desc: "Leão na frente, cabra no meio, serpente na cauda. Cada cabeça tem a sua fome.",
    tactics: "Três frentes de ataque. Imune a fogo; água a enfraquece. O sopro é limitado: faça o grupo se espalhar.",
    attrs: { forca: 8, agilidade: 6, vigor: 8, carisma: 3, intelecto: 4 }, hpMax: 250, armor: 4, actions: 2,
    resist: { fogo: 0, aquático: 1.5 },
    enrage: { at: 50, l: "Cabeças em Fúria", m: { ataque: 2, agilidade: 1 }, dmgBonus: { all: "1d6" } },
    traits: [{ n: "Três cabeças", d: "Pode atacar com duas cabeças na mesma rodada (use as 2 ações)." }, { n: "Cauda de serpente", d: "A cauda ataca quem estiver atrás dela." }],
    attacks: [
      { name: "Mordida do leão", attr: "forca", dmg: "3d8", range: "melee", targets: 1, bleed: 25 },
      { name: "Chifres da cabra", attr: "forca", dmg: "3d6", range: "melee", targets: 1, rs: "forca", fx: { l: "Derrubado pelos chifres", acts: 1 } },
      { name: "Veneno da serpente", attr: "agilidade", dmg: "2d6", range: "melee", targets: 1, rs: "vigor", dt: "natural", fx: { l: "Envenenado (-3 Vigor, fim: -6 de dano)", min: 10, m: { vigor: -3 }, end: { dmg: 6 } } },
      { name: "Sopro de fogo", attr: "agilidade", dmg: "4d8", range: "ranged", targets: 3, rs: "agilidade", dt: "fogo", once: true, fx: { l: "Em chamas", min: 3, burn: { d: 2, g: 1, every: 45 } } },
      { name: "Sopro ardente", attr: "agilidade", dmg: "5d8", range: "ranged", targets: 4, rs: "agilidade", dt: "fogo", once: true, phase: 2, fx: { l: "Em chamas", min: 3, burn: { d: 3, g: 2, every: 45 } } },
    ] },
  { id: "cerbero", v: 2, ico: "🐕", tier: "chefe", color: "#7a3fb0", fullName: "Cérbero", kind: "Guardião do Submundo",
    desc: "Três cabeças, três vozes de trovão. Nenhuma alma passa por ele sem permissão de Hades.",
    tactics: "Cobre a retaguarda inteira com mordidas e uivos. Imune a necrótico; luz e raios o incomodam. Os bolos de mel o distraem (narrador).",
    attrs: { forca: 10, agilidade: 5, vigor: 10, carisma: 6, intelecto: 3 }, hpMax: 400, armor: 5, actions: 2,
    resist: { necrótico: 0, fogo: 0.5, psíquico: 0.5, luminoso: 1.5 },
    enrage: { at: 50, l: "Três Cabeças Enfurecidas", m: { forca: 2, vigor: 1, ataque: 2 }, dmgBonus: { melee: "1d8" } },
    traits: [{ n: "Guardião", d: "Quando um aliado do grupo tenta passar por ele, o narrador pode pedir que o ataque contra quem fugiu seja imediato." }, { n: "Três cabeças", d: "Nunca é flanqueado: não ganha bônus de surpresa contra ele." }],
    attacks: [
      { name: "Três mordidas", attr: "forca", dmg: "3d8", range: "melee", targets: 3, bleed: 25, rs: "agilidade" },
      { name: "Uivo infernal", attr: "carisma", dmg: "", range: "ranged", targets: 8, rs: "vigor", once: true, fx: { l: "Paralisado de medo", acts: 1, blockAction: true } },
      { name: "Baforada do Tártaro", attr: "vigor", dmg: "4d8", range: "ranged", targets: 3, rs: "vigor", dt: "necrótico", fx: { l: "Maldito (-3 Vigor)", min: 10, m: { vigor: -3 } } },
      { name: "Despedaçar", attr: "forca", dmg: "5d8", range: "melee", targets: 1, bleed: 40, pierce: true, phase: 2, rs: "agilidade" },
    ] },
  { id: "harpia", v: 2, ico: "🦅", tier: "comum", color: "#6aa3c9", fullName: "Harpia", kind: "Ave de rapina",
    desc: "Corpo de ave, rosto de mulher e garras que roubam comida, armas e fôlego.",
    tactics: "Rápida e difícil de acertar com armas, mas frágil. Raios a derrubam. Aparece em bando: duplique a ficha.",
    attrs: { forca: 4, agilidade: 9, vigor: 4, carisma: 2, intelecto: 3 }, hpMax: 110, armor: 1, actions: 1,
    resist: { elétrico: 1.5 },
    traits: [{ n: "Bando", d: "Costuma vir em 3 ou 4. Use ⧉ duplicar para montar o bando." }, { n: "Ladra", d: "Ao acertar, pode arrancar um item solto do alvo (narrador decide)." }],
    attacks: [
      { name: "Garras", attr: "agilidade", dmg: "3d6", range: "melee", targets: 1, bleed: 25 },
      { name: "Rajada de vento", attr: "agilidade", dmg: "2d6", range: "ranged", targets: 3, rs: "forca", dt: "natural", fx: { l: "Desequilibrado (-4 Agilidade)", min: 5, m: { agilidade: -4 } } },
      { name: "Mergulho predador", attr: "agilidade", dmg: "4d6", range: "melee", targets: 1, once: true, bleed: 35 },
    ] },
  { id: "gorgona", v: 2, ico: "🪨", tier: "elite", color: "#5fae8f", fullName: "Górgona", kind: "Criatura de olhar mortal",
    desc: "Cabelos de serpentes vivas e um olhar que transforma quem o encara em estátua.",
    tactics: "Imune a veneno. Priorize-a antes do olhar: quem desvia os olhos ou usa reflexo (escudo polido) se protege (narrador).",
    attrs: { forca: 6, agilidade: 7, vigor: 8, carisma: 9, intelecto: 7 }, hpMax: 230, armor: 3, actions: 2,
    resist: { natural: 0, psíquico: 0.5 },
    enrage: { at: 50, l: "Olhar Desvelado", m: { carisma: 3, ataque: 1 }, dmgBonus: { all: "1d6" } },
    traits: [{ n: "Reflexo", d: "Um escudo polido ou espelho pode refletir o olhar contra ela (o narrador resolve; sugestão: ela falha automaticamente no primeiro olhar)." }, { n: "Serpentes vivas", d: "Quem corta os cabelos é picado: 1d6 de veneno." }],
    attacks: [
      { name: "Cabelos de serpente", attr: "agilidade", dmg: "3d6", range: "melee", targets: 2, bleed: 20, rs: "vigor", dt: "natural", fx: { l: "Veneno de serpente (-3 Vigor, fim: -5 de dano)", min: 10, m: { vigor: -3 }, end: { dmg: 5 } } },
      { name: "Cauda constritora", attr: "forca", dmg: "3d8", range: "melee", targets: 1, rs: "forca", fx: { l: "Enrolado (-3 Agilidade)", min: 3, m: { agilidade: -3 } } },
      { name: "Olhar de pedra", attr: "carisma", dmg: "", range: "ranged", targets: 2, rs: "vigor", once: true, fx: { l: "Petrificado (1 ação)", acts: 1, blockAction: true } },
      { name: "Olhar mortal", attr: "carisma", dmg: "4d10", range: "ranged", targets: 3, rs: "vigor", dt: "psíquico", pierce: true, once: true, phase: 2, fx: { l: "Petrificado (1 ação)", acts: 1, blockAction: true } },
    ] },
  { id: "ciclope", v: 2, ico: "👁️", tier: "elite", color: "#c8873a", fullName: "Ciclope", kind: "Gigante de um olho só",
    desc: "Braços como troncos, uma clava feita de árvore inteira e um único olho que não perdoa.",
    tactics: "Lento, mas devastador. Fogo o incomoda pouco (forjador); poderes psíquicos o confundem. Acertar o olho ajuda.",
    attrs: { forca: 10, agilidade: 3, vigor: 9, carisma: 1, intelecto: 2 }, hpMax: 300, armor: 5, actions: 1,
    resist: { fogo: 0.5, psíquico: 1.5 },
    enrage: { at: 40, l: "Olho Injetado de Sangue", m: { forca: 3, ataque: 2 }, dmgBonus: { melee: "1d10" } },
    traits: [{ n: "Olho único", d: "Um ataque à distância com 20 natural no olho pode cegá-lo (narrador aplica 'Cego': -4 nos ataques por 5 min)." }, { n: "Gigante", d: "Atravessa terreno difícil e derruba pequenas construções." }],
    attacks: [
      { name: "Clava esmagadora", attr: "forca", dmg: "4d8", range: "melee", targets: 1, bleed: 10 },
      { name: "Arremesso de rocha", attr: "forca", dmg: "4d10", range: "ranged", targets: 1, rs: "agilidade", dt: "impacto", fx: { l: "Soterrado (-3 Agilidade)", min: 5, m: { agilidade: -3 } } },
      { name: "Pisão sísmico", attr: "forca", dmg: "3d8", range: "melee", targets: 4, rs: "agilidade", once: true, fx: { l: "Derrubado pelo tremor", acts: 1 } },
    ] },
  { id: "esqueleto", v: 2, ico: "💀", tier: "comum", color: "#c9c2a8", fullName: "Esqueleto guerreiro", kind: "Morto-vivo",
    desc: "Ossos presos por magia antiga, armadura de bronze e uma lealdade que a morte não quebrou.",
    tactics: "Resistente a veneno e mente. Porretes, impacto e luz o quebram bem. Costuma vir em grupo.",
    attrs: { forca: 7, agilidade: 5, vigor: 6, carisma: 0, intelecto: 2 }, hpMax: 110, armor: 3, actions: 1,
    resist: { necrótico: 0, psíquico: 0, natural: 0, impacto: 1.5, luminoso: 1.5 },
    traits: [{ n: "Morto-vivo", d: "Não sangra, não dorme e ignora medo." }, { n: "Reconstituição", d: "Quem tem o poder de Hades/Hécate por perto pode levantá-lo de novo com 30 de vida (narrador)." }],
    attacks: [
      { name: "Espada de bronze", attr: "forca", dmg: "3d8", range: "melee", targets: 1, bleed: 15 },
      { name: "Giro mortal", attr: "forca", dmg: "2d8", range: "melee", targets: 2, rs: "agilidade" },
      { name: "Escudo de ossos", attr: "forca", dmg: "", range: "melee", targets: 0, once: true, selfFx: { l: "Escudo de ossos (-5 por golpe)", min: 3, dr: 5 } },
    ] },
  { id: "caoinfernal", v: 2, ico: "🔥", tier: "comum", color: "#e0503a", fullName: "Cão infernal", kind: "Fera das sombras",
    desc: "Pelo negro como carvão, olhos de brasa e um faro que acha quem tenta se esconder.",
    tactics: "Rápido, queima ao morder e uiva para assustar. Água e luz o ferem mais. Caça em matilha.",
    attrs: { forca: 6, agilidade: 8, vigor: 6, carisma: 3, intelecto: 2 }, hpMax: 150, armor: 2, actions: 1,
    resist: { fogo: 0, necrótico: 0.5, aquático: 1.5, luminoso: 1.5 },
    enrage: { at: 50, l: "Chamas Famintas", m: { agilidade: 2, ataque: 1 }, dmgBonus: { melee: "1d6" } },
    traits: [{ n: "Matilha", d: "Chega em grupo de 2 a 5. Duplique a ficha para a matilha." }, { n: "Faro sombrio", d: "Rastreia por cheiro: difícil se esconder dele." }],
    attacks: [
      { name: "Mordida flamejante", attr: "forca", dmg: "3d8", range: "melee", targets: 1, bleed: 25, rs: "agilidade", dt: "fogo", fx: { l: "Em chamas", min: 2, burn: { d: 1, g: 1, every: 30 } } },
      { name: "Salto das sombras", attr: "agilidade", dmg: "3d6", range: "melee", targets: 1, rs: "forca", fx: { l: "Derrubado pelo salto", acts: 1 } },
      { name: "Uivo", attr: "carisma", dmg: "", range: "ranged", targets: 4, rs: "vigor", once: true, fx: { l: "Assustado (-3 nos ataques)", min: 5, m: { ataque: -3 } } },
    ] },
  { id: "drakon", v: 2, ico: "🐉", tier: "lendario", color: "#c77dff", fullName: "Drakon", kind: "Dragão ancestral",
    desc: "Um dragão tão antigo quanto os primeiros templos. Cada escama já viu um herói morrer.",
    tactics: "Três ações por rodada. Imune a fogo, resiste a veneno; água o fere. Na Fase 2 muda de patamar: cure o grupo e foque dano antes.",
    attrs: { forca: 12, agilidade: 6, vigor: 13, carisma: 8, intelecto: 8 }, hpMax: 550, armor: 6, actions: 3,
    resist: { fogo: 0, natural: 0.5, elétrico: 0.5, aquático: 1.5 },
    enrage: { at: 50, l: "Sangue do Dragão", m: { forca: 3, agilidade: 2, ataque: 2 }, dmgBonus: { all: "1d8" } },
    traits: [{ n: "Escamas ancestrais", d: "Couraça natural alta: armas leves quase não passam. Use poderes e armas pesadas." }, { n: "Aura de pavor", d: "O narrador pode exigir teste de Vigor de quem se aproxima pela primeira vez." }],
    attacks: [
      { name: "Mordida", attr: "forca", dmg: "4d8", range: "melee", targets: 1, bleed: 30, rs: "agilidade" },
      { name: "Golpe de cauda", attr: "forca", dmg: "3d8", range: "melee", targets: 4, rs: "forca", fx: { l: "Derrubado pela cauda", acts: 1 } },
      { name: "Rugido ancestral", attr: "carisma", dmg: "", range: "ranged", targets: 8, rs: "vigor", once: true, fx: { l: "Aterrorizado (-4 nos ataques)", min: 5, m: { ataque: -4 } } },
      { name: "Sopro de fogo", attr: "agilidade", dmg: "6d8", range: "ranged", targets: 8, rs: "agilidade", dt: "fogo", once: true, fx: { l: "Em chamas", min: 3, burn: { d: 3, g: 2, every: 45 } } },
      { name: "Fôlego do Dragão", attr: "vigor", dmg: "", range: "melee", targets: 0, once: true, phase: 2, heal: "5d10" },
      { name: "Devorar", attr: "forca", dmg: "6d8", range: "melee", targets: 1, bleed: 40, pierce: true, phase: 2, rs: "agilidade" },
      { name: "Sopro cataclísmico", attr: "agilidade", dmg: "7d8", range: "ranged", targets: 8, rs: "agilidade", dt: "fogo", once: true, phase: 2, fx: { l: "Em chamas", min: 3, burn: { d: 4, g: 2, every: 45 } } },
    ] },
];

export const TEMPLATE_BY_ID = Object.fromEntries(MONSTER_TEMPLATES.map((t) => [t.id, t]));
