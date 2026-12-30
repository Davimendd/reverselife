// Explicações dos cards da Circe: how = como funciona · a = o que cada botão faz · i = ícone do card
export const CIRCE_HELP = {
  metamorfose_f: { s: "Metamorfose", i: "🐖", how: ["Escolha um animal e um inimigo.", "Você rola d20 + Intelecto contra o d20 + Vigor dele.", "Se ele resistir, ainda sofre a versão parcial (dano ×1,5 por 2 rodadas)."], a: {
    a: "O mais mortal: todo dano nele é triplicado. Bom para o grupo focar o ataque.", b: "O de controle: ele perde a próxima ação e leva o dobro de dano.", c: "O contra conjuradores: derruba mente e percepção, e ele ataca com desvantagem." } },
  encantamento: { s: "Encanto", i: "🌀", how: ["Você rola d20 + Carisma contra o d20 + Intelecto do alvo.", "Os dois encantos dividem a mesma recarga: escolha um."], a: {
    a: "Ele confunde aliados e inimigos: ataca muito pior por 3 rodadas.", b: "Ele fica proibido de atacar você por 2 rodadas. Ainda pode atacar os outros." } },
  grande_feitico: { s: "Banquete", i: "🍷", how: ["Atinge até 8 inimigos e ajuda até 3 aliados ao mesmo tempo.", "Custa 15 de vida sua.", "Marque as caixas se os inimigos já estiverem transformados ou encantados: resistem pior."], a: {
    a: "Inimigos: dano ×1,5 e ataques piores. Aliados: cura 4d8 e cada golpe recebido perde 10 de dano." } },
  cajado_m: { s: "Cajado", i: "🐍", how: ["Três ataques à distância; cada um tem a própria recarga."], a: {
    a: "Seu ataque básico: 3d8 de dano, sem recarga.", b: "Sem dano: deixa o alvo mais lento (-4 Agilidade).", c: "2d8 de dano e veneno que continua ferindo por 3 min." } },
  frasco: { s: "Frasco", i: "🧪", how: ["1. Beba uma face. Só uma fica ativa: beber outra troca.", "2. Aproveite o bônus enquanto durar.", "3. Quando quiser, estilhace a face para um ataque em área.", "Imagem = absorve um golpe inteiro. Barreira = absorve essa quantidade de dano. Vantagem = rola 2d20 e fica com o maior."], a: {
    a: "Para infiltrar e negociar. Cai se você atacar.", b: "Para lutar de perto.", c: "Para acertar mais e escapar de um golpe.", d: "Para liderar, encantar e aguentar dano.", e: "Defesa de emergência: 4 golpes somem.", f: "Gasta a face ativa: 6d8 em até 3 inimigos, que perdem a ação.", g: "Não precisa de face. O alvo ataca pior e leva mais dano." } },
  grimorio_e: { s: "Grimório", i: "📜", how: ["Quatro receitas, cada uma com recarga de 5 h."], a: {
    a: "Cura 3d8 em você ou num aliado.", b: "Se o alvo falhar em Vigor, fica paralisado por 2 rodadas.", c: "Você fica invisível por 3 rodadas, parado; atacar encerra.", d: "Barreira de 15 para até 3 pessoas por 4 rodadas." } },
};
