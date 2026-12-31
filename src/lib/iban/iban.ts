// UA, 2 контрольні цифри, 6 цифр коду банку та 19 символів рахунку: разом 29 символів.
const UKRAINIAN_IBAN = /^UA\d{8}[A-Z0-9]{19}$/;

/** Прибирає пробіли та переводить літери у верхній регістр. */
export function normalizeIban(value: string): string {
  return value.replace(/\s/g, "").toUpperCase();
}

// За стандартом літери замінюються числами: A = 10, B = 11, ..., Z = 35.
function lettersToDigits(value: string): string {
  return Array.from(value, (char) => parseInt(char, 36)).join("");
}

// Код країни та "00" замість контрольних цифр переносяться в кінець,
// а контрольне число дорівнює 98 мінус остача від ділення на 97.
function getCheckDigits(iban: string): string {
  const country = iban.slice(0, 2);
  const account = iban.slice(4);
  // Число довше за точність number, тому потрібен bigint.
  const remainder = BigInt(lettersToDigits(`${account}${country}00`)) % 97n;
  return String(98n - remainder).padStart(2, "0");
}

/** Перевіряє формат і контрольне число українського IBAN. */
export function isValidUkrainianIban(value: string): boolean {
  const iban = normalizeIban(value);
  return UKRAINIAN_IBAN.test(iban) && iban.slice(2, 4) === getCheckDigits(iban);
}
