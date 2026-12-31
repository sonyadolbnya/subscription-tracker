import { describe, expect, it } from "vitest";

import { buildForecast } from "./forecast";
import { sumAmounts } from "./money";
import { getMonthlyTotals } from "./monthly";

function createCharge(date: string, amount: string) {
  return { paymentId: "music", date, amount };
}

describe("суми за місяцями", () => {
  it("додає списання одного місяця, включно з першим і останнім днем", () => {
    const charges = [
      createCharge("2026-01-01", "0.10"),
      createCharge("2026-01-31", "0.20"),
      createCharge("2026-02-01", "5.00"),
    ];

    expect(getMonthlyTotals(charges, "2026-01-01", "2026-02-28")).toEqual([
      { month: "2026-01", total: "0.30" },
      { month: "2026-02", total: "5.00" },
    ]);
  });

  it("показує місяці без списань і переходить через межу року", () => {
    const charges = [createCharge("2026-11-15", "10.00"), createCharge("2027-01-15", "20.00")];

    expect(getMonthlyTotals(charges, "2026-11-10", "2027-02-05")).toEqual([
      { month: "2026-11", total: "10.00" },
      { month: "2026-12", total: "0.00" },
      { month: "2027-01", total: "20.00" },
      { month: "2027-02", total: "0.00" },
    ]);
  });

  it("не змішує однакові місяці різних років", () => {
    const charges = [createCharge("2026-03-20", "10.00"), createCharge("2027-03-10", "20.00")];
    const totals = getMonthlyTotals(charges, "2026-03-15", "2027-03-14");

    expect(totals).toHaveLength(13);
    expect(totals.at(0)).toEqual({ month: "2026-03", total: "10.00" });
    expect(totals.at(-1)).toEqual({ month: "2027-03", total: "20.00" });
  });

  it("у підсумку дає загальну суму прогнозу", () => {
    const period = { from: "2026-01-01", to: "2026-12-31" };
    const forecast = buildForecast({
      ...period,
      payments: [
        {
          paymentId: "music",
          amount: "33.33",
          firstChargeDate: "2026-01-31",
          period: { unit: "WEEK", step: 1 },
          trialEndDate: null,
          cancelledAt: null,
          amountChanges: [{ effectiveFrom: "2026-07-01", amount: "44.45" }],
        },
      ],
    });
    const totals = getMonthlyTotals(forecast.charges, period.from, period.to);

    expect(totals).toHaveLength(12);
    expect(sumAmounts(totals.map((item) => item.total))).toBe(forecast.total);
  });
});
