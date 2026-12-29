// Missões divinas em conjunto (dupla, trio ou quarteto). Cada parte paga o valor da raridade (MISSION_TIERS);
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
  m("hera", "comum", "Retrato de família", "Hera quer uma lembrança do chalé.", [
    ["Quem reúne", "Junte os campistas e resolva a primeira reclamação."],
    ["Quem registra", "Conte o momento e quem quase ficou de fora."]]),
  m("artemis", "rara", "Caçada em par", "Um javali ronda o bosque.", [
    ["O rastreador", "Siga as pegadas e descubra o ponto fraco."],
    ["O arqueiro", "Atraia a fera e narre o disparo decisivo."]]),
  m("nike", "rara", "Revezamento alado", "Nike desafia o acampamento.", [
    ["A largada", "Percorra o primeiro trecho e passe o bastão sob pressão."],
    ["A chegada", "Recupere o atraso e narre a linha final."]]),
  m("persefone", "lendaria", "Duas margens", "Um broto murcha entre dois mundos.", [
    ["Quem desce", "Negocie uma estação a mais no Mundo Inferior."],
    ["Quem rega", "Mantenha o broto vivo enquanto a geada avança."]]),
  m("hestia", "comum", "Fogueira de boas-vindas", "Héstia espera um novato.", [
    ["Quem busca lenha", "Junte a lenha e conte o que achou no caminho."],
    ["Quem acende", "Acenda o fogo apesar do vento."],
    ["Quem acolhe", "Apresente o novato e puxe a conversa."]]),
  m("nemesis", "rara", "Tribunal do pavilhão", "Um item sumiu e acusaram a pessoa errada.", [
    ["Quem investiga", "Encontre uma prova."],
    ["Quem defende", "Proteja o acusado sem mentir."],
    ["Quem julga", "Decida uma reparação justa."]]),
  m("pa", "rara", "Trilha dos sátiros", "Uma nascente secou.", [
    ["O guia", "Encontre o caminho pelos sons do bosque."],
    ["O guardião", "Segure as criaturas que bloqueiam a passagem."],
    ["O restaurador", "Libere a água e narre o bosque acordando."]]),
  m("tique", "lendaria", "A roleta do labirinto", "O labirinto muda a cada lance de sorte.", [
    ["Quem aposta", "Escolha a porta e pague pelo erro."],
    ["Quem mapeia", "Ache o padrão escondido no acaso."],
    ["Quem resgata", "Volte por quem ficou preso."]]),
  m("hermes", "comum", "Correio do acampamento", "As cartas se misturaram.", [
    ["Quem separa", "Organize a pilha e ache a carta estranha."],
    ["Quem corre", "Faça a entrega mais difícil."],
    ["Quem responde", "Leia o destinatário e escreva a resposta."],
    ["Quem confere", "Prove que nada se perdeu."]]),
  m("ares", "rara", "Captura da bandeira", "Ares quer guerra, mas com regras.", [
    ["O batedor", "Localize a bandeira inimiga."],
    ["A isca", "Atraia os defensores."],
    ["O corredor", "Pegue a bandeira e fuja."],
    ["O escudo", "Segure a última investida."]]),
  m("hefesto", "rara", "Ponte de bronze", "Um desfiladeiro separa o grupo do objetivo.", [
    ["O projetista", "Desenhe a ponte."],
    ["O coletor", "Consiga o bronze."],
    ["O ferreiro", "Monte as peças e corrija uma falha."],
    ["O primeiro a cruzar", "Teste a ponte sob ataque."]]),
  m("hera", "lendaria", "As quatro colunas", "O trono de Hera rachou.", [
    ["Lealdade", "Recuse uma oferta que trairia o grupo."],
    ["Perdão", "Perdoe uma mágoa verdadeira do personagem."],
    ["Proteção", "Segure o teto que desaba."],
    ["Verdade", "Revele o que causou a rachadura."]]),
  m("zeus", "lendaria", "Os quatro ventos", "Os ventos escaparam e a tempestade cresce.", [
    ["Norte", "Atravesse a nevasca e prenda o primeiro vento."],
    ["Sul", "Suporte o calor e acalme o segundo."],
    ["Leste", "Convença o terceiro com um acordo."],
    ["Oeste", "Feche o odre antes que todos fujam."]]),
];
