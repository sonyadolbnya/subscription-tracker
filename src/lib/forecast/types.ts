/** Календарна дата у форматі YYYY-MM-DD, без часу та часового поясу. */
export type IsoDate = string;

/** Грошова сума десятковим рядком, наприклад "199.00". */
export type DecimalString = string;

export type PeriodUnit = "DAY" | "WEEK" | "MONTH" | "YEAR";

export interface Period {
  unit: PeriodUnit;
  /** Раз на скільки одиниць відбувається списання, ціле число від 1. */
  step: number;
}

export interface AmountChangeInput {
  effectiveFrom: IsoDate;
  amount: DecimalString;
}

export interface ForecastPaymentInput {
  paymentId: string;
  amount: DecimalString;
  firstChargeDate: IsoDate;
  period: Period;
  trialEndDate: IsoDate | null;
  cancelledAt: IsoDate | null;
  amountChanges: readonly AmountChangeInput[];
}

export interface ForecastInput {
  from: IsoDate;
  to: IsoDate;
  payments: readonly ForecastPaymentInput[];
}

export interface ForecastCharge {
  paymentId: string;
  date: IsoDate;
  amount: DecimalString;
}

export interface ForecastResult {
  charges: ForecastCharge[];
  total: DecimalString;
}
