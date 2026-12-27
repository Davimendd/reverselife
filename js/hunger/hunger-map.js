// ============================================================
// REVERSE LIFE — mapa da arena (Jogos Vorazes)
//  · biomas por região (tema escolhido pelo narrador), curvas de nível, rio, lago e vulcão
//  · neblina de guerra (regiões onde ninguém esteve ficam escuras para os jogadores)
//  · cúpula com campo de força
//  · fichas redondas com foto, ferido pisca, caído vira ✕, rastro de movimento
//  · tocar numa região/local/ficha abre um painel; narrador arrasta fichas entre regiões
//  · zoom, arrastar, pinça, tela cheia e filtros
// ============================================================

import { maxDamageOf } from "../base/rules.js";
import { DISTRICT_BY_N, REGIONS, regionLabel } from "./hunger-data.js";
import { EVENT_BY_ID } from "./hunger-events.js";
import { getCtx, setTributeRegion, toast, errMsg } from "./hunger.js";
import { esc, fmtMs } from "../percy/percy.js";
import { svgIconAt } from "../ui/emoji-icons.js";

// ---------- biomas e temas ----------
export const BIOMES = {
  floresta: { label: "Floresta", ico: "🌲", base: "#12301b", edge: "#3d7a48", icons: ["🌲", "🌳", "🌲", "🍄"] },
  deserto: { label: "Deserto", ico: "🏜️", base: "#463816", edge: "#b8903f", icons: ["🌵", "🏜️", "🪨", "🌵"] },
  pantano: { label: "Pântano", ico: "🌿", base: "#16302e", edge: "#4a8a72", icons: ["🌿", "🪷", "🐸", "🌿"] },
  montanha: { label: "Montanha", ico: "⛰️", base: "#26262e", edge: "#7a7a8e", icons: ["⛰️", "🏔️", "🪨", "⛰️"] },
  gelo: { label: "Gelo", ico: "❄️", base: "#172a3a", edge: "#8cc4ea", icons: ["❄️", "🧊", "🏔️", "❄️"] },
  ruinas: { label: "Ruínas", ico: "🏛️", base: "#2a2622", edge: "#9a8870", icons: ["🏛️", "🧱", "🏚️", "🪦"] },
};
export const THEMES = {
  classica: { name: "Floresta Clássica", biomes: { norte: "floresta", leste: "pantano", sul: "montanha", oeste: "deserto" }, volcano: "sul", river: "norte", lake: "leste" },
  gelo: { name: "Terras Geladas", biomes: { norte: "gelo", leste: "montanha", sul: "ruinas", oeste: "floresta" }, volcano: "leste", river: "oeste", lake: "norte" },
  ruinas: { name: "Cidade em Ruínas", biomes: { norte: "ruinas", leste: "deserto", sul: "pantano", oeste: "montanha" }, volcano: "oeste", river: "sul", lake: "leste" },
  selva: { name: "Selva e Fogo", biomes: { norte: "floresta", leste: "floresta", sul: "montanha", oeste: "pantano" }, volcano: "sul", river: "leste", lake: "oeste" },
};
export function mapCfg(campaign){
  const m = (campaign && campaign.arenaMap) || {};
  const base = THEMES[m.theme] || THEMES.classica;
  return {
    theme: THEMES[m.theme] ? m.theme : (m.biomes ? "custom" : "classica"),
    biomes: { ...base.biomes, ...(m.biomes || {}) },
    volcano: m.volcano !== undefined ? m.volcano : base.volcano,
    river: m.river !== undefined ? m.river : base.river,
    lake: m.lake !== undefined ? m.lake : base.lake,
    revealed: m.revealed || [],
  };
}

// ---------- geometria ----------
const CX = 200, CY = 200, R_OUT = 176, R_IN = 52;
const SECT = { norte: [-135, -45], leste: [-45, 45], sul: [45, 135], oeste: [135, 225] };
const MID = (r) => (SECT[r][0] + SECT[r][1]) / 2;
const pol = (r, deg) => { const a = (deg * Math.PI) / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
const f1 = (n) => Number(n).toFixed(1);
function sectorPath(a0, a1, r0, r1){
  const [x0, y0] = pol(r1, a0), [x1, y1] = pol(r1, a1), [x2, y2] = pol(r0, a1), [x3, y3] = pol(r0, a0);
  return `M${f1(x0)} ${f1(y0)} A${r1} ${r1} 0 0 1 ${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)} A${r0} ${r0} 0 0 0 ${f1(x3)} ${f1(y3)}Z`;
}
// região a partir de um ponto do mapa (coordenadas do viewBox)
export function regionAtPoint(vx, vy){
  const dx = vx - CX, dy = vy - CY, r = Math.hypot(dx, dy);
  if (r > R_OUT + 8) return null;
  if (r < R_IN + 4) return "cornucopia";
  let a = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (a < -135) a += 360;
  return REGIONS.map((x) => x.id).find((id) => a >= SECT[id][0] && a < SECT[id][1]) || "oeste";
}
const anchor = (region, k = 0) => (region === "cornucopia" ? [CX + k * 5, CY + k * 4] : pol(124 + k * 4, MID(region) + k * 3));

// gerador pseudo-aleatório determinístico (o mapa não "treme" a cada atualização)
function rng(seed){ let t = seed >>> 0; return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (str) => [...str].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

function blobPath(cx, cy, r, rand){
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.75 + rand() * 0.5); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${f1(mid(pts[n - 1], pts[0])[0])} ${f1(mid(pts[n - 1], pts[0])[1])}`;
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); d += ` Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1(m[0])} ${f1(m[1])}`; }
  return d + "Z";
}

// ---------- estado do módulo ----------
let ctx = null;
let extra = { drops: [] };
let view = { k: 1, x: 0, y: 0 };
let sel = null;                     // { type: "region"|"pin", id, tok? }
let filters = (() => { try { return { drops: true, pins: true, tributes: true, ...(JSON.parse(localStorage.getItem("rl_map_filters") || "{}")) }; } catch { return { drops: true, pins: true, tributes: true }; } })();
let busy = false, dirty = false;
let prevRevealed = null;
let fs = false;
let revealing = false;
let rootEl = null;
const TRAIL_MS = 15 * 60000;

export function isMapFullscreen(){ return fs; }
export function getMapRoot(){
  if (!rootEl) {
    rootEl = document.createElement("div");
    rootEl.className = "hg-map-root";
    document.addEventListener("fullscreenchange", () => { if (fs && !document.fullscreenElement && rootEl.dataset.native === "1") { fs = false; rootEl.dataset.native = ""; rootEl.classList.remove("fs"); document.dispatchEvent(new CustomEvent("hg-map-fs-exit")); render(); } });
    setInterval(() => { if (rootEl && rootEl.isConnected && !busy && hasTrails()) render(); }, 30000);
  }
  return rootEl;
}
const hasTrails = () => !!ctx && ctx.characters().some((c) => c.prevRegion && c.regionAt && Date.now() - c.regionAt < TRAIL_MS);

export function updateMap(newExtra){
  ctx = getCtx();
  if (newExtra) extra = { ...extra, ...newExtra };
  if (!rootEl || !rootEl.isConnected) return;
  if (busy) { dirty = true; return; }
  render();
}

// ---------- dados do desenho ----------
const live = () => ((ctx.campaign().arenaEvents) || []).filter((e) => !e.endedAt && Date.now() < e.startedAt + e.durationMin * 60000);
function isRevealed(region, cfg, chars, liveEvs){
  return region === "cornucopia" || cfg.revealed.includes(region) || chars.some((c) => c.region === region) || liveEvs.some((e) => e.region === region);
}

function tokenSvg(c, x, y, selId){
  const d = c.district ? DISTRICT_BY_N[c.district] : null;
  const col = d ? d.color : "#8a8a8a";
  const max = maxDamageOf(c), dmg = c.damage || 0, pct = dmg / max;
  const dead = dmg >= max;
  const cls = `tok ${dead ? "dead" : pct >= 0.8 ? "crit" : pct >= 0.5 ? "hurt" : ""} ${selId === c.id ? "sel" : ""}`;
  const clip = `tkc_${c.id}`;
  return `<g class="${cls}" data-tok="${esc(c.id)}" transform="translate(${f1(x)} ${f1(y)})">
    <title>${esc(c.fullName)}${d ? ` · Distrito ${d.n}` : ""} · dano ${Math.round(pct * 100)}%${dead ? " · caiu" : ""}</title>
    <circle class="ring" r="10.6" fill="#0a0a0a" stroke="${dead ? "#555" : col}"/>
    <clipPath id="${clip}"><circle r="8.6"/></clipPath>
    ${c.photoUrl ? `<image class="tk-img" href="${esc(c.photoUrl)}" x="-8.6" y="-8.6" width="17.2" height="17.2" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"/>` : (d ? svgIconAt(d.ico, 0, 0, 11.5, "tk-ico", `color:${dead ? "#777" : col}`) : `<text class="tk-ico-q" y="4" text-anchor="middle">?</text>`)}
    ${dead ? svgIconAt("✕", 0, 0, 11, "tk-x") : ""}
  </g>`;
}

// distribui as fichas da região em faixas (do lado de fora para dentro)
function layoutTokens(list, region){
  if (region === "cornucopia") {
    const shown = list.slice(0, 9);
    return shown.map((c, i) => { const [x, y] = pol(32, -90 + (360 / shown.length) * i); return { c, x, y }; });
  }
  const [a0, a1] = SECT[region], span = a1 - a0 - 10, mid = MID(region), out = [];
  const bands = [152, 132, 172, 112];
  let i = 0;
  for (const r of bands) {
    if (i >= list.length) break;
    const stepDeg = ((21 / r) * 180) / Math.PI;
    const cap = Math.max(1, Math.floor(span / stepDeg));
    const n = Math.min(cap, list.length - i);
    for (let j = 0; j < n; j++) { const [x, y] = pol(r, mid + (j - (n - 1) / 2) * stepDeg); out.push({ c: list[i + j], x, y }); }
    i += n;
  }
  return out;
}

function trailsSvg(chars){
  const now = Date.now();
  return chars.filter((c) => c.region && c.prevRegion && c.prevRegion !== c.region && c.regionAt && now - c.regionAt < TRAIL_MS).map((c, i) => {
    const d = c.district ? DISTRICT_BY_N[c.district] : null, col = d ? d.color : "#ccc";
    const [x1, y1] = anchor(c.prevRegion, i % 4), [x2, y2] = anchor(c.region, i % 4);
    const cx = (x1 + x2) / 2 + (CX - (x1 + x2) / 2) * 0.35, cy = (y1 + y2) / 2 + (CY - (y1 + y2) / 2) * 0.35;
    const ang = Math.atan2(y2 - cy, x2 - cx), hx = x2 - Math.cos(ang) * 3, hy = y2 - Math.sin(ang) * 3;
    const ax = (a) => `${f1(hx + Math.cos(ang + a) * 9)},${f1(hy + Math.sin(ang + a) * 9)}`;
    const op = Math.max(0.25, 1 - (now - c.regionAt) / TRAIL_MS * 0.75).toFixed(2);
    return `<g class="trail" style="--c:${col};opacity:${op}"><title>${esc(c.fullName)}: ${esc(regionLabel(c.prevRegion))} → ${esc(regionLabel(c.region))}</title>
      <path d="M${f1(x1)} ${f1(y1)} Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>
      <polygon points="${f1(hx)},${f1(hy)} ${ax(2.7)} ${ax(-2.7)}" fill="${col}"/></g>`;
  }).join("");
}

function defsSvg(){
  const pat = (id, edge, inner) => `<pattern id="bio_${id}" width="14" height="14" patternUnits="userSpaceOnUse"><g stroke="${edge}" fill="${edge}" opacity=".32">${inner}</g></pattern>`;
  return `<defs>
    ${pat("floresta", "#6fc07c", `<path d="M7 2 L11 10 L3 10Z" stroke="none"/>`)}
    ${pat("deserto", "#e0b860", `<path d="M0 8 Q3.5 4 7 8 T14 8" fill="none" stroke-width="1"/>`)}
    ${pat("pantano", "#7fcfb0", `<path d="M3 13 V6 M3 9 q2 -2 3 -4 M10 13 V8" fill="none" stroke-width="1"/><circle cx="11" cy="4" r="1.6" stroke="none"/>`)}
    ${pat("montanha", "#aab0c8", `<path d="M0 13 L5 5 L8 10 L11 6 L14 13" fill="none" stroke-width="1"/>`)}
    ${pat("gelo", "#bfe4ff", `<path d="M7 2 V12 M2 7 H12 M3.5 3.5 L10.5 10.5 M10.5 3.5 L3.5 10.5" fill="none" stroke-width=".8"/>`)}
    ${pat("ruinas", "#c8b496", `<rect x="1" y="1" width="6" height="4" fill="none"/><rect x="8" y="5" width="5" height="4" fill="none"/><rect x="2" y="9" width="6" height="4" fill="none"/>`)}
    <radialGradient id="domeG" cx="50%" cy="50%" r="50%"><stop offset="86%" stop-color="#6fd0ea" stop-opacity="0"/><stop offset="100%" stop-color="#6fd0ea" stop-opacity=".16"/></radialGradient>
    <filter id="glowF" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter>
  </defs>`;
}

function waterColors(biome){ return biome === "gelo" ? ["#cfeaff", "#9fd0ee"] : (biome === "deserto" ? ["#58b08a", "#3a8a6a"] : ["#3fa7d6", "#2a7fae"]); }

function svgHtml(M){
  const { cfg, chars, locs, drops, liveEvs, narr, revealedSet } = M;
  const volcanoOn = cfg.volcano && SECT[cfg.volcano];
  const erupt = liveEvs.some((e) => e.type === "vulcao");

  const sectors = REGIONS.map((R, idx) => {
    const id = R.id, [a0, a1] = SECT[id], mid = MID(id);
    const bio = BIOMES[cfg.biomes[id]] || BIOMES.floresta, bk = BIOMES[cfg.biomes[id]] ? cfg.biomes[id] : "floresta";
    const rv = revealedSet.has(id);
    const hidden = !rv && !narr;                       // jogador não vê o que há na neblina
    const evs = liveEvs.filter((e) => e.region === id);
    const ev = evs[0] && EVENT_BY_ID[evs[0].type];
    const rand = rng(seedOf(id + bk));
    const [lx, ly] = pol(R_OUT - 11, mid);

    // ícones espalhados e curvas de nível
    let deco = "";
    if (!hidden) {
      for (let i = 0; i < 7; i++) { const r = 74 + rand() * 94, a = a0 + 8 + rand() * (a1 - a0 - 16), [x, y] = pol(r, a); deco += svgIconAt(bio.icons[i % bio.icons.length], x, y, 12, "map-deco", `color:${bio.edge}`); }
      const blobs = bk === "montanha" ? 4 : 2;
      const [bx, by] = pol(110 + rand() * 30, mid + (rand() - 0.5) * 30);
      for (let i = 0; i < blobs; i++) deco += `<path class="map-contour" d="${blobPath(bx, by, 11 + i * 9, rng(seedOf(id) + i))}" stroke="${bio.edge}"/>`;
    }
    const water = (id === cfg.river || id === cfg.lake) && !hidden ? (() => {
      const [c1, c2] = waterColors(bk);
      let w = "";
      if (id === cfg.river) {
        const P = [pol(R_OUT - 2, mid + 24), pol(142, mid + 6), pol(112, mid - 14), pol(80, mid - 6), pol(R_IN + 5, mid + 3)];
        let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
        for (let i = 1; i < P.length; i++) { const p0 = P[i - 2] || P[i - 1], p1 = P[i - 1], p2 = P[i], p3 = P[i + 1] || p2; d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`; }
        w += `<path class="map-river" d="${d}" stroke="${c2}" fill="none"/><path class="map-river in" d="${d}" stroke="${c1}" fill="none"/>`;
      }
      if (id === cfg.lake) { const [lx2, ly2] = pol(116, mid + 22); w += `<ellipse class="map-lake" cx="${f1(lx2)}" cy="${f1(ly2)}" rx="22" ry="13" transform="rotate(${f1(mid + 22 + 90)} ${f1(lx2)} ${f1(ly2)})" fill="${c1}" stroke="${c2}"/>`; }
      return w;
    })() : "";

    const fog = !rv
      ? `<path class="map-fog ${narr ? "narr" : ""}" d="${sectorPath(a0 + 1, a1 - 1, R_IN + 6, R_OUT)}"/>`
      : (prevRevealed && !prevRevealed.has(id) ? `<path class="map-fog lift" d="${sectorPath(a0 + 1, a1 - 1, R_IN + 6, R_OUT)}"/>` : "");

    return `<g class="map-sec ${ev ? "ev" : ""} ${sel && sel.type === "region" && sel.id === id ? "sel" : ""}" data-region="${id}" ${ev ? `style="--ev:${ev.color}"` : ""}>
      <path class="sec-base" d="${sectorPath(a0 + 1, a1 - 1, R_IN + 6, R_OUT)}" fill="${bio.base}"/>
      <path class="sec-tex" d="${sectorPath(a0 + 1, a1 - 1, R_IN + 6, R_OUT)}" fill="url(#bio_${bk})"/>
      <path class="sec-line" d="${sectorPath(a0 + 1, a1 - 1, R_IN + 6, R_OUT)}"/>
      ${deco}${water}
      ${hidden ? "" : svgIconAt(bio.ico, lx, ly - 14, 12, "map-rico")}
      <text class="map-rname" x="${f1(lx)}" y="${f1(ly)}" text-anchor="middle">${hidden ? "???" : R.label.toUpperCase()}</text>
      ${ev && rv ? svgIconAt(ev.ico, pol(R_OUT - 38, mid)[0], pol(R_OUT - 38, mid)[1], 24, "map-evico", `color:${ev.color}`) : ""}
      ${fog}
      ${!rv ? `<text class="map-fogq" x="${f1(pol(120, mid)[0])}" y="${f1(pol(120, mid)[1] + 12)}" text-anchor="middle">${narr ? "oculto" : "?"}</text>` : ""}
    </g>`;
  }).join("");

  // vulcão
  let volcano = "";
  if (volcanoOn && (revealedSet.has(cfg.volcano) || narr)) {
    const [vx, vy] = pol(112, MID(cfg.volcano));
    const lava = erupt ? [-1, 0, 1].map((k) => {
      const m = MID(cfg.volcano) + k * 16, P = [[vx, vy - 6], pol(138, m), pol(156, m + k * 4), pol(R_OUT - 4, m + k * 6)];
      return `<path class="lava" d="M${f1(P[0][0])} ${f1(P[0][1])} Q${f1(P[1][0])} ${f1(P[1][1])} ${f1(P[2][0])} ${f1(P[2][1])} T${f1(P[3][0])} ${f1(P[3][1])}" fill="none"/>`;
    }).join("") : "";
    volcano = `<g class="map-volcano ${erupt ? "erupt" : ""}">
      ${lava}
      <g transform="translate(${f1(vx)} ${f1(vy)})">
        ${erupt ? `<circle class="v-glow" r="26" filter="url(#glowF)"/>` : ""}
        <path class="v-cone" d="M-17 12 L-5 -12 L5 -12 L17 12Z"/>
        <path class="v-crater" d="M-5 -12 Q0 -8 5 -12 Q0 -16 -5 -12Z"/>
        ${erupt ? [0, 1, 2, 3, 4, 5].map((i) => `<circle class="v-ember" cx="${(i - 2.5) * 3}" cy="-14" r="1.6" style="--d:${i * 0.35}s"/>`).join("") + svgIconAt("🔥", 0, -18, 13, "v-fire") : `<circle class="v-smoke" cx="0" cy="-17" r="3"/>`}
      </g></g>`;
  }

  // locais, presentes e fichas
  const rvOk = (reg) => revealedSet.has(reg) || narr;
  const pins = {};
  REGIONS.forEach((R) => {
    const list = locs.filter((l) => l.region === R.id), [a0, a1] = SECT[R.id];
    list.forEach((l, k) => { const [x, y] = pol(84 + (k % 2) * 20, a0 + ((k + 1) / (list.length + 1)) * (a1 - a0)); pins[l.id] = { x, y, l }; });
  });
  const dropsBy = (locId) => drops.filter((d) => d.locId === locId);
  const pinSvg = Object.values(pins).filter((p) => rvOk(p.l.region)).map(({ x, y, l }) => {
    const ds = dropsBy(l.id);
    return `<g class="map-pin ${ds.length ? "has" : ""} ${l.blocked ? "blocked" : ""} ${sel && sel.type === "pin" && sel.id === l.id ? "sel" : ""}" data-pin="${esc(l.id)}" transform="translate(${f1(x)} ${f1(y)})">
      <title>${esc(l.name)}${l.blocked ? " (bloqueado)" : ""}${ds.length ? ` — ${ds.length} presente(s)` : ""}</title>
      <circle class="hit" r="11" fill="transparent"/><circle r="5" class="dot"/>${l.blocked ? `<text class="map-block" y="3.6" text-anchor="middle">✕</text>` : ""}
      <text class="map-lname" y="15" text-anchor="middle">${esc(l.name.length > 13 ? l.name.slice(0, 12) + "…" : l.name)}</text>
      ${ds.length ? `<g class="map-drop">${svgIconAt("🪂", ds.length > 1 ? -5 : 0, -10, 12, "map-chute")}${ds.length > 1 ? `<text class="map-cnt" x="3" y="-7">×${ds.length}</text>` : ""}</g>` : ""}
    </g>`;
  }).join("");
  const cornDrops = dropsBy("cornucopia");

  const byRegion = {};
  chars.forEach((c) => { if (c.region) (byRegion[c.region] = byRegion[c.region] || []).push(c); });
  const tokens = Object.entries(byRegion).filter(([reg]) => reg === "cornucopia" || rvOk(reg)).map(([reg, list]) => {
    const ordered = list.slice().sort((a, b) => ((a.damage || 0) >= maxDamageOf(a)) - ((b.damage || 0) >= maxDamageOf(b)));   // vivos primeiro
    const lay = layoutTokens(ordered, reg);
    const over = ordered.length - lay.length;
    const [ox, oy] = reg === "cornucopia" ? [CX + 30, CY + 38] : pol(180, MID(reg));
    return lay.map((p) => tokenSvg(p.c, p.x, p.y, sel && sel.tok)).join("") + (over > 0 ? `<text class="map-more" x="${f1(ox)}" y="${f1(oy)}" text-anchor="middle">+${over}</text>` : "");
  }).join("");

  return `<svg class="hg-map-svg" viewBox="0 0 400 400" role="img" aria-label="Mapa da arena">
    ${defsSvg()}
    <circle cx="${CX}" cy="${CY}" r="188" fill="url(#domeG)"/>
    <g class="map-vp" data-vp>
      ${sectors}
      <g class="map-corn ${cornDrops.length ? "has" : ""} ${sel && sel.type === "region" && sel.id === "cornucopia" ? "sel" : ""}" data-region="cornucopia">
        <circle class="corn-c" cx="${CX}" cy="${CY}" r="${R_IN}"/>
        ${svgIconAt("🏺", CX, CY - 6, 30, "map-cico")}
        <text x="${CX}" y="${CY + 56}" text-anchor="middle" class="map-clabel">CORNUCÓPIA</text>
      </g>
      ${volcano}
      <g class="layer-pins">${pinSvg}</g>
      <g class="layer-drops">${cornDrops.length ? `<g class="map-drop">${svgIconAt("🪂", CX + 40, CY - 32, 13, "map-chute")}<text class="map-cnt" x="${CX + 48}" y="${CY - 29}">×${cornDrops.length}</text></g>` : ""}</g>
      <g class="layer-trails">${trailsSvg(chars)}</g>
      <g class="layer-tokens">${tokens}</g>
    </g>
    <g class="map-dome" pointer-events="none">
      <circle cx="${CX}" cy="${CY}" r="190" class="dome-a"/>
      <circle cx="${CX}" cy="${CY}" r="195" class="dome-b"/>
      <circle cx="${CX}" cy="${CY}" r="184" class="dome-c"/>
    </g>
  </svg>`;
}

// ---------- painel ----------
const hpChip = (c) => { const max = maxDamageOf(c), p = Math.round(((c.damage || 0) / max) * 100); const dead = (c.damage || 0) >= max; return `<span class="mp-hp ${dead ? "dead" : p >= 80 ? "crit" : p >= 50 ? "hurt" : ""}">${dead ? "☠ caiu" : `❤ ${p}%`}</span>`; };
function avatar(c){
  const d = c.district ? DISTRICT_BY_N[c.district] : null;
  return `<span class="mp-av" style="--dist:${d ? d.color : "#888"}">${c.photoUrl ? `<img src="${esc(c.photoUrl)}" alt="">` : (d ? d.ico : "?")}</span>`;
}
function panelHtml(M){
  const { cfg, chars, locs, drops, liveEvs, narr, revealedSet } = M;
  if (!sel) return `<p class="mp-hint">👆 Toque numa <b>região</b>, num <b>local</b> ou numa <b>ficha</b> para ver os detalhes.${narr ? " Arraste as fichas para movê-las entre regiões." : ""}</p>`;
  const regOpts = (cur) => `<option value="">— sem posição —</option><option value="cornucopia" ${cur === "cornucopia" ? "selected" : ""}>🏺 Cornucópia</option>${REGIONS.map((r) => `<option value="${r.id}" ${cur === r.id ? "selected" : ""}>🧭 ${r.label}</option>`).join("")}`;

  if (sel.type === "pin") {
    const l = locs.find((x) => x.id === sel.id);
    if (!l) return `<p class="mp-hint">local não encontrado.</p>`;
    const ds = drops.filter((d) => d.locId === l.id);
    return `<div class="mp-head"><b>📍 ${esc(l.name)}</b><small>${esc(regionLabel(l.region))}${l.blocked ? " · 🚫 rota bloqueada" : ""}</small><button class="btn-mini" data-mp-back="${l.region}">‹ região</button></div>
      ${l.desc ? `<p class="mp-desc">${esc(l.desc)}</p>` : ""}
      <h4>🪂 Presentes aqui (${ds.length})</h4>
      ${ds.length ? ds.map((d) => `<div class="mp-row"><span class="mp-av">🪂</span><b>${esc(d.name)}</b><small>x${d.qty}</small></div>`).join("") : `<p class="mp-hint">nenhum presente neste local.</p>`}
      ${narr ? `<div class="mp-actions"><button class="btn-mini" data-mp-block="${esc(l.id)}">${l.blocked ? "liberar a rota" : "🚫 bloquear a rota"}</button></div>` : ""}`;
  }

  const id = sel.id, isCorn = id === "cornucopia";
  const rv = revealedSet.has(id) || isCorn;
  const bio = isCorn ? null : (BIOMES[cfg.biomes[id]] || BIOMES.floresta);
  if (!rv && !narr) return `<div class="mp-head"><b>❓ Região desconhecida</b></div><p class="mp-hint">Ninguém do grupo esteve na região ${esc(regionLabel(id))} ainda. Ela se revela quando um tributo chegar.</p>`;
  const here = chars.filter((c) => c.region === id);
  const lcs = isCorn ? [] : locs.filter((l) => l.region === id);
  const dr = drops.filter((d) => (isCorn ? d.locId === "cornucopia" : d.region === id));
  const evs = liveEvs.filter((e) => e.region === id);
  return `<div class="mp-head"><b>${isCorn ? "🏺 Cornucópia" : `${bio.ico} ${esc(regionLabel(id))}`}</b><small>${isCorn ? "centro da arena" : esc(bio.label)}${!rv ? " · oculta para os jogadores" : ""}</small></div>
    ${evs.map((e) => { const ev = EVENT_BY_ID[e.type]; return ev ? `<div class="mp-ev" style="--ev:${ev.color}">${ev.ico} <b>${esc(ev.name)}</b> <small>termina em ${fmtMs(Math.max(0, e.startedAt + e.durationMin * 60000 - Date.now()))}</small></div>` : ""; }).join("")}
    <h4>👥 Tributos (${here.length})</h4>
    ${here.length ? here.map((c) => `<div class="mp-row ${sel.tok === c.id ? "on" : ""}" data-mp-tok="${esc(c.id)}">${avatar(c)}<b>${esc(c.fullName)}</b>${c.district ? `<small>D${c.district}</small>` : ""}${hpChip(c)}
      ${narr ? `<select class="modal-select mp-move" data-mp-move="${esc(c.id)}" title="mover tributo">${regOpts(id)}</select>` : ""}</div>`).join("") : `<p class="mp-hint">ninguém por aqui.</p>`}
    ${isCorn ? "" : `<h4>📍 Locais (${lcs.length})</h4>${lcs.length ? lcs.map((l) => `<div class="mp-row" data-mp-pin="${esc(l.id)}"><span class="mp-av">${l.blocked ? "🚫" : "📍"}</span><b>${esc(l.name)}</b>${drops.some((d) => d.locId === l.id) ? "<small>🪂</small>" : ""}</div>`).join("") : `<p class="mp-hint">nenhum local cadastrado.</p>`}`}
    <h4>🪂 Presentes (${dr.length})</h4>
    ${dr.length ? dr.map((d) => `<div class="mp-row"><span class="mp-av">🪂</span><b>${esc(d.name)}</b><small>${esc(d.locName || "")} · x${d.qty}</small></div>`).join("") : `<p class="mp-hint">nenhum presente caído.</p>`}
    ${narr && !isCorn ? `<div class="mp-actions"><button class="btn-mini" data-mp-reveal="${id}">${cfg.revealed.includes(id) ? "🌫️ ocultar da neblina" : "👁️ revelar a região"}</button></div>` : ""}`;
}

function themeForm(cfg){
  const bsel = (id, cur) => `<label>${regionLabel(id)} <select class="modal-select" data-mt-biome="${id}">${Object.entries(BIOMES).map(([k, b]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${b.ico} ${b.label}</option>`).join("")}</select></label>`;
  const rsel = (name, cur, label) => `<label>${label} <select class="modal-select" data-mt-${name}><option value="">nenhum</option>${REGIONS.map((r) => `<option value="${r.id}" ${cur === r.id ? "selected" : ""}>${r.label}</option>`).join("")}</select></label>`;
  return `<details class="hg-map-theme"><summary>🎨 tema do mapa <small>(narrador)</small></summary>
    <div class="mt-grid">
      <label>tema da edição <select class="modal-select" data-mt-theme>${Object.entries(THEMES).map(([k, t]) => `<option value="${k}" ${cfg.theme === k ? "selected" : ""}>${t.name}</option>`).join("")}<option value="custom" ${cfg.theme === "custom" ? "selected" : ""}>Personalizado</option></select></label>
      ${REGIONS.map((r) => bsel(r.id, cfg.biomes[r.id])).join("")}
      ${rsel("volcano", cfg.volcano, "🌋 vulcão em")}${rsel("river", cfg.river, "🏞️ rio em")}${rsel("lake", cfg.lake, "💧 lago em")}
    </div>
    <div class="mt-actions"><button class="btn-mini pz-use" data-mt-save>aplicar no mapa</button><small class="hg-hint">O Vulcão em Erupção usa o vulcão desenhado aqui (a lava escorre dele).</small></div>
  </details>`;
}

// ---------- render ----------
function model(){
  const camp = ctx.campaign();
  const chars = ctx.characters();
  const cfg = mapCfg(camp);
  const liveEvs = live();
  const narr = ctx.isNarrator();
  const revealedSet = new Set(["cornucopia", ...REGIONS.map((r) => r.id).filter((id) => isRevealed(id, cfg, chars, liveEvs))]);
  return { cfg, chars, locs: camp.arenaLocs || [], drops: (extra.drops || []).filter((d) => d.kind !== "dish" && !d.hidden && d.qty > 0), liveEvs, narr, revealedSet, camp };
}

function render(){
  if (!rootEl || !ctx || !ctx.campaign()) return;
  const M = model();
  const trayList = M.chars.filter((c) => !c.region);
  const alive = M.chars.filter((c) => (c.damage || 0) < maxDamageOf(c)).length;
  const cls = ["hg-map-stage", fs ? "fs" : "", !filters.drops ? "no-drops" : "", !filters.pins ? "no-pins" : "", !filters.tributes ? "no-tributes" : ""].join(" ");

  rootEl.classList.toggle("fs", fs);
  rootEl.innerHTML = `
    <div class="${cls}" data-stage>
      <div class="hg-map-bar">
        <div class="mb-filters" role="group" aria-label="filtros do mapa">
          <button type="button" class="hg-chip ${filters.tributes ? "on" : ""}" data-mf="tributes">👥 tributos</button>
          <button type="button" class="hg-chip ${filters.drops ? "on" : ""}" data-mf="drops">🪂 presentes</button>
          <button type="button" class="hg-chip ${filters.pins ? "on" : ""}" data-mf="pins">📍 locais</button>
        </div>
        <div class="mb-zoom">
          <button type="button" class="btn-mini" data-mz="out" aria-label="diminuir">−</button>
          <button type="button" class="btn-mini" data-mz="reset" aria-label="ajustar">⌂</button>
          <button type="button" class="btn-mini" data-mz="in" aria-label="aumentar">+</button>
          <button type="button" class="btn-mini" data-mz="fs" aria-label="tela cheia" title="tela cheia">⛶</button>
        </div>
      </div>
      <div class="hg-map-view" data-view>
        ${svgHtml(M)}
        <div class="hg-map-hud" aria-hidden="true">
          <div class="hud-count"><small>TRIBUTOS RESTANTES</small><b>${alive}<em>/${M.chars.length}</em></b></div>
          ${M.liveEvs.map((e) => { const ev = EVENT_BY_ID[e.type]; return ev ? `<div class="hud-ev" style="--ev:${ev.color}">${ev.ico} ${esc(ev.name)} · ${esc(regionLabel(e.region))}</div>` : ""; }).join("")}
        </div>
      </div>
      <div class="hg-map-panel" data-panel>${panelHtml(M)}</div>
    </div>
    ${trayList.length ? `<div class="hg-map-tray"><small>sem posição${M.narr ? " (arraste para o mapa)" : ""}:</small>${trayList.map((c) => `<span class="tray-chip" data-tray="${esc(c.id)}" ${M.narr ? 'draggable="false"' : ""}>${avatar(c)}<em>${esc(c.fullName)}</em></span>`).join("")}</div>` : ""}
    ${M.narr ? themeForm(M.cfg) : ""}
    <p class="hg-hint hg-map-legend">🪂 presente · 📍 local · pontos redondos = tributos (borda = distrito) · tracejado = por onde passou · ${M.narr ? "névoa clara = região que os jogadores ainda não descobriram." : "névoa escura = região ainda desconhecida."}</p>`;

  applyView();
  bind(M);

  // neblina: o narrador registra as regiões já descobertas (os jogadores não podem escrever na campanha)
  prevRevealed = new Set(M.revealedSet);
  if (M.narr && !revealing) {
    const missing = REGIONS.map((r) => r.id).filter((id) => M.revealedSet.has(id) && !M.cfg.revealed.includes(id));
    if (missing.length) {
      revealing = true;
      ctx.api.patchCampaign(M.camp.id, { arenaMap: { ...(M.camp.arenaMap || {}), revealed: [...M.cfg.revealed, ...missing] } })
        .catch((e) => console.warn("registrar regiões reveladas:", e)).finally(() => { revealing = false; });
    }
  }
}

// ---------- zoom e posição ----------
function clampView(){
  view.k = Math.max(1, Math.min(4, view.k));
  const lim = 400 * (view.k - 1);
  view.x = Math.max(-lim, Math.min(0, view.x));
  view.y = Math.max(-lim, Math.min(0, view.y));
}
function applyView(){
  clampView();
  const vp = rootEl && rootEl.querySelector("[data-vp]");
  if (vp) vp.setAttribute("transform", `translate(${f1(view.x)} ${f1(view.y)}) scale(${view.k.toFixed(3)})`);
  const tok = rootEl && rootEl.querySelector(".hg-map-svg");
  if (tok) tok.style.setProperty("--k", String(view.k));
}
function zoomAt(factor, vx, vy){            // (vx,vy) em coordenadas da tela do viewBox (0..400)
  const nk = Math.max(1, Math.min(4, view.k * factor));
  const f = nk / view.k;
  view.x = vx - (vx - view.x) * f;
  view.y = vy - (vy - view.y) * f;
  view.k = nk;
  applyView();
}
function toBox(clientX, clientY){            // cliente -> coordenadas do viewBox (antes do zoom)
  const svg = rootEl.querySelector(".hg-map-svg"), r = svg.getBoundingClientRect();
  return [((clientX - r.left) / (r.width || 1)) * 400, ((clientY - r.top) / (r.height || 1)) * 400, r];
}
function regionAtClient(clientX, clientY){
  const [sx, sy, r] = toBox(clientX, clientY);
  if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
  return regionAtPoint((sx - view.x) / view.k, (sy - view.y) / view.k);
}

async function toggleFs(){
  const root = rootEl;
  if (!fs) {
    fs = true;
    if (root.requestFullscreen) { try { await root.requestFullscreen(); root.dataset.native = "1"; } catch { root.dataset.native = ""; } }
  } else {
    if (document.fullscreenElement && document.exitFullscreen) { try { await document.exitFullscreen(); } catch { /* ignora */ } }
    fs = false; root.dataset.native = "";
    document.dispatchEvent(new CustomEvent("hg-map-fs-exit"));
  }
  view = { k: 1, x: 0, y: 0 };
  render();
}

// ---------- interação ----------
function bind(M){
  const root = rootEl, q = (s) => root.querySelector(s);
  root.querySelectorAll("[data-mf]").forEach((b) => b.addEventListener("click", () => {
    filters[b.dataset.mf] = !filters[b.dataset.mf];
    try { localStorage.setItem("rl_map_filters", JSON.stringify(filters)); } catch { /* ignora */ }
    render();
  }));
  root.querySelectorAll("[data-mz]").forEach((b) => b.addEventListener("click", () => {
    const a = b.dataset.mz;
    if (a === "fs") { toggleFs(); return; }
    if (a === "reset") view = { k: 1, x: 0, y: 0 };
    else zoomAt(a === "in" ? 1.4 : 1 / 1.4, 200, 200);
    applyView();
  }));

  const stage = q("[data-view]");
  const ptrs = new Map();
  let g = null;           // gesto em andamento: { mode:"pan"|"drag"|"pinch", ... }
  const finish = () => { busy = false; if (dirty) { dirty = false; render(); } };

  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [sx, sy] = toBox(e.clientX, e.clientY);
    zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, sx, sy);
  }, { passive: false });

  stage.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    busy = true;
    const tokEl = e.target.closest && e.target.closest("[data-tok]");
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      g = { mode: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: view.k, x0: view.x, y0: view.y };
      return;
    }
    g = { mode: M.narr && tokEl ? "drag-cand" : "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, tok: tokEl ? tokEl.dataset.tok : null, target: e.target, moved: false };
    try { stage.setPointerCapture(e.pointerId); } catch { /* ignora */ }
  });

  stage.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId) || !g) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.mode === "pinch" && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const [mx, my] = toBox((a.x + b.x) / 2, (a.y + b.y) / 2);
      const nk = Math.max(1, Math.min(4, g.k0 * (d / g.d0))), f = nk / view.k;
      view.x = mx - (mx - view.x) * f; view.y = my - (my - view.y) * f; view.k = nk;
      applyView();
      return;
    }
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.moved) return;
    if (g.mode === "drag-cand" && g.tok) { startGhost(g.tok, e); g.mode = "drag"; }
    if (g.mode === "drag") { moveGhost(e); return; }
    if (g.mode === "pan") {
      const r = rootEl.querySelector(".hg-map-svg").getBoundingClientRect();
      view.x = g.vx + (dx / (r.width || 1)) * 400; view.y = g.vy + (dy / (r.height || 1)) * 400;
      applyView();
    }
  });

  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    const cur = g; if (!ptrs.size) g = null;
    if (!cur) { if (!ptrs.size) finish(); return; }
    if (cur.mode === "drag") { dropGhost(e); finish(); return; }
    if (cur.mode === "pinch") { if (!ptrs.size) finish(); return; }
    if (!cur.moved) {                                    // toque: seleciona região, local ou ficha
      const t = cur.target && cur.target.closest ? cur.target : e.target;
      const tok = t.closest && t.closest("[data-tok]"), pin = t.closest && t.closest("[data-pin]"), reg = t.closest && t.closest("[data-region]");
      if (tok) { const c = ctx.characters().find((x) => x.id === tok.dataset.tok); sel = c && c.region ? { type: "region", id: c.region, tok: c.id } : sel; }
      else if (pin) sel = { type: "pin", id: pin.dataset.pin };
      else if (reg) sel = { type: "region", id: reg.dataset.region };
      busy = false; dirty = false; render(); return;
    }
    if (!ptrs.size) finish();
  };
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", (e) => { ptrs.delete(e.pointerId); g = null; cancelGhost(); finish(); });

  // painel
  root.querySelectorAll("[data-mp-back]").forEach((b) => b.addEventListener("click", () => { sel = { type: "region", id: b.dataset.mpBack }; render(); }));
  root.querySelectorAll("[data-mp-pin]").forEach((b) => b.addEventListener("click", () => { sel = { type: "pin", id: b.dataset.mpPin }; render(); }));
  root.querySelectorAll("[data-mp-tok]").forEach((row) => row.addEventListener("click", (e) => { if (e.target.closest("select")) return; sel = { ...sel, tok: row.dataset.mpTok }; render(); }));
  root.querySelectorAll("[data-mp-move]").forEach((s) => s.addEventListener("change", () => { const c = ctx.characters().find((x) => x.id === s.dataset.mpMove); if (c) setTributeRegion(c, s.value); }));
  root.querySelectorAll("[data-mp-reveal]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.mpReveal, cur = M.cfg.revealed, next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    try { await ctx.api.patchCampaign(M.camp.id, { arenaMap: { ...(M.camp.arenaMap || {}), revealed: next } }); ctx.log(next.includes(id) ? "👁️" : "🌫️", next.includes(id) ? `A região <b>${esc(regionLabel(id))}</b> foi revelada no mapa.` : `A região <b>${esc(regionLabel(id))}</b> voltou para a neblina.`); }
    catch (er) { toast(`⚠ ${esc(errMsg(er))}`); }
  }));
  root.querySelectorAll("[data-mp-block]").forEach((b) => b.addEventListener("click", async () => {
    const id = b.dataset.mpBlock, l = M.locs.find((x) => x.id === id); if (!l) return;
    try { await ctx.api.patchCampaign(M.camp.id, { arenaLocs: M.locs.map((x) => (x.id === id ? { ...x, blocked: !x.blocked } : x)) }); ctx.log(l.blocked ? "🛤️" : "🚫", l.blocked ? `A rota para <b>${esc(l.name)}</b> foi liberada.` : `A rota para <b>${esc(l.name)}</b> foi <b>bloqueada</b>.`); }
    catch (er) { toast(`⚠ ${esc(errMsg(er))}`); }
  }));

  // fichas sem posição: o narrador arrasta para o mapa
  if (M.narr) root.querySelectorAll("[data-tray]").forEach((chip) => chip.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    busy = true;
    startGhost(chip.dataset.tray, e);
    const mv = (ev) => moveGhost(ev);
    const upT = (ev) => { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", upT); dropGhost(ev); busy = false; if (dirty) { dirty = false; render(); } };
    document.addEventListener("pointermove", mv); document.addEventListener("pointerup", upT);
  }));

  // tema do mapa
  const th = q("[data-mt-theme]");
  if (th) {
    th.addEventListener("change", () => {
      const t = THEMES[th.value]; if (!t) return;
      REGIONS.forEach((r) => { q(`[data-mt-biome="${r.id}"]`).value = t.biomes[r.id]; });
      q("[data-mt-volcano]").value = t.volcano || ""; q("[data-mt-river]").value = t.river || ""; q("[data-mt-lake]").value = t.lake || "";
    });
    root.querySelectorAll("[data-mt-biome],[data-mt-volcano],[data-mt-river],[data-mt-lake]").forEach((s) => s.addEventListener("change", () => { th.value = "custom"; }));
    q("[data-mt-save]").addEventListener("click", async () => {
      const biomes = {}; REGIONS.forEach((r) => { biomes[r.id] = q(`[data-mt-biome="${r.id}"]`).value; });
      const am = { ...(M.camp.arenaMap || {}), theme: th.value, biomes, volcano: q("[data-mt-volcano]").value, river: q("[data-mt-river]").value, lake: q("[data-mt-lake]").value };
      try { await ctx.api.patchCampaign(M.camp.id, { arenaMap: am }); ctx.log("🗺️", `<b>${esc(ctx.handle())}</b> mudou o tema do mapa da arena${THEMES[th.value] ? ` para <b>${esc(THEMES[th.value].name)}</b>` : ""}.`); toast("🗺️ Tema do mapa aplicado."); }
      catch (er) { toast(`⚠ ${esc(errMsg(er))}`); }
    });
  }
}

// ---------- arrastar fichas (narrador) ----------
let ghost = null, ghostChar = null, ghostTarget = null;
function startGhost(charId, e){
  const c = ctx.characters().find((x) => x.id === charId); if (!c) return;
  ghostChar = c;
  ghost = document.createElement("div");
  ghost.className = "hg-drag-ghost";
  ghost.innerHTML = `${avatar(c)}<b>${esc(c.fullName)}</b>`;
  document.body.appendChild(ghost);
  moveGhost(e);
}
function moveGhost(e){
  if (!ghost) return;
  ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`;
  const reg = regionAtClient(e.clientX, e.clientY);
  if (reg !== ghostTarget) {
    ghostTarget = reg;
    rootEl.querySelectorAll("[data-region]").forEach((n) => n.classList.toggle("drop-target", n.dataset.region === reg));
  }
}
function dropGhost(e){
  if (!ghost) return;
  const reg = regionAtClient(e.clientX, e.clientY), c = ghostChar;
  cancelGhost();
  if (c && reg) setTributeRegion(c, reg);
}
function cancelGhost(){
  if (ghost) ghost.remove();
  ghost = null; ghostChar = null; ghostTarget = null;
  if (rootEl) rootEl.querySelectorAll(".drop-target").forEach((n) => n.classList.remove("drop-target"));
}
