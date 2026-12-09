import { describe, expect, it } from "vitest";
import {
  agreementYear,
  earliestRequestable,
  effectiveWeeks,
  isMonday,
  periodFor,
  rentFreeBalance,
  rentFreeDateProblem,
  requestProblem,
  upcomingMondays,
  weekLabel,
  type RentFreeSettings,
} from "./rentFree";

// Test figures only. The real standard rule lives in the database.
const settings: RentFreeSettings = {
  wait_weeks: 12,
  notice_weeks: 4,
  weeks_by_year: [2, 2, 3, 4],
};

describe("periodFor", () => {
  it("runs a year from the anchor and renews on the anniversary", () => {
    expect(periodFor("2026-03-15", "2026-12-07")).toEqual({
      start: "2026-03-15",
      end: "2027-03-15",
    });
    expect(periodFor("2026-03-15", "2027-03-14")).toEqual({
      start: "2026-03-15",
      end: "2027-03-15",
    });
    expect(periodFor("2026-03-15", "2027-03-15")).toEqual({
      start: "2027-03-15",
      end: "2028-03-15",
    });
  });

  it("handles a day before the anchor's month in the year", () => {
    expect(periodFor("2025-11-01", "2026-03-01")).toEqual({
      start: "2025-11-01",
      end: "2026-11-01",
    });
    expect(periodFor("2026-07-01", "2026-06-30")).toEqual({
      start: "2025-07-01",
      end: "2026-07-01",
    });
  });

  it("lands a 29 Feb anchor on 28 Feb in a non-leap year, as Postgres does", () => {
    expect(periodFor("2024-02-29", "2026-12-07")).toEqual({
      start: "2026-02-28",
      end: "2027-02-28",
    });
    expect(periodFor("2024-02-29", "2028-03-01")).toEqual({
      start: "2028-02-29",
      end: "2029-02-28",
    });
  });
});

describe("dates", () => {
  it("knows a Monday", () => {
    expect(isMonday("2026-12-07")).toBe(true);
    expect(isMonday("2026-12-08")).toBe(false);
    expect(isMonday("not a date")).toBe(false);
  });

  it("offers Mondays after today, never this week's", () => {
    expect(upcomingMondays("2026-12-07", 2)).toEqual([
      "2026-12-14",
      "2026-12-21",
    ]);
    expect(upcomingMondays("2026-12-06", 1)).toEqual(["2026-12-07"]);
    expect(upcomingMondays("2026-12-07", 1, "2027-01-06")).toEqual([
      "2027-01-11",
    ]);
  });

  it("labels a week", () => {
    expect(weekLabel("2026-12-14")).toBe("Mon 14 Dec to Sun 20 Dec 2026");
  });

  it("counts agreement years from the anchor", () => {
    expect(agreementYear("2025-06-23", "2025-06-23")).toBe(1);
    expect(agreementYear("2025-06-23", "2026-06-23")).toBe(2);
    expect(agreementYear("2020-06-29", "2026-06-29")).toBe(7);
  });
});

describe("effectiveWeeks", () => {
  const anchor = "2023-06-01";

  it("follows the standard rule by agreement year, the last figure carrying on", () => {
    const a = { period_anchor: anchor, weeks_per_period: null };
    expect(effectiveWeeks(settings, a, [], "2023-06-01")?.weeks).toBe(2);
    expect(effectiveWeeks(settings, a, [], "2025-06-01")?.weeks).toBe(3);
    expect(effectiveWeeks(settings, a, [], "2026-06-01")?.weeks).toBe(4);
    expect(effectiveWeeks(settings, a, [], "2030-06-01")).toMatchObject({
      weeks: 4,
      year: 8,
      source: "standard",
    });
  });

  it("uses an ongoing figure over the standard", () => {
    expect(
      effectiveWeeks(
        settings,
        { period_anchor: anchor, weeks_per_period: 6 },
        [],
        "2023-06-01",
      ),
    ).toMatchObject({
      weeks: 6,
      standard: 2,
      source: "ongoing",
    });
  });

  it("adds once-off adjustments for that period only, and never goes below zero", () => {
    const a = { period_anchor: anchor, weeks_per_period: null };
    const adj = [
      { period_start: "2025-06-01", weeks_delta: 1 },
      { period_start: "2025-06-01", weeks_delta: 1 },
      { period_start: "2026-06-01", weeks_delta: -9 },
    ];
    expect(effectiveWeeks(settings, a, adj, "2025-06-01")).toMatchObject({
      weeks: 5,
      onceOff: 2,
    });
    expect(effectiveWeeks(settings, a, adj, "2024-06-01")?.weeks).toBe(2);
    expect(effectiveWeeks(settings, a, adj, "2026-06-01")?.weeks).toBe(0);
  });

  it("can't work anything out with no standard and no ongoing figure", () => {
    expect(
      effectiveWeeks(
        null,
        { period_anchor: anchor, weeks_per_period: null },
        [],
        "2025-06-01",
      ),
    ).toBeNull();
  });
});

describe("rentFreeBalance", () => {
  const allowance = { period_anchor: "2026-03-15", weeks_per_period: 4 };

  it("splits used, booked and pending, and holds pending against what's left", () => {
    const b = rentFreeBalance(
      settings,
      allowance,
      [],
      [
        { week_start: "2026-06-01", status: "approved" },
        { week_start: "2026-12-21", status: "approved" },
        { week_start: "2027-01-04", status: "pending" },
        { week_start: "2026-08-03", status: "declined" },
        { week_start: "2026-09-07", status: "cancelled" },
        { week_start: "2025-06-02", status: "approved" }, // last period
        { week_start: "2027-04-05", status: "pending" }, // next period
      ],
      "2026-12-07",
    );
    expect(b).toMatchObject({
      allowance: 4,
      periodStart: "2026-03-15",
      renewsOn: "2027-03-15",
      used: 1,
      booked: 1,
      pending: 1,
      left: 1,
    });
  });

  it("never goes below zero, even if the PT Manager logged extra weeks", () => {
    const requests = ["2026-04-06", "2026-05-04", "2026-06-01"].map(
      (week_start) => ({ week_start, status: "approved" as const }),
    );
    expect(
      rentFreeBalance(
        settings,
        { ...allowance, weeks_per_period: 2 },
        [],
        requests,
        "2026-12-07",
      )?.left,
    ).toBe(0);
  });
});

describe("earliestRequestable", () => {
  it("is the later of the wait after starting and the notice from today, on a Monday", () => {
    expect(
      earliestRequestable(
        settings,
        { period_anchor: "2026-12-01" },
        "2026-12-07",
      ),
    ).toBe("2027-03-01");
    expect(
      earliestRequestable(
        settings,
        { period_anchor: "2025-06-23" },
        "2026-12-07",
      ),
    ).toBe("2027-01-04");
  });
});

describe("requestProblem", () => {
  const allowance = {
    period_anchor: "2025-06-23",
    weeks_per_period: null,
    on_hold: false,
  };
  const today = "2026-12-07";

  it("needs a setup, and stops while on hold", () => {
    expect(requestProblem(settings, null, [], [], "2027-01-04", today)).toMatch(
      /haven't been set up/,
    );
    expect(
      requestProblem(
        settings,
        { ...allowance, on_hold: true },
        [],
        [],
        "2027-01-04",
        today,
      ),
    ).toMatch(/on hold/);
  });

  it("needs a future Monday", () => {
    expect(
      requestProblem(settings, allowance, [], [], "2027-01-05", today),
    ).toMatch(/Monday/);
    expect(
      requestProblem(settings, allowance, [], [], "2026-11-30", today),
    ).toMatch(/hasn't started/);
  });

  it("enforces the wait after starting", () => {
    expect(
      requestProblem(
        settings,
        { ...allowance, period_anchor: "2026-12-01" },
        [],
        [],
        "2027-01-11",
        today,
      ),
    ).toMatch(/been here 12 weeks: from 1 March 2027/);
  });

  it("enforces the notice", () => {
    expect(
      requestProblem(settings, allowance, [], [], "2026-12-28", today),
    ).toMatch(/4 weeks' notice.*4 January 2027/);
    expect(
      requestProblem(settings, allowance, [], [], "2027-01-04", today),
    ).toBeNull();
  });

  it("refuses a week already asked for", () => {
    expect(
      requestProblem(
        settings,
        allowance,
        [],
        [{ week_start: "2027-01-04", status: "pending" }],
        "2027-01-04",
        today,
      ),
    ).toMatch(/already asked/);
  });

  it("checks the balance of the period the week falls in, including once-off changes", () => {
    const used = ["2026-07-06", "2026-08-03"].map((week_start) => ({
      week_start,
      status: "approved" as const,
    }));
    expect(
      requestProblem(settings, allowance, [], used, "2027-01-04", today),
    ).toMatch(/no rent-free weeks left/);
    expect(
      requestProblem(
        settings,
        allowance,
        [{ period_start: "2026-06-23", weeks_delta: 1 }],
        used,
        "2027-01-04",
        today,
      ),
    ).toBeNull();
    expect(
      requestProblem(settings, allowance, [], used, "2027-06-28", today),
    ).toBeNull();
  });
});

describe("rentFreeDateProblem", () => {
  const today = "2026-12-09";
  it("accepts a normal commencement date", () => {
    expect(rentFreeDateProblem("2026-04-20", today)).toBeNull();
    expect(rentFreeDateProblem("2019-12-06", today)).toBeNull();
  });
  it("refuses a mistyped year", () => {
    expect(rentFreeDateProblem("0226-04-20", today)).toMatch(/before 2000/);
    expect(rentFreeDateProblem("2206-04-20", today)).toMatch(/two years/);
  });
  it("accepts up to two years ahead and no further", () => {
    expect(rentFreeDateProblem("2028-12-09", today)).toBeNull();
    expect(rentFreeDateProblem("2028-12-10", today)).toMatch(/two years/);
  });
  it("refuses something that isn't a date", () => {
    expect(rentFreeDateProblem("", today)).toBe("Enter a date.");
    expect(rentFreeDateProblem("2026-02-31x", today)).toBe("Enter a date.");
  });
});
