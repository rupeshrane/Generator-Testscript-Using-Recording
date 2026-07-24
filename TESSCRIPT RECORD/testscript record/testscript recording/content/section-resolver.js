(() => {
  const A = window.__TSG_ADAPTER__;
  const P = window.__TSG_PRIVACY__;

  function clean(v) { return P.sanitizeText(v); }

  function headingText(node) {
    if (!node) return "";
    const selectors = [
      ":scope > h1", ":scope > h2", ":scope > h3",
      ":scope > h4", ":scope > h5", ":scope > h6",
      ":scope > legend",
      ":scope > [role='heading']",
      ":scope > [class*='section-title' i]",
      ":scope > [class*='section-header' i]",
      ":scope > [class*='panel-title' i]",
      ":scope > [class*='card-title' i]"
    ];

    for (const selector of selectors) {
      try {
        const text = clean(node.querySelector(selector)?.innerText);
        if (text && text.length <= 150) return text;
      } catch (_) {}
    }
    return "";
  }

  function resolve(el) {
    const sections = [];
    let current = el;
    let depth = 0;

    while (current && depth < 15) {
      if (current.tagName?.toLowerCase() === "fieldset") {
        const legend = clean(current.querySelector("legend")?.innerText);
        if (legend && !sections.includes(legend)) sections.unshift(legend);
      }

      const heading = headingText(current);
      if (heading && !sections.includes(heading)) {
        sections.unshift(heading);
        break;
      }

      current = current.parentElement;
      depth++;
    }

    if (!sections.length) {
      const mainHeading = clean(
        document.querySelector(
          "main h1, main h2, [role='main'] h1, [role='main'] h2"
        )?.innerText
      );
      if (mainHeading) sections.push(mainHeading);
    }

    return {
      name: sections.at(-1) || "General",
      path: sections.length ? sections : ["General"]
    };
  }

  window.__TSG_SECTION__ = { resolve };
})();