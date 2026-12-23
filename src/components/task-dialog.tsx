import { createContext, useCallback, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  PRIORITIES,
  STATUSES,
  draftFromTask,
  emptyDraft,
  validateDraft,
  type Priority,
  type Status,
  type Task,
  type TaskDraft,
  type TaskErrors,
} from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";

type TaskDialogContextValue = {
  openNew: (plannedDate?: string) => void;
  openEdit: (task: Task) => void;
};

const TaskDialogContext = createContext<TaskDialogContextValue | null>(null);

export function useTaskDialog(): TaskDialogContextValue {
  const value = useContext(TaskDialogContext);
  if (!value) throw new Error("useTaskDialog must be used inside <TaskDialogProvider>");
  return value;
}

export function TaskDialogProvider({ children }: { children: ReactNode }) {
  const { addTask, updateTask, today, weekStart } = usePlanner();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TaskDraft>(() => emptyDraft(""));
  const [errors, setErrors] = useState<TaskErrors>({});

  const openNew = useCallback(
    (plannedDate?: string) => {
      // Default to today when it falls in the week on screen, otherwise that week's Monday.
      setEditingId(null);
      setDraft(emptyDraft(plannedDate ?? defaultDate(today, weekStart)));
      setErrors({});
      setOpen(true);
    },
    [today, weekStart],
  );

  const openEdit = useCallback((task: Task) => {
    setEditingId(task.id);
    setDraft(draftFromTask(task));
    setErrors({});
    setOpen(true);
  }, []);

  const value = useMemo(() => ({ openNew, openEdit }), [openNew, openEdit]);

  function set<K extends keyof TaskDraft>(key: K, fieldValue: TaskDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: fieldValue }));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (editingId) {
      updateTask(editingId, result.value);
      toast.success("Task updated");
    } else {
      addTask(result.value);
      toast.success("Task added");
    }
    setOpen(false);
  }

  return (
    <TaskDialogContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl">{editingId ? "Edit task" : "New task"}</DialogTitle>
            <DialogDescription>Plan what you'll do, when, and how long it should take.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} noValidate className="grid gap-4">
            <Field id="task-title" label="Task title" error={errors.title}>
              <Input
                id="task-title"
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. React interview preparation"
                maxLength={120}
                aria-invalid={Boolean(errors.title)}
              />
            </Field>
            <Field id="task-description" label="Description">
              <Textarea
                id="task-description"
                value={draft.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Optional notes"
                rows={2}
                maxLength={500}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field id="task-date" label="Planned date" error={errors.plannedDate}>
                <Input
                  id="task-date"
                  type="date"
                  value={draft.plannedDate}
                  onChange={(e) => set("plannedDate", e.target.value)}
                  aria-invalid={Boolean(errors.plannedDate)}
                />
              </Field>
              <Field id="task-allocated" label="Allocated hours" error={errors.allocatedHours}>
                <Input
                  id="task-allocated"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.25}
                  value={draft.allocatedHours}
                  onChange={(e) => set("allocatedHours", e.target.value)}
                  aria-invalid={Boolean(errors.allocatedHours)}
                />
              </Field>
              <Field id="task-actual" label="Actual hours" error={errors.actualHours}>
                <Input
                  id="task-actual"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={0.25}
                  value={draft.actualHours}
                  onChange={(e) => set("actualHours", e.target.value)}
                  aria-invalid={Boolean(errors.actualHours)}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="task-priority" label="Priority">
                <Select value={draft.priority} onValueChange={(v) => set("priority", v as Priority)}>
                  <SelectTrigger id="task-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="task-status" label="Status">
                <Select value={draft.status} onValueChange={(v) => set("status", v as Status)}>
                  <SelectTrigger id="task-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <DialogFooter className="mt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingId ? "Save changes" : "Add task"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </TaskDialogContext.Provider>
  );
}

function defaultDate(today: string, weekStart: string): string {
  if (!weekStart) return today;
  const diffDays = (Date.parse(today) - Date.parse(weekStart)) / 86_400_000;
  return diffDays >= 0 && diffDays < 7 ? today : weekStart;
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
