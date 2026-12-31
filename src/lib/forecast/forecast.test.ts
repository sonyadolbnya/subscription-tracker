import { describe, expect, it } from "vitest";

import { buildForecast } from "./forecast";
import type { ForecastPaymentInput } from "./types";

function createPayment(changes: Partial<ForecastPaymentInput> = {}): ForecastPaymentInput {
  return {
    paymentId: "music",
    amount: "199.00",
    firstChargeDate: "2026-01-15",
    period: { unit: "MONTH", step: 1 },
    trialEndDate: null,
    cancelledAt: null,
    amountChanges: [],
    ...changes,
  };
}

function getDates(payment: ForecastPaymentInput): string[] {
  const forecast = buildForecast({ from: "2026-01-01", to: "2026-04-30", payments: [payment] });
  return forecast.charges.map((charge) => charge.date);
}

describe("прогноз списань", () => {
  it("збирає списання кількох платежів за датою і рахує загальну суму", () => {
    const music = createPayment({ amount: "0.10" });
    const rent = createPayment({ paymentId: "rent", amount: "0.2", firstChargeDate: "2026-01-01" });

    expect(buildForecast({ from: "2026-01-01", to: "2026-02-28", payments: [music, rent] })).toEqual({
      charges: [
        { paymentId: "rent", date: "2026-01-01", amount: "0.20" },
        { paymentId: "music", date: "2026-01-15", amount: "0.10" },
        { paymentId: "rent", date: "2026-02-01", amount: "0.20" },
        { paymentId: "music", date: "2026-02-15", amount: "0.10" },
      ],
      total: "0.60",
    });
  });

  it("враховує зміну суми посеред періоду", () => {
    const payment = createPayment({
      amountChanges: [{ effectiveFrom: "2026-02-15", amount: "250.50" }],
    });
    const forecast = buildForecast({ from: "2026-01-01", to: "2026-03-31", payments: [payment] });

    expect(forecast.charges.map((charge) => charge.amount)).toEqual(["199.00", "250.50", "250.50"]);
    expect(forecast.total).toBe("700.00");
  });

  it("без платежів повертає порожній прогноз", () => {
    expect(buildForecast({ from: "2026-01-01", to: "2026-12-31", payments: [] })).toEqual({
      charges: [],
      total: "0.00",
    });
  });
});

describe("скасування підписки", () => {
  it("лишає списання до дати скасування і прибирає наступні", () => {
    expect(getDates(createPayment({ cancelledAt: "2026-03-01" }))).toEqual(["2026-01-15", "2026-02-15"]);
  });

  it("не планує списання в день скасування", () => {
    expect(getDates(createPayment({ cancelledAt: "2026-03-15" }))).toEqual(["2026-01-15", "2026-02-15"]);
  });

  it("лишає списання, якщо підписку скасовано наступного дня", () => {
    expect(getDates(createPayment({ cancelledAt: "2026-03-16" }))).toEqual([
      "2026-01-15",
      "2026-02-15",
      "2026-03-15",
    ]);
  });

  it("не дає списань, якщо підписку скасовано до початку періоду", () => {
    const payment = createPayment({ cancelledAt: "2025-12-01", firstChargeDate: "2025-01-15" });

    expect(getDates(payment)).toEqual([]);
  });
});

describe("пробний період", () => {
  it("не враховує списання до завершення пробного періоду", () => {
    expect(getDates(createPayment({ trialEndDate: "2026-02-16" }))).toEqual(["2026-03-15", "2026-04-15"]);
  });

  it("враховує списання в день завершення пробного періоду", () => {
    expect(getDates(createPayment({ trialEndDate: "2026-02-15" }))).toEqual([
      "2026-02-15",
      "2026-03-15",
      "2026-04-15",
    ]);
  });

  it("не дає жодного списання, якщо підписку скасовано під час пробного періоду", () => {
    const payment = createPayment({ trialEndDate: "2026-02-15", cancelledAt: "2026-02-10" });

    expect(getDates(payment)).toEqual([]);
  });
});

describe("швидкодія", () => {
  it("рахує 100 щоденних платежів за 12 місяців швидше ніж за 1 с", () => {
    const payments = Array.from({ length: 100 }, (_, index) =>
      createPayment({
        paymentId: `payment-${index}`,
        firstChargeDate: "2020-01-01",
        period: { unit: "DAY", step: 1 },
      }),
    );

    const startedAt = performance.now();
    const forecast = buildForecast({ from: "2026-01-01", to: "2026-12-31", payments });
    const duration = performance.now() - startedAt;

    expect(forecast.charges).toHaveLength(36_500);
    expect(duration).toBeLessThan(1000);
  });
});
