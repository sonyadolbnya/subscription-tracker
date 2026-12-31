import { describe, expect, it } from "vitest";

import { getAmountOnDate } from "./amount";
import { getChargeDates } from "./dates";

describe("сума на дату", () => {
  const change = { effectiveFrom: "2026-03-15", amount: "250.00" };

  it("без змін повертає початкову суму", () => {
    expect(getAmountOnDate("2026-03-15", "199.00", [])).toBe("199.00");
  });

  it("до дати зміни діє стара сума, з дати зміни включно - нова", () => {
    expect(getAmountOnDate("2026-03-14", "199.00", [change])).toBe("199.00");
    expect(getAmountOnDate("2026-03-15", "199.00", [change])).toBe("250.00");
    expect(getAmountOnDate("2026-03-16", "199.00", [change])).toBe("250.00");
  });

  it("обирає останню зміну незалежно від порядку в списку", () => {
    const changes = [
      { effectiveFrom: "2026-06-01", amount: "300.00" },
      { effectiveFrom: "2026-09-01", amount: "150.00" },
      { effectiveFrom: "2026-03-15", amount: "250.00" },
    ];

    for (const list of [changes, changes.toReversed()]) {
      expect(getAmountOnDate("2026-01-01", "199.00", list)).toBe("199.00");
      expect(getAmountOnDate("2026-05-31", "199.00", list)).toBe("250.00");
      expect(getAmountOnDate("2026-08-31", "199.00", list)).toBe("300.00");
      expect(getAmountOnDate("2026-12-31", "199.00", list)).toBe("150.00");
    }
  });

  it("змінює суму списань посеред періоду", () => {
    const dates = getChargeDates("2026-01-15", { unit: "MONTH", step: 1 }, "2026-02-01", "2026-04-30");
    const amounts = dates.map((date) => getAmountOnDate(date, "199.00", [change]));

    expect(dates).toEqual(["2026-02-15", "2026-03-15", "2026-04-15"]);
    expect(amounts).toEqual(["199.00", "250.00", "250.00"]);
  });
});
