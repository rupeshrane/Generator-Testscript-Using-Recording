(() => {
  // Privacy boundary:
  // This module intentionally exposes semantic metadata only.
  // It never returns input.value, textarea.value, selected option text,
  // password content, or typed characters.

  function sanitizeText(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
  }

  function safeAttribute(el, name) {
    return sanitizeText(el?.getAttribute?.(name));
  }

  function semanticTarget(el) {
    return {
      tag: el?.tagName?.toLowerCase() || "",
      role: safeAttribute(el, "role"),
      type: safeAttribute(el, "type"),
      id: safeAttribute(el, "id"),
      name: safeAttribute(el, "name"),
      testId: safeAttribute(el, "data-testid") ||
              safeAttribute(el, "data-test-id") ||
              safeAttribute(el, "data-cy")
    };
  }

  window.__TSG_PRIVACY__ = {
    sanitizeText,
    safeAttribute,
    semanticTarget
  };
})();