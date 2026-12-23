import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod";

import {
  PRIORITIES,
  STATUSES,
  sampleTasks,
  shiftWeek,
  tasksInWeek,
  toDateKey,
  weekStartOf,
  type Task,
  type TaskInput,
} from "./planner";

const STORAGE_KEY = "weekwise.tasks.v1";

const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  plannedDate: z.string(),
  allocatedHours: z.number(),
  actualHours: z.number(),
  priority: z.enum(PRIORITIES),
  status: z.enum(STATUSES),
  createdAt: z.string(),
});

type PlannerContextValue = {
  /** False until the saved tasks have been read on this device. */
  ready: boolean;
  tasks: Task[];
  weekTasks: Task[];
  today: string;
  weekStart: string;
  setWeekStart: (weekStart: string) => void;
  goToWeek: (offset: number) => void;
  goToThisWeek: () => void;
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, input: Partial<TaskInput>) => void;
  deleteTask: (id: string) => void;
};

const PlannerContext = createContext<PlannerContextValue | null>(null);

function readSaved(): Task[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = z.array(taskSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [today, setToday] = useState("");
  const [weekStart, setWeekStart] = useState("");

  useEffect(() => {
    const todayKey = toDateKey(new Date());
    const thisWeek = weekStartOf(todayKey);
    setToday(todayKey);
    setWeekStart(thisWeek);
    setTasks(readSaved() ?? sampleTasks(thisWeek, todayKey));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Storage can be full or blocked; the planner still works for this visit.
    }
  }, [ready, tasks]);

  const addTask = useCallback((input: TaskInput) => {
    setTasks((prev) => [...prev, { ...input, id: crypto.randomUUID(), createdAt: toDateKey(new Date()) }]);
  }, []);

  const updateTask = useCallback((id: string, input: Partial<TaskInput>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...input } : t)));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const goToWeek = useCallback((offset: number) => {
    setWeekStart((prev) => (prev ? shiftWeek(prev, offset) : prev));
  }, []);

  const goToThisWeek = useCallback(() => {
    setWeekStart(weekStartOf(toDateKey(new Date())));
  }, []);

  const weekTasks = useMemo(() => (weekStart ? tasksInWeek(tasks, weekStart) : []), [tasks, weekStart]);

  const value = useMemo<PlannerContextValue>(
    () => ({
      ready,
      tasks,
      weekTasks,
      today,
      weekStart,
      setWeekStart,
      goToWeek,
      goToThisWeek,
      addTask,
      updateTask,
      deleteTask,
    }),
    [ready, tasks, weekTasks, today, weekStart, goToWeek, goToThisWeek, addTask, updateTask, deleteTask],
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner(): PlannerContextValue {
  const value = useContext(PlannerContext);
  if (!value) throw new Error("usePlanner must be used inside <PlannerProvider>");
  return value;
}
