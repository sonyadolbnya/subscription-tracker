import type { AmountChangeInput, DecimalString, IsoDate } from "./types";

/** Сума, що діє на вказану дату. Нова сума діє з дати effectiveFrom включно. */
export function getAmountOnDate(
  date: IsoDate,
  initialAmount: DecimalString,
  changes: readonly AmountChangeInput[],
): DecimalString {
  let latest: AmountChangeInput | null = null;
  for (const change of changes) {
    // Дати у форматі YYYY-MM-DD можна порівнювати як звичайні рядки.
    const hasStarted = change.effectiveFrom <= date;
    if (hasStarted && (latest === null || change.effectiveFrom > latest.effectiveFrom)) {
      latest = change;
    }
  }
  return latest === null ? initialAmount : latest.amount;
}
