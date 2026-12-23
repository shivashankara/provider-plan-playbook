import { CheckCircle2, Circle, CircleDot, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUSES, type Priority, type Status, type Task } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";
import { cn } from "@/lib/utils";

import { useTaskDialog } from "./task-dialog";

const PRIORITY_STYLES: Record<Priority, string> = {
  High: "bg-danger-soft text-destructive",
  Medium: "bg-warning-soft text-warning",
  Low: "bg-muted text-muted-foreground",
};

export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
        PRIORITY_STYLES[priority],
        className,
      )}
    >
      {priority}
    </span>
  );
}

const STATUS_STYLES: Record<Status, string> = {
  "Not Started": "text-muted-foreground",
  "In Progress": "text-warning",
  Completed: "text-success",
};

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const Icon = status === "Completed" ? CheckCircle2 : status === "In Progress" ? CircleDot : Circle;
  return <Icon aria-hidden className={cn("size-4 shrink-0", STATUS_STYLES[status], className)} />;
}

export function StatusSelect({ task, className }: { task: Task; className?: string }) {
  const { updateTask } = usePlanner();
  return (
    <Select value={task.status} onValueChange={(v) => updateTask(task.id, { status: v as Status })}>
      <SelectTrigger
        aria-label={`Status of ${task.title}`}
        className={cn("h-8 gap-1.5 px-2.5 text-xs font-medium", STATUS_STYLES[task.status], className)}
      >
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
  );
}

export function TaskActions({ task }: { task: Task }) {
  const { deleteTask } = usePlanner();
  const { openEdit } = useTaskDialog();
  return (
    <div className="flex items-center">
      <Button
        variant="ghost"
        size="icon"
        className="size-7 text-muted-foreground"
        aria-label={`Edit ${task.title}`}
        onClick={() => openEdit(task)}
      >
        <Pencil className="size-3.5" />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:text-destructive"
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>
              "{task.title}" will be removed from your plan. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                deleteTask(task.id);
                toast.success("Task deleted");
              }}
            >
              Delete task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function PageHeader({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{lead}</p>
      </div>
      {children}
    </div>
  );
}

export function EmptyWeek({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-xl border border-dashed bg-card/60 px-6 py-14 text-center">
      <h2 className="text-xl font-bold">Nothing planned this week yet</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        Add your first task to start tracking planned and actual hours.
      </p>
      <Button className="mt-5" onClick={onAdd}>
        Add a task
      </Button>
    </div>
  );
}
