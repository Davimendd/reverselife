// ============================================================
// Ordenar e filtrar fichas (funções puras, sem DOM).
// Regra fixa: as fichas de quem está logado vêm sempre primeiro.
// ============================================================
export const INJURED_FROM = 25;   // % de dano em que a ficha deixa de ser "estável"

const byName = (a, b) => String(a.fullName || "").localeCompare(String(b.fullName || ""), "pt-BR", { sensitivity: "base" });
const searchKey = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export const isInjured = (pct) => pct >= INJURED_FROM && pct < 100;   // morto não conta como ferido

// opts: { term, sort, mine, injured, district, isMine(c), pct(c) }
// district: null = todos · 0 = sem distrito · 1..12
export function filterAndSort(list, opts){
  const { sort, mine, injured, district, isMine, pct } = opts;
  const term = searchKey(opts.term);
  const out = list.filter((c) =>
    (!term || searchKey(c.fullName).includes(term)) &&
    (!mine || isMine(c)) &&
    (!injured || isInjured(pct(c))) &&
    (district === null || (Number(c.district) || 0) === district));
  const order = {
    nome: byName,
    feridos: (a, b) => pct(b) - pct(a) || byName(a, b),
    saudaveis: (a, b) => pct(a) - pct(b) || byName(a, b)
  }[sort];                       // "padrao": mantém a ordem em que chegam
  return out.sort((a, b) => (isMine(b) ? 1 : 0) - (isMine(a) ? 1 : 0) || (order ? order(a, b) : 0));
}

// grupos de distrito: o seu primeiro; nas ordens por dano, o grupo segue a 1ª ficha dele
export function sortDistrictGroups(groups, { sort, isMine, pct }){
  const has = ([, arr]) => (arr.some(isMine) ? 1 : 0);
  const lead = ([, arr]) => pct(arr.find((c) => !isMine(c)) || arr[0]);
  const num = ([n]) => n || 99;
  return groups.sort((a, b) => has(b) - has(a)
    || (sort === "feridos" ? lead(b) - lead(a) : sort === "saudaveis" ? lead(a) - lead(b) : 0)
    || num(a) - num(b));
}
