// ============================================================================
// Mapa EMOJI -> ÍCONE (fonte da verdade). Cada entrada: [ícone, tom, rótulo].
//   ícone  = nome de um ícone Lucide (https://lucide.dev, licença ISC) ou de um dos ícones
//            próprios definidos em CUSTOM abaixo.
//   tom    = cor semântica opcional (bad, good, warn, info, gold, magic, accent, red, orange, yellow, green, blue, purple)
//   rótulo = nome em português (leitores de tela)
// Para adicionar um emoji: acrescente a linha aqui e rode:  node tools/build-icons.mjs
// ============================================================================

export const MAP = {
  // ---- estados e status ----
  "🌀": ["tornado", "magic", "sanidade"], "⚠": ["triangle-alert", "warn", "atenção"], "🩸": ["droplets", "bad", "sangue"],
  "💧": ["droplet", "info", "água"], "🍗": ["drumstick", null, "comida"], "☠": ["skull", "bad", "morte"], "💀": ["skull", "bad", "caveira"],
  "🦠": ["biohazard", "warn", "infecção"], "☣": ["biohazard", "warn", "contaminação"], "💉": ["syringe", "good", "cura"],
  "🩹": ["bandage", "good", "atadura"], "❤": ["heart", "bad", "vida"], "💚": ["heart", "good", "cura"], "💗": ["heart", "bad", "coração"], "💖": ["heart", "bad", "coração"],
  "🫀": ["heart-pulse", "bad", "coração"], "🤢": ["frown", "warn", "passando mal"], "😵": ["meh", "warn", "desorientado"], "😋": ["smile", "good", "delicioso"], "😮‍💨": ["wind", null, "sem ar"],
  "💤": ["moon", "info", "dormindo"], "🧠": ["brain", null, "intelecto"], "💪": ["biceps-flexed", null, "força"], "👁": ["eye", null, "ver"], "👀": ["eye", null, "olhar"], "🙈": ["eye-off", null, "oculto"],
  "🔴": ["dot", "red", "vermelho"], "🟠": ["dot", "orange", "laranja"], "🟡": ["dot", "yellow", "amarelo"], "🟢": ["dot", "green", "verde"], "🔵": ["dot", "blue", "azul"], "🟣": ["dot", "purple", "roxo"], "●": ["dot", null, "ponto"],
  "✅": ["circle-check", "good", "certo"], "✔": ["check", "good", "certo"], "⛔": ["octagon-x", "bad", "proibido"], "🚫": ["ban", "bad", "bloqueado"], "❓": ["circle-help", null, "ajuda"],
  "⏳": ["hourglass", null, "tempo"], "⏱": ["timer", null, "cronômetro"], "🔔": ["bell", null, "aviso"], "🔕": ["bell-off", null, "mudo"], "🚨": ["siren", "bad", "alerta"],
  // ---- ações e interface ----
  "✕": ["x", null, "fechar"], "✖": ["x", null, "fechar"], "✎": ["pencil", null, "editar"], "📝": ["notebook-pen", null, "anotação"], "🗑": ["trash-2", null, "excluir"], "🧹": ["brush", null, "limpar"],
  "→": ["arrow-right", null, "seta"], "←": ["arrow-left", null, "voltar"], "↑": ["arrow-up", null, "subir"], "↓": ["arrow-down", null, "descer"], "↔": ["arrow-left-right", null, "trocar"], "✓": ["check", "good", "certo"], "✗": ["x", "bad", "errado"], "•": ["dot", null, "ponto"], "↗": ["arrow-up-right", null, "enviar"], "↺": ["rotate-ccw", null, "repor"], "🔁": ["repeat", null, "repetir"], "▾": ["chevron-down", null, "abrir"], "▲": ["chevron-up", null, "recolher"], "▸": ["chevron-right", null, "próximo"],
  "⌂": ["house", null, "início"], "⛶": ["maximize", null, "tela cheia"], "🔍": ["search", null, "buscar"], "⚙": ["settings", null, "configurações"], "🎛": ["sliders-horizontal", null, "controles"], "🎨": ["palette", null, "tema"],
  "🔊": ["volume-2", null, "som"], "🔇": ["volume-x", null, "mudo"], "👆": ["pointer", null, "toque"], "📜": ["scroll-text", null, "histórico"], "📖": ["book-open", null, "livro"], "🎬": ["clapperboard", null, "cena"],
  "🎙": ["mic", null, "narrador"], "👥": ["users", null, "tributos"], "📍": ["map-pin", null, "local"], "🧭": ["compass", null, "região"], "🗺": ["map", null, "mapa"], "🛤": ["route", null, "rota"], "🎯": ["target", null, "alvo"],
  "★": ["star", "gold", "destaque"], "✨": ["sparkles", "gold", "bônus"], "✦": ["sparkle", "gold", "brilho"], "✧": ["sparkle", "gold", "brilho"], "🕵": ["scan-eye", null, "escondido"], "🔸": ["diamond", "orange", "uso"],
  // ---- itens, armas e equipamentos ----
  "🗡": ["sword", null, "arma"], "⚔": ["swords", null, "ataque"], "🔪": ["sword", null, "faca"], "🏹": ["bow-arrow", null, "arco"], "🔱": ["trident", null, "tridente"], "🪓": ["axe", null, "machado"], "🔨": ["hammer", null, "martelo"],
  "🛡": ["shield", null, "escudo"], "🔰": ["shield-check", null, "escudo equipado"], "🎲": ["dices", null, "dado"], "✊": ["hand-fist", null, "corpo a corpo"], "👊": ["hand-fist", null, "soco"], "💣": ["bomb", "bad", "bomba"], "💥": ["sparkle", "warn", "explosão"],
  "📦": ["package", null, "item"], "🎒": ["backpack", null, "mochila"], "🎁": ["gift", "gold", "presente"], "🪂": ["parachute", "gold", "paraquedas"], "🏺": ["cornucopia", "gold", "Cornucópia"],
  "🔦": ["flashlight", null, "lanterna"], "🧥": ["shirt", null, "capa"], "🧣": ["shirt", null, "cobertor"], "⛺": ["tent", null, "abrigo"], "🪢": ["link-2", null, "corda"], "🔧": ["wrench", null, "durabilidade"], "🧴": ["spray-can", null, "antisséptico"],
  "🧪": ["flask-conical", "magic", "poção"], "🖤": ["flask-conical", "magic", "erva preta"], "🪙": ["coins", "gold", "moeda"], "🧵": ["spool", null, "tecido"], "🪖": ["hard-hat", null, "capacete"], "🔌": ["plug", null, "tecnologia"],
  "🎣": ["fish", null, "pesca"], "🍳": ["cooking-pot", null, "cozinhar"], "🔥": ["flame", "warn", "fogo"], "🕯": ["flame", "gold", "vela"], "⚡": ["zap", "gold", "energia"], "🏢": ["building", null, "prédio"],
  // ---- comida e bebida ----
  "🍽": ["utensils", null, "banquete"], "🥤": ["cup-soda", null, "bebida"], "🥂": ["wine", "gold", "bebidas"], "🍷": ["wine", null, "vinho"], "🧃": ["cup-soda", null, "suco"], "🍵": ["coffee", null, "chá"], "☕": ["coffee", null, "chocolate quente"],
  "🫗": ["glass-water", "info", "água"], "🍯": ["cookie", null, "néctar"], "🍖": ["beef", null, "carne"], "🥧": ["cookie", null, "torta"], "🍲": ["soup", null, "sopa"], "🥖": ["croissant", null, "pão"], "🍮": ["cake-slice", null, "pudim"],
  "🐟": ["fish", null, "peixe"], "🍓": ["cherry", null, "frutas"], "🦃": ["drumstick", null, "faisão"], "🍰": ["cake-slice", null, "bolo"], "🍇": ["grape", null, "uva"], "🫐": ["grape", null, "frutas"], "🍎": ["apple", null, "maçã"],
  "🌾": ["wheat", null, "grãos"], "🥀": ["flower", null, "murcho"],
  // ---- natureza, clima e terreno ----
  "🌿": ["leaf", "good", "erva"], "🍃": ["leaf", null, "folha"], "🌲": ["tree-pine", null, "floresta"], "🌳": ["tree-deciduous", null, "árvore"], "🪴": ["sprout", null, "planta"], "🍄": ["mushroom", null, "cogumelo"], "🌵": ["cactus", null, "cacto"],
  "🌺": ["flower", null, "flor"], "🪷": ["flower-2", null, "flor"], "🏜": ["sun", "warn", "deserto"], "⛰": ["mountain", null, "montanha"], "🏔": ["mountain-snow", null, "montanha nevada"], "🪨": ["mountain", null, "rocha"],
  "🌋": ["volcano", "warn", "vulcão"], "🏞": ["image", null, "paisagem"], "🌊": ["waves", "info", "água"], "🌧": ["cloud-rain", "info", "chuva"], "⛈": ["cloud-lightning", null, "tempestade"], "❄": ["snowflake", "info", "neve"], "🧊": ["snowflake", "info", "gelo"],
  "🌫": ["cloud-fog", null, "cinzas"], "☀": ["sun", "warn", "sol"], "🌤": ["sun", "warn", "sol"], "🌙": ["moon", null, "noite"], "🌑": ["moon", null, "noite"], "🌈": ["rainbow", null, "arco-íris"], "🏛": ["landmark", null, "ruínas"], "🏚": ["house", null, "ruínas"], "🧱": ["brick-wall", null, "muro"], "🪦": ["cross", null, "túmulo"],
  // ---- criaturas ----
  "👹": ["ghost", "bad", "ameaça"], "🐇": ["rabbit", null, "coelho"], "🐦": ["bird", null, "pássaro"], "🦅": ["bird", null, "ave"], "🦉": ["bird", null, "coruja"], "🦇": ["bird", null, "morcego"], "🪽": ["feather", null, "asa"],
  "🐕": ["dog", null, "cão"], "🐺": ["dog", null, "lobo"], "🐝": ["bug", null, "vespa"], "🐸": ["bug", null, "sapo"], "🐄": ["milk", null, "pecuária"], "🐂": ["beef", null, "touro"], "🐍": ["worm", null, "serpente"], "🦁": ["cat", null, "leão"], "🐉": ["flame", null, "dragão"],
  "🏃": ["footprints", null, "correr"], "🧎": ["person-standing", null, "no chão"], "🧍": ["person-standing", null, "em pé"], "🦯": ["slash", null, "bastão"], "🗣": ["message-circle", null, "voz"], "💎": ["gem", null, "luxo"], "⛏": ["pickaxe", null, "mineração"], "🚆": ["train-front", null, "transporte"],
  "⛓": ["link", null, "preso"],
};

// ícones próprios (desenhados em grade 24x24, traço, estilo Lucide)
export const CUSTOM = {
  parachute: '<path d="M3 11a9 9 0 0 1 18 0"/><path d="M3 11q1.5 2 3 0q1.5 2 3 0q1.5 2 3 0q1.5 2 3 0q1.5 2 3 0q1.5 2 3 0"/><path d="M6 11.2l5.5 7.8M12 11.5V19M18 11.2l-5.5 7.8"/><rect x="9.5" y="19" width="5" height="3.5" rx=".6"/>',
  cornucopia: '<path d="M3 20C4 12 9 6 17 5"/><path d="M3 20C10 20 17 17 20 11"/><path d="M17 5C19.5 6 21 8.5 20 11"/><circle cx="19.5" cy="3.6" r="1.7"/><circle cx="22" cy="7" r="1.4"/><circle cx="15.5" cy="9.2" r="1.6"/><path d="M9 14.5c1.2-.2 2.2.2 2.8 1"/>',
  volcano: '<path d="M2.5 21 9 9.5h6L21.5 21z"/><path d="M9 9.5c1.2-1.4 4.8-1.4 6 0"/><path d="M12 7V3.5M9.4 6.2 8 4M14.6 6.2 16 4"/><path d="M12 12.5v3M10.5 17.5v1.5"/>',
  cactus: '<path d="M10 21V6a2 2 0 0 1 4 0v15"/><path d="M10 13H8.5A2.5 2.5 0 0 1 6 10.5V8"/><path d="M14 16h1.5a2.5 2.5 0 0 0 2.5-2.5V11"/><path d="M6.5 21h11"/>',
  mushroom: '<path d="M3.5 12a8.5 7 0 0 1 17 0z"/><path d="M9.5 12v5.2a2.5 2.5 0 0 0 5 0V12"/><circle cx="8.5" cy="9" r=".7"/><circle cx="14" cy="7.8" r=".7"/><circle cx="16.5" cy="10" r=".7"/>',
  trident: '<path d="M12 21V6"/><path d="M6 4v3a6 6 0 0 0 12 0V4"/><path d="M12 3v3"/>',
  dot: '<circle cx="12" cy="12" r="5.5" fill="currentColor"/>',
};
