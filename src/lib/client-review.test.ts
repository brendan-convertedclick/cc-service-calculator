import { describe, it, expect } from "vitest";
import { toISODate } from "./dates";
import {
  agreedLine,
  bucketOf,
  calendarEntriesFor,
  bucketCounts,
  daysOverdue,
  dueStatus,
  eventDateLabel,
  formatAsAt,
  heldLine,
  holdingRows,
  isOverdue,
  linkedSelection,
  queueFor,
  workBucketOf,
  sortForQueue,
  typeLabelFor,
  activityOf,
} from "./client-review";
import { stopClock, summariseStopClocks } from "./stop-clock";
import type {
  ReviewItem,
  ReviewItemState,
  ReviewScheduleRow,
  ReviewWork,
} from "@/types/client-review";

function planRow(over: Partial<ReviewScheduleRow> & { id: string }): ReviewScheduleRow {
  return {
    label: `Task ${over.id}`,
    side: "us",
    month_no: 3,
    theme: "Open day runs",
    shows_on: "2026-03-31",
    completed_at: null,
    ...over,
  };
}

/** Dates are built relative to today so these never rot at midnight. */
function daysFromToday(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

function item(over: Partial<ReviewItem> & { id: string }): ReviewItem {
  return {
    item_type: "brief",
    client_title: `Item ${over.id}`,
    ask: "Sign this off",
    detail: null,
    due_date: null,
    weighty: false,
    state: "pending" as ReviewItemState,
    decided_at: null,
    decided_by_name: null,
    agreed_at: null,
    agreed_via: null,
    owed_by: "client",
    raised_by: "us",
    raised_by_name: null,
    waiting_ms: null,
    our_ms: null,
    court: null,
    work_since: null,
    links: [],
    emailed_at: null,
    moves: [],
    messages: [],
    created_at: "2026-08-01T08:00:00Z",
    client_note: null,
    ...over,
  };
}

describe("bucketOf", () => {
  it("routes by who has to act next", () => {
    expect(bucketOf(item({ id: "a", state: "pending" }))).toBe("your-move");
    expect(
      bucketOf(item({ id: "b", state: "changes_requested", decided_at: "2026-08-20T09:00:00Z" })),
    ).toBe("with-us");
    expect(bucketOf(item({ id: "c", state: "approved", decided_at: "2026-08-20T09:00:00Z" }))).toBe(
      "signed-off",
    );
  });

  it("puts a pending ask under With us while WE are holding the work", () => {
    // The ask is addressed to them, but the ClickUp clock says the work came
    // back to our side — so it is not their move.
    expect(bucketOf(item({ id: "a", state: "pending", court: "us" }))).toBe("with-us");
    expect(bucketOf(item({ id: "b", state: "pending", court: "client" }))).toBe("your-move");
    // No linked task, or one nothing has synced: no court, no override.
    expect(bucketOf(item({ id: "c", state: "pending", court: null }))).toBe("your-move");
  });

  it("does not sign anything off just because the work finished", () => {
    // Us finishing is not them agreeing. It stays their move.
    expect(bucketOf(item({ id: "a", state: "pending", court: "done" }))).toBe("your-move");
  });

  it("shows no deadline or red on something that is not their move", () => {
    const held = item({ id: "a", state: "pending", court: "us", due_date: daysFromToday(-9) });
    expect(isOverdue(held)).toBe(false);
    expect(dueStatus(held)).toBeNull();
  });
});

describe("holdingRows", () => {
  const day = 86_400_000;
  // Fixed, so every assertion below is arithmetic rather than a race with the
  // clock the test is running on.
  const NOW = Date.parse("2026-09-09T12:00:00Z");
  const clockFor = (row: ReturnType<typeof holdingRows>[number]) => stopClock(row, NOW);

  it("moves the date by THEIR days only, never by ours", () => {
    const [row] = holdingRows([
      item({
        id: "a",
        court: "client",
        work_since: "2026-07-20T08:00:00Z",
        due_date: "2026-08-13",
        waiting_ms: 25 * day,
        our_ms: 9 * day,
      }),
    ]);
    const c = clockFor(row);
    // 13 Aug + 25 of their days = 7 Sept. Our 9 days move nothing: a date
    // that slipped because we had not started is not adjusted.
    expect(new Date(c.impliedDueMs!).toISOString().slice(0, 10)).toBe("2026-09-07");
    expect(c.dueMs).toBe(Date.parse("2026-08-13T00:00:00Z"));
    expect(c.ourDays).toBe(9);
  });

  it("carries the questions and agreements too, attributed by who owes them", () => {
    const rows = holdingRows([
      // A question we asked: no linked task, so no ClickUp clock at all.
      item({ id: "q", item_type: "question", emailed_at: "2026-09-04T12:00:00Z" }),
      // An agreement of ours. Their side of the page, our side of the clock.
      item({ id: "ours", item_type: "agreement", owed_by: "us", agreed_at: "2026-09-01" }),
      item({ id: "settled", state: "approved", decided_at: "2026-09-01T09:00:00Z" }),
    ]);
    expect(rows.map((r) => r.id)).toEqual(["q", "ours"]);
    expect(clockFor(rows[0]).clientDays).toBeCloseTo(5, 5);
    expect(clockFor(rows[1]).ourDays).toBeCloseTo(8.5, 5);
    expect(clockFor(rows[1]).clientDays).toBe(0);
  });

  it("carries briefed work the client was never asked about", () => {
    // The bug this whole path exists for: staff read `briefs`, the client read
    // only their asks, so seven live tasks showed as an empty page.
    const rows = holdingRows(
      [item({ id: "ask" })],
      [
        {
          id: "w1",
          title: "Tego Plastics Website - SEO Audit",
          court: "us",
          waiting_ms: null,
          our_ms: 23 * day,
          work_since: "2026-08-17T06:00:00Z",
          due_date: "2026-08-19",
        },
        // Finished work is our record, not a reproach, and it matches the
        // staff tab's Open default.
        {
          id: "done",
          title: "Something delivered",
          court: "done",
          waiting_ms: null,
          our_ms: null,
          work_since: "2026-08-01T06:00:00Z",
          due_date: "2026-08-02",
        },
      ],
    );
    expect(rows.map((r) => r.id)).toEqual(["w1", "ask"]);
    const c = clockFor(rows[0]);
    expect(c.ourDays).toBe(23);
    // A briefed task IS our delivery promise, so their days would move it —
    // the opposite of an ask they owe. None here, so the date stands.
    expect(c.impliedDueMs).toBe(c.dueMs);
    expect(rows[0].stop_clock).toBeUndefined();
  });

  it("never moves the date on something the CLIENT owes", () => {
    // Agreed 24 Aug, needed by 26 Aug, still not done on 9 Sep. Their own
    // lateness must not buy them a later date: the queue calls this 14 days
    // overdue and the chart has to agree.
    const [row] = holdingRows([
      item({ id: "a", item_type: "agreement", agreed_at: "2026-08-24", due_date: "2026-08-26" }),
    ]);
    const c = clockFor(row);
    expect(c.court).toBe("client");
    expect(c.clientDays).toBeCloseTo(16.5, 5);
    expect(c.impliedDueMs).toBe(c.dueMs);
    expect(c.lateDays).toBe(c.pastDueDays);
    expect(summariseStopClocks([c]).daysLost).toBe(0);
  });

  it("counts our own overdue commitment as late on us", () => {
    const [row] = holdingRows([
      item({
        id: "a",
        item_type: "agreement",
        owed_by: "us",
        agreed_at: "2026-08-24",
        due_date: "2026-08-26",
      }),
    ]);
    const summary = summariseStopClocks([clockFor(row)]);
    expect(summary.lateOnUs).toBe(1);
    expect(summary.daysLost).toBe(0);
  });
});

describe("queueFor", () => {
  const w = (over: Partial<ReviewWork> & { id: string }): ReviewWork => ({
    title: `Work ${over.id}`,
    court: "us",
    waiting_ms: null,
    our_ms: null,
    work_since: "2026-08-01T08:00:00Z",
    due_date: null,
    ...over,
  });

  it("buckets briefed work by the same rule an ask uses", () => {
    expect(workBucketOf(w({ id: "a", court: "client" }))).toBe("your-move");
    expect(workBucketOf(w({ id: "b", court: "us" }))).toBe("with-us");
  });

  it("a linked ask or task opens under its own tab", () => {
    const items = [item({ id: "i", state: "approved" })];
    const work = [w({ id: "k", court: "us" }), w({ id: "m", court: "client" })];
    expect(linkedSelection(items, work, "i")).toEqual({ id: "i", bucket: bucketOf(items[0]) });
    expect(linkedSelection(items, work, "i")?.bucket).not.toBe("your-move");
    expect(linkedSelection(items, work, "k")).toEqual({ id: "k", bucket: "with-us" });
    expect(linkedSelection(items, work, "m")).toEqual({ id: "m", bucket: "your-move" });
    expect(linkedSelection(items, work, "gone")).toBeNull();
    expect(linkedSelection(items, work, null)).toBeNull();
  });

  it("counts work in the rail, or the badge and the list disagree", () => {
    const counts = bucketCounts(
      [item({ id: "i" })],
      [w({ id: "a", court: "client" }), w({ id: "b", court: "us" })],
    );
    expect(counts["your-move"]).toBe(2);
    expect(counts["with-us"]).toBe(1);
  });

  it("interleaves by pressure — a 26-day task outranks a 6-day ask", () => {
    const entries = queueFor(
      [item({ id: "ask", due_date: daysFromToday(-6) })],
      [w({ id: "task", court: "client", due_date: daysFromToday(-26) })],
      "your-move",
    );
    expect(entries.map((e) => e.id)).toEqual(["task", "ask"]);
    expect(entries[0].kind).toBe("work");
  });
});

describe("heldLine", () => {
  const day = 86_400_000;
  it("gives both halves of the clock, whole days", () => {
    expect(heldLine(item({ id: "a", waiting_ms: 25 * day, our_ms: 4 * day }))).toBe(
      "With you 25d · with us 4d",
    );
  });

  it("capitalises whichever half is there on its own", () => {
    expect(heldLine(item({ id: "a", waiting_ms: 25 * day }))).toBe("With you 25d");
    expect(heldLine(item({ id: "b", our_ms: 4 * day }))).toBe("With us 4d");
  });

  it("says nothing until a side has held it a whole day", () => {
    expect(heldLine(item({ id: "a", waiting_ms: 3_600_000 }))).toBeNull();
    expect(heldLine(item({ id: "b" }))).toBeNull();
  });
});

describe("isOverdue", () => {
  it("is true only while undecided and past due", () => {
    expect(isOverdue(item({ id: "a", due_date: daysFromToday(-3) }))).toBe(true);
    expect(isOverdue(item({ id: "b", due_date: daysFromToday(3) }))).toBe(false);
    expect(isOverdue(item({ id: "c", due_date: daysFromToday(0) }))).toBe(false);
    expect(isOverdue(item({ id: "d", due_date: null }))).toBe(false);
  });

  it("never reproaches a client for an item they already decided", () => {
    const answered = item({
      id: "e",
      due_date: daysFromToday(-31),
      state: "approved",
      decided_at: "2026-08-24T07:00:00Z",
    });
    expect(isOverdue(answered)).toBe(false);
    expect(daysOverdue(answered)).toBe(0);
  });

  it("counts whole calendar days late", () => {
    expect(daysOverdue(item({ id: "f", due_date: daysFromToday(-31) }))).toBe(31);
    expect(daysOverdue(item({ id: "g", due_date: daysFromToday(5) }))).toBe(0);
  });
});

describe("bucketCounts", () => {
  it("reports every bucket, including empty ones", () => {
    const counts = bucketCounts([
      item({ id: "a" }),
      item({ id: "b" }),
      item({ id: "c", state: "approved", decided_at: "2026-08-20T09:00:00Z" }),
    ]);
    expect(counts).toEqual({ "your-move": 2, "with-us": 0, "signed-off": 1, "coming-up": 0 });
  });
});

describe("sortForQueue", () => {
  it("puts undecided first, oldest due first, undated last", () => {
    const order = sortForQueue([
      item({ id: "done", state: "approved", decided_at: "2026-08-20T09:00:00Z" }),
      item({ id: "undated" }),
      item({ id: "soon", due_date: daysFromToday(2) }),
      item({ id: "ancient", due_date: daysFromToday(-31) }),
    ]).map((i) => i.id);

    expect(order).toEqual(["ancient", "soon", "undated", "done"]);
  });

  it("orders decided items most-recent first", () => {
    const order = sortForQueue([
      item({ id: "older", state: "approved", decided_at: "2026-08-01T09:00:00Z" }),
      item({ id: "newer", state: "approved", decided_at: "2026-08-20T09:00:00Z" }),
    ]).map((i) => i.id);

    expect(order).toEqual(["newer", "older"]);
  });

  it("does not mutate its input", () => {
    const input = [
      item({ id: "b", due_date: daysFromToday(1) }),
      item({ id: "a", due_date: daysFromToday(-1) }),
    ];
    const before = input.map((i) => i.id);
    sortForQueue(input);
    expect(input.map((i) => i.id)).toEqual(before);
  });
});

describe("formatAsAt", () => {
  it("renders local hours and minutes, zero-padded", () => {
    expect(formatAsAt(new Date(2026, 7, 24, 8, 31).toISOString())).toBe("08:31");
  });

  it("renders nothing rather than 'Invalid Date'", () => {
    expect(formatAsAt("not a timestamp")).toBe("");
  });
});

describe("dueStatus", () => {
  it("counts the days on an overdue item — the number the queue is sorted by", () => {
    expect(dueStatus(item({ id: "a", due_date: daysFromToday(-32) }))).toEqual({
      kind: "overdue",
      days: 32,
    });
  });

  it("says today rather than 'due in 0d'", () => {
    expect(dueStatus(item({ id: "a", due_date: daysFromToday(0) }))).toEqual({ kind: "today" });
  });

  it("counts forward on something not yet due", () => {
    expect(dueStatus(item({ id: "a", due_date: daysFromToday(20) }))).toEqual({
      kind: "upcoming",
      days: 20,
    });
  });

  it("is silent when there is no deadline — a blank date is not a deadline of zero", () => {
    expect(dueStatus(item({ id: "a", due_date: null }))).toBeNull();
  });

  it("is silent once decided — how late it was is our record, not a reproach", () => {
    expect(dueStatus(item({ id: "a", due_date: daysFromToday(-9), state: "approved" }))).toBeNull();
  });
});

describe("dueStatus — the undated ask", () => {
  it("counts how long it has sat with the client when no date was ever set", () => {
    expect(dueStatus(item({ id: "a", due_date: null, waiting_ms: 3 * 86_400_000 }))).toEqual({
      kind: "waiting",
      days: 3,
    });
  });

  it("stays silent for the first day — 'Waiting 0d' says nothing", () => {
    expect(dueStatus(item({ id: "a", due_date: null, waiting_ms: 3_600_000 }))).toBeNull();
    expect(dueStatus(item({ id: "a", due_date: null, waiting_ms: null }))).toBeNull();
  });

  it("prefers the real date when there is one, ignoring the clock", () => {
    expect(
      dueStatus(item({ id: "a", due_date: daysFromToday(-32), waiting_ms: 3 * 86_400_000 })),
    ).toEqual({ kind: "overdue", days: 32 });
  });
});

describe("sortForQueue — pressure, not raw due date", () => {
  it("ranks a long-untouched undated ask above a barely-late dated one", () => {
    const order = sortForQueue([
      item({ id: "late-2d", due_date: daysFromToday(-2) }),
      item({ id: "sat-30d", due_date: null, waiting_ms: 30 * 86_400_000 }),
      item({ id: "due-soon", due_date: daysFromToday(5) }),
    ]).map((i) => i.id);
    expect(order).toEqual(["sat-30d", "late-2d", "due-soon"]);
  });

  it("still puts everything undecided ahead of anything decided", () => {
    const order = sortForQueue([
      item({ id: "done", state: "approved", decided_at: new Date().toISOString() }),
      item({ id: "fresh", due_date: null }),
    ]).map((i) => i.id);
    expect(order).toEqual(["fresh", "done"]);
  });
});

describe("an agreement we made", () => {
  const ours = (over = {}) => item({ id: "ours", item_type: "agreement", owed_by: "us", ...over });

  it("sits under 'With us', never in their move pile", () => {
    expect(bucketOf(ours())).toBe("with-us");
    // theirs still behaves as before
    expect(bucketOf(item({ id: "theirs", item_type: "agreement" }))).toBe("your-move");
  });

  it("is never shown to the client as overdue — ours to fix, not to nag them with", () => {
    expect(isOverdue(ours({ due_date: daysFromToday(-9) }))).toBe(false);
    expect(dueStatus(ours({ due_date: daysFromToday(-9) }))).toBeNull();
  });

  it("still reads as done once closed", () => {
    expect(bucketOf(ours({ state: "approved", decided_at: new Date().toISOString() }))).toBe(
      "signed-off",
    );
  });

  it("labels the promise by who made it", () => {
    expect(typeLabelFor(ours())).toBe("We agreed");
    expect(typeLabelFor(item({ id: "t", item_type: "agreement" }))).toBe("You agreed");
    expect(typeLabelFor(item({ id: "b" }))).toBe("Sign-off");
  });

  it("says so in the agreed line", () => {
    expect(agreedLine(ours({ agreed_at: "2026-08-04", agreed_via: "meeting" }))).toBe(
      "We agreed on 4 August, in a meeting.",
    );
  });
});

describe("events", () => {
  const event = (id: string, date: string) =>
    item({ id, item_type: "event", state: "noted", due_date: date, owed_by: "client" });

  it("sits in its own bucket, in nobody's court", () => {
    expect(bucketOf(event("e1", daysFromToday(10)))).toBe("coming-up");
  });

  it("is never overdue and never due — its date is not a deadline", () => {
    // Its date passing is not lateness. Without the separate state this would
    // read as an overdue ask the day after a client's launch.
    const past = event("e1", daysFromToday(-30));
    expect(isOverdue(past)).toBe(false);
    expect(dueStatus(past)).toBeNull();
    expect(daysOverdue(past)).toBe(0);
  });

  it("reads as a diary — soonest first, not by title", () => {
    const order = sortForQueue([
      event("z", daysFromToday(20)),
      event("a", daysFromToday(2)),
      event("m", daysFromToday(9)),
    ]).map((i) => i.id);
    expect(order).toEqual(["a", "m", "z"]);
  });

  it("labels its date, and labels nothing else", () => {
    expect(eventDateLabel(event("e1", "2026-09-14"))).toMatch(/14 Sep/);
    expect(eventDateLabel(item({ id: "b1", due_date: "2026-09-14" }))).toBeNull();
  });

  it("counts in its own bucket and leaves the other three alone", () => {
    const counts = bucketCounts([
      item({ id: "p1" }),
      event("e1", daysFromToday(3)),
      event("e2", daysFromToday(4)),
    ]);
    expect(counts).toMatchObject({ "your-move": 1, "coming-up": 2, "with-us": 0 });
  });
});

describe("a question the client asked us", () => {
  it("reads as theirs on the chip", () => {
    const theirs = item({ id: "q1", item_type: "question", owed_by: "us", raised_by: "client" });
    expect(typeLabelFor(theirs)).toBe("You asked");
    // Ours still reads as a question we are asking them.
    expect(typeLabelFor(item({ id: "q2", item_type: "question" }))).toBe("Question");
  });

  it("sits with us, because a question you asked is not one you answer", () => {
    expect(
      bucketOf(item({ id: "q1", item_type: "question", owed_by: "us", raised_by: "client" })),
    ).toBe("with-us");
  });
});

describe("calendarEntriesFor", () => {
  it("plots an undecided ask on its due date, and a settled one on the day it settled", () => {
    const entries = calendarEntriesFor([
      item({ id: "open", due_date: "2026-03-31" }),
      item({
        id: "signed",
        due_date: "2026-03-31",
        state: "approved",
        // Late evening SAST, which is the previous day in UTC — the whole
        // reason this goes through toISODate rather than slice(0, 10).
        decided_at: new Date("2026-03-12T21:30:00+02:00").toISOString(),
      }),
    ]);
    expect(entries.find((e) => e.id === "open")?.date).toBe("2026-03-31");
    const signed = entries.find((e) => e.id === "signed");
    expect(signed?.date).toBe("2026-03-12");
    expect(signed?.done).toBe(true);
  });

  it("keeps a settled row with no stamp on its due date rather than dropping it", () => {
    const entries = calendarEntriesFor([
      item({ id: "old", due_date: "2026-03-31", state: "approved", decided_at: null }),
    ]);
    expect(entries).toHaveLength(1);
    expect(entries[0].date).toBe("2026-03-31");
  });

  it("leaves a parked item off — it is on the list and on nobody's clock", () => {
    // The client never sees one, but the staff page's rows include them for its
    // own Parked tab, so the guard has to be in the mapping.
    expect(
      calendarEntriesFor([item({ id: "parked", due_date: "2026-03-31", state: "parked" })]),
    ).toHaveLength(0);
  });

  it("leaves out an ask with no date at all", () => {
    expect(calendarEntriesFor([item({ id: "undated" })])).toHaveLength(0);
  });

  it("marks our own side of the plan as work, theirs as something due", () => {
    const entries = calendarEntriesFor(
      [],
      [planRow({ id: "ours", side: "us" }), planRow({ id: "theirs", side: "school" })],
    );
    expect(entries.map((e) => e.kind)).toEqual(["task", "due"]);
    // Prefixed, because a school task id and a client_approvals id are
    // different things and the calendar keys on one namespace.
    expect(entries[0].id).toBe("plan-ours");
  });

  it("moves a finished plan row onto the day it was finished, never its due date", () => {
    const [entry] = calendarEntriesFor(
      [],
      [
        planRow({
          id: "done",
          shows_on: "2026-03-31",
          completed_at: new Date("2026-03-19T10:00:00+02:00").toISOString(),
        }),
      ],
    );
    expect(entry.date).toBe("2026-03-19");
    expect(entry.done).toBe(true);
  });

  it("never marks the plan late — a month that has not arrived cannot be", () => {
    const entries = calendarEntriesFor([], [planRow({ id: "past", shows_on: daysFromToday(-30) })]);
    expect(entries[0].late).toBeUndefined();
  });
});

describe("activityOf", () => {
  it("opens in the second person, and names who started it", () => {
    expect(activityOf(item({ id: "a" }))[0].summary).toBe("We sent this to you for sign-off");
    expect(
      activityOf(item({ id: "b", item_type: "question", raised_by: "client" }))[0].summary,
    ).toBe("You asked us this");
    expect(activityOf(item({ id: "c", item_type: "event", raised_by: "client" }))[0].summary).toBe(
      "You added this date",
    );
  });

  it("carries the words, not just that words happened — it IS the thread now", () => {
    const events = activityOf(
      item({
        id: "a",
        ask: "Approve the mock-ups",
        messages: [
          { id: "m1", from: "us", author: null, body: "Any update?", at: "2026-08-02T09:00:00Z" },
          { id: "m2", from: "them", author: "Kate", body: "Friday", at: "2026-08-03T09:00:00Z" },
        ],
      }),
    );
    expect(events.map((e) => e.summary)).toContain("We messaged you");
    expect(events.map((e) => e.summary)).toContain("Kate replied");
    expect(events.map((e) => e.body)).toEqual(["Approve the mock-ups", "Any update?", "Friday"]);
    // The same seven names the staff panel uses, so the two lists cannot drift
    // into two vocabularies for one event.
    expect(events.map((e) => e.kind)).toEqual(["asked", "message", "replied"]);
  });

  it("reads a reopen as a reopen, not as a first send", () => {
    const events = activityOf(
      item({
        id: "a",
        moves: [
          { id: "v1", at: "2026-08-05T09:00:00Z", from: "pending", to: "approved" },
          { id: "v2", at: "2026-08-06T09:00:00Z", from: "approved", to: "pending" },
        ],
      }),
    );
    expect(events.map((e) => e.summary)).toEqual([
      "We sent this to you for sign-off",
      "Closed off",
      "Reopened — back with you",
    ]);
  });

  it("says nothing about a state it has no honest sentence for", () => {
    // 'parked' is dropped server-side and must never reach this page. If one
    // ever did, silence beats inventing a word for a staff-only state.
    const events = activityOf(
      item({
        id: "a",
        moves: [{ id: "v1", at: "2026-08-05T09:00:00Z", from: null, to: "parked" }],
      }),
    );
    expect(events).toHaveLength(1);
  });

  it("only counts an open that happened after the item existed", () => {
    const events = activityOf(item({ id: "a", created_at: "2026-08-10T09:00:00Z" }), [
      { name: "Kate", at: "2026-08-01T09:00:00Z" },
      { name: "Trevor", at: "2026-08-12T09:00:00Z" },
    ]);
    expect(events.map((e) => e.summary)).toEqual([
      "We sent this to you for sign-off",
      "Trevor last opened your page",
    ]);
  });

  it("ends on the decision, in their name", () => {
    const events = activityOf(
      item({
        id: "a",
        state: "approved",
        decided_at: "2026-08-20T09:00:00Z",
        decided_by_name: "Kate",
      }),
    );
    expect(events[events.length - 1].summary).toBe("Kate approved it");
  });

  it("never says the client approved work one of us closed", () => {
    const events = activityOf(
      item({
        id: "a",
        state: "approved",
        decided_at: "2026-11-28T09:00:00Z",
        decided_by_name: "Brendan Gunn (Converted Click)",
      }),
    );
    expect(events[events.length - 1].summary).toBe("Brendan Gunn (Converted Click) closed it");
  });

  it("says a question the client raised was closed, not answered", () => {
    // Same fact, same word as the staff panel — see the matching test in
    // client-timeline.test.ts. A question they closed themselves has no
    // answer above it, so "answered" would send someone looking for one.
    const closed = (raised_by: "us" | "client") =>
      activityOf(
        item({
          id: "a",
          item_type: "question",
          raised_by,
          owed_by: raised_by === "client" ? "us" : "client",
          state: "approved",
          decided_at: "2026-08-20T09:00:00Z",
          decided_by_name: "Kate",
        }),
      ).at(-1)!.summary;

    expect(closed("client")).toBe("Kate closed it");
    expect(closed("us")).toBe("Kate answered");
  });

  it("records the decision exactly once, with or without words on it", () => {
    const decided = (client_note: string | null) =>
      activityOf(
        item({
          id: "a",
          state: "approved",
          client_note,
          decided_at: "2026-08-20T09:00:00Z",
          decided_by_name: "Kate",
        }),
      ).filter((e) => e.kind === "decided");

    // With words the entry carries them; without, it still exists. Two
    // sources feed this one line (threadOf's bubble and the fallback here) and
    // a whitespace-only note must not fall between them.
    expect(decided("Looks good").map((e) => e.body)).toEqual(["Looks good"]);
    expect(decided(null)).toHaveLength(1);
    expect(decided("   ")).toHaveLength(1);
  });
});
