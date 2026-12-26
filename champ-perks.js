// Utilidade própria de cada poder e item nos campeonatos: "chave contexto efeito valor"
const RAW = `
descarga atk d 1|correntes guard b 4|pressao def b 4|mares heal h 1|maos grab r 1|manto adv t 1|grilhoes guard d 1|veu def s 1
raizes trap p 12|essencia help h 1|furia atk b 5|resist_g atk s 1|flecha p0 b 5|asclepio heal b 6|refracao p0 r 1|passagem back z 1
metamorfose_f p2 d 1|encantamento help a 3|punhos p2 b 4|magnetismo grab s 1|encanto p2 s 1|coracao atk r 1|velocidade adv z 1|maos_lig grab b 5
delirio guard r 1|vinhas trap s 1|analise c1 c 1|arsenal p2 r 1|sonolencia p2 h 1|ilusao_s def r 1|metamorfose_o p1 r 1|arquitetura c2 x 1
espada_treino p2 p 3|lanca_treino guard p 4|xifos atk b 2|espada_longa_bc p2 b 3|adaga_bc atk p 5|kopis atk b 3|dory guard b 2|labrys atk b 4
clava_bronze guard b 3|cestus p2 b 2|tridente_guerra def b 3|espada_caneta p2 b 5|lamina_estigia atk h 1|arco_composto p0 b 4|arco_caca p0 b 3|besta_bronze p0 p 6
azagaias p0 b 2|facas_bronze p0 p 3|funda p1 p 3|colete_kevlar def b 2|couro_fervido adv p 3|peitoral_bronze guard s 1|hoplita_completa def p 6|couraca_bc guard h 1
escamas_drakon p2 b 1|pele_leao back s 1|escudo_madeira help s 1|aspis_bronze def p 4|escudo_bc guard p 6|escudo_pulso adv s 1|escudo_espelhado def b 5|egide def b 6
atadura adv h 1|kit_socorros heal b 3|ambrosia back h 1|nectar guard p 8|elixir_asclepio heal p 12|lagrima_fenix trap h 1|fogo_grego atk p 10|bomba_fumaca back p 6
po_sono trap p 8|vinho_dionisio help p 8|sandalias_aladas p1 b 5|bone_invisibilidade grab t 1|fio_ariadne c2 k 1|velo_ouro heal h 2|cornucopia c2 q 2|lira_curativa help h 2
odre_ventos p1 b 3|caduceu heal r 1|varinha_circe p2 p 12|tirso_dionisio c0 p 8|flauta_pa c0 p 12|perola_protecao heal s 1|amuleto_hecate c1 r 1|colar_harmonia help a 2
cinto_hipolita grab p 15|lanterna_hefesto c1 b 4|mochila_acampamento c2 q 1|bolsa_viagem c1 p 8|corda_seda c2 b 4|colar_contas c0 p 5|ferramentas_hefesto c2 b 3|pergaminho_mapa c1 b 6
bolo_hestia help p 5|infusao_louro c0 p 10|uvas_olimpo grab h 1|chama_hestia p1 p 12|contas_energia p1 b 4|anel_oraculo c1 p 12|coroa_olimpo c0 p 15
unguento_ninfas heal b 2|rede_arremesso trap p 6|repelente_monstros guard b 2|chicote_bc grab b 3|arco_cacadoras p0 b 5
couro_erimanto guard s 1|multivitaminas_hermes p1 b 4|lanca_eletrica p2 p 8|arco_apolo p0 p 12|elmo_trevas grab t 1`;
export const PERKS = Object.fromEntries(RAW.trim().split(/[|\n]/).map((l) => { const [k, ctx, fx, n] = l.split(" "); return [k, { ctx, fx, n: +n }]; }));
const WHERE = { adv: "Ao avançar", back: "Ao recuar", atk: "Ao atacar", guard: "Ao proteger a zona", grab: "Ao pegar ou devolver a bandeira", trap: "Ao armar armadilha", heal: "Ao cuidar de um aliado", help: "Ao apoiar um aliado", def: "Ao se defender (bandeira ou duelo)", p0: "No Tiro ao Alvo", p1: "Nos Obstáculos", p2: "No Duelo", c0: "No Enigma", c1: "No Artefato", c2: "Na Travessia" };
const WHAT = { b: (n) => `+${n} no teste`, p: (n) => `+${n} pontos`, r: () => "rola dois d20 e fica com o maior", s: () => "ignora o primeiro dano da rodada", h: (n) => `recupera ${n} de fôlego`, d: () => "o acerto tira 1 de fôlego a mais", z: () => "anda 2 zonas", t: () => "não dispara armadilhas", a: (n) => `o apoio dá +${n} extra`, c: () => "recebe uma pista garantida", x: () => "um sucesso vale 2 passos", k: () => "o material não quebra", q: (n) => `repõe ${n} do material escolhido` };
export const perkText = (key) => { const k = PERKS[key]; return k ? `${WHERE[k.ctx]}: ${WHAT[k.fx](k.n)}${k.ctx === "c0" ? " se acertar" : ""}.` : ""; };
