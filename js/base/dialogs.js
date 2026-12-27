// Avisos e confirmações do próprio site (no lugar de alert() e confirm() do navegador).
//   showAlert(mensagem, opções)   → Promise que resolve quando a pessoa fecha
//   showConfirm(mensagem, opções) → Promise<boolean>
// O texto entra sempre como texto puro (nomes de fichas não viram HTML).
// Um diálogo por vez: se outro for pedido, espera na fila.

let queue = Promise.resolve();

export const showAlert = (message, opts = {}) => enqueue(message, opts, false);
export const showConfirm = (message, opts = {}) => enqueue(message, opts, true);

function enqueue(message, opts, ask){
  const next = queue.then(() => open(message, opts, ask));
  queue = next.catch(() => {});
  return next;
}

const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

// opções: title, sections [{ h, t, strong }], okText, cancelText, sticky (não fecha clicando fora)
function open(message, opts, ask){
  return new Promise((resolve) => {
    const before = document.activeElement;
    const [first, ...rest] = String(message).split("\n\n");

    const overlay = make("div", "modal-overlay rl-dialog");
    const card = make("div", "modal-card confirm-card");
    card.setAttribute("role", "alertdialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "rlDialogTitle");
    card.setAttribute("aria-describedby", "rlDialogBody");

    const bar = make("div", "terminal-bar");
    const dots = make("div", "terminal-dots");
    dots.append(make("span"), make("span"), make("span"));
    const title = make("span", "terminal-title", opts.title || (ask ? "/bin/confirmar" : "/bin/aviso"));
    title.id = "rlDialogTitle";
    bar.append(dots, title);

    const body = make("div", "modal-body");
    const text = make("div");
    text.id = "rlDialogBody";
    text.append(make("p", "confirm-warn", first));
    if (rest.length) text.append(make("p", "confirm-sub", rest.join("\n\n")));
    (opts.sections || []).forEach((s) => {
      const box = make("div", s.strong ? "rl-dialog-sec strong" : "rl-dialog-sec");
      box.append(make("b", "", s.h), make("p", "", s.t));
      text.append(box);
    });

    const actions = make("div", "confirm-actions");
    const ok = make("button", "btn-danger", opts.okText || (ask ? "confirmar" : "entendi"));
    ok.type = "button";
    const cancel = ask ? make("button", "btn-ghost", opts.cancelText || "cancelar") : null;
    if (cancel){ cancel.type = "button"; actions.append(cancel); }
    actions.append(ok);
    body.append(text, actions);
    card.append(bar, body);
    overlay.append(card);

    const close = (result) => {
      window.removeEventListener("keydown", onKey, true);
      overlay.remove();
      if (before && before.isConnected && before.focus) before.focus({ preventScroll: true });
      resolve(result);
    };
    // captura na window: Esc e Enter não chegam nas janelas que estão por baixo
    const onKey = (e) => {
      e.stopPropagation();
      if (e.repeat && e.key !== "Tab") { e.preventDefault(); return; }   // tecla segurada não fecha o aviso
      if (e.key === "Escape") { e.preventDefault(); close(false); }
      else if (e.key === "Tab") {
        e.preventDefault();
        (cancel && document.activeElement === ok ? cancel : ok).focus();
      }
    };
    ok.addEventListener("click", () => close(true));
    if (cancel) cancel.addEventListener("click", () => close(false));
    overlay.addEventListener("click", (e) => { e.stopPropagation(); if (e.target === overlay && !opts.sticky) close(false); });
    window.addEventListener("keydown", onKey, true);
    document.body.append(overlay);
    (cancel || ok).focus({ preventScroll: true });   // nas confirmações, Enter acidental cancela
  });
}
