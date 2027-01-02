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
    ["Quem reúne", "Reúna os campistas para um retrato e resolva a primeira briga entre eles."],
    ["Quem registra", "Pinte ou fotografe o retrato do chalé e conte quem quase ficou de fora."]]),
  m("artemis", "rara", "Caçada em par", "Um javali ronda o bosque.", [
    ["O rastreador", "Siga as pegadas até o javali e descubra o ponto fraco dele."],
    ["O arqueiro", "Atraia a fera e narre o disparo decisivo."]]),
  m("nike", "rara", "Revezamento alado", "Nike desafia o acampamento.", [
    ["A largada", "Narre a primeira metade da corrida e a entrega difícil do bastão."],
    ["A chegada", "Receba o bastão, recupere o atraso e cruze a linha de chegada."]]),
  m("persefone", "lendaria", "Duas margens", "Um broto murcha entre dois mundos.", [
    ["Quem desce", "Desça ao Mundo Inferior e negocie com Perséfone mais tempo para o broto viver."],
    ["Quem rega", "Fique na superfície regando o broto e protegendo-o da geada."]]),
  m("hestia", "comum", "Fogueira de boas-vindas", "Héstia espera um novato.", [
    ["Quem busca lenha", "Busque lenha para a fogueira do novato e conte o que achou no caminho."],
    ["Quem acende", "Acenda o fogo apesar do vento."],
    ["Quem acolhe", "Apresente o novato ao grupo na fogueira e ajude-o a se enturmar."]]),
  m("nemesis", "rara", "Tribunal do pavilhão", "Um item sumiu e acusaram a pessoa errada.", [
    ["Quem investiga", "Investigue o sumiço do item e encontre uma prova de quem foi."],
    ["Quem defende", "Defenda a pessoa acusada injustamente, sem mentir."],
    ["Quem julga", "Diga quem é o culpado e como ele deve reparar o erro."]]),
  m("pa", "rara", "Trilha dos sátiros", "Uma nascente secou.", [
    ["O guia", "Guie o grupo até a nascente seca seguindo os sons do bosque."],
    ["O guardião", "Segure as criaturas que bloqueiam a passagem."],
    ["O restaurador", "Descubra o que entupiu a nascente, libere a água e narre o bosque revivendo."]]),
  m("tique", "lendaria", "A roleta do labirinto", "O labirinto muda a cada lance de sorte.", [
    ["Quem aposta", "Escolha uma porta do labirinto na sorte e narre o que deu errado."],
    ["Quem mapeia", "Mapeie o labirinto e descubra a regra que faz as portas mudarem."],
    ["Quem resgata", "Volte ao labirinto e resgate um campista que ficou preso."]]),
  m("hermes", "comum", "Correio do acampamento", "As cartas se misturaram.", [
    ["Quem separa", "Separe as cartas misturadas e encontre uma suspeita."],
    ["Quem corre", "Entregue uma carta no lugar mais perigoso do acampamento."],
    ["Quem responde", "No papel de quem recebeu a carta, escreva a resposta."],
    ["Quem confere", "Confira a lista de entregas e narre como achou a última carta faltando."]]),
  m("ares", "rara", "Captura da bandeira", "Ares quer guerra, mas com regras.", [
    ["O batedor", "Localize a bandeira inimiga."],
    ["A isca", "Atraia os defensores."],
    ["O corredor", "Pegue a bandeira e fuja."],
    ["O escudo", "Segure a última investida."]]),
  m("hefesto", "rara", "Ponte de bronze", "Um desfiladeiro separa o grupo do objetivo.", [
    ["O projetista", "Projete a ponte de bronze e explique como ela se sustenta."],
    ["O coletor", "Narre onde e como conseguiu o bronze para a ponte."],
    ["O ferreiro", "Monte as peças e corrija uma falha."],
    ["O primeiro a cruzar", "Atravesse a ponte primeiro enquanto um monstro ataca."]]),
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
  m("zeus", "rara", "Para-raios humano", "Um raio perdido pula de chalé em chalé procurando onde cair.", [
    ["A isca", "Atraia o raio para longe dos campistas."],
    ["O condutor", "Improvise um para-raios e diga o que deu errado."],
    ["O evacuador", "Tire do caminho alguém que se recusa a sair."]]),
  m("zeus", "lendaria", "A águia sem coroa", "A águia de Zeus sumiu com um raio no bico, e ele não admite que perdeu.", [
    ["O olheiro", "Siga a águia pelas nuvens e descubra o ninho."],
    ["A distração", "Mantenha Zeus ocupado sem ele perceber o motivo."],
    ["O escalador", "Alcance o ninho e negocie com a ave."],
    ["O portador", "Traga o raio de volta sem se achar digno de usá-lo."]]),
  m("poseidon", "comum", "Garrafa na maré", "Uma garrafa chegou à praia com metade de uma mensagem.", [
    ["Quem acha", "Recupere a garrafa e descreva o que há nela."],
    ["Quem completa", "Adivinhe a outra metade e responda ao remetente."]]),
  m("poseidon", "lendaria", "O leilão do naufrágio", "Fantasmas marinheiros estão leiloando um tridente falso como verdadeiro.", [
    ["O comprador", "Dê um lance usando algo que não seja dinheiro."],
    ["O perito", "Prove que a peça é falsa."],
    ["O capitão", "Acalme a tripulação quando a fraude vier à tona."]]),
  m("hades", "comum", "Passeio com o filhote", "Um filhote de cão infernal escapou e está cavando o acampamento inteiro.", [
    ["Quem atrai", "Invente uma brincadeira para chamar o filhote."],
    ["Quem conserta", "Tape os buracos e conte o que ele desenterrou."]]),
  m("hades", "rara", "Achados e perdidos dos mortos", "Três sombras não lembram a quem pertencem os objetos que carregam.", [
    ["O ouvinte", "Arranque uma lembrança de uma das sombras."],
    ["O arquivista", "Ligue a lembrança ao objeto certo."],
    ["O portador", "Entregue o objeto a alguém vivo."]]),
  m("hecate", "rara", "Troca de sombras", "Ao pôr do sol, as sombras de dois campistas trocaram de dono.", [
    ["A sombra errada", "Narre os hábitos estranhos que você herdou."],
    ["O desfazedor", "Capture as duas sombras e devolva cada uma."]]),
  m("hecate", "lendaria", "A encruzilhada de quatro portas", "Quatro portas surgiram, e só abrem se forem atravessadas ao mesmo tempo.", [
    ["Porta do passado", "Encare uma escolha que já fez."],
    ["Porta do medo", "Atravesse o que mais evita."],
    ["Porta do desejo", "Recuse o que mais quer."],
    ["Porta do futuro", "Atravesse a porta, veja uma cena do futuro e avise o grupo."]]),
  m("demeter", "comum", "A abóbora fujona", "Uma abóbora encantada ganhou pernas na véspera da colheita.", [
    ["O perseguidor", "Corra atrás dela pelo acampamento."],
    ["O armador", "Monte uma armadilha que não a machuque."]]),
  m("demeter", "lendaria", "O banquete da última semente", "Só restou uma semente e o acampamento inteiro vai depender dela.", [
    ["Quem planta", "Escolha o solo e defenda a escolha."],
    ["Quem vigia", "Passe a noite afastando pragas monstruosas."],
    ["Quem invoca a chuva", "Ofereça algo seu em troca de água."],
    ["Quem divide", "Reparta a colheita quando não há para todos."]]),
  m("ares", "comum", "Queda de braço diplomática", "Dois chalés vão brigar por causa do último banco da fogueira.", [
    ["O campeão", "Dispute por um dos lados, sem golpe baixo."],
    ["O juiz", "Imponha regras e lide com a torcida."]]),
  m("ares", "rara", "O javali de guerra", "O javali de estimação de Ares invadiu o refeitório usando um elmo.", [
    ["O toureiro", "Desvie as investidas para longe das mesas."],
    ["O laçador", "Prenda o javali com o que houver por perto."],
    ["O corajoso", "Tire o elmo e explique a Ares por que ele amassou."]]),
  m("apolo", "rara", "Banda de última hora", "O Oráculo só vai falar se houver trilha sonora.", [
    ["O letrista", "Escreva o refrão que faz a pergunta."],
    ["O ritmo", "Invente um instrumento e marque o compasso."],
    ["O intérprete", "Decifre a resposta rimada."]]),
  m("apolo", "lendaria", "O sol emperrado", "O carro do Sol parou no céu e o acampamento está assando.", [
    ["Quem dirige", "Assuma as rédeas e narre o primeiro solavanco."],
    ["Quem doma", "Acalme os cavalos em chamas."],
    ["Quem conserta", "Repare a roda sem se queimar."],
    ["Quem refresca", "Proteja os campistas enquanto o conserto não acaba."]]),
  m("iris", "comum", "Cores trocadas", "O arco-íris saiu cinza e Íris pede tinta de emergência.", [
    ["Quem coleta", "Ache três cores em coisas do acampamento."],
    ["Quem pinta", "Devolva as cores ao céu e conte onde borrou."]]),
  m("iris", "lendaria", "A mensagem interceptada", "Um monstro está imitando vozes nas Mensagens de Íris.", [
    ["Quem chama", "Faça a ligação sabendo que há um intruso."],
    ["Quem desconfia", "Descubra a voz falsa com uma pergunta que só amigos responderiam."],
    ["Quem rastreia", "Siga o arco até o esconderijo do impostor."]]),
  m("circe", "comum", "Porquinhos-da-índia demais", "Alguém espirrou numa poção e agora há seis porquinhos-da-índia.", [
    ["O pastor", "Reúna os bichos e descubra qual deles era gente."],
    ["O boticário", "Prepare o antídoto e narre o primeiro efeito errado."]]),
  m("circe", "rara", "O spa suspeito", "Um spa de Circe abriu ao lado do acampamento com massagem grátis.", [
    ["O cliente", "Entre como isca e resista ao conforto."],
    ["O bisbilhoteiro", "Revire o depósito atrás da fórmula."],
    ["O resgate", "Crie um pretexto para tirar todos de lá."]]),
  m("hefesto", "rara", "Galinha de bronze", "Uma galinha mecânica está botando ovos que explodem.", [
    ["O pegador", "Capture a galinha sem sacudir os ovos."],
    ["O mecânico", "Abra o mecanismo e ache o parafuso culpado."]]),
  m("hefesto", "lendaria", "O dragão de sucata acorda", "Peças do ferro-velho se juntaram num dragão que não sabe quem é.", [
    ["Quem distrai", "Converse com o dragão antes que ele cuspa fogo."],
    ["Quem escala", "Suba nas costas dele e alcance o núcleo."],
    ["Quem reprograma", "Dê a ele um novo propósito."],
    ["Quem contém", "Apague os incêndios e proteja a oficina."]]),
  m("afrodite", "comum", "Carta sem remetente", "Uma carta de admiração foi parar no chalé errado.", [
    ["Quem investiga", "Use pistas da letra e do perfume."],
    ["Quem devolve", "Entregue a carta sem constranger ninguém."]]),
  m("afrodite", "lendaria", "O baile das verdades", "Um encanto faz todos no baile dizerem o que sentem.", [
    ["O anfitrião", "Impeça que o salão vire confusão."],
    ["Quem confessa", "Revele algo que seu personagem guardava."],
    ["Quem acolhe", "Cuide de quem ouviu uma verdade difícil."],
    ["Quem quebra o encanto", "Ache a fonte e decida quando desfazê-lo."]]),
  m("hermes", "comum", "Pegadinha com devolução", "Alguém trocou os sapatos de um chalé inteiro.", [
    ["O detetive", "Siga o rastro e aponte o autor."],
    ["O devolvedor", "Devolva os pares antes da inspeção."]]),
  m("hermes", "rara", "O pacote que não pode parar", "Uma encomenda explode se ficar parada por mais de um minuto.", [
    ["Primeiro trecho", "Saia correndo e passe o pacote adiante."],
    ["Atalho", "Enfrente um obstáculo no caminho proibido."],
    ["Entrega", "Convença o destinatário a assinar o recibo."]]),
  m("dionisio", "rara", "Teatro improvisado", "Dionísio quer uma peça em uma hora, ou transforma o elenco em golfinhos.", [
    ["O autor", "Escreva a cena central."],
    ["O ator", "Atue quando tudo sair do roteiro."],
    ["O contrarregra", "Resolva o cenário que desabou."]]),
  m("dionisio", "lendaria", "A vinha que não para", "Uma videira festiva está engolindo a Casa Grande, com o diretor dentro.", [
    ["O podador", "Abra caminho entre os galhos."],
    ["O músico", "Faça a planta dormir ou dançar."],
    ["O batedor", "Ache Quíron no labirinto de folhas."],
    ["O raizeiro", "Encontre a raiz e decida se a arranca ou a doma."]]),
  m("atena", "comum", "Enigma em duas metades", "Uma coruja deixou um enigma rasgado ao meio.", [
    ["Primeira metade", "Decifre sua parte e passe a pista."],
    ["Segunda metade", "Junte as pistas e dê a resposta."]]),
  m("atena", "lendaria", "O museu à meia-noite", "Uma estátua de Atena vai ser levada embora ao amanhecer.", [
    ["O planejador", "Desenhe o plano e o plano reserva."],
    ["O disfarce", "Engane o guarda sem violência."],
    ["O acrobata", "Passe pelas armadilhas do salão."],
    ["O curador", "Prove que a estátua está no lugar errado."]]),
  m("hipnos", "comum", "Operação despertador", "O instrutor dormiu em pé no meio da aula.", [
    ["Quem faz barulho", "Tente acordá-lo de um jeito criativo."],
    ["Quem substitui", "Toque a aula sem deixar ninguém perceber."]]),
  m("hipnos", "rara", "Sonâmbulos em marcha", "Campistas dormindo estão caminhando em fila para o lago.", [
    ["O pastor", "Desvie a fila sem acordar ninguém de susto."],
    ["O leitor de sonhos", "Descubra quem está chamando por eles."],
    ["O porteiro", "Bloqueie o caminho do lago."]]),
  m("morfeu", "rara", "Sonho em capítulos", "Três campistas sonham pedaços da mesma história.", [
    ["O começo", "Narre o sonho e deixe uma porta aberta."],
    ["O meio", "Continue de onde parou e complique."],
    ["O fim", "Feche a história e traga algo dela ao acordar."]]),
  m("morfeu", "lendaria", "O ladrão de sonhos", "Alguém está engarrafando os sonhos do acampamento.", [
    ["A isca", "Sonhe algo valioso de propósito."],
    ["O vigia", "Flagre o ladrão no momento do furto."],
    ["O perseguidor", "Persiga-o por cenários que mudam."],
    ["O devolvedor", "Descubra de quem é cada frasco."]]),
  m("hera", "comum", "Foto de chalé", "Hera quer todos juntos e ninguém quer posar.", [
    ["Quem convence", "Traga o mais teimoso."],
    ["Quem eterniza", "Descreva o retrato, com o imprevisto e tudo."]]),
  m("hera", "lendaria", "O pavão de cem olhos", "Um pavão sagrado viu um segredo de cada um e ameaça espalhar.", [
    ["O calmo", "Aproxime-se sem assustá-lo."],
    ["O penitente", "Conte o próprio segredo antes dele."],
    ["O guardião", "Impeça que o resto do acampamento escute."]]),
  m("artemis", "comum", "Pegadas misteriosas", "Algo deixou pegadas de três patas perto dos chalés.", [
    ["O rastreador", "Siga a trilha e descreva os sinais."],
    ["O observador", "Espere à noite e revele o que é a criatura."]]),
  m("artemis", "rara", "A corça de prata", "Caçadores estranhos cercam a corça sagrada.", [
    ["A batedora", "Ache a corça antes deles."],
    ["O despistador", "Plante uma trilha falsa."],
    ["O protetor", "Guie o animal até a lua nascer."]]),
  m("hestia", "rara", "Sopa para o acampamento", "Uma frente fria pegou todos desprevenidos.", [
    ["O cozinheiro", "Invente a sopa com o que sobrou."],
    ["O acendedor", "Mantenha o fogo vivo no vento."],
    ["O entregador", "Leve a tigela a quem está isolado e fique um pouco."]]),
  m("hestia", "lendaria", "A casa que esqueceu", "A Névoa fez um chalé inteiro esquecer que se conhece.", [
    ["Quem acende", "Recupere a chama da lareira do chalé."],
    ["Quem lembra", "Traga um objeto que desperte uma memória."],
    ["Quem narra", "Conte uma história que seja de todos."],
    ["Quem protege", "Enfrente o que se alimenta do esquecimento."]]),
  m("nemesis", "comum", "O último biscoito", "Um crime gravíssimo: o último biscoito azul desapareceu.", [
    ["A acusação", "Apresente o suspeito e as migalhas."],
    ["A defesa", "Desmonte a acusação e proponha a reparação."]]),
  m("nemesis", "lendaria", "A balança partida", "A balança de Nêmesis quebrou e a sorte de uns pesa sobre os outros.", [
    ["O prejudicado", "Narre a injustiça que caiu sobre você."],
    ["O beneficiado", "Abra mão de uma vantagem que não merecia."],
    ["O ferreiro", "Refaça a haste da balança."],
    ["O fiel", "Decida o que é equilíbrio quando os dois lados discordam."]]),
  m("nike", "comum", "Corrida de três pernas", "Nike exige uma vitória, por mais ridícula que seja a prova.", [
    ["Perna esquerda", "Narre a largada e o primeiro tropeço."],
    ["Perna direita", "Recupere o ritmo e cruze a linha."]]),
  m("nike", "rara", "A torcida virada", "O time do acampamento desistiu no intervalo.", [
    ["O capitão", "Faça o discurso da virada."],
    ["A torcida", "Levante o ânimo com um grito inventado."],
    ["O reserva", "Entre em campo e faça a jogada decisiva."]]),
  m("tique", "rara", "Dia do azar", "Um espelho quebrado está distribuindo azar em cadeia.", [
    ["O azarado", "Narre três desastres seguidos."],
    ["O colador", "Junte os cacos sem se cortar na própria sorte."],
    ["O trevo", "Use um golpe de sorte para salvar o grupo."]]),
  m("tique", "lendaria", "O cassino sem relógios", "Semideuses presos num cassino já não sabem que dia é.", [
    ["O jogador", "Ganhe a atenção da casa sem se perder no jogo."],
    ["A memória", "Lembre os outros de quem eles são."],
    ["O sabotador", "Emperre a roleta principal."],
    ["O porteiro", "Ache a saída e não deixe ninguém voltar."]]),
  m("persefone", "comum", "Buquê das duas estações", "Perséfone quer um arranjo metade primavera, metade inverno.", [
    ["A primavera", "Colha algo vivo e conte por que escolheu."],
    ["O inverno", "Ache beleza em algo seco e complete o buquê."]]),
  m("persefone", "lendaria", "O julgamento das romãs", "Uma alma comeu seis sementes e contesta a sentença.", [
    ["A alma", "Conte por que quer voltar."],
    ["O advogado", "Ache uma brecha no acordo."],
    ["A testemunha", "Traga uma prova do mundo dos vivos."],
    ["O preço", "Aceite pagar parte da sentença."]]),
  m("pa", "comum", "Sinfonia desafinada", "Um sátiro perdeu a flauta e as plantas estão murchando.", [
    ["Quem procura", "Siga as folhas secas até a flauta."],
    ["Quem toca", "Improvise uma melodia até o bosque reagir."]]),
  m("pa", "rara", "Mudança da colmeia", "Uma colmeia gigante se instalou no arco da arena.", [
    ["O diplomata", "Negocie com a abelha rainha."],
    ["O carregador", "Leve a colmeia sem derramar o mel."],
    ["O anfitrião", "Prepare o novo lar no bosque."]]),
  // Antigas missões individuais, agora em grupo.
  m("zeus", "comum", "Sinal no céu", "Há uma dúvida que só o céu responde, e Zeus quer dois pares de olhos nele.", [
    ["Quem pergunta", "Olhe para o céu, conte a sua dúvida a Zeus em voz alta e peça um sinal."],
    ["Quem interpreta", "Descreva o sinal que apareceu (nuvem, luz ou vento) e explique o que ele responde."]]),
  m("poseidon", "rara", "A onda que leva", "O mar aceita levar um medo, desde que ninguém entre sozinho na água.", [
    ["Quem mergulha", "Entre na água, conte ao mar um medo que quer deixar para trás e diga como se sente ao sair."],
    ["Quem vigia a maré", "Fique por perto, narre a onda que veio forte demais e como ajudou seu parceiro a voltar."]]),
  m("hades", "lendaria", "Uma dívida com os mortos", "Uma lembrança dolorosa ficou no Mundo Inferior, e Hades cobra para devolvê-la.", [
    ["Quem desce", "Narre a descida e como passou pelo guardião que barrava o caminho."],
    ["Quem recorda", "Encontre a lembrança perdida e conte por que ela dói tanto."],
    ["Quem paga", "Ofereça a Hades algo valioso para o seu personagem e narre o retorno do grupo."]]),
  m("hecate", "comum", "Luz na encruzilhada", "Hécate espera numa encruzilhada por uma escolha entre dois caminhos.", [
    ["Quem acende", "Acenda a luz na encruzilhada e apresente a Hécate os dois caminhos e as sombras ao redor."],
    ["Quem escolhe", "Leia o que a chama revela, escolha um dos caminhos e explique o motivo."]]),
  m("demeter", "rara", "Colheita compartilhada", "Deméter quer ver um alimento passar por várias mãos antes de ser comido.", [
    ["Quem prepara", "Prepare o alimento e conte uma lembrança de cuidado ou fartura que veio à mente."],
    ["Quem serve", "Leve a comida a alguém do acampamento que está sozinho e narre a reação."],
    ["Quem agradece", "Separe uma parte para Deméter e conte por que o grupo quis dividir."]]),
  m("ares", "lendaria", "Vitória sem troféu", "Alguém precisa de proteção, e Ares quer ver se sabem vencer sem crueldade.", [
    ["A muralha", "Fique entre o inimigo e quem precisa de proteção e diga que risco aceitou."],
    ["O tático", "Crie a manobra que vira a luta e narre o que ela custou."],
    ["Quem poupa", "Com o inimigo vencido à sua frente, decida poupá-lo e explique por quê."]]),
  m("apolo", "comum", "Uma nota de luz", "Apolo quer uma canção curta feita a partir de uma lembrança feliz.", [
    ["Quem compõe", "Escreva alguns versos originais inspirados numa lembrança feliz e conte qual é ela."],
    ["Quem toca", "Dê ritmo à canção, descreva a imagem que ela evoca e como quem ouviu reagiu."]]),
  m("iris", "rara", "Mensagem pela chuva", "Íris vai levar uma Mensagem de Íris, se alguém chamar e alguém atender.", [
    ["Quem envia", "Prepare a chamada, diga para quem é e envie a sua mensagem."],
    ["Quem responde", "No papel de quem recebeu, conte onde estava e dê a resposta."]]),
  m("circe", "lendaria", "A ilha das escolhas", "Um companheiro foi transformado na ilha de Circe, e a saída exige esperteza.", [
    ["Quem resiste", "Chegue à ilha, enfrente a tentação de Circe e não se deixe transformar."],
    ["Quem investiga", "Enquanto Circe está distraída, descubra o plano dela e como desfazer o feitiço."],
    ["Quem liberta", "Enfrente a feiticeira, quebre o feitiço e tire o transformado da ilha."]]),
  m("hefesto", "comum", "Conserto de Hefesto", "Um objeto do acampamento quebrou e Hefesto quer um conserto em equipe.", [
    ["Quem examina", "Diga qual é o objeto, descubra o defeito e separe as ferramentas."],
    ["Quem conserta", "Faça o reparo, conte como percebeu que funcionou e agradeça a Hefesto."]]),
  m("afrodite", "rara", "Laço de confiança", "Afrodite quer um elogio sincero e o que nasce dele.", [
    ["Quem elogia", "Faça um elogio sincero ao seu parceiro, sem exagero e sem segundas intenções."],
    ["Quem recebe", "Conte como reagiu ao elogio e o que isso mudou na confiança entre vocês."]]),
  m("hermes", "lendaria", "O roubo que devolve", "Um objeto roubado está num lugar vigiado, e Hermes quer que ele volte para casa.", [
    ["O planejador", "Estude o lugar vigiado e monte o plano de entrada e de fuga."],
    ["A distração", "Engane o vigia e narre a improvisação quando o plano der errado."],
    ["Quem recupera", "Entre, pegue o objeto e narre o encontro com quem o guardava."],
    ["Quem devolve", "Leve o objeto ao dono e convença o grupo a não se vingar."]]),
  m("dionisio", "comum", "Brinde à vida", "Dionísio quer um brinde sem álcool, e brindar sozinho não conta.", [
    ["Quem serve", "Prepare a bebida sem álcool e descreva o sabor e a ocasião."],
    ["Quem brinda", "Puxe o brinde por uma pequena alegria do dia e conte qual é."]]),
  m("atena", "rara", "Plano com alternativas", "Atena apresenta um problema e não aceita um único plano.", [
    ["O plano principal", "Apresente o problema e o plano principal, com recursos e riscos."],
    ["O plano reserva", "Diga o momento de desistir do primeiro plano e o que fazer em seu lugar."],
    ["A rota de fuga", "Monte o plano de fuga para quando os dois falharem."]]),
  m("hipnos", "lendaria", "Descer ao sonho alheio", "Alguém está preso num pesadelo e não acorda.", [
    ["Quem adormece", "Entre no sonho e descreva as regras estranhas que ele tem."],
    ["Quem enfrenta", "Descubra a culpa que alimenta o pesadelo e enfrente o medo."],
    ["Quem acorda", "Do lado de fora, traga a pessoa e o grupo de volta em segurança."]]),
  m("morfeu", "comum", "Mudar o cenário", "Morfeu abriu um sonho compartilhado num lugar impossível.", [
    ["Quem sonha", "Descreva o lugar impossível onde o sonho se passa."],
    ["Quem muda", "Mude o cenário com um gesto e conte no que ele se transforma."]]),
  m("hera", "rara", "O juramento mantido", "Uma promessa antiga pesa, e Hera observa se será cumprida.", [
    ["Quem prometeu", "Conte a promessa e a tentação de quebrá-la quando seria mais fácil."],
    ["A testemunha", "Lembre seu parceiro do juramento e divida com ele o preço de cumpri-lo."]]),
  m("artemis", "lendaria", "A presa impossível", "Um monstro ameaça o acampamento e Ártemis convoca uma caçada.", [
    ["O rastreador", "Siga os rastros e descubra onde o monstro se esconde."],
    ["O armador", "Monte a armadilha sem ferir inocentes e conte o erro que quase a estragou."],
    ["A isca", "Atraia o monstro até a armadilha."],
    ["O caçador", "Enfrente a fera, encerre a caçada e mostre o respeito final."]]),
  m("hestia", "comum", "Brasa acesa", "Héstia quer saber o que faz um lugar parecer casa.", [
    ["Quem acende", "Acenda a lareira e descreva o calor e o cheiro do lugar."],
    ["Quem agradece", "Junte-se ao fogo, conte quem faz você se sentir em casa e agradeça a Héstia."]]),
  m("nemesis", "rara", "Dívida cobrada", "Uma injustiça ficou sem resposta, e Nêmesis quer equilíbrio sem crueldade.", [
    ["Quem denuncia", "Apresente a injustiça e o dano que ela causou."],
    ["Quem cobra", "Corrija a injustiça sem usar crueldade e diga onde decidiu parar."]]),
  m("nike", "lendaria", "Louros partilhados", "Nike só entrega os louros a quem reconhece quem ajudou.", [
    ["Quem treina", "Prepare a equipe e narre o treino mais difícil."],
    ["Quem compete", "Dispute a competição e narre o momento da virada."],
    ["Quem partilha", "Suba ao pódio, dê o crédito a quem ajudou e divida os louros."]]),
  m("tique", "comum", "Cara ou coroa", "Tique joga um dracma, e cada lado pertence a um semideus.", [
    ["Cara", "Lance o dracma, diga o que fará se der cara e o que espera da sorte."],
    ["Coroa", "Diga o que fará se der coroa, revele o resultado e a reação dos dois."]]),
  m("persefone", "rara", "Sementes de romã", "Perséfone oferece um compromisso do qual não há volta.", [
    ["Quem aceita", "Receba a oferta, conte a dúvida e explique por que aceitou."],
    ["Quem acompanha", "Narre a consequência da escolha e o que fará para não deixar seu parceiro sozinho."]]),
  m("pa", "lendaria", "O pânico na floresta", "A floresta entrou em pânico e as criaturas vão na direção do acampamento.", [
    ["O batedor", "Atravesse a floresta e descubra a causa do pânico."],
    ["A barreira", "Segure as criaturas antes que alcancem o acampamento, sem machucá-las."],
    ["A melodia", "Acalme os animais com uma canção ou um gesto."],
    ["O restaurador", "Elimine a causa do pânico e narre a floresta se acalmando."]]),
];
