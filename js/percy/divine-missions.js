// Catálogo das missões divinas: um desafio solo por progenitor (os em grupo ficam em joint-missions.js).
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

export const DIVINE_MISSIONS = {
  zeus: [
    { tier:"comum", title:"Sinal no céu", task:"Toque o vidro de uma janela enquanto observa o céu e descreva um sinal que você pediria a Zeus.", guide:"Pode ser uma nuvem, uma mudança de luz ou apenas o som do vento; narre o que seu personagem interpreta." },
  ],
  poseidon: [
    { tier:"rara", title:"A onda que leva", task:"Molhe o corpo inteiro com água e conte ao mar um medo que deseja deixar para trás.", guide:"Narre o caminho até a água, o instante em que mergulha ou se molha, e o que muda quando retorna." },
  ],
  hades: [
    { tier:"lendaria", title:"Uma dívida com os mortos", task:"Desça simbolicamente ao mundo inferior para recuperar uma verdade, encare uma lembrança dolorosa e ofereça a Hades algo que tenha valor real para seu personagem.", guide:"Narre a descida, um guardião ou obstáculo, o encontro com a lembrança, a oferta e o retorno transformado." },
  ],
  hecate: [
    { tier:"comum", title:"Luz na encruzilhada", task:"Acenda uma luz ou use a lanterna do celular e peça a Hécate clareza para uma escolha.", guide:"Descreva duas opções, a sombra ao redor e que detalhe da luz parece uma resposta." },
  ],
  demeter: [
    { tier:"rara", title:"Colheita compartilhada", task:"Prepare ou compartilhe um alimento e conte a Deméter uma ocasião em que dividir algo fortaleceu seu grupo.", guide:"Narre o preparo ou a partilha, as pessoas presentes e uma lembrança de cuidado ou abundância." },
  ],
  ares: [
    { tier:"lendaria", title:"Vitória sem troféu", task:"Entre em um confronto para proteger outra pessoa, recuse uma vitória fácil que feriria um inocente e prove a Ares que sabe quando encerrar a batalha.", guide:"Narre as forças em jogo, uma escolha tática, o risco que aceita, a decisão de poupar e o custo da vitória." },
  ],
  apolo: [
    { tier:"comum", title:"Uma nota de luz", task:"Cante, assobie ou escreva uma linha de música para Apolo e associe-a a uma lembrança feliz.", guide:"Não precisa cantar bem: conte o ritmo, a imagem que ele evoca e por que a lembrança importa." },
  ],
  iris: [
    { tier:"rara", title:"Mensagem pela chuva", task:"Crie uma mensagem importante e imagine como a enviaria por um arco-íris a alguém que não pode alcançar.", guide:"Narre a preparação, o destinatário, a mensagem e o que espera que aconteça quando ela chegar." },
  ],
  circe: [
    { tier:"lendaria", title:"A ilha das escolhas", task:"Resista a uma transformação imposta por Circe, descubra quem se beneficia dela e use a própria magia para libertar os transformados.", guide:"Narre a chegada à ilha, a tentação ou armadilha, a investigação, o confronto e a forma como rompe o feitiço." },
  ],
  hefesto: [
    { tier:"comum", title:"Conserto de Hefesto", task:"Conserte algo pequeno ou organize uma ferramenta e agradeça a Hefesto pelo trabalho de quem constrói.", guide:"Descreva o problema, as ferramentas e como percebeu que o objeto estava melhor." },
  ],
  afrodite: [
    { tier:"rara", title:"Laço de confiança", task:"Faça um elogio honesto a alguém e conte como a beleza de um gesto pode mudar uma relação.", guide:"Descreva o gesto sem expor ninguém, a reação e o que você aprendeu sobre afeto." },
  ],
  hermes: [
    { tier:"lendaria", title:"O roubo que devolve", task:"Infiltre-se em um local protegido, recupere algo que foi tomado injustamente e devolva-o sem transformar a missão em vingança.", guide:"Narre o plano, a entrada, uma improvisação, o encontro com quem guarda o objeto e a escolha final." },
  ],
  dionisio: [
    { tier:"comum", title:"Brinde à vida", task:"Erga um copo com uma bebida sem álcool e faça um brinde a uma pequena alegria que costuma ignorar.", guide:"Descreva o sabor, a ocasião e a alegria que merece ser celebrada." },
  ],
  atena: [
    { tier:"rara", title:"Plano com alternativas", task:"Escolha um desafio do seu personagem e crie um plano com três caminhos possíveis, incluindo um plano de recuo.", guide:"Explique recursos, riscos, ponto de decisão e como mudaria de estratégia se o primeiro plano falhar." },
  ],
  hipnos: [
    { tier:"lendaria", title:"Descer ao sonho alheio", task:"Entre no sonho de alguém perdido, enfrente um pesadelo que se alimenta de uma culpa e conduza essa pessoa até o despertar.", guide:"Narre a entrada, as regras estranhas do sonho, a culpa revelada, o confronto e o despertar seguro." },
  ],
  morfeu: [
    { tier:"comum", title:"Mudar o cenário", task:"Imagine um lugar impossível e descreva a primeira mudança que faria nele com um gesto.", guide:"Pode desenhar ou apenas narrar; conte como o cenário muda quando seu personagem o toca." },
  ],
  hera: [
    { tier:"rara", title:"O juramento mantido", task:"Cumpra uma promessa antiga, mesmo quando quebrá-la seria mais fácil.", guide:"Narre a promessa, a tentação e o preço de mantê-la." },
  ],
  artemis: [
    { tier:"lendaria", title:"A presa impossível", task:"Cace um monstro que ameaça o acampamento sem ferir nada inocente no caminho.", guide:"Narre rastreio, armadilha, um erro, o confronto e o respeito final." },
  ],
  hestia: [
    { tier:"comum", title:"Brasa acesa", task:"Agradeça a Héstia por um lugar onde você se sente em casa.", guide:"Descreva o calor, o cheiro e quem está lá." },
  ],
  nemesis: [
    { tier:"rara", title:"Dívida cobrada", task:"Devolva o equilíbrio a uma injustiça sem usar crueldade.", guide:"Narre o dano, a escolha e onde você parou." },
  ],
  nike: [
    { tier:"lendaria", title:"Louros partilhados", task:"Vença uma disputa decisiva e entregue o crédito a quem tornou isso possível.", guide:"Narre a competição, a virada, o orgulho e a partilha." },
  ],
  tique: [
    { tier:"comum", title:"Cara ou coroa", task:"Lance uma moeda e narre o que cada lado mudaria no dia do seu personagem.", guide:"Conte o resultado e a reação." },
  ],
  persefone: [
    { tier:"rara", title:"Sementes de romã", task:"Faça uma escolha que prende você a um compromisso e explique o motivo.", guide:"Narre a oferta, a dúvida e a consequência." },
  ],
  pa: [
    { tier:"lendaria", title:"O pânico na floresta", task:"Acalme uma floresta tomada pelo pânico antes que as criaturas ataquem o acampamento.", guide:"Narre o medo, a origem, sua canção ou gesto e a calma." },
  ],
};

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
