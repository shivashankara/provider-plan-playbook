import { addDays, format, parseISO, startOfWeek } from "date-fns";

export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const STATUSES = ["Not Started", "In Progress", "Completed"] as const;

export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export type Task = {
  id: string;
  title: string;
  description: string;
  /** yyyy-MM-dd */
  plannedDate: string;
  allocatedHours: number;
  actualHours: number;
  priority: Priority;
  status: Status;
  /** yyyy-MM-dd */
  createdAt: string;
};

export type TaskInput = Omit<Task, "id" | "createdAt">;

export type TaskDraft = {
  title: string;
  description: string;
  plannedDate: string;
  allocatedHours: string;
  actualHours: string;
  priority: Priority;
  status: Status;
};

export type TaskErrors = Partial<Record<"title" | "plannedDate" | "allocatedHours" | "actualHours", string>>;

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function toDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Monday of the week that contains the given day. */
export function weekStartOf(dateKey: string): string {
  return toDateKey(startOfWeek(parseISO(dateKey), { weekStartsOn: 1 }));
}

export function shiftWeek(weekStart: string, weeks: number): string {
  return toDateKey(addDays(parseISO(weekStart), weeks * 7));
}

export function weekEndOf(weekStart: string): string {
  return toDateKey(addDays(parseISO(weekStart), 6));
}

export type WeekDay = { key: string; name: string; short: string; label: string };

/** The seven days of a week, Monday to Sunday. */
export function weekDays(weekStart: string): WeekDay[] {
  const start = parseISO(weekStart);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return {
      key: toDateKey(date),
      name: format(date, "EEEE"),
      short: format(date, "EEE"),
      label: format(date, "d MMM"),
    };
  });
}

export function formatWeekRange(weekStart: string): string {
  const start = parseISO(weekStart);
  const end = addDays(start, 6);
  return `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}`;
}

export function tasksInWeek(tasks: Task[], weekStart: string): Task[] {
  const end = weekEndOf(weekStart);
  return tasks
    .filter((t) => t.plannedDate >= weekStart && t.plannedDate <= end)
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate) || a.createdAt.localeCompare(b.createdAt));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export type Summary = {
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  /** Everything that is not completed yet. */
  pending: number;
  plannedHours: number;
  actualHours: number;
  /** Completed tasks as a share of all tasks, 0–100. */
  completionPct: number;
};

export function summarize(tasks: Task[]): Summary {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "Completed").length;
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  return {
    total,
    completed,
    inProgress,
    notStarted: total - completed - inProgress,
    pending: total - completed,
    plannedHours: round2(tasks.reduce((sum, t) => sum + t.allocatedHours, 0)),
    actualHours: round2(tasks.reduce((sum, t) => sum + t.actualHours, 0)),
    completionPct: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export type DayStats = WeekDay & { tasks: Task[]; summary: Summary };

export function dailyStats(tasks: Task[], weekStart: string): DayStats[] {
  return weekDays(weekStart).map((day) => {
    const dayTasks = tasks.filter((t) => t.plannedDate === day.key);
    return { ...day, tasks: dayTasks, summary: summarize(dayTasks) };
  });
}

export function emptyDraft(plannedDate: string): TaskDraft {
  return {
    title: "",
    description: "",
    plannedDate,
    allocatedHours: "1",
    actualHours: "0",
    priority: "Medium",
    status: "Not Started",
  };
}

export function draftFromTask(task: Task): TaskDraft {
  return {
    title: task.title,
    description: task.description,
    plannedDate: task.plannedDate,
    allocatedHours: String(task.allocatedHours),
    actualHours: String(task.actualHours),
    priority: task.priority,
    status: task.status,
  };
}

/** Checks a task form against the planner's rules. */
export function validateDraft(draft: TaskDraft): { ok: true; value: TaskInput } | { ok: false; errors: TaskErrors } {
  const errors: TaskErrors = {};
  const title = draft.title.trim();
  if (!title) errors.title = "Give the task a title.";

  if (!DATE_KEY.test(draft.plannedDate) || Number.isNaN(parseISO(draft.plannedDate).getTime())) {
    errors.plannedDate = "Pick a planned date.";
  }

  const allocated = draft.allocatedHours.trim() === "" ? Number.NaN : Number(draft.allocatedHours);
  if (!Number.isFinite(allocated) || allocated <= 0) {
    errors.allocatedHours = "Allocated hours must be greater than zero.";
  }

  const actual = draft.actualHours.trim() === "" ? 0 : Number(draft.actualHours);
  if (!Number.isFinite(actual) || actual < 0) {
    errors.actualHours = "Actual hours cannot be negative.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      description: draft.description.trim(),
      plannedDate: draft.plannedDate,
      allocatedHours: round2(allocated),
      actualHours: round2(actual),
      priority: draft.priority,
      status: draft.status,
    },
  };
}

export function formatHours(hours: number): string {
  return `${Number.isInteger(hours) ? hours : hours.toFixed(hours * 10 === Math.round(hours * 10) ? 1 : 2)}h`;
}

/** The example week from the product brief, placed in the given week. */
export function sampleTasks(weekStart: string, today: string): Task[] {
  const days = weekDays(weekStart);
  const rows: Array<[number, string, number, number, Priority, Status]> = [
    [0, "React.js practice", 2, 2, "High", "Completed"],
    [0, "TypeScript", 1, 1.5, "Medium", "Completed"],
    [1, "Node.js learning", 2, 1.5, "Medium", "Completed"],
    [2, "Project development", 3, 2, "High", "In Progress"],
    [3, "Interview preparation", 2, 0, "High", "Not Started"],
    [4, "Coding practice", 2, 0, "Medium", "Not Started"],
    [5, "Mock interview", 2, 0, "High", "Not Started"],
    [6, "Weekly review", 1, 0, "Low", "Not Started"],
  ];
  return rows.map(([dayIndex, title, allocatedHours, actualHours, priority, status], i) => ({
    id: `sample-${i + 1}`,
    title,
    description: "",
    plannedDate: days[dayIndex]?.key ?? weekStart,
    allocatedHours,
    actualHours,
    priority,
    status,
    createdAt: today,
  }));
}
