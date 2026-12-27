// ============================================================
// REVERSE LIFE — dado 3D de verdade (D20 = icosaedro, D6 = cubo)
// CSS 3D puro: sem biblioteca e sem imagem. O dado gira, quica e
// termina EXATAMENTE com a face do resultado virada pra frente.
//
// Uso:
//   const ctl = mountDice(hostEl, { sides: 20, count: 1 });
//   await ctl.roll([17], { keep: 0, tone: "ok" });   // anima até o 17
//   ctl.show([17]);                                    // mostra parado, sem animar
//   await rollOverlay({ sides: 20, values: [5, 12], keep: 0, ... }); // flutuante, de qualquer lugar da página
// ============================================================

import { playDiceTick, playDiceLand } from "../base/sound.js";

// ---------- matemática mínima (vetores, matriz 3x3, quaternion) ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mulv = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// matriz 3x3 em linhas: [r00,r01,r02, r10,r11,r12, r20,r21,r22]
function applyMat(m, v){
  return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}
function quatFromMat(m){
  const t = m[0] + m[4] + m[8];
  let w, x, y, z, s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; w = 0.25 * s; x = (m[7] - m[5]) / s; y = (m[2] - m[6]) / s; z = (m[3] - m[1]) / s; }
  else if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; w = (m[7] - m[5]) / s; x = 0.25 * s; y = (m[1] + m[3]) / s; z = (m[2] + m[6]) / s; }
  else if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; w = (m[2] - m[6]) / s; x = (m[1] + m[3]) / s; y = 0.25 * s; z = (m[5] + m[7]) / s; }
  else { s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; w = (m[3] - m[1]) / s; x = (m[2] + m[6]) / s; y = (m[5] + m[7]) / s; z = 0.25 * s; }
  return [w, x, y, z];
}
function matFromQuat(q){
  const [w, x, y, z] = q;
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)
  ];
}
const qmul = (a, b) => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]
];
const qaxis = (axis, ang) => { const s = Math.sin(ang / 2); return [Math.cos(ang / 2), axis[0] * s, axis[1] * s, axis[2] * s]; };
const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };

// matriz3d do CSS (coluna-maior) a partir de uma base [u v n] e uma translação
function cssBasis(u, v, n, t){
  const f = (x) => (Math.abs(x) < 1e-9 ? 0 : +x.toFixed(6));
  return `matrix3d(${f(u[0])},${f(u[1])},${f(u[2])},0,${f(v[0])},${f(v[1])},${f(v[2])},0,${f(n[0])},${f(n[1])},${f(n[2])},0,${f(t[0])},${f(t[1])},${f(t[2])},1)`;
}
function cssRot(m){
  const f = (x) => (Math.abs(x) < 1e-9 ? 0 : +x.toFixed(6));
  return `matrix3d(${f(m[0])},${f(m[3])},${f(m[6])},0,${f(m[1])},${f(m[4])},${f(m[7])},0,${f(m[2])},${f(m[5])},${f(m[8])},0,0,0,0,1)`;
}

// ---------- geometria ----------
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_VERTS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
].map(norm);
const ICO_FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
];
// pares de faces opostas somam 21 (como num d20 de verdade); a ordem é só pra espalhar os números
const PAIR_ORDER = [0, 6, 3, 9, 1, 7, 4, 8, 2, 5];

// cada face: { value, n (normal pra fora), v (direção "pra baixo" da face), u, d (distância ao centro), size, ... }
function buildD20(R){
  const verts = ICO_VERTS.map((p) => mulv(p, R));
  const faces = ICO_FACES.map((idx) => {
    const p = idx.map((i) => verts[i]);
    const c = mulv([p[0][0] + p[1][0] + p[2][0], p[0][1] + p[1][1] + p[2][1], p[0][2] + p[1][2] + p[2][2]], 1 / 3);
    const d = len(c);
    const n = norm(c);
    const up = norm(sub(p[0], c));          // vértice 0 aponta "pra cima" na face
    const v = mulv(up, -1);
    const u = cross(v, n);                  // u × v = n  →  base sem espelhamento
    const edge = len(sub(p[0], p[1]));
    return { n, v, u, d, size: 2 * edge / Math.sqrt(3), value: 0 };
  });
  // opostos
  const used = new Set();
  let pair = 0;
  faces.forEach((f, i) => {
    if (used.has(i)) return;
    let j = -1, best = 2;
    faces.forEach((g, k) => { if (k !== i && !used.has(k)) { const dd = dot(f.n, g.n); if (dd < best) { best = dd; j = k; } } });
    const a = PAIR_ORDER[pair++] + 1;
    f.value = a; faces[j].value = 21 - a;
    used.add(i); used.add(j);
  });
  return faces;
}

function buildD6(side){
  const h = side / 2;
  const def = [
    { n: [0, 0, 1], v: [0, 1, 0], value: 1 },
    { n: [0, 0, -1], v: [0, 1, 0], value: 6 },
    { n: [1, 0, 0], v: [0, 1, 0], value: 3 },
    { n: [-1, 0, 0], v: [0, 1, 0], value: 4 },
    { n: [0, 1, 0], v: [0, 0, -1], value: 5 },
    { n: [0, -1, 0], v: [0, 0, 1], value: 2 }
  ];
  return def.map((f) => ({ ...f, u: cross(f.v, f.n), d: h, size: side }));
}

const PIPS = {
  1: [0, 0, 0, 0, 1, 0, 0, 0, 0], 2: [1, 0, 0, 0, 0, 0, 0, 0, 1], 3: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  4: [1, 0, 1, 0, 0, 0, 1, 0, 1], 5: [1, 0, 1, 0, 1, 0, 1, 0, 1], 6: [1, 0, 1, 1, 0, 1, 1, 0, 1]
};

// luz vinda de cima, à esquerda e da frente (coordenadas da tela: y negativo = cima)
const LIGHT = norm([-0.45, -0.75, 0.55]);

// ---------- um dado ----------
function makeDie(sides){
  const isD20 = sides === 20;
  const R = isD20 ? 60 : 0;
  const faces = isD20 ? buildD20(R) : buildD6(80);
  const el = document.createElement("div");
  el.className = `d3-die d3-d${sides}`;

  const faceEls = faces.map((f) => {
    const fe = document.createElement("div");
    fe.className = "d3-face";
    fe.style.width = fe.style.height = `${f.size}px`;
    fe.style.margin = `${-f.size / 2}px 0 0 ${-f.size / 2}px`;
    fe.style.transform = cssBasis(f.u, f.v, f.n, mulv(f.n, f.d));
    fe.style.setProperty("--l", "0.6");
    if (isD20) {
      const num = String(f.value);
      fe.innerHTML = `<span class="d3-num ${(f.value === 6 || f.value === 9) ? "d3-ul" : ""}" style="font-size:${Math.round(f.size * 0.3)}px">${num}</span>`;
    } else {
      fe.classList.add("d3-cube");
      fe.innerHTML = `<span class="d3-pips p${f.value}">${PIPS[f.value].map((on) => (on ? "<i></i>" : "<b></b>")).join("")}</span>`;
    }
    el.appendChild(fe);
    return fe;
  });

  // rotação final que deixa a face `value` de frente e em pé: R = B^T (linhas u, v, n)
  const finalMat = (value) => {
    const f = faces.find((x) => x.value === value) || faces[0];
    return [f.u[0], f.u[1], f.u[2], f.v[0], f.v[1], f.v[2], f.n[0], f.n[1], f.n[2]];
  };

  function setPose(q, x, y){
    const m = matFromQuat(q);
    el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) ${cssRot(m)}`;
    // iluminação por face (cada uma escurece/clareia conforme a orientação)
    faces.forEach((f, i) => {
      const nn = applyMat(m, f.n);
      const l = Math.max(0, dot(nn, LIGHT));
      faceEls[i].style.setProperty("--l", (0.18 + 0.82 * l).toFixed(3));
    });
  }

  // inclinação de repouso (aplicada por cima da orientação "face de frente")
  const tilt = isD20
    ? qmul(qaxis([1, 0, 0], -0.2), qaxis([0, 1, 0], 0.16))
    : qmul(qaxis([1, 0, 0], -0.46), qaxis([0, 1, 0], 0.34));
  const finalQuat = (value) => qnorm(qmul(tilt, quatFromMat(finalMat(value))));

  return { el, faces, faceEls, finalMat, finalQuat, setPose, sides };
}

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const prefersReduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- palco com 1 ou mais dados ----------
export function mountDice(host, { sides = 20, count = 1 } = {}){
  host.innerHTML = "";
  host.classList.add("d3-stage");
  const dice = [];
  for (let i = 0; i < count; i++) {
    const slot = document.createElement("div");
    slot.className = "d3-slot";
    const shadow = document.createElement("div");
    shadow.className = "d3-shadow";
    const die = makeDie(sides);
    slot.append(shadow, die.el);
    host.appendChild(slot);
    dice.push({ die, slot, shadow, q: qnorm([1, 0.35, -0.5, 0.2]) });
    // pose inicial (mostra a face 1 / 20 meio de lado, "parado na mesa")
    dice[i].die.setPose(dice[i].q, 0, 0);
  }

  let raf = 0;
  let rolling = false;

  function markKeep(keep, tone, values){
    host.classList.remove("tone-ok", "tone-fail", "tone-nat20", "tone-nat1", "has-result");
    dice.forEach((d, i) => {
      d.slot.classList.remove("is-dropped", "is-kept");
      d.die.faceEls.forEach((fe, k) => fe.classList.toggle("is-hit", d.die.faces[k].value === (values && values[i])));
    });
    if (tone) host.classList.add(`tone-${tone}`);
    host.classList.add("has-result");
    if (keep != null && dice.length > 1) dice.forEach((d, i) => d.slot.classList.add(i === keep ? "is-kept" : "is-dropped"));
  }

  function show(values, { keep = null, tone = "", idle = false } = {}){
    cancelAnimationFrame(raf);
    rolling = false;
    host.classList.remove("is-rolling");
    dice.forEach((d, i) => {
      d.q = d.die.finalQuat(values[i] != null ? values[i] : 1);
      d.die.setPose(d.q, 0, 0);
      d.shadow.style.transform = "scale(1)";
      d.shadow.style.opacity = "0.55";
    });
    if (idle) { host.classList.remove("tone-ok", "tone-fail", "tone-nat20", "tone-nat1", "has-result"); return; }
    markKeep(keep, tone, values);
  }

  function roll(values, { keep = null, tone = "", duration } = {}){
    cancelAnimationFrame(raf);
    host.classList.remove("tone-ok", "tone-fail", "tone-nat20", "tone-nat1", "has-result");
    dice.forEach((d) => { d.slot.classList.remove("is-dropped", "is-kept"); d.die.faceEls.forEach((fe) => fe.classList.remove("is-hit")); });

    if (prefersReduced()) {
      show(values, { keep, tone });
      return new Promise((r) => setTimeout(r, 250));
    }

    rolling = true;
    host.classList.add("is-rolling");
    const T = duration || (sides === 20 ? 1700 : 1450);

    const plan = dice.map((d, i) => {
      const qf = d.die.finalQuat(values[i] != null ? values[i] : 1);
      const rnd = () => Math.random() * 2 - 1;
      return {
        qf,
        a1: norm([rnd(), rnd(), rnd() + 0.2]), a2: norm([rnd(), rnd(), rnd()]),
        t1: (3 + Math.random() * 2) * Math.PI * (Math.random() < 0.5 ? 1 : -1),
        t2: (2 + Math.random() * 2) * Math.PI * (Math.random() < 0.5 ? 1 : -1),
        x0: (i === 0 ? -1 : 1) * (40 + Math.random() * 30) * (dice.length > 1 ? 1 : (Math.random() < 0.5 ? 1 : -1)),
        bounces: 3 + (i % 2),
        lastBounce: 0, lastAng: 0, lastTick: 0
      };
    });

    return new Promise((resolve) => {
      const t0 = performance.now();
      const H = 56;
      function frame(){
        const now = performance.now();   // mesma linha do tempo do t0, independente do timestamp do rAF
        const t = Math.min(1, Math.max(0, (now - t0) / T));
        const e = easeOutCubic(t);
        dice.forEach((d, i) => {
          const p = plan[i];
          const k = 1 - e;
          const q = qmul(qmul(qaxis(p.a1, p.t1 * k), qaxis(p.a2, p.t2 * k)), p.qf);
          // quique: altura decai e zera no fim
          const bn = p.bounces;
          const phase = t * bn;
          const hop = Math.abs(Math.sin(Math.PI * phase)) * Math.pow(1 - t, 1.4);
          const y = -H * hop - (t < 0.12 ? (1 - t / 0.12) * 18 : 0);
          const x = p.x0 * k * k;
          d.die.setPose(q, x, y);
          const lift = Math.min(1, hop + (t < 0.12 ? (1 - t / 0.12) * 0.3 : 0));
          d.shadow.style.transform = `translateX(${x.toFixed(1)}px) scale(${(1 - lift * 0.45).toFixed(3)})`;
          d.shadow.style.opacity = (0.55 - lift * 0.3).toFixed(3);

          // sons: um "toc" a cada batida na mesa + cliques conforme gira
          const hitIdx = Math.floor(phase);
          if (hitIdx > p.lastBounce && t < 0.97) { p.lastBounce = hitIdx; playDiceTick(); }
          const ang = Math.abs(p.t1 * k) + Math.abs(p.t2 * k);
          if (Math.floor(ang / 2.2) !== Math.floor(p.lastAng / 2.2) && now - p.lastTick > 70 && t < 0.9) { p.lastTick = now; playDiceTick(); }
          p.lastAng = ang;
        });
        if (t < 1) { raf = requestAnimationFrame(frame); return; }
        rolling = false;
        host.classList.remove("is-rolling");
        dice.forEach((d, i) => { d.q = plan[i].qf; d.die.setPose(d.q, 0, 0); d.shadow.style.transform = "scale(1)"; d.shadow.style.opacity = "0.55"; });
        markKeep(keep, tone, values);
        playDiceLand();
        resolve();
      }
      raf = requestAnimationFrame(frame);
    });
  }

  return {
    sides, count, roll, show,
    get rolling(){ return rolling; },
    destroy(){ cancelAnimationFrame(raf); host.innerHTML = ""; host.classList.remove("d3-stage", "is-rolling", "has-result", "tone-ok", "tone-fail", "tone-nat20", "tone-nat1"); }
  };
}

// ---------- janela flutuante (rolagens da ficha e ataques) ----------
// Aparece no meio da tela, rola o dado, mostra o resultado grande e some sozinha.
// Com waitClose, a promessa só resolve quando a janela fecha (útil pra tocar efeitos de tela depois).
let overlayEl = null;
let overlayClose = null;
export function rollOverlay({ sides = 20, values = [1], keep = null, tone = "", big = "", caption = "", hold = 2300, waitClose = false } = {}){
  if (overlayClose) overlayClose();
  const ov = document.createElement("div");
  ov.className = "d3-overlay";
  ov.innerHTML = `<div class="d3-overlay-card" role="status" aria-live="polite">
    <div class="d3-overlay-stage"></div>
    <div class="d3-overlay-result" hidden><b class="d3-overlay-big"></b><span class="d3-overlay-cap"></span></div>
  </div>`;
  document.body.appendChild(ov);
  overlayEl = ov;
  requestAnimationFrame(() => ov.classList.add("in"));

  const stage = ov.querySelector(".d3-overlay-stage");
  const ctl = mountDice(stage, { sides, count: values.length });
  let closed = false;
  let resolveClosed;
  const closedP = new Promise((r) => { resolveClosed = r; });
  const close = () => {
    if (closed) return; closed = true;
    ov.classList.remove("in");
    setTimeout(() => { ctl.destroy(); ov.remove(); if (overlayEl === ov) { overlayEl = null; overlayClose = null; } resolveClosed(); }, 260);
  };
  overlayClose = close;
  ov.addEventListener("click", close);

  const landed = ctl.roll(values, { keep, tone }).then(() => {
    if (closed) return;
    const res = ov.querySelector(".d3-overlay-result");
    res.hidden = false;
    res.classList.add(tone ? `tone-${tone}` : "tone-none");
    res.querySelector(".d3-overlay-big").textContent = String(big);
    res.querySelector(".d3-overlay-cap").textContent = caption;
    setTimeout(close, hold);
  });
  return waitClose ? landed.then(() => closedP) : landed;
}

// (só pra testes automatizados da geometria)
export const __test = { buildD20, buildD6, quatFromMat, matFromQuat, applyMat, cross, dot, len, sub };
