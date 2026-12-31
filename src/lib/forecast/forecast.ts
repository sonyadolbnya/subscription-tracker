import { getAmountOnDate } from "./amount";
import { getChargeDates } from "./dates";
import { formatAmount, parseAmount, sumAmounts } from "./money";
import type {
  ForecastCharge,
  ForecastInput,
  ForecastPaymentInput,
  ForecastResult,
  IsoDate,
} from "./types";

// День завершення пробного періоду вже платний, а день скасування вже без списання.
function isCharged(payment: ForecastPaymentInput, date: IsoDate): boolean {
  const isTrialOver = payment.trialEndDate === null || date >= payment.trialEndDate;
  const isNotCancelled = payment.cancelledAt === null || date < payment.cancelledAt;
  return isTrialOver && isNotCancelled;
}

function getPaymentCharges(payment: ForecastPaymentInput, from: IsoDate, to: IsoDate): ForecastCharge[] {
  return getChargeDates(payment.firstChargeDate, payment.period, from, to)
    .filter((date) => isCharged(payment, date))
    .map((date) => {
      const amount = getAmountOnDate(date, payment.amount, payment.amountChanges);
      // Prisma віддає суму 199.00 як "199", тому зводимо всі суми до двох знаків.
      return { paymentId: payment.paymentId, date, amount: formatAmount(parseAmount(amount)) };
    });
}

/** Прогноз: усі списання за період за зростанням дати та їхня загальна сума. */
export function buildForecast({ from, to, payments }: ForecastInput): ForecastResult {
  const charges = payments.flatMap((payment) => getPaymentCharges(payment, from, to));
  charges.sort((a, b) => a.date.localeCompare(b.date));
  return { charges, total: sumAmounts(charges.map((charge) => charge.amount)) };
}
