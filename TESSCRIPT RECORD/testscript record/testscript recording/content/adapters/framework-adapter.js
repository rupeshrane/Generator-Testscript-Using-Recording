(() => {
  function clean(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  }

  function isVisible(el) {
    if (!el || !(el instanceof Element)) return false;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.opacity !== "0" &&
      rect.width > 0 &&
      rect.height > 0;
  }

  function closestControl(target) {
    if (!(target instanceof Element)) return null;

    const selectors = [
      "input",
      "textarea",
      "select",
      "button",
      "a",
      "[contenteditable='true']",
      "[role='button']",
      "[role='textbox']",
      "[role='combobox']",
      "[role='listbox']",
      "[role='checkbox']",
      "[role='radio']",
      "[role='tab']",
      "[role='option']"
    ];

    const direct = target.closest(selectors.join(","));
    if (direct) return direct;

    // Common custom-control pattern:
    // clickable child nested inside a component with role/aria attributes.
    let current = target;
    for (let i = 0; current && i < 6; i++, current = current.parentElement) {
      if (
        current.hasAttribute("aria-label") ||
        current.hasAttribute("aria-labelledby") ||
        current.hasAttribute("aria-haspopup") ||
        current.hasAttribute("data-testid") ||
        current.hasAttribute("data-test-id")
      ) {
        return current;
      }
    }
    return null;
  }

  function controlType(el) {
    if (!el) return "unknown";

    const tag = el.tagName.toLowerCase();
    const role = clean(el.getAttribute("role")).toLowerCase();
    const type = clean(el.getAttribute("type")).toLowerCase();

    if (tag === "textarea" || el.isContentEditable || role === "textbox") return "textbox";
    if (tag === "select" || role === "combobox" || role === "listbox") return "dropdown";
    if (tag === "input") {
      if (type === "checkbox") return "checkbox";
      if (type === "radio") return "radio";
      return "textbox";
    }
    if (role === "checkbox") return "checkbox";
    if (role === "radio") return "radio";
    if (role === "tab") return "tab";
    if (tag === "button" || role === "button") return "button";
    if (tag === "a") return "link";
    if (role === "option") return "option";

    return "custom";
  }

  window.__TSG_ADAPTER__ = {
    clean,
    isVisible,
    closestControl,
    controlType
  };
})();