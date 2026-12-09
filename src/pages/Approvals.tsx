import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, HelpCircle, PencilLine, XCircle } from "lucide-react";
import { toast } from "sonner";
import { fmtPtH, hoursToPoints, pointsToHours } from "@/lib/sprint-points";
import { TimePresetField } from "@/components/TimePresetField";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { callEdgeFn } from "@/lib/edge";
import { cn } from "@/lib/utils";
import { useRetainers } from "@/hooks/useRetainers";
import { useOptimisticStatus } from "@/hooks/useOptimisticStatus";
import { askForInfo, notifyExtension, rejectRequest } from "@/lib/extension-actions";
import { RequestContext } from "@/components/approvals/RequestContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { StaffBriefRow } from "@/types/staff-briefs";
import { askedForPoints, type ExtensionRequestRow } from "@/types/extension-requests";
import type { RevisionRequestRow } from "@/types/revision-requests";

/** Destinations that are not a retainer. Kept as sentinels rather than nulls so
 *  "no retainer" is something the approver states, not something they omit. */
const ADHOC = "__adhoc__";
const INTERNAL = "__internal__";

type BriefJoined = StaffBriefRow & {
  client: { id: string; name: string } | null;
  submitter: { id: string; full_name: string; email: string | null } | null;
};
type ExtJoined = ExtensionRequestRow & {
  client: { id: string; name: string } | null;
  requester: { id: string; full_name: string; email: string | null } | null;
};
type RevJoined = RevisionRequestRow & {
  client: { id: string; name: string } | null;
  requester: { id: string; full_name: string; email: string | null } | null;
};

export function Approvals() {
  const { currentUserId } = useAuth();
  const [briefs, setBriefs] = useState<BriefJoined[] | null>(null);
  // Which retainer each pending brief is being allocated to. Held here rather
  // than in the card so a re-render mid-approval cannot lose the choice.
  const [briefProject, setBriefProject] = useState<Record<string, string | null>>({});
  // The time each request will be approved at, in hours, when the approver
  // has changed it. Absent means "as asked". Keyed by row id across all three
  // tabs (uuids do not collide). Held here for the same reason.
  const [approveHours, setApproveHours] = useState<Record<string, string>>({});
  const setHoursFor = (id: string) => (h: string) => setApproveHours((m) => ({ ...m, [id]: h }));
  /** Points to send, or undefined when the approver left the ask alone. */
  const overrideFor = (id: string, asked: number | null): number | undefined => {
    const h = approveHours[id];
    if (h === undefined) return undefined;
    const pts = hoursToPoints(Number(h));
    return pts !== Number(asked) ? pts : undefined;
  };
  const { data: allRetainers = [] } = useRetainers();
  const [exts, setExts] = useState<ExtJoined[] | null>(null);
  const [revs, setRevs] = useState<RevJoined[] | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [askingId, setAskingId] = useState<string | null>(null);
  const [changingId, setChangingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const { overlay, decide: decideRow } = useOptimisticStatus();
  /** Take the card off the queue now; the write runs behind it. */
  const decide: typeof decideRow = (...args) => {
    setRejectingId(null);
    setAskingId(null);
    setChangingId(null);
    setRejectReason("");
    decideRow(...args);
  };

  const loadBriefs = async () => {
    const { data, error } = await supabase
      .from("staff_briefs")
      .select(
        "*, client:clients(id, name), submitter:team_members!staff_briefs_submitter_id_fkey(id, full_name, email)",
      )
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Could not load briefs: ${error.message}`);
      setBriefs([]);
      return;
    }
    setBriefs(overlay((data ?? []) as unknown as BriefJoined[]));
  };
  const loadExts = async () => {
    const { data, error } = await supabase
      .from("extension_requests")
      .select(
        "*, client:clients(id, name), requester:team_members!extension_requests_requester_id_fkey(id, full_name, email)",
      )
      // No tier filter: owner-tier requests now enter here too (status
      // pending_admin) and are promoted to /escalations on admin approval.
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Could not load extensions: ${error.message}`);
      setExts([]);
      return;
    }
    setExts(overlay((data ?? []) as unknown as ExtJoined[]));
  };
  const loadRevs = async () => {
    const { data, error } = await supabase
      .from("revision_requests")
      .select(
        "*, client:clients(id, name), requester:team_members!revision_requests_requester_id_fkey(id, full_name, email)",
      )
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(`Could not load revisions: ${error.message}`);
      setRevs([]);
      return;
    }
    setRevs(overlay((data ?? []) as unknown as RevJoined[]));
  };

  useEffect(() => {
    loadBriefs();
    loadExts();
    loadRevs();
    // Load once on mount; every later reload is asked for by name.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approveBrief = (row: BriefJoined, choice: string | null) => {
    const points = overrideFor(row.id, row.sprint_points);
    if (points !== undefined && !(points > 0)) return toast.error("Approved time must be more than zero.");
    decide(setBriefs, loadBriefs, row.id, "approved", async () => {
      await callEdgeFn("approve-staff-brief", {
        staff_brief_id: row.id,
        // Only sent when it differs, so the row keeps "approved as asked".
        sprint_points: points,
        project_id: choice === ADHOC || choice === INTERNAL ? null : choice,
        // No choice is not a choice of "retainer": an internal brief renders no
        // picker at all, so it always arrives here with choice === null and
        // would otherwise claim to be retainer work with no retainer — which
        // the server rejects, leaving the brief unapprovable by any route.
        // undefined lets the server fall back to the brief's own is_internal.
        billing: choice === ADHOC ? "adhoc" : choice === INTERNAL ? "internal" : choice ? "retainer" : undefined,
      });
      return "Approved — ClickUp task created.";
    });
  };

  const approveExt = (row: ExtJoined) => {
    const id = row.id;
    const points = askedForPoints(row) ? overrideFor(id, row.approved_extra_points ?? row.extra_points) : undefined;
    if (points !== undefined && !(points > 0)) return toast.error("Approved time must be more than zero.");
    // Shown as approved until the reload says whether it went to the owner.
    decide(setExts, loadExts, id, "approved", async () => {
      const body = await callEdgeFn<{ promoted?: boolean }>("approve-extension-request", {
        extension_request_id: id,
        extra_points: points,
      });
      if (!body.promoted) return "Approved — subtask created.";
      // Owner-tier: nothing pushed to ClickUp yet, the owner signs off next.
      notifyExtension(id);
      return "Approved — escalated to the owner for final sign-off.";
    });
  };

  const approveRev = (row: RevJoined) => {
    const points = overrideFor(row.id, row.sprint_points);
    if (points !== undefined && !(points > 0)) return toast.error("Approved time must be more than zero.");
    decide(setRevs, loadRevs, row.id, "approved", async () => {
      await callEdgeFn("approve-revision-request", { revision_request_id: row.id, sprint_points: points });
      return "Approved — new task created.";
    });
  };

  /** Puts a failed reject or question back on its card with the words intact. */
  const reopen = (id: string, reason: string, asking = false) => () => {
    (asking ? setAskingId : setRejectingId)(id);
    setRejectReason(reason);
  };

  const askExt = (id: string) => {
    const question = rejectReason;
    if (!question.trim()) return toast.error("Question required.");
    decide(setExts, loadExts, id, "needs_info", async () => {
      const err = await askForInfo(id, question, currentUserId);
      if (err) throw new Error(err);
      return "Sent back to the requester.";
    }, reopen(id, question, true));
  };

  const rejectBrief = (id: string) => {
    const reason = rejectReason;
    if (!reason.trim()) return toast.error("Reason required.");
    decide(setBriefs, loadBriefs, id, "rejected", async () => {
      const { error } = await supabase
        .from("staff_briefs")
        .update({ status: "rejected", rejected_reason: reason.trim() })
        .eq("id", id);
      if (error) throw error;
      // Tell the submitter why — best-effort, a chat outage must not fail the reject.
      callEdgeFn("notify-staff-brief", { staff_brief_id: id }).catch(() => {});
      return "Rejected.";
    }, reopen(id, reason));
  };
  /** Send a brief back to its submitter to edit and resubmit. A changed time
   *  becomes their new ask, so the form they reopen already says it. */
  const requestBriefChanges = (row: BriefJoined) => {
    const note = rejectReason;
    if (!note.trim()) return toast.error("Say what needs to change.");
    const points = overrideFor(row.id, row.sprint_points);
    if (points !== undefined && !(points > 0)) return toast.error("Time must be more than zero.");
    decide(setBriefs, loadBriefs, row.id, "changes_requested", async () => {
      const { error } = await supabase
        .from("staff_briefs")
        .update({
          status: "changes_requested",
          change_request: note.trim(),
          ...(points !== undefined ? { sprint_points: points } : {}),
        })
        .eq("id", row.id);
      if (error) throw error;
      callEdgeFn("notify-staff-brief", { staff_brief_id: row.id }).catch(() => {});
      return "Sent back for changes.";
    }, () => {
      setChangingId(row.id);
      setRejectReason(note);
    });
  };
  const rejectExt = (id: string) => {
    const reason = rejectReason;
    if (!reason.trim()) return toast.error("Reason required.");
    decide(setExts, loadExts, id, "rejected", async () => {
      // Terminal by design: an admin reject never reaches the owner queue.
      const err = await rejectRequest(id, reason, currentUserId);
      if (err) throw new Error(err);
      return "Rejected.";
    }, reopen(id, reason));
  };
  const rejectRev = (id: string) => {
    const reason = rejectReason;
    if (!reason.trim()) return toast.error("Reason required.");
    decide(setRevs, loadRevs, id, "rejected", async () => {
      const { error } = await supabase
        .from("revision_requests")
        .update({ status: "rejected", rejected_reason: reason.trim() })
        .eq("id", id);
      if (error) throw error;
      callEdgeFn("notify-revision-request", { revision_request_id: id }).catch(() => {});
      return "Rejected.";
    }, reopen(id, reason));
  };

  if (briefs === null || exts === null || revs === null) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const pendingBriefs = briefs.filter((r) => r.status === "pending_approval");
  const pendingExts = exts.filter(awaitingExt);
  const pendingRevs = revs.filter((r) => r.status === "pending_admin");

  return (
    <div className="space-y-4 p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-headline-small text-m-on-surface">Approvals</h1>
        <p className="text-body-small text-m-on-surface-variant">
          {pendingBriefs.length} briefs · {pendingExts.length} extensions · {pendingRevs.length} revisions
        </p>
      </header>

      <Tabs defaultValue="briefs" className="space-y-6">
        <TabsList className="grid w-full max-w-lg grid-cols-3">
          <TabsTrigger value="briefs">Briefs · {pendingBriefs.length}</TabsTrigger>
          <TabsTrigger value="extensions">Extensions · {pendingExts.length}</TabsTrigger>
          <TabsTrigger value="revisions">Revisions · {pendingRevs.length}</TabsTrigger>
        </TabsList>

        <TabsContent value="briefs" className="space-y-3">
          {pendingBriefs.length === 0 ? (
            <EmptyState label="No pending briefs." />
          ) : (
            pendingBriefs.map((row) => (
              <BriefCard
                key={row.id}
                row={row}
                rejecting={rejectingId === row.id}
                changing={changingId === row.id}
                rejectReason={rejectReason}
                setRejectReason={setRejectReason}
                retainers={allRetainers}
                projectId={briefProject[row.id] ?? null}
                onProjectChange={(pid) => setBriefProject((m) => ({ ...m, [row.id]: pid }))}
                hours={approveHours[row.id] ?? String(pointsToHours(Number(row.sprint_points)))}
                onHoursChange={setHoursFor(row.id)}
                onApprove={() => approveBrief(row, briefProject[row.id] ?? null)}
                onRejectStart={() => {
                  setRejectingId(row.id);
                  setRejectReason("");
                }}
                onRejectCancel={() => {
                  setRejectingId(null);
                  setRejectReason("");
                }}
                onRejectConfirm={() => rejectBrief(row.id)}
                onChangesStart={() => {
                  setChangingId(row.id);
                  setRejectReason("");
                }}
                onChangesCancel={() => {
                  setChangingId(null);
                  setRejectReason("");
                }}
                onChangesConfirm={() => requestBriefChanges(row)}
              />
            ))
          )}
          {briefs.filter((r) => r.status !== "pending_approval").slice(0, 8).length > 0 && (
            <RecentList
              title="Recent brief decisions"
              items={briefs
                .filter((r) => r.status !== "pending_approval")
                .slice(0, 8)
                .map((r) => ({
                  id: r.id,
                  title: r.task_name,
                  subtitle: `${r.submitter?.full_name ?? "—"} · ${r.client?.name ?? "—"} · ${
                    r.approved_points != null
                      ? `asked ${fmtPtH(r.sprint_points)}, approved ${fmtPtH(r.approved_points)}`
                      : fmtPtH(r.sprint_points)
                  }`,
                  status: r.status,
                  url: r.clickup_task_url,
                }))}
            />
          )}
        </TabsContent>

        <TabsContent value="extensions" className="space-y-3">
          {pendingExts.length === 0 ? (
            <EmptyState label="No pending extensions." />
          ) : (
            pendingExts.map((row) => (
              <ExtCard
                key={row.id}
                row={row}
                rejecting={rejectingId === row.id}
                asking={askingId === row.id}
                rejectReason={rejectReason}
                setRejectReason={setRejectReason}
                hours={approveHours[row.id] ?? hoursOf(row.approved_extra_points ?? row.extra_points)}
                onHoursChange={setHoursFor(row.id)}
                onApprove={() => approveExt(row)}
                onRejectStart={() => {
                  setRejectingId(row.id);
                  setRejectReason("");
                }}
                onRejectCancel={() => {
                  setRejectingId(null);
                  setRejectReason("");
                }}
                onRejectConfirm={() => rejectExt(row.id)}
                onAskStart={() => {
                  setAskingId(row.id);
                  setRejectReason("");
                }}
                onAskCancel={() => {
                  setAskingId(null);
                  setRejectReason("");
                }}
                onAskConfirm={() => askExt(row.id)}
              />
            ))
          )}
          {exts.filter((r) => !awaitingExt(r)).slice(0, 8).length > 0 && (
            <RecentList
              title="Recent extension activity"
              items={exts
                .filter((r) => !awaitingExt(r))
                .slice(0, 8)
                .map((r) => ({
                  id: r.id,
                  title: r.parent_task_name,
                  subtitle: `${r.requester?.full_name ?? "—"} · ${extensionSubtitle(r)} · tier=${r.tier}`,
                  status: r.status,
                  url: r.clickup_subtask_url,
                }))}
            />
          )}
        </TabsContent>

        <TabsContent value="revisions" className="space-y-3">
          {pendingRevs.length === 0 ? (
            <EmptyState label="No pending revisions." />
          ) : (
            pendingRevs.map((row) => (
              <RevCard
                key={row.id}
                row={row}
                rejecting={rejectingId === row.id}
                rejectReason={rejectReason}
                setRejectReason={setRejectReason}
                hours={approveHours[row.id] ?? hoursOf(row.sprint_points)}
                onHoursChange={setHoursFor(row.id)}
                onApprove={() => approveRev(row)}
                onRejectStart={() => {
                  setRejectingId(row.id);
                  setRejectReason("");
                }}
                onRejectCancel={() => {
                  setRejectingId(null);
                  setRejectReason("");
                }}
                onRejectConfirm={() => rejectRev(row.id)}
              />
            ))
          )}
          {revs.filter((r) => r.status !== "pending_admin").slice(0, 8).length > 0 && (
            <RecentList
              title="Recent revision activity"
              items={revs
                .filter((r) => r.status !== "pending_admin")
                .slice(0, 8)
                .map((r) => ({
                  id: r.id,
                  title: r.parent_task_name,
                  subtitle: `${r.requester?.full_name ?? "—"} · → ${r.revision_suffix}${
                    r.approved_points != null
                      ? r.sprint_points != null
                        ? ` · asked ${fmtPtH(r.sprint_points)}, approved ${fmtPtH(r.approved_points)}`
                        : ` · ${fmtPtH(r.approved_points)}`
                      : r.sprint_points != null
                        ? ` · ${fmtPtH(r.sprint_points)}`
                        : ""
                  }`,
                  status: r.status,
                  url: r.clickup_new_task_url,
                }))}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <Card className="border-dashed">
      <CardContent className="py-12 text-center text-body-medium text-m-on-surface-variant">
        {label}
      </CardContent>
    </Card>
  );
}

function BriefCard({
  row,
  retainers,
  projectId,
  onProjectChange,
  hours,
  onHoursChange,
  rejecting,
  changing,
  rejectReason,
  setRejectReason,
  onApprove,
  onRejectStart,
  onRejectCancel,
  onRejectConfirm,
  onChangesStart,
  onChangesCancel,
  onChangesConfirm,
}: {
  row: BriefJoined;
  retainers: { id: string; name: string; client_id: string | null; status: string }[];
  projectId: string | null;
  onProjectChange: (id: string | null) => void;
  hours: string;
  onHoursChange: (hours: string) => void;
  rejecting: boolean;
  changing: boolean;
  rejectReason: string;
  setRejectReason: (v: string) => void;
  onApprove: () => void;
  onRejectStart: () => void;
  onRejectCancel: () => void;
  onRejectConfirm: () => void;
  onChangesStart: () => void;
  onChangesCancel: () => void;
  onChangesConfirm: () => void;
}) {
  const clientRetainers = retainers.filter(
    (r) => r.status === "in_progress" && r.client_id === row.client?.id,
  );
  const timeChanged = isChanged(hours, row.sprint_points);

  return (
    <Card className="shadow-elev-1">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-title-medium">{row.task_name}</CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-label-small text-m-on-surface-variant">
              <span>{row.submitter?.full_name ?? "Unknown"}</span>
              <span>·</span>
              <span>{row.client?.name ?? "Unknown client"}</span>
              <span>·</span>
              <span>{row.clickup_list_name}</span>
              <span>·</span>
              <span>{fmtPtH(row.sprint_points)}</span>
              {row.is_internal && (
                <>
                  <span>·</span>
                  <Badge variant="secondary">Internal</Badge>
                </>
              )}
            </div>
          </div>
          <div className="text-label-small text-m-on-surface-variant whitespace-nowrap">
            {new Date(row.created_at).toLocaleString()}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 text-body-small md:grid-cols-3">
          <Answer label="Goal" value={row.goal} />
          <Answer label="Success" value={row.success_criteria} />
          <Answer label="Measurable" value={row.measurable_outcome} />
        </div>
        {row.change_request && (
          <p className="rounded-lg bg-m-surface-container-low p-3 text-body-small text-m-on-surface-variant whitespace-pre-wrap">
            <span className="text-m-on-surface">Resubmitted. You asked for: </span>
            {row.change_request}
          </p>
        )}
        {changing ? (
          <div className="space-y-3">
            <ApproveAt id={row.id} label="Suggest" hours={hours} onChange={onHoursChange} asked={row.sprint_points} who={row.submitter?.full_name} />
            <RejectBox
              value={rejectReason}
              onChange={setRejectReason}
              onCancel={onChangesCancel}
              onConfirm={onChangesConfirm}
              placeholder="What should change? The submitter edits the brief and sends it back."
              confirmLabel="Send back for changes"
              destructive={false}
            />
          </div>
        ) : rejecting ? (
          <RejectBox
            value={rejectReason}
            onChange={setRejectReason}
            onCancel={onRejectCancel}
            onConfirm={onRejectConfirm}
          />
        ) : (
          <div className="space-y-2">
            <ApproveAt id={row.id} hours={hours} onChange={onHoursChange} asked={row.sprint_points} who={row.submitter?.full_name} />
            {/* Enforced here, not on the staff form: the submitter rarely knows
                whether their task is covered by a retainer or is billable. */}
            {!row.is_internal && (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <label htmlFor={`alloc-${row.id}`} className="text-label-small text-m-on-surface-variant">
                  Delivered against
                </label>
                <select
                  id={`alloc-${row.id}`}
                  value={projectId ?? ""}
                  onChange={(e) => onProjectChange(e.target.value || null)}
                  className={cn(
                    "h-8 max-w-[18rem] rounded-md border bg-m-surface px-2 text-label-medium",
                    projectId ? "border-m-outline" : "border-m-error text-m-error",
                  )}
                >
                  <option value="">— where does this belong?</option>
                  {clientRetainers.length > 0 && (
                    <optgroup label="Retainer">
                      {clientRetainers.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="No retainer">
                    <option value={ADHOC}>Adhoc — bill separately</option>
                    <option value={INTERNAL}>Internal — our own work</option>
                  </optgroup>
                </select>
              </div>
            )}
            {!row.is_internal && !projectId && (
              <p className="text-right text-label-small text-m-error">
                {clientRetainers.length === 0
                  ? "This client has no live retainer — mark it adhoc to invoice it, or internal if it is our own work."
                  : "Approving without a choice puts this work in no budget and on no invoice."}
              </p>
            )}
            <ActionRow
              onReject={onRejectStart}
              onRequestChanges={onChangesStart}
              onApprove={onApprove}
              approveDisabled={(!row.is_internal && !projectId) || !(Number(hours) > 0)}
              approveLabel={timeChanged ? `Approve at ${Number(hours)}h & push to ClickUp` : "Approve & push to ClickUp"}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ExtCard({
  row,
  hours,
  onHoursChange,
  rejecting,
  asking,
  rejectReason,
  setRejectReason,
  onApprove,
  onRejectStart,
  onRejectCancel,
  onRejectConfirm,
  onAskStart,
  onAskCancel,
  onAskConfirm,
}: {
  row: ExtJoined;
  hours: string;
  onHoursChange: (hours: string) => void;
  rejecting: boolean;
  asking: boolean;
  rejectReason: string;
  setRejectReason: (v: string) => void;
  onApprove: () => void;
  onRejectStart: () => void;
  onRejectCancel: () => void;
  onRejectConfirm: () => void;
  onAskStart: () => void;
  onAskCancel: () => void;
  onAskConfirm: () => void;
}) {
  // Owner-tier rows stop here first: approving hands them on rather than
  // pushing to ClickUp. A reject here is terminal — it never reaches the owner.
  const isEscalation = row.tier === "owner";
  const asksTime = askedForPoints(row);
  const timeChanged = asksTime && isChanged(hours, row.extra_points);
  return (
    <Card className="shadow-elev-1">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-title-medium">{row.parent_task_name}</CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-label-small text-m-on-surface-variant">
              <span>{row.requester?.full_name ?? "—"}</span>
              <span>·</span>
              <span>{row.client?.name ?? "—"}</span>
              {askedForPoints(row) && (
                <>
                  <span>·</span>
                  <span>+{fmtPtH(row.extra_points)} on {fmtPtH(row.original_points)}</span>
                  <Badge variant={isEscalation ? "destructive" : "warning"} className="ml-1">
                    +{row.delta_pct}% · {row.tier}
                  </Badge>
                </>
              )}
              {row.requested_due_date !== null && (
                <>
                  <span>·</span>
                  <span>due {row.original_due_date ?? "—"} → {row.requested_due_date}</span>
                  {!askedForPoints(row) && (
                    <Badge variant={isEscalation ? "destructive" : "warning"} className="ml-1">
                      {row.tier}
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="text-label-small text-m-on-surface-variant whitespace-nowrap">
            {new Date(row.created_at).toLocaleString()}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <RequestContext taskId={row.parent_clickup_task_id} requestedPoints={row.extra_points} clientId={row.client_id} />

        {row.reason && <ExtField label="Reason for extra points">{row.reason}</ExtField>}
        {row.due_date_reason && (
          <ExtField label="Reason for due-date push">{row.due_date_reason}</ExtField>
        )}
        {row.info_request && <ExtField label="Question asked">{row.info_request}</ExtField>}
        {row.info_response && <ExtField label="Requester's answer">{row.info_response}</ExtField>}

        {asking ? (
          <AskBox
            value={rejectReason}
            onChange={setRejectReason}
            onCancel={onAskCancel}
            onConfirm={onAskConfirm}
          />
        ) : rejecting ? (
          <RejectBox
            value={rejectReason}
            onChange={setRejectReason}
            onCancel={onRejectCancel}
            onConfirm={onRejectConfirm}
          />
        ) : (
          <div className="space-y-2">
            {asksTime && (
              <ApproveAt
                id={row.id}
                label="Grant extra"
                hours={hours}
                onChange={onHoursChange}
                asked={row.extra_points}
                who={row.requester?.full_name}
                outcome={isEscalation ? "The owner approves this figure next." : undefined}
              />
            )}
            <ActionRow
              onReject={onRejectStart}
              onApprove={onApprove}
              onAsk={onAskStart}
                approveDisabled={asksTime && !(Number(hours) > 0)}
              approveLabel={
                isEscalation
                  ? timeChanged ? `Approve +${Number(hours)}h & send to owner` : "Approve & send to owner"
                  : timeChanged ? `Approve +${Number(hours)}h & push to ClickUp` : "Approve & push to ClickUp"
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RevCard({
  row,
  hours,
  onHoursChange,
  rejecting,
  rejectReason,
  setRejectReason,
  onApprove,
  onRejectStart,
  onRejectCancel,
  onRejectConfirm,
}: {
  row: RevJoined;
  hours: string;
  onHoursChange: (hours: string) => void;
  rejecting: boolean;
  rejectReason: string;
  setRejectReason: (v: string) => void;
  onApprove: () => void;
  onRejectStart: () => void;
  onRejectCancel: () => void;
  onRejectConfirm: () => void;
}) {
  return (
    <Card className="shadow-elev-1">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-title-medium">{row.parent_task_name}</CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-label-small text-m-on-surface-variant">
              <span>{row.requester?.full_name ?? "—"}</span>
              <span>·</span>
              <span>{row.client?.name ?? "—"}</span>
              <span>·</span>
              <Badge variant="warning" className="ml-1">→ {row.revision_suffix}</Badge>
              {row.sprint_points !== null && (
                <>
                  <span>·</span>
                  <span>{fmtPtH(row.sprint_points)}</span>
                </>
              )}
            </div>
          </div>
          <div className="text-label-small text-m-on-surface-variant whitespace-nowrap">
            {new Date(row.created_at).toLocaleString()}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <RequestContext taskId={row.parent_clickup_task_id} clientId={row.client_id} />

        {rejecting ? (
          <RejectBox
            value={rejectReason}
            onChange={setRejectReason}
            onCancel={onRejectCancel}
            onConfirm={onRejectConfirm}
          />
        ) : (
          <div className="space-y-2">
            {/* Requests from before revisions carried a time start blank, and
                may still be approved blank: the task then has no estimate. */}
            <ApproveAt id={row.id} hours={hours} onChange={onHoursChange} asked={row.sprint_points} who={row.requester?.full_name} />
            <ActionRow
              onReject={onRejectStart}
              onApprove={onApprove}
                approveDisabled={hours !== "" && !(Number(hours) > 0)}
              approveLabel={hours !== "" && isChanged(hours, row.sprint_points) ? `Approve at ${Number(hours)}h & create task` : "Approve & create task"}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Hours text for a points figure; blank when there is none. */
function hoursOf(points: number | string | null): string {
  return points === null ? "" : String(pointsToHours(Number(points)));
}

function isChanged(hours: string, asked: number | string | null): boolean {
  return hoursToPoints(Number(hours)) !== Number(asked);
}

/** The approver's time control, shared by all three cards. The ask is shown
 *  beside it whenever the approver moves off it, because the requester is
 *  told in chat that it changed. */
function ApproveAt({
  id,
  label = "Approve at",
  hours,
  onChange,
  asked,
  who,
  outcome,
}: {
  id: string;
  label?: string;
  hours: string;
  onChange: (hours: string) => void;
  asked: number | string | null;
  who: string | null | undefined;
  outcome?: string;
}) {
  const changed = asked !== null && hours !== "" && isChanged(hours, asked);
  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <label htmlFor={`hours-${id}`} className="text-label-small text-m-on-surface-variant">
          {label}
        </label>
        <TimePresetField id={`hours-${id}`} value={hours} onChange={onChange} />
      </div>
      {changed && (
        <p className="text-right text-label-small text-m-on-surface-variant">
          {who?.split(" ")[0] ?? "They"} asked for {fmtPtH(asked)}. They will be told it changed.
          {outcome && ` ${outcome}`}
        </p>
      )}
    </>
  );
}

function Answer({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <div className="text-label-small text-m-on-surface-variant">{label}</div>
      <p className="text-body-small text-m-on-surface whitespace-pre-wrap">{value}</p>
    </div>
  );
}

function RejectBox({
  value,
  onChange,
  onCancel,
  onConfirm,
  placeholder = "Reason for rejection (visible to submitter)",
  confirmLabel = "Confirm reject",
  destructive = true,
}: {
  value: string;
  onChange: (v: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
  placeholder?: string;
  confirmLabel?: string;
  destructive?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant={destructive ? "destructive" : "default"} size="sm" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

function ExtField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-label-small text-m-on-surface-variant">{label}</div>
      <p className="text-body-medium text-m-on-surface whitespace-pre-wrap">{children}</p>
    </div>
  );
}

function AskBox({
  value,
  onChange,
  onCancel,
  onConfirm,
}: {
  value: string;
  onChange: (v: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-2">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="What do you need to know before deciding?"
        rows={3}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={onConfirm}>
          Send question
        </Button>
      </div>
    </div>
  );
}

export function ActionRow({
  onReject,
  onApprove,
  onAsk,
  onRequestChanges,
  /** Approve is not available yet — a precondition is unmet. Reject stays
   *  open: refusing a brief never requires the precondition first. */
  approveDisabled = false,
  approveLabel,
}: {
  onReject: () => void;
  onApprove: () => void;
  onAsk?: () => void;
  onRequestChanges?: () => void;
  approveDisabled?: boolean;
  approveLabel: string;
}) {
  return (
    <div className="flex justify-end gap-2">
      {onAsk && (
        <Button variant="ghost" size="sm" onClick={onAsk} className="gap-2">
          <HelpCircle className="h-4 w-4" />
          Ask for info
        </Button>
      )}
      {onRequestChanges && (
        <Button variant="ghost" size="sm" onClick={onRequestChanges} className="gap-2">
          <PencilLine className="h-4 w-4" />
          Request changes
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={onReject} className="gap-2">
        <XCircle className="h-4 w-4" />
        Reject
      </Button>
      <Button onClick={onApprove} disabled={approveDisabled} className="gap-2">
        <CheckCircle2 className="h-4 w-4" />
        {approveLabel}
      </Button>
    </div>
  );
}

function RecentList({
  title,
  items,
}: {
  title: string;
  items: Array<{
    id: string;
    title: string;
    subtitle: string;
    status: string;
    url: string | null;
  }>;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-title-small text-m-on-surface-variant">{title}</h2>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-m-outline-variant bg-m-surface px-4 py-2"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="truncate text-body-medium">{item.title}</div>
              <div className="text-label-small text-m-on-surface-variant">{item.subtitle}</div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={recentBadgeVariant(item.status)}>{item.status}</Badge>
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-label-small text-m-primary inline-flex items-center gap-1 hover:underline"
                >
                  ClickUp <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function extensionSubtitle(r: ExtensionRequestRow): string {
  const parts: string[] = [];
  if (askedForPoints(r)) {
    parts.push(
      r.approved_extra_points != null
        ? `asked +${fmtPtH(r.extra_points)}, approved +${fmtPtH(r.approved_extra_points)}`
        : `+${fmtPtH(r.extra_points)} (${r.delta_pct}%)`,
    );
  }
  if (r.requested_due_date !== null) parts.push(`due → ${r.requested_due_date}`);
  return parts.join(" · ") || "—";
}

/** auto_approved only survives when its push to ClickUp failed, so it needs a person too. */
function awaitingExt(r: { status: string }): boolean {
  return r.status === "pending_admin" || r.status === "auto_approved";
}

function recentBadgeVariant(
  status: string,
): "default" | "secondary" | "destructive" | "outline" | "muted" | "success" | "warning" {
  if (status === "approved" || status === "auto_approved") return "success";
  if (status === "rejected") return "destructive";
  if (status === "changes_requested") return "warning";
  return "muted";
}

export default Approvals;
