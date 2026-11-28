// Lightweight toast + confirm system. Self-contained, no deps.
// Usage:
//   FF.toast.show("Saved.", { type: "success" })
//   await FF.toast.confirm("Delete this?", { confirmLabel: "Delete", danger: true })
//
// Toasts auto-dismiss after 4s by default. Confirms return a Promise<boolean>.

(function () {
  if (!window.FF) window.FF = {};

  // ── Container ────────────────────────────────────────────────
  let container;
  function ensureContainer() {
    if (container) return container;
    container = document.createElement("div");
    container.className = "ff-toast-stack";
    container.setAttribute("role", "status");
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
    return container;
  }

  // ── Toasts ───────────────────────────────────────────────────
  function show(message, opts = {}) {
    const { type = "info", duration = 4000 } = opts;
    const el = document.createElement("div");
    el.className = `ff-toast ff-toast-${type}`;
    const iconName = type === "success" ? "check-circle"
                    : type === "error"   ? "x-circle"
                    : type === "warn"    ? "alert-triangle"
                                         : "info";
    el.innerHTML = `
      <span class="ff-toast-icon">${window.FF?.icon ? FF.icon(iconName, { size: 16 }) : ""}</span>
      <span class="ff-toast-msg"></span>
      <button class="ff-toast-close" aria-label="Close">${window.FF?.icon ? FF.icon("x", { size: 14 }) : "×"}</button>
    `;
    el.querySelector(".ff-toast-msg").textContent = message;
    el.querySelector(".ff-toast-close").addEventListener("click", () => remove(el));
    ensureContainer().appendChild(el);
    requestAnimationFrame(() => el.classList.add("in"));
    if (duration > 0) setTimeout(() => remove(el), duration);
    return el;
  }
  function remove(el) {
    el.classList.add("out");
    setTimeout(() => el.remove(), 220);
  }

  // ── Custom confirm modal ─────────────────────────────────────
  // Returns a Promise that resolves true (confirm) or false (cancel).
  function confirm(message, opts = {}) {
    const lang = window.FF?.lang || "en";
    const T = lang === "ar"
      ? { confirm: "تأكيد", cancel: "إلغاء" }
      : { confirm: "Confirm", cancel: "Cancel" };
    const {
      title = "",
      confirmLabel = T.confirm,
      cancelLabel = T.cancel,
      danger = false,
    } = opts;

    return new Promise((resolve) => {
      const back = document.createElement("div");
      back.className = "ff-confirm-back";
      back.innerHTML = `
        <div class="ff-confirm">
          ${title ? `<h3 class="ff-confirm-title"></h3>` : ""}
          <p class="ff-confirm-msg"></p>
          <div class="ff-confirm-actions">
            <button class="ff-confirm-cancel"></button>
            <button class="ff-confirm-ok${danger ? " danger" : ""}"></button>
          </div>
        </div>`;
      if (title) back.querySelector(".ff-confirm-title").textContent = title;
      back.querySelector(".ff-confirm-msg").textContent = message;
      const okBtn = back.querySelector(".ff-confirm-ok");
      const cancelBtn = back.querySelector(".ff-confirm-cancel");
      okBtn.textContent = confirmLabel;
      cancelBtn.textContent = cancelLabel;

      function close(result) {
        back.classList.add("out");
        document.removeEventListener("keydown", esc);
        setTimeout(() => back.remove(), 180);
        resolve(result);
      }
      function esc(e) {
        if (e.key === "Escape") close(false);
        if (e.key === "Enter") close(true);
      }

      okBtn.addEventListener("click", () => close(true));
      cancelBtn.addEventListener("click", () => close(false));
      back.addEventListener("click", (e) => { if (e.target === back) close(false); });
      document.addEventListener("keydown", esc);

      document.body.appendChild(back);
      requestAnimationFrame(() => {
        back.classList.add("in");
        okBtn.focus();
      });
    });
  }

  window.FF.toast = { show, confirm };
})();
