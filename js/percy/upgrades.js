import { LEVELS, PERKS, PAIRS, levelPerks, levelTitle } from "../base/rules.js";
// Itens especiais: consumíveis de uso único que sobem o nível da ficha (regras puras + janela + animação)
const ATR = { forca: "Força", agilidade: "Agilidade", vigor: "Vigor", carisma: "Carisma", intelecto: "Intelecto" };
const item = (key, price, name, upgrade, desc) => ({ key, group: "especial", tier: 4, price, name, category: "magico", upgrade, desc });
export const SPECIAL_ITEMS = [
  item("up_forca", 380, "Sangue de Titã", { kind: "attr", attr: "forca" }, "Uma gota espessa que faz os músculos arderem."),
  item("up_agilidade", 380, "Pena de Pégaso Primordial", { kind: "attr", attr: "agilidade" }, "Leve demais para cair no chão."),
  item("up_vigor", 380, "Romã do Submundo", { kind: "attr", attr: "vigor" }, "Seis sementes que endurecem o corpo."),
  item("up_carisma", 380, "Espelho de Afrodite", { kind: "attr", attr: "carisma" }, "Quem se vê nele nunca mais fala baixo."),
  item("up_intelecto", 380, "Fio de Pensamento de Atena", { kind: "attr", attr: "intelecto" }, "Um fio prateado que se enrola na têmpora."),
  item("up_vida", 400, "Maçã das Hespérides", { kind: "hp" }, "O fruto dourado guardado pelo dragão Ládon."),
  item("up_arma", 420, "Brasa da Forja de Hefesto", { kind: "weapon" }, "Reforja uma arma sem precisar de bigorna."),
  item("up_poder", 450, "Cálice de Icor Divino", { kind: "power" }, "O sangue dourado dos deuses desperta o que já é seu."),
];

export function upgradeText(u){
  if (u.kind === "attr") return `+1 permanente em ${ATR[u.attr]}`;
  if (u.kind === "hp") return "+10 de vida máxima permanente";
  if (u.kind === "weapon") return "Uma arma sua ganha +1 dado de dano e sobe 1 nível";
  return "Um poder seu sobe 1 nível: +1 dado de dano ou cura, ou efeito mais forte e duradouro";
}

export const addDie = (str) => String(str).replace(/(\d*)d(\d+)/i, (_, n, s) => `${(+n || 1) + 1}d${s}`);

// poder com nível: +1 dado por nível; sem dados, reforça os efeitos (duração, ações, golpes, barreira, redução)
export function boostAct(act, lvl){
  if (!lvl) return act;
  const out = { ...act };
  const dice = ["dmg", "heal", "healS"].filter((k) => /d\d/i.test(out[k] || ""));
  if (dice.length) { dice.forEach((k) => { for (let i = 0; i < lvl; i++) out[k] = addDie(out[k]); }); return out; }
  ["ap", "apSelf", "apAlly", "apOk"].forEach((k) => {
    if (out[k]) out[k] = out[k].map((e) => {
      const f = { ...e };
      [["min", 5], ["acts", 1], ["hits", 1], ["absorb", 8], ["dr", 3]].forEach(([p, n]) => { if (f[p]) f[p] += n * lvl; });
      return f;
    });
  });
  return out;
}
export const canBoost = (entry) => entry.acts.some((a) => JSON.stringify(boostAct(a, 1)) !== JSON.stringify(a));

// devolve o patch da ficha, ou null se o item/alvo não existe mais
export function applyUpgrade(ch, itemId, target){
  const it = (ch.items || []).find((i) => i.id === itemId && i.upgrade && i.quantity > 0);
  if (!it) return null;
  const prev = ch.upgrades || {};
  const up = { picks: { ...prev.picks }, level: (prev.level || 0) + 1, hp: prev.hp || 0, attrs: { ...prev.attrs }, powers: { ...prev.powers } };
  let items = ch.items.map((i) => i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i).filter((i) => i.quantity > 0);
  const { kind, attr } = it.upgrade;
  if (kind === "attr") up.attrs[attr] = (up.attrs[attr] || 0) + 1;
  else if (kind === "hp") up.hp += 10;
  else if (kind === "weapon") {
    if (!items.some((i) => i.id === target && i.atk)) return null;
    items = items.map((i) => i.id === target ? { ...i, upLvl: (i.upLvl || 0) + 1, atk: { ...i.atk, dmg: addDie(i.atk.dmg) } } : i);
  } else {
    if (!target) return null;
    up.powers[target] = (up.powers[target] || 0) + 1;
  }
  return { items, upgrades: up };
}

const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// escolhe o alvo (se preciso), confirma, salva e toca a animação
export function openUpgrade({ character, itemId, powers, save }){
  const it = (character.items || []).find((i) => i.id === itemId);
  if (!it || document.querySelector(".up-veil")) return;
  const kind = it.upgrade.kind, needs = kind === "weapon" || kind === "power";
  const lv = (n) => `nível ${n} → ${n + 1}`;
  const options = kind === "weapon"
    ? (character.items || []).filter((i) => i.atk && /d\d/i.test(i.atk.dmg)).map((i) => ({ v: i.id, n: i.name, l: lv(i.upLvl || 0), x: `${i.atk.dmg} → ${addDie(i.atk.dmg)}` }))
    : kind === "power" ? powers.map((p) => { const n = (character.upgrades?.powers || {})[p.id] || 0; return { v: p.id, n: p.n, l: lv(n), x: p.acts.some((a) => /d\d/i.test(a.dmg || a.heal || a.healS || "")) ? "+1 dado" : "efeito reforçado" }; }) : [];
  const empty = needs && !options.length;
  const veil = document.createElement("div");
  veil.className = "up-veil";
  veil.style.setProperty("--c", lookOf(it.upgrade)[0]);
  const what = kind === "weapon" ? "Escolha a arma" : "Escolha o poder";
  const list = options.map((o, i) => `<label class="up-opt"><input type="radio" name="up-target" value="${h(o.v)}" data-name="${h(o.n)}" ${i ? "" : "checked"}><span><b>${h(o.n)}</b><small>${o.l}</small></span><em>${h(o.x)}</em></label>`).join("");
  veil.innerHTML = `<div class="up-box" role="dialog" aria-modal="true" aria-label="${h(it.name)}">
    <div class="up-head">${specialIcon(it.upgrade)}<h3>${h(it.name)}</h3><p>${h(upgradeText(it.upgrade))}</p></div>
    ${empty ? `<p>Esta ficha não tem ${kind === "weapon" ? "arma" : "poder"} que possa melhorar.</p>` : needs ? `<fieldset class="up-list"><legend>${what}</legend>${list}</fieldset>` : ""}
    <p class="up-next">Nível da ficha <b>${character.upgrades?.level || 0}</b> → <b>${(character.upgrades?.level || 0) + 1}</b><br><small>O item é gasto e a melhoria é permanente.</small></p>
    <div class="up-btns"><button type="button" data-no>Cancelar</button>${empty ? "" : `<button type="button" class="up-go" data-yes>Consumir item</button>`}</div></div>`;
  document.body.appendChild(veil);
  veil.querySelector("[data-no]").onclick = () => veil.remove();
  const yes = veil.querySelector("[data-yes]");
  if (yes) yes.onclick = async () => {
    yes.disabled = true;
    const pick = veil.querySelector('input[name="up-target"]:checked');
    const label = pick ? pick.dataset.name : "";
    try {
      const done = await save(pick ? pick.value : null, label);
      if (!done) { veil.remove(); return; }
      veil.classList.add("play");
      // 1) o medalhão carrega  2) explode  3) o nível vira e o bônus aparece
      const bits = (n, cls) => Array.from({ length: n }, (_, i) => `<i class="${cls}" style="--a:${Math.round(i * 360 / n + Math.random() * 20)}deg;--r:${Math.round(110 + Math.random() * 170)}px;--d:${(Math.random() * .7).toFixed(2)}s"></i>`).join("");
      veil.innerHTML = `<div class="up-show" role="status"><div class="up-rays"></div>${bits(22, "up-in")}<div class="up-charge">${specialIcon(it.upgrade)}</div>
        <div class="up-flash"></div><div class="up-ring"></div><div class="up-ring two"></div>${bits(34, "up-out")}
        <div class="up-reveal"><small>Nível da ficha</small><div class="up-num"><span>${done - 1}</span><span>${done}</span></div><h3>${levelTitle(done)}</h3>${done <= LEVELS.length ? "<p>Um novo dom espera sua escolha na ficha.</p>" : ""}<b>${h(upgradeText(it.upgrade))}${label ? `: ${h(label)}` : ""}</b><em>toque para fechar</em></div></div>`;
      veil.onclick = () => veil.remove();
      setTimeout(() => veil.remove(), 6500);
    } catch (err) { console.error(err); yes.disabled = false; yes.textContent = "erro, tentar de novo"; }
  };
}

// cor e desenho próprios de cada item especial
const LOOK = {
  forca: ["#ff6b5e", "M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12zM10 15a2 3 0 0 0 2 3"],
  agilidade: ["#6fe0d0", "M20 4C10 5 6 11 6 18M4 21l8-8M20 4c0 9-6 13-12 12M10 10h6M9 13h5"],
  vigor: ["#e8558f", "M12 7c-9-3-10 14 0 14s9-17 0-14zM9 7V3l3 2 3-2v4M9 13h.1M13 12h.1M11 16h.1M15 15h.1"],
  carisma: ["#ff9ed6", "M12 3a6 7 0 1 0 0 14a6 7 0 1 0 0-14zM12 17v5M9 20h6M9 9a3 4 0 0 1 3-3"],
  intelecto: ["#7fb0ff", "M4 18c4 0 2-12 8-12s5 9 1 9-3-6 1-7 6 2 6 10M12 3v.1M5 8v.1M19 6v.1"],
  hp: ["#ffd25e", "M12 7c-3-3-8-1-8 5 0 5 4 10 8 8 4 2 8-3 8-8 0-6-5-8-8-5zM12 7c0-3 1-4 4-4"],
  weapon: ["#ff9b45", "M13 2c1 5 6 7 6 12a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-2 2-6 3-9zM12 21c-4-2-2-5 0-7 2 2 4 5 0 7z"],
  power: ["#c58cff", "M6 4h12c0 6-2 9-6 9S6 10 6 4zM12 13v6M8 21h8M9 7h6M12 1v.1"],
};
export const lookOf = (u) => LOOK[u.kind === "attr" ? u.attr : u.kind] || LOOK.power;
export function specialIcon(u){
  const [c, d] = lookOf(u);
  return `<span class="up-gem" style="--c:${c}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></span>`;
}

// faixa de nível no topo da ficha: medalhão, título, trilha e todos os marcos
const tier = (lv) => (lv >= 40 ? "primordial" : lv >= 30 ? "cosmo" : lv >= 20 ? "apo" : lv >= 15 ? "icor" : lv >= 10 ? "ouro" : lv >= 5 ? "prata" : "bronze");
const DOM = {
  lamina: ["#ff7a6b", "M5 19l3-1L20 6V3h-3L5 15zM4 15l5 5"],
  couraca: ["#8fb8ff", "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"],
  mira: ["#ffd25e", "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 1v6M12 17v6M1 12h6M17 12h6"],
  esquiva: ["#6fe0d0", "M4 7h11M2 12h14M6 17h9M15 7l6 5-6 5"],
  foco: ["#c9a0ff", "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z"],
  ritmo: ["#ff9ed6", "M2 12h5l2-6 4 13 3-9 2 2h4"],
  cura: ["#8fe38a", "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"],
  nemesis: ["#ff5470", "M12 2c2 6 7 7 7 13a7 7 0 0 1-14 0c0-6 5-7 7-13zM9 16l6-5"],
  abertura: ["#ff8fa3", "M12 3s6 7 6 12a6 6 0 0 1-12 0c0-5 6-12 6-12z"],
  carrasco: ["#e6e6f0", "M6 6a2.5 2.5 0 1 0 .1 0zM6 18a2.5 2.5 0 1 0 .1 0zM8 8l12 11M8 16L20 5"],
  gigantes: ["#d9a066", "M2 20l7-13 4 7 3-4 6 10z"],
  muralha: ["#a8b8c8", "M3 21V7h4v3h3V7h4v3h3V7h4v14zM10 21v-5h4v5"],
  veu: ["#b79cff", "M3 8c4-4 8 4 12 0s6 0 6 0M3 14c4-4 8 4 12 0s6 0 6 0M5 19c3-2 6 2 9 0"],
  destino: ["#7df0b0", "M5 5h14v14H5zM8.5 8.5v.1M15.5 15.5v.1M12 12v.1M15.5 8.5v.1M8.5 15.5v.1"],
  trovao: ["#ffe45e", "M14 1L5 14h6l-2 9 10-14h-6z"],
};
export const domColor = (k) => DOM[k][0];
export const domIcon = (k) => `<svg class="dom-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${DOM[k][1]}"/></svg>`;

const TIER_NAME = { bronze: "Bronze", prata: "Prata", ouro: "Ouro", icor: "Icor", apo: "Apoteose", cosmo: "Cósmico", primordial: "Primordial" };
const pending = (u) => PAIRS.map((_, i) => i + 1).filter((n) => n <= (u.level || 0) && (u.picks || {})[n] == null);
const times = (have, k) => Math.round((have[k] || 0) / PERKS[k].v);

export function levelBadge(ch, canChoose){
  const u = ch.upgrades || {}, lv = u.level || 0, picks = u.picks || {}, max = LEVELS.length;
  const open = pending(u), n = open[0], have = levelPerks(ch), t = tier(lv);
  // caminho: cada nível vira uma conta com o dom escolhido; mostra o trecho ao redor do nível atual
  const from = Math.max(1, Math.min(lv - 4, max - 6));
  const path = Array.from({ length: 7 }, (_, i) => from + i).map((l) => {
    const k = PAIRS[l - 1][picks[l]], got = l <= lv;
    const cls = k && got ? "got" : got ? "open" : l === lv + 1 ? "next" : "";
    return `<li class="${cls}" ${k && got ? `style="--d:${DOM[k][0]}"` : ""} title="Nível ${l}: ${k && got ? PERKS[k].n : got ? "dom a escolher" : levelTitle(l)}"><i>${k && got ? domIcon(k) : got ? "?" : ""}</i><span>${l}</span></li>`;
  }).join("");
  const got = Object.entries(PERKS).filter(([k]) => have[k]).map(([k, p]) => `<li style="--d:${DOM[k][0]}">${domIcon(k)}<div><b>${p.n}</b><small>${p.d}</small></div>${times(have, k) > 1 ? `<em>×${times(have, k)}</em>` : ""}</li>`).join("");
  const call = !n ? "" : canChoose
    ? `<button type="button" class="lvl-call" data-lvl-open="${n}">${PAIRS[n - 1].map((k) => `<span style="--d:${DOM[k][0]}">${domIcon(k)}</span>`).join("")}<b>Escolher o dom do nível ${n}<small>${open.length > 1 ? `${open.length} escolhas esperando` : "Dois caminhos, só um fica"}</small></b></button>`
    : `<p class="lvl-wait">Dom do nível ${n} aguardando a escolha do dono da ficha.</p>`;
  return `<section class="lvl lvl-${t}">
    <div class="lvl-top"><span class="lvl-medal" style="--p:${Math.round(lv / max * 100)}"><span><b>${lv}</b><small>nível</small></span></span>
      <div><h4>${levelTitle(lv)}</h4><p>${lv ? `Patamar ${TIER_NAME[t]}. ${lv < max ? `A seguir: ${levelTitle(lv + 1)}` : "O topo foi alcançado."}` : "Consuma um item especial para subir de nível e ganhar seu primeiro dom."}</p></div></div>
    <ol class="lvl-path">${path}</ol>
    ${call}
    ${got ? `<ul class="lvl-got">${got}</ul>` : ""}
    <details><summary>Ver todos os níveis e dons</summary><ol class="lvl-all">${LEVELS.map((title, i) => `<li class="${i < lv ? "on" : i === lv ? "next" : ""}"><span>${i + 1}</span><b>${title}</b><div>${PAIRS[i].map((k, s) => `<em class="${picks[i + 1] === s ? "sel" : picks[i + 1] != null ? "lost" : ""}" style="--d:${DOM[k][0]}">${domIcon(k)}${PERKS[k].n}</em>`).join("")}</div></li>`).join("")}</ol></details>
  </section>`;
}

// tela de escolha: toca numa carta, confirma, a outra se desfaz
export function openPerkChoice(ch, n, save){
  if (document.querySelector(".pk-veil, .up-veil")) return;
  const have = levelPerks(ch), back = document.activeElement;
  const veil = document.createElement("div");
  veil.className = "pk-veil";
  veil.innerHTML = `<div class="pk-box" role="dialog" aria-modal="true" aria-labelledby="pk-h">
    <header><span class="pk-num">${n}</span><h3 id="pk-h">${levelTitle(n)}</h3><p>${h(ch.fullName)}, escolha um dom. Ele é seu para sempre e o outro deste nível se perde.</p></header>
    <div class="pk-cards">${PAIRS[n - 1].map((k, i) => { const q = times(have, k); return `<button type="button" class="pk-card" style="--d:${DOM[k][0]}" data-side="${i}" aria-pressed="false">
      <span class="pk-sigil">${domIcon(k)}</span><b>${PERKS[k].n}</b><span>${PERKS[k].d}</span><small>${q ? `Acumula: ×${q} → ×${q + 1}` : "Dom novo"}</small></button>`; }).join('<i class="pk-or">ou</i>')}</div>
    <footer><button type="button" data-no>Decidir depois</button><button type="button" data-yes disabled>Toque em um dom</button></footer></div>`;
  document.body.appendChild(veil);
  const cards = [...veil.querySelectorAll(".pk-card")], yes = veil.querySelector("[data-yes]");
  let side = null;
  const close = () => { veil.remove(); document.removeEventListener("keydown", esc); back?.focus?.(); };
  const esc = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc);
  veil.querySelector("[data-no]").onclick = close;
  cards.forEach((c, i) => c.onclick = () => {
    if (veil.classList.contains("done")) return;
    side = i; veil.classList.add("picking"); veil.style.setProperty("--d", c.style.getPropertyValue("--d"));
    cards.forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
    yes.disabled = false; yes.textContent = `Ficar com ${PERKS[PAIRS[n - 1][i]].n}`;
  });
  yes.onclick = async () => {
    yes.disabled = true;
    try {
      if (!(await save(side))) return close();
      veil.classList.add("done"); yes.textContent = "Dom despertado";
      setTimeout(close, 1800);
    } catch (err) { console.error(err); yes.disabled = false; yes.textContent = "Erro, tentar de novo"; }
  };
  cards[0].focus();
}

// ficha fechada: o nível vira um selo no canto da foto e o título vai para a linha de status,
// para não disputar espaço com o nome
export const levelSeal = (ch) => {
  const u = ch.upgrades || {}, lv = u.level || 0, wait = pending(u).length;
  return `<span class="lvl-chip lvl-${tier(lv)} ${wait ? "wait" : ""}" title="Nível ${lv}${wait ? " · dom esperando escolha" : ""}">${lv}</span>`;
};
export const levelName = (ch) => {
  const u = ch.upgrades || {}, lv = u.level || 0, wait = pending(u).length;
  return `<span class="lvl-name"><span class="lvl-name-n">Nv. ${lv} </span>${levelTitle(lv)}${wait ? " <em>escolher dom</em>" : ""}</span>`;
};
