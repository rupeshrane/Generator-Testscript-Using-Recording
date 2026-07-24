(() => {
  let before = null;

  function clean(v) {
    return String(v || "").replace(/\s+/g, " ").trim().slice(0, 500);
  }

  function state() {
    return {
      url: location.href,
      dialogs: Array.from(
        document.querySelectorAll(
          "[role='dialog'], dialog, [aria-modal='true']"
        )
      ).map(x => clean(x.innerText)).filter(Boolean).join(" | "),
      alerts: Array.from(
        document.querySelectorAll(
          "[role='alert'], [role='status'], " +
          "[class*='toast' i], [class*='notification' i]"
        )
      ).map(x => clean(x.innerText)).filter(Boolean).join(" | "),
      title: document.title
    };
  }

  function start() {
    before = state();
  }

  function after(delay = 300) {
    return new Promise(resolve => {
      setTimeout(() => {
        const now = state();
        resolve({
          urlChanged: before?.url !== now.url,
          dialog: now.dialogs !== before?.dialogs ? now.dialogs : "",
          alert: now.alerts !== before?.alerts ? now.alerts : ""
        });
        before = now;
      }, delay);
    });
  }

  window.__TSG_RESPONSE__ = { start, after };
  start();
})();