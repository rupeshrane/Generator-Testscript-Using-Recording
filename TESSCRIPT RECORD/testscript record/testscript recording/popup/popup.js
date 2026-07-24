let generatedRows = [];

const $ = id => document.getElementById(id);

async function getActiveTab() {
  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });
  return tabs[0];
}

async function refresh() {
  const data = await chrome.storage.local.get([
    "recorderState",
    "safeEvents"
  ]);

  const recording = Boolean(data.recorderState?.recording);
  const count = (data.safeEvents || []).length;

  $("status").textContent = recording
    ? "● Recording"
    : "Not Recording";

  $("status").className = recording ? "recording" : "";
  $("count").textContent = `Recorded steps: ${count}`;
}

$("start").onclick = async () => {
  const title = $("title").value.trim();

  if (!title) {
    alert("Please enter a Test Case Title.");
    return;
  }

  const tab = await getActiveTab();

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "START_RECORDING",
      title
    });

    await refresh();
  } catch (error) {
    alert(
      "The current page could not be connected to the recorder. " +
      "Refresh the application page and try again."
    );
  }
};

$("stop").onclick = async () => {
  const tab = await getActiveTab();

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: "STOP_RECORDING"
    });

    await refresh();
  } catch (error) {
    alert("Unable to stop recording on the current page.");
  }
};

$("generate").onclick = async () => {
  const data = await chrome.storage.local.get(["safeEvents"]);
  const events = data.safeEvents || [];

  if (!events.length) {
    alert("No recording steps found.");
    return;
  }

  generatedRows = generateTestCase(events, {
    id: $("id").value.trim(),
    title: $("title").value.trim(),
    areaPath: $("areaPath").value.trim(),
    assignedTo: $("assignedTo").value.trim(),
    state: $("state").value
  });

  renderTestCase(generatedRows, $("output"));
};

$("export").onclick = () => {
  if (!generatedRows.length) {
    alert("Generate the test case first.");
    return;
  }

  const safeName = (
    $("title").value.trim() || "Generated_Test_Case"
  ).replace(/[^a-z0-9]+/gi, "_");

  try {
    exportTestCaseToExcel(
      generatedRows,
      `${safeName}.xlsx`
    );
  } catch (error) {
    alert(error.message);
  }
};

$("debug").onclick = async () => {
  const data = await chrome.storage.local.get(["safeEvents"]);
  const events = data.safeEvents || [];

  $("output").innerHTML = `
    <h3>Safe Recording Debug</h3>
    <p>Actual field values are intentionally absent.</p>
    <pre>${escapeHtml(JSON.stringify(events, null, 2))}</pre>
  `;
};

$("clear").onclick = async () => {
  generatedRows = [];

  await chrome.storage.local.set({
    safeEvents: [],
    recorderState: {
      recording: false,
      title: "",
      sessionId: null
    }
  });

  $("output").innerHTML = "";
  await refresh();
};

refresh();