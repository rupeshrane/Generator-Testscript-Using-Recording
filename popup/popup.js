let generatedRows = [];

const $ = (id) => document.getElementById(id);

/*
 * Get active browser tab
 */
async function getActiveTab() {
  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  return tabs[0];
}

/*
 * Refresh UI
 */
async function refresh() {
  const data = await chrome.storage.local.get(["recorderState", "safeEvents"]);

  const recording = Boolean(data.recorderState?.recording);

  const count = (data.safeEvents || []).length;

  /*
   * Status
   */

  $("status").textContent = recording ? "Recording..." : "Not Recording";

  $("count").textContent = `${count} action${count === 1 ? "" : "s"}`;

  /*
   * Status dot
   */

  const dot = document.querySelector(".status-dot");

  if (recording) {
    dot.style.background = "#dc2626";

    dot.style.boxShadow = "0 0 0 4px #fee2e2";
  } else {
    dot.style.background = "#9ca3af";

    dot.style.boxShadow = "none";
  }

  /*
   * Enable / disable buttons
   */

  $("start").disabled = recording;

  $("stop").disabled = !recording;

  $("generate").disabled = count === 0;

  $("export").disabled = generatedRows.length === 0;
}

/*
 * START RECORDING
 */

$("start").onclick = async () => {
  const tab = await getActiveTab();

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "START_RECORDING",

      /*
       * No Title
       * No ID
       * No Area Path
       * No Assigned To
       * No State
       */

      title: "Recorded Test Case",
    });

    generatedRows = [];

    $("output").innerHTML = "";

    $("generated-status").textContent = "Not Generated";

    await refresh();
  } catch (error) {
    console.error(error);

    alert(
      "Unable to start recording on this page.\n\n" +
        "Please refresh the application page and try again.",
    );
  }
};

/*
 * STOP RECORDING
 */

$("stop").onclick = async () => {
  const tab = await getActiveTab();

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "STOP_RECORDING",
    });

    await refresh();

    if (response && typeof response.count === "number") {
      $("count").textContent = `${response.count} action${
        response.count === 1 ? "" : "s"
      }`;
    }
  } catch (error) {
    console.error(error);

    alert("Unable to stop recording.");
  }
};

/*
 * GENERATE TEST SCRIPT
 *
 * Existing generator remains unchanged.
 */

$("generate").onclick = async () => {
  const data = await chrome.storage.local.get(["safeEvents"]);

  const events = data.safeEvents || [];

  if (!events.length) {
    alert("No recorded actions found.");

    return;
  }

  /*
   * Use automatic title.
   *
   * The title is generated from
   * the recorded application/page.
   */

  const firstEvent = events[0];

  const pageTitle = firstEvent?.page?.title || "Recorded Test Case";

  generatedRows = generateTestCase(events, {
    title: pageTitle,
  });

  renderTestCase(generatedRows, $("output"));

  $("generated-status").textContent = "Generated";

  $("export").disabled = false;
};

/*
 * EXPORT EXCEL
 */

$("export").onclick = () => {
  if (!generatedRows.length) {
    alert("Generate the test script first.");

    return;
  }

  const data = chrome.storage.local.get(["safeEvents"]);

  data.then((result) => {
    const events = result.safeEvents || [];

    const pageTitle = events[0]?.page?.title || "Recorded_Test_Case";

    const safeName = pageTitle
      .replace(/[^a-z0-9]+/gi, "_")
      .replace(/^_+|_+$/g, "");

    try {
      exportTestCaseToExcel(
        generatedRows,

        `${safeName || "Recorded_Test_Case"}.xlsx`,
      );
    } catch (error) {
      alert(error.message);
    }
  });
};

/*
 * DEBUG
 */

$("debug").onclick = async () => {
  const data = await chrome.storage.local.get(["safeEvents"]);

  const events = data.safeEvents || [];

  $("output").innerHTML = `

      <h3>
        Recording Debug
      </h3>

      <p>
        Actual entered values are intentionally
        not recorded.
      </p>

      <pre>${escapeHtml(JSON.stringify(events, null, 2))}</pre>

    `;
};

/*
 * CLEAR RECORDING
 */

$("clear").onclick = async () => {
  generatedRows = [];

  await chrome.storage.local.set({
    safeEvents: [],

    recorderState: {
      recording: false,

      title: "",

      sessionId: null,
    },
  });

  $("output").innerHTML = "";

  $("generated-status").textContent = "Not Generated";

  await refresh();
};

/*
 * HTML escape helper
 */

function escapeHtml(value) {
  const div = document.createElement("div");

  div.textContent = value ?? "";

  return div.innerHTML;
}

/*
 * Initial UI
 */

refresh();
