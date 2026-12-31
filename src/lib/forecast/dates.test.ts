import { describe, expect, it } from "vitest";

import { getChargeDates } from "./dates";

describe("дати списань за роками", () => {
  it("рахує списання раз на 2 роки", () => {
    const dates = getChargeDates("2025-12-15", { unit: "YEAR", step: 2 }, "2026-01-01", "2030-12-31");

    expect(dates).toEqual(["2027-12-15", "2029-12-15"]);
  });
});

describe("дати списань за днями та тижнями", () => {
  it("рахує списання раз на 2 тижні", () => {
    const dates = getChargeDates("2026-01-05", { unit: "WEEK", step: 2 }, "2026-01-01", "2026-02-28");

    expect(dates).toEqual(["2026-01-05", "2026-01-19", "2026-02-02", "2026-02-16"]);
  });

  it("рахує списання раз на 10 днів", () => {
    const dates = getChargeDates("2026-02-20", { unit: "DAY", step: 10 }, "2026-02-20", "2026-03-15");

    expect(dates).toEqual(["2026-02-20", "2026-03-02", "2026-03-12"]);
  });

  it("не губить і не повторює день під час переходу на літній та зимовий час", () => {
    const spring = getChargeDates("2026-03-28", { unit: "DAY", step: 1 }, "2026-03-28", "2026-03-30");
    const autumn = getChargeDates("2026-10-24", { unit: "DAY", step: 1 }, "2026-10-24", "2026-10-26");

    expect(spring).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
    expect(autumn).toEqual(["2026-10-24", "2026-10-25", "2026-10-26"]);
  });
});

describe("межі періоду", () => {
  const monthly = { unit: "MONTH", step: 1 } as const;

  it("включає списання в перший і останній день періоду", () => {
    const dates = getChargeDates("2026-01-10", monthly, "2026-03-10", "2026-04-10");

    expect(dates).toEqual(["2026-03-10", "2026-04-10"]);
  });

  it("не включає списання за день до початку і через день після кінця", () => {
    const dates = getChargeDates("2026-01-10", monthly, "2026-03-11", "2026-05-09");

    expect(dates).toEqual(["2026-04-10"]);
  });

  it("працює для періоду в один день", () => {
    expect(getChargeDates("2026-01-10", monthly, "2026-02-10", "2026-02-10")).toEqual(["2026-02-10"]);
  });

  it("повертає порожній список, якщо період закінчується до першого списання", () => {
    expect(getChargeDates("2026-06-01", monthly, "2026-01-01", "2026-05-31")).toEqual([]);
  });

  it("починає з першого списання, якщо період почався раніше", () => {
    expect(getChargeDates("2026-06-01", monthly, "2026-01-01", "2026-06-30")).toEqual(["2026-06-01"]);
  });
});
