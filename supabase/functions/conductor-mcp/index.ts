// supabase/functions/conductor-mcp/index.ts
//
// Conductor as a remote MCP server, so claude.ai (and the Brief Team artifact
// running inside it) can add it as a connector. The laptop MCP in mcp-server/
// stays as it is for intake on Brendan's machine; this one is what a person
// signs in to from claude.ai, and it is deliberately small:
//
//   get-brief-context  who the sender is, their retainer month, open work,
//                      lists/work streams/tags, the team — everything the
//                      artifact needs to draft a good brief, in one call
//   brief-to-clickup   writes the brief into Conductor FIRST, then briefs it
//                      into ClickUp through create-quick-brief-task, so the
//                      task, its time and its retainer all hang off one row
//   list-tickets       briefed work that is done or on its way to sign-off
//   get-brief          one brief, its task and its sign-off, for a reply
//
// AUTH. No shared token. claude.ai signs the person in through Supabase Auth's
// OAuth 2.1 server (authorization server: <project>/auth/v1, consent screen:
// the SPA's /oauth/consent) and sends their access token here. Every query
// runs AS THAT PERSON through the anon key + their JWT, so RLS applies exactly
// as it does in the app, and a ClickUp write goes out under their own ClickUp
// token where they have one (getOperatorClickupToken). Only team_members may
// use it: a signed-in account with no live team_members row gets 403.
//
// An unauthenticated request gets 401 with a WWW-Authenticate header naming
// the protected-resource metadata below, which is how an MCP client discovers
// where to sign in (RFC 9728). Deploy with --no-verify-jwt: the platform's own
// 401 carries no such header, so discovery would never start.
//
// PROTOCOL. MCP 2026-07-28 through the v2 SDK: stateless by design (no
// initialize handshake, no session id; every request carries its own _meta),
// which suits an edge function that holds nothing between calls. Clients
// still on 2025-era MCP are served too: createMcpHandler's `legacy:
// "stateless"` answers their initialize/tools/call per request, so neither era
// is turned away while claude.ai and other clients move over.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createMcpHandler, McpServer } from "npm:@modelcontextprotocol/server@2.4.0";
import { z } from "npm:zod@4.3.6";
import { APP_URL } from "../_shared/helpers.ts";
import {
  emailOf,
  hostMatches,
  normalizeHost,
  retainerMonth,
  STAGE_LABEL,
  ticketStage,
} from "../_shared/conductor-context.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const RESOURCE = `${SUPABASE_URL}/functions/v1/conductor-mcp`;
const METADATA_URL = `${RESOURCE}/.well-known/oauth-protected-resource`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, mcp-session-id, mcp-protocol-version, mcp-method, mcp-name, last-event-id",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Expose-Headers": "mcp-session-id, www-authenticate",
};

const withCors = (res: Response): Response => {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};

const jsonRes = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS, ...extra } });

const unauthorized = (why: string) =>
  jsonRes({ error: "unauthorized", error_description: why }, 401, {
    "WWW-Authenticate": `Bearer resource_metadata="${METADATA_URL}"`,
  });

type Caller = { sb: SupabaseClient; auth: string; memberId: string; name: string };

const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (msg: string) => ({ content: [{ type: "text" as const, text: msg }], isError: true });

/** Call another Conductor edge function as the same person. */
async function callFn<T>(caller: Caller, name: string, body: unknown): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: { Authorization: caller.auth, apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    // not JSON
  }
  if (!res.ok) {
    const msg = (parsed as { error?: string } | null)?.error ?? text.slice(0, 300);
    throw new Error(`${name}: ${msg}`);
  }
  return parsed as T;
}

type ClickupLists = {
  lists: { id: string; name: string; work_stream: string | null }[];
  work_stream_options: { id: string; name: string }[];
  tags: string[];
  error?: string;
};

// A client's ClickUp lists, work streams and tags change rarely, and fetching
// them is the slowest part of get-brief-context (one ClickUp call per list,
// four at a time, plus fields and tags). Kept per client for a few minutes in
// the warm isolate; a failure is never kept.
const LISTS_TTL_MS = 5 * 60_000;
const listsCache = new Map<string, { at: number; value: ClickupLists }>();

async function clickupListsFor(caller: Caller, clientId: string): Promise<ClickupLists> {
  const hit = listsCache.get(clientId);
  if (hit && Date.now() - hit.at < LISTS_TTL_MS) return hit.value;
  try {
    const value = await callFn<ClickupLists>(caller, "list-client-clickup-lists", { client_id: clientId });
    if (listsCache.size > 200) listsCache.clear();
    listsCache.set(clientId, { at: Date.now(), value });
    return value;
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e), lists: [], work_stream_options: [], tags: [] };
  }
}

type Client = { id: string; name: string; clickup_folder_id: string | null };

async function findClient(sb: SupabaseClient, sender: string) {
  const host = normalizeHost(emailOf(sender));
  if (!host) return null;
  const { data: cds } = await sb.from("client_domains").select("domain, client:clients!inner(id, name, clickup_folder_id)");
  const cd = (cds ?? []).find((r) => hostMatches(host, normalizeHost(r.domain as string)));
  if (cd) return one(cd.client as Client | Client[]);
  const { data: clients } = await sb.from("clients").select("id, name, clickup_folder_id, primary_domain").not("primary_domain", "is", null);
  const hit = (clients ?? []).find((c) => hostMatches(host, normalizeHost(c.primary_domain as string)));
  if (hit) return { id: hit.id as string, name: hit.name as string, clickup_folder_id: hit.clickup_folder_id as string | null };
  const { data: msgs } = await sb
    .from("brief_messages")
    .select("brief:briefs!inner(client:clients!inner(id, name, clickup_folder_id))")
    .ilike("from_email", `%@${host}`)
    .eq("direction", "inbound")
    .limit(1);
  const brief = one(msgs?.[0]?.brief as unknown as { client: unknown } | null);
  return one(brief?.client as Client | null);
}

async function retainerFor(sb: SupabaseClient, clientId: string) {
  const { data: projects } = await sb
    .from("projects")
    .select("id, name, retainer_hours_target")
    .eq("client_id", clientId)
    .eq("engagement_type", "retainer")
    .eq("is_recurring_task", false)
    .eq("status", "in_progress")
    .limit(1);
  const p = projects?.[0];
  if (!p) return null;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const { data: actuals } = await sb
    .from("project_actuals_current")
    .select("actual_hours, recorded_at")
    .eq("project_id", p.id)
    .gte("recorded_at", start);
  const used = (actuals ?? []).reduce((s, a) => s + Number(a.actual_hours ?? 0), 0);
  return { project_id: p.id, project_name: p.name, ...retainerMonth(p.retainer_hours_target as number | null, used, now) };
}

type BriefIn = {
  client_id: string;
  task_name: string;
  description: string;
  work_stream: string;
  sprint_points: number;
  assignee_member_id?: string;
  due_date?: string;
  list_id?: string;
  checklist_items?: string[];
  tags?: string[];
  email_subject?: string;
  email_body?: string;
  sender_email?: string;
  sender_name?: string;
  gmail_thread_id?: string;
  waiting_on_client?: boolean;
  billing_type?: "retainer" | "adhoc" | "internal";
};

/**
 * The person who asked is the person who signs off. A brief that came from an
 * email makes its sender a contact of that client, so a hand-over has someone
 * to be sent to without anybody typing them in first.
 *
 * Insert-only: an existing contact is never renamed, re-pointed or made
 * primary by an email arriving (contacts.email is immutable for the reason
 * ContactsPanel gives: personal review tokens hang off the row). The first
 * contact a client ever gets becomes primary; after that a primary is a
 * person's decision. Our own people are never added — a forwarded email's
 * sender is one of us, not the client. Never throws: a brief must not fail
 * because its contact could not be saved.
 */
async function rememberSender(
  sb: SupabaseClient,
  clientId: string,
  senderEmail: string | undefined,
  senderName: string | undefined,
): Promise<{ id: string; name: string | null; email: string; added: boolean } | null> {
  try {
    const email = senderEmail ? emailOf(senderEmail) : "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
    const { data: staff } = await sb.from("team_members").select("id").ilike("email", email).limit(1);
    if (staff?.length) return null;
    const { data: all } = await sb.from("contacts").select("id, full_name, email").eq("client_id", clientId);
    const hit = (all ?? []).find((c) => String(c.email).toLowerCase() === email);
    if (hit) return { id: hit.id as string, name: hit.full_name as string | null, email, added: false };
    const name = displayNameOf(senderName, senderEmail, email);
    const { data, error } = await sb
      .from("contacts")
      .insert({ client_id: clientId, email, full_name: name, is_primary: !(all ?? []).length })
      .select("id")
      .single();
    if (error) {
      console.error("[conductor-mcp] contact not saved:", error.message);
      return null;
    }
    return { id: data.id as string, name, email, added: true };
  } catch (e) {
    console.error("[conductor-mcp] contact not saved:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** A real name from "Jane Doe <jane@acme.co.za>" or the caller's sender_name; never the address's local part. */
function displayNameOf(senderName: string | undefined, senderHeader: string | undefined, email: string): string | null {
  const fromHeader = String(senderHeader ?? "").match(/^\s*"?([^"<]+?)"?\s*<[^>]+>\s*$/)?.[1];
  const name = String(senderName ?? fromHeader ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!name || name.includes("@") || name.toLowerCase() === email.split("@")[0]) return null;
  return name;
}

function buildServer(caller: Caller): McpServer {
  const server = new McpServer({ name: "conductor", version: "1.0.0" });
  const { sb } = caller;

  server.registerTool(
    "get-brief-context",
    {
      title: "Get brief context",
      description:
        "Everything Conductor knows that should shape a brief from a client email: the client (matched from the sender), " +
        "who signs things off, this month's retainer hours, open and recently finished work, the ClickUp lists, work streams " +
        "and tags to brief into, and the team with their departments and skills. Call this before drafting a brief. " +
        "Pass client_id instead of sender_email when the client is already known, or clickup_folder_id when the brief " +
        "did not come from an email and only the client's ClickUp folder is known.",
      inputSchema: z.object({
        sender_email: z.string().optional().describe("The email's From, e.g. \"Jane <jane@acme.co.za>\""),
        client_id: z.string().uuid().optional().describe("Skip sender matching when you already know the client"),
        clickup_folder_id: z.string().max(64).optional().describe("The client's ClickUp folder, for a brief with no sender to match"),
        gmail_thread_id: z.string().optional().describe("If this thread was already briefed, the existing brief is returned"),
      }),
      annotations: { readOnlyHint: true },
    },
    async (
      { sender_email, client_id, clickup_folder_id, gmail_thread_id }: { sender_email?: string; client_id?: string; clickup_folder_id?: string; gmail_thread_id?: string },
    ) => {
      try {
        // The team does not depend on which client this is: ask for it alongside.
        const teamQ = sb
          .from("team_members")
          .select("id, full_name, skills, clickup_user_id, department:departments!team_members_primary_department_id_fkey(name, clickup_work_stream)")
          .is("archived_at", null)
          .order("full_name");
        const client = client_id
          ? one((await sb.from("clients").select("id, name, clickup_folder_id").eq("id", client_id).limit(1)).data)
          : clickup_folder_id
          ? one((await sb.from("clients").select("id, name, clickup_folder_id").eq("clickup_folder_id", clickup_folder_id).is("archived_at", null).order("created_at").limit(1)).data)
          : sender_email
          ? await findClient(sb, sender_email)
          : null;

        const existing = gmail_thread_id
          ? one(
            (await sb
              .from("briefs")
              .select("id, raw_subject, clickup_task_id, clickup_task_url, clickup_task_status")
              .eq("gmail_thread_id", gmail_thread_id)
              .limit(1)).data,
          )
          : null;

        const { data: team } = await teamQ;

        if (!client) {
          return ok({
            client: null,
            note: clickup_folder_id
              ? "No client in Conductor uses this ClickUp folder."
              : "No client matched this sender. Ask which client it is, then call again with client_id.",
            already_briefed: existing,
            team: (team ?? []).map((t) => ({ id: t.id, name: t.full_name, department: one(t.department as never)?.["name"] ?? null, skills: t.skills })),
          });
        }

        const [contacts, retainer, open, finished, signoffs, lists] = await Promise.all([
          sb.from("contacts").select("id, full_name, email, role, is_primary").eq("client_id", client.id).order("is_primary", { ascending: false }),
          retainerFor(sb, client.id),
          sb
            .from("briefs")
            .select("id, raw_subject, clickup_task_status, clickup_task_url, original_due_date, assignee:team_members!briefs_assignee_id_fkey(full_name)")
            .eq("client_id", client.id)
            .not("clickup_task_id", "is", null)
            .is("completed_at", null)
            .neq("status", "archived")
            .order("created_at", { ascending: false })
            .limit(15),
          sb
            .from("briefs")
            .select("raw_subject, completed_at, actual_hours")
            .eq("client_id", client.id)
            .not("completed_at", "is", null)
            .order("completed_at", { ascending: false })
            .limit(5),
          sb.from("client_approvals").select("id", { count: "exact", head: true }).eq("client_id", client.id).eq("state", "pending").eq("owed_by", "client"),
          clickupListsFor(caller, client.id),
        ]);

        return ok({
          client,
          already_briefed: existing,
          signs_off: (contacts.data ?? []).map((c) => ({ id: c.id, name: c.full_name, email: c.email, role: c.role, primary: c.is_primary })),
          retainer: retainer ?? "No running retainer: this would be ad-hoc work.",
          waiting_on_client: signoffs.count ?? 0,
          open_work: (open.data ?? []).map((b) => ({
            subject: b.raw_subject,
            status: b.clickup_task_status,
            due: b.original_due_date,
            assignee: one(b.assignee as never)?.["full_name"] ?? null,
            url: b.clickup_task_url,
          })),
          recently_finished: finished.data ?? [],
          clickup: {
            lists: lists.lists.map((l) => ({ id: l.id, name: l.name, work_stream: l.work_stream })),
            work_streams: lists.work_stream_options.map((o) => o.name),
            tags: lists.tags,
            ...(lists.error ? { error: lists.error } : {}),
          },
          team: (team ?? []).map((t) => ({
            id: t.id,
            name: t.full_name,
            department: one(t.department as never)?.["name"] ?? null,
            skills: t.skills,
            clickup_user_id: t.clickup_user_id,
          })),
          points_guide: "1 sprint point = 15 minutes of work.",
        });
      } catch (e) {
        return fail(e instanceof Error ? e.message : String(e));
      }
    },
  );

  server.registerTool(
    "brief-to-clickup",
    {
      title: "Brief it into ClickUp",
      description:
        "Records the brief in Conductor and creates its ClickUp task in one step, so the task's time counts toward the " +
        "client's retainer and its completion can go through sign-off. Idempotent on gmail_thread_id: a thread already " +
        "briefed returns its existing task. Attach files to the returned task afterwards with ClickUp's own tool. " +
        "checklist_items is the done-when list: the doer must tick every line before hand-over, and the client is shown " +
        "the ticked lines on the sign-off. Start a line with \"Ours: \" when it is our own step (a QC check, anything the " +
        "client did not ask for): it is still held to the tick but never shown to the client. The email's sender is saved " +
        "as a sign-off contact for the client.",
      inputSchema: z.object({
        client_id: z.string().uuid(),
        task_name: z.string().min(3).max(200),
        description: z.string().max(20000).describe("The brief the doer reads: what, why, done-when"),
        work_stream: z.string().describe("One of get-brief-context's clickup.work_streams"),
        sprint_points: z.number().int().min(1).max(400).describe("1 point = 15 minutes"),
        assignee_member_id: z.string().uuid().optional().describe("team[].id from get-brief-context"),
        due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        list_id: z.string().optional().describe("clickup.lists[].id; omitted = the client's projects list"),
        checklist_items: z.array(z.string().max(300)).max(30).optional(),
        tags: z.array(z.string()).max(10).optional(),
        email_subject: z.string().max(500).optional(),
        email_body: z.string().max(50000).optional().describe("The client's words, kept on the brief"),
        sender_email: z.string().optional(),
        sender_name: z.string().max(200).optional().describe("The sender's display name from the email, so they are saved as a named sign-off contact"),
        gmail_thread_id: z.string().optional(),
        waiting_on_client: z.boolean().optional().describe("True when the brief has questions only the client can answer: the task starts in \"waiting on client\" where its list has that status"),
        billing_type: z.enum(["retainer", "adhoc", "internal"]).optional().describe("How the work is billed: retainer (default, counts against the client's monthly hours), adhoc (quoted separately; filed in the client's ad hoc list, name prefixed [Ad Hoc]) or internal (our own work, never billed)"),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async (a: BriefIn) => {
      try {
        let briefId: string | null = null;
        if (a.gmail_thread_id) {
          const { data } = await sb
            .from("briefs")
            .select("id, client_id, clickup_task_id, clickup_task_url")
            .eq("gmail_thread_id", a.gmail_thread_id)
            .limit(1);
          const hit = data?.[0];
          if (hit?.clickup_task_id) {
            return ok({ brief_id: hit.id, clickup_task_id: hit.clickup_task_id, clickup_task_url: hit.clickup_task_url, already_briefed: true });
          }
          if (hit) {
            briefId = hit.id as string;
            // Not yet briefed, so the client picked now wins over whatever an
            // earlier attempt recorded: a wrong match must be correctable.
            if (hit.client_id !== a.client_id) await sb.from("briefs").update({ client_id: a.client_id }).eq("id", briefId);
          }
        }
        if (!briefId) {
          const { data, error } = await sb
            .from("briefs")
            .insert({
              client_id: a.client_id,
              raw_subject: a.email_subject ?? a.task_name,
              raw_body: a.email_body ?? a.description,
              sender_email: a.sender_email ? emailOf(a.sender_email) : null,
              gmail_thread_id: a.gmail_thread_id ?? null,
              source: a.gmail_thread_id ? "email" : "manual",
              status: "new",
            })
            .select("id")
            .single();
          if (error) throw new Error(`Could not record the brief: ${error.message}`);
          briefId = data.id as string;
        }

        const task = {
          brief_id: briefId,
          task_name: a.task_name,
          description: a.description,
          work_stream: a.work_stream,
          sprint_points: a.sprint_points,
          assignee_member_id: a.assignee_member_id ?? null,
          due_date: a.due_date ?? null,
          list_id: a.list_id,
          checklist_items: a.checklist_items ?? [],
          tags: a.tags ?? [],
          briefed_by_member_id: caller.memberId,
          billing_type: a.billing_type ?? "retainer",
        };
        type Created = { clickup_task_id: string; clickup_task_url: string; list_name?: string; client_name?: string };
        // A brief with open questions starts with the client, so nobody works
        // from a guess and the wait is counted as theirs (client_wait_ms).
        // Lists name their statuses freely: where this one has no such status
        // ClickUp refuses the create, and the task is made in the list's
        // default instead. The retry is safe — create-quick-brief-task returns
        // the existing task if the first call did get through.
        let created: Created;
        let waiting = false;
        if (a.waiting_on_client && a.list_id) {
          try {
            created = await callFn<Created>(caller, "create-quick-brief-task", { ...task, status: "waiting on client" });
            waiting = true;
          } catch (e) {
            // Only a refused status is worth a retry; a refused list or client
            // would be refused again.
            if (/not in .*ClickUp folder/.test(e instanceof Error ? e.message : String(e))) throw e;
            created = await callFn<Created>(caller, "create-quick-brief-task", task);
          }
        } else {
          created = await callFn<Created>(caller, "create-quick-brief-task", task);
        }
        const contact = await rememberSender(sb, a.client_id, a.sender_email, a.sender_name);
        return ok({
          brief_id: briefId,
          ...created,
          waiting_on_client: waiting,
          signs_off: contact,
          conductor_url: `${APP_URL}/briefs/view/${briefId}`,
          next: "When the doer finishes, they leave a closing comment, attach the proof and move the task to \"send to client\". Conductor drafts the sign-off from that.",
        });
      } catch (e) {
        return fail(e instanceof Error ? e.message : String(e));
      }
    },
  );

  server.registerTool(
    "list-tickets",
    {
      title: "List tickets",
      description:
        "Briefed work that has finished or is on its way to the client, newest first, with where each one stands: " +
        "handed over and waiting for Send, with the client, approved, changes asked for, or done in ClickUp with no sign-off. " +
        "Each carries the Gmail thread it came from, so a reply can go back into that thread.",
      inputSchema: z.object({
        client_id: z.string().uuid().optional(),
        days: z.number().int().min(1).max(90).optional().describe("How far back finished work goes (default 14)"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ client_id, days }: { client_id?: string; days?: number }) => {
      try {
        const since = new Date(Date.now() - (days ?? 14) * 86_400_000).toISOString();
        let q = sb
          .from("briefs")
          .select("id, raw_subject, sender_email, gmail_thread_id, clickup_task_id, clickup_task_url, clickup_task_status, completed_at, updated_at, actual_hours, client:clients(id, name)")
          .not("clickup_task_id", "is", null)
          .or(`completed_at.gte.${since},clickup_task_status.ilike.send to client,clickup_task_status.ilike.waiting on client`)
          .order("updated_at", { ascending: false })
          .limit(40);
        if (client_id) q = q.eq("client_id", client_id);
        const { data: briefs, error } = await q;
        if (error) throw new Error(error.message);
        const ids = (briefs ?? []).map((b) => b.id);
        const { data: approvals } = ids.length
          ? await sb
            .from("client_approvals")
            .select("brief_id, state, created_at, decided_by_name, client_note")
            .in("brief_id", ids)
            .order("created_at", { ascending: false })
          : { data: [] };
        const latest = new Map<string, { state: string; decided_by_name: string | null; client_note: string | null }>();
        for (const r of approvals ?? []) if (!latest.has(r.brief_id as string)) latest.set(r.brief_id as string, r as never);
        return ok(
          (briefs ?? []).map((b) => {
            const s = latest.get(b.id);
            const stage = ticketStage(b.clickup_task_status, b.completed_at, s?.state);
            return {
              brief_id: b.id,
              client: one(b.client as never)?.["name"] ?? null,
              subject: b.raw_subject,
              stage,
              stage_label: STAGE_LABEL[stage],
              decided_by: s?.decided_by_name ?? null,
              client_note: s?.client_note ?? null,
              clickup_status: b.clickup_task_status,
              clickup_url: b.clickup_task_url,
              hours: b.actual_hours,
              gmail_thread_id: b.gmail_thread_id,
              sender_email: b.sender_email,
              completed_at: b.completed_at,
            };
          }),
        );
      } catch (e) {
        return fail(e instanceof Error ? e.message : String(e));
      }
    },
  );

  server.registerTool(
    "get-brief",
    {
      title: "Get brief",
      description:
        "One brief with its ClickUp task, hours, and its sign-off: what the doer said was done, the proof files, and the " +
        "client's decision. Use it to write the reply to the client's original email.",
      inputSchema: z.object({ brief_id: z.string().uuid() }),
      annotations: { readOnlyHint: true },
    },
    async ({ brief_id }: { brief_id: string }) => {
      try {
        const { data: b, error } = await sb
          .from("briefs")
          .select("id, raw_subject, raw_body, sender_email, gmail_thread_id, clickup_task_id, clickup_task_url, clickup_task_status, completed_at, actual_hours, client:clients(id, name)")
          .eq("id", brief_id)
          .single();
        if (error) throw new Error(error.message);
        const { data: approvals } = await sb
          .from("client_approvals")
          .select("id, state, client_title, detail, links, proof, handed_over_at, decided_at, decided_by_name, client_note")
          .eq("brief_id", brief_id)
          .order("created_at", { ascending: false })
          .limit(3);
        const s = approvals?.[0];
        return ok({
          ...b,
          client: one(b.client as never),
          stage: STAGE_LABEL[ticketStage(b.clickup_task_status, b.completed_at, s?.state as string | undefined)],
          signoff: s
            ? {
              title: s.client_title,
              what_we_did: s.detail,
              links: s.links,
              proof_files: ((s.proof ?? []) as { name: string }[]).map((p) => p.name),
              handed_over_at: s.handed_over_at,
              state: s.state,
              decided_at: s.decided_at,
              decided_by: s.decided_by_name,
              client_note: s.client_note,
            }
            : null,
          signoffs_page: `${APP_URL}/client-signoffs`,
        });
      } catch (e) {
        return fail(e instanceof Error ? e.message : String(e));
      }
    },
  );

  return server;
}

// A warm isolate serves many calls in a row (Brief Team asks for context on
// every email it opens), and each one used to pay two network round trips to
// prove who it was. A verified caller is kept for AUTH_TTL_MS, keyed by a hash
// of the token so the token itself is never held as a key. Short on purpose:
// a removed team member or a revoked session stops working within a minute.
const AUTH_TTL_MS = 60_000;
const authCache = new Map<string, { at: number; memberId: string; name: string }>();

async function tokenKey(token: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function authenticate(req: Request): Promise<Caller | Response> {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token || token === auth) return unauthorized("Sign in to Conductor to use this connector.");
  const sb = createClient(SUPABASE_URL, ANON, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const key = await tokenKey(token);
  const hit = authCache.get(key);
  if (hit && Date.now() - hit.at < AUTH_TTL_MS) {
    return { sb, auth: `Bearer ${token}`, memberId: hit.memberId, name: hit.name };
  }
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return unauthorized("That sign-in has expired. Sign in to Conductor again.");
  // The linked account first. The email is a fallback for a team member whose
  // auth_user_id was never set, and only for an address Supabase has
  // confirmed: an unconfirmed sign-up claiming a colleague's address must not
  // pass as them. Two plain .eq() filters, never an interpolated .or(): an
  // address is user-supplied text and PostgREST filter syntax is not escaped.
  const byId = await sb.from("team_members").select("id, full_name").eq("auth_user_id", data.user.id).is("archived_at", null).limit(1);
  let member = byId.data?.[0];
  const email = (data.user.email ?? "").toLowerCase();
  if (!member && email && data.user.email_confirmed_at) {
    const byEmail = await sb.from("team_members").select("id, full_name").eq("email", email).is("archived_at", null).limit(1);
    member = byEmail.data?.[0];
  }
  if (!member) return jsonRes({ error: "forbidden", error_description: "This connector is for the Converted Click team." }, 403);
  const caller = { memberId: member.id as string, name: member.full_name as string };
  if (authCache.size > 200) authCache.clear();
  authCache.set(key, { at: Date.now(), ...caller });
  return { sb, auth: `Bearer ${token}`, ...caller };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const path = new URL(req.url).pathname;

  // RFC 9728: where to sign in. Public by definition.
  if (path.endsWith("/.well-known/oauth-protected-resource")) {
    return jsonRes({
      resource: RESOURCE,
      authorization_servers: [`${SUPABASE_URL}/auth/v1`],
      bearer_methods_supported: ["header"],
      resource_name: "Conductor",
      resource_documentation: APP_URL,
    });
  }

  const caller = await authenticate(req);
  if (caller instanceof Response) return caller;

  const handler = createMcpHandler(() => buildServer(caller), {
    legacy: "stateless",
    responseMode: "json",
    onerror: (e) => console.error("[conductor-mcp]", e.message),
  });
  try {
    return withCors(await handler.fetch(req));
  } catch (e) {
    console.error("[conductor-mcp]", e instanceof Error ? e.message : e);
    return jsonRes({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id: null }, 500);
  }
});
