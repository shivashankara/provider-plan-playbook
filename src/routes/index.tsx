import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { DailyProductivityChart, PlannedVsActualChart } from "@/components/charts";
import { EmptyWeek, PageHeader, PriorityBadge, ProgressBar, StatusIcon } from "@/components/task-bits";
import { useTaskDialog } from "@/components/task-dialog";
import { dailyStats, formatHours, summarize } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Weekwise" },
      { name: "description", content: "Your week at a glance: tasks, planned and actual hours, and completion." },
      { property: "og:title", content: "Dashboard — Weekwise" },
      { property: "og:description", content: "Your week at a glance: tasks, planned and actual hours, and completion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { weekTasks, weekStart } = usePlanner();
  const { openNew } = useTaskDialog();
  const summary = useMemo(() => summarize(weekTasks), [weekTasks]);
  const days = useMemo(() => dailyStats(weekTasks, weekStart), [weekTasks, weekStart]);
  const open = weekTasks.filter((t) => t.status !== "Completed");

  return (
    <>
      <PageHeader title="Dashboard" lead="How your week is going, at a glance." />
      {summary.total === 0 ? (
        <EmptyWeek onAdd={() => openNew()} />
      ) : (
        <div className="grid gap-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
            <section className="flex flex-col justify-between rounded-2xl bg-primary p-6 text-primary-foreground shadow-soft">
              <p className="text-sm font-medium opacity-80">Weekly completion</p>
              <p data-testid="completion-pct" className="font-display text-7xl font-bold leading-none tracking-tighter">
                {summary.completionPct}
                <span className="text-4xl opacity-70">%</span>
              </p>
              <div>
                <div className="h-2 overflow-hidden rounded-full bg-primary-foreground/20">
                  <div className="h-full rounded-full bg-highlight" style={{ width: `${summary.completionPct}%` }} />
                </div>
                <p className="mt-2 text-sm opacity-80">
                  {summary.completed} of {summary.total} tasks completed
                </p>
              </div>
            </section>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Stat label="Total tasks" value={String(summary.total)} />
              <Stat label="Completed" value={String(summary.completed)} tone="text-success" />
              <Stat label="Pending" value={String(summary.pending)} tone="text-warning" />
              <Stat label="Planned hours" value={formatHours(summary.plannedHours)} />
              <Stat label="Actual hours" value={formatHours(summary.actualHours)} />
              <Stat
                label="Hours used"
                value={`${summary.plannedHours === 0 ? 0 : Math.round((summary.actualHours / summary.plannedHours) * 100)}%`}
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Planned vs actual hours">
              <PlannedVsActualChart days={days} />
            </Panel>
            <Panel title="Daily productivity">
              <DailyProductivityChart days={days} />
            </Panel>
          </div>

          <Panel
            title="Still to finish"
            action={
              <Link to="/tasks" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Manage tasks
              </Link>
            }
          >
            {open.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everything planned for this week is done.</p>
            ) : (
              <ul className="divide-y">
                {open.map((t) => (
                  <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                    <StatusIcon status={t.status} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.title}</p>
                      <ProgressBar
                        className="mt-1.5 max-w-48"
                        value={Math.round((t.actualHours / t.allocatedHours) * 100)}
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <PriorityBadge priority={t.priority} />
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatHours(t.actualHours)} / {formatHours(t.allocatedHours)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-2 font-display text-3xl font-bold tracking-tight ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
