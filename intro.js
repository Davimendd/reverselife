// ============================================================
// REVERSE LIFE — abertura antes do login
// - roda uma vez por sessão do navegador (sessionStorage)
// - pode ser pulada: clique/toque, Enter, Espaço ou Esc
// - se a sessão do usuário for restaurada enquanto roda
//   (ele já estava logado), some rápido, sem atrapalhar
// - ao terminar, remove o elemento do DOM (zero custo depois)
// ============================================================
(function(){
  const INTRO_MS = 2900;          // duração total antes do fade-out
  const REDUCED_MS = 1100;        // quando o sistema pede menos movimento
  const root = document.documentElement;
  const el = document.getElementById("rlIntro");
  if (!el) return;

  const seen = () => { try { return sessionStorage.getItem("rl_intro_seen") === "1"; } catch { return false; } };
  const markSeen = () => { try { sessionStorage.setItem("rl_intro_seen", "1"); } catch {} };

  // já viu nesta sessão ou a conta já foi restaurada antes de este script rodar
  if (seen() || window.__rlAuthOk) { el.remove(); root.classList.remove("rl-intro-on"); return; }

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let done = false, timer = null;

  function focusLogin(){
    const ov = document.getElementById("usernameOverlay");
    if (!ov || ov.classList.contains("hidden")) return;
    const first = ov.querySelector(".auth-panel.active input");
    if (first) { try { first.focus({ preventScroll: true }); } catch {} }
  }

  function finish(fast){
    if (done) return;
    done = true;
    clearTimeout(timer);
    markSeen();
    document.removeEventListener("keydown", onKey, true);
    el.classList.add("out");
    if (fast) el.classList.add("fast");
    root.classList.remove("rl-intro-on");
    document.body.classList.add("intro-done");
    setTimeout(() => { el.remove(); focusLogin(); }, fast ? 220 : 520);
  }

  function onKey(ev){
    if (ev.key === "Enter" || ev.key === " " || ev.key === "Escape") { ev.preventDefault(); finish(false); }
  }

  el.addEventListener("click", () => finish(false));
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("rl:auth-ok", () => finish(true), { once: true });

  timer = setTimeout(() => finish(false), reduced ? REDUCED_MS : INTRO_MS);
})();
