function generateTestCase(events, metadata = {}) {
  const rows = [];
  let step = 1;

  for (const event of events || []) {
    rows.push({
      ID: metadata.id || "",
      "Work Item Type": "Test Case",
      Title: metadata.title || "Recorded Test Case",
      Section: event.section?.name || "General",
      "Test Step": step++,
      "Step Action": event.action?.description || "Perform the recorded action.",
      "Step Expected": event.expected || "The action should complete successfully.",
      "Area Path": metadata.areaPath || "",
      "Assigned To": metadata.assignedTo || "",
      State: metadata.state || "Design"
    });
  }

  return rows;
}

function renderTestCase(rows, container) {
  if (!rows.length) {
    container.innerHTML = "<p>No test steps recorded.</p>";
    return;
  }

  let html = `
    <table>
      <thead>
        <tr>
          <th>Title</th>
          <th>Section</th>
          <th>Step</th>
          <th>Action</th>
          <th>Expected Action</th>
        </tr>
      </thead>
      <tbody>
  `;

  for (const row of rows) {
    html += `
      <tr>
        <td>${escapeHtml(row.Title)}</td>
        <td>${escapeHtml(row.Section)}</td>
        <td>${row["Test Step"]}</td>
        <td>${escapeHtml(row["Step Action"])}</td>
        <td>${escapeHtml(row["Step Expected"])}</td>
      </tr>
    `;
  }

  html += "</tbody></table>";
  container.innerHTML = html;
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value ?? "";
  return div.innerHTML;
}