import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DayStats } from "@/lib/planner";

const hoursConfig = {
  planned: { label: "Planned hours", color: "var(--chart-1)" },
  actual: { label: "Actual hours", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function PlannedVsActualChart({ days }: { days: DayStats[] }) {
  const data = days.map((d) => ({ day: d.short, planned: d.summary.plannedHours, actual: d.summary.actualHours }));
  return (
    <ChartContainer config={hoursConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} barGap={4}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="planned" fill="var(--color-planned)" radius={[6, 6, 0, 0]} />
        <Bar dataKey="actual" fill="var(--color-actual)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

const productivityConfig = {
  progress: { label: "Daily progress %", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function DailyProductivityChart({ days }: { days: DayStats[] }) {
  const data = days.map((d) => ({ day: d.short, progress: d.summary.completionPct }));
  return (
    <ChartContainer config={productivityConfig} className="aspect-auto h-64 w-full">
      <LineChart data={data} margin={{ top: 8, right: 12 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={36} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line
          type="monotone"
          dataKey="progress"
          stroke="var(--color-progress)"
          strokeWidth={3}
          dot={{ r: 4, fill: "var(--color-progress)" }}
        />
      </LineChart>
    </ChartContainer>
  );
}

const statusConfig = {
  completed: { label: "Completed", color: "var(--chart-1)" },
  pending: { label: "Pending", color: "var(--chart-5)" },
} satisfies ChartConfig;

export function CompletedVsPendingChart({ days }: { days: DayStats[] }) {
  const data = days.map((d) => ({ day: d.short, completed: d.summary.completed, pending: d.summary.pending }));
  return (
    <ChartContainer config={statusConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="completed" stackId="tasks" fill="var(--color-completed)" />
        <Bar dataKey="pending" stackId="tasks" fill="var(--color-pending)" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
