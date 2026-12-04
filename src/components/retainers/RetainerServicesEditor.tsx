import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ServicePicker } from "@/components/ServicePicker";
import { retainerRowPreview } from "@/lib/retainerMath";
import { errorMessage } from "@/lib/utils";
import { useServices, useUpdateService } from "@/hooks/useServices";
import { useTeam } from "@/hooks/useTeam";
import {
  useRetainerServices,
  useUpdateRetainerServices,
  useProvisionRetainerNow,
  useReprovisionRetainerMonth,
  type RetainerServiceInput,
} from "@/hooks/useRetainerServices";

const CADENCES = ["daily", "weekly", "biweekly", "monthly", "custom"] as const;
type Cadence = (typeof CADENCES)[number];

type Row = {
  rowId: string;
  id?: string; // existing DB row id (undefined = new)
  service_id: string;
  cadence: Cadence;
  occurrences_per_month: number;
  points_per_occurrence: number;
  default_assignees: string[];
  is_live_eligible: boolean;
  occurrence_labels: string[];
  clickup_task_template_id: string;
  task_description: string;
  checklist_items: string[];
  label_as_task_name: boolean;
  occurrence_start_days: number[]; // per-occurrence start day-of-month (0 = auto)
  occurrence_due_days: number[]; // per-occurrence due day-of-month (0 = auto)
  roll_up_monthly: boolean; // one monthly task per person instead of per occurrence
  is_ongoing: boolean; // one undated task, reused every month (0226)
  nameEdit?: string; // inline edit of the catalogue service name (undefined = unchanged)
};

let seq = 0;
const nextRowId = () => `row-${seq++}`;

function rowIsValid(r: Row): boolean {
  return (
    !!r.service_id &&
    r.occurrences_per_month > 0 &&
    r.points_per_occurrence > 0 &&
    r.default_assignees.length >= 1
  );
}

export function RetainerServicesEditor({ projectId }: { projectId: string }) {
  const { data: services = [] } = useServices();
  const { data: team = [] } = useTeam();
  const { data: loaded } = useRetainerServices(projectId);
  const update = useUpdateRetainerServices();
  const provision = useProvisionRetainerNow();
  const reprovision = useReprovisionRetainerMonth();
  const updateService = useUpdateService();

  const [rows, setRows] = useState<Row[]>([]);
  // When a service is removed, also trash this month's ClickUp tasks for it
  // (only ones with no logged time). On by default — see the orphan-cleanup fix.
  const [cleanupRemoved, setCleanupRemoved] = useState(true);
  // Initialise once per project; re-sync after a save (which assigns ids to new
  // rows). Reset via initedRef so a refetch re-seeds from canonical server state.
  const initedRef = useRef<string | null>(null);
  useEffect(() => {
    if (loaded && initedRef.current !== projectId) {
      setRows(
        loaded.map((s) => ({
          rowId: nextRowId(),
          id: s.id,
          service_id: s.service_id,
          cadence: (CADENCES as readonly string[]).includes(s.cadence) ? (s.cadence as Cadence) : "monthly",
          occurrences_per_month: Number(s.occurrences_per_month),
          points_per_occurrence: Number(s.points_per_occurrence),
          default_assignees: s.default_assignees ?? [],
          is_live_eligible: s.is_live_eligible,
          occurrence_labels: s.occurrence_labels ?? [],
          clickup_task_template_id: s.clickup_task_template_id ?? "",
          task_description: s.task_description ?? "",
          checklist_items: s.checklist_items ?? [],
          label_as_task_name: s.label_as_task_name ?? false,
          occurrence_start_days: s.occurrence_start_days ?? [],
          occurrence_due_days: s.occurrence_due_days ?? [],
          roll_up_monthly: s.roll_up_monthly ?? false,
          is_ongoing: s.is_ongoing ?? false,
        })),
      );
      initedRef.current = projectId;
    }
  }, [loaded, projectId]);

  const pickedServiceIds = useMemo(() => new Set(rows.map((r) => r.service_id)), [rows]);
  const serviceName = (id: string) => services.find((s) => s.id === id)?.name ?? "(unknown service)";
  const valid = rows.length > 0 && rows.every(rowIsValid);

  function addServiceRow(serviceId: string) {
    setRows((prev) => [
      ...prev,
      {
        rowId: nextRowId(),
        service_id: serviceId,
        cadence: "monthly",
        occurrences_per_month: 1,
        points_per_occurrence: 1,
        default_assignees: [],
        is_live_eligible: false,
        occurrence_labels: [],
        clickup_task_template_id: "",
        task_description: "",
        checklist_items: [],
        label_as_task_name: false,
        occurrence_start_days: [],
        occurrence_due_days: [],
        roll_up_monthly: false,
        is_ongoing: false,
      },
    ]);
  }
  function patchRow(rowId: string, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  }
  function removeRow(rowId: string) {
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  }
  function toggleAssignee(rowId: string, memberId: string) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        const has = r.default_assignees.includes(memberId);
        return {
          ...r,
          default_assignees: has
            ? r.default_assignees.filter((id) => id !== memberId)
            : [...r.default_assignees, memberId],
        };
      }),
    );
  }

  function setLabel(rowId: string, index: number, value: string) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        const labels = [...r.occurrence_labels];
        labels[index] = value;
        return { ...r, occurrence_labels: labels };
      }),
    );
  }

  // Set a per-occurrence start/due day-of-month (0 / NaN = auto).
  function setDay(rowId: string, kind: "start" | "due", index: number, value: string) {
    const day = value === "" ? 0 : Number(value);
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        const key = kind === "start" ? "occurrence_start_days" : "occurrence_due_days";
        const days = [...r[key]];
        days[index] = Number.isFinite(day) ? day : 0;
        return { ...r, [key]: days };
      }),
    );
  }

  async function save() {
    if (!valid) return;
    // Persist any inline service-name edits to the catalogue first.
    const renames = rows.filter(
      (r) => r.nameEdit !== undefined && r.nameEdit.trim() && r.nameEdit.trim() !== serviceName(r.service_id),
    );
    for (const r of renames) {
      try {
        await updateService.mutateAsync({ id: r.service_id, patch: { name: r.nameEdit!.trim() } });
      } catch (e) {
        toast.error(`Rename failed: ${errorMessage(e)}`);
        return;
      }
    }
    const payload: RetainerServiceInput[] = rows.map((r) => ({
      id: r.id,
      service_id: r.service_id,
      cadence: r.cadence,
      occurrences_per_month: r.occurrences_per_month,
      points_per_occurrence: r.points_per_occurrence,
      default_assignees: r.default_assignees,
      is_live_eligible: r.is_live_eligible,
      occurrence_labels: r.occurrence_labels,
      clickup_task_template_id: r.clickup_task_template_id.trim() || null,
      task_description: r.task_description.trim() || null,
      checklist_items: r.checklist_items,
      label_as_task_name: r.label_as_task_name,
      occurrence_start_days: r.occurrence_start_days,
      occurrence_due_days: r.occurrence_due_days,
      roll_up_monthly: r.roll_up_monthly,
      is_ongoing: r.is_ongoing,
    }));
    update.mutate(
      { projectId, services: payload, cleanupRemovedTasks: cleanupRemoved },
      {
        onSuccess: (res) => {
          initedRef.current = null; // re-seed rows (new rows gain ids) on refetch
          const parts = [
            res.updated ? `${res.updated} updated` : "",
            res.inserted ? `${res.inserted} added` : "",
            res.deleted ? `${res.deleted} removed` : "",
            res.tasks_removed ? `${res.tasks_removed} ClickUp task(s) cleaned up` : "",
            res.tasks_kept_logged ? `${res.tasks_kept_logged} kept (had logged time)` : "",
          ].filter(Boolean);
          toast.success(`Services saved${parts.length ? ` — ${parts.join(", ")}` : ""}`);
        },
        onError: (e) => toast.error(`Failed to save services: ${errorMessage(e)}`),
      },
    );
  }

  function provisionNow() {
    provision.mutate(projectId, {
      onSuccess: (res) =>
        toast.success(
          `Provisioned this period${res.created ? ` — ${res.created} new` : " — nothing new"}`,
        ),
      onError: (e) => toast.error(`Failed to provision: ${errorMessage(e)}`),
    });
  }

  function reprovisionMonth() {
    if (
      !confirm(
        "Re-create this month's ClickUp tasks to match the saved services (names, labels, cadence)?\n\n" +
          "Save your changes first. Tasks that already have logged hours are left untouched.",
      )
    ) return;
    reprovision.mutate(projectId, {
      onSuccess: (res) => {
        const parts = [
          res.reprovisioned ? `${res.reprovisioned} updated` : "",
          res.created ? `${res.created} created` : "",
          res.skipped_logged ? `${res.skipped_logged} kept (had logged time)` : "",
        ].filter(Boolean);
        toast.success(
          `Re-provisioned this month${parts.length ? ` — ${parts.join(", ")}` : " — nothing to change"}`,
        );
      },
      onError: (e) => toast.error(`Failed to re-provision: ${errorMessage(e)}`),
    });
  }

  return (
    <div className="space-y-3">
      <ServicePicker
        excludeIds={pickedServiceIds}
        onPick={addServiceRow}
        placeholder="Search services to add a recurring row…"
      />

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-m-outline-variant p-6 text-center text-sm text-muted-foreground">
          No recurring services. Add at least one above.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.rowId} className="space-y-3 rounded-lg border border-m-outline-variant bg-m-surface p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 space-y-1">
                  <Input
                    value={r.nameEdit ?? serviceName(r.service_id)}
                    onChange={(e) => patchRow(r.rowId, { nameEdit: e.target.value })}
                    aria-label="Service name"
                    className="text-title-small font-medium"
                  />
                  <p className="text-label-small text-m-on-surface-variant">
                    Renames the service everywhere it's used.
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeRow(r.rowId)} aria-label="Remove service">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-label-small text-m-on-surface-variant">Cadence</Label>
                  <select
                    value={r.cadence}
                    onChange={(e) => patchRow(r.rowId, { cadence: e.target.value as Cadence })}
                    className="h-10 w-full rounded-md border bg-background px-2 text-sm"
                  >
                    {CADENCES.map((c) => (
                      <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-label-small text-m-on-surface-variant">Occurrences / month</Label>
                  <Input
                    type="number"
                    min="1"
                    value={r.occurrences_per_month}
                    onChange={(e) => patchRow(r.rowId, { occurrences_per_month: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-label-small text-m-on-surface-variant">Points / occurrence</Label>
                  <Input
                    type="number"
                    min="1"
                    value={r.points_per_occurrence}
                    onChange={(e) => patchRow(r.rowId, { points_per_occurrence: Number(e.target.value) })}
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-body-small text-m-on-surface">
                    <input
                      type="checkbox"
                      checked={r.is_live_eligible}
                      onChange={(e) => patchRow(r.rowId, { is_live_eligible: e.target.checked })}
                    />
                    Live-eligible
                  </label>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-label-small text-m-on-surface-variant">Assignees (at least one)</Label>
                <div className="flex flex-wrap gap-2">
                  {team.map((m) => {
                    const selected = r.default_assignees.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleAssignee(r.rowId, m.id)}
                        className={
                          "flex h-7 items-center gap-1 rounded-md border px-3 text-label-small transition-colors " +
                          (selected
                            ? "border-m-primary bg-m-primary text-m-on-primary"
                            : "border-m-outline-variant text-m-on-surface-variant hover:text-m-on-surface")
                        }
                      >
                        {selected && <Check className="h-3 w-3" />}
                        {m.full_name}
                      </button>
                    );
                  })}
                </div>
              </div>
              {!r.is_live_eligible && (
                <label className="flex items-start gap-2 text-label-small text-m-on-surface">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={r.is_ongoing}
                    onChange={(e) => patchRow(r.rowId, { is_ongoing: e.target.checked })}
                  />
                  <span>
                    Ongoing, not scheduled
                    <span className="block text-label-small text-m-on-surface-variant">
                      One undated [Ongoing] task per person, made once and kept open. Time is logged against it
                      every month. For admin routines Rize tracks, where a task per day adds nothing.
                    </span>
                  </span>
                </label>
              )}
              {!r.is_live_eligible && !r.is_ongoing && Math.round(r.occurrences_per_month) > 1 && (
                <label className="flex items-start gap-2 text-label-small text-m-on-surface">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={r.roll_up_monthly}
                    onChange={(e) => patchRow(r.rowId, { roll_up_monthly: e.target.checked })}
                  />
                  <span>
                    Roll up into one monthly task per person
                    <span className="block text-label-small text-m-on-surface-variant">
                      One task per assignee for the whole month (holds all {Math.round(r.occurrences_per_month)}{" "}
                      occurrences' hours), instead of {Math.round(r.occurrences_per_month)} separate tasks each.
                      Great for daily standups / weekly status.
                    </span>
                  </span>
                </label>
              )}
              {!r.is_live_eligible &&
                !r.is_ongoing &&
                Math.round(r.occurrences_per_month) >= 1 &&
                Math.round(r.occurrences_per_month) <= 20 && (
                  <div className="space-y-1.5">
                    <Label className="text-label-small text-m-on-surface-variant">
                      {r.roll_up_monthly
                        ? "Monthly task (optional — label + start/due day-of-month for the rolled-up task; blank = auto)"
                        : "Tasks (optional — label + start/due day-of-month per occurrence; days repeat each month, blank = auto)"}
                    </Label>
                    <div className="space-y-2">
                      {Array.from({ length: r.roll_up_monthly ? 1 : Math.round(r.occurrences_per_month) }).map((_, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <Input
                            value={r.occurrence_labels[i] ?? ""}
                            onChange={(e) => setLabel(r.rowId, i, e.target.value)}
                            placeholder={`Task ${i + 1} label`}
                            className="flex-1"
                          />
                          <Input
                            type="number"
                            min="1"
                            max="31"
                            value={r.occurrence_start_days[i] ? r.occurrence_start_days[i] : ""}
                            onChange={(e) => setDay(r.rowId, "start", i, e.target.value)}
                            placeholder="Start day"
                            aria-label={`Task ${i + 1} start day of month`}
                            className="w-24"
                          />
                          <Input
                            type="number"
                            min="1"
                            max="31"
                            value={r.occurrence_due_days[i] ? r.occurrence_due_days[i] : ""}
                            onChange={(e) => setDay(r.rowId, "due", i, e.target.value)}
                            placeholder="Due day"
                            aria-label={`Task ${i + 1} due day of month`}
                            className="w-24"
                          />
                        </div>
                      ))}
                    </div>
                    <label className="flex items-center gap-2 text-label-small text-m-on-surface-variant">
                      <input
                        type="checkbox"
                        checked={r.label_as_task_name}
                        onChange={(e) => patchRow(r.rowId, { label_as_task_name: e.target.checked })}
                      />
                      Use the label as the task name (hide the service name)
                    </label>
                  </div>
                )}
              {!r.is_live_eligible && (
                <div className="space-y-1.5">
                  <Label className="text-label-small text-m-on-surface-variant">
                    ClickUp Task Template ID (optional — stamps each task from a template, incl. its checklist & fields)
                  </Label>
                  <Input
                    value={r.clickup_task_template_id}
                    onChange={(e) => patchRow(r.rowId, { clickup_task_template_id: e.target.value })}
                    placeholder="e.g. t-869xxxxx"
                  />
                </div>
              )}
              {!r.is_live_eligible && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-label-small text-m-on-surface-variant">
                      Task description (optional — added to each task)
                    </Label>
                    <textarea
                      value={r.task_description}
                      onChange={(e) => patchRow(r.rowId, { task_description: e.target.value })}
                      placeholder="Standing instructions for every task…"
                      className="min-h-[64px] w-full rounded-md border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-label-small text-m-on-surface-variant">
                      Checklist items (optional — one per line)
                    </Label>
                    <textarea
                      value={r.checklist_items.join("\n")}
                      onChange={(e) => patchRow(r.rowId, { checklist_items: e.target.value.split("\n") })}
                      placeholder="Before &amp; After Screenshot"
                      className="min-h-[64px] w-full rounded-md border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}
              <p className="text-label-small text-m-on-surface-variant">
                {retainerRowPreview(r.occurrences_per_month, r.points_per_occurrence, r.default_assignees.length, r.is_live_eligible)}
              </p>
              {!rowIsValid(r) && (
                <p className="text-label-small text-m-error">
                  Needs positive occurrences and points, and at least one assignee.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={provisionNow}
            disabled={provision.isPending}
            title="Create this month's ClickUp tasks for any newly-added services"
          >
            {provision.isPending ? "Provisioning…" : "Provision now"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={reprovisionMonth}
            disabled={reprovision.isPending}
            title="Re-create this month's tasks to match the saved names/labels (tasks with logged hours are kept)"
          >
            {reprovision.isPending ? "Re-provisioning…" : "Re-provision this month"}
          </Button>
        </div>
        <Button size="sm" onClick={save} disabled={!valid || update.isPending || updateService.isPending}>
          {update.isPending || updateService.isPending ? "Saving…" : "Save services"}
        </Button>
      </div>
      <label className="flex items-center gap-2 pt-1 text-label-small text-m-on-surface-variant">
        <input
          type="checkbox"
          checked={cleanupRemoved}
          onChange={(e) => setCleanupRemoved(e.target.checked)}
        />
        When I remove a service, also delete this month's ClickUp tasks for it (only ones with no logged time)
      </label>
      <p className="text-label-small text-m-on-surface-variant">
        Changes apply to next month automatically. "Provision now" adds newly-added services to this month;
        "Re-provision this month" updates this month's task names/labels to match (tasks with logged hours are kept).
      </p>
    </div>
  );
}
