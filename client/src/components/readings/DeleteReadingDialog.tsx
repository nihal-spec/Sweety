import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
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
import { api, ApiError, queryKeys } from "@/lib/api";
import { SLOT_META } from "@/lib/constants";
import { formatDateCompact } from "@/lib/dates";
import type { Reading } from "@/lib/types";

interface DeleteReadingDialogProps {
  reading: Reading | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteReadingDialog({ reading, open, onOpenChange }: DeleteReadingDialogProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (open) setServerError(null);
  }, [open]);

  const mutation = useMutation({
    mutationFn: (id: number) => api.readings.remove(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.allReadings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allReports }),
      ]);
      toast.success("Reading deleted.");
      onOpenChange(false);
    },
    onError: (error) => {
      setServerError(
        error instanceof ApiError ? error.message : "Could not delete the reading. Please try again.",
      );
    },
  });

  const pending = mutation.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!pending) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <Trash2 className="h-5 w-5" />
          </div>
          <DialogTitle>Delete this reading?</DialogTitle>
          <DialogDescription>
            {reading ? (
              <>
                This will remove your{" "}
                <span className="font-semibold text-foreground">
                  {SLOT_META[reading.timeSlot].shortLabel.toLowerCase()}
                </span>{" "}
                reading of{" "}
                <span className="font-semibold text-foreground">{reading.glucoseValue} mg/dL</span> on{" "}
                <span className="font-semibold text-foreground">{formatDateCompact(reading.date)}</span>.
                This action cannot be undone.
              </>
            ) : (
              "This action cannot be undone."
            )}
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={pending}>
              Keep reading
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={pending || !reading}
            onClick={() => {
              if (reading) mutation.mutate(reading.id);
            }}
          >
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                Delete reading
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
