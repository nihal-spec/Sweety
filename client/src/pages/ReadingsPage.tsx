import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarRange,
  ClipboardList,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { DeleteReadingDialog } from "@/components/readings/DeleteReadingDialog";
import { DateTile } from "@/components/readings/DateTile";
import { ReadingFormDialog } from "@/components/readings/ReadingFormDialog";
import { SlotIcon } from "@/components/readings/SlotIcon";
import { EmptyState } from "@/components/EmptyState";
import { GlucoseBadge } from "@/components/GlucoseBadge";
import { PageHeading } from "@/components/PageHeading";
import { Pagination } from "@/components/Pagination";
import { QueryError } from "@/components/QueryError";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api, queryKeys } from "@/lib/api";
import { SLOT_META } from "@/lib/constants";
import {
  addDays,
  formatDateCompact,
  formatDateRange,
  formatDateTime,
  getTodayString,
  isValidDateOnly,
  parseDateOnly,
  startOfMonth,
} from "@/lib/dates";
import type { Reading } from "@/lib/types";
import { cn } from "@/lib/utils";

const WEEKDAY_LONG = new Intl.DateTimeFormat("en-US", { weekday: "long" });
const PAGE_SIZE = 10;

export default function ReadingsPage() {
  const today = getTodayString();
  const [from, setFrom] = useState(() => startOfMonth(today));
  const [to, setTo] = useState(today);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reading | null>(null);
  const [deleting, setDeleting] = useState<Reading | null>(null);

  const validFrom = isValidDateOnly(from) ? from : undefined;
  const validTo = isValidDateOnly(to) ? to : undefined;
  const rangeInvalid = Boolean(validFrom && validTo && validFrom > validTo);

  const params = useMemo(
    () => ({
      ...(validFrom ? { from: validFrom } : {}),
      ...(validTo ? { to: validTo } : {}),
      limit: PAGE_SIZE,
      page,
      order: "desc" as const,
    }),
    [validFrom, validTo, page],
  );

  const readingsQuery = useQuery({
    queryKey: queryKeys.readingList(params),
    queryFn: () => api.readings.list(params),
    enabled: !rangeInvalid,
    placeholderData: keepPreviousData,
  });

  const readings = readingsQuery.data?.readings ?? [];
  const totalReadings = readingsQuery.data?.pagination.total ?? 0;
  const totalPages = Math.max(1, readingsQuery.data?.pagination.totalPages ?? 1);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const hasFilter = Boolean(validFrom || validTo);
  const rangeLabel =
    validFrom && validTo
      ? formatDateRange(validFrom, validTo)
      : validFrom
        ? `From ${formatDateCompact(validFrom)}`
        : validTo
          ? `Until ${formatDateCompact(validTo)}`
          : "All dates";

  const presets = [
    { label: "This month", from: startOfMonth(today), to: today },
    { label: "Last 7 days", from: addDays(today, -6), to: today },
    { label: "Today", from: today, to: today },
    { label: "All time", from: "", to: "" },
  ];

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (reading: Reading) => {
    setEditing(reading);
    setFormOpen(true);
  };

  const defaultAddDate =
    validTo && (!validFrom || !rangeInvalid) ? validTo : today;

  return (
    <div className="animate-fade-up space-y-6">
      <PageHeading
        eyebrow="Your log"
        title="Readings"
        description="Add, edit, or remove your four daily check-ins. Every reading is private to your account."
        action={
          <Button variant="brand" size="lg" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add reading
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="filter-from" className="text-xs text-muted-foreground">
                From date
              </Label>
              <div className="relative">
                <CalendarRange className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                <Input
                  id="filter-from"
                  type="date"
                  value={from}
                  max={today}
                  onChange={(event) => {
                    setFrom(event.target.value);
                    setPage(1);
                  }}
                  className="pl-10 sm:w-48"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filter-to" className="text-xs text-muted-foreground">
                To date
              </Label>
              <div className="relative">
                <CalendarRange className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                <Input
                  id="filter-to"
                  type="date"
                  value={to}
                  max={today}
                  onChange={(event) => {
                    setTo(event.target.value);
                    setPage(1);
                  }}
                  className="pl-10 sm:w-48"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Quick ranges
            </span>
            <div className="flex flex-wrap gap-2">
              {presets.map((preset) => {
                const active = from === preset.from && to === preset.to;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setFrom(preset.from);
                      setTo(preset.to);
                      setPage(1);
                    }}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-transparent bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow-[0_8px_18px_-10px_rgba(236,72,153,0.8)]"
                        : "border-border bg-white text-muted-foreground hover:border-violet-200 hover:text-violet-700",
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <p>
          Showing <span className="font-semibold text-foreground">{rangeLabel}</span>
        </p>
        <p>Newest readings are shown first.</p>
      </div>

      {rangeInvalid && (
        <Alert variant="warning">
          <AlertCircle />
          <AlertDescription>
            The start date must be on or before the end date. Adjust the dates to see your readings.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Reading history</CardTitle>
            <CardDescription className="mt-1.5">
              {rangeLabel} ·{" "}
              {readingsQuery.isLoading || rangeInvalid
                ? "Loading readings..."
                : `${totalReadings} reading${totalReadings === 1 ? "" : "s"}`}
            </CardDescription>
          </div>
          <Badge variant="violet" className="w-fit shrink-0">
            <ShieldCheck className="h-3 w-3" />
            Private to you
          </Badge>
        </CardHeader>
        <CardContent className="p-0 sm:p-0">
          {rangeInvalid ? null : readingsQuery.isLoading ? (
            <div className="space-y-3 px-4 pb-4 sm:px-6 sm:pb-6">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 rounded-2xl border border-border/50 p-4 sm:flex-row sm:items-center"
                >
                  <Skeleton className="h-11 w-11 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-7 w-24" />
                </div>
              ))}
            </div>
          ) : readingsQuery.isError ? (
            <div className="p-4 sm:p-6">
              <QueryError
                message="We could not load your readings."
                onRetry={() => readingsQuery.refetch()}
              />
            </div>
          ) : readings.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={hasFilter ? "No readings in this range" : "No readings yet"}
              description={
                hasFilter
                  ? "Nothing was logged for these dates. Pick another range or add a reading for this period."
                  : "Add your first glucose reading and it will appear here. You can log four readings each day."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="brand" size="sm" onClick={openAdd}>
                    <Plus className="h-3.5 w-3.5" />
                    Add reading
                  </Button>
                  {hasFilter && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFrom("");
                        setTo("");
                      }}
                    >
                      Show all dates
                    </Button>
                  )}
                </div>
              }
            />
          ) : (
            <>
            <ul className="divide-y divide-border/60">
              {readings.map((reading) => {
                const meta = SLOT_META[reading.timeSlot];
                const dateLabel = formatDateCompact(reading.date);
                return (
                  <li
                    key={reading.id}
                    className="grid gap-3 px-4 py-4 transition-colors hover:bg-violet-50/30 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto] md:items-center md:gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <DateTile date={reading.date} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {WEEKDAY_LONG.format(parseDateOnly(reading.date))}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">{dateLabel}</p>
                      </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-500">
                        <SlotIcon slot={reading.timeSlot} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{meta.label}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          Logged {formatDateTime(reading.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/40 pt-3 md:justify-end md:border-0 md:pt-0">
                      <div className="flex items-center gap-2.5">
                        <p className="font-display text-xl font-extrabold leading-none text-foreground">
                          {reading.glucoseValue}
                          <span className="ml-1 text-[11px] font-medium text-muted-foreground">mg/dL</span>
                        </p>
                        <GlucoseBadge value={reading.glucoseValue} />
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-violet-50 hover:text-violet-700"
                          onClick={() => openEdit(reading)}
                          aria-label={`Edit ${meta.label} reading on ${dateLabel}`}
                          title="Edit reading"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                          onClick={() => setDeleting(reading)}
                          aria-label={`Delete ${meta.label} reading on ${dateLabel}`}
                          title="Delete reading"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-border/60">
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={totalReadings}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                itemLabel="readings"
              />
            </div>
            </>
          )}
        </CardContent>
      </Card>

      <ReadingFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        reading={editing}
        defaultDate={defaultAddDate}
      />
      <DeleteReadingDialog
        reading={deleting}
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      />
    </div>
  );
}
