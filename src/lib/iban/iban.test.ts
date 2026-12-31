import { describe, expect, it } from "vitest";

import { isValidUkrainianIban, normalizeIban } from "./iban";

// Приклад з офіційного реєстру IBAN, не справжній рахунок.
const EXAMPLE = "UA213223130000026007233566001";

describe("нормалізація IBAN", () => {
  it("прибирає пробіли та переводить літери у верхній регістр", () => {
    expect(normalizeIban(" ua21 3223 1300 0002\u00a06007 2335 6600 1\n")).toBe(EXAMPLE);
  });
});

describe("перевірка українського IBAN", () => {
  it.each([
    ["без пробілів", EXAMPLE],
    ["з пробілами та малими літерами", "ua21 3223 1300 0002 6007 2335 6600 1"],
    ["з літерами в номері рахунку", "UA04305299000002600ABC123DE45"],
    ["з найменшим контрольним числом 02", "UA023052990000000000000000013"],
    ["з контрольним числом 97", "UA973052990000000000000000049"],
  ])("приймає IBAN %s", (_name, iban) => {
    expect(isValidUkrainianIban(iban)).toBe(true);
  });

  it.each([
    ["порожній рядок", ""],
    ["28 символів", EXAMPLE.slice(0, -1)],
    ["30 символів", `${EXAMPLE}0`],
    ["іншу країну", "DE89370400440532013000"],
    ["літеру в коді банку", "UA21A223130000026007233566001"],
    ["кириличну А замість латинської", EXAMPLE.replace("A", "А")],
    ["зайві знаки", EXAMPLE.replace("0000", "00-0")],
  ])("відхиляє %s", (_name, iban) => {
    expect(isValidUkrainianIban(iban)).toBe(false);
  });

  it("виявляє помилку в будь-якій одній цифрі", () => {
    for (let index = 2; index < EXAMPLE.length; index += 1) {
      const wrongDigit = (Number(EXAMPLE[index]) + 1) % 10;
      const iban = EXAMPLE.slice(0, index) + wrongDigit + EXAMPLE.slice(index + 1);

      expect(isValidUkrainianIban(iban)).toBe(false);
    }
  });

  it("виявляє переставлені сусідні цифри", () => {
    expect(isValidUkrainianIban(EXAMPLE.replace("6007", "6070"))).toBe(false);
  });

  it("відхиляє 00 замість 97, хоча остача від ділення на 97 така сама", () => {
    expect(isValidUkrainianIban("UA003052990000000000000000049")).toBe(false);
  });
});
