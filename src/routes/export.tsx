import { createFileRoute } from "@tanstack/react-router";
import { FileSpreadsheet, FileText, Table2, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/task-bits";
import { Button } from "@/components/ui/button";
import { formatHours } from "@/lib/planner";
import { usePlanner } from "@/lib/planner-store";
import { buildReport, type WeeklyReport } from "@/lib/report";
import { downloadCsv, downloadExcel, downloadPdf } from "@/lib/report-download";

export const Route = createFileRoute("/export")({
  head: () => ({
    meta: [
      { title: "Export Report — Weekwise" },
      { name: "description", content: "Download the selected week's productivity report as PDF, Excel or CSV." },
      { property: "og:title", content: "Export Report — Weekwise" },
      { property: "og:description", content: "Download the selected week's productivity report as PDF, Excel or CSV." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExportPage,
});

type Format = {
  id: string;
  name: string;
  about: string;
  icon: LucideIcon;
  run: (report: WeeklyReport) => void | Promise<void>;
};

const FORMATS: Format[] = [
  { id: "pdf", name: "PDF", about: "Weekly productivity summary, ready to print or share.", icon: FileText, run: downloadPdf },
  {
    id: "excel",
    name: "Excel",
    about: "Task details, planned hours, actual hours and status.",
    icon: FileSpreadsheet,
    run: downloadExcel,
  },
  { id: "csv", name: "CSV", about: "Plain task data for any spreadsheet or tool.", icon: Table2, run: downloadCsv },
];

function ExportPage() {
  const { tasks, weekStart } = usePlanner();
  const report = useMemo(() => buildReport(tasks, weekStart), [tasks, weekStart]);
  const [busy, setBusy] = useState<string | null>(null);
  const s = report.summary;

  async function run(format: Format) {
    setBusy(format.id);
    try {
      await format.run(report);
      toast.success(`${format.name} report downloaded`);
    } catch (error) {
      console.error(error);
      toast.error(`The ${format.name} report could not be created. Please try again.`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Export Report" lead={`Download the report for ${report.rangeLabel}.`} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="mb-3 text-base font-bold">What's in the report</h2>
          <dl className="divide-y text-sm">
            <Row label="Week" value={`${report.weekStart} to ${report.weekEnd}`} />
            <Row label="Total planned hours" value={formatHours(s.plannedHours)} />
            <Row label="Total actual hours" value={formatHours(s.actualHours)} />
            <Row label="Completed tasks" value={String(s.completed)} />
            <Row label="Pending tasks" value={String(s.pending)} />
            <Row label="Weekly productivity" value={`${s.completionPct}%`} />
            <Row label="Task-wise progress" value={`${report.rows.length} tasks`} />
          </dl>
        </section>
        <div className="grid content-start gap-3">
          {FORMATS.map((format) => (
            <section
              key={format.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border bg-card p-5 shadow-soft sm:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <format.icon className="size-6" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-bold">{format.name}</h2>
                <p className="text-sm text-muted-foreground">{format.about}</p>
              </div>
              <Button
                className="col-span-2 rounded-full sm:col-span-1"
                disabled={busy !== null}
                onClick={() => void run(format)}
              >
                {busy === format.id ? "Preparing…" : `Download ${format.name}`}
              </Button>
            </section>
          ))}
          {report.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This week has no tasks, so the report will only contain the empty summary.
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono font-medium">{value}</dd>
    </div>
  );
}
