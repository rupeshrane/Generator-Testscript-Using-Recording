(() => {
  const P = window.__TSG_PRIVACY__;

  function clean(v) { return P.sanitizeText(v); }

  function actionType(info, event) {
    if (!info) return "UNKNOWN";

    if (event.type === "input" && info.type === "textbox") return "ENTER_TEXT";
    if (event.type === "change") {
      if (info.type === "dropdown") return "SELECT_OPTION";
      if (info.type === "checkbox") return event.target.checked ? "CHECK" : "UNCHECK";
      if (info.type === "radio") return "SELECT_RADIO";
    }

    if (event.type === "click") {
      if (info.type === "button") return "CLICK_BUTTON";
      if (info.type === "tab") return "SELECT_TAB";
      if (info.type === "link") return "CLICK_LINK";
      if (info.type === "dropdown") return "OPEN_DROPDOWN";
      if (info.type === "checkbox") return "CHECKBOX_TOGGLE";
      if (info.type === "radio") return "SELECT_RADIO";
      if (info.type === "option") return "SELECT_OPTION";
    }

    return "INTERACTION";
  }

  function actionText(info, type) {
    const label = clean(info?.label || "control");

    switch (type) {
      case "ENTER_TEXT":
        return `Enter information in the ${label} field.`;
      case "SELECT_OPTION":
        return `Select an option in the ${label} field.`;
      case "OPEN_DROPDOWN":
        return `Open the ${label} dropdown.`;
      case "CHECK":
        return `Select the ${label} checkbox.`;
      case "UNCHECK":
        return `Clear the ${label} checkbox.`;
      case "CHECKBOX_TOGGLE":
        return `Change the ${label} checkbox state.`;
      case "SELECT_RADIO":
        return `Select the appropriate ${label} option.`;
      case "CLICK_BUTTON":
        return `Click the ${label} button.`;
      case "SELECT_TAB":
        return `Select the ${label} tab.`;
      case "CLICK_LINK":
        return `Click the ${label} link.`;
      default:
        return `Perform the ${label} action.`;
    }
  }

  function expectedText(info, type, observation = {}) {
    const label = clean(info?.label || "control");

    let base;
    switch (type) {
      case "ENTER_TEXT":
        base = `The ${label} field should accept the entered information and display it correctly.`;
        break;
      case "SELECT_OPTION":
        base = `The ${label} field should display the selected option.`;
        break;
      case "OPEN_DROPDOWN":
        base = `The ${label} dropdown should open and display available options.`;
        break;
      case "CHECK":
        base = `The ${label} checkbox should be selected.`;
        break;
      case "UNCHECK":
        base = `The ${label} checkbox should be cleared.`;
        break;
      case "CHECKBOX_TOGGLE":
        base = `The ${label} checkbox state should be updated successfully.`;
        break;
      case "SELECT_RADIO":
        base = `The selected ${label} option should be marked as selected.`;
        break;
      case "CLICK_BUTTON":
        base = `The ${label} button action should execute successfully.`;
        break;
      case "SELECT_TAB":
        base = `The ${label} tab should become active and the corresponding content should be displayed.`;
        break;
      case "CLICK_LINK":
        base = `The ${label} link should navigate to the expected destination.`;
        break;
      default:
        base = `The ${label} action should complete successfully.`;
    }

    if (observation.alert) base += ` System response: ${observation.alert}`;
    if (observation.dialog) base += ` A dialog should be displayed: ${observation.dialog}`;
    if (observation.urlChanged) base += ` The application should navigate to the expected destination.`;

    return base;
  }

  window.__TSG_ACTION__ = {
    actionType,
    actionText,
    expectedText
  };
})();