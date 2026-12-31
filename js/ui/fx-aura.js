// Auras visuais: cada efeito ganha cor, animação no card e um selo visível mesmo com a ficha recolhida.
import { powerOf, powerClass, paintPower, powerIcon, fillPower, kindAura } from "./fx-power.js";
// [tipo, ícone, nome, padrão no texto, só se o efeito for ruim]
const KINDS = [
  ["escudo","🛡️","protegido",/escudo|barreira|armadura/],
  ["fogo","🔥","em chamas",/chama|queim|fogo|incendi/,1],
  ["veneno","☠️","envenenado",/venen|toxic|acid|frutos da morte/,1],
  ["sangue","🩸","sangrando",/sangr|hemorrag/,1],
  ["gelo","❄️","congelando",/frio|gelo|congel|nevasc/,1],
  ["raio","⚡","eletrizado",/raio|choque|eletr|atordoa/,1],
  ["agua","💧","sufocando",/asfix|afog|molhad|umid|chuva|encharc|esfera|correnteza/,1],
  ["pedra","🪨","petrificado",/petrific|soterr/,1],
  ["preso","⛓️","preso",/enrol|preso|imobil|raiz|vinha|teia|algema|rede/,1],
  ["medo","😱","aterrorizado",/medo|assust|aterror|cacado/,1],
  ["sono","💤","inconsciente",/inconsci|dorm|sono|pesadel/,1],
  ["mente","💗","encantado",/encant|seduz|paix|enfeit|hipnot|confus/,1],
  ["caido","💫","derrubado",/derrub|desequil|caido/,1],
  ["maldito","💀","amaldiçoado",/maldi|espectr|remorso|suspensa/,1],
  ["perigo","💣","em perigo",/bomba/,1],
  ["cura","✚","regenerando",/regener|cura|vigor renov/],
];
const INFO = Object.fromEntries(KINDS.map(([k, i, n]) => [k, [i, n]]));
Object.assign(INFO, { imagem:["🪞","ilusões"], vulneravel:["💔","vulnerável"], insano:["🌀","insano"], infectado:["🦠","infectado"], bencao:["✦","fortalecido"], fraco:["▼","enfraquecido"] });
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function kindsOf(f){
  // veneno também usa "burn" (dano por tempo), mas não é fogo
  if (f.burn) return [f.burn.poison || /venen|toxic|acid/.test(norm(`${f.l} ${f.tag || ""}`)) ? "veneno" : "fogo"];
  if (f.decoy > 0) return ["imagem"];
  if (f.vuln > 1) return ["vulneravel"];
  const text = norm(`${f.l} ${f.tag || ""}`);
  const hit = KINDS.find(([k, , , re, onlyBad]) => re.test(text) && (!onlyBad || f.bad) && (k !== "escudo" && k !== "cura" || !f.bad));
  if (hit) return [hit[0]];
  if (f.absorb != null || f.dr != null) return ["escudo"];
  if (f.look && f.bad) return ["mente"];
  return [f.bad ? "fraco" : "bencao"];
}

// filetes: [posição %, largura px, comprimento px, duração s, atraso s]
const DRIPS = [[3,6,74,5.2,0],[11,3,38,4.1,1.7],[27,4,22,6,3.1],[52,3,16,5.5,.8],[71,4,28,4.6,2.4],[88,3,52,5.8,.3],[95,7,96,4.8,2]];
function bleed(box){
  DRIPS.forEach(([x, w, h, t, d]) => {
    const drip = document.createElement("i"), drop = document.createElement("b");
    drip.className = "drip"; drop.className = "drop";
    const vars = `--x:${x}%;--w:${w}px;--h:${h}px;--t:${t}s;--d:-${d}s`;
    drip.style.cssText = drop.style.cssText = vars;
    box.append(drip, drop);
  });
}

// bolhas: [posição %, tamanho px, duração s, atraso s, altura que sobe px]
const BUBBLES = [[4,14,3.6,0,90],[10,7,2.6,1.4,60],[19,10,4.2,2.3,70],[33,6,3,.6,40],[48,9,3.8,1.9,50],[63,5,2.8,.2,36],[77,11,4,2.8,74],[88,8,3.2,1.1,62],[94,15,4.6,3.3,110]];
// gosma escorrendo: [posição %, largura px, comprimento px, duração s, atraso s]
const OOZE = [[2,7,58,6.5,0],[14,4,24,7.5,2.6],[84,4,30,7,4.1],[96,6,70,6,1.8]];
function toxic(box){
  const add = (cls, vars) => { const i = document.createElement("i"); i.className = cls; i.style.cssText = vars; box.appendChild(i); };
  BUBBLES.forEach(([x, s, t, d, h]) => add("bubble", `--x:${x}%;--s:${s}px;--t:${t}s;--d:-${d}s;--h:${h}px`));
  OOZE.forEach(([x, w, h, t, d]) => add("ooze", `--x:${x}%;--w:${w}px;--h:${h}px;--t:${t}s;--d:-${d}s`));
}

export function applyAura(card, entity, state = {}, now = Date.now()){
  if (!card || !entity || state.dead) return;
  const found = new Map();
  const add = (k, label) => found.set(k, [...(found.get(k) || []), label]);
  if (state.bleeding) add("sangue", "sangrando");
  if (state.insane) add("insano", "sanidade em 100%");
  if (entity.infection) add("infectado", "infecção");
  (entity.fx || []).filter((f) => !(f.until && f.until <= now) && !(f.limit && f.limit <= now) && !String(f.tag || "").startsWith("hg_cooldown"))
    .forEach((f) => { const p = powerOf(f); if (p) add(`pw:${p}`, f.l); else kindsOf(f).forEach((k) => add(k, f.l)); });
  if (!found.size) return;
  // os genéricos ficam por último para não tomar o lugar das animações específicas
  const rank = (k) => (k === "sangue" ? -1 : k === "fraco" || k === "bencao" ? 1 : 0);
  const kinds = [...found.keys()].sort((a, b) => rank(a) - rank(b));
  const el = (cls) => { const d = document.createElement("div"); d.className = cls; return d; };
  const layer = el("aura-layer");
  layer.setAttribute("aria-hidden", "true");
  kinds.slice(0, 3).forEach((k) => {
    if (k.startsWith("pw:")){
      const p = k.slice(3), a = layer.appendChild(el(`aura pw pw-${powerClass(p)}`));
      paintPower(a, p); fillPower(a, p);
      return;
    }
    const g = kindAura(k);
    if (g){
      const a = layer.appendChild(el(`aura pw pw-${powerClass(g)} a-kind-${k}`));
      paintPower(a, g); fillPower(a, g);
      return;
    }
    const a = layer.appendChild(el(`aura a-${k}`));
    if (k === "sangue") bleed(a);
    if (k === "veneno") toxic(a);
  });
  const strip = el("aura-strip");
  kinds.forEach((k) => {
    const b = el(`aura-badge a-${k}`), n = found.get(k).length;
    const times = n > 1 ? ` ×${n}` : "";
    if (k.startsWith("pw:")){
      const p = k.slice(3);
      b.className = "aura-badge"; paintPower(b, p);
      b.innerHTML = powerIcon(p); b.append(p + times);
    } else b.textContent = `${INFO[k][0]} ${INFO[k][1]}${times}`;
    b.title = found.get(k).join("; ");
    strip.appendChild(b);
  });
  const main = kinds[0];
  card.classList.add("has-aura", `aura-main-${main.startsWith("pw:") ? "power" : main}`);
  if (card.firstElementChild) card.firstElementChild.after(strip); else card.appendChild(strip);
  card.appendChild(layer);
}
