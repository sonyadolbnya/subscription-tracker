import { sumAmounts } from "./money";
import type { DecimalString, ForecastCharge, IsoDate } from "./types";

export interface MonthTotal {
  /** Місяць у форматі YYYY-MM. */
  month: string;
  total: DecimalString;
}

// Порядковий номер місяця дає змогу переходити через межу року звичайним додаванням.
function getMonthNumber(date: IsoDate): number {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  return year * 12 + (month - 1);
}

function formatMonth(monthNumber: number): string {
  const year = Math.floor(monthNumber / 12);
  const month = (monthNumber % 12) + 1;
  return `${year}-${String(month).padStart(2, "0")}`;
}

function listMonths(from: IsoDate, to: IsoDate): string[] {
  const months: string[] = [];
  for (let number = getMonthNumber(from); number <= getMonthNumber(to); number += 1) {
    months.push(formatMonth(number));
  }
  return months;
}

/** Суми списань за кожен місяць періоду. Місяць без списань має суму 0.00. */
export function getMonthlyTotals(
  charges: readonly ForecastCharge[],
  from: IsoDate,
  to: IsoDate,
): MonthTotal[] {
  return listMonths(from, to).map((month) => {
    const monthCharges = charges.filter((charge) => charge.date.startsWith(month));
    return { month, total: sumAmounts(monthCharges.map((charge) => charge.amount)) };
  });
}
