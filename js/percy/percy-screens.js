// Telas cinematográficas: queda de um semideus e Fúria divina (uma por vez, em fila)
import { GOD_BY_ID } from "./olympus-data.js";
import { fxEnabled } from "./percy-fx.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const queue = []; let open = false, ac;

const link = document.createElement("link");
link.rel = "stylesheet"; link.href = "./css/percy-screens.css";
document.head.append(link);

// som sintetizado (respeita o botão de efeitos do jogador)
function tone(freq, at, dur, type = "sine", vol = .12, end = freq){
  if (!fxEnabled()) return;
  try {
    ac ||= new AudioContext(); ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  } catch {}
}

function particles(cv, color, storm){
  const x = cv.getContext("2d"), W = cv.width = innerWidth, H = cv.height = innerHeight, R = Math.random;
  const born = (p = {}) => Object.assign(p, { x: storm ? R() * W : W / 2 + (R() - .5) * Math.min(W, 760), y: H + R() * 40, r: 3 + R() * (storm ? 14 : 22), v: 1 + R() * (storm ? 5 : 2.4), l: 1, d: .004 + R() * .012 });
  const flames = Array.from({ length: 130 }, () => Object.assign(born(), { l: R() }));
  const stars = Array.from({ length: storm ? 0 : 90 }, () => [R() * W, R() * H * .65, R() * 6]);
  // raio ramificado
  const bolt = (bx, by, w) => { while (by < H * .9 && w > .6) { const nx = bx + (R() - .5) * 80, ny = by + 25 + R() * 45; x.lineWidth = w; x.beginPath(); x.moveTo(bx, by); x.lineTo(nx, ny); x.stroke(); if (R() < .13) bolt(nx, ny, w * .5); bx = nx; by = ny; w *= .95; } };
  let next = 400, strike = -999, sx = 0, seed;
  (function draw(t = 0){
    if (!cv.isConnected) return;
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, W, H);
    x.fillStyle = "#fff6d8";
    for (const [a, b, p] of stars) { x.globalAlpha = .25 + .5 * Math.abs(Math.sin(t / 900 + p)); x.fillRect(a, b, 2, 2); }
    x.globalCompositeOperation = "lighter";
    for (const q of flames) {
      q.y -= q.v; q.x += Math.sin(t / 300 + q.r) * .8; q.l -= q.d; if (q.l <= 0) born(q);
      x.globalAlpha = q.l * .22; x.fillStyle = color;
      for (const k of [1, .45]) { x.beginPath(); x.arc(q.x, q.y, q.r * q.l * k, 0, 7); x.fill(); }
    }
    if (storm) {
      if (t > next) { strike = t; sx = R() * W; next = t + 500 + R() * 900; }
      const age = t - strike;
      if (age < 180) { x.globalAlpha = .16 * (1 - age / 180); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.globalAlpha = 1 - age / 180; x.strokeStyle = "#fff"; x.shadowColor = color; x.shadowBlur = 24; bolt(sx, 0, 5); x.shadowBlur = 0; }
    }
    x.globalAlpha = 1;
    requestAnimationFrame(draw);
  })();
}

// tesoura de bronze das Parcas
const blade = `<path d="M50 50 L47 6 Q56 22 55 50 L60 70" fill="url(#br)"/><circle cx="64" cy="82" r="11" fill="none" stroke="url(#br)" stroke-width="5"/>`;
const shears = `<svg class="ps-shears" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="br" x2="1" y2="1"><stop stop-color="#fff0b8"/><stop offset=".5" stop-color="#c9973e"/><stop offset="1" stop-color="#6b4715"/></linearGradient></defs><g class="a">${blade}</g><g class="b"><g transform="matrix(-1 0 0 1 100 0)">${blade}</g></g><circle cx="50" cy="50" r="4" fill="#fff0b8"/></svg>`;
// coroa de louros em volta do retrato
const laurel = `<svg class="ps-laurel" viewBox="-100 -100 200 200" aria-hidden="true">${[-1, 1].map((m) => Array.from({ length: 11 }, (_, i) => `<g transform="scale(${m} 1) rotate(${18 + i * 13})"><path style="animation-delay:${1.6 + i * .09}s" d="M0 84q14-4 17-18-15 2-17 18q10 4 20-3-10-8-20 3" fill="#c9a04e"/></g>`).join("")).join("")}</svg>`;
const title = (t) => `<h2 aria-label="${t}">${[...t].map((ch, i) => `<span aria-hidden="true" style="animation-delay:${.5 + i * .06}s">${ch === " " ? "&nbsp;" : ch}</span>`).join("")}</h2>`;

function next(){
  if (open || !queue.length) return;
  open = true;
  const s = queue.shift(), d = document.createElement("div");
  d.className = `ps ps-${s.kind}`; d.style.setProperty("--god", s.color);
  d.setAttribute("role", "dialog"); d.setAttribute("aria-label", s.label);
  d.innerHTML = `<i class="ps-halo">${s.sigil}</i><canvas></canvas><i class="ps-col l"></i><i class="ps-col r"></i><i class="ps-flash"></i><i class="ps-key top"></i><i class="ps-key bot"></i><div class="ps-body">${s.html}<button type="button">${s.button}</button></div>`;
  document.body.append(d);
  if (!calm()) particles(d.querySelector("canvas"), s.color, s.kind === "fury");
  s.sound();
  navigator.vibrate?.(s.kind === "fury" ? [120, 60, 250] : 200);
  const close = () => { if (!d.isConnected) return; d.remove(); removeEventListener("keydown", key); clearTimeout(timer); open = false; next(); };
  const key = (e) => { if (e.key === "Escape") close(); };
  const timer = setTimeout(close, 11000);
  addEventListener("keydown", key);
  d.querySelector("button").onclick = close;
}

const face = (c) => `<div class="ps-face">${c.photoUrl ? `<img src="${esc(c.photoUrl)}" alt="">` : esc((c.fullName || "?")[0])}</div>`;

export function deathScreen(c){
  const g = GOD_BY_ID[c.percy?.god];
  queue.push({ kind: "death", sigil: g?.ico || "Ω", color: g?.color || "#d9a441", label: `${c.fullName} caiu`, button: "Honrar e continuar",
    sound(){ tone(1900, 1.5, .18, "square", .08, 500); [196, 147, 98].forEach((f, i) => tone(f, 1.7 + i * .9, 2.6, "sine", .16)); },
    html: `<p class="ps-lead">As Parcas cortaram o fio</p>
      <div class="ps-thread"><span></span><span></span>${shears}</div>
      <div class="ps-crown">${laurel}${face(c)}</div><h2>${esc(c.fullName)}</h2>
      <p class="ps-god">${g ? `${g.ico} Sangue de ${esc(g.n)}` : "Semideus não reivindicado"}</p>
      <p class="ps-rite"><span class="ps-coin">Δ</span>Um dracma para Caronte. Que os Campos Elísios o recebam.</p>` });
  next();
}

export function furyScreen(c, f){
  const g = GOD_BY_ID[c.percy?.god], fallen = String(f.id).replace("fury-", "");
  const gains = [...Object.entries(f.m || {}).map(([k, v]) => `+${v} ${k === "forca" ? "Força" : k === "defesa" ? "na defesa" : k[0].toUpperCase() + k.slice(1)}`),
    f.dmgBonus && `+${f.dmgBonus.all} de dano`, f.dr && `Redução de ${f.dr}`, f.dbl && "Próximo poder em dobro", f.freeUlt && "Ultimate sem custo", f.borrowGod && "Legado do mentor"].filter(Boolean);
  queue.push({ kind: "fury", sigil: g?.ico || "⚡", color: g?.color || "#ff4a2e", label: f.l, button: "Lutar",
    sound(){ tone(70, 0, 2.2, "sawtooth", .22, 30); [.4, .95].forEach((t) => tone(55, t, .45, "triangle", .3, 35)); tone(110, 1.5, 2, "sawtooth", .12, 440); },
    html: `<div class="ps-crown"><i class="ps-ring"></i><i class="ps-ring two"></i>${face(c)}</div><p class="ps-lead">${g ? `O sangue de ${esc(g.n)} ferve` : "O sangue divino ferve"}</p>
      ${title("Fúria divina")}<p class="ps-god">${esc(f.l.replace("Fúria divina: ", ""))}</p>
      <p class="ps-rite">${esc(c.fullName)} não vai deixar ${fallen && f.fallenName ? esc(f.fallenName) : "essa perda"} passar.</p>
      <ul>${gains.map((t, i) => `<li style="animation-delay:${1.3 + i * .2}s">${esc(t)}</li>`).join("")}</ul>` });
  next();
}
