import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Plus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/EmptyState";
import { GlucoseBadge } from "@/components/GlucoseBadge";
import { PageHeading } from "@/components/PageHeading";
import { Pagination } from "@/components/Pagination";
import { QueryError } from "@/components/QueryError";
import { SlotIcon } from "@/components/readings/SlotIcon";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, queryKeys } from "@/lib/api";
import { SLOT_META } from "@/lib/constants";
import {
  formatDateCompact,
  formatDateLong,
  formatDateRange,
  formatDayShort,
  formatMonthYear,
  getPreviousMonthRange,
  getTodayString,
  isFutureDateOnly,
  isValidDateOnly,
  startOfMonth,
} from "@/lib/dates";
import type { ReportType } from "@/lib/types";

const REPORT_TABS: Array<{ value: ReportType; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "month-to-date", label: "Month to date" },
  { value: "monthly", label: "Monthly" },
];

const PAGE_SIZE = 10;

const REPORT_LABELS: Record<ReportType, string> = {
  daily: "Daily report",
  "month-to-date": "Month-to-date report",
  monthly: "Monthly report",
};

interface TrendPoint {
  date: string;
  label: string;
  fullDate: string;
  average: number;
  count: number;
}

interface TooltipEntry {
  value?: number | string;
  payload?: TrendPoint;
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: TooltipEntry[] }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-border/80 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur">
      <p className="text-[11px] font-medium text-muted-foreground">{point.fullDate}</p>
      <p className="mt-0.5 font-display text-base font-extrabold text-violet-700">
        {point.average.toFixed(1)}{" "}
        <span className="text-[11px] font-medium text-muted-foreground">mg/dL average</span>
      </p>
      <p className="text-[11px] text-muted-foreground">
        {point.count} reading{point.count === 1 ? "" : "s"}
      </p>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Loading summary">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-[132px] rounded-3xl" />
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const today = getTodayString();
  const [date, setDate] = useState(today);
  const [tab, setTab] = useState<ReportType>("daily");
  const [page, setPage] = useState(1);

  const reportQuery = useQuery({
    queryKey: queryKeys.report(tab, date),
    queryFn: () => api.reports.get(tab, date),
  });

  const report = reportQuery.data?.report;
  const totalReadings = report?.readings.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalReadings / PAGE_SIZE));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedReadings = useMemo(() => {
    if (!report) return [];
    const start = (page - 1) * PAGE_SIZE;
    return report.readings.slice(start, start + PAGE_SIZE);
  }, [report, page]);

  const range = useMemo(() => {
    if (tab === "daily") return { startDate: date, endDate: date };
    if (tab === "month-to-date") return { startDate: startOfMonth(date), endDate: date };
    return getPreviousMonthRange(date);
  }, [tab, date]);

  const contextTitle =
    tab === "daily"
      ? formatDateLong(date)
      : tab === "month-to-date"
        ? `${formatDateRange(range.startDate, range.endDate)} · month to date`
        : `${formatMonthYear(range.startDate)} · previous calendar month`;

  const trendData = useMemo<TrendPoint[]>(() => {
    if (!report || tab === "daily") return [];
    const totals = new Map<string, { sum: number; count: number }>();
    for (const reading of report.readings) {
      const current = totals.get(reading.date) ?? { sum: 0, count: 0 };
      current.sum += reading.glucoseValue;
      current.count += 1;
      totals.set(reading.date, current);
    }
    return Array.from(totals.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([readingDate, total]) => ({
        date: readingDate,
        label: formatDayShort(readingDate),
        fullDate: formatDateCompact(readingDate),
        average: Math.round((total.sum / total.count + Number.EPSILON) * 10) / 10,
        count: total.count,
      }));
  }, [report, tab]);

  const handleDateChange = (value: string) => {
    setPage(1);
    if (!value) {
      setDate(today);
      return;
    }
    if (isValidDateOnly(value) && !isFutureDateOnly(value)) setDate(value);
  };

  const emptyCopy =
    tab === "daily"
      ? {
          title: "No readings on this day",
          description: `Nothing was logged on ${formatDateLong(date)}. Add a reading for this date or choose another day to see its report.`,
        }
      : tab === "month-to-date"
        ? {
            title: "No readings this month yet",
            description: `There are no readings from ${formatDateRange(range.startDate, range.endDate)}. Add your first one to start this month's report.`,
          }
        : {
            title: "No readings last month",
            description: `There are no readings for ${formatMonthYear(range.startDate)}. Once you log readings in a month, its full report will appear here.`,
          };

  return (
    <div className="animate-fade-up space-y-6">
      <PageHeading
        eyebrow="Insights"
        title="Reports"
        description="See daily, month-to-date, and previous-month summaries at a glance. Every calculation uses only your readings."
      />

      {/* Report controls */}
      <Card>
        <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={tab}
            onValueChange={(value) => {
              setTab(value as ReportType);
              setPage(1);
            }}
          >
            <TabsList className="w-full sm:w-auto">
              {REPORT_TABS.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <Label
              htmlFor="report-date"
              className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-muted-foreground"
            >
              <CalendarDays className="h-4 w-4 text-violet-500" />
              Report date
            </Label>
            <Input
              id="report-date"
              type="date"
              value={date}
              max={today}
              onChange={(event) => handleDateChange(event.target.value)}
              className="sm:w-48"
            />
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-border/70">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-500">
              {REPORT_LABELS[tab]}
            </p>
            <p className="text-sm font-semibold text-foreground">{contextTitle}</p>
          </div>
        </div>
        <p className="pl-12 text-[11px] text-muted-foreground sm:pl-0">Calculated from your readings only.</p>
      </div>

      {reportQuery.isLoading ? (
        <div className="space-y-6">
          <SummarySkeleton />
          <Card>
            <div className="space-y-4 p-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-4/5" />
            </div>
          </Card>
        </div>
      ) : reportQuery.isError || !report ? (
        <QueryError
          message="We could not build this report. Please try again."
          onRetry={() => reportQuery.refetch()}
          className="bg-white"
        />
      ) : (
        <>
          <section aria-label="Report summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Highest reading"
              icon={TrendingUp}
              tone="pink"
              value={report.highest ?? "—"}
              unit={report.highest !== null ? "mg/dL" : undefined}
              hint={report.count > 0 ? "The highest value in this period." : "No readings in this period."}
            />
            <StatCard
              label="Lowest reading"
              icon={TrendingDown}
              tone="sky"
              value={report.lowest ?? "—"}
              unit={report.lowest !== null ? "mg/dL" : undefined}
              hint={report.count > 0 ? "The lowest value in this period." : "No readings in this period."}
            />
            <StatCard
              label="Average reading"
              icon={Activity}
              tone="violet"
              value={report.average !== null ? report.average.toFixed(1) : "—"}
              unit={report.average !== null ? "mg/dL" : undefined}
              hint="Rounded to one decimal place."
            />
            <StatCard
              label="Total readings"
              icon={ClipboardList}
              tone="emerald"
              value={report.count}
              hint={report.count === 4 ? "A full day of check-ins." : "Logged in this period."}
            />
          </section>

          {report.count === 0 ? (
            <Card>
              <EmptyState
                icon={BarChart3}
                tone="pink"
                title={emptyCopy.title}
                description={emptyCopy.description}
                action={
                  <Button asChild variant="brand" size="sm">
                    <Link to="/readings">
                      <Plus className="h-3.5 w-3.5" />
                      Go to readings
                    </Link>
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              {tab !== "daily" && trendData.length > 0 && (
                <Card>
                  <CardHeader className="flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle>Glucose trend</CardTitle>
                      <CardDescription className="mt-1.5">
                        Daily average glucose across {formatDateRange(report.startDate, report.endDate)}.
                      </CardDescription>
                    </div>
                    <Badge variant="violet" className="w-fit shrink-0">
                      <Activity className="h-3 w-3" />
                      {trendData.length} day{trendData.length === 1 ? "" : "s"}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData} margin={{ top: 12, right: 8, left: -14, bottom: 0 }}>
                          <defs>
                            <linearGradient id="reportTrendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#c084fc" stopOpacity={0.38} />
                              <stop offset="60%" stopColor="#f0abfc" stopOpacity={0.12} />
                              <stop offset="100%" stopColor="#f0abfc" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="4 6" vertical={false} stroke="#ece5f8" />
                          <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tick={{ fontSize: 11, fill: "#8b7ba3" }}
                            minTickGap={28}
                            dy={8}
                          />
                          <YAxis
                            width={48}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fontSize: 11, fill: "#8b7ba3" }}
                            domain={[
                              (dataMin: number) => Math.max(40, Math.floor((dataMin - 20) / 10) * 10),
                              (dataMax: number) => Math.min(600, Math.ceil((dataMax + 20) / 10) * 10),
                            ]}
                          />
                          <Tooltip
                            cursor={{ stroke: "#c4b5fd", strokeWidth: 1, strokeDasharray: "4 4" }}
                            content={({ active, payload }) => (
                              <TrendTooltip
                                active={active}
                                payload={payload as unknown as TooltipEntry[] | undefined}
                              />
                            )}
                          />
                          <Area
                            type="monotone"
                            dataKey="average"
                            stroke="#a855f7"
                            strokeWidth={3}
                            fill="url(#reportTrendFill)"
                            dot={{ r: 3, fill: "#ffffff", stroke: "#a855f7", strokeWidth: 2 }}
                            activeDot={{ r: 5.5, fill: "#ffffff", stroke: "#ec4899", strokeWidth: 3 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Reading details</CardTitle>
                    <CardDescription className="mt-1.5">
                      {report.count} reading{report.count === 1 ? "" : "s"} sorted by date and time slot, {PAGE_SIZE} per page.
                    </CardDescription>
                  </div>
                  <Badge variant="pink" className="w-fit shrink-0">
                    {formatDateRange(report.startDate, report.endDate)}
                  </Badge>
                </CardHeader>
                <CardContent className="p-0 sm:p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left">
                      <thead>
                        <tr className="border-y border-border/60 bg-[#fbfaff] text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          <th scope="col" className="px-6 py-3.5 font-semibold">
                            Date
                          </th>
                          <th scope="col" className="px-6 py-3.5 font-semibold">
                            Time slot
                          </th>
                          <th scope="col" className="px-6 py-3.5 font-semibold">
                            Reading
                          </th>
                          <th scope="col" className="px-6 py-3.5 text-right font-semibold">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {paginatedReadings.map((reading) => (
                          <tr key={reading.id} className="transition-colors hover:bg-violet-50/30">
                            <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-foreground">
                              {formatDateCompact(reading.date)}
                            </td>
                            <td className="whitespace-nowrap px-6 py-4">
                              <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                  <SlotIcon slot={reading.timeSlot} className="h-4 w-4" />
                                </span>
                                {SLOT_META[reading.timeSlot].label}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-6 py-4">
                              <span className="font-display text-lg font-extrabold text-foreground">
                                {reading.glucoseValue}
                              </span>
                              <span className="ml-1 text-[11px] font-medium text-muted-foreground">mg/dL</span>
                            </td>
                            <td className="whitespace-nowrap px-6 py-4 text-right">
                              <GlucoseBadge value={reading.glucoseValue} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    totalItems={totalReadings}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                    itemLabel="readings"
                    className="border-t border-border/60"
                  />
                  <p className="border-t border-border/60 px-6 py-3.5 text-[11px] leading-relaxed text-muted-foreground">
                    Status labels use a general 70–180 mg/dL guide for context. They are not a diagnosis.
                    Follow your care team&apos;s personal targets.
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
