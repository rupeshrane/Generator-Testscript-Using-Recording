(() => {
  let recording = false;
  let title = "";
  let events = [];
  let lastInput = new Map();
  let lastLogical = null;

  const TEXT_INPUT_WINDOW = 900;
  const CLICK_INPUT_MERGE_WINDOW = 1800;

  chrome.storage.local.get(["recorderState", "safeEvents"]).then((data) => {
    recording = Boolean(data.recorderState?.recording);
    title = data.recorderState?.title || "";
    events = data.safeEvents || [];
  });

  function persist() {
    chrome.storage.local.set({ safeEvents: events });
  }

  function fingerprint(info, section, type) {
    return [section.name, info.type, info.label, type].join("::");
  }

  function shouldDropOrMerge(event) {
    const prev = events.at(-1);
    if (!prev) return false;

    const sameTarget =
      prev.section?.name === event.section?.name &&
      prev.target?.type === event.target?.type &&
      prev.target?.label === event.target?.label;

    const age = event.timestamp - prev.timestamp;

    // Never let repeated input events create duplicate test steps.
    if (
      sameTarget &&
      prev.action?.type === "ENTER_TEXT" &&
      event.action?.type === "ENTER_TEXT" &&
      age < 2000
    ) {
      return true;
    }

    // Click followed immediately by text entry is one business action.
    if (
      sameTarget &&
      prev.action?.type === "CLICK" &&
      event.action?.type === "ENTER_TEXT" &&
      age < CLICK_INPUT_MERGE_WINDOW
    ) {
      events[events.length - 1] = event;
      return true;
    }

    // Opening a dropdown and selecting an option should normally become
    // one meaningful SELECT_OPTION step when the same field is involved.
    if (
      sameTarget &&
      prev.action?.type === "OPEN_DROPDOWN" &&
      event.action?.type === "SELECT_OPTION" &&
      age < CLICK_INPUT_MERGE_WINDOW
    ) {
      events[events.length - 1] = event;
      return true;
    }

    return false;
  }

  async function record(info, type) {
    if (!recording || !info) return;

    const section = window.__TSG_SECTION__.resolve(info.element);
    const observation = await window.__TSG_RESPONSE__.after();

    const event = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      page: {
        title: document.title,
        url: location.href,
      },
      section,
      target: {
        type: info.type,
        label: info.label,
        labelSource: info.labelSource,
        role: info.role,
        tag: info.tag,
        semantic: info.semantic,
      },
      action: {
        type,
        description: window.__TSG_ACTION__.actionText(info, type),
      },
      expected: window.__TSG_ACTION__.expectedText(info, type, observation),
      observation,
    };

    if (shouldDropOrMerge(event)) {
      persist();
      return;
    }

    events.push(event);
    persist();
  }

  document.addEventListener(
    "input",
    (event) => {
      if (!recording) return;

      const info = window.__TSG_RESOLVER__.resolve(event.target);
      if (!info || info.type !== "textbox") return;

      const key = `${info.label}::${info.type}`;
      const now = Date.now();

      if (now - (lastInput.get(key) || 0) < TEXT_INPUT_WINDOW) return;
      lastInput.set(key, now);

      record(info, "ENTER_TEXT");
    },
    true,
  );

  document.addEventListener(
    "change",
    (event) => {
      if (!recording) return;

      const info = window.__TSG_RESOLVER__.resolve(event.target);
      if (!info) return;

      let type = null;

      if (info.type === "dropdown") type = "SELECT_OPTION";
      if (info.type === "checkbox") {
        type = event.target.checked ? "CHECK" : "UNCHECK";
      }
      if (info.type === "radio") type = "SELECT_RADIO";

      if (type) record(info, type);
    },
    true,
  );

  document.addEventListener(
    "click",
    (event) => {
      if (!recording) return;

      const info = window.__TSG_RESOLVER__.resolve(event.target);
      if (!info) return;

      let type = null;

      if (info.type === "button") type = "CLICK_BUTTON";
      else if (info.type === "tab") type = "SELECT_TAB";
      else if (info.type === "link") type = "CLICK_LINK";
      else if (info.type === "dropdown") type = "OPEN_DROPDOWN";
      else if (info.type === "checkbox") type = "CHECKBOX_TOGGLE";
      else if (info.type === "radio") type = "SELECT_RADIO";
      else if (info.type === "option") type = "SELECT_OPTION";

      if (type) {
        window.__TSG_RESPONSE__.start();
        setTimeout(() => record(info, type), 80);
      }
    },
    true,
  );

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "START_RECORDING") {
      recording = true;
      title = message.title || "Recorded Test Case";
      events = [];
      lastInput.clear();

      chrome.storage.local.set({
        recorderState: {
          recording: true,
          title,
          sessionId: crypto.randomUUID(),
        },
        safeEvents: [],
      });

      sendResponse({ ok: true });
    }

    if (message.type === "STOP_RECORDING") {
      recording = false;
      persist();

      chrome.storage.local.set({
        recorderState: {
          recording: false,
          title,
          sessionId: null,
        },
      });

      sendResponse({ ok: true, count: events.length });
    }

    if (message.type === "GET_STATE") {
      sendResponse({
        ok: true,
        recording,
        count: events.length,
      });
    }

    return true;
  });
})();
