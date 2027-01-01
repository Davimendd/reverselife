// Cartão da missão em conjunto (no quadro das Missões Divinas) e a lógica de resgate (usada no Firestore e no modo local).
import { MISSION_TIERS, bloodBonus, isBloodCall, bloodCallText } from "./divine-missions.js";
import { JOINT_BONUS } from "./joint-missions.js";

const words = (v) => (String(v || "").match(/\p{L}+/gu) || []).length;

// Calcula o que muda ao entregar uma parte. Lança erro se a entrega não valer.
export function planJointPart(state, { missionId, part, characterId, character, uid, text }) {
  const mission = state?.mission;
  const key = `p${part}`;
  if (!mission || mission.id !== missionId || state.nextAt <= Date.now() || !mission.parts[part]) throw new Error("MISSION_GONE");
  if (state.done[key]) throw new Error("PART_TAKEN");
  if (Object.values(state.done).some((d) => d.uid === uid || d.characterId === characterId)) throw new Error("ALREADY_IN");
  if (words(text) < MISSION_TIERS[mission.tier].minLetters) throw new Error("MISSION_TOO_SHORT");
  const done = { ...state.done, [key]: { uid, characterId, name: character.fullName || "semideus" } };
  const complete = Object.keys(done).length === mission.parts.length;
  const bonus = complete ? JOINT_BONUS[mission.tier] : 0;
  const blood = bloodBonus(character, mission);
  return {
    state: { ...state, done, last: key, completed: complete },
    blood,
    pay: MISSION_TIERS[mission.tier].reward + blood + bonus,
    bonus,
    partners: complete ? Object.values(state.done).map((d) => d.characterId) : [],
  };
}

export function jointEvents(plan, part, text, player, esc) {
  const { mission, done } = plan.state;
  const tier = MISSION_TIERS[mission.tier];
  const who = esc(done[`p${part}`].name);
  const events = [{ icon: mission.icon, text: `<b>${esc(player)}</b> fez a parte <b>${esc(mission.parts[part].name)}</b> da missão em conjunto <b>${esc(mission.title)}</b> com <b>${who}</b> e recebeu <b>+${tier.reward + plan.blood} dracmas</b>${plan.blood ? " (🩸 chamado de sangue)" : ""}.<br><details><summary>parte e relato</summary><p>${esc(mission.parts[part].task)}</p><blockquote>${esc(String(text).slice(0, 5000))}</blockquote></details>` }];
  if (plan.bonus) events.push({ icon: "🤝", text: `Missão em conjunto <b>${esc(mission.title)}</b> completa! ${Object.values(done).map((d) => `<b>${esc(d.name)}</b>`).join(", ")} receberam mais <b>+${plan.bonus} dracmas</b> cada.` });
  return events;
}

export function jointCardHtml(state, { uid, color, motif, esc, own = [] }) {
  const { mission } = state;
  const done = state.done || {};
  const tier = MISSION_TIERS[mission.tier];
  const count = Object.keys(done).length;
  const total = mission.parts.length;
  const mine = Object.values(done).some((d) => d.uid === uid);
  const heirs = own.filter((c) => isBloodCall(c, mission));
  const call = heirs.length && !mine && !state.completed ? `<p class="divine-blood">🩸 <b>${bloodCallText(mission.godId)}.</b> ${heirs.map((c) => esc(c.fullName)).join(", ")}: +${tier.reward / 2} dracmas na sua parte.</p>` : "";
  const parts = mission.parts.map((p, i) => {
    const d = done[`p${i}`];
    return `<li class="joint-part ${d ? "is-done" : ""}"><b>${esc(p.name)}</b><p>${esc(p.task)}</p>${d ? `<span>✔ feita por ${esc(d.name)}</span>` : mine ? `<span>aguardando outro semideus</span>` : `<button type="button" class="divine-open-mission" data-joint-part="${i}">fazer esta parte</button>`}</li>`;
  }).join("");
  return `<article class="divine-mission ${mission.tier} motif-${motif || "spark"} ${state.completed ? "is-done" : ""}" style="--god:${color}"><span class="divine-sigil" aria-hidden="true">${mission.icon}</span><div class="divine-reward-seal"><b>+${tier.reward}</b><small>por parte</small></div><p class="divine-god">${esc(mission.godName)} convoca ${["uma dupla", "um trio", "um quarteto"][total - 2]}</p><h3>${esc(mission.title)}</h3><span class="divine-tier ${mission.tier}">${tier.label}</span><p class="divine-task">${esc(mission.task)}</p>${call}<p class="joint-pay">Missão em conjunto: <b>+${JOINT_BONUS[mission.tier]}</b> extras para cada um se ${["as duas", "as três", "as quatro"][total - 2]} partes forem feitas antes do tempo acabar. Cada parte é de um jogador diferente, em qualquer ordem.</p><ul class="joint-parts">${parts}</ul><footer class="divine-footer"><span>${state.completed ? "completa · próxima missão em" : `${count}/${total} partes · ${state.extended ? "tempo extra, " : ""}renova em`}</span><b id="divineCountdown"></b><div class="divine-timebar"><i id="divineTimebar"></i></div></footer></article>`;
}

const drafts = {};

export function openJointPart(ctx, mission, part) {
  const esc = ctx.esc;
  const tier = MISSION_TIERS[mission.tier];
  const own = ctx.ownCharacters();
  const key = `${mission.id}:${part}`;
  const overlay = document.createElement("div");
  overlay.className = "divine-modal-overlay";
  overlay.style.setProperty("--god", ctx.godColor(mission.godId));
  overlay.innerHTML = `<section class="divine-modal" role="dialog" aria-modal="true"><header><div><small>${mission.icon} ${esc(mission.title)}</small><h2>${esc(mission.parts[part].name)}</h2></div><button type="button" class="divine-modal-x" aria-label="Fechar">×</button></header><div class="divine-modal-scroll"><p class="divine-modal-task">${esc(mission.parts[part].task)}</p>${own.length ? `<div class="divine-submit"><label for="jointCharacter">Personagem</label><select id="jointCharacter">${own.map((c) => `<option value="${esc(c.id)}">${esc(c.fullName)}${isBloodCall(c, mission) ? ` · 🩸 +${tier.reward / 2}` : ""}</option>`).join("")}</select><label for="jointText">Relato da ação</label><textarea id="jointText" maxlength="5000" placeholder="Conte como seu personagem fez esta parte…">${esc(drafts[key] || "")}</textarea><div class="divine-submit-foot"><small></small><button type="button">enviar minha parte</button></div><p class="divine-modal-error" aria-live="polite"></p></div>` : `<p class="divine-empty">Crie uma ficha Percy Jackson para participar.</p>`}</div></section>`;
  document.body.appendChild(overlay);
  const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  overlay.querySelector(".divine-modal-x").addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  const input = overlay.querySelector("textarea");
  if (!input) return;
  const send = overlay.querySelector(".divine-submit-foot button");
  const counter = overlay.querySelector(".divine-submit-foot small");
  const update = () => {
    const n = words(input.value);
    drafts[key] = input.value;
    counter.textContent = `${n}/${tier.minLetters} palavras`;
    counter.classList.toggle("ready", n >= tier.minLetters);
    send.disabled = n < tier.minLetters;
  };
  input.addEventListener("input", update);
  update();
  send.addEventListener("click", async () => {
    send.disabled = true;
    const error = overlay.querySelector(".divine-modal-error");
    error.textContent = "Enviando…";
    try {
      const r = await ctx.claim(overlay.querySelector("select").value, mission.id, part, input.value);
      close();
      ctx.notice(r.bonus ? `Missão completa! +${r.pay} dracmas (com o bônus de grupo).` : `Parte concluída! +${r.pay} dracmas. O bônus chega quando o grupo terminar.`);
    } catch (err) {
      const messages = { MISSION_GONE: "Esta missão expirou ou foi substituída.", PART_TAKEN: "Outro semideus acabou de fazer esta parte.", ALREADY_IN: "Você já fez uma parte desta missão.", NOT_OWNER: "Use uma ficha sua." };
      error.textContent = messages[err.message] || ctx.describeError(err, "não foi possível enviar sua parte.");
      send.disabled = false;
    }
  });
}
