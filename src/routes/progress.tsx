import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";

import { CompletedVsPendingChart, DailyProductivityChart, PlannedVsActualChart } from "@/components/charts";
import { EmptyWeek, PageHeader, ProgressBar, StatusIcon } from "@/components/task-bits";
import { useTaskDialog } from "@/components/task-dialog";
import { PRIORITIES, dailyStats, formatHours, summarize } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";
import { buildReport } from "@/lib/report";

export const Route = createFileRoute("/progress")({
  head: () => ({
    meta: [
      { title: "Progress Report — Weekwise" },
      { name: "description", content: "Charts and analysis of planned versus actual hours and task completion." },
      { property: "og:title", content: "Progress Report — Weekwise" },
      { property: "og:description", content: "Charts and analysis of planned versus actual hours and task completion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const { tasks, weekTasks, weekStart } = usePlanner();
  const { openNew } = useTaskDialog();
  const summary = useMemo(() => summarize(weekTasks), [weekTasks]);
  const days = useMemo(() => dailyStats(weekTasks, weekStart), [weekTasks, weekStart]);
  const report = useMemo(() => buildReport(tasks, weekStart), [tasks, weekStart]);
  const diff = Math.round((summary.actualHours - summary.plannedHours) * 100) / 100;

  return (
    <>
      <PageHeader title="Progress Report" lead="Planned against actual, day by day and task by task." />
      {summary.total === 0 ? (
        <EmptyWeek onAdd={() => openNew()} />
      ) : (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card title="Weekly completion">
              <p className="font-display text-4xl font-bold">{summary.completionPct}%</p>
              <ProgressBar className="mt-3 h-2" value={summary.completionPct} />
              <p className="mt-2 text-xs text-muted-foreground">
                {summary.completed} completed · {summary.inProgress} in progress · {summary.notStarted} not started
              </p>
            </Card>
            <Card title="Planned vs actual hours">
              <p className="font-display text-4xl font-bold">
                {formatHours(summary.actualHours)}
                <span className="text-xl text-muted-foreground"> / {formatHours(summary.plannedHours)}</span>
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                {diff === 0
                  ? "Exactly on plan."
                  : diff < 0
                    ? `${formatHours(-diff)} of planned time not spent yet.`
                    : `${formatHours(diff)} over what you planned.`}
              </p>
            </Card>
            <Card title="By priority">
              <ul className="grid gap-2">
                {PRIORITIES.map((p) => {
                  const s = summarize(weekTasks.filter((t) => t.priority === p));
                  return (
                    <li key={p} className="grid grid-cols-[4rem_minmax(0,1fr)_3rem] items-center gap-2 text-xs">
                      <span className="font-medium">{p}</span>
                      <ProgressBar value={s.completionPct} />
                      <span className="text-right font-mono text-muted-foreground">
                        {s.completed}/{s.total}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Planned vs actual hours by day">
              <PlannedVsActualChart days={days} />
            </Card>
            <Card title="Completed vs pending tasks">
              <CompletedVsPendingChart days={days} />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Daily progress">
              <ul className="grid gap-3">
                {days.map((d) => (
                  <li key={d.key} className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <span className="font-medium">{d.name}</span>
                    <ProgressBar className="h-2" value={d.summary.completionPct} />
                    <span className="w-28 text-right font-mono text-xs text-muted-foreground">
                      {d.summary.total === 0
                        ? "no tasks"
                        : `${d.summary.completionPct}% · ${d.summary.completed}/${d.summary.total}`}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Daily productivity trend">
              <DailyProductivityChart days={days} />
            </Card>
          </div>

          <Card title="Task-wise progress">
            <ul className="divide-y">
              {report.rows.map((row, i) => {
                const task = weekTasks[i];
                return (
                  <li
                    key={task?.id ?? i}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-sm"
                  >
                    {task ? <StatusIcon status={task.status} /> : null}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.title}</p>
                      <ProgressBar className="mt-1.5" value={row.progressPct} />
                    </div>
                    <span className="w-32 text-right font-mono text-xs text-muted-foreground">
                      {formatHours(row.actualHours)} / {formatHours(row.plannedHours)} · {row.progressPct}%
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft">
      <h2 className="mb-3 text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}
