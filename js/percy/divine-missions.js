// Catálogo das missões divinas: três desafios por progenitor, um por raridade.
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
    { tier:"rara", title:"Voz de trovão", task:"Encontre um ponto alto e seguro, erga a voz para o céu e faça uma promessa que você terá de cumprir.", guide:"Descreva o lugar, o peso da promessa e como o vento ou o silêncio responde. Não suba em locais perigosos." },
    { tier:"lendaria", title:"O peso da tempestade", task:"Diante de uma decisão difícil, escreva um juramento em nome de Zeus, escolha entre poder e responsabilidade e narre a consequência que aceita carregar.", guide:"Construa uma cena completa: dilema, invocação ao céu, escolha, reação dos presentes e um sinal final de tempestade ou calmaria." },
  ],
  poseidon: [
    { tier:"comum", title:"Um toque de maré", task:"Toque um líquido com a ponta dos dedos e peça a Poseidon uma lembrança do mar.", guide:"Pode ser água, chuva ou outra bebida; descreva temperatura, sensação e a lembrança que surge." },
    { tier:"rara", title:"A onda que leva", task:"Molhe o corpo inteiro com água e conte ao mar um medo que deseja deixar para trás.", guide:"Narre o caminho até a água, o instante em que mergulha ou se molha, e o que muda quando retorna." },
    { tier:"lendaria", title:"Promessa das profundezas", task:"Proteja alguém de uma ameaça ligada às águas, faça uma promessa a Poseidon e descreva como enfrentaria uma grande maré sem abandonar seu grupo.", guide:"Escreva uma cena longa com perigo, correnteza, resgate, custo pessoal e a resposta do deus. Vale uma cena imaginada no RPG." },
  ],
  hades: [
    { tier:"comum", title:"Moeda ao silêncio", task:"Segure uma moeda por alguns instantes e dedique a Hades uma memória que não quer esquecer.", guide:"Descreva a moeda, a pessoa ou lembrança evocada e o silêncio que acompanha a homenagem." },
    { tier:"rara", title:"Visita à fronteira", task:"Atravesse uma porta em silêncio e deixe para trás um objeto simbólico ligado a algo que seu personagem perdeu.", guide:"Explique o significado do objeto, a hesitação antes da passagem e o que seu personagem leva consigo." },
    { tier:"lendaria", title:"Uma dívida com os mortos", task:"Desça simbolicamente ao mundo inferior para recuperar uma verdade, encare uma lembrança dolorosa e ofereça a Hades algo que tenha valor real para seu personagem.", guide:"Narre a descida, um guardião ou obstáculo, o encontro com a lembrança, a oferta e o retorno transformado." },
  ],
  hecate: [
    { tier:"comum", title:"Luz na encruzilhada", task:"Acenda uma luz ou use a lanterna do celular e peça a Hécate clareza para uma escolha.", guide:"Descreva duas opções, a sombra ao redor e que detalhe da luz parece uma resposta." },
    { tier:"rara", title:"Três caminhos", task:"Desenhe três caminhos em um papel, escolha um sem apagar os outros e narre o preço dessa decisão.", guide:"Associe cada caminho a uma possibilidade; conte por que escolheu um e o que deixou para trás." },
    { tier:"lendaria", title:"O rito das três chaves", task:"Prepare um ritual simbólico com três objetos, atravesse uma encruzilhada imaginária e peça a Hécate poder para proteger alguém de uma magia perigosa.", guide:"Dê significado a cada objeto e descreva preparação, invocação, tentação, proteção e consequência do ritual." },
  ],
  demeter: [
    { tier:"comum", title:"Cuidado com a semente", task:"Toque uma planta ou um alimento e agradeça a Deméter por algo que cresceu com cuidado.", guide:"Pode ser uma planta em vaso ou uma fruta; descreva cor, cheiro e quem cuidou dela." },
    { tier:"rara", title:"Colheita compartilhada", task:"Prepare ou compartilhe um alimento e conte a Deméter uma ocasião em que dividir algo fortaleceu seu grupo.", guide:"Narre o preparo ou a partilha, as pessoas presentes e uma lembrança de cuidado ou abundância." },
    { tier:"lendaria", title:"O campo que voltou a florescer", task:"Ajude uma comunidade a recuperar um lugar sem vida, plante nele uma esperança e convença Deméter de que você cuidará do que nascer.", guide:"Construa uma cena com terra estéril, trabalho coletivo, um conflito, a primeira mudança e seu compromisso de longo prazo." },
  ],
  ares: [
    { tier:"comum", title:"Punho contido", task:"Feche a mão em punho, respire fundo e conte a Ares uma provocação que você escolheu não responder com violência.", guide:"Explique o impulso inicial, o esforço para se conter e o que fez com essa energia." },
    { tier:"rara", title:"Treino sem plateia", task:"Faça uma sequência segura de movimentos de treino e narre como continuaria mesmo depois de errar três vezes.", guide:"Use movimentos leves ou apenas descreva-os; foque em disciplina, frustração e melhora." },
    { tier:"lendaria", title:"Vitória sem troféu", task:"Entre em um confronto para proteger outra pessoa, recuse uma vitória fácil que feriria um inocente e prove a Ares que sabe quando encerrar a batalha.", guide:"Narre as forças em jogo, uma escolha tática, o risco que aceita, a decisão de poupar e o custo da vitória." },
  ],
  apolo: [
    { tier:"comum", title:"Uma nota de luz", task:"Cante, assobie ou escreva uma linha de música para Apolo e associe-a a uma lembrança feliz.", guide:"Não precisa cantar bem: conte o ritmo, a imagem que ele evoca e por que a lembrança importa." },
    { tier:"rara", title:"Curar com presença", task:"Ofereça conforto sincero a alguém ferido ou cansado e descreva como a luz de Apolo ajuda essa pessoa a continuar.", guide:"Pode ser uma cena real gentil ou uma interpretação no RPG; mostre escuta, cuidado e resposta." },
    { tier:"lendaria", title:"A profecia ao amanhecer", task:"Interprete um presságio de Apolo, conduza seus aliados por um perigo e escolha entre revelar uma verdade dolorosa ou preservar a esperança do grupo.", guide:"Escreva o presságio, duas leituras possíveis, a jornada, o dilema e como sua escolha muda o destino de alguém." },
  ],
  iris: [
    { tier:"comum", title:"Arco de cores", task:"Observe duas cores próximas e envie a Íris uma mensagem curta de gratidão por alguém distante.", guide:"Descreva as cores que encontrou e o conteúdo ou a intenção da mensagem." },
    { tier:"rara", title:"Mensagem pela chuva", task:"Crie uma mensagem importante e imagine como a enviaria por um arco-íris a alguém que não pode alcançar.", guide:"Narre a preparação, o destinatário, a mensagem e o que espera que aconteça quando ela chegar." },
    { tier:"lendaria", title:"Ponte entre inimigos", task:"Leve uma mensagem através de um território hostil, reúna duas pessoas que se recusam a conversar e construa uma ponte de confiança em nome de Íris.", guide:"Descreva o risco da travessia, a mensagem, a reação de cada lado e um gesto que torna o diálogo possível." },
  ],
  circe: [
    { tier:"comum", title:"Mistura inesperada", task:"Combine dois sabores ou aromas e conte a Circe que transformação essa mistura inspiraria.", guide:"Pode ser uma poção inventada; descreva ingredientes, aparência e o efeito imaginário." },
    { tier:"rara", title:"Outra forma de ver", task:"Mude um detalhe de sua aparência ou rotina e interprete como seria viver um dia sob uma nova forma.", guide:"Escolha uma transformação segura e simbólica; conte o que ela revela sobre seu personagem." },
    { tier:"lendaria", title:"A ilha das escolhas", task:"Resista a uma transformação imposta por Circe, descubra quem se beneficia dela e use a própria magia para libertar os transformados.", guide:"Narre a chegada à ilha, a tentação ou armadilha, a investigação, o confronto e a forma como rompe o feitiço." },
  ],
  hefesto: [
    { tier:"comum", title:"Conserto de Hefesto", task:"Conserte algo pequeno ou organize uma ferramenta e agradeça a Hefesto pelo trabalho de quem constrói.", guide:"Descreva o problema, as ferramentas e como percebeu que o objeto estava melhor." },
    { tier:"rara", title:"Projeto de oficina", task:"Desenhe ou descreva um mecanismo útil para seu grupo e explique como faria um protótipo com materiais simples.", guide:"Inclua propósito, peças, funcionamento, uma falha provável e como tentaria corrigi-la." },
    { tier:"lendaria", title:"Forja contra o impossível", task:"Construa uma solução para salvar alguém usando sucata e engenho, enfrente uma falha crítica e decida o que sacrificará para terminar a obra.", guide:"Narre o projeto, os materiais, a sabotagem ou pane, o conserto decisivo e o preço da criação." },
  ],
  afrodite: [
    { tier:"comum", title:"Espelho gentil", task:"Olhe para um espelho e diga uma qualidade sua que costuma deixar passar, oferecendo-a a Afrodite.", guide:"Pode ser uma qualidade de caráter ou aparência; explique por que foi difícil reconhecê-la." },
    { tier:"rara", title:"Laço de confiança", task:"Faça um elogio honesto a alguém e conte como a beleza de um gesto pode mudar uma relação.", guide:"Descreva o gesto sem expor ninguém, a reação e o que você aprendeu sobre afeto." },
    { tier:"lendaria", title:"Amor que não possui", task:"Ajude duas pessoas a expressarem o que sentem, respeite a escolha de ambas e prove a Afrodite que amar também é permitir que alguém parta.", guide:"Narre os sentimentos conflitantes, uma conversa difícil, os limites respeitados e a mudança no vínculo." },
  ],
  hermes: [
    { tier:"comum", title:"Passo de mensageiro", task:"Caminhe até uma porta e leve uma mensagem de incentivo a alguém, dedicando o trajeto a Hermes.", guide:"Conte de onde saiu, o que quase o distraiu e como a mensagem foi recebida." },
    { tier:"rara", title:"Entrega improvável", task:"Leve um objeto simbólico por três lugares diferentes sem deixá-lo cair e narre cada obstáculo da jornada.", guide:"Pode ser uma chave, moeda ou objeto do RPG; invente um contratempo diferente em cada trecho." },
    { tier:"lendaria", title:"O roubo que devolve", task:"Infiltre-se em um local protegido, recupere algo que foi tomado injustamente e devolva-o sem transformar a missão em vingança.", guide:"Narre o plano, a entrada, uma improvisação, o encontro com quem guarda o objeto e a escolha final." },
  ],
  dionisio: [
    { tier:"comum", title:"Brinde à vida", task:"Erga um copo com uma bebida sem álcool e faça um brinde a uma pequena alegria que costuma ignorar.", guide:"Descreva o sabor, a ocasião e a alegria que merece ser celebrada." },
    { tier:"rara", title:"Festa para quem ficou de fora", task:"Convide alguém para participar de uma atividade divertida e transforme o clima sem pressionar ninguém a aceitar.", guide:"Narre como percebeu a exclusão, que convite fez e como respeitou a resposta da pessoa." },
    { tier:"lendaria", title:"A festa sob a máscara", task:"Organize uma celebração para um grupo dividido, revele uma verdade escondida por trás de uma máscara e impeça que a alegria vire caos.", guide:"Descreva preparação, tensão entre convidados, revelação, intervenção e o que a festa deixa para o grupo." },
  ],
  atena: [
    { tier:"comum", title:"Olhos de coruja", task:"Observe um lugar por um minuto e encontre três detalhes que outras pessoas talvez não tenham notado.", guide:"Liste os detalhes e explique qual deles pode ser útil para resolver um problema." },
    { tier:"rara", title:"Plano com alternativas", task:"Escolha um desafio do seu personagem e crie um plano com três caminhos possíveis, incluindo um plano de recuo.", guide:"Explique recursos, riscos, ponto de decisão e como mudaria de estratégia se o primeiro plano falhar." },
    { tier:"lendaria", title:"Xeque-mate sem guerra", task:"Impeça uma batalha entre dois grupos usando estratégia, revele o interesse oculto por trás do conflito e aceite abrir mão de uma vantagem pessoal.", guide:"Narre a investigação, a leitura dos adversários, o plano em etapas, a negociação e o sacrifício que encerra o conflito." },
  ],
  hipnos: [
    { tier:"comum", title:"Respiração sonolenta", task:"Feche os olhos por um minuto, respire devagar e conte a Hipnos uma imagem que gostaria de sonhar.", guide:"Descreva a imagem, os sons ao redor e como seu corpo desacelera." },
    { tier:"rara", title:"Recado do sonho", task:"Anote um sonho recente ou inventado e encontre nele uma pista que seu personagem vinha ignorando.", guide:"Conte a sequência do sonho, o símbolo recorrente e a interpretação que seu personagem escolhe." },
    { tier:"lendaria", title:"Descer ao sonho alheio", task:"Entre no sonho de alguém perdido, enfrente um pesadelo que se alimenta de uma culpa e conduza essa pessoa até o despertar.", guide:"Narre a entrada, as regras estranhas do sonho, a culpa revelada, o confronto e o despertar seguro." },
  ],
  morfeu: [
    { tier:"comum", title:"Mudar o cenário", task:"Imagine um lugar impossível e descreva a primeira mudança que faria nele com um gesto.", guide:"Pode desenhar ou apenas narrar; conte como o cenário muda quando seu personagem o toca." },
    { tier:"rara", title:"Máscara de sonho", task:"Assuma uma persona diferente por uma cena curta e use essa forma para descobrir algo que seu personagem esconderia.", guide:"Dê voz e aparência à persona, depois explique o que ela conseguiu dizer com liberdade." },
    { tier:"lendaria", title:"O sonho que invade o real", task:"Impeça que uma criatura saída de um pesadelo atravesse para o mundo desperto, alterando o próprio sonho antes que ele se desfaça.", guide:"Descreva a criatura, a lógica mutável do sonho, três mudanças que tenta fazer e o custo de acordar o grupo." },
  ],
  hera: [
    { tier:"comum", title:"Lembrança de família", task:"Conte a Hera um gesto que fez alguém parecer parte da sua família.", guide:"Diga quem foi, o que fez e por que ficou na memória." },
    { tier:"rara", title:"O juramento mantido", task:"Cumpra uma promessa antiga, mesmo quando quebrá-la seria mais fácil.", guide:"Narre a promessa, a tentação e o preço de mantê-la." },
    { tier:"lendaria", title:"A casa dividida", task:"Reconcilie um grupo que se trata como família, sem tomar partido nem esconder a verdade.", guide:"Narre a ruptura, cada lado, seu sacrifício e o que volta a unir." },
  ],
  artemis: [
    { tier:"comum", title:"Rastro na lua", task:"Observe o céu ou a noite e descreva um rastro que só um caçador notaria.", guide:"Use sons, pegadas e sombras." },
    { tier:"rara", title:"Vigília da caçadora", task:"Proteja uma criatura ferida até ela conseguir voltar para casa.", guide:"Narre como a encontrou, o perigo e a despedida." },
    { tier:"lendaria", title:"A presa impossível", task:"Cace um monstro que ameaça o acampamento sem ferir nada inocente no caminho.", guide:"Narre rastreio, armadilha, um erro, o confronto e o respeito final." },
  ],
  hestia: [
    { tier:"comum", title:"Brasa acesa", task:"Agradeça a Héstia por um lugar onde você se sente em casa.", guide:"Descreva o calor, o cheiro e quem está lá." },
    { tier:"rara", title:"Lugar à mesa", task:"Acolha alguém que chegou sozinho e faça essa pessoa se sentir bem-vinda.", guide:"Narre o convite, a hesitação e a resposta." },
    { tier:"lendaria", title:"A última chama", task:"Mantenha a lareira acesa numa noite em que o medo tenta apagá-la.", guide:"Narre a ameaça, o que você entrega ao fogo e quem se reúne a você." },
  ],
  nemesis: [
    { tier:"comum", title:"Balança justa", task:"Conte uma situação em que você foi injusto e como pode reparar.", guide:"Seja específico sem expor ninguém." },
    { tier:"rara", title:"Dívida cobrada", task:"Devolva o equilíbrio a uma injustiça sem usar crueldade.", guide:"Narre o dano, a escolha e onde você parou." },
    { tier:"lendaria", title:"O preço da vingança", task:"Enfrente quem feriu você e decida entre revanche e justiça, aceitando o custo.", guide:"Narre a ferida, a oportunidade, a decisão e suas consequências." },
  ],
  nike: [
    { tier:"comum", title:"Pequena vitória", task:"Celebre algo que você conseguiu hoje, por menor que seja.", guide:"Conte o obstáculo e a sensação." },
    { tier:"rara", title:"Segunda tentativa", task:"Volte a um desafio em que já falhou e tente de outro jeito.", guide:"Narre a derrota antiga, o que mudou e o resultado." },
    { tier:"lendaria", title:"Louros partilhados", task:"Vença uma disputa decisiva e entregue o crédito a quem tornou isso possível.", guide:"Narre a competição, a virada, o orgulho e a partilha." },
  ],
  tique: [
    { tier:"comum", title:"Cara ou coroa", task:"Lance uma moeda e narre o que cada lado mudaria no dia do seu personagem.", guide:"Conte o resultado e a reação." },
    { tier:"rara", title:"Aposta calculada", task:"Arrisque algo seu para ajudar alguém sem garantia de sucesso.", guide:"Narre o risco, o acaso e o desfecho." },
    { tier:"lendaria", title:"A roda que emperrou", task:"O azar tomou o acampamento. Encontre a origem e devolva a sorte ao giro.", guide:"Narre três azares, a investigação, a aposta final e o que ela custa." },
  ],
  persefone: [
    { tier:"comum", title:"Flor de duas estações", task:"Descreva algo que você deixou e algo que ganhou numa mudança.", guide:"Use uma flor, fruta ou estação como símbolo." },
    { tier:"rara", title:"Sementes de romã", task:"Faça uma escolha que prende você a um compromisso e explique o motivo.", guide:"Narre a oferta, a dúvida e a consequência." },
    { tier:"lendaria", title:"A primavera presa", task:"Traga de volta do Mundo Inferior um broto do qual a primavera depende.", guide:"Narre a descida, o acordo, a travessia e o primeiro florescer." },
  ],
  pa: [
    { tier:"comum", title:"Escute o bosque", task:"Fique um minuto em silêncio e descreva três sons como se fossem recados de Pã.", guide:"Vale janela, quintal ou cena do RPG." },
    { tier:"rara", title:"Cuidado selvagem", task:"Limpe ou proteja um pedaço de natureza e conte o que voltou a viver ali.", guide:"Narre o estado inicial, o trabalho e o sinal de vida." },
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
