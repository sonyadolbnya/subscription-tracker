import type { DecimalString } from "./types";

// Суми рахуються в копійках цілими числами bigint, бо 0.1 + 0.2 у number не дорівнює 0.3.
export function parseAmount(amount: DecimalString): bigint {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
  if (match === null) {
    throw new Error(`Неправильна сума: ${amount}`);
  }
  const [, hryvnias, kopecks = ""] = match;
  // "199.5" означає 199 грн 50 коп., тому дробову частину доповнюємо нулем справа.
  return BigInt(hryvnias + kopecks.padEnd(2, "0"));
}

export function formatAmount(kopecks: bigint): DecimalString {
  const digits = kopecks.toString().padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

export function sumAmounts(amounts: readonly DecimalString[]): DecimalString {
  let total = 0n;
  for (const amount of amounts) {
    total += parseAmount(amount);
  }
  return formatAmount(total);
}
