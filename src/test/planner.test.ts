import { describe, expect, it } from "vitest";

import {
  dailyStats,
  emptyDraft,
  sampleTasks,
  summarize,
  tasksInWeek,
  validateDraft,
  weekDays,
  weekStartOf,
  type Task,
} from "@/lib/planner";
import { buildReport, toCsv } from "@/lib/report";

function task(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "Task",
    description: "",
    plannedDate: "2026-12-28",
    allocatedHours: 2,
    actualHours: 0,
    priority: "Medium",
    status: "Not Started",
    createdAt: "2026-12-23",
    ...overrides,
  };
}

describe("task rules", () => {
  const valid = { ...emptyDraft("2026-12-28"), title: "React Interview Preparation", allocatedHours: "2" };

  it("accepts a task with a title, a planned date and hours above zero", () => {
    expect(validateDraft(valid).ok).toBe(true);
  });

  it("requires a title", () => {
    const result = validateDraft({ ...valid, title: "   " });
    expect(result.ok === false && result.errors.title).toBeTruthy();
  });

  it("requires a planned date", () => {
    const result = validateDraft({ ...valid, plannedDate: "" });
    expect(result.ok === false && result.errors.plannedDate).toBeTruthy();
  });

  it("requires allocated hours greater than zero", () => {
    for (const allocatedHours of ["0", "-1", ""]) {
      const result = validateDraft({ ...valid, allocatedHours });
      expect(result.ok === false && result.errors.allocatedHours).toBeTruthy();
    }
  });

  it("rejects negative actual hours and allows zero", () => {
    const negative = validateDraft({ ...valid, actualHours: "-0.5" });
    expect(negative.ok === false && negative.errors.actualHours).toBeTruthy();
    expect(validateDraft({ ...valid, actualHours: "0" }).ok).toBe(true);
  });
});

describe("weeks", () => {
  it("run from Monday to Sunday", () => {
    expect(weekStartOf("2026-12-23")).toBe("2026-12-21");
    expect(weekStartOf("2026-12-27")).toBe("2026-12-21");
    const days = weekDays("2026-12-21");
    expect(days.map((d) => d.name)).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);
    expect(days.at(-1)?.key).toBe("2026-12-27");
  });

  it("only include tasks planned inside the selected week", () => {
    const tasks = [
      task({ id: "a", plannedDate: "2026-12-20" }),
      task({ id: "b", plannedDate: "2026-12-21" }),
      task({ id: "c", plannedDate: "2026-12-27" }),
      task({ id: "d", plannedDate: "2026-12-28" }),
    ];
    expect(tasksInWeek(tasks, "2026-12-21").map((t) => t.id)).toEqual(["b", "c"]);
  });
});

describe("progress", () => {
  it("counts only completed tasks towards the completion percentage", () => {
    const summary = summarize([
      task({ status: "Completed", allocatedHours: 2, actualHours: 1.5 }),
      task({ status: "In Progress", allocatedHours: 3, actualHours: 2 }),
      task({ status: "Not Started", allocatedHours: 1 }),
      task({ status: "Not Started", allocatedHours: 2 }),
    ]);
    expect(summary).toMatchObject({
      total: 4,
      completed: 1,
      pending: 3,
      plannedHours: 8,
      actualHours: 3.5,
      completionPct: 25,
    });
  });

  it("is zero for a week with no tasks", () => {
    expect(summarize([]).completionPct).toBe(0);
  });

  it("totals planned hours per day and allows several tasks on one day", () => {
    const tasks = sampleTasks("2026-12-21", "2026-12-23");
    const days = dailyStats(tasks, "2026-12-21");
    expect(days[0]?.tasks).toHaveLength(2);
    expect(days[0]?.summary.plannedHours).toBe(3);
    expect(days[0]?.summary.completionPct).toBe(100);
    expect(days[2]?.summary.completionPct).toBe(0);
    expect(summarize(tasks).plannedHours).toBe(15);
  });
});

describe("report", () => {
  it("covers the selected week with its totals and task rows", () => {
    const tasks = [...sampleTasks("2026-12-21", "2026-12-23"), task({ id: "other", plannedDate: "2026-12-30" })];
    const report = buildReport(tasks, "2026-12-21");
    expect(report.weekStart).toBe("2026-12-21");
    expect(report.weekEnd).toBe("2026-12-27");
    expect(report.rows).toHaveLength(8);
    expect(report.summary).toMatchObject({ completed: 3, pending: 5, plannedHours: 15, actualHours: 7 });

    const csv = toCsv(report);
    expect(csv).toContain("Week start,2026-12-21");
    expect(csv).toContain("Week end,2026-12-27");
    expect(csv).toContain("Completed tasks,3");
    expect(csv).toContain("2026-12-21,React.js practice,,High,Completed,2,2,100");
  });

  it("quotes commas and neutralises formula-like text in CSV", () => {
    const report = buildReport([task({ plannedDate: "2026-12-21", title: '=SUM(A1), "x"' })], "2026-12-21");
    expect(toCsv(report)).toContain(`"'=SUM(A1), ""x"""`);
  });
});
