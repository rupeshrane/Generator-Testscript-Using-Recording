(() => {
  const A = window.__TSG_ADAPTER__;
  const P = window.__TSG_PRIVACY__;

  function clean(value) {
    return P.sanitizeText(value);
  }

  function readable(value) {
    return clean(value)
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  function isVisible(element) {
    if (!element || !(element instanceof Element)) {
      return false;
    }

    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.opacity !== "0" &&
      rect.width > 0 &&
      rect.height > 0
    );
  }

  function validLabel(text) {
    if (!text) return false;

    const value = clean(text);

    if (!value) return false;

    // Ignore very large blocks of text.
    if (value.length > 150) return false;

    // Ignore placeholder-like text when a better label is available.
    return true;
  }

  /*
   * 1. Find explicit <label for="inputId">
   */
  function findExplicitLabel(element) {
    if (!element?.id) {
      return null;
    }

    try {
      const labels = document.querySelectorAll("label");

      for (const label of labels) {
        if (!isVisible(label)) continue;

        const htmlFor = label.getAttribute("for");

        if (
          htmlFor &&
          htmlFor === element.id
        ) {
          const text = clean(label.innerText || label.textContent);

          if (validLabel(text)) {
            return {
              text,
              source: "explicit-label-for"
            };
          }
        }
      }
    } catch (error) {
      console.debug("Explicit label lookup failed", error);
    }

    return null;
  }

  /*
   * 2. Find wrapping <label>
   *
   * Example:
   *
   * <label>
   *   Employee Name
   *   <input>
   * </label>
   */
  function findWrappingLabel(element) {
    const label = element.closest("label");

    if (!label || !isVisible(label)) {
      return null;
    }

    // Clone the label and remove the input/control itself.
    // This prevents the control's own text from being considered.
    const clone = label.cloneNode(true);

    clone.querySelectorAll(
      "input, textarea, select, button"
    ).forEach(control => {
      control.remove();
    });

    const text = clean(
      clone.innerText || clone.textContent
    );

    if (validLabel(text)) {
      return {
        text,
        source: "wrapping-label"
      };
    }

    return null;
  }

  /*
   * 3. aria-labelledby
   */
  function findAriaLabelledBy(element) {
    const ids = clean(
      element.getAttribute("aria-labelledby")
    );

    if (!ids) {
      return null;
    }

    const text = ids
      .split(/\s+/)
      .map(id => {
        const labelElement = document.getElementById(id);

        if (
          labelElement &&
          isVisible(labelElement)
        ) {
          return clean(
            labelElement.innerText ||
            labelElement.textContent
          );
        }

        return "";
      })
      .filter(Boolean)
      .join(" ");

    if (validLabel(text)) {
      return {
        text,
        source: "aria-labelledby"
      };
    }

    return null;
  }

  /*
   * 4. Fieldset legend
   *
   * Example:
   *
   * <fieldset>
   *   <legend>Personal Information</legend>
   *   <input>
   * </fieldset>
   */
  function findLegend(element) {
    const fieldset = element.closest("fieldset");

    if (!fieldset) {
      return null;
    }

    const legend = fieldset.querySelector(":scope > legend");

    if (
      legend &&
      isVisible(legend)
    ) {
      const text = clean(
        legend.innerText ||
        legend.textContent
      );

      if (validLabel(text)) {
        return {
          text,
          source: "fieldset-legend"
        };
      }
    }

    return null;
  }

  /*
   * 5. Look for common label CSS classes.
   *
   * Supports common enterprise UI patterns.
   */
  function findClassBasedLabel(container) {
    if (!container) {
      return null;
    }

    const selectors = [
      ":scope > .form-label",
      ":scope > .field-label",
      ":scope > .input-label",
      ":scope > .control-label",
      ":scope > .field-title",
      ":scope > .input-title",
      ":scope > .control-title",
      ":scope > .label",
      ":scope > [class*='form-label' i]",
      ":scope > [class*='field-label' i]",
      ":scope > [class*='input-label' i]",
      ":scope > [class*='control-label' i]",
      ":scope > [class*='field-title' i]",
      ":scope > [class*='input-title' i]",
      ":scope > [class*='control-title' i]"
    ];

    for (const selector of selectors) {
      try {
        const label = container.querySelector(selector);

        if (
          label &&
          label !== container &&
          isVisible(label)
        ) {
          const text = clean(
            label.innerText ||
            label.textContent
          );

          if (validLabel(text)) {
            return {
              text,
              source: "class-based-label"
            };
          }
        }
      } catch (error) {
        // Ignore invalid selector or DOM errors.
      }
    }

    return null;
  }

  /*
   * 6. Search the immediate form group.
   */
  function findFormGroupLabel(element) {
    let current = element;

    for (let level = 0; level < 7; level++) {
      if (!current || current === document.body) {
        break;
      }

      const result = findClassBasedLabel(current);

      if (result) {
        return result;
      }

      /*
       * Look for direct <label> elements in the current container.
       */
      const labels = Array.from(
        current.children || []
      ).filter(child =>
        child.tagName?.toLowerCase() === "label"
      );

      for (const label of labels) {
        if (!isVisible(label)) continue;

        const text = clean(
          label.innerText ||
          label.textContent
        );

        if (validLabel(text)) {
          return {
            text,
            source: "form-group-label"
          };
        }
      }

      current = current.parentElement;
    }

    return null;
  }

  /*
   * 7. Search previous sibling elements.
   *
   * Example:
   *
   * <div>Employee Name</div>
   * <input>
   */
  function findPreviousSiblingLabel(element) {
    let sibling = element.previousElementSibling;

    let count = 0;

    while (sibling && count < 5) {
      if (isVisible(sibling)) {

        // Direct label.
        if (
          sibling.tagName?.toLowerCase() === "label"
        ) {
          const text = clean(
            sibling.innerText ||
            sibling.textContent
          );

          if (validLabel(text)) {
            return {
              text,
              source: "previous-sibling-label"
            };
          }
        }

        // Common label-like element.
        const className = String(
          sibling.className || ""
        ).toLowerCase();

        if (
          className.includes("label") ||
          className.includes("title") ||
          className.includes("caption")
        ) {
          const text = clean(
            sibling.innerText ||
            sibling.textContent
          );

          if (validLabel(text)) {
            return {
              text,
              source: "previous-sibling-text"
            };
          }
        }
      }

      sibling = sibling.previousElementSibling;
      count++;
    }

    return null;
  }

  /*
   * 8. Search nearby text in the parent container.
   */
  function findNearbyLabel(element) {
    let parent = element.parentElement;

    for (let level = 0; level < 5; level++) {

      if (!parent) break;

      const children = Array.from(
        parent.children || []
      );

      const index = children.indexOf(element);

      if (index > 0) {

        for (
          let i = index - 1;
          i >= 0;
          i--
        ) {
          const candidate = children[i];

          if (!isVisible(candidate)) {
            continue;
          }

          const tag = candidate.tagName?.toLowerCase();

          if (
            [
              "label",
              "span",
              "div",
              "p"
            ].includes(tag)
          ) {
            const text = clean(
              candidate.innerText ||
              candidate.textContent
            );

            if (validLabel(text)) {
              return {
                text,
                source: "nearby-label"
              };
            }
          }
        }
      }

      element = parent;
      parent = parent.parentElement;
    }

    return null;
  }

  /*
   * 9. aria-label
   *
   * Used only after real visual labels.
   */
  function findAriaLabel(element) {
    const value = clean(
      element.getAttribute("aria-label")
    );

    if (validLabel(value)) {
      return {
        text: value,
        source: "aria-label"
      };
    }

    return null;
  }

  /*
   * 10. name attribute.
   */
  function findName(element) {
    const value = clean(
      element.getAttribute("name")
    );

    if (validLabel(value)) {
      return {
        text: readable(value),
        source: "name"
      };
    }

    return null;
  }

  /*
   * 11. id attribute.
   */
  function findId(element) {
    const value = clean(
      element.getAttribute("id")
    );

    if (validLabel(value)) {
      return {
        text: readable(value),
        source: "id"
      };
    }

    return null;
  }

  /*
   * 12. Placeholder.
   *
   * VERY IMPORTANT:
   * This is now the LAST fallback.
   */
  function findPlaceholder(element) {
    const value = clean(
      element.getAttribute("placeholder")
    );

    if (validLabel(value)) {
      return {
        text: readable(value),
        source: "placeholder-fallback"
      };
    }

    return null;
  }

  /*
   * Main label resolver.
   */
  function resolveLabel(element) {

    // IMPORTANT:
    // Placeholder is intentionally LAST.

    const strategies = [
      () => findExplicitLabel(element),
      () => findWrappingLabel(element),
      () => findAriaLabelledBy(element),
      () => findLegend(element),
      () => findFormGroupLabel(element),
      () => findPreviousSiblingLabel(element),
      () => findNearbyLabel(element),
      () => findAriaLabel(element),
      () => findName(element),
      () => findId(element),
      () => findPlaceholder(element)
    ];

    for (const strategy of strategies) {
      try {
        const result = strategy();

        if (
          result &&
          validLabel(result.text)
        ) {
          return result;
        }
      } catch (error) {
        console.debug(
          "Label detection strategy failed:",
          error
        );
      }
    }

    return {
      text: "Unnamed Control",
      source: "unknown"
    };
  }

  /*
   * Main element resolver.
   */
  function resolve(target) {

    const element = A.closestControl(target);

    if (
      !element ||
      !A.isVisible(element)
    ) {
      return null;
    }

    const type = A.controlType(element);

    const labelInfo = resolveLabel(element);

    return {
      element,
      type,

      // Final business label.
      label: labelInfo.text,

      // Useful for debugging.
      labelSource: labelInfo.source,

      role: clean(
        element.getAttribute("role")
      ),

      tag: element.tagName.toLowerCase(),

      semantic: P.semanticTarget(element)
    };
  }

  window.__TSG_RESOLVER__ = {
    resolve,
    resolveLabel,
    labelFor: resolveLabel
  };

})();