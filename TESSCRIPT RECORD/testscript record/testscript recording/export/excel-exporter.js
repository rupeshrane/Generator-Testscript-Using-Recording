function exportTestCaseToExcel(rows, filename) {
  if (!window.XLSX) {
    throw new Error(
      "SheetJS is missing. Add xlsx.full.min.js beside manifest.json."
    );
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 14 },
    { wch: 18 },
    { wch: 40 },
    { wch: 28 },
    { wch: 10 },
    { wch: 80 },
    { wch: 100 },
    { wch: 30 },
    { wch: 30 },
    { wch: 15 }
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Test Case");

  XLSX.writeFile(
    workbook,
    filename || "Privacy_Safe_Test_Case.xlsx"
  );
}