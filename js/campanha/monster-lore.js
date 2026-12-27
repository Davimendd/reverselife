// Explicação dos poderes (gerada a partir da ficha) e exemplos de narração.
import { ATTRS } from "../base/rules.js";
import { MONSTER_TEMPLATES } from "./bestiary-data.js";

// mesma ordem dos ataques de cada modelo
const NAR = {
furia: "Ela rasga o ar e o bronze das garras canta ao abrir sua pele.|O chicote estala, e cada culpa sua arde junto com a ferida.|O grito dela tem a voz de quem você decepcionou.|Asas cobrem o céu; lâminas passam por todos os lados ao mesmo tempo.",
minotauro: "Ele baixa a cabeça, bufa, e os chifres sobem rasgando.|O chão treme: ele não desvia de pilares, atravessa-os.|Urrando, ele transforma tudo ao redor em estilhaços.",
hidra: "Três cabeças avançam de ângulos diferentes; você só consegue ver duas.|Um jato verde chia na armadura, e o metal começa a borbulhar.|Uma névoa doce e podre se espalha; respirar vira um erro.|Todas as cabeças atacam juntas, como uma onda de dentes.",
quimera: "A juba sacode e as mandíbulas se fecham com um estalo.|A cabeça de cabra investe de lado, onde ninguém olhava.|A cauda silva atrás de você. A picada vem antes do susto.|O peito dela brilha, e o ar vira uma língua de fogo.|O calor entorta o horizonte antes de as chamas engolirem o grupo.",
cerbero: "Três focinhos, três mordidas, nenhum lado seguro.|Três uivos se somam e seus joelhos lembram o que é o Mundo Inferior.|Um bafo cinzento, frio como túmulo, rola pelo chão até vocês.|Duas cabeças seguram; a terceira escolhe onde rasgar.",
harpia: "Unhas sujas descem num guincho e levam um pedaço da sua roupa e da pele.|Ela bate as asas, e uma parede de vento arranca seus pés do chão.|Um ponto no céu, um assobio, e de repente ela já está em cima de você.",
gorgona: "As serpentes se esticam, sibilando, procurando pescoços.|Escamas envolvem suas pernas e apertam a cada respiração.|Por um instante seus olhos se cruzam, e seus dedos ficam pesados como pedra.|Ela arranca o véu. Até a luz parece endurecer.",
ciclope: "A clava sobe tapando o sol e desce como um desabamento.|Ele arranca um pedaço do chão e o lança como se fosse um brinquedo.|O pé gigante bate, e a terra joga todos para o alto.",
esqueleto: "A lâmina esverdeada corta sem hesitar; não há respiração para avisar.|Os ossos giram de um jeito que nenhum vivo conseguiria.|Ossos do chão voam e se encaixam numa carapaça ao redor dele.",
caoinfernal: "Presas em brasa fecham sobre você e o cheiro de queimado sobe.|Ele mergulha numa sombra e salta da sua.|O uivo apaga as tochas e gela sua nuca.",
drakon: "A cabeça desce como uma torre caindo, e a mandíbula se fecha.|A cauda varre o campo, arrastando pedras e heróis.|O rugido é tão antigo que seu corpo obedece antes da mente.|Ele inspira, as escamas acendem, e o mundo fica laranja.|As feridas se fecham enquanto ele respira fundo, devagar.|Sem pressa, ele abre a boca grande o bastante para você caber inteiro.|O céu escurece de fumaça e um rio de fogo cobre tudo.",
medusa: "Uma coroa de víboras dá o bote; você sente o veneno correr, frio.|Garras de bronze riscam o mármore antes de riscarem você.|'Olhe para mim', ela sussurra, e suas pálpebras teimam em obedecer.|A pele dela vira pedra viva; sua lâmina arranca só faíscas.|O sangue negro volta para as veias e os cortes desaparecem.|Ela grita, todas as serpentes se erguem, e cada estátua do jardim parece chorar.",
lestrigao: "O porrete, um tronco inteiro, desce sem cerimônia.|Rindo, ele lança uma bala de ferro fumegante.|Ele lambe os beiços e tenta levar um pedaço seu.",
dracena: "Ela sibila e a ponta da lança procura a brecha da armadura.|A rede abre no ar e se fecha antes que você corra.|As caudas chicoteiam baixo, varrendo seus tornozelos.",
empusa: "O sorriso some e as unhas vêm no lugar.|A voz dela é mel; por um momento, atacá-la parece absurdo.|O beijo é gelado, e você sente o calor deixar o corpo.|Ela lambe os lábios, e a palidez dá lugar ao rubor.|Os cabelos explodem em labaredas que saltam de um para outro.",
automato: "Engrenagens estalam e o punho avança como um pistão.|Um clique, e uma lâmina salta do antebraço.|A grelha no peito se abre num chiado de vapor fervente.",
hyperion: "Ele traça um arco, e o amanhecer inteiro corta junto.|Ele apenas olha. Um fio de luz encontra você antes do som.|O céu fica branco. Vocês fecham os olhos e a claridade continua lá dentro.|'Eu vi tudo o que você fez', diz a voz do alto, e seu corpo não responde.|Ele ergue a mão e as estrelas começam a cair, uma para cada herói.|Astros giram ao redor dele como escudos em órbita.|Como um sol que volta após a noite, ele se levanta inteiro outra vez.|A lua surge vermelha atrás dele e as sombras ganham fio.|Todo som morre. O Titã vira uma estrela, e então a estrela explode.",
};

const attr = (k) => (ATTRS.find((a) => a.key === k) || { label: k }).label;
const mods = (m) => Object.entries(m || {}).map(([k, v]) => `${v > 0 ? "+" : ""}${v} em ${k === "ataque" ? "ataques" : attr(k)}`).join(", ");

export function explain(a){
  const out = [];
  if (a.targets === 0) out.push("Usado em si mesmo.");
  else out.push(`Teste de ${attr(a.attr)} contra ${a.targets > 1 ? `até ${a.targets} alvos` : "1 alvo"}, ${a.range === "ranged" ? "à distância" : "corpo a corpo (soma a Força)"}${a.rs ? `; defesa com ${attr(a.rs)}` : ""}.`);
  if (a.dmg) out.push(`Causa ${a.dmg} de dano ${a.dt || "físico"}${a.pierce ? " e ignora armadura" : ""}.`);
  if (a.bleed) out.push(`${a.bleed}% de sangramento.`);
  const f = a.fx;
  if (f) out.push(`Aplica "${f.l}" por ${f.acts ? `${f.acts} ação(ões)` : `${f.min} min`}${f.m ? ` (${mods(f.m)})` : ""}${f.blockAction ? ", bloqueando a ação" : ""}${f.end ? `, e causa ${f.end.dmg} de dano ao acabar` : ""}${f.burn ? `; queima ${f.burn.d}, +${f.burn.g} a cada ${f.burn.every}s (uma chance de apagar com Agilidade)` : ""}.`);
  const s = a.selfFx;
  if (s) out.push(`Ganha "${s.l}" por ${s.min} min${s.dr ? `: cada golpe sofrido perde ${s.dr} de dano` : ""}${s.m ? ` (${mods(s.m)})` : ""}.`);
  if (a.heal) out.push(`Recupera ${a.heal} de vida.`);
  if (a.once) out.push("Só 1 vez por combate (o ↺ libera de novo).");
  if (a.phase === 2) out.push("Só na Fase 2.");
  return out.join(" ");
}

export function narration(monster, a){
  const name = String(monster.fullName || "").replace(/( \(cópia\))+$/, "");
  const t = MONSTER_TEMPLATES.find((x) => x.id === monster.tpl) || MONSTER_TEMPLATES.find((x) => x.fullName === name);
  const i = t ? t.attacks.findIndex((x) => x.name === a.name) : -1;
  return (i >= 0 && (NAR[t.id] || "").split("|")[i]) || `${name} se prepara e usa ${a.name} diante de todos.`;
}
