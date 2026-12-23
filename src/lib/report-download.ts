import { reportFilename, summaryLines, TASK_COLUMNS, taskCells, toCsv, type WeeklyReport } from "./report";

// Browser-only: call these from click handlers. The PDF and Excel libraries load on demand.

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function downloadCsv(report: WeeklyReport) {
  downloadBlob(new Blob([`\uFEFF${toCsv(report)}`], { type: "text/csv;charset=utf-8" }), reportFilename(report, "csv"));
}

export async function downloadExcel(report: WeeklyReport) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();

  const summary = workbook.addWorksheet("Summary");
  summary.columns = [{ width: 28 }, { width: 18 }];
  summary.addRow(["Weekly productivity report"]).font = { bold: true, size: 14 };
  summary.addRow([]);
  for (const line of summaryLines(report)) summary.addRow(line);
  summary.getColumn(1).font = { bold: true };

  const sheet = workbook.addWorksheet("Tasks");
  sheet.columns = [
    { width: 13 },
    { width: 34 },
    { width: 40 },
    { width: 11 },
    { width: 14 },
    { width: 15 },
    { width: 14 },
    { width: 12 },
  ];
  sheet.addRow([...TASK_COLUMNS]).font = { bold: true };
  for (const row of report.rows) sheet.addRow(taskCells(row));
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    reportFilename(report, "xlsx"),
  );
}

export async function downloadPdf(report: WeeklyReport) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const s = report.summary;
  const green: [number, number, number] = [31, 92, 70];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...green);
  doc.text("Weekly productivity report", 40, 56);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(90, 90, 90);
  doc.text(`Week of ${report.weekStart} to ${report.weekEnd}`, 40, 76);

  autoTable(doc, {
    startY: 96,
    theme: "grid",
    head: [["Planned hours", "Actual hours", "Completed tasks", "Pending tasks", "Weekly productivity"]],
    body: [[`${s.plannedHours} h`, `${s.actualHours} h`, `${s.completed} of ${s.total}`, String(s.pending), `${s.completionPct}%`]],
    headStyles: { fillColor: green, halign: "center" },
    bodyStyles: { halign: "center", fontSize: 13, fontStyle: "bold", cellPadding: 10 },
    margin: { left: 40, right: 40 },
  });

  const afterSummary = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 160;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(40, 40, 40);
  doc.text("Task-wise progress", 40, afterSummary + 32);

  autoTable(doc, {
    startY: afterSummary + 42,
    head: [["Date", "Task", "Priority", "Status", "Planned", "Actual", "Progress"]],
    body:
      report.rows.length > 0
        ? report.rows.map((r) => [
            r.date,
            r.title,
            r.priority,
            r.status,
            `${r.plannedHours} h`,
            `${r.actualHours} h`,
            `${r.progressPct}%`,
          ])
        : [["", "No tasks planned for this week.", "", "", "", "", ""]],
    headStyles: { fillColor: green },
    styles: { fontSize: 9.5, cellPadding: 6 },
    columnStyles: { 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" } },
    margin: { left: 40, right: 40 },
  });

  downloadBlob(doc.output("blob"), reportFilename(report, "pdf"));
}
