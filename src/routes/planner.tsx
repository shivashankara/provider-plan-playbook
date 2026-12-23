import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMemo } from "react";

import { PageHeader, PriorityBadge, ProgressBar, StatusSelect, TaskActions } from "@/components/task-bits";
import { useTaskDialog } from "@/components/task-dialog";
import { Button } from "@/components/ui/button";
import { dailyStats, formatHours } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "Weekly Planner — Weekwise" },
      { name: "description", content: "Plan each day from Monday to Sunday and allocate hours to every task." },
      { property: "og:title", content: "Weekly Planner — Weekwise" },
      { property: "og:description", content: "Plan each day from Monday to Sunday and allocate hours to every task." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Planner,
});

function Planner() {
  const { weekTasks, weekStart, today } = usePlanner();
  const { openNew } = useTaskDialog();
  const days = useMemo(() => dailyStats(weekTasks, weekStart), [weekTasks, weekStart]);

  return (
    <>
      <PageHeader title="Weekly Planner" lead="Monday to Sunday — what you'll do each day and for how long." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {days.map((day) => (
          <section
            key={day.key}
            aria-label={day.name}
            className={cn(
              "flex min-h-56 flex-col rounded-2xl border bg-card p-4 shadow-soft",
              day.key === today && "border-primary ring-1 ring-primary",
            )}
          >
            <header className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold leading-tight">{day.name}</h2>
                <p className="font-mono text-xs text-muted-foreground">{day.label}</p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl font-bold leading-tight">{formatHours(day.summary.plannedHours)}</p>
                <p className="text-[11px] text-muted-foreground">planned</p>
              </div>
            </header>
            <div className="mt-3 flex items-center gap-2">
              <ProgressBar value={day.summary.completionPct} />
              <span className="w-9 text-right font-mono text-[11px] text-muted-foreground">
                {day.summary.completionPct}%
              </span>
            </div>
            <ul className="mt-3 grid gap-2">
              {day.tasks.map((task) => (
                <li key={task.id} className="rounded-xl border bg-background/70 p-2.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-1">
                    <p
                      className={cn(
                        "text-sm font-medium leading-snug",
                        task.status === "Completed" && "text-muted-foreground line-through",
                      )}
                    >
                      {task.title}
                    </p>
                    <TaskActions task={task} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={task.priority} />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatHours(task.actualHours)} / {formatHours(task.allocatedHours)}
                    </span>
                  </div>
                  <StatusSelect task={task} className="mt-2 w-full" />
                </li>
              ))}
            </ul>
            <Button
              variant="ghost"
              size="sm"
              className="mt-auto justify-start pt-3 text-muted-foreground"
              aria-label={`Add task on ${day.name}`}
              onClick={() => openNew(day.key)}
            >
              <Plus className="size-4" />
              Add task
            </Button>
          </section>
        ))}
        <section className="flex min-h-56 flex-col justify-end rounded-2xl bg-highlight p-5 text-highlight-foreground">
          <p className="text-sm font-medium opacity-80">Week total</p>
          <p className="font-display text-5xl font-bold tracking-tighter">
            {formatHours(days.reduce((sum, d) => sum + d.summary.plannedHours, 0))}
          </p>
          <p className="mt-1 text-sm opacity-80">planned across {weekTasks.length} tasks</p>
        </section>
      </div>
    </>
  );
}
