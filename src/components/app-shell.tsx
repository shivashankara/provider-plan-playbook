import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatWeekRange, weekStartOf } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";

import { TaskDialogProvider, useTaskDialog } from "./task-dialog";

const NAV = [
  { to: "/", label: "Dashboard" },
  { to: "/planner", label: "Weekly Planner" },
  { to: "/tasks", label: "Tasks" },
  { to: "/progress", label: "Progress" },
  { to: "/export", label: "Export" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TaskDialogProvider>
      <div className="min-h-screen">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <BrandMark />
              <span className="font-display text-xl font-bold tracking-tight">Weekwise</span>
            </Link>
            <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
              {NAV.map((item) => (
                <NavLink key={item.to} to={item.to} label={item.label} />
              ))}
            </nav>
            <div className="ml-auto">
              <NewTaskButton />
            </div>
          </div>
          <nav aria-label="Main" className="flex gap-1 overflow-x-auto border-t px-3 py-2 md:hidden">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} label={item.label} />
            ))}
          </nav>
        </header>
        <WeekBar />
        <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6">
          <ReadyGate>{children}</ReadyGate>
        </main>
      </div>
    </TaskDialogProvider>
  );
}

function BrandMark() {
  return (
    <span aria-hidden className="flex size-8 items-end justify-center gap-[3px] rounded-lg bg-primary px-1.5 pb-1.5">
      <span className="h-2.5 w-1 rounded-full bg-highlight" />
      <span className="h-3.5 w-1 rounded-full bg-highlight" />
      <span className="h-[18px] w-1 rounded-full bg-highlight" />
      <span className="h-3 w-1 rounded-full bg-highlight" />
    </span>
  );
}

function NavLink({ to, label }: { to: (typeof NAV)[number]["to"]; label: string }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" }}
    >
      {label}
    </Link>
  );
}

function NewTaskButton() {
  const { ready } = usePlanner();
  const { openNew } = useTaskDialog();
  return (
    <Button onClick={() => openNew()} disabled={!ready} className="rounded-full">
      <Plus className="size-4" />
      New task
    </Button>
  );
}

function WeekBar() {
  const { ready, weekStart, today, goToWeek, goToThisWeek } = usePlanner();
  const isThisWeek = ready && weekStart === weekStartOf(today);
  return (
    <div className="border-b bg-card/60">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-2.5 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Week</span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="size-8 rounded-full"
            aria-label="Previous week"
            disabled={!ready}
            onClick={() => goToWeek(-1)}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span data-testid="week-range" className="min-w-44 px-2 text-center font-mono text-sm font-medium">
            {ready ? formatWeekRange(weekStart) : "…"}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8 rounded-full"
            aria-label="Next week"
            disabled={!ready}
            onClick={() => goToWeek(1)}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        {ready && !isThisWeek ? (
          <Button variant="ghost" size="sm" className="rounded-full" onClick={goToThisWeek}>
            Back to this week
          </Button>
        ) : null}
        {isThisWeek ? (
          <span className="rounded-full bg-highlight px-2.5 py-0.5 text-xs font-semibold text-highlight-foreground">
            This week
          </span>
        ) : null}
      </div>
    </div>
  );
}

function ReadyGate({ children }: { children: ReactNode }) {
  const { ready } = usePlanner();
  if (ready) return <>{children}</>;
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Loading your plan">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
