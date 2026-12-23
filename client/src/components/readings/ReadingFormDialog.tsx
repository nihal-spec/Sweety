import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, Check, Droplets, Loader2, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, ApiError, queryKeys } from "@/lib/api";
import { SLOT_META, TIME_SLOTS } from "@/lib/constants";
import { getTodayString, isValidDateOnly } from "@/lib/dates";
import type { Reading, ReadingInput, TimeSlot } from "@/lib/types";
import { readingFormSchema, type ReadingFormValues } from "@/lib/validation";
import { SlotIcon } from "./SlotIcon";

interface ReadingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reading?: Reading | null;
  defaultDate?: string;
  defaultSlot?: TimeSlot;
}

export function ReadingFormDialog({
  open,
  onOpenChange,
  reading = null,
  defaultDate,
  defaultSlot,
}: ReadingFormDialogProps) {
  const queryClient = useQueryClient();
  const today = getTodayString();
  const isEditing = Boolean(reading);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<ReadingFormValues>({
    resolver: zodResolver(readingFormSchema),
    defaultValues: {
      date: reading?.date ?? defaultDate ?? today,
      timeSlot: reading?.timeSlot ?? defaultSlot ?? "MORNING",
      glucoseValue: reading ? String(reading.glucoseValue) : "",
    },
  });

  const watchedDate = watch("date");
  const watchedSlot = watch("timeSlot");
  const selectedDate = isValidDateOnly(watchedDate) ? watchedDate : "";

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    reset({
      date: reading?.date ?? defaultDate ?? today,
      timeSlot: reading?.timeSlot ?? defaultSlot ?? "MORNING",
      glucoseValue: reading ? String(reading.glucoseValue) : "",
    });
  }, [open, reading, defaultDate, defaultSlot, reset, today]);

  // Load the four slots for the chosen date so occupied slots are disabled.
  const dayQuery = useQuery({
    queryKey: queryKeys.readingList({ from: selectedDate, to: selectedDate, limit: 4 }),
    queryFn: () => api.readings.list({ from: selectedDate, to: selectedDate, limit: 4 }),
    enabled: open && Boolean(selectedDate),
    staleTime: 5_000,
  });

  const occupiedSlots = useMemo(() => {
    const occupied = new Set<TimeSlot>();
    for (const item of dayQuery.data?.readings ?? []) {
      if (item.id !== reading?.id) occupied.add(item.timeSlot);
    }
    return occupied;
  }, [dayQuery.data, reading?.id]);

  // If the selected slot is already used on the chosen date, move to a free one.
  useEffect(() => {
    if (!open || !dayQuery.isSuccess) return;
    if (occupiedSlots.has(watchedSlot)) {
      const freeSlot = TIME_SLOTS.find((slot) => !occupiedSlots.has(slot));
      if (freeSlot) setValue("timeSlot", freeSlot, { shouldValidate: true, shouldDirty: true });
    }
  }, [open, dayQuery.isSuccess, occupiedSlots, watchedSlot, setValue]);

  const allSlotsTaken =
    dayQuery.isSuccess && TIME_SLOTS.every((slot) => occupiedSlots.has(slot));

  const mutation = useMutation({
    mutationFn: (payload: ReadingInput) =>
      reading ? api.readings.update(reading.id, payload) : api.readings.create(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.allReadings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allReports }),
      ]);
      toast.success(reading ? "Reading updated." : "Reading added.");
      onOpenChange(false);
    },
  });

  const onSubmit = async (values: ReadingFormValues) => {
    setServerError(null);
    try {
      await mutation.mutateAsync({
        date: values.date,
        timeSlot: values.timeSlot,
        glucoseValue: Number(values.glucoseValue),
      });
    } catch (error) {
      if (error instanceof ApiError) {
        let hasFieldError = false;
        for (const field of ["date", "timeSlot", "glucoseValue"] as const) {
          const message = error.fieldErrors[field]?.[0];
          if (message) {
            setError(field, { type: "server", message });
            hasFieldError = true;
          }
        }
        if (error.code === "DUPLICATE_READING") {
          setError("timeSlot", { type: "server", message: error.message });
          hasFieldError = true;
        }
        if (!hasFieldError) setServerError(error.message);
      } else {
        setServerError("Could not save the reading. Please try again.");
      }
    }
  };

  const pending = mutation.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!pending) onOpenChange(nextOpen);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-violet-500 text-white shadow-[0_10px_24px_-10px_rgba(217,70,239,0.8)]">
            {isEditing ? <Droplets className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          </div>
          <DialogTitle>{isEditing ? "Edit reading" : "Add a reading"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the date, time slot, or glucose value. Your changes apply right away."
              : "Log one of your four daily check-ins. You can add one reading per time slot each day."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-2 space-y-5" noValidate>
          {serverError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          {allSlotsTaken && (
            <Alert variant="warning">
              <AlertCircle />
              <AlertDescription>
                All four time slots already have a reading for this date. Choose another date or edit
                an existing reading.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="reading-date">Date</Label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
              <Input
                id="reading-date"
                type="date"
                max={today}
                className="pl-10"
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? "reading-date-error" : undefined}
                disabled={pending}
                {...register("date")}
              />
            </div>
            {errors.date && (
              <p id="reading-date-error" role="alert" className="text-xs font-medium text-rose-600">
                {errors.date.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reading-slot">Time slot</Label>
            <Select
              value={watchedSlot}
              onValueChange={(value) =>
                setValue("timeSlot", value as TimeSlot, { shouldValidate: true, shouldDirty: true })
              }
              disabled={pending}
            >
              <SelectTrigger
                id="reading-slot"
                aria-invalid={Boolean(errors.timeSlot)}
                aria-describedby={errors.timeSlot ? "reading-slot-error" : undefined}
              >
                <SelectValue placeholder="Choose a time slot" />
              </SelectTrigger>
              <SelectContent>
                {TIME_SLOTS.map((slot) => {
                  const occupied = occupiedSlots.has(slot);
                  return (
                    <SelectItem key={slot} value={slot} disabled={occupied}>
                      <span className="flex w-full items-center justify-between gap-3">
                        <span className="flex items-center gap-2.5">
                          <SlotIcon slot={slot} className="h-4 w-4 text-violet-500" />
                          {SLOT_META[slot].label}
                        </span>
                        {occupied && (
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {dayQuery.isFetching ? "Checking..." : "Already logged"}
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            {errors.timeSlot ? (
              <p id="reading-slot-error" role="alert" className="text-xs font-medium text-rose-600">
                {errors.timeSlot.message}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">{SLOT_META[watchedSlot].hint}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reading-glucose">Glucose value</Label>
            <div className="relative">
              <Input
                id="reading-glucose"
                type="number"
                inputMode="numeric"
                min={40}
                max={600}
                step={1}
                placeholder="e.g. 118"
                className="pr-20"
                aria-invalid={Boolean(errors.glucoseValue)}
                aria-describedby={errors.glucoseValue ? "reading-glucose-error" : "reading-glucose-hint"}
                disabled={pending}
                {...register("glucoseValue")}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                mg/dL
              </span>
            </div>
            {errors.glucoseValue ? (
              <p id="reading-glucose-error" role="alert" className="text-xs font-medium text-rose-600">
                {errors.glucoseValue.message}
              </p>
            ) : (
              <p id="reading-glucose-hint" className="text-xs text-muted-foreground">
                Enter a whole number from 40 to 600 mg/dL.
              </p>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" variant="brand" disabled={pending || allSlotsTaken}>
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEditing ? "Saving..." : "Adding..."}
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  {isEditing ? "Save changes" : "Add reading"}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
