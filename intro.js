// ============================================================
// REVERSE LIFE — abertura antes do login
//
// Roteiro (com som):
//   toque para entrar → zumbido grave + D20 rola e cai no 1
//   → alarme + batimento → o título vira do lado certo (glitch)
//   → "sorte: invertida" → login
//
// - roda uma vez por sessão do navegador (sessionStorage)
// - pode ser pulada: clique/toque, Enter, Espaço ou Esc
// - a tela "toque para entrar" existe porque o navegador só libera
//   áudio depois de um toque; "entrar sem som" silencia só a abertura
//   (não mexe no botão 🔊 do site). Se o som já está desligado no
//   site, ou o sistema pede menos movimento, ela nem aparece
// - se a sessão do usuário for restaurada enquanto roda (ele já
//   estava logado), some rápido, sem atrapalhar
// - ao terminar, remove o elemento do DOM (zero custo depois)
// ============================================================
(function(){
  const REDUCED_MS = 1100;         // duração quando o sistema pede menos movimento
  const MAX_MS = 9000;             // teto de segurança depois que começa
  const root = document.documentElement;
  const el = document.getElementById("rlIntro");
  if (!el) return;

  const seen = () => { try { return sessionStorage.getItem("rl_intro_seen") === "1"; } catch { return false; } };
  const markSeen = () => { try { sessionStorage.setItem("rl_intro_seen", "1"); } catch {} };

  // já viu nesta sessão ou a conta já foi restaurada antes de este script rodar
  if (seen() || window.__rlAuthOk) { clearTimeout(window.__rlIntroTimer); el.remove(); root.classList.remove("rl-intro-on"); return; }

  // o JS carregou: desliga as redes de segurança de CSS/HTML (quem manda agora é este script)
  clearTimeout(window.__rlIntroTimer);
  el.classList.add("js-ready");

  const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const siteMuted = (() => { try { return localStorage.getItem("rl_muted") === "1"; } catch { return false; } })();
  const dieHost = el.querySelector(".rl-intro-die");

  let state = "gate";              // gate → playing → done
  let done = false;
  let S = null, D = null;          // sound.js e dice3d.js (carregados em segundo plano)
  let ctl = null;                  // controle do dado
  let stopDrone = null;
  let wantSound = false, soundArmed = false;
  const timers = [];
  const after = (ms, fn) => { const t = setTimeout(() => { if (!done) fn(); }, ms); timers.push(t); return t; };

  // carrega som e dado enquanto a pessoa ainda está lendo "toque para entrar".
  // se algum falhar, a abertura segue sem ele (o roteiro não depende deles)
  const loadS = import("./sound.js").then((m) => { S = m; }).catch(() => {});
  const loadD = import("./dice3d.js").then((m) => { D = m; }).catch(() => {});
  const loaded = Promise.all([loadS, loadD]);

  function focusLogin(){
    const ov = document.getElementById("usernameOverlay");
    if (!ov || ov.classList.contains("hidden")) return;
    const first = ov.querySelector(".auth-panel.active input");
    if (first) { try { first.focus({ preventScroll: true }); } catch {} }
  }

  // ---------- fim ----------
  function finish(fast){
    if (done) return;
    done = true;
    state = "done";
    timers.forEach(clearTimeout);
    markSeen();
    document.removeEventListener("keydown", onKey, true);
    if (stopDrone) { try { stopDrone(); } catch {} }
    el.classList.add("out");
    if (fast) el.classList.add("fast");
    root.classList.remove("rl-intro-on");
    document.body.classList.add("intro-done");
    setTimeout(() => {
      if (ctl) { try { ctl.destroy(); } catch {} }
      if (S) { try { S.hushAudio(false); } catch {} }
      el.remove();
      focusLogin();
    }, fast ? 220 : 520);
  }

  // ---------- som ----------
  // chamado dentro do toque (iOS exige) e de novo quando o módulo termina de carregar, se estava atrasado
  function armSound(){
    if (soundArmed || !S) return;
    soundArmed = true;
    if (!wantSound) { S.hushAudio(true); return; }
    S.unlockAudio();
    stopDrone = S.playIntroDrone();
  }

  // ---------- roteiro ----------
  function goTitle(){
    el.classList.add("p-title");
    if (S && wantSound) S.playIntroGlitch();
    after(500, () => el.classList.add("p-sub"));
    after(850, () => el.classList.add("p-term"));
    after(850 + 1900, () => finish(false));      // 3 linhas (0,3 s entre elas) + um respiro
  }

  function onLand(){
    el.classList.add("p-land");
    if (S && wantSound) { S.playDeathAlert(); S.playHeartbeat(3); }
    after(700, goTitle);                         // deixa o alarme tocar antes do título virar
  }

  function playDie(){
    el.classList.add("p-die");
    try {
      ctl = D.mountDice(dieHost, { sides: 20, count: 1 });
    } catch (err) {
      console.error("Abertura: falha ao montar o dado", err);
      el.classList.remove("p-die");
      goTitle();
      return;
    }
    after(250, () => {
      ctl.roll([1], { tone: "nat1", duration: 1400 }).then(() => { if (!done) onLand(); });
    });
  }

  function start(withSound){
    if (state !== "gate") return;
    state = "playing";
    wantSound = !!withSound && !siteMuted;
    el.classList.remove("is-gate");
    el.classList.add("is-playing");
    after(MAX_MS, () => finish(false));

    armSound();                                  // se o som ainda não carregou, tenta de novo abaixo
    if (!soundArmed) loadS.then(() => { if (!done) armSound(); });

    if (reduced) { after(0, goTitle); return; }

    // o dado precisa do módulo; se ele demorar mais de 2,5 s, segue direto pro título
    let began = false;
    const go = () => { if (began || done) return; began = true; (D ? playDie : goTitle)(); };
    loadD.then(go);
    after(2500, go);
  }

  // ---------- entrada do usuário ----------
  el.addEventListener("click", (ev) => {
    if (state === "gate") start(!ev.target.closest("#rlGateMute"));
    else if (state === "playing") finish(false);
  });

  function onKey(ev){
    if (ev.repeat) return;
    const k = ev.key;
    if (state === "gate") {
      if (k === "Enter" || k === " ") { ev.preventDefault(); start(true); }
      else if (k === "Escape") { ev.preventDefault(); start(false); }
    } else if (state === "playing") {
      if (k === "Enter" || k === " " || k === "Escape") { ev.preventDefault(); finish(false); }
    }
  }
  document.addEventListener("keydown", onKey, true);

  // a conta já estava logada: sai da frente depressa
  window.addEventListener("rl:auth-ok", () => finish(true), { once: true });

  // ---------- começo ----------
  if (siteMuted || reduced) {
    // sem som ligado no site (ou sem movimento): não há o que liberar, começa direto
    start(false);
  } else {
    // dá foco no botão para quem navega por teclado/leitor de tela
    after(500, () => { const b = document.getElementById("rlGateEnter"); if (b && state === "gate") { try { b.focus({ preventScroll: true }); } catch {} } });
    // aquece os módulos (já pedidos acima); nada mais a fazer até o toque
    loaded.then(() => {});
  }

  if (reduced) timers.push(setTimeout(() => finish(false), REDUCED_MS + 400));
})();
