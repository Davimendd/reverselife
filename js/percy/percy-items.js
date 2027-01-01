// ============================================================
// REVERSE LIFE — catálogo de itens prontos do sistema Percy Jackson
// Cada entrada vira um item de inventário já configurado:
//   atk  → arma     { attr, dmg, range, bleed, ammo }    (corpo a corpo soma Força; 20 natural ×2, à distância ×3)
//   def  → armadura/escudo { absorb por golpe, hp = durabilidade }
//   mg   → objeto usável { text, attr?, dmg?, heal?, self/ally/foe: [efeitos], charges?, consume? }
//   healPct → item de cura: reduz esse % de dano (se faltar, vale a cura padrão da campanha)
// tier: 1 comum · 2 raro · 3 lendário. price: valor sugerido em dracmas de ouro (só referência para o narrador).
// Efeitos (E): l rótulo · m {atributo|ataque: ±n} · min minutos · acts ações · hits golpes · absorb barreira · dr redução por golpe · bad · blockAction · end {dmg}
// ============================================================

import { SPECIAL_ITEMS, upgradeText } from "./upgrades.js";

const E = (l, o = {}) => ({ l, ...o });
const B = (l, m, o = {}) => ({ l, m, ...o });

export const PERCY_GROUPS = [
  { id: "especial", label: "💠 Especiais (melhorias permanentes)" },
  { id: "corpo", label: "⚔️ Armas corpo a corpo" },
  { id: "distancia", label: "🏹 Armas à distância" },
  { id: "armadura", label: "🛡️ Armaduras" },
  { id: "escudo", label: "🔰 Escudos" },
  { id: "cura", label: "💉 Curas e restauração" },
  { id: "consumivel", label: "🧪 Consumíveis de combate" },
  { id: "magico", label: "✨ Objetos mágicos" },
  { id: "equipamento", label: "🎒 Equipamentos" },
];
export const TIER_LABEL = { 1: "comum", 2: "raro", 3: "lendário", 4: "especial" };
export const TIER_ICON = { 1: "▫️", 2: "🔷", 3: "🌟", 4: "💠" };

export const PERCY_CATALOG = [
  // ───────────── armas corpo a corpo ─────────────
  { key: "espada_treino", group: "corpo", tier: 1, price: 4, name: "Espada de Treino do Acampamento", category: "arma",
    atk: { attr: "forca", dmg: "1d8", range: "melee", bleed: 10 },
    desc: "Aço comum, sem bênção. Boa para aprender, fraca contra monstros de verdade." },
  { key: "lanca_treino", group: "corpo", tier: 1, price: 4, name: "Lança de Treino", category: "arma",
    atk: { attr: "forca", dmg: "1d10", range: "melee", bleed: 5 },
    desc: "Haste de freixo com ponta de aço. Alcance longo e sangramento baixo." },
  { key: "xifos", group: "corpo", tier: 2, price: 18, name: "Xifos de Bronze Celestial", category: "arma",
    atk: { attr: "forca", dmg: "2d8", range: "melee", bleed: 25 },
    desc: "Espada curta de dois gumes. O bronze celestial fere monstros e semideuses; mortais comuns saem ilesos." },
  { key: "espada_longa_bc", group: "corpo", tier: 2, price: 30, name: "Espada Longa de Bronze Celestial", category: "arma",
    atk: { attr: "forca", dmg: "3d8", range: "melee", bleed: 30 },
    desc: "Lâmina pesada e equilibrada, a favorita dos veteranos do acampamento." },
  { key: "adaga_bc", group: "corpo", tier: 2, price: 14, name: "Adaga de Bronze Celestial", category: "arma",
    atk: { attr: "agilidade", dmg: "2d6", range: "melee", bleed: 20 },
    desc: "Rápida e discreta. Ataca com Agilidade, ótima para quem prefere golpes precisos." },
  { key: "kopis", group: "corpo", tier: 2, price: 22, name: "Kopis", category: "arma",
    atk: { attr: "agilidade", dmg: "2d10", range: "melee", bleed: 30 },
    desc: "Lâmina curva que corta em arco: golpes velozes e feridas abertas." },
  { key: "dory", group: "corpo", tier: 2, price: 24, name: "Dory (Lança de Bronze Celestial)", category: "arma",
    atk: { attr: "forca", dmg: "2d12", range: "melee", bleed: 10 },
    desc: "Lança de guerra hoplita. Dano alto e alcance, mas fura mais do que corta (pouco sangramento)." },
  { key: "labrys", group: "corpo", tier: 2, price: 32, name: "Labrys (Machado Duplo)", category: "arma",
    atk: { attr: "forca", dmg: "3d8", range: "melee", bleed: 35 },
    desc: "Duas lâminas, duas mãos. Abre ferimentos profundos." },
  { key: "clava_bronze", group: "corpo", tier: 1, price: 8, name: "Clava de Bronze", category: "arma",
    atk: { attr: "forca", dmg: "1d12", range: "melee", bleed: 0 },
    desc: "Esmaga em vez de cortar: nunca causa sangramento." },
  { key: "cestus", group: "corpo", tier: 1, price: 9, name: "Cestus de Bronze", category: "arma",
    atk: { attr: "forca", dmg: "1d10", range: "melee", bleed: 0 },
    desc: "Luvas reforçadas de pugilista. Soco com dado de arma." },
  { key: "tridente_guerra", group: "corpo", tier: 2, price: 34, name: "Tridente de Guerra", category: "arma",
    atk: { attr: "forca", dmg: "4d6", range: "melee", bleed: 25 },
    desc: "Três pontas de bronze celestial. Letal e difícil de manejar." },
  { key: "espada_caneta", group: "corpo", tier: 3, price: 120, name: "Espada-Caneta de Bronze Celestial", category: "arma", noSlot: true,
    atk: { attr: "forca", dmg: "4d10", range: "melee", bleed: 35, selfFx: { l: "Aparar (-5 no próximo golpe)", dr: 5, hits: 1 }, crit: { l: "Guarda quebrada (-5 defesa)", m: { defesa: -5 }, min: 5 } },
    passive: "Volta ao bolso (não ocupa espaço). Ao atacar, apara 5 do próximo golpe; 20 natural quebra a guarda (-5 defesa)", desc: "Parece uma caneta esferográfica; ao destampar vira espada. Sempre volta ao bolso de quem a possui." },
  { key: "lamina_estigia", group: "corpo", tier: 3, price: 150, name: "Lâmina de Ferro Estígio", category: "arma",
    atk: { attr: "forca", dmg: "5d8", range: "melee", bleed: 35, fx: { l: "Frio do Estige (-3 ataque)", m: { ataque: -3 }, min: 5 }, crit: { l: "Alma presa (perde a próxima ação)", acts: 1, blockAction: true } },
    passive: "Sede estígia: recupera METADE do dano causado. Acerto enfraquece o ataque do alvo; 20 natural prende a alma", desc: "Forjada no Mundo Inferior. Fere deuses menores e tudo que respira; só um semideus a empunha sem sofrer." },

  // ───────────── armas à distância ─────────────
  { key: "arco_composto", group: "distancia", tier: 2, price: 20, name: "Arco Composto (10 flechas)", category: "arma",
    atk: { attr: "agilidade", dmg: "2d10", range: "ranged", bleed: 20, ammo: 10, ammoMax: 10 },
    desc: "Arco do Chalé de Apolo. Cada ataque gasta 1 flecha; o narrador repõe a munição." },
  { key: "arco_caca", group: "distancia", tier: 1, price: 10, name: "Arco de Caça (6 flechas)", category: "arma",
    atk: { attr: "agilidade", dmg: "1d12", range: "ranged", bleed: 15, ammo: 6, ammoMax: 6 },
    desc: "Arco simples de madeira, bom para quem está começando." },
  { key: "besta_bronze", group: "distancia", tier: 2, price: 26, name: "Besta de Bronze (6 virotes)", category: "arma",
    atk: { attr: "agilidade", dmg: "3d10", range: "ranged", bleed: 25, ammo: 6, ammoMax: 6 },
    desc: "Virotes de ponta celestial. Cada ataque gasta 1 virote." },
  { key: "azagaias", group: "distancia", tier: 1, price: 9, name: "Azagaias (3 lanças de arremesso)", category: "arma",
    atk: { attr: "forca", dmg: "3d6", range: "ranged", bleed: 20, ammo: 3, ammoMax: 3 },
    desc: "Lanças curtas de arremesso. Cada ataque gasta 1; depois é preciso recuperá-las." },
  { key: "facas_bronze", group: "distancia", tier: 1, price: 10, name: "Facas de Arremesso de Bronze (4)", category: "arma",
    atk: { attr: "agilidade", dmg: "2d6", range: "ranged", bleed: 15, ammo: 4, ammoMax: 4 },
    desc: "Quatro facas balanceadas. Cada ataque gasta 1." },
  { key: "funda", group: "distancia", tier: 1, price: 2, name: "Funda e Pedras", category: "arma",
    atk: { attr: "agilidade", dmg: "1d8", range: "ranged", bleed: 0 },
    desc: "Barata, silenciosa e sem fim: pedras sempre se acham." },

  // ───────────── armaduras ─────────────
  { key: "colete_kevlar", group: "armadura", tier: 1, price: 12, name: "Colete Balístico", category: "armadura",
    def: { absorb: 4, hp: 24 }, desc: "Equipamento mortal moderno. Absorve 4 por golpe (durabilidade 24)." },
  { key: "couro_fervido", group: "armadura", tier: 1, price: 8, name: "Peitoral de Couro Fervido", category: "armadura",
    def: { absorb: 2, hp: 16 }, desc: "Armadura leve do acampamento. Absorve 2 por golpe (durabilidade 16)." },
  { key: "peitoral_bronze", group: "armadura", tier: 1, price: 20, name: "Peitoral de Bronze (Thorax)", category: "armadura",
    def: { absorb: 5, hp: 30 }, desc: "Couraça grega clássica. Absorve 5 por golpe (durabilidade 30)." },
  { key: "hoplita_completa", group: "armadura", tier: 2, price: 45, name: "Armadura Hoplita Completa", category: "armadura",
    def: { absorb: 7, hp: 40 }, desc: "Elmo, peitoral e grevas de bronze. Absorve 7 por golpe (durabilidade 40)." },
  { key: "couraca_bc", group: "armadura", tier: 2, price: 60, name: "Couraça de Bronze Celestial", category: "armadura",
    def: { absorb: 8, hp: 45 }, desc: "Leve para o que protege. Absorve 8 por golpe (durabilidade 45)." },
  { key: "escamas_drakon", group: "armadura", tier: 2, price: 75, name: "Armadura de Escamas de Drakon", category: "armadura",
    def: { absorb: 9, hp: 55 }, passive: "Equipada: dano de fogo pela metade", desc: "Feita da pele de um drakon. Absorve 9 por golpe (durabilidade 55)." },
  { key: "pele_leao", group: "armadura", tier: 3, price: 200, name: "Pele do Leão de Nemeia", category: "armadura",
    def: { absorb: 14, hp: 110 }, passive: "Equipada: nunca sangra e golpes não mágicos perdem 25% antes da armadura", desc: "Nenhuma lâmina comum a perfura. Absorve 14 por golpe (durabilidade 110)." },

  // ───────────── escudos ─────────────
  { key: "escudo_madeira", group: "escudo", tier: 1, price: 5, name: "Escudo de Madeira", category: "escudo",
    def: { absorb: 4, hp: 20 }, desc: "Absorve 4 por golpe (durabilidade 20)." },
  { key: "aspis_bronze", group: "escudo", tier: 1, price: 18, name: "Aspis de Bronze", category: "escudo",
    def: { absorb: 6, hp: 36 }, desc: "Escudo redondo hoplita. Absorve 6 por golpe (durabilidade 36)." },
  { key: "escudo_bc", group: "escudo", tier: 2, price: 40, name: "Escudo de Bronze Celestial", category: "escudo",
    def: { absorb: 7, hp: 44 }, desc: "Polido como espelho, resiste a garras e presas. Absorve 7 por golpe (durabilidade 44)." },
  { key: "escudo_pulso", group: "escudo", tier: 2, price: 55, name: "Escudo de Pulso (engenhoca de Hefesto)", category: "escudo", noSlot: true,
    def: { absorb: 6, hp: 40 }, passive: "Relógio de pulso: não ocupa espaço na mochila", desc: "Dobra-se num relógio de pulso e abre num toque. Absorve 6 por golpe (durabilidade 40)." },
  { key: "escudo_espelhado", group: "escudo", tier: 2, price: 38, name: "Escudo Espelhado", category: "escudo",
    def: { absorb: 5, hp: 30 }, passive: "Equipado: imune a petrificação", desc: "Superfície espelhada: permite encarar uma górgona pelo reflexo. Absorve 5 por golpe (durabilidade 30)." },
  { key: "egide", group: "escudo", tier: 3, price: 250, name: "Égide", category: "escudo",
    def: { absorb: 15, hp: 120 }, passive: "Equipada: monstros têm -3 ao atacar você (comuns, -6)", desc: "O escudo de Atena, com a face da Medusa gravada. Absorve 15 por golpe (durabilidade 120)." },

  // ───────────── curas ─────────────
  { key: "atadura", group: "cura", tier: 1, price: 3, name: "Atadura de Linho", category: "cura", healPct: 10,
    desc: "Cura 10% de dano e estanca sangramento." },
  { key: "kit_socorros", group: "cura", tier: 1, price: 8, name: "Kit de Primeiros Socorros", category: "cura", healPct: 20, cure: { cleanse: "fogo", antidote: true }, passive: "Apaga chamas e serve de antídoto contra veneno",
    desc: "Cura 20% de dano e estanca sangramento. Apaga chamas e neutraliza veneno." },
  { key: "ambrosia", group: "cura", tier: 2, price: 15, name: "Ambrosia (quadradinho)", category: "cura", cure: { divine: true, antidote: true }, passive: "Deixa Calor Divino por 3 rodadas; repetir antes disso queima (+10 de dano, sem curar). Serve de antídoto contra veneno", healPct: 30,
    desc: "Comida dos deuses com gosto da sua lembrança favorita. Cura 30% de dano. Neutraliza veneno." },
  { key: "nectar", group: "cura", tier: 2, price: 15, name: "Néctar dos Deuses (garrafa)", category: "cura", cure: { divine: true, antidote: true }, passive: "Deixa Calor Divino por 3 rodadas; repetir antes disso queima (+10 de dano, sem curar). Serve de antídoto contra veneno", healPct: 25,
    desc: "Bebida quente que cura 25% de dano. Neutraliza veneno." },
  { key: "elixir_asclepio", group: "cura", tier: 3, price: 90, name: "Elixir de Asclépio", category: "cura", healPct: 70, cure: { cleanse: "tudo", barrier: 20 }, passive: "Remove todos os efeitos ruins e deixa uma barreira de 20",
    desc: "Cura 70% de dano. Preparado com o sangue de uma górgona do lado do bem." },
  { key: "lagrima_fenix", group: "cura", tier: 3, price: 140, name: "Lágrima de Fênix", category: "cura", healPct: 90, cure: { cleanse: "tudo", barrier: 45 }, passive: "Remove efeitos ruins e deixa uma barreira de 45 por 3 rodadas",
    desc: "Cura 90% de dano e estanca qualquer sangramento." },

  // ───────────── consumíveis de combate ─────────────
  { key: "fogo_grego", group: "consumivel", tier: 2, price: 25, name: "Fogo Grego (frasco)", category: "magico",
    mg: { text: "arremesse: 3d8 de fogo em até 3 alvos e deixa em chamas", attr: "agilidade", dmg: "3d8", dt: "fogo", foes: 3, consume: true,
      foe: [E("Em chamas", { min: 3, bad: 1, burn: { d: 1, g: 1, every: 45 } })] },
    desc: "Chama verde que não apaga com água. Consome o frasco." },
  { key: "bomba_fumaca", group: "consumivel", tier: 1, price: 6, name: "Bomba de Fumaça de Hécate", category: "magico",
    mg: { text: "fumaça densa: você e até 3 aliados ganham +3 Agilidade por 3 rodadas", allies: 4, consume: true,
      ally: [B("Oculto pela fumaça (+3 Agilidade)", { agilidade: 3 }, { min: 10 })] },
    desc: "Névoa mágica que esconde o grupo. Consome o item." },
  { key: "po_sono", group: "consumivel", tier: 2, price: 22, name: "Pó do Sono de Hipnos", category: "magico",
    mg: { text: "sopro de sono: 1 alvo perde a próxima ação", attr: "agilidade", foes: 1, consume: true,
      foe: [E("Adormecido (perde a próxima ação)", { acts: 1, blockAction: true, bad: 1 })] },
    desc: "Um punhado de areia dos sonhos. Consome o item." },
  { key: "vinho_dionisio", group: "consumivel", tier: 1, price: 7, name: "Cálice de Vinho Sagrado", category: "magico",
    mg: { text: "coragem de bêbado: +3 Força e Carisma, -2 Intelecto por 4 rodadas", consume: true,
      self: [B("Coragem divina (+3 Força/Carisma, -2 Intelecto)", { forca: 3, carisma: 3, intelecto: -2 }, { min: 15 })] },
    desc: "Servido pelo Chalé de Dionísio. Consome o item." },

  // ───────────── objetos mágicos ─────────────
  { key: "sandalias_aladas", group: "magico", tier: 2, price: 80, name: "Sandálias Aladas de Hermes", category: "magico",
    mg: { text: "pés alados: +4 Agilidade por 4 rodadas", charges: 2, chargesMax: 2,
      self: [B("Pés alados (+4 Agilidade)", { agilidade: 4 }, { min: 20 })] },
    desc: "Sandálias com asas minúsculas que batem sozinhas. 2 usos; quebram quando se esgotam." },
  { key: "bone_invisibilidade", group: "magico", tier: 3, price: 160, name: "Boné da Invisibilidade", category: "magico",
    mg: { text: "invisível: +5 Agilidade e vantagem nos ataques nas próximas 3 ações, e o próximo golpe contra você é anulado", charges: 2, chargesMax: 2, self: [B("Invisível (+5 Agilidade, vantagem no ataque)", { agilidade: 5 }, { acts: 3, min: 30, adv: ["ataque"] }), E("Ninguém te vê (anula um golpe)", { absorb: 999, hits: 1, min: 30 })], recharge: 300 },
    desc: "Quem o veste desaparece da vista de mortais e monstros. Recupera todas as cargas 5 h após o primeiro uso." },
  { key: "fio_ariadne", group: "magico", tier: 2, price: 50, name: "Fio de Ariadne", category: "magico",
    mg: { text: "o fio puxa até 4 aliados de volta: solta prisões, ilusões, medo e hipnose, e dá +3 Intelecto por 6 rodadas", allies: 4, cleanse: "mente", charges: 2, chargesMax: 2,
      ally: [B("Guiado pelo fio (+3 Intelecto)", { intelecto: 3 }, { min: 60 })] },
    desc: "Novelo que nunca acaba e sempre aponta a saída. As cargas acabam e o item quebra." },
  { key: "velo_ouro", group: "magico", tier: 3, price: 220, name: "Velo de Ouro", category: "magico",
    mg: { text: "cura 8d8, estanca sangramento, remove efeitos ruins e dá barreira de 25 a até 4 aliados", heal: "8d8", allies: 4, stopBleed: true, cleanse: "tudo", ally: [E("Lã dourada (barreira 25)", { absorb: 25, min: 10 })], charges: 2, chargesMax: 2, recharge: 300 },
    desc: "A lã que cura qualquer ferida. Recupera todas as cargas 5 h após o primeiro uso." },
  { key: "cornucopia", group: "magico", tier: 2, price: 60, name: "Cornucópia Menor", category: "magico",
    mg: { text: "frutas curativas: 1d8 de cura em até 4 aliados", heal: "1d8", allies: 4, charges: 3, chargesMax: 3 },
    desc: "Chifre que nunca esvazia. As cargas acabam e o item quebra." },
  { key: "lira_curativa", group: "magico", tier: 2, price: 70, name: "Lira Curativa de Apolo", category: "magico",
    mg: { text: "canção: 1d6 de cura em até 4 aliados (inclusive você)", heal: "1d6", allies: 4, charges: 2, chargesMax: 2 },
    desc: "Cordas de ouro que acalmam o corpo. As cargas acabam e o item quebra." },
  { key: "odre_ventos", group: "magico", tier: 2, price: 75, name: "Odre dos Ventos de Éolo", category: "magico",
    mg: { text: "rajada: 2d6 em até 3 alvos e perdem a próxima ação", attr: "agilidade", dmg: "2d6", foes: 3, charges: 2, chargesMax: 2,
      foe: [E("Derrubado pelo vento (perde a próxima ação)", { acts: 1, blockAction: true, bad: 1 })] },
    desc: "Couro cheio de tempestade. As cargas acabam e o item quebra." },
  { key: "caduceu", group: "magico", tier: 3, price: 170, name: "Caduceu de Hermes", category: "magico",
    mg: { text: "adormece até 2 alvos (perdem a próxima ação) e os deixa com -4 na defesa por 2 rodadas", attr: "carisma", foes: 2, charges: 3, chargesMax: 3, foe: [E("Adormecido pelo Caduceu (perde a próxima ação)", { acts: 1, blockAction: true, bad: 1 }), B("Sonolento (-4 defesa)", { defesa: -4 }, { min: 5, bad: 1 })], recharge: 300 },
    desc: "Cajado com duas serpentes que sussurram sono. Recupera todas as cargas 5 h após o primeiro uso." },
  { key: "varinha_circe", group: "magico", tier: 3, price: 190, name: "Varinha de Circe", category: "magico",
    mg: { text: "transforma até 2 alvos em porcos: perdem 2 ações e ficam com -5 Força e -5 na defesa por 2 rodadas", attr: "intelecto", foes: 2, charges: 2, chargesMax: 2, foe: [E("Transformado em porco (perde 2 ações)", { acts: 2, blockAction: true, bad: 1 }), B("Corpo de porco (-5 Força, -5 defesa)", { forca: -5, defesa: -5 }, { min: 5, bad: 1 })], recharge: 300 },
    desc: "Ninguém resiste a um bom porco de estimação. Recupera todas as cargas 5 h após o primeiro uso." },
  { key: "tirso_dionisio", group: "magico", tier: 2, price: 65, name: "Tirso de Dionísio", category: "magico",
    mg: { text: "enlouquece até 2 alvos (-3 Intelecto por 3 rodadas)", attr: "carisma", foes: 2, charges: 2, chargesMax: 2,
      foe: [B("Enlouquecido (-3 Intelecto)", { intelecto: -3 }, { min: 10, bad: 1 })] },
    desc: "Cajado de pinha coberto de hera. As cargas acabam e o item quebra." },
  { key: "flauta_pa", group: "magico", tier: 2, price: 55, name: "Flauta de Pã", category: "magico",
    mg: { text: "pânico: até 3 alvos com -2 Agilidade e -2 no ataque por 2 rodadas", attr: "carisma", foes: 3, charges: 2, chargesMax: 2,
      foe: [B("Em pânico (-2 Agilidade, -2 ataque)", { agilidade: -2, ataque: -2 }, { min: 5, bad: 1 })] },
    desc: "Uma melodia selvagem que faz qualquer um correr. As cargas acabam e o item quebra." },
  { key: "perola_protecao", group: "magico", tier: 2, price: 45, name: "Pérola de Poseidon", category: "magico",
    mg: { text: "bolha protetora: barreira que absorve 20 de dano por 5 rodadas", consume: true,
      self: [E("Bolha da pérola (barreira 20)", { absorb: 20, min: 30 })] },
    desc: "Esmaga-se no chão e envolve o portador numa bolha de ar. Consome o item." },
  { key: "amuleto_hecate", group: "magico", tier: 2, price: 58, name: "Amuleto de Hécate", category: "magico",
    mg: { text: "proteção: -3 em cada um dos próximos 5 golpes recebidos", charges: 2, chargesMax: 2,
      self: [E("Proteção de Hécate (-3 por golpe, 5 golpes)", { dr: 3, hits: 5 })] },
    desc: "Pingente com três tochas gravadas. As cargas acabam e o item quebra." },
  { key: "colar_harmonia", group: "magico", tier: 2, price: 48, name: "Colar de Harmonia", category: "magico",
    mg: { text: "1 aliado (ou você) ganha +3 Carisma por 6 rodadas", allies: 1, charges: 2, chargesMax: 2,
      ally: [B("Encantador (+3 Carisma)", { carisma: 3 }, { min: 60 })] },
    desc: "Ouro e ametista que deixam o usuário irresistível. As cargas acabam e o item quebra." },
  { key: "cinto_hipolita", group: "magico", tier: 3, price: 180, name: "Cinto de Hipólita", category: "magico",
    mg: { text: "força amazona: +5 Força, +2d6 de dano corpo a corpo e reduz 5 de cada golpe por 4 rodadas", charges: 2, chargesMax: 2, self: [B("Força amazona (+5 Força, +2d6 corpo a corpo, -5 por golpe)", { forca: 5 }, { min: 20, dr: 5, dmgBonus: { melee: "2d6" } })], recharge: 300 },
    desc: "O cinto da rainha das amazonas. Recupera todas as cargas 5 h após o primeiro uso." },
  { key: "lanterna_hefesto", group: "magico", tier: 1, price: 30, name: "Lanterna de Hefesto", category: "magico",
    mg: { text: "clarão revelador: até 4 aliados ganham +2 Intelecto e +2 no ataque por 3 rodadas", allies: 4, charges: 2, chargesMax: 2,
      ally: [B("Visão clara (+2 Intelecto, +2 ataque)", { intelecto: 2, ataque: 2 }, { min: 10 })] },
    desc: "Lampião de bronze com chama que não apaga. As cargas acabam e o item quebra." },

  // ───────────── equipamentos ─────────────
  { key: "mochila_acampamento", group: "equipamento", tier: 1, price: 6, name: "Mochila do Acampamento", category: "equipamento",
    unique: true, noSlot: true, capBonus: 4, desc: "Vestida, não ocupa espaço e dá +4 de capacidade de carga." },
  { key: "bolsa_viagem", group: "equipamento", tier: 2, price: 28, name: "Bolsa Encantada de Viagem", category: "equipamento",
    unique: true, noSlot: true, capBonus: 8, desc: "Maior por dentro. Vestida, não ocupa espaço e dá +8 de capacidade de carga." },
  { key: "corda_seda", group: "equipamento", tier: 1, price: 4, name: "Corda de Seda (15 m)", category: "equipamento",
    mg: { text: "laçar um inimigo (Agilidade): amarrado, -3 Agilidade e -2 nos ataques por 2 rodadas", attr: "agilidade", free: true, charges: 3, chargesMax: 3,
      foe: [E("Amarrado pela corda (-3 Agilidade, -2 nos ataques)", { min: 3, bad: 1, m: { agilidade: -3, ataque: -2 } })] },
    desc: "Leve e forte. Serve para laçar inimigos (3 usos, depois a corda rompe) e, fora de combate, para escalar, amarrar ou atravessar vãos." },
  { key: "colar_contas", group: "equipamento", tier: 1, price: 10, name: "Colar de Contas do Acampamento", category: "equipamento", energyMax: 5, passive: "+5 de Energia Divina máxima",
    mg: { text: "grito do acampamento: até 4 aliados ganham +2 Carisma e +2 na defesa por 2 rodadas", free: true, allies: 4,
      ally: [B("Orgulho do Acampamento (+2 Carisma, +2 defesa)", { carisma: 2, defesa: 2 }, { min: 5 })] },
    desc: "Uma conta por verão sobrevivido. Prova que você é do acampamento e lembra a quem olha de quem você é." },
  { key: "ferramentas_hefesto", group: "equipamento", tier: 1, price: 25, name: "Kit de Ferramentas de Hefesto", category: "equipamento",
    mg: { text: "engenhoca: +3 Intelecto por 3 rodadas", free: true, charges: 8, chargesMax: 8,
      repair: { dice: "1d6", flat: 4, perInt: 2, min: 3 },
      self: [B("Engenhoca improvisada (+3 Intelecto)", { intelecto: 3 }, { min: 10 })] },
    desc: "Chaves, solda e engrenagens: 8 usos, depois o kit se esgota. Cada uso pode virar uma engenhoca (+3 Intelecto) ou conserto de arma, objeto mágico, armadura ou escudo (1d6 + 4 + 2×Intelecto de durabilidade), em você ou num aliado. Peça quebrada gasta 2 usos. 6 no dado é obra-prima: conserto total (filhos de Hefesto: 5 ou 6)." },
  { key: "pergaminho_mapa", group: "equipamento", tier: 1, price: 5, name: "Mapa do Acampamento Meio-Sangue", category: "equipamento",
    mg: { text: "rota conhecida: até 4 semideuses ganham +2 Agilidade e +2 na defesa por 3 rodadas", free: true, allies: 4,
      ally: [B("Rota conhecida (+2 Agilidade, +2 defesa)", { agilidade: 2, defesa: 2 }, { min: 10 })] },
    desc: "Pergaminho com trilhas, chalés e áreas proibidas. Quem consulta o mapa descobre atalhos e rotas seguras." },
];

// ───────────── leva extra: 10 itens ─────────────
PERCY_CATALOG.push(
  { key: "unguento_ninfas", group: "cura", tier: 1, price: 5, name: "Unguento das Ninfas", category: "cura", healPct: 15, cure: { cleanse: "fogo", antidote: true }, passive: "Apaga chamas e serve de antídoto contra veneno",
    desc: "Pasta verde de ervas do bosque. Cura 15% de dano e estanca sangramento. Apaga chamas e neutraliza veneno." },
  { key: "rede_arremesso", group: "consumivel", tier: 1, price: 7, name: "Rede de Arremesso", category: "magico",
    mg: { text: "prende 1 alvo: -3 Agilidade por 2 rodadas", attr: "agilidade", foes: 1, consume: true,
      foe: [B("Preso na rede (-3 Agilidade)", { agilidade: -3 }, { min: 3, bad: 1 })] },
    desc: "Rede com pesos de chumbo, das aulas de gladiador. Consome o item." },
  { key: "repelente_monstros", group: "consumivel", tier: 1, price: 9, name: "Spray Repelente de Monstros", category: "magico",
    mg: { text: "nuvem fedorenta: até 3 alvos com -2 no ataque por 2 rodadas", attr: "agilidade", foes: 3, consume: true,
      foe: [B("Enjoado (-2 ataque)", { ataque: -2 }, { min: 3, bad: 1 })] },
    desc: "Fórmula caseira do Chalé de Deméter. Consome o item." },
  { key: "chicote_bc", group: "corpo", tier: 2, price: 28, name: "Chicote de Bronze Celestial", category: "arma",
    atk: { attr: "agilidade", dmg: "2d8", range: "melee", bleed: 35 },
    desc: "Elos afiados que estalam no ar. Dano moderado e sangramento alto." },
  { key: "arco_cacadoras", group: "distancia", tier: 2, price: 48, name: "Arco de Prata das Caçadoras (8 flechas)", category: "arma",
    atk: { attr: "agilidade", dmg: "3d10", range: "ranged", bleed: 25, ammo: 8, ammoMax: 8 },
    desc: "Leve e silencioso, presente das Caçadoras de Ártemis. Cada ataque gasta 1 flecha." },
  { key: "couro_erimanto", group: "armadura", tier: 2, price: 42, name: "Couro do Javali de Erimanto", category: "armadura",
    def: { absorb: 6, hp: 48 }, desc: "Couro grosso e cerdoso. Absorve 6 por golpe (durabilidade 48)." },
  { key: "multivitaminas_hermes", group: "consumivel", tier: 2, price: 40, name: "Multivitaminas de Hermes", category: "magico",
    mg: { text: "vigor mastigável: +2 em todos os atributos por 3 rodadas", consume: true,
      self: [B("Vitaminado (+2 em todos os atributos)", { forca: 2, agilidade: 2, vigor: 2, intelecto: 2, carisma: 2 }, { min: 10 })] },
    desc: "Pastilhas em forma de deuses. Consome o item." },
  { key: "lanca_eletrica", group: "corpo", tier: 3, price: 145, name: "Lança Elétrica de Ares", category: "arma",
    atk: { attr: "forca", dmg: "5d8", range: "melee", bleed: 25, dt: "elétrico", fx: { l: "Eletrocutado (-3 defesa)", m: { defesa: -3 }, min: 5 }, crit: { l: "Paralisado pelo choque (perde a próxima ação)", acts: 1, blockAction: true }, selfFx: { l: "Sede de guerra (+1d6 corpo a corpo)", dmgBonus: { melee: "1d6" }, min: 5 } },
    passive: "Dano elétrico. Acerto reduz a defesa, 20 natural paralisa e cada ataque acende a Sede de guerra (+1d6)", desc: "Haste vermelha com ponta que estala de eletricidade. Presente do deus da guerra." },
  { key: "arco_apolo", group: "distancia", tier: 3, price: 165, name: "Arco Dourado de Apolo (12 flechas)", category: "arma",
    atk: { attr: "agilidade", dmg: "5d8", range: "ranged", bleed: 30, ammo: 12, ammoMax: 12, dt: "luminoso", fx: { l: "Marcado pelo sol (-4 defesa)", m: { defesa: -4 }, min: 5 }, crit: { l: "Ofuscado (-5 ataque)", m: { ataque: -5 }, min: 5 } },
    passive: "Dano luminoso. Cada acerto marca o alvo (-4 defesa); 20 natural o ofusca (-5 ataque)", desc: "Brilha como o sol do meio-dia. Cada ataque gasta 1 flecha." },
  { key: "elmo_trevas", group: "magico", tier: 3, price: 240, name: "Elmo das Trevas de Hades", category: "magico",
    mg: { text: "pavor: até 4 alvos com -5 no ataque e -3 na defesa por 2 rodadas, e você some nas sombras (+4 Agilidade por 3 ações)", attr: "carisma", foes: 4, charges: 2, chargesMax: 2, foe: [B("Apavorado (-5 ataque, -3 defesa)", { ataque: -5, defesa: -3 }, { min: 5, bad: 1 })], self: [B("Envolto em sombras (+4 Agilidade)", { agilidade: 4 }, { acts: 3, min: 30 })], recharge: 300 },
    desc: "O elmo do senhor do Mundo Inferior exala puro terror. Recupera todas as cargas 5 h após o primeiro uso." },
);

// ───────────── energia divina ─────────────
const potion = (key, tier, price, name, energy, desc, extra = {}) => ({ key, group: "consumivel", tier, price, name, category: "magico",
  mg: { text: energy >= 999 ? "restaura toda a Energia Divina" : `+${energy} de Energia Divina`, energy, consume: true, ...extra }, desc });
const relic = (key, tier, price, name, energyMax, desc) => ({ key, group: "magico", tier, price, name, category: "magico", energyMax,
  desc: `${desc} +${energyMax} de Energia Divina máxima enquanto estiver no inventário (não acumula com outra igual).` });
PERCY_CATALOG.push(
  potion("bolo_hestia", 1, 8, "Bolo de Mel de Héstia", 20, "Um pedaço morno que lembra o fogo do chalé."),
  potion("infusao_louro", 2, 20, "Infusão de Louro", 45, "Chá amargo de folhas colhidas em Delfos."),
  potion("uvas_olimpo", 2, 35, "Cacho de Uvas do Olimpo", 25, "Um cacho para dividir: atende até 3 semideuses.", { allies: 3 }),
  potion("chama_hestia", 3, 75, "Chama de Héstia Engarrafada", 999, "Uma brasa que nunca apagou."),
  relic("contas_energia", 1, 30, "Pulseira de Contas Energizada", 10, "Contas de argila marcadas com runas gregas."),
  relic("anel_oraculo", 2, 90, "Anel do Oráculo", 25, "Uma névoa verde gira dentro da pedra."),
  relic("coroa_olimpo", 3, 220, "Coroa de Louros do Olimpo", 80, "Folhas de ouro abençoadas pelos doze."),
);

// ───────────── itens com DOIS MODOS de uso (mg.modes) ─────────────
const debuff = (l, m, o = {}) => B(l, m, { min: 10, bad: 1, ...o });
const stun = (l) => E(l, { acts: 1, blockAction: true, bad: 1 });
const M = (id, l, text, o) => ({ id, l, text, ...o });
const withModes = (base, a, b) => ({ ...base, text: `escolha o modo. ${a.l}: ${a.text}. ${b.l}: ${b.text}`, modes: [a, b] });

const REWORK = {
  pergaminho_mapa: [{ free: true },
    M("atalho", "Atalho", "até 4 semideuses ganham +2 Agilidade e +2 defesa por 3 rodadas", { allies: 4, ally: [B("Rota conhecida (+2 Agilidade, +2 defesa)", { agilidade: 2, defesa: 2 }, { min: 10 })] }),
    M("emboscada", "Emboscada", "até 3 semideuses atacam com vantagem na próxima ação", { allies: 3, ally: [E("Em posição de emboscada (vantagem no ataque)", { adv: ["ataque"], acts: 1, min: 30 })] })],
  lanterna_hefesto: [{ charges: 3, chargesMax: 3 },
    M("revelar", "Iluminar", "até 4 aliados ganham +2 Intelecto e +2 no ataque por 3 rodadas", { allies: 4, ally: [B("Visão clara (+2 Intelecto, +2 ataque)", { intelecto: 2, ataque: 2 }, { min: 10 })] }),
    M("ofuscar", "Facho concentrado", "1d10 de fogo em até 2 alvos e -4 no ataque deles por 2 rodadas", { attr: "intelecto", dmg: "1d10", dt: "fogo", foes: 2, foe: [debuff("Ofuscado (-4 ataque)", { ataque: -4 })] })],
  flauta_pa: [{ charges: 3, chargesMax: 3 },
    M("panico", "Pânico", "até 3 alvos com -3 Agilidade e -3 no ataque por 2 rodadas", { attr: "carisma", foes: 3, foe: [debuff("Em pânico (-3 Agilidade, -3 ataque)", { agilidade: -3, ataque: -3 })] }),
    M("raizes", "Canção do Bosque", "raízes prendem até 2 alvos: perdem a próxima ação", { attr: "carisma", foes: 2, foe: [stun("Preso por raízes (perde a próxima ação)")] })],
  colar_harmonia: [{ charges: 3, chargesMax: 3 },
    M("graca", "Graça", "1 aliado ganha +4 Carisma e +2 defesa por 6 rodadas", { allies: 1, ally: [B("Irresistível (+4 Carisma, +2 defesa)", { carisma: 4, defesa: 2 }, { min: 60 })] }),
    M("maldicao", "Maldição do Colar", "1 alvo com -5 defesa e -3 no ataque, mas a maldição cobra 8 de dano de você no fim", { attr: "carisma", foes: 1, foe: [debuff("Amaldiçoado (-5 defesa, -3 ataque)", { defesa: -5, ataque: -3 })], self: [E("Preço da maldição (8 de dano no fim)", { min: 5, bad: 1, end: { dmg: 8 } })] })],
  tirso_dionisio: [{ charges: 3, chargesMax: 3 },
    M("loucura", "Loucura", "até 2 alvos com -3 Intelecto e -4 defesa por 3 rodadas", { attr: "carisma", foes: 2, foe: [debuff("Enlouquecido (-3 Intelecto, -4 defesa)", { intelecto: -3, defesa: -4 })] }),
    M("festa", "Bacanal", "até 4 aliados curam 1d8 e ganham +2 Força por 3 rodadas", { allies: 4, heal: "1d8", ally: [B("Em festa (+2 Força)", { forca: 2 }, { min: 10 })] })],
  vinho_dionisio: [{ consume: true },
    M("beber", "Beber", "+3 Força e Carisma, -2 Intelecto por 4 rodadas", { self: [B("Coragem divina (+3 Força/Carisma, -2 Intelecto)", { forca: 3, carisma: 3, intelecto: -2 }, { min: 15 })] }),
    M("libacao", "Libação", "derrame aos deuses: até 4 aliados ganham barreira de 12", { allies: 4, ally: [E("Bênção da libação (barreira 12)", { absorb: 12, min: 30 })] })],
  corda_seda: [{ free: true, charges: 4, chargesMax: 4 },
    M("laco", "Laçar", "1 alvo com -3 Agilidade e -2 no ataque por 2 rodadas", { attr: "agilidade", foes: 1, foe: [debuff("Amarrado (-3 Agilidade, -2 ataque)", { agilidade: -3, ataque: -2 }, { min: 3 })] }),
    M("resgate", "Resgate", "puxe 1 aliado do perigo: anula o próximo golpe contra ele (até 10 de dano)", { allies: 1, ally: [E("Puxado pela corda (barreira 10, 1 golpe)", { absorb: 10, hits: 1, min: 30 })] })],
};
for (const [key, [base, a, b]] of Object.entries(REWORK)) {
  const c = PERCY_CATALOG.find((x) => x.key === key);
  c.mg = withModes(base, a, b);
  c.desc = `${c.desc.split(/ As cargas| Consome| Serve para| Quem consulta/)[0]} Dois modos de uso: ${a.l} ou ${b.l}.`;
}

// ───────────── relíquias novas ─────────────
const relicNew = (key, tier, price, name, desc, base, a, b, group = "magico") =>
  ({ key, group, tier, price, name, category: "magico", desc, mg: withModes(base, a, b) });
PERCY_CATALOG.push(
  relicNew("moeda_jano", 2, 55, "Moeda de Jano", "Duas faces: uma olha o que passou, outra o que vem.", { charges: 3, chargesMax: 3 },
    M("passado", "Face do Passado", "1 aliado perde os efeitos ruins e cura 2d8", { allies: 1, heal: "2d8", cleanse: "tudo" }),
    M("futuro", "Face do Futuro", "1 aliado ganha vantagem no ataque e na defesa nas próximas 2 ações", { allies: 1, ally: [E("Viu o futuro (vantagem no ataque e defesa)", { adv: ["ataque", "defesa"], acts: 2, min: 30 })] })),
  relicNew("frasco_lete", 2, 30, "Frasco do Rio Lete", "Água do esquecimento. Uma gota basta.", { consume: true },
    M("alivio", "Esquecer a dor", "até 2 aliados: solta medo, ilusão e hipnose e cura 2d6", { allies: 2, heal: "2d6", cleanse: "mente" }),
    M("apagar", "Apagar a memória", "1 alvo esquece a luta: perde a próxima ação e fica com -4 defesa", { attr: "agilidade", foes: 1, foe: [stun("Sem memória (perde a próxima ação)"), debuff("Confuso (-4 defesa)", { defesa: -4 })] }), "consumivel"),
  relicNew("dentes_drakon", 2, 34, "Dentes de Drakon", "Plante no chão e guerreiros de osso brotam, por um instante.", { consume: true },
    M("ataque", "Semear guerra", "esqueletos causam 3d10 em até 2 alvos", { attr: "intelecto", dmg: "3d10", foes: 2 }),
    M("muralha", "Semear escudo", "esqueletos protegem até 3 aliados: -4 por golpe em 3 golpes", { allies: 3, ally: [E("Guarda de ossos (-4 por golpe, 3 golpes)", { dr: 4, hits: 3, min: 30 })] }), "consumivel"),
  relicNew("roma_persefone", 2, 28, "Pacto de Tânatos", "Um contrato em pergaminho negro. A morte espera, mas não esquece.", { consume: true },
    M("pleno", "Pacto pleno", "1 semideus cura 8d8, mas Tânatos cobra 15 de dano no fim", { allies: 1, heal: "8d8", stopBleed: true, ally: [E("Dívida com Tânatos (cobra 15 no fim)", { min: 5, bad: 1, end: { dmg: 15 } })] }),
    M("breve", "Pacto breve", "1 semideus cura 2d8, sem cobrança", { allies: 1, heal: "2d8" }), "consumivel"),
  relicNew("asas_icaro", 2, 60, "Asas de Ícaro", "Cera e penas. Você sabe como a história termina.", { charges: 3, chargesMax: 3 },
    M("baixo", "Voo prudente", "+3 Agilidade e +3 defesa por 3 rodadas", { self: [B("Voo baixo (+3 Agilidade, +3 defesa)", { agilidade: 3, defesa: 3 }, { min: 10 })] }),
    M("sol", "Perto do sol", "+6 Agilidade, +5 ataque e +2d8 corpo a corpo, mas a queda cobra 20 de dano no fim", { self: [B("Perto do sol (+6 Agilidade, +5 ataque, +2d8)", { agilidade: 6, ataque: 5 }, { min: 10, dmgBonus: { melee: "2d8" } }), E("Queda de Ícaro (20 de dano no fim)", { min: 10, bad: 1, end: { dmg: 20 } })] })),
  relicNew("espelho_narciso", 2, 52, "Espelho de Narciso", "Quem olha, não quer mais desviar.", { charges: 3, chargesMax: 3 },
    M("encarar", "Fascinar", "1 alvo se perde no reflexo: perde a próxima ação", { attr: "carisma", foes: 1, foe: [stun("Fascinado pelo reflexo (perde a próxima ação)")] }),
    M("refletir", "Devolver olhar", "reduz 8 de cada um dos próximos 2 golpes em você", { self: [E("Reflexo guardião (-8 por golpe, 2 golpes)", { dr: 8, hits: 2, min: 30 })] })),
  relicNew("ampulheta_cronos", 3, 210, "Ampulheta de Cronos", "Areia negra do titã. Mexer no tempo tem preço. Recupera as cargas 5 h após o primeiro uso.", { charges: 2, chargesMax: 2, recharge: 300 },
    M("parar", "Parar o tempo", "até 3 alvos perdem a próxima ação; o tempo cobra 10 de dano de você", { attr: "intelecto", foes: 3, foe: [stun("Congelado no tempo (perde a próxima ação)")], self: [E("Areia cobrando (10 de dano no fim)", { min: 2, bad: 1, end: { dmg: 10 } })] }),
    M("voltar", "Voltar a areia", "até 3 semideuses curam 5d8, estancam sangramento e perdem efeitos ruins", { allies: 3, heal: "5d8", stopBleed: true, cleanse: "tudo" })),
  { key: "presa_quimera", group: "corpo", tier: 3, price: 150, name: "Presa da Quimera", category: "arma",
    atk: { attr: "agilidade", dmg: "4d8", range: "melee", bleed: 20, fx: { l: "Veneno da Quimera", min: 3, burn: { d: 2, g: 1, every: 45, poison: true } }, crit: { l: "Hálito de fera (-4 defesa)", m: { defesa: -4 }, min: 5 } },
    passive: "Acerto envenena (dano crescente); 20 natural reduz -4 a defesa", desc: "Adaga feita da presa da cauda-serpente da Quimera. O veneno continua trabalhando depois do golpe." },
);

// ───────────── arsenal novo (def.m = bônus/penalidade enquanto equipado) ─────────────
const W = (key, group, tier, price, name, atk, desc, passive) => ({ key, group, tier, price, name, category: "arma", atk, desc, ...(passive ? { passive } : {}) });
const D = (key, group, tier, price, name, absorb, hp, m, desc) => ({ key, group, tier, price, name, category: group, def: { absorb, hp, m }, desc: `${desc} Absorve ${absorb} por golpe (durabilidade ${hp}).` });
const melee = (attr, dmg, bleed, o = {}) => ({ attr, dmg, range: "melee", bleed, ...o });
const ranged = (attr, dmg, bleed, ammo, o = {}) => ({ attr, dmg, range: "ranged", bleed, ammo, ammoMax: ammo, ...o });
PERCY_CATALOG.push(
  W("porrete_oliveira", "corpo", 1, 6, "Porrete de Oliveira", melee("forca", "1d10", 0, { crit: { l: "Atordoado (perde a próxima ação)", acts: 1, blockAction: true } }), "Galho sagrado e pesado.", "20 natural atordoa o alvo"),
  W("sarissa", "corpo", 1, 11, "Sarissa Macedônica", melee("forca", "2d6", 5, { selfFx: { l: "Guarda longa (+2 defesa)", m: { defesa: 2 }, min: 5 } }), "Lança longuíssima que mantém o inimigo longe.", "Atacar dá +2 de defesa"),
  W("marreta_forjas", "corpo", 2, 34, "Marreta das Forjas", melee("forca", "3d10", 0, { fx: { l: "Armadura amassada (-3 defesa)", m: { defesa: -3 }, min: 5 } }), "Feita para bigornas, ótima para costelas.", "Acerto reduz a defesa do alvo"),
  W("foice_ceifeira", "corpo", 2, 26, "Foice da Ceifa", melee("agilidade", "2d10", 45), "Lâmina curva das colheitas de Deméter. Sangra muito."),
  W("chakram", "distancia", 2, 28, "Chakram de Bronze (5)", ranged("agilidade", "2d10", 30, 5), "Discos afiados de arremesso. Cada ataque gasta 1."),
  W("arco_minotauro", "distancia", 2, 32, "Arco de Chifre do Minotauro (5 flechas)", ranged("forca", "3d10", 20, 5, { fx: { l: "Abalado (-2 ataque)", m: { ataque: -2 }, min: 5 } }), "Tão duro que só a Força consegue armar.", "Usa Força; acerto reduz o ataque do alvo"),
  W("harpe_perseu", "corpo", 3, 140, "Harpe de Perseu", melee("agilidade", "4d8", 35, { crit: { l: "Golpe do herói (perde a próxima ação)", acts: 1, blockAction: true } }), "A espada em gancho que decapitou a Medusa.", "20 natural faz o alvo perder a ação"),
  W("corrente_tartaro", "corpo", 3, 155, "Corrente do Tártaro", melee("forca", "5d8", 15, { fx: { l: "Acorrentado (-4 Agilidade)", m: { agilidade: -4 }, min: 5 } }), "Elos que já seguraram titãs.", "Acerto acorrenta o alvo (-4 Agilidade)"),
  D("linotorax", "armadura", 1, 12, "Linotórax", 3, 26, { agilidade: 1 }, "Linho prensado, leve e flexível."),
  D("manto_sombras", "armadura", 2, 38, "Manto das Sombras", 3, 24, { agilidade: 3 }, "Quase não se vê quem o veste."),
  D("vestes_oraculo", "armadura", 2, 36, "Vestes do Oráculo", 2, 22, { intelecto: 3 }, "Os bordados sussurram o próximo golpe."),
  D("cota_ciclopes", "armadura", 2, 55, "Cota dos Ciclopes", 10, 65, { agilidade: -3 }, "Malha grossa das forjas submarinas."),
  D("armadura_estigia", "armadura", 3, 180, "Armadura de Ferro Estígio", 12, 85, { forca: 2, agilidade: -1 }, "Negra, fria e quase indestrutível."),
  D("broquel", "escudo", 1, 7, "Broquel de Duelo", 3, 18, { agilidade: 1 }, "Pequeno e rápido."),
  D("casco_tartaruga", "escudo", 1, 12, "Escudo de Casco de Tartaruga", 5, 42, { agilidade: -1 }, "Pesado, mas aguenta muito."),
  D("pelta_amazonas", "escudo", 2, 34, "Pelta das Amazonas", 5, 32, { forca: 2 }, "Meia-lua usada para golpear com a borda."),
  D("escudo_torre", "escudo", 2, 48, "Escudo Torre de Ájax", 10, 70, { agilidade: -3 }, "Uma muralha de sete couros."),
  D("escudo_aquiles", "escudo", 3, 185, "Escudo de Aquiles", 11, 95, { carisma: 3, forca: 1 }, "Forjado com o céu e a terra inteiros gravados."),
);

PERCY_CATALOG.push(...SPECIAL_ITEMS);

// reajuste geral dos preços em dracmas: comum +25%, raro +30%, lendário +35%, especial +25%
const PRICE_MULT = { 1: 1.25, 2: 1.3, 3: 1.35, 4: 1.25 };
PERCY_CATALOG.forEach((c) => { if (c.price > 0) c.price = Math.round(c.price * (PRICE_MULT[c.tier] || 1)); });

export const PERCY_BY_KEY = Object.fromEntries(PERCY_CATALOG.map((c) => [c.key, c]));
const iid = () => `i_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const clone = (o) => JSON.parse(JSON.stringify(o));

// ───────────── itens de reparo (todos mais fracos que o Kit de Hefesto) ─────────────
const R = (key, tier, price, name, fix, desc, uses) => ({ key, group: "equipamento", category: "equipamento", tier, price, name, fix, desc, ...(uses ? { uses } : {}) });
PERCY_CATALOG.push(
  R("pedra_amolar", 1, 6, "Pedra de Amolar Espartana", { on: "atk", amount: 6 }, "Devolve 6 de durabilidade a uma arma que ainda não quebrou. Uso único."),
  R("rebites_couro", 1, 7, "Rebites e Tiras de Couro", { on: "def", amount: 10 }, "Devolve 10 de durabilidade a uma armadura ou escudo que ainda não quebrou. Uso único."),
  R("graxa_forja", 1, 9, "Graxa do Chalé Nove", { on: "wear", temper: 4 }, "Os próximos 4 usos de uma arma ou objeto mágico não gastam durabilidade. Não conserta nem acumula. Uso único."),
  R("solda_celestial", 2, 18, "Solda de Bronze Celestial", { on: "any", amount: 9, broken: true }, "Devolve 9 de durabilidade a qualquer peça, até quebrada. Uso único."),
  R("martelo_bolso", 2, 24, "Martelo de Ciclope de Bolso", { on: "any", amount: 7 }, "Devolve 7 de durabilidade a qualquer peça que ainda não quebrou. 3 usos.", 3),
);
for (const c of PERCY_CATALOG) PERCY_BY_KEY[c.key] = c;
// segundo reajuste: +15% em todo o catálogo (inclusive reparos), subindo pelo menos 1 dracma
for (const c of PERCY_CATALOG) if (c.price > 0) c.price = Math.max(c.price + 1, Math.round(c.price * 1.15));
// balanceamento pela utilidade: cura, antídoto, controle, efeito em grupo e uso repetível valem mais
const PRICE_BY_USE = { atadura: 10, unguento_ninfas: 18, kit_socorros: 30, ambrosia: 55, nectar: 48, bolo_hestia: 22, infusao_louro: 48, uvas_olimpo: 70, po_sono: 60, fogo_grego: 75, bomba_fumaca: 26, rede_arremesso: 18, repelente_monstros: 24, vinho_dionisio: 30, corda_seda: 22, pergaminho_mapa: 75, colar_contas: 55, ferramentas_hefesto: 60, mochila_acampamento: 25, bolsa_viagem: 75, pedra_amolar: 12, rebites_couro: 12, graxa_forja: 18, solda_celestial: 30, martelo_bolso: 42, funda: 8, espada_treino: 10, lanca_treino: 12, clava_bronze: 16, porrete_oliveira: 20, cestus: 16, azagaias: 18, arco_caca: 22, facas_bronze: 20, sarissa: 26, adaga_bc: 28, xifos: 38, arco_composto: 44, kopis: 52, dory: 54, espada_longa_bc: 68, labrys: 74, foice_ceifeira: 52, chakram: 52, chicote_bc: 50, besta_bronze: 66, tridente_guerra: 80, marreta_forjas: 78, arco_minotauro: 70, arco_cacadoras: 85, couro_fervido: 14, escudo_madeira: 12, broquel: 18, colete_kevlar: 24, linotorax: 26, casco_tartaruga: 30, aspis_bronze: 40, peitoral_bronze: 48, vestes_oraculo: 65, manto_sombras: 75, pelta_amazonas: 68, escudo_espelhado: 65, escudo_bc: 78, couro_erimanto: 72, hoplita_completa: 90, escudo_torre: 95, lanterna_hefesto: 60, frasco_lete: 60, roma_persefone: 75, dentes_drakon: 65, multivitaminas_hermes: 75, contas_energia: 55 };
for (const [key, price] of Object.entries(PRICE_BY_USE)) PERCY_BY_KEY[key].price = price;
export const fixTargets = (items, fix) => (items || []).filter((it) => {
  if (!fix.broken && isBrokenPiece(it)) return false;
  if (fix.on === "wear") return wears(it) && (it.wear || 0) >= 0;
  if (fix.on === "atk") return !!it.atk && repairable(it);
  if (fix.on === "def") return !!it.def && repairable(it);
  return repairable(it);
});
export function spendFixItem(items, id){
  return (items || []).flatMap((i) => {
    if (i.id !== id) return [i];
    const left = (i.uses ?? 1) - 1;
    if (left > 0 && (i.quantity || 1) === 1) return [{ ...i, uses: left }];
    return i.quantity > 1 ? [{ ...i, quantity: i.quantity - 1 }] : [];
  });
}
export function applyFix(items, itemId, fix){
  const target = fixTargets(items, fix).find((i) => i.id === itemId);
  if (!target) return { error: "essa peça não pode receber este item" };
  if (fix.temper) return { items: items.map((i) => i.id === itemId ? { ...i, wear: -fix.temper, tempered: i.wear || 0 } : i), name: target.name };
  return applyRepair(items, itemId, fix.amount);
}

// ───────────── desgaste das armas e objetos mágicos permanentes ─────────────
// "wear" = desgaste acumulado (ausente = novo; negativo = têmpera, usos que não gastam)
export const DUR_BY_TIER = { 1: 15, 2: 25, 3: 40 };
export const wears = (it) => !!(it && !it.def && (it.atk || (it.mg && !it.mg.consume && !it.mg.repair && (it.mg.recharge || it.mg.charges == null))));
export const durMax = (it) => DUR_BY_TIER[it.tier || PERCY_BY_KEY[it.key]?.tier || 2] || 25;
export const durLeft = (it) => Math.max(0, durMax(it) - Math.max(0, (it.wear < 0 ? it.tempered : it.wear) || 0));
export const isWorn = (it) => wears(it) && durLeft(it) <= 0;
export const addWear = (it, natural1 = false) => {
  if (!wears(it)) return it;
  // engraxado: gasta a têmpera e, quando ela acaba, volta ao desgaste que tinha antes
  if ((it.wear || 0) < 0) { const w = it.wear + 1; return { ...it, wear: w < 0 ? w : (it.tempered || 0), ...(w < 0 ? {} : { tempered: 0 }) }; }
  return { ...it, wear: Math.min(durMax(it), (it.wear || 0) + (natural1 ? 3 : 1)) };
};

// Hermes compra por metade do preço original do catálogo (itens sem preço, como itens de missão ou personalizados, não são comprados)
export function sellValue(it){
  const c = PERCY_BY_KEY[it && it.key];
  if (!c || !(c.price > 0) || it.broken || it.def?.broken) return 0;
  // o que está gasto vale menos: cargas e durabilidade que restam
  let left = 1;
  if (it.mg && it.mg.charges != null) left *= it.mg.charges / (it.mg.chargesMax || c.mg?.chargesMax || 1);
  if (it.def && it.def.hpMax) left *= it.def.hp / it.def.hpMax;
  if (wears(it)) left *= durLeft(it) / durMax(it);
  if (c.uses) left *= (it.uses ?? c.uses) / c.uses;
  return left > 0 ? Math.max(1, Math.floor((c.price / 2) * Math.min(1, left))) : 0;
}

export function percyItemInfo(key){
  const c = PERCY_BY_KEY[key];
  return c ? { name: c.name, desc: c.desc, category: c.category, tier: c.tier, price: c.price } : { name: "", desc: "", category: "equipamento", tier: 1, price: 0 };
}

// cria o item de inventário já configurado a partir do catálogo
export function buildPercyItem(key, quantity = 1){
  const c = PERCY_BY_KEY[key];
  if (!c) return null;
  const it = { id: iid(), key: c.key, name: c.name, description: c.desc, category: c.category, quantity };
  if (c.upgrade) it.upgrade = { ...c.upgrade };
  if (c.fix) it.fix = { ...c.fix };
  if (c.uses) it.uses = c.uses;
  if (c.atk) it.atk = { ...c.atk };
  if (c.def) it.def = { absorb: c.def.absorb, hp: c.def.hp, hpMax: c.def.hp, equipped: false, broken: false, ...(c.def.m ? { m: { ...c.def.m } } : {}) };
  if (c.mg) it.mg = clone(c.mg);
  if (c.healPct) it.healPct = c.healPct;
  if (c.cure) it.cure = { ...c.cure };
  if (c.energyMax) it.energyMax = c.energyMax;
  if (c.unique) it.unique = true;
  if (c.noSlot) it.noSlot = true;
  if (c.capBonus) it.capBonus = c.capBonus;
  if (c.tier) it.tier = c.tier;
  return it;
}

// só empilha itens iguais e "intactos" (sem arma, defesa nem cargas que variam)
const stackable = (it) => !it.atk && !it.def && !(it.mg && it.mg.charges != null) && !it.wear && !it.uses;
export function addPercyItem(items, newItem){
  const list = [...(items || [])];
  const i = newItem.key && stackable(newItem) ? list.findIndex((x) => x.key === newItem.key && stackable(x)) : -1;
  if (i >= 0) list[i] = { ...list[i], quantity: (Number(list[i].quantity) || 0) + newItem.quantity };
  else if (!stackable(newItem) && newItem.quantity > 1) {
    for (let n = 0; n < newItem.quantity; n++) list.push({ ...clone(newItem), id: n ? iid() : newItem.id, quantity: 1 });
  }
  else list.push(newItem);
  return list;
}

// <optgroup>s para o seletor de "item pronto"
export function percyPresetOptions(){
  return PERCY_GROUPS.map((g) => {
    const rows = PERCY_CATALOG.filter((c) => c.group === g.id).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name, "pt-BR"));
    return rows.length ? `<optgroup label="${g.label}">${rows.map((c) => `<option value="pj:${c.key}">${TIER_ICON[c.tier]} ${c.name}</option>`).join("")}</optgroup>` : "";
  }).join("");
}

// "O que faz": os efeitos de um item em linhas curtas, para a loja
export function itemEffects(it){
  const out = [], uses = (n) => `${n} ${n > 1 ? "usos" : "uso"}, depois quebra`;
  const attr = { forca: "Força", agilidade: "Agilidade", intelecto: "Intelecto", carisma: "Carisma" };
  if (it.atk) {
    const far = it.atk.range === "ranged";
    out.push(`Arma: ${it.atk.dmg}${far ? "" : " + Força"} de dano, teste de ${attr[it.atk.attr] || it.atk.attr}, ${far ? "à distância" : "corpo a corpo"}`);
    out.push(`20 natural: dano ×${far ? 3 : 2}`);
    if (it.atk.bleed) out.push(`${it.atk.bleed}% de chance de sangramento em semideuses (+15% no 20 natural)`);
    if (it.atk.ammo != null) out.push(`${it.atk.ammo} munições: cada ataque gasta 1 e o narrador repõe`);
  }
  if (it.def) out.push(`Equipado: reduz ${it.def.absorb} de dano por golpe (durabilidade ${it.def.hp})`);
  if (it.def?.m) out.push(`Equipado: ${Object.entries(it.def.m).map(([k, n]) => `${n > 0 ? "+" : ""}${n} ${({ ...attr, vigor: "Vigor" })[k] || k}`).join(", ")}`);
  if (it.fix) out.push(it.desc || PERCY_BY_KEY[it.key]?.desc);
  if (it.healPct) out.push(`Cura ${it.healPct}% de dano e estanca sangramento (1 uso)`, "Pode ser usada em você ou num aliado");
  if (it.mg) {
    out.push(it.mg.text.charAt(0).toUpperCase() + it.mg.text.slice(1));
    if (it.mg.attr && (it.mg.foe || it.mg.dmg)) out.push(`Seu teste de ${attr[it.mg.attr]} contra a defesa de Agilidade do alvo`);
    const fire = (it.mg.foe || []).find((e) => e.burn);
    if (fire) out.push(`Chamas por ${fire.min} min: dano crescente a cada ${fire.burn.every} s (o alvo pode tentar apagar uma vez)`);
    if (it.mg.allies && it.mg.energy) out.push(`Divide entre até ${it.mg.allies} semideuses`);
    out.push(it.mg.consume ? "Consumível: 1 uso" : it.mg.recharge ? `${it.mg.charges} usos, recarregam em 5 h` : it.mg.charges != null ? uses(it.mg.charges) : "Uso repetível");
    if (!it.mg.consume && !it.mg.free) out.push(`Gasta ${({ 1: 10, 2: 20, 3: 30 })[it.tier]} de Energia Divina por uso`);
  }
  if (it.upgrade) out.push(upgradeText(it.upgrade), "Consumível: 1 uso, sobe o nível da ficha");
  if (it.capBonus) out.push(`Vestida: +${it.capBonus} de capacidade de carga e não ocupa espaço`);
  if (it.energyMax && !it.passive) out.push(`+${it.energyMax} de Energia Divina máxima enquanto estiver no inventário`);
  if (it.passive) out.push(it.passive);
  if (it.mg && it.mg.repair) out.push("Conserta armas, objetos mágicos, armaduras e escudos: 1d6 + 4 + 2×Intelecto (1 uso; 2 se estiver quebrado)");
  return out.length ? out : ["Sem bônus na ficha: uso narrativo, o narrador decide o efeito"];
}

// ───────────── itens narrativos que ganharam função ─────────────
// Fichas com cópias antigas desses itens recebem a função nova (ou a versão atualizada), mantendo quantidade, id e cargas restantes.
const NARRATIVE_KEYS = ["roma_persefone", "flauta_pa", "colar_harmonia", "tirso_dionisio", "vinho_dionisio", "corda_seda", "colar_contas", "ferramentas_hefesto", "pergaminho_mapa", "velo_ouro", "multivitaminas_hermes", "perola_protecao", "varinha_circe", "fio_ariadne", "lanterna_hefesto", "bone_invisibilidade", "caduceu", "cinto_hipolita", "elmo_trevas"];
// mudanças fora do "mg": cura com efeito extra, tipo de dano, espaço e energia
const PATCH_KEYS = ["espada_caneta", "escudo_pulso", "lanca_eletrica", "arco_apolo", "colar_contas", "atadura", "unguento_ninfas", "kit_socorros", "ambrosia", "nectar", "elixir_asclepio", "lagrima_fenix", "lamina_estigia", "pele_leao", "egide", "coroa_olimpo"];
function patchItem(it){
  const c = it && PATCH_KEYS.includes(it.key) ? PERCY_BY_KEY[it.key] : null;
  if (!c) return it;
  const next = { ...it };
  if (c.noSlot) next.noSlot = true;
  if (c.energyMax) next.energyMax = c.energyMax;
  if (c.cure) next.cure = { ...c.cure };
  if (c.atk && c.atk.dt && it.atk) next.atk = { ...it.atk, dt: c.atk.dt };
  // lendários: cópias antigas recebem os novos números (sem perder munição, reforjas ou desgaste)
  if (c.tier === 3 && c.healPct) next.healPct = c.healPct;
  if (c.tier === 3 && c.atk && it.atk) {
    const oldDmg = { espada_caneta: "3d10", lamina_estigia: "4d8", lanca_eletrica: "4d8", arco_apolo: "4d8" }[it.key];
    const atk = { ...it.atk, ...c.atk, dmg: it.atk.dmg === oldDmg ? c.atk.dmg : it.atk.dmg };
    if (c.atk.ammoMax) {
      atk.ammoMax = Math.max(c.atk.ammoMax, it.atk.ammoMax || 0);
      atk.ammo = (it.atk.ammo ?? atk.ammoMax) + atk.ammoMax - (it.atk.ammoMax ?? atk.ammoMax);
    }
    next.atk = atk;
  }
  if (c.tier === 3 && c.def && it.def && it.def.hpMax < c.def.hp) {
    const hp = it.def.broken ? 0 : it.def.hp + c.def.hp - it.def.hpMax;
    next.def = { ...it.def, absorb: Math.max(it.def.absorb, c.def.absorb), hp, hpMax: c.def.hp };
  }
  if (c.tier === 3 && c.name) next.name = it.key === "arco_apolo" ? c.name : it.name;
  next.description = c.desc;
  return sameJson(next, it) ? it : next;
}
// compara ignorando a ordem das chaves: o Firestore devolve os mapas em outra ordem
const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys)
  : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v;
const sameJson = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
export function migrateNarrativeItems(items){
  let changed = false;
  const out = (items || []).map((orig) => {
    const it = patchItem(orig);
    if (it !== orig) changed = true;
    if (!it || !NARRATIVE_KEYS.includes(it.key)) return it;
    const c = PERCY_BY_KEY[it.key];
    if (!c || !c.mg) return it;
    if (!it.mg) { changed = true; return { ...it, mg: clone(c.mg), description: c.desc }; }
    // cópia que já tem "mg": atualiza texto e efeitos do catálogo sem mexer nas cargas gastas
    const fresh = clone(c.mg);
    if (fresh.charges != null) {
      const max = fresh.chargesMax ?? fresh.charges;
      const left = it.mg.charges != null ? Math.max(0, Math.min(max, it.mg.charges)) : max;
      fresh.charges = left; fresh.chargesMax = max;
      if (fresh.recharge && left < max) {
        if (!it.mg.usedAt || Date.now() - it.mg.usedAt >= fresh.recharge * 60000) fresh.charges = max;
        else fresh.usedAt = it.mg.usedAt;
      }
    }
    const next = { ...it, mg: fresh };
    if (it.key === "roma_persefone") next.name = c.name;
    if (fresh.charges === 0 && !next.broken) next.broken = true;
    if (fresh.charges > 0 && next.broken && !isWorn(next)) delete next.broken;
    if (it.description !== c.desc) next.description = c.desc;
    if (sameJson(next, it)) return it;
    changed = true;
    return next;
  });
  return changed ? out : null;
}

// ───────────── antídotos contra veneno ─────────────
export const isAntidote = (it) => {
  const c = PERCY_BY_KEY[it && it.key];
  return !!c && !!(c.cure?.antidote || c.cure?.cleanse === "tudo" || c.mg?.cleanse === "tudo");
};
export const ANTIDOTE_NAMES = () => PERCY_CATALOG.filter(isAntidote).map((c) => c.name);

// ───────────── Kit de Ferramentas de Hefesto ─────────────
export const KIT_KEY = "ferramentas_hefesto";
export const kitUsable = (it) => !!(it && it.key === KIT_KEY && !it.broken && it.mg && (it.mg.charges == null || it.mg.charges > 0));
export const findKit = (items) => (items || []).find(kitUsable) || null;
// peças que o kit pode consertar: armadura ou escudo com durabilidade faltando (ou quebrado)
export const repairable = (it) => !!(it && ((it.def && (it.def.broken || (it.def.hp || 0) < (it.def.hpMax || 0))) || (wears(it) && durLeft(it) < durMax(it))));
export const isBrokenPiece = (it) => !!(it && (it.def?.broken || isWorn(it)));
export const repairCost = (it) => isBrokenPiece(it) ? 2 : 1;

// rola o conserto: 1d6 + 2 + 2×Intelecto (mínimo 3). Devolve o detalhe para o painel de resultado.
export function kitRepairRoll(intelecto = 0, rng = Math.random, kit = null, forge = false){
  const cfg = (kit && kit.mg && kit.mg.repair) || { flat: 4, perInt: 2, min: 3 };
  const die = 1 + Math.floor(rng() * 6);
  const int = Math.max(0, Number(intelecto) || 0);
  const raw = die + (cfg.flat ?? 2) + (cfg.perInt ?? 2) * int;
  const restored = Math.max(cfg.min ?? 3, raw);
  return { die, flat: cfg.flat ?? 2, intelecto: int, perInt: cfg.perInt ?? 2, restored, raw, minApplied: restored !== raw, masterwork: die >= (forge ? 5 : 6) };
}

// gasta 1 uso do kit (e marca como esgotado quando zera, como os demais objetos com cargas)
export function spendKitCharge(items){
  const list = migrateNarrativeItems(items) || items || [];
  const kit = findKit(list);
  if (!kit) return { error: "o kit de ferramentas está esgotado" };
  const left = kit.mg.charges != null ? Math.max(0, kit.mg.charges - 1) : null;
  const spare = left === 0 && kit.quantity > 1;
  const next = list.map((i) => i.id !== kit.id ? i : spare ? { ...i, quantity: i.quantity - 1, mg: { ...i.mg, charges: i.mg.chargesMax ?? kit.mg.charges } }
    : { ...i, mg: { ...i.mg, charges: left != null ? left : i.mg.charges }, ...(left === 0 ? { broken: true } : {}) });
  return { items: next, left, max: kit.mg.chargesMax ?? kit.mg.charges, kitId: kit.id };
}
// devolve 1 uso (quando o conserto não pôde ser aplicado depois de gasto)
export function refundKitCharge(items, kitId){
  return (items || []).map((i) => {
    if (i.id !== kitId || !i.mg || i.mg.charges == null) return i;
    const { broken, ...rest } = i;
    return { ...rest, mg: { ...i.mg, charges: Math.min(i.mg.chargesMax ?? i.mg.charges + 1, i.mg.charges + 1) } };
  });
}
// aplica os pontos de durabilidade numa peça
export function applyRepair(items, itemId, restored, masterwork = false){
  const target = (items || []).find((i) => i.id === itemId);
  if (!target || !repairable(target)) return { error: "nada para consertar" };
  if (masterwork) restored = 9999;
  if (!target.def) {
    const max = durMax(target), before = durLeft(target), hp = Math.min(max, before + restored);
    // obra-prima tempera a peça: os 3 próximos usos não gastam
    const next = items.map((i) => i.id === itemId ? { ...i, wear: masterwork ? -3 : max - hp, tempered: 0 } : i);
    return { items: next, name: target.name, before, hp, hpMax: max, gained: hp - before, wasBroken: before <= 0 };
  }
  const before = target.def.hp || 0, hpMax = target.def.hpMax || before;
  const hp = Math.min(hpMax, before + restored);
  const next = items.map((i) => i.id === itemId ? { ...i, def: { ...i.def, hp, broken: false } } : i);
  return { items: next, name: target.name, before, hp, hpMax, gained: hp - before, wasBroken: !!target.def.broken };
}

// Versão de uma ficha só (mantida): conserta uma peça de quem tem o kit.
export function kitRepair(items, itemId, intelecto = 0, rng = Math.random){
  const spent = spendKitCharge(items);
  if (spent.error) return { error: spent.error };
  const kit = findKit(migrateNarrativeItems(items) || items);
  const roll = kitRepairRoll(intelecto, rng, kit);
  const done = applyRepair(spent.items, itemId, roll.restored);
  if (done.error) return { error: done.error };
  return { items: done.items, restored: done.gained, hp: done.hp, hpMax: done.hpMax, name: done.name, kitLeft: spent.left, roll };
}
