import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { Search } from "lucide-react";

import { PageHeader, PriorityBadge, StatusSelect, TaskActions } from "@/components/task-bits";
import { useTaskDialog } from "@/components/task-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PRIORITIES, STATUSES, formatHours } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";

type TaskSearch = { q?: string; status?: string; priority?: string; scope?: string };

function text(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

export const Route = createFileRoute("/tasks")({
  validateSearch: (search: Record<string, unknown>): TaskSearch => {
    const result: TaskSearch = {};
    const q = text(search["q"]);
    const status = text(search["status"]);
    const priority = text(search["priority"]);
    const scope = text(search["scope"]);
    if (q) result.q = q;
    if (status) result.status = status;
    if (priority) result.priority = priority;
    if (scope) result.scope = scope;
    return result;
  },
  head: () => ({
    meta: [
      { title: "Tasks — Weekwise" },
      { name: "description", content: "Create, edit and delete tasks, and update their status, hours and priority." },
      { property: "og:title", content: "Tasks — Weekwise" },
      { property: "og:description", content: "Create, edit and delete tasks, and update their status, hours and priority." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tasks,
});

const ANY = "any";

function Tasks() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { tasks, weekTasks } = usePlanner();
  const { openNew } = useTaskDialog();

  const allWeeks = search.scope === "all";
  const source = allWeeks
    ? [...tasks].sort((a, b) => b.plannedDate.localeCompare(a.plannedDate))
    : weekTasks;
  const query = (search.q ?? "").trim().toLowerCase();
  const rows = source.filter(
    (t) =>
      (!search.status || t.status === search.status) &&
      (!search.priority || t.priority === search.priority) &&
      (!query || t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)),
  );

  function setFilter(key: keyof TaskSearch, value: string | undefined) {
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value) next[key] = value;
        else delete next[key];
        return next;
      },
    });
  }

  return (
    <>
      <PageHeader title="Tasks" lead="Create, edit and delete tasks, and keep their status and hours up to date." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search tasks"
            placeholder="Search tasks"
            className="bg-card pl-9"
            value={search.q ?? ""}
            onChange={(e) => setFilter("q", e.target.value || undefined)}
          />
        </div>
        <Select value={search.status ?? ANY} onValueChange={(v) => setFilter("status", v === ANY ? undefined : v)}>
          <SelectTrigger aria-label="Filter by status" className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any status</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={search.priority ?? ANY} onValueChange={(v) => setFilter("priority", v === ANY ? undefined : v)}>
          <SelectTrigger aria-label="Filter by priority" className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any priority</SelectItem>
            {PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={allWeeks ? "all" : "week"} onValueChange={(v) => setFilter("scope", v === "all" ? "all" : undefined)}>
          <SelectTrigger aria-label="Which weeks to show" className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">Selected week</SelectItem>
            <SelectItem value="all">All weeks</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Task</TableHead>
              <TableHead>Planned date</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead className="text-right">Allocated</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-20">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center">
                  <p className="text-sm text-muted-foreground">
                    {source.length === 0 ? "No tasks here yet." : "No tasks match these filters."}
                  </p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => openNew()}>
                    Add a task
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="max-w-72">
                    <p className="truncate font-medium">{task.title}</p>
                    {task.description ? (
                      <p className="truncate text-xs text-muted-foreground">{task.description}</p>
                    ) : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-xs">
                    {format(parseISO(task.plannedDate), "EEE, d MMM yyyy")}
                  </TableCell>
                  <TableCell>
                    <PriorityBadge priority={task.priority} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{formatHours(task.allocatedHours)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{formatHours(task.actualHours)}</TableCell>
                  <TableCell>
                    <StatusSelect task={task} className="w-36" />
                  </TableCell>
                  <TableCell>
                    <TaskActions task={task} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Showing {rows.length} of {source.length} tasks
      </p>
    </>
  );
}
