import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { callEdgeFn } from "@/lib/edge";
import { selfApprove } from "@/lib/self-approve";
import { errorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { TimePresetField } from "@/components/TimePresetField";
import { hoursToPoints } from "@/lib/sprint-points";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { REVISION_SUFFIXES, type RevisionSuffix } from "@/types/revision-requests";
import { ClientListPicker } from "./ClientListPicker";
import { useStaffClients } from "./useStaffClients";

type CuTaskOption = { id: string; name: string; list_name: string };

/**
 * Request a new revision-stage task (same base name, new DFT/REV suffix) for
 * an existing open task. Approves itself on submit — see
 * approve-revision-request.
 */
export function RevisionFormBody() {
  const { currentUserId } = useAuth();
  const clients = useStaffClients();
  const [tasks, setTasks] = useState<CuTaskOption[]>([]);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const [clientId, setClientId] = useState<string>("");
  const [taskId, setTaskId] = useState<string>("");
  const [revisionSuffix, setRevisionSuffix] = useState<RevisionSuffix | "">("");
  // A revision is new work, so it states its time like a brief. Blank to
  // start: a default would be a time nobody chose.
  const [hours, setHours] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!clientId) {
      setTasks([]);
      setTaskId("");
      return;
    }
    let cancelled = false;
    setLoadingTasks(true);
    setTasksError(null);
    (async () => {
      try {
        const body = await callEdgeFn<{ tasks?: CuTaskOption[] }>("list-my-open-clickup-tasks", {
          client_id: clientId,
        });
        if (cancelled) return;
        setTasks(body.tasks ?? []);
        setTaskId("");
      } catch (e) {
        if (cancelled) return;
        setTasksError(errorMessage(e));
      } finally {
        if (!cancelled) setLoadingTasks(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === taskId),
    [tasks, taskId],
  );

  const canSubmit =
    !!currentUserId && !!clientId && !!selectedTask && !!revisionSuffix && Number(hours) > 0 && !submitting;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !selectedTask || !revisionSuffix) return;
    setSubmitting(true);
    try {
      const { data: inserted, error } = await supabase
        .from("revision_requests")
        .insert({
          requester_id: currentUserId,
          client_id: clientId,
          parent_clickup_task_id: selectedTask.id,
          parent_task_name: selectedTask.name,
          revision_suffix: revisionSuffix,
          sprint_points: hoursToPoints(Number(hours)),
          status: "pending_admin",
        })
        .select("id")
        .single();
      if (error) {
        toast.error(`Submit failed: ${error.message}`);
        return;
      }
      const revision_request_id = (inserted as { id: string }).id;
      await selfApprove(
        () => callEdgeFn("approve-revision-request", { revision_request_id }),
        "Approved. The new ClickUp task is created.",
        () => callEdgeFn("notify-revision-request", { revision_request_id }),
      );
      setRevisionSuffix("");
      setHours("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-6 sm:grid-cols-[220px,1fr]">
      <ClientListPicker id="rev-client" clients={clients} value={clientId} onValueChange={setClientId} />

      <div className="min-w-0 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="rev-task">Task</Label>
          <Select value={taskId} onValueChange={setTaskId} disabled={!clientId || loadingTasks}>
            <SelectTrigger id="rev-task">
              <SelectValue
                placeholder={
                  !clientId
                    ? "Pick a client first"
                    : loadingTasks
                      ? "Loading your tasks…"
                      : tasks.length === 0
                        ? "No open tasks assigned to you"
                        : "Pick a task"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {tasks.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                  <span className="text-m-on-surface-variant ml-2 text-label-small">
                    · {t.list_name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {tasksError && <p className="text-body-small text-destructive">{tasksError}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="rev-suffix">Revision</Label>
          <Select value={revisionSuffix} onValueChange={(v) => setRevisionSuffix(v as RevisionSuffix)}>
            <SelectTrigger id="rev-suffix">
              <SelectValue placeholder="Pick the revision stage" />
            </SelectTrigger>
            <SelectContent>
              {REVISION_SUFFIXES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="rev-hours">Estimated time</Label>
          <TimePresetField id="rev-hours" value={hours} onChange={setHours} />
        </div>

        <div className="flex items-center justify-end pt-2">
          <Button type="submit" disabled={!canSubmit} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            {submitting ? "Submitting…" : "Submit revision request"}
          </Button>
        </div>
      </div>
    </form>
  );
}
