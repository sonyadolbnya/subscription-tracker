import type { IsoDate, Period, PeriodUnit } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;

function formatDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

// Усі обчислення ведуться в UTC: там немає переходу на літній час, тож доба завжди має 24 години.
function parseDate(value: IsoDate): Date {
  const date = new Date(`${value}T00:00:00Z`);
  // JavaScript перетворює 30 лютого на 2 березня, тому порівнюємо результат із початковим рядком.
  if (Number.isNaN(date.getTime()) || formatDate(date) !== value) {
    throw new Error(`Неправильна дата: ${value}`);
  }
  return date;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  // Нульовий день наступного місяця - це останній день потрібного місяця.
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(date.getUTCDate(), lastDay);
  return new Date(Date.UTC(year, month, day));
}

// Відлік завжди від першої дати, тому після 28 лютого знову буде 31 березня.
function getChargeDate(first: Date, period: Period, index: number): Date {
  const units = index * period.step;
  switch (period.unit) {
    case "DAY":
      return addDays(first, units);
    case "WEEK":
      return addDays(first, units * DAYS_PER_WEEK);
    case "MONTH":
      return addMonths(first, units);
    case "YEAR":
      return addMonths(first, units * MONTHS_PER_YEAR);
  }
}

function countUnitsBetween(start: Date, end: Date, unit: PeriodUnit): number {
  const days = (end.getTime() - start.getTime()) / MS_PER_DAY;
  const years = end.getUTCFullYear() - start.getUTCFullYear();
  const months = years * MONTHS_PER_YEAR + end.getUTCMonth() - start.getUTCMonth();
  switch (unit) {
    case "DAY":
      return days;
    case "WEEK":
      return days / DAYS_PER_WEEK;
    case "MONTH":
      return months;
    case "YEAR":
      return months / MONTHS_PER_YEAR;
  }
}

// Номер списання, з якого починається пошук, щоб не перебирати всі дати до початку періоду.
function getStartIndex(first: Date, period: Period, from: Date): number {
  const units = countUnitsBetween(first, from, period.unit);
  return Math.max(0, Math.floor(units / period.step));
}

/** Дати списань у періоді від from до to, обидві межі включно. */
export function getChargeDates(
  firstChargeDate: IsoDate,
  period: Period,
  from: IsoDate,
  to: IsoDate,
): IsoDate[] {
  if (!Number.isInteger(period.step) || period.step < 1) {
    throw new Error("Крок періодичності має бути цілим числом від 1");
  }
  const first = parseDate(firstChargeDate);
  const start = parseDate(from);
  const end = parseDate(to);
  if (start > end) {
    throw new Error("Початок періоду не може бути пізніше за його кінець");
  }

  const dates: IsoDate[] = [];
  let index = getStartIndex(first, period, start);
  let date = getChargeDate(first, period, index);
  while (date <= end) {
    // У місяці початку періоду списання могло відбутися ще до from.
    if (date >= start) {
      dates.push(formatDate(date));
    }
    index += 1;
    date = getChargeDate(first, period, index);
  }
  return dates;
}
