// Preparação com representantes: regras puras de montagem das equipes (diferença máxima de 1)
export const other = (t) => (t === "r" ? "a" : "r");
export const size = (p, t) => Object.values(p).filter((m) => m.team === t).length;
export const canPick = (p, t) => size(p, t) <= size(p, other(t));
export const canDrop = (p, t) => size(p, t) >= size(p, other(t));
// aplica os pedidos dos representantes; devolve true se alguma equipe mudou
export function applyDraft(c, choices){
  let changed = false;
  ["r", "a"].forEach((t) => {
    const cap = c.cap?.[t], q = choices[cap];
    if (!q || q.a !== "team" || q.lv !== c.lv || !q.want) return;
    const m = c.p[q.want];
    if (!m || q.want === c.cap.r || q.want === c.cap.a) return;
    if (!q.drop && !m.team && canPick(c.p, t)) { m.team = t; changed = true; }
    else if (q.drop && m.team === t && canDrop(c.p, t)) { m.team = ""; changed = true; }
  });
  return changed;
}
