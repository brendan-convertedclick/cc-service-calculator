// supabase/functions/provision-retainer-period/index.ts
//
// Request:  POST { project_id: string, period_start?: string, rename_existing?: boolean }
// Response: 200 { created, reused, patched, failed_count, failed? }
//
// `created` counts periods where ClickUp ACTUALLY took a task. A period the
// ClickUp create failed on is reported in `failed` and NOT written to
// provisioned_tasks — writing it anyway used to report success, claim the month
// was done, and then let the unique index refuse every retry, so the month could
// never heal.
//
// Provisions ClickUp tasks for one retainer's period (default = current month).
// Idempotent: rerunning for the same (recurring_service × assignee × period)
// inserts nothing new (unique index).
//
// Per assignee × service:
//   if tracking_mode='live' AND service.is_live_eligible: ensure ONE perpetual task
//   else: seed N discrete dated tasks (N = occurrences_per_month)
//
// Each task is named "{Service} - Week # - DFT V1.1". The client and the month
// are deliberately absent (Lisa, 2026-09-17): the list already says whose it is
// and the due date already says when, so repeating them was noise. The
// "Week #" segment is dropped for monthly-cadence services. Each task carries the
// ClickUp custom fields Client Name / Engagement Type / Work Stream / Date of
// Engagement plus native sprint points — matching the /brief task convention.
//
// When called with rename_existing=true, already-provisioned tasks for the
// period are PATCHed (renamed + fields + points) instead of skipped. This is a
// deliberate one-off backfill switch — routine provisioning leaves existing
// tasks untouched so it never clobbers a manual revision suffix (DFT V2.1 /
// REV V1.1).

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cors, json } from "../_shared/helpers.ts";
import { createServiceRoleClient } from "../_shared/supabase-client.ts";
import { cuFetch } from "../_shared/clickup.ts";
import { getOperatorClickupToken } from "../_shared/clickup-token.ts";
import { addClickupChecklist, findCustomField, resolveDropdownOption } from "../_shared/clickup.ts";
import type { CuField } from "../_shared/clickup.ts";

const POINT_TO_MIN = 15;
const REVISION_SUFFIX = "DFT V1.1";

type CustomField = { id: string; value: string | number };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors() });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  try {
    const { project_id, period_start, rename_existing, force_service_ids, force_all, skip_logged } =
      (await req.json()) as {
        project_id?: string;
        period_start?: string;
        rename_existing?: boolean;
        // Services to re-provision: trash their existing ClickUp tasks for the
        // period and recreate from the current config (e.g. after a live→manual
        // or occurrences change mid-period).
        force_service_ids?: string[];
        // Re-provision EVERY service in the retainer (self-serve button).
        force_all?: boolean;
        // When re-provisioning, skip any (service × assignee) whose existing
        // tasks already have logged hours, so time isn't lost.
        skip_logged?: boolean;
      };
    if (!project_id) return json({ error: "project_id required" }, 400);

    const sb = createServiceRoleClient();
    // Prefer the operator's own ClickUp OAuth token so provisioned tasks read
    // "assigned by <them>" in ClickUp, not the shared PAT owner. Falls back to
    // the shared PAT (e.g. the monthly cron, which sends no user auth).
    const { token: clickupPat } = await getOperatorClickupToken(req);
    if (!clickupPat) return json({ error: "CLICKUP_PAT secret not set" }, 500);

    // Resolve period, normalised to a whole calendar month (defaults to the
    // current month). Passing the retainer's start date lands the first period
    // on that month rather than "now".
    const periodStart = firstOfMonth(period_start ? new Date(period_start) : new Date());
    const periodEnd = lastOfMonth(periodStart);

    const { data: project, error: pErr } = await sb
      .from("projects")
      .select("id, clickup_list_id, client_id, clickup_parent_task_id, clickup_work_stream_override")
      .eq("id", project_id)
      .single();
    if (pErr || !project) return json({ error: pErr?.message ?? "Project not found" }, 404);
    if (!project.clickup_list_id) {
      return json({ error: "Project has no clickup_list_id — cannot provision tasks." }, 400);
    }

    // Paused services are skipped (0163). This is the ONLY place that has to
    // know: pausing stops the provisioner and nothing else, so a paused service
    // still shows on the retainer and still owns the tasks it made before.
    // It exists because the alternative was deleting the service, which
    // cascades away its provisioned_tasks and quietly rewrites past months.
    const { data: services } = await sb
      .from("retainer_recurring_services")
      .select("*")
      .eq("project_id", project_id)
      .is("paused_at", null);
    if (!services || services.length === 0) {
      return json({ created: 0, reused: 0, patched: 0, note: "No recurring services on this project." });
    }

    // --- Resolve naming + custom-field inputs ---------------------------------
    const clientRow = project.client_id
      ? (await sb.from("clients").select("name, clickup_client_name").eq("id", project.client_id).single()).data as
        | { name?: string; clickup_client_name?: string | null }
        | null
      : null;
    // Real name drives the task title; the ClickUp dropdown option label
    // (clickup_client_name override, falling back to the name) drives the
    // "Client Name" custom field — they differ for some clients.
    const clientName = clientRow?.name ?? "";
    const clickupClientName = clientRow?.clickup_client_name ?? clientName;

    // ClickUp custom field definitions for this list (drives Client Name /
    // Engagement Type / Work Stream / Date of Engagement). Failure → empty, so
    // tasks still create, just without custom fields.
    let cuFields: CuField[] = [];
    const fieldsRes = await fetch(
      `https://api.clickup.com/api/v2/list/${project.clickup_list_id}/field`,
      { headers: { Authorization: clickupPat, "Content-Type": "application/json" } },
    );
    if (fieldsRes.ok) cuFields = ((await fieldsRes.json()).fields ?? []) as CuField[];

    // Service name + dominant department (the service's "Work Stream"), keyed by
    // service_id. Dominant = the allocation with the highest pct.
    const serviceIds = [...new Set((services as Array<{ service_id: string }>).map((s) => s.service_id))];
    const serviceNameById = new Map<string, string>();
    const serviceDeptById = new Map<string, string>();
    // Per-service Work Stream override (wins over the department mapping).
    const serviceWsOverride = new Map<string, string>();
    if (serviceIds.length > 0) {
      const [{ data: svcRows }, { data: depts }, { data: allocs }] = await Promise.all([
        sb.from("services").select("id, name, clickup_work_stream").in("id", serviceIds),
        sb.from("departments").select("id, name, clickup_work_stream"),
        sb.from("service_allocation_resolved").select("service_id, department_id, pct").in("service_id", serviceIds),
      ]);
      for (const s of (svcRows ?? []) as Array<{ id: string; name: string; clickup_work_stream: string | null }>) {
        serviceNameById.set(s.id, s.name);
        if (s.clickup_work_stream) serviceWsOverride.set(s.id, s.clickup_work_stream);
      }
      // The Work Stream ClickUp option label for a department: the
      // clickup_work_stream override, else the department name.
      const deptWorkStreamById = new Map<string, string>(
        ((depts ?? []) as Array<{ id: string; name: string; clickup_work_stream: string | null }>)
          .map((d) => [d.id, d.clickup_work_stream ?? d.name]),
      );
      // Pick the highest-pct department per service.
      const topByService = new Map<string, { dept_id: string; pct: number }>();
      for (const a of (allocs ?? []) as Array<{ service_id: string; department_id: string | null; pct: number | null }>) {
        if (!a.department_id || a.pct == null) continue;
        const cur = topByService.get(a.service_id);
        if (!cur || a.pct > cur.pct) topByService.set(a.service_id, { dept_id: a.department_id, pct: a.pct });
      }
      for (const [svcId, top] of topByService) {
        const ws = deptWorkStreamById.get(top.dept_id);
        if (ws) serviceDeptById.set(svcId, ws);
      }
    }

    const buildCustomFields = (serviceId: string, dateMs: number): CustomField[] => {
      const cf: CustomField[] = [];
      if (clickupClientName) {
        const c = resolveDropdownOption(cuFields, "Client Name", clickupClientName);
        if (c) cf.push(c);
      }
      const eng = resolveDropdownOption(cuFields, "Engagement Type", "Task");
      if (eng) cf.push(eng);
      // Retainer-level override wins over the per-service / department mapping —
      // e.g. an Admin retainer where every task should read Work Stream = Admin.
      const wsName = project.clickup_work_stream_override ||
        serviceWsOverride.get(serviceId) || serviceDeptById.get(serviceId);
      if (wsName) {
        const ws = resolveDropdownOption(cuFields, "Work Stream", wsName);
        if (ws) cf.push(ws);
      }
      const dateField = findCustomField(cuFields, "Date of Engagement", "date");
      if (dateField) cf.push({ id: dateField.id, value: dateMs });
      return cf;
    };

    const taskName = (
      serviceId: string,
      d: Date,
      cadence: string,
      label?: string,
      labelAsName?: boolean,
      contentMonthOffset?: number | null,
    ): string => {
      const serviceName = serviceNameById.get(serviceId) ?? "Service";
      const hasLabel = !!(label && label.trim());
      // Social posts are made months ahead: name the month they are for, not
      // the month they are made in (0203).
      const contentMonth = contentMonthOffset == null ? "" : new Date(
        Date.UTC(periodStart.getUTCFullYear(), periodStart.getUTCMonth() + contentMonthOffset, 1),
      ).toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) + " - ";
      const week = contentMonth + (cadence === "monthly" ? "" : `Week ${weekOfMonth(d)} - `);
      // labelAsName: the label IS the task name — drop the service name entirely
      // (for services whose labels are full task descriptions).
      if (labelAsName && hasLabel) {
        return `${label!.trim()} - ${week}${REVISION_SUFFIX}`;
      }
      // Otherwise the optional label sits in front of the service name.
      const labelPart = hasLabel ? `${label!.trim()} - ` : "";
      return `${labelPart}${serviceName} - ${week}${REVISION_SUFFIX}`;
    };
    const liveTaskName = (serviceId: string): string => {
      const serviceName = serviceNameById.get(serviceId) ?? "Service";
      return `[Live] ${serviceName} - ${REVISION_SUFFIX}`;
    };
    const pointsFor = (svc: { points_per_occurrence: number }): number =>
      Math.max(1, Math.round(svc.points_per_occurrence));

    let created = 0;
    // Periods ClickUp refused. Returned rather than swallowed: a caller that
    // sees created:0, failed:1 can retry; one that sees created:1 cannot know
    // anything is wrong.
    const failed: Array<{ service_id: string; assignee_id: string; reason: string }> = [];
    let reused = 0;
    let patched = 0;
    let reprovisioned = 0;
    let skipped_logged = 0;

    for (const svc of services as Array<{
      id: string;
      service_id: string;
      cadence: string;
      occurrences_per_month: number;
      points_per_occurrence: number;
      default_assignees: string[];
      is_live_eligible: boolean;
      occurrence_labels: string[] | null;
      label_as_task_name: boolean;
      clickup_task_template_id: string | null;
      task_description: string | null;
      checklist_items: string[] | null;
      occurrence_start_days: number[] | null;
      occurrence_due_days: number[] | null;
      roll_up_monthly: boolean | null;
      recur_weekday: number | null;
      content_month_offset: number | null;
      is_ongoing: boolean | null;
    }>) {
      // Shared mode: when a service has per-occurrence labels (e.g. one task per
      // website), every listed assignee sits on the SAME labelled tasks (doer +
      // checker) rather than each getting their own copies. Resolve all their
      // ClickUp ids up front and run the assignee loop once, keyed on the first.
      const sharedMode = (svc.occurrence_labels ?? []).filter((l) => l && l.trim()).length > 0;
      let sharedClickupIds: number[] = [];
      if (sharedMode) {
        const { data: members } = await sb
          .from("team_members")
          .select("id, clickup_user_id")
          .in("id", svc.default_assignees);
        sharedClickupIds = (members ?? [])
          .map((m) => (m as { clickup_user_id: number | null }).clickup_user_id)
          .filter((x): x is number => typeof x === "number");
      }
      const assigneeLoop = sharedMode ? svc.default_assignees.slice(0, 1) : svc.default_assignees;
      for (const assigneeId of assigneeLoop) {
        const { data: member } = await sb
          .from("team_members")
          .select("id, full_name, clickup_user_id, tracking_mode")
          .eq("id", assigneeId)
          .single();
        if (!member) continue;

        // Ongoing (0226): one undated task, made once and reused every month.
        // Checked before the per-period logic so force/rename never trash or
        // re-date it: it carries every month's tracked time.
        if (svc.is_ongoing) {
          const { data: prior } = await sb
            .from("provisioned_tasks")
            .select("clickup_task_ids")
            .eq("recurring_service_id", svc.id)
            .eq("assignee_id", assigneeId)
            .eq("mode", "ongoing");
          // A month that already has its dated tasks keeps them (they hold
          // that month's time); the ongoing task starts the month after.
          const { data: datedThisMonth } = await sb
            .from("provisioned_tasks")
            .select("id")
            .eq("recurring_service_id", svc.id)
            .eq("assignee_id", assigneeId)
            .eq("period_start", isoDate(periodStart))
            .maybeSingle();
          if (datedThisMonth || (prior ?? []).some((r) => ((r as { clickup_task_ids: string[] | null }).clickup_task_ids ?? []).length)) {
            reused += 1;
            continue;
          }
          const clickupId = (member as { clickup_user_id: number | null }).clickup_user_id;
          const id = await createClickupTask(clickupPat, project.clickup_list_id!, {
            name: `[Ongoing] ${(svc.occurrence_labels ?? []).find((l) => l?.trim())?.trim() ??
              serviceNameById.get(svc.service_id) ?? "Service"}`,
            description: svc.task_description?.trim() ||
              "Ongoing task: log time here every time you do this. It stays open; nothing is scheduled.",
            assigneeIds: sharedMode ? sharedClickupIds : clickupId ? [clickupId] : [],
            timeEstimateMs: 0,
            parent: project.clickup_parent_task_id ?? undefined,
            customFields: buildCustomFields(svc.service_id, periodStart.getTime()),
          });
          if (!id) {
            failed.push({ service_id: svc.id, assignee_id: assigneeId, reason: "ClickUp did not create the ongoing task" });
            continue;
          }
          await sb.from("provisioned_tasks").insert({
            project_id,
            recurring_service_id: svc.id,
            assignee_id: assigneeId,
            period_start: isoDate(periodStart),
            period_end: isoDate(periodEnd),
            mode: "ongoing",
            clickup_task_ids: [id],
          });
          created += 1;
          continue;
        }

        const mode =
          (member as { tracking_mode?: string }).tracking_mode === "live" && svc.is_live_eligible
            ? "live"
            : "manual";

        // A month rolling over is NOT evidence the work was done. This used to
        // close every prior-period task here, which erased the one thing the
        // start of a month is for: seeing what did and did not get finished.
        // On 2026-09-01 it closed 77 genuinely-open tasks and they had to be
        // restored by hand from ClickUp's status history. Removed at Lisa's
        // request — a task is closed by the person who did it, or not at all.

        // Idempotency check: existing row?
        let { data: existing } = await sb
          .from("provisioned_tasks")
          .select("id, clickup_task_ids")
          .eq("recurring_service_id", svc.id)
          .eq("assignee_id", assigneeId)
          .eq("period_start", isoDate(periodStart))
          .maybeSingle();
        // A row with no task ids is a month nothing was made for (an old failed
        // create, or every task deleted in ClickUp). Counting it as done is what
        // left 12 October tasks missing; drop it so this run makes the task.
        if (existing && !((existing as { clickup_task_ids: string[] | null }).clickup_task_ids ?? []).length) {
          await sb.from("provisioned_tasks").delete().eq("id", (existing as { id: string }).id);
          existing = null;
        }
        const forceReprovision = !!force_all || (force_service_ids ?? []).includes(svc.service_id);
        if (existing && !forceReprovision) {
          if (rename_existing) {
            // One-off backfill: rename + set fields + points on the tasks that
            // were created before this convention existed.
            const ids = (existing as { clickup_task_ids: string[] | null }).clickup_task_ids ?? [];
            const weekdayMode = svc.recur_weekday != null;
            const isMonthly = !weekdayMode && svc.cadence === "monthly";
            const dates = mode === "live"
              ? [periodStart]
              : weekdayMode
              ? weekdayDatesInPeriod(periodStart, periodEnd, svc.recur_weekday!)
              : plannedTaskDates(periodStart, periodEnd, svc.cadence, svc.occurrences_per_month);
            for (let i = 0; i < ids.length; i++) {
              const d = dates[i] ?? dates[dates.length - 1] ?? periodStart;
              const name = mode === "live"
                ? liveTaskName(svc.service_id)
                : taskName(
                  svc.service_id,
                  d,
                  weekdayMode ? "weekly" : svc.cadence,
                  svc.occurrence_labels?.[i],
                  svc.label_as_task_name,
                  svc.content_month_offset,
                );
              const engagementMs = (mode === "live" || isMonthly ? periodStart : d).getTime();
              const cf = buildCustomFields(svc.service_id, engagementMs);
              const startDay = svc.occurrence_start_days?.[i];
              const dueDay = svc.occurrence_due_days?.[i];
              const dueDate = mode === "live"
                ? undefined
                : dueDay ? dayInPeriod(periodStart, dueDay).getTime()
                : isMonthly ? periodEnd.getTime() : d.getTime();
              const startDate = mode === "live"
                ? undefined
                : startDay ? dayInPeriod(periodStart, startDay).getTime()
                : isMonthly ? periodStart.getTime() : undefined;
              const pr = await patchClickupTask(clickupPat, ids[i], {
                name,
                points: pointsFor(svc),
                customFields: cf,
                parent: project.clickup_parent_task_id ?? undefined,
                startDate,
                dueDate,
              });
              if (pr.renameOk) patched += 1;
            }
          }
          reused += 1;
          continue;
        }

        if (existing && forceReprovision) {
          const staleIds = (existing as { clickup_task_ids: string[] | null }).clickup_task_ids ?? [];
          // Guard: never trash a task that already has logged hours.
          if (skip_logged && staleIds.length > 0) {
            const { data: logged } = await sb
              .from("project_actuals_current")
              .select("clickup_task_id")
              .eq("project_id", project_id)
              .in("clickup_task_id", staleIds)
              .gt("actual_hours", 0)
              .limit(1);
            if (logged && logged.length > 0) {
              skipped_logged += 1;
              reused += 1;
              continue;
            }
          }
          // Trash the stale ClickUp tasks + provisioned_tasks row, then fall
          // through to recreate from the current config.
          for (const tid of staleIds) await deleteClickupTask(clickupPat, tid);
          await sb.from("provisioned_tasks").delete().eq("id", (existing as { id: string }).id);
          // Also drop the trashed tasks' historical actuals so they stop
          // surfacing in project_actuals_current / the Conductor Tasks table.
          if (staleIds.length > 0) {
            await sb.from("project_actuals").delete()
              .eq("project_id", project_id).in("clickup_task_id", staleIds);
          }
          reprovisioned += 1;
        }

        const assigneeIds = sharedMode
          ? sharedClickupIds
          : (member as { clickup_user_id: number | null }).clickup_user_id
          ? [(member as { clickup_user_id: number }).clickup_user_id]
          : [];

        const taskIds: string[] = [];
        if (mode === "live") {
          // One perpetual task.
          const id = await createClickupTask(clickupPat, project.clickup_list_id!, {
            name: liveTaskName(svc.service_id),
            description:
              `Perpetual live task seeded by Phase 8 provisioner.\n` +
              `Time accrues here via Rize.io → ClickUp time-entry sync.`,
            assigneeIds,
            timeEstimateMs: 0,
            parent: project.clickup_parent_task_id ?? undefined,
            points: pointsFor(svc),
            customFields: buildCustomFields(svc.service_id, periodStart.getTime()),
          });
          if (id) taskIds.push(id);
        } else {
          // N discrete dated tasks. Monthly (once-a-month) tasks span the whole
          // billing period (1st → last day); weekly/other keep their per-
          // occurrence date.
          //
          // Roll-up: high-frequency services (daily standup, weekly status) can
          // opt to collapse the month's occurrences into ONE task per assignee,
          // spanning the period and holding the whole month's points/hours —
          // instead of a task per occurrence. Cuts task count dramatically.
          // Roll up ONLY when the service genuinely collapses to one task/month
          // (0 or 1 real occurrence label). A multi-occurrence service that also
          // has roll_up_monthly set must still fan out to one task per
          // occurrence — otherwise it silently under-generates (the July 2026
          // shortfall regression from ce482fa).
          // Weekday-anchored services (recur_weekday set) fan out to one task
          // per occurrence of that weekday in the period — 4 or 5 tasks
          // depending on the month. It overrides roll-up and monthly spanning.
          const weekdayMode = svc.recur_weekday != null;
          const rollUp = !weekdayMode && !!svc.roll_up_monthly &&
            (svc.occurrence_labels ?? []).filter((l) => l && l.trim()).length <= 1;
          const isMonthly = !weekdayMode && (svc.cadence === "monthly" || rollUp);
          // Whole-month points/estimate when rolled up; per-occurrence otherwise.
          const rollUpPoints = Math.max(
            1,
            Math.round(svc.occurrences_per_month * svc.points_per_occurrence),
          );
          const taskPoints = rollUp ? rollUpPoints : pointsFor(svc);
          const taskEstimateMs = Math.round(
            (rollUp ? svc.occurrences_per_month * svc.points_per_occurrence : svc.points_per_occurrence) *
              POINT_TO_MIN * 60_000,
          );
          const dates = weekdayMode
            ? weekdayDatesInPeriod(periodStart, periodEnd, svc.recur_weekday!)
            : rollUp
            ? [periodStart]
            : plannedTaskDates(periodStart, periodEnd, svc.cadence, svc.occurrences_per_month);
          for (let i = 0; i < dates.length; i++) {
            const d = dates[i];
            // Per-occurrence day-of-month overrides (0/absent = auto default).
            const startDay = svc.occurrence_start_days?.[i];
            const dueDay = svc.occurrence_due_days?.[i];
            const customStart = startDay ? dayInPeriod(periodStart, startDay) : null;
            const customDue = dueDay ? dayInPeriod(periodStart, dueDay) : null;
            const dueDate = customDue
              ? customDue.getTime()
              : isMonthly ? periodEnd.getTime() : d.getTime();
            const startDate = customStart
              ? customStart.getTime()
              : isMonthly ? periodStart.getTime() : undefined;
            const engagementMs = isMonthly ? periodStart.getTime() : d.getTime();
            // Roll-up names read as monthly (drop the "Week #" segment).
            const nm = taskName(
              svc.service_id,
              d,
              weekdayMode ? "weekly" : rollUp ? "monthly" : svc.cadence,
              svc.occurrence_labels?.[i],
              svc.label_as_task_name,
              svc.content_month_offset,
            );
            const cf = buildCustomFields(svc.service_id, engagementMs);
            let id: string | null = null;
            if (svc.clickup_task_template_id) {
              // Stamp the task out of the ClickUp Task Template, then layer on
              // Conductor's name / points / dates / parent / fields + assignees.
              id = await createClickupTaskFromTemplate(
                clickupPat,
                project.clickup_list_id!,
                svc.clickup_task_template_id,
                nm,
              );
              if (id) {
                await patchClickupTask(clickupPat, id, {
                  name: nm,
                  points: taskPoints,
                  customFields: cf,
                  parent: project.clickup_parent_task_id ?? undefined,
                  dueDate,
                  startDate,
                });
                await setClickupAssignees(clickupPat, id, assigneeIds);
              }
            }
            if (!id) {
              // No template, or the template create failed — fall back to a
              // normal blank task so a period never ends up with no tasks.
              id = await createClickupTask(
                clickupPat,
                project.clickup_list_id!,
                {
                  name: nm,
                  description: svc.task_description?.trim() ||
                    `Auto-seeded by Phase 8 provisioner. ` +
                      `Period ${isoDate(periodStart)} → ${isoDate(periodEnd)}.`,
                  assigneeIds,
                  timeEstimateMs: taskEstimateMs,
                  dueDate,
                  startDate,
                  parent: project.clickup_parent_task_id ?? undefined,
                  points: taskPoints,
                  customFields: cf,
                },
              );
            }
            if (id) {
              taskIds.push(id);
              // Standing QC checklist (e.g. "Before & After Screenshot"), added
              // via the ClickUp Checklists API since templates aren't available.
              if ((svc.checklist_items ?? []).some((c) => c && c.trim())) {
                await addClickupChecklist(clickupPat, id, svc.checklist_items ?? [], assigneeIds[0] ?? null);
              }
            }
          }
        }

        // A period is only "provisioned" if ClickUp actually took a task. Both
        // branches above push an id ONLY on a successful create, so an empty
        // list means nothing was made — and writing the row anyway was quietly
        // catastrophic: `created` reported success, the row claimed the month
        // was done, and the unique index then refused every retry, so the month
        // could never heal. Trellidor's new Social Media Post Scheduling hit it
        // on 2026-09-10 — August and September reported created:1 apiece with
        // no task behind either, and 29 such rows exist across June–September.
        if (taskIds.length === 0) {
          failed.push({
            service_id: svc.id,
            assignee_id: assigneeId,
            reason: "ClickUp did not create a task (rate limit, or the list rejected it)",
          });
          continue;
        }

        await sb.from("provisioned_tasks").insert({
          project_id,
          recurring_service_id: svc.id,
          assignee_id: assigneeId,
          period_start: isoDate(periodStart),
          period_end: isoDate(periodEnd),
          mode,
          clickup_task_ids: taskIds,
        });
        created += 1;
      }
    }

    // On backfill, report which dropdown fields resolved so a Conductor↔ClickUp
    // name mismatch (e.g. client "Dovetail RSA" vs ClickUp option "Dovetail")
    // surfaces instead of being silently skipped.
    let field_resolution: Record<string, boolean> | undefined;
    if (rename_existing) {
      const firstDept = [...serviceDeptById.values()][0] ?? null;
      field_resolution = {
        clientName: !!(clickupClientName && resolveDropdownOption(cuFields, "Client Name", clickupClientName)),
        engagementType: !!resolveDropdownOption(cuFields, "Engagement Type", "Task"),
        workStream: !!(firstDept && resolveDropdownOption(cuFields, "Work Stream", firstDept)),
        dateOfEngagement: !!findCustomField(cuFields, "Date of Engagement", "date"),
      };
    }

    return json({
      created,
      reused,
      patched,
      reprovisioned,
      skipped_logged,
      failed_count: failed.length,
      ...(failed.length > 0 ? { failed } : {}),
      field_resolution,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});

async function createClickupTask(
  pat: string,
  listId: string,
  args: {
    name: string;
    description: string;
    assigneeIds: number[];
    timeEstimateMs: number;
    dueDate?: number;
    startDate?: number;
    parent?: string;
    points?: number;
    customFields?: CustomField[];
  },
): Promise<string | null> {
  const body: Record<string, unknown> = {
    name: args.name,
    description: args.description,
    // Omit `status` — let ClickUp use the list's default. Client spaces use
    // custom status sets, so hardcoding "to do" fails with CRTSK_001.
    time_estimate: args.timeEstimateMs,
  };
  if (args.assigneeIds.length > 0) body.assignees = args.assigneeIds;
  if (args.dueDate) { body.due_date = args.dueDate; body.due_date_time = false; }
  if (args.startDate) { body.start_date = args.startDate; body.start_date_time = false; }
  // Nest the work task under the retainer's umbrella task as a subtask.
  if (args.parent) body.parent = args.parent;
  if (args.points !== undefined) body.points = args.points;
  if (args.customFields && args.customFields.length > 0) body.custom_fields = args.customFields;
  // cuFetch, not fetch: a retainer of weekday routines fans out to ~20 creates
  // in one burst, which is exactly the shape that got "Rate limit reached"
  // (APP_002) out of ClickUp on 2026-09-10. It retries 429 only.
  const post = (b: Record<string, unknown>) =>
    cuFetch(`https://api.clickup.com/api/v2/list/${listId}/task`, {
      method: "POST",
      headers: { Authorization: pat, "Content-Type": "application/json" },
      body: JSON.stringify(b),
    });
  let res = await post(body);
  // ClickUp rejects large sprint-point values (rolled-up monthly tasks can sum
  // to 80+). Points is a secondary metric — the time estimate carries the real
  // hours — so if a create fails with points set, drop points and retry once.
  if (!res.ok && body.points !== undefined) {
    const errText = await res.text().catch(() => "");
    console.error(`create task failed (${res.status}) with points=${body.points}; retrying without points. ${errText}`);
    const { points: _drop, ...rest } = body;
    res = await post(rest);
  }
  if (!res.ok) {
    console.error(`create task in list ${listId} failed: ${res.status} ${await res.text().catch(() => "")}`);
    return null;
  }
  const r = (await res.json()) as { id: string };
  return r.id;
}

// Backfill an existing task: rename + native points via task update, then each
// custom field via its own endpoint. Returns true if the rename/points update
// succeeded (custom-field failures are logged but non-fatal).
async function patchClickupTask(
  pat: string,
  taskId: string,
  args: {
    name: string;
    points: number;
    customFields: CustomField[];
    parent?: string;
    startDate?: number;
    dueDate?: number;
  },
): Promise<{ renameOk: boolean; fieldsSet: number; fieldsTotal: number }> {
  const headers = { Authorization: pat, "Content-Type": "application/json" };
  const updBody: Record<string, unknown> = { name: args.name, points: args.points };
  if (args.dueDate) { updBody.due_date = args.dueDate; updBody.due_date_time = false; }
  if (args.startDate) { updBody.start_date = args.startDate; updBody.start_date_time = false; }
  const upd = await fetch(`https://api.clickup.com/api/v2/task/${taskId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(updBody),
  });
  if (!upd.ok) {
    console.error(`patch task ${taskId} rename failed: ${upd.status}`);
    return { renameOk: false, fieldsSet: 0, fieldsTotal: args.customFields.length };
  }
  // Re-parent separately so an unsupported/invalid parent can't fail the
  // rename/date update above.
  if (args.parent) {
    const pr = await fetch(`https://api.clickup.com/api/v2/task/${taskId}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ parent: args.parent }),
    });
    if (!pr.ok) console.error(`patch task ${taskId} re-parent failed: ${pr.status}`);
  }
  let fieldsSet = 0;
  for (const cf of args.customFields) {
    const fr = await fetch(`https://api.clickup.com/api/v2/task/${taskId}/field/${cf.id}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ value: cf.value }),
    });
    if (fr.ok) fieldsSet += 1;
    else console.error(`patch task ${taskId} field ${cf.id} failed: ${fr.status}`);
  }
  return { renameOk: true, fieldsSet, fieldsTotal: args.customFields.length };
}

// Trash a ClickUp task (recoverable in ClickUp for ~30 days). Used when
// re-provisioning a service whose config changed mid-period.
async function deleteClickupTask(pat: string, taskId: string): Promise<void> {
  const res = await fetch(`https://api.clickup.com/api/v2/task/${taskId}`, {
    method: "DELETE",
    headers: { Authorization: pat, "Content-Type": "application/json" },
  });
  if (!res.ok) console.error(`delete task ${taskId} failed: ${res.status}`);
}

// Create a task FROM a ClickUp Task Template (carries the template's
// description, checklist, subtasks and custom-field defaults). Returns the new
// task id, or null. The UI exposes ids like "t-869xxxx"; the API path accepts
// it with or without the prefix depending on workspace, so try both.
async function createClickupTaskFromTemplate(
  pat: string,
  listId: string,
  templateId: string,
  name: string,
): Promise<string | null> {
  const ids = templateId.startsWith("t-")
    ? [templateId, templateId.slice(2)]
    : [templateId, `t-${templateId}`];
  for (const tid of ids) {
    const res = await fetch(`https://api.clickup.com/api/v2/list/${listId}/taskTemplate/${tid}/task`, {
      method: "POST",
      headers: { Authorization: pat, "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      return (data as { id?: string } | null)?.id ?? null;
    }
    console.error(`create-from-template ${tid} failed: ${res.status}`);
  }
  return null;
}

// Add assignees to an existing task (used for template-stamped tasks, which the
// template-create endpoint doesn't assign).
async function setClickupAssignees(pat: string, taskId: string, assigneeIds: number[]): Promise<void> {
  if (assigneeIds.length === 0) return;
  const res = await fetch(`https://api.clickup.com/api/v2/task/${taskId}`, {
    method: "PUT",
    headers: { Authorization: pat, "Content-Type": "application/json" },
    body: JSON.stringify({ assignees: { add: assigneeIds } }),
  });
  if (!res.ok) console.error(`set assignees ${taskId} failed: ${res.status}`);
}

function firstOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
function lastOfMonth(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
}
function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
// Resolve a day-of-month (1–31) to a Date within the given period, clamped to
// the month's length (e.g. day 31 in February → the 28th/29th).
function dayInPeriod(periodStart: Date, day: number): Date {
  const last = lastOfMonth(periodStart).getUTCDate();
  const clamped = Math.min(Math.max(1, Math.round(day)), last);
  return new Date(Date.UTC(periodStart.getUTCFullYear(), periodStart.getUTCMonth(), clamped));
}
function weekOfMonth(d: Date): number {
  return Math.floor((d.getUTCDate() - 1) / 7) + 1;
}

// Every date in [periodStart, periodEnd] falling on the given weekday
// (0=Sunday … 6=Saturday). Yields 4 or 5 dates depending on the month — so a
// "every Monday" service gets a task per actual Monday.
function weekdayDatesInPeriod(periodStart: Date, periodEnd: Date, weekday: number): Date[] {
  const out: Date[] = [];
  let d = new Date(periodStart);
  while (d.getUTCDay() !== weekday && d.getTime() <= periodEnd.getTime()) {
    d = new Date(d.getTime() + 86_400_000);
  }
  while (d.getTime() <= periodEnd.getTime()) {
    out.push(new Date(d));
    d = new Date(d.getTime() + 7 * 86_400_000);
  }
  return out;
}

function plannedTaskDates(
  periodStart: Date,
  periodEnd: Date,
  cadence: string,
  occurrencesPerMonth: number,
): Date[] {
  const out: Date[] = [];
  const startMs = periodStart.getTime();
  const endMs = periodEnd.getTime();
  if (endMs < startMs) return out;
  const target = Math.max(1, Math.round(occurrencesPerMonth));

  if (cadence === "daily") {
    let d = new Date(periodStart);
    while (d.getTime() <= endMs && out.length < target) {
      const dow = d.getUTCDay();
      if (dow !== 0 && dow !== 6) out.push(new Date(d));
      d = new Date(d.getTime() + 86_400_000);
    }
    return out;
  }
  if (cadence === "monthly") {
    // Monthly tasks span the whole period (start 1st / due last day), so the
    // specific weekday doesn't matter — emit exactly `target` of them. (The
    // weekday-stepping below would skip weekends and undercount, which is what
    // dropped the 5th task.)
    for (let i = 0; i < target; i++) out.push(new Date(periodStart));
    return out;
  }
  const totalDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000));
  const stride = Math.max(1, Math.floor(totalDays / target));
  let d = new Date(periodStart);
  while (out.length < target && d.getTime() <= endMs) {
    // A weekend slot rolls forward to Monday rather than being dropped: with a
    // 14-day stride, a month starting on a Sunday (Nov 2026) lands every slot
    // on a Sunday, and skipping them gave a biweekly service zero tasks.
    let w = new Date(d);
    while (w.getUTCDay() === 0 || w.getUTCDay() === 6) w = new Date(w.getTime() + 86_400_000);
    const last = out[out.length - 1];
    if (w.getTime() <= endMs && (!last || w.getTime() > last.getTime())) out.push(w);
    d = new Date(d.getTime() + stride * 86_400_000);
  }
  return out;
}
