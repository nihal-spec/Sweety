import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Pencil,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { EmptyState } from "@/components/EmptyState";
import { GlucoseBadge } from "@/components/GlucoseBadge";
import { QueryError } from "@/components/QueryError";
import { DateTile } from "@/components/readings/DateTile";
import { ReadingFormDialog } from "@/components/readings/ReadingFormDialog";
import { SlotIcon } from "@/components/readings/SlotIcon";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { api, queryKeys } from "@/lib/api";
import {
  SLOT_META,
  TARGET_MAX,
  TARGET_MIN,
  TIME_SLOTS,
  getGlucoseStatus,
} from "@/lib/constants";
import {
  formatDateCompact,
  formatDateLong,
  formatDateTime,
  formatMonthYear,
  getTodayString,
  greetingForNow,
  startOfMonth,
} from "@/lib/dates";
import type { Reading, TimeSlot } from "@/lib/types";
import { cn, firstName } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuth();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reading | null>(null);
  const [addSlot, setAddSlot] = useState<TimeSlot | null>(null);

  const today = getTodayString();
  const monthStart = startOfMonth(today);

  const todayQuery = useQuery({
    queryKey: queryKeys.todayReadings(today),
    queryFn: () => api.readings.list({ from: today, to: today, limit: 4 }),
    staleTime: 15_000,
  });

  const monthParams = { from: monthStart, to: today, limit: 500, order: "asc" as const };
  const monthQuery = useQuery({
    queryKey: queryKeys.readingList(monthParams),
    queryFn: () => api.readings.list(monthParams),
  });

  const recentParams = { limit: 5, order: "desc" as const };
  const recentQuery = useQuery({
    queryKey: queryKeys.readingList(recentParams),
    queryFn: () => api.readings.list(recentParams),
  });

  if (!user) return null;

  const todayReadings = [...(todayQuery.data?.readings ?? [])].sort(
    (a, b) => TIME_SLOTS.indexOf(a.timeSlot) - TIME_SLOTS.indexOf(b.timeSlot),
  );
  const bySlot = new Map(todayReadings.map((reading) => [reading.timeSlot, reading]));
  const todayValues = todayReadings.map((reading) => reading.glucoseValue);
  const todayCount = todayValues.length;
  const todayAverage = todayCount
    ? Math.round((todayValues.reduce((sum, value) => sum + value, 0) / todayCount + Number.EPSILON) * 10) / 10
    : null;
  const highestReading = todayReadings.reduce<Reading | null>(
    (best, reading) => (!best || reading.glucoseValue > best.glucoseValue ? reading : best),
    null,
  );
  const lowestReading = todayReadings.reduce<Reading | null>(
    (best, reading) => (!best || reading.glucoseValue < best.glucoseValue ? reading : best),
    null,
  );

  const monthReadings = monthQuery.data?.readings ?? [];
  const monthCount = monthReadings.length;
  const monthAverage = monthCount
    ? Math.round(
        (monthReadings.reduce((sum, reading) => sum + reading.glucoseValue, 0) / monthCount +
          Number.EPSILON) *
          10,
      ) / 10
    : null;
  const inRangeCount = monthReadings.filter(
    (reading) => getGlucoseStatus(reading.glucoseValue).tone === "in-range",
  ).length;
  const outOfRangeCount = monthCount - inRangeCount;
  const inRangePercent = monthCount ? Math.round((inRangeCount / monthCount) * 100) : 0;

  const donutRaw = [
    { name: "In range", value: inRangeCount, fill: "url(#donutInRange)" },
    { name: "Out of range", value: outOfRangeCount, fill: "#f9a8d4" },
  ].filter((entry) => entry.value > 0);
  const donutData =
    donutRaw.length > 0 ? donutRaw : [{ name: "No readings", value: 1, fill: "#efeaf8" }];

  const openAdd = (slot?: TimeSlot) => {
    setEditing(null);
    setAddSlot(slot ?? null);
    setFormOpen(true);
  };

  const openEdit = (reading: Reading) => {
    setEditing(reading);
    setAddSlot(null);
    setFormOpen(true);
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-violet-500">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDateLong(today)}
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-[2rem]">
            {greetingForNow()}, {firstName(user.name)}!
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Here&apos;s a gentle look at your glucose today. Log a reading when you&apos;re ready.
          </p>
        </div>
        <Button variant="brand" size="lg" onClick={() => openAdd()} className="shrink-0 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add reading
        </Button>
      </div>

      {/* Today's summary */}
      <section aria-label="Today's summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Today's average"
          icon={Activity}
          tone="pink"
          value={todayAverage ?? "—"}
          unit={todayAverage !== null ? "mg/dL" : undefined}
          hint={
            todayCount > 0
              ? `Based on ${todayCount} reading${todayCount === 1 ? "" : "s"} today.`
              : "Add a reading to see your average."
          }
        />
        <StatCard
          label="Highest today"
          icon={TrendingUp}
          tone="fuchsia"
          value={highestReading?.glucoseValue ?? "—"}
          unit={highestReading ? "mg/dL" : undefined}
          hint={
            highestReading
              ? `${SLOT_META[highestReading.timeSlot].label}`
              : "No readings logged yet."
          }
        />
        <StatCard
          label="Lowest today"
          icon={TrendingDown}
          tone="sky"
          value={lowestReading?.glucoseValue ?? "—"}
          unit={lowestReading ? "mg/dL" : undefined}
          hint={
            lowestReading ? `${SLOT_META[lowestReading.timeSlot].label}` : "No readings logged yet."
          }
        />
        <StatCard
          label="Readings logged"
          icon={ClipboardList}
          tone="emerald"
          value={
            <>
              {todayCount}
              <span className="text-lg font-bold text-muted-foreground/70">/4</span>
            </>
          }
          hint={
            <span className="flex items-center gap-1.5">
              <span className="flex items-center gap-1" aria-hidden="true">
                {TIME_SLOTS.map((slot) => (
                  <span
                    key={slot}
                    className={cn(
                      "h-1.5 w-3 rounded-full",
                      bySlot.has(slot) ? "bg-emerald-500" : "bg-emerald-200",
                    )}
                  />
                ))}
              </span>
              <span>
                {todayCount === 4
                  ? "All done for today."
                  : `${4 - todayCount} slot${4 - todayCount === 1 ? "" : "s"} left today.`}
              </span>
            </span>
          }
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Today's readings */}
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
              <div>
                <CardTitle>Today&apos;s readings</CardTitle>
                <CardDescription className="mt-1.5">
                  Your four daily check-ins, all in one calm place.
                </CardDescription>
              </div>
              <Badge variant="violet" className="mt-0.5 hidden shrink-0 sm:inline-flex">
                {todayCount} of 4 logged
              </Badge>
            </CardHeader>
            <CardContent>
              {todayQuery.isLoading ? (
                <div className="space-y-3">
                  {TIME_SLOTS.map((slot) => (
                    <Skeleton key={slot} className="h-[70px] w-full rounded-2xl" />
                  ))}
                </div>
              ) : todayQuery.isError ? (
                <QueryError message="We could not load today's readings." onRetry={() => todayQuery.refetch()} />
              ) : (
                <div className="space-y-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const reading = bySlot.get(slot);
                    const meta = SLOT_META[slot];
                    return (
                      <div
                        key={slot}
                        className={cn(
                          "flex flex-col gap-3 rounded-2xl border px-4 py-3.5 transition-colors sm:flex-row sm:items-center",
                          reading
                            ? "border-border/60 bg-white hover:border-violet-200/80"
                            : "border-dashed border-border bg-[#fbfaff]",
                        )}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                              reading
                                ? "bg-violet-50 text-violet-600"
                                : "bg-white text-muted-foreground/70 ring-1 ring-border/80",
                            )}
                          >
                            <SlotIcon slot={slot} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">{meta.label}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {reading
                                ? `${meta.hint} · logged ${formatDateTime(reading.createdAt)}`
                                : `${meta.hint} · not logged yet`}
                            </p>
                          </div>
                        </div>

                        {reading ? (
                          <div className="flex items-center justify-between gap-3 pl-[52px] sm:justify-end sm:pl-0">
                            <div className="flex items-baseline gap-1">
                              <span className="font-display text-xl font-extrabold text-foreground">
                                {reading.glucoseValue}
                              </span>
                              <span className="text-[11px] font-medium text-muted-foreground">mg/dL</span>
                            </div>
                            <GlucoseBadge value={reading.glucoseValue} />
                            <button
                              type="button"
                              onClick={() => openEdit(reading)}
                              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={`Edit ${meta.label} reading`}
                              title="Edit reading"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="ml-[52px] self-start bg-white sm:ml-0"
                            onClick={() => openAdd(slot)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Log
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent readings */}
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
              <div>
                <CardTitle>Recent readings</CardTitle>
                <CardDescription className="mt-1.5">Your latest logs across days.</CardDescription>
              </div>
              <Link
                to="/readings"
                className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-violet-600 underline-offset-4 transition-colors hover:text-pink-500 hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              {recentQuery.isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Skeleton className="h-11 w-11 rounded-2xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-1/3" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                      <Skeleton className="h-6 w-16" />
                    </div>
                  ))}
                </div>
              ) : recentQuery.isError ? (
                <QueryError message="We could not load your recent readings." onRetry={() => recentQuery.refetch()} />
              ) : (recentQuery.data?.readings.length ?? 0) === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No readings yet"
                  description="Add your first glucose reading and it will appear here with your daily summary."
                  action={
                    <Button variant="brand" size="sm" onClick={() => openAdd()}>
                      <Plus className="h-3.5 w-3.5" />
                      Add reading
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-border/60">
                  {recentQuery.data?.readings.map((reading) => (
                    <li key={reading.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                      <DateTile date={reading.date} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {SLOT_META[reading.timeSlot].label}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {formatDateCompact(reading.date)} · {formatDateTime(reading.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <p className="font-display text-base font-extrabold leading-none text-foreground">
                          {reading.glucoseValue}
                          <span className="ml-1 text-[10px] font-medium text-muted-foreground">mg/dL</span>
                        </p>
                        <GlucoseBadge value={reading.glucoseValue} className="px-2 py-0.5 text-[10px]" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
              <div>
                <CardTitle>Monthly overview</CardTitle>
                <CardDescription className="mt-1.5">
                  {formatMonthYear(monthStart)} · time in range
                </CardDescription>
              </div>
              <Badge variant="pink" className="mt-0.5 shrink-0">
                {monthCount} logged
              </Badge>
            </CardHeader>
            <CardContent>
              {monthQuery.isLoading ? (
                <div className="space-y-5">
                  <Skeleton className="mx-auto h-52 w-52 rounded-full" />
                  <div className="grid grid-cols-2 gap-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                </div>
              ) : monthQuery.isError ? (
                <QueryError message="We could not load your monthly overview." onRetry={() => monthQuery.refetch()} />
              ) : (
                <>
                  <div className="relative mx-auto h-52 w-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <defs>
                          <linearGradient id="donutInRange" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#a78bfa" />
                            <stop offset="55%" stopColor="#8b5cf6" />
                            <stop offset="100%" stopColor="#ec4899" />
                          </linearGradient>
                        </defs>
                        <Pie
                          data={donutData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={64}
                          outerRadius={84}
                          paddingAngle={donutData.length > 1 ? 4 : 0}
                          startAngle={90}
                          endAngle={-270}
                          stroke="none"
                          cornerRadius={8}
                          isAnimationActive
                        >
                          {donutData.map((entry) => (
                            <Cell key={entry.name} fill={entry.fill} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-[2.2rem] font-extrabold leading-none tracking-tight text-foreground">
                        {monthCount ? `${inRangePercent}%` : "—"}
                      </span>
                      <span className="mt-1 text-[11px] font-semibold text-muted-foreground">in range</span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-violet-500" aria-hidden="true" />
                      In range
                      <span className="font-bold text-foreground">{inRangeCount}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-pink-300" aria-hidden="true" />
                      Out of range
                      <span className="font-bold text-foreground">{outOfRangeCount}</span>
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#faf8ff] px-4 py-3.5">
                      <p className="text-[11px] font-medium text-muted-foreground">Month average</p>
                      <p className="mt-1 font-display text-xl font-extrabold leading-none text-foreground">
                        {monthAverage ?? "—"}
                        {monthAverage !== null && (
                          <span className="ml-1 text-[11px] font-medium text-muted-foreground">mg/dL</span>
                        )}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#fff7fb] px-4 py-3.5">
                      <p className="text-[11px] font-medium text-muted-foreground">Readings logged</p>
                      <p className="mt-1 font-display text-xl font-extrabold leading-none text-foreground">
                        {monthCount}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
                    In range uses a general {TARGET_MIN}–{TARGET_MAX} mg/dL guide. Follow your care
                    team&apos;s personal targets.
                  </p>

                  <Button asChild variant="outline" className="mt-4 w-full bg-white">
                    <Link to="/reports">
                      View monthly report
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#281542] via-[#3b1c60] to-[#6d28d9] p-6 text-white shadow-soft">
            <div
              className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-pink-500/35 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-violet-400/30 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-pink-200 ring-1 ring-white/15">
                <Sparkles className="h-4 w-4" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold tracking-tight">
                Consistency beats perfection.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/70">
                Four small check-ins give you and your care team a clearer story than one perfect day
                ever could.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ReadingFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditing(null);
            setAddSlot(null);
          }
        }}
        reading={editing}
        defaultDate={today}
        defaultSlot={addSlot ?? undefined}
      />
    </div>
  );
}
