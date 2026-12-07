import { describe, expect, it } from "vitest";
import { isMonday, periodFor, rentFreeBalance, requestProblem, upcomingMondays, weekLabel } from "./rentFree";

describe("periodFor", () => {
  it("runs a year from the anchor and renews on the anniversary", () => {
    expect(periodFor("2026-03-15", "2026-12-07")).toEqual({ start: "2026-03-15", end: "2027-03-15" });
    expect(periodFor("2026-03-15", "2027-03-14")).toEqual({ start: "2026-03-15", end: "2027-03-15" });
    expect(periodFor("2026-03-15", "2027-03-15")).toEqual({ start: "2027-03-15", end: "2028-03-15" });
  });

  it("handles an anchor later in the year than the day", () => {
    expect(periodFor("2025-11-01", "2026-03-01")).toEqual({ start: "2025-11-01", end: "2026-11-01" });
  });

  it("handles a day before the anchor", () => {
    expect(periodFor("2026-07-01", "2026-06-30")).toEqual({ start: "2025-07-01", end: "2026-07-01" });
  });

  it("lands a 29 Feb anchor on 28 Feb in a non-leap year, as Postgres does", () => {
    expect(periodFor("2024-02-29", "2026-12-07")).toEqual({ start: "2026-02-28", end: "2027-02-28" });
    expect(periodFor("2024-02-29", "2028-03-01")).toEqual({ start: "2028-02-29", end: "2029-02-28" });
  });
});

describe("dates", () => {
  it("knows a Monday", () => {
    expect(isMonday("2026-12-07")).toBe(true);
    expect(isMonday("2026-12-08")).toBe(false);
    expect(isMonday("not a date")).toBe(false);
  });

  it("offers Mondays after today, never this week's", () => {
    expect(upcomingMondays("2026-12-07", 2)).toEqual(["2026-12-14", "2026-12-21"]);
    expect(upcomingMondays("2026-12-06", 1)).toEqual(["2026-12-07"]);
    expect(upcomingMondays("2026-12-10", 1)).toEqual(["2026-12-14"]);
  });

  it("labels a week", () => {
    expect(weekLabel("2026-12-14")).toBe("Mon 14 Dec to Sun 20 Dec 2026");
  });
});

describe("rentFreeBalance", () => {
  const allowance = { weeks_per_period: 4, period_anchor: "2026-03-15" };

  it("splits used, booked and pending, and holds pending against what's left", () => {
    const b = rentFreeBalance(
      allowance,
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
    expect(b).toEqual({ allowance: 4, periodStart: "2026-03-15", renewsOn: "2027-03-15", used: 1, booked: 1, pending: 1, left: 1 });
  });

  it("never goes below zero, even if the PT Manager logged extra weeks", () => {
    const requests = ["2026-04-06", "2026-05-04", "2026-06-01"].map((week_start) => ({ week_start, status: "approved" as const }));
    expect(rentFreeBalance({ weeks_per_period: 2, period_anchor: "2026-03-15" }, requests, "2026-12-07").left).toBe(0);
  });
});

describe("requestProblem", () => {
  const allowance = { weeks_per_period: 1, period_anchor: "2026-03-15" };

  it("needs an allowance first", () => {
    expect(requestProblem(null, [], "2026-12-14", "2026-12-07")).toMatch(/haven't been set up/);
  });

  it("needs a future Monday", () => {
    expect(requestProblem(allowance, [], "2026-12-15", "2026-12-07")).toMatch(/Monday/);
    expect(requestProblem(allowance, [], "2026-12-07", "2026-12-07")).toMatch(/hasn't started/);
  });

  it("refuses a week already asked for", () => {
    expect(requestProblem({ ...allowance, weeks_per_period: 3 }, [{ week_start: "2026-12-14", status: "pending" }], "2026-12-14", "2026-12-07")).toMatch(
      /already asked/,
    );
  });

  it("checks the balance of the period the week falls in, not today's", () => {
    const used = [{ week_start: "2026-12-14", status: "approved" as const }];
    expect(requestProblem(allowance, used, "2027-01-04", "2026-12-07")).toMatch(/no rent-free weeks left/);
    expect(requestProblem(allowance, used, "2027-03-15", "2026-12-07")).toBeNull();
  });
});
