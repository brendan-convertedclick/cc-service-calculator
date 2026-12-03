// supabase/functions/_shared/extension-logic.ts
//
// The approval gate for extension requests, as a pure function.
//
// Every request that needs a human goes to the admin (Lisa) leg first.
// An admin reject is terminal — it never reaches the owner. An admin approve
// on an owner-tier row *promotes* it to the owner queue instead of executing.
// The owner can also reach into the admin leg directly and finalise there;
// promoting a row to yourself is a wasted click.
//
// `status` — not `tier` — is the single authority on who acts next. `tier`
// only says whether an owner leg exists at all.

/**
 * Staff requests (briefs, revisions, extensions) approve themselves on submit.
 * Interim, 2026-12-03, until the request system is reworked. Set to false and
 * redeploy approve-staff-brief, approve-revision-request and
 * approve-extension-request to put Lisa and the owner back in the loop: the
 * forms fall back to notifying them when the self-approval is refused.
 */
export const AUTO_APPROVE_REQUESTS: boolean = true;

/** May this caller finalise this request: a manager, or its own requester while auto-approval is on. */
export function approverKind(
  requesterId: string,
  caller: { id: string; role: string },
  autoApprove = AUTO_APPROVE_REQUESTS,
): "manager" | "self" | null {
  if (caller.role === "admin" || caller.role === "owner") return "manager";
  return autoApprove && requesterId === caller.id ? "self" : null;
}

export type ExtensionTier = "auto" | "admin" | "owner";
export type ExtensionStatus =
  | "auto_approved"
  | "pending_admin"
  | "pending_owner"
  | "needs_info"
  | "approved"
  | "rejected";
export type MemberRole = "staff" | "admin" | "owner";

export type ApprovalAction =
  /** Push to ClickUp and mark approved. */
  | { action: "execute" }
  /** Admin signed off an owner-tier row — hand it to the owner queue. */
  | { action: "promote" }
  /** Already done; return the existing subtask ids. */
  | { action: "already_approved" }
  | { action: "denied"; reason: string };

export function decideApprovalAction(
  row: { tier: ExtensionTier; status: ExtensionStatus; requester_id: string },
  caller: { id: string; role: MemberRole },
  autoApprove = AUTO_APPROVE_REQUESTS,
): ApprovalAction {
  if (row.status === "approved") return { action: "already_approved" };
  if (row.status === "rejected") return { action: "denied", reason: "Extension already rejected" };
  if (row.status === "needs_info") {
    return { action: "denied", reason: "Waiting on more information from the requester" };
  }

  // tier=auto never queued for a human — the requester's own submit finalises
  // it. Admin/owner can also finalise if the auto-push failed on submit.
  if (row.status === "auto_approved") {
    if (caller.role === "staff" && row.requester_id !== caller.id) {
      return { action: "denied", reason: "Not your row" };
    }
    return { action: "execute" };
  }

  if (row.status === "pending_admin") {
    if (autoApprove && row.requester_id === caller.id) return { action: "execute" };
    if (caller.role !== "admin" && caller.role !== "owner") {
      return { action: "denied", reason: "Admin or owner role required" };
    }
    // The owner is the end of the escalation, so there is nobody to promote to
    // — an owner acting on the admin leg finalises it in one decision.
    if (caller.role === "owner") return { action: "execute" };
    return row.tier === "owner" ? { action: "promote" } : { action: "execute" };
  }

  if (row.status === "pending_owner") {
    if (caller.role !== "owner") {
      return { action: "denied", reason: "Owner role required for this extension" };
    }
    return { action: "execute" };
  }

  return { action: "denied", reason: `Unhandled status: ${row.status}` };
}

/**
 * Where a request goes once the requester answers an information request.
 * Back to the owner only if the admin leg is already signed off — an
 * unanswered admin leg must never be skipped.
 */
export function statusAfterInfoResponse(row: {
  admin_approved_at: string | null;
}): "pending_admin" | "pending_owner" {
  return row.admin_approved_at ? "pending_owner" : "pending_admin";
}
