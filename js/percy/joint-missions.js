// Missões divinas em conjunto (dupla ou trio). Cada parte paga o valor da raridade (MISSION_TIERS);
// quando todas são feitas, cada participante ganha também o bônus abaixo.
// Se mudar os valores, atualize também claimJointPart nas regras do Firestore.
export const JOINT_BONUS = { comum: 5, rara: 15, lendaria: 25 };

const m = (godId, tier, title, task, parts) => ({ godId, tier, title, task, parts: parts.map(([name, text]) => ({ name, task: text })) });

export const JOINT_MISSIONS = [
  m("hermes", "comum", "Entrega a quatro mãos", "Hermes precisa que um recado atravesse o acampamento sem se perder.", [
    ["O mensageiro", "Escreva o recado, escolha o que não pode ser esquecido e entregue-o ao seu parceiro."],
    ["O destinatário", "Receba o recado, decifre o que ele quer dizer e leve a resposta adiante."]]),
  m("demeter", "comum", "A mesa do acampamento", "Deméter pede uma refeição feita em companhia.", [
    ["Quem colhe", "Reúna os ingredientes e conte de onde veio cada um."],
    ["Quem prepara", "Prepare o prato e narre o cheiro, o erro e o acerto."],
    ["Quem oferece", "Separe a porção dos deuses, ofereça ao fogo e faça um agradecimento."]]),
  m("poseidon", "rara", "Corda e correnteza", "Uma relíquia ficou presa no fundo do lago.", [
    ["O mergulhador", "Desça até a relíquia e descreva o que tenta impedir você."],
    ["A âncora", "Segure a corda na margem e conte como não soltou quando ela puxou."]]),
  m("atena", "rara", "O plano de três pontas", "Atena quer ver uma estratégia em que ninguém vence sozinho.", [
    ["O batedor", "Observe o inimigo e relate uma fraqueza que os outros não veriam."],
    ["O estrategista", "Monte o plano, incluindo o que fazer se ele falhar."],
    ["A linha de frente", "Execute o plano e narre o momento em que foi preciso improvisar."]]),
  m("apolo", "rara", "Canção para o ferido", "Apolo ouvirá uma cura feita em dupla.", [
    ["O curandeiro", "Trate o ferimento e descreva cada cuidado."],
    ["O cantor", "Componha com suas palavras algo que mantenha o ferido acordado."]]),
  m("hades", "lendaria", "Ida e volta", "Um nome está se apagando no Mundo Inferior.", [
    ["Quem desce", "Atravesse a fronteira, encontre a sombra e pague o preço da passagem."],
    ["Quem espera", "Guarde a porta, resista a quem tenta fechá-la e chame seu parceiro de volta."]]),
  m("zeus", "lendaria", "A tempestade dividida", "Três juramentos precisam sustentar o céu por uma noite.", [
    ["O juramento do trovão", "Jure algo que custe orgulho ao seu personagem e narre a resposta do céu."],
    ["O juramento do escudo", "Proteja alguém da tempestade e diga o que aceitou perder."],
    ["O juramento da calmaria", "Encerre a discórdia entre os dois primeiros e faça o céu se acalmar."]]),
  m("hecate", "lendaria", "O selo quebrado", "A Névoa está vazando por um selo antigo.", [
    ["Quem traça", "Desenhe o selo de novo, enfrentando as ilusões que ele solta."],
    ["Quem ilumina", "Mantenha a luz acesa e diga o que é real quando seu parceiro já não sabe."]]),
  m("ares", "comum", "Treino sem plateia", "Ares quer suor na arena, mesmo sem ninguém para aplaudir.", [
    ["O desafiante", "Faça o primeiro ataque do treino e conte o erro que ele revelou."],
    ["O oponente", "Responda ao ataque e ensine, do seu jeito, como não cair nele de novo."]]),
  m("dionisio", "comum", "Festa no pavilhão", "Dionísio está entediado e exige uma festa antes do toque de recolher.", [
    ["Quem convida", "Chame o acampamento e convença alguém que não queria ir."],
    ["Quem enfeita", "Decore o lugar com videiras e conte o que deu errado."],
    ["Quem anima", "Puxe uma brincadeira ou história que faça todos participarem."]]),
  m("iris", "comum", "Recado no arco-íris", "Íris vai abrir uma mensagem para alguém que está longe.", [
    ["Quem faz o arco", "Crie o arco-íris com água e luz e ofereça um dracma na sua narração."],
    ["Quem fala", "Envie a mensagem e diga o que você quase não teve coragem de falar."]]),
  m("hefesto", "rara", "A forja dos três", "Um autômato do acampamento parou e Hefesto quer vê-lo andar.", [
    ["Quem busca", "Procure a peça perdida na sucata e descreva o que tentou impedir você."],
    ["Quem forja", "Conserte ou refaça a peça e narre o calor, a falha e a nova tentativa."],
    ["Quem desperta", "Instale a peça, dê a primeira ordem e conte como o autômato reage."]]),
  m("afrodite", "rara", "Laço desfeito", "Dois campistas deixaram de se falar e Afrodite não aceita.", [
    ["Quem escuta", "Ouça o primeiro lado e descubra o que ficou sem ser dito."],
    ["Quem aproxima", "Ouça o outro lado e crie um encontro sem usar mentira nem encantamento."]]),
  m("hipnos", "rara", "O sono do chalé", "Um chalé inteiro não consegue acordar.", [
    ["O vigia", "Permaneça acordado, investigue o chalé e conte como resistiu ao sono."],
    ["O sonhador", "Deixe-se adormecer, encontre quem está preso e traga uma pista de volta."]]),
  m("circe", "lendaria", "A ilha das formas", "Um companheiro foi transformado e a feiticeira propôs um jogo.", [
    ["Quem negocia", "Enfrente Circe com palavras e aceite um preço sem entregar seu nome."],
    ["Quem colhe", "Atravesse o jardim atrás da erva que desfaz o feitiço e resista às criaturas."],
    ["O transformado", "Narre a mente presa em outro corpo e como ajudou os dois a reconhecerem você."]]),
  m("morfeu", "lendaria", "O pesadelo partilhado", "Um mesmo pesadelo está invadindo o acampamento.", [
    ["Quem entra", "Entre no sonho e enfrente o medo que toma a forma do seu personagem."],
    ["Quem molda", "Mude o cenário do sonho para abrir uma saída e diga o que precisou esquecer."]]),
];
