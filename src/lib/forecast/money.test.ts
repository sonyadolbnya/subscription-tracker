import { describe, expect, it } from "vitest";

import { formatAmount, parseAmount, sumAmounts } from "./money";

describe("грошові суми", () => {
  it.each([
    ["199.00", 19900n],
    ["199.5", 19950n],
    ["199", 19900n],
    ["0.05", 5n],
    ["9999999999.99", 999999999999n],
  ])("перетворює %s на копійки", (amount, kopecks) => {
    expect(parseAmount(amount)).toBe(kopecks);
  });

  it.each(["", "-5.00", "1,50", "1.005", "1e3", " 1.00", "abc"])("відхиляє суму %j", (amount) => {
    expect(() => parseAmount(amount)).toThrow("Неправильна сума");
  });

  it.each([
    [0n, "0.00"],
    [5n, "0.05"],
    [19950n, "199.50"],
  ])("записує %s коп. десятковим рядком", (kopecks, amount) => {
    expect(formatAmount(kopecks)).toBe(amount);
  });

  it("додає без похибки", () => {
    expect(sumAmounts(["0.10", "0.20"])).toBe("0.30");
    expect(sumAmounts([])).toBe("0.00");
  });

  it("додає без похибки найбільші суми зі схеми бази даних", () => {
    // 10 000 таких сум у копійках уже не вміщуються в number без втрати точності.
    const amounts = Array.from({ length: 10_001 }, () => "9999999999.99");

    expect(sumAmounts(amounts)).toBe("100009999999899.99");
  });
});
