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
    { tier:"comum", title:"Sinal no céu", task:"Narre seu personagem olhando o céu, pedindo um sinal a Zeus sobre uma dúvida e interpretando o que aparece.", guide:"Pode ser uma nuvem, uma mudança de luz ou apenas o som do vento; narre o que seu personagem interpreta." },
  ],
  poseidon: [
    { tier:"rara", title:"A onda que leva", task:"Narre seu personagem entrando na água, contando ao mar um medo que quer deixar para trás e como se sente ao sair.", guide:"Narre o caminho até a água, o instante em que mergulha ou se molha, e o que muda quando retorna." },
  ],
  hades: [
    { tier:"lendaria", title:"Uma dívida com os mortos", task:"Narre seu personagem descendo ao Mundo Inferior para recuperar uma lembrança dolorosa e entregando a Hades algo valioso em troca.", guide:"Narre a descida, um guardião ou obstáculo, o encontro com a lembrança, a oferta e o retorno transformado." },
  ],
  hecate: [
    { tier:"comum", title:"Luz na encruzilhada", task:"Narre seu personagem acendendo uma luz numa encruzilhada, apresentando duas escolhas a Hécate e decidindo por uma.", guide:"Descreva duas opções, a sombra ao redor e que detalhe da luz parece uma resposta." },
  ],
  demeter: [
    { tier:"rara", title:"Colheita compartilhada", task:"Narre seu personagem preparando um alimento, oferecendo a alguém do acampamento e contando a Deméter por que quis dividir.", guide:"Narre o preparo ou a partilha, as pessoas presentes e uma lembrança de cuidado ou abundância." },
  ],
  ares: [
    { tier:"lendaria", title:"Vitória sem troféu", task:"Narre uma luta em que seu personagem protege alguém e poupa o inimigo, mesmo podendo vencer de forma cruel.", guide:"Narre as forças em jogo, uma escolha tática, o risco que aceita, a decisão de poupar e o custo da vitória." },
  ],
  apolo: [
    { tier:"comum", title:"Uma nota de luz", task:"Escreva uma canção curta que seu personagem dedica a Apolo e conte qual lembrança feliz a inspirou.", guide:"Não precisa cantar bem: conte o ritmo, a imagem que ele evoca e por que a lembrança importa." },
  ],
  iris: [
    { tier:"rara", title:"Mensagem pela chuva", task:"Narre seu personagem enviando uma Mensagem de Íris: para quem é, o que ele diz e qual é a resposta.", guide:"Narre a preparação, o destinatário, a mensagem e o que espera que aconteça quando ela chegar." },
  ],
  circe: [
    { tier:"lendaria", title:"A ilha das escolhas", task:"Narre seu personagem na ilha de Circe: resista à transformação, descubra o plano dela e liberte quem foi transformado.", guide:"Narre a chegada à ilha, a tentação ou armadilha, a investigação, o confronto e a forma como rompe o feitiço." },
  ],
  hefesto: [
    { tier:"comum", title:"Conserto de Hefesto", task:"Narre seu personagem consertando um objeto quebrado: qual era o defeito, como consertou e o agradecimento a Hefesto.", guide:"Descreva o problema, as ferramentas e como percebeu que o objeto estava melhor." },
  ],
  afrodite: [
    { tier:"rara", title:"Laço de confiança", task:"Narre seu personagem fazendo um elogio sincero a alguém e mostre como a pessoa reage.", guide:"Descreva o gesto sem expor ninguém, a reação e o que você aprendeu sobre afeto." },
  ],
  hermes: [
    { tier:"lendaria", title:"O roubo que devolve", task:"Narre seu personagem invadindo um lugar vigiado, recuperando um objeto roubado e devolvendo ao dono sem se vingar.", guide:"Narre o plano, a entrada, uma improvisação, o encontro com quem guarda o objeto e a escolha final." },
  ],
  dionisio: [
    { tier:"comum", title:"Brinde à vida", task:"Narre seu personagem fazendo um brinde sem álcool a Dionísio por uma pequena alegria do dia.", guide:"Descreva o sabor, a ocasião e a alegria que merece ser celebrada." },
  ],
  atena: [
    { tier:"rara", title:"Plano com alternativas", task:"Escolha um problema do seu personagem e escreva três planos para resolver: o principal, o reserva e o de fuga.", guide:"Explique recursos, riscos, ponto de decisão e como mudaria de estratégia se o primeiro plano falhar." },
  ],
  hipnos: [
    { tier:"lendaria", title:"Descer ao sonho alheio", task:"Narre seu personagem entrando no sonho de alguém preso num pesadelo, vencendo o medo e acordando a pessoa.", guide:"Narre a entrada, as regras estranhas do sonho, a culpa revelada, o confronto e o despertar seguro." },
  ],
  morfeu: [
    { tier:"comum", title:"Mudar o cenário", task:"Narre um sonho em que seu personagem está num lugar impossível e muda o cenário com um gesto.", guide:"Pode desenhar ou apenas narrar; conte como o cenário muda quando seu personagem o toca." },
  ],
  hera: [
    { tier:"rara", title:"O juramento mantido", task:"Narre seu personagem cumprindo uma promessa antiga quando quebrá-la seria mais fácil.", guide:"Narre a promessa, a tentação e o preço de mantê-la." },
  ],
  artemis: [
    { tier:"lendaria", title:"A presa impossível", task:"Narre seu personagem rastreando e derrotando um monstro que ameaça o acampamento, sem ferir inocentes.", guide:"Narre rastreio, armadilha, um erro, o confronto e o respeito final." },
  ],
  hestia: [
    { tier:"comum", title:"Brasa acesa", task:"Narre seu personagem num lugar onde se sente em casa e agradecendo a Héstia por ele.", guide:"Descreva o calor, o cheiro e quem está lá." },
  ],
  nemesis: [
    { tier:"rara", title:"Dívida cobrada", task:"Apresente uma injustiça e narre como seu personagem a corrige sem usar crueldade.", guide:"Narre o dano, a escolha e onde você parou." },
  ],
  nike: [
    { tier:"lendaria", title:"Louros partilhados", task:"Narre seu personagem vencendo uma competição difícil e dando o crédito a quem o ajudou.", guide:"Narre a competição, a virada, o orgulho e a partilha." },
  ],
  tique: [
    { tier:"comum", title:"Cara ou coroa", task:"Narre seu personagem jogando um dracma: diga o que faria com cara, com coroa e o que aconteceu.", guide:"Conte o resultado e a reação." },
  ],
  persefone: [
    { tier:"rara", title:"Sementes de romã", task:"Narre seu personagem aceitando um compromisso do qual não poderá voltar atrás e explique o motivo.", guide:"Narre a oferta, a dúvida e a consequência." },
  ],
  pa: [
    { tier:"lendaria", title:"O pânico na floresta", task:"Narre a floresta em pânico: descubra a causa e acalme as criaturas antes que ataquem o acampamento.", guide:"Narre o medo, a origem, sua canção ou gesto e a calma." },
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
