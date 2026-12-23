import { formatWeekRange, summarize, tasksInWeek, weekEndOf, type Summary, type Task } from "./planner";

export type ReportRow = {
  date: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  plannedHours: number;
  actualHours: number;
  /** Actual hours as a share of planned hours, 0 and up. */
  progressPct: number;
};

export type WeeklyReport = {
  weekStart: string;
  weekEnd: string;
  rangeLabel: string;
  summary: Summary;
  rows: ReportRow[];
};

export function buildReport(tasks: Task[], weekStart: string): WeeklyReport {
  const weekTasks = tasksInWeek(tasks, weekStart);
  return {
    weekStart,
    weekEnd: weekEndOf(weekStart),
    rangeLabel: formatWeekRange(weekStart),
    summary: summarize(weekTasks),
    rows: weekTasks.map((t) => ({
      date: t.plannedDate,
      title: t.title,
      description: t.description,
      priority: t.priority,
      status: t.status,
      plannedHours: t.allocatedHours,
      actualHours: t.actualHours,
      progressPct:
        t.status === "Completed" ? 100 : Math.min(99, Math.round((t.actualHours / t.allocatedHours) * 100)),
    })),
  };
}

export function summaryLines(report: WeeklyReport): Array<[string, string | number]> {
  const s = report.summary;
  return [
    ["Week start", report.weekStart],
    ["Week end", report.weekEnd],
    ["Total planned hours", s.plannedHours],
    ["Total actual hours", s.actualHours],
    ["Total tasks", s.total],
    ["Completed tasks", s.completed],
    ["Pending tasks", s.pending],
    ["Weekly productivity %", s.completionPct],
  ];
}

export const TASK_COLUMNS = [
  "Date",
  "Task",
  "Description",
  "Priority",
  "Status",
  "Planned hours",
  "Actual hours",
  "Progress %",
] as const;

export function taskCells(row: ReportRow): Array<string | number> {
  return [
    row.date,
    row.title,
    row.description,
    row.priority,
    row.status,
    row.plannedHours,
    row.actualHours,
    row.progressPct,
  ];
}

function csvCell(value: string | number): string {
  let text = String(value);
  // Stop spreadsheet apps from running a cell that starts like a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(report: WeeklyReport): string {
  const lines: string[] = [];
  for (const line of summaryLines(report)) lines.push(line.map(csvCell).join(","));
  lines.push("");
  lines.push(TASK_COLUMNS.join(","));
  for (const row of report.rows) lines.push(taskCells(row).map(csvCell).join(","));
  return `${lines.join("\r\n")}\r\n`;
}

export function reportFilename(report: WeeklyReport, extension: string): string {
  return `weekly-report-${report.weekStart}.${extension}`;
}
