import { describe, expect, it } from "vitest";

import {
  activityOver,
  averageStayMonths,
  churnRate,
  leadActivityByWeek,
  monthsToCsv,
  netChange,
  sessionsPerClient,
  targetStatus,
  weekOf,
  weeksToCsv,
  type HealthLead,
  type HealthMonth,
} from "./businessHealth";

// The Business Health dashboard (item 26). These are the sums a PT reads their
// business by, so each one is pinned to the tracker sheet's own arithmetic.

function month(month_start: string, clients_at_start: number | null, clients_lost: number | null): HealthMonth {
  return { month_start, clients_at_start, clients_lost, new_clients: null, referrals: null, note: null };
}

describe("sessions per client", () => {
  it("divides paid sessions by active clients, as the sheet does", () => {
    expect(sessionsPerClient(10, 6)).toBeCloseTo(1.667, 3);
    expect(sessionsPerClient(40, 20)).toBe(2);
  });

  it("is blank rather than a divide by zero when there are no clients", () => {
    expect(sessionsPerClient(4, 0)).toBeNull();
    expect(sessionsPerClient(null, 6)).toBeNull();
    expect(sessionsPerClient(4, null)).toBeNull();
  });
});

describe("churn", () => {
  it("is clients lost over clients at the start of the month", () => {
    // The sheet's example rows: 1 of 5 is 20%, 2 of 12 is 16.7%.
    expect(churnRate(1, 5)).toBe(0.2);
    expect(churnRate(2, 12)).toBeCloseTo(0.1667, 4);
    expect(churnRate(0, 20)).toBe(0);
  });

  it("is blank for a month that started with nobody", () => {
    expect(churnRate(1, 0)).toBeNull();
    expect(churnRate(null, 10)).toBeNull();
  });

  it("net change is new clients less clients lost", () => {
    expect(netChange({ new_clients: 8, clients_lost: 1 })).toBe(7);
    expect(netChange({ new_clients: null, clients_lost: 2 })).toBe(-2);
    expect(netChange({ new_clients: null, clients_lost: null })).toBeNull();
  });
});

describe("average length of stay", () => {
  it("is one over the pooled monthly churn", () => {
    // 2 lost of 40 at start = 5% a month, so about 20 months.
    expect(averageStayMonths([month("2026-10-01", 20, 1), month("2026-11-01", 20, 1)])).toBe(20);
  });

  it("pools months, so a tiny month can't swing it", () => {
    // Mean of the rates would be (50% + 0%) / 2 = 25%, a 4-month stay.
    // Pooled it's 1 of 32, a 32-month stay.
    expect(averageStayMonths([month("2026-10-01", 2, 1), month("2026-11-01", 30, 0)])).toBe(32);
  });

  it("only uses the most recent months in the window", () => {
    const months = [month("2025-01-01", 10, 10), month("2026-11-01", 10, 1)];
    expect(averageStayMonths(months, 1)).toBe(10);
  });

  it("is blank with nothing logged, or before anyone has left", () => {
    expect(averageStayMonths([])).toBeNull();
    expect(averageStayMonths([month("2026-11-01", 10, 0)])).toBeNull();
    expect(averageStayMonths([month("2026-11-01", 0, 0), month("2026-12-01", null, 1)])).toBeNull();
  });
});

describe("weeks", () => {
  it("buckets by the Brisbane week, which starts on Monday", () => {
    // Sunday 13 Dec 2026, 11pm UTC, is Monday 14 Dec 9am in Brisbane.
    expect(weekOf("2026-12-13T23:00:00Z")).toBe("2026-12-14");
    // Sunday 13 Dec 2026, 1pm UTC, is Sunday 11pm in Brisbane: the week before.
    expect(weekOf("2026-12-13T13:00:00Z")).toBe("2026-12-07");
  });
});

describe("numbers filled in from the PT's leads", () => {
  const me = "trainer-me";
  function lead(trainer: string, contacted: string | null, history: [string, string][]): HealthLead {
    return {
      allocated_trainer_id: trainer,
      first_contacted_at: contacted,
      status_history: history.map(([new_status, changed_at]) => ({ new_status, changed_at })),
    };
  }

  const leads = [
    lead(me, "2026-12-08T00:00:00Z", [
      ["Contacted", "2026-12-08T00:00:00Z"],
      ["Comp. Booked", "2026-12-09T00:00:00Z"],
      ["Attended", "2026-12-15T00:00:00Z"],
      ["Converted", "2026-12-15T01:00:00Z"],
    ]),
    // Booked twice: counted once, in the week it was FIRST booked.
    lead(me, "2026-12-08T00:00:00Z", [
      ["Comp. Booked", "2026-12-08T02:00:00Z"],
      ["Contacted", "2026-12-16T00:00:00Z"],
      ["Comp. Booked", "2026-12-16T01:00:00Z"],
    ]),
    // Someone else's lead never counts.
    lead("trainer-other", "2026-12-08T00:00:00Z", [["Converted", "2026-12-08T00:00:00Z"]]),
  ];

  const weeks = leadActivityByWeek(leads, me);

  it("counts contacted, booked, attended and sign-ons in the week each first happened", () => {
    expect(weeks.get("2026-12-07")).toEqual({ contacted: 2, booked: 2, attended: 0, signedOn: 0 });
    expect(weeks.get("2026-12-14")).toEqual({ contacted: 0, booked: 0, attended: 1, signedOn: 1 });
  });

  it("sums a run of weeks, with empty weeks as zero", () => {
    expect(activityOver(weeks, "2026-12-21", 3)).toEqual({ contacted: 2, booked: 2, attended: 1, signedOn: 1 });
  });
});

describe("against targets", () => {
  it("at-least targets: on from the target, close within 80%", () => {
    expect(targetStatus(25, 25)).toBe("on");
    expect(targetStatus(20, 25)).toBe("close");
    expect(targetStatus(19, 25)).toBe("off");
  });

  it("at-most targets (churn): on at or under, close up to half as much again", () => {
    expect(targetStatus(0.05, 0.05, "atMost")).toBe("on");
    expect(targetStatus(0.07, 0.05, "atMost")).toBe("close");
    expect(targetStatus(0.08, 0.05, "atMost")).toBe("off");
  });

  it("judges nothing on a blank", () => {
    expect(targetStatus(null, 25)).toBeNull();
    expect(targetStatus(25, null)).toBeNull();
  });
});

describe("export", () => {
  it("writes the weekly log with the portal numbers alongside, oldest first", () => {
    const csv = weeksToCsv(
      [
        { week_start: "2026-12-14", sales_chats: 1, paid_sessions: 12, active_clients: 6, recurring_revenue: 900, note: "=SUM(A1)" },
        { week_start: "2026-12-07", sales_chats: null, paid_sessions: null, active_clients: null, recurring_revenue: null, note: null },
      ],
      new Map([["2026-12-14", { contacted: 3, booked: 1, attended: 1, signedOn: 1 }]]),
    );
    const lines = csv.trim().split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe("2026-12-07,0,0,,0,,,,,");
    // A note that looks like a formula is neutralised.
    expect(lines[2]).toBe("2026-12-14,3,1,1,1,12,6,2,900,'=SUM(A1)");
  });

  it("writes the monthly log with churn as a percentage", () => {
    const csv = monthsToCsv([{ ...month("2026-11-01", 12, 2), new_clients: 9, referrals: 2, note: "moved, cost" }]);
    expect(csv.trim().split("\n")[1]).toBe('2026-11,12,9,2,16.7,7,2,"moved, cost"');
  });
});
