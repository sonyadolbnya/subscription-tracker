import { randomBytes } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { decryptDetails, encryptDetails } from "./details";

const KEY_NAME = "DETAILS_ENCRYPTION_KEY_V1";
const PAYMENT_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_PAYMENT_ID = "22222222-2222-4222-8222-222222222222";

const details = {
  iban: "UA213223130000026007233566001",
  recipientName: "ТОВ «Приклад»",
  recipientCode: "12345678",
  paymentUrl: "https://example.com/pay",
  comment: null,
};

function createKey(): string {
  return randomBytes(32).toString("hex");
}

describe("шифрування реквізитів", () => {
  beforeEach(() => {
    vi.stubEnv(KEY_NAME, createKey());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("після розшифрування повертає ті самі реквізити", () => {
    const encrypted = encryptDetails(details, PAYMENT_ID);

    expect(encrypted.keyVersion).toBe(1);
    expect(decryptDetails(encrypted, PAYMENT_ID)).toEqual(details);
  });

  it("не залишає відкритого тексту в шифротексті", () => {
    const stored = Buffer.from(encryptDetails(details, PAYMENT_ID).ciphertext);

    expect(stored.includes(details.iban)).toBe(false);
    expect(stored.includes(details.recipientName)).toBe(false);
  });

  it("дає різний результат для однакових реквізитів", () => {
    const first = Buffer.from(encryptDetails(details, PAYMENT_ID).ciphertext);
    const second = Buffer.from(encryptDetails(details, PAYMENT_ID).ciphertext);

    expect(first.equals(second)).toBe(false);
    // Перші 12 байтів - це IV, він теж має бути різним.
    expect(first.subarray(0, 12).equals(second.subarray(0, 12))).toBe(false);
  });

  it.each([
    ["IV", 0],
    ["тег", 12],
    ["шифротекст", 28],
  ])("виявляє підміну: %s", (_part, position) => {
    const encrypted = encryptDetails(details, PAYMENT_ID);
    encrypted.ciphertext[position] ^= 1;

    expect(() => decryptDetails(encrypted, PAYMENT_ID)).toThrow("Не вдалося розшифрувати");
  });

  it("відхиляє обрізані дані", () => {
    const { ciphertext, keyVersion } = encryptDetails(details, PAYMENT_ID);

    for (const length of [0, 12, 20, 28, ciphertext.length - 1]) {
      expect(() => decryptDetails({ ciphertext: ciphertext.slice(0, length), keyVersion }, PAYMENT_ID)).toThrow(
        "Не вдалося розшифрувати",
      );
    }
  });

  it("не розшифровує чужим ключем", () => {
    const encrypted = encryptDetails(details, PAYMENT_ID);
    vi.stubEnv(KEY_NAME, createKey());

    expect(() => decryptDetails(encrypted, PAYMENT_ID)).toThrow("Не вдалося розшифрувати");
  });

  it("не розшифровує реквізити, скопійовані в інший платіж", () => {
    const encrypted = encryptDetails(details, PAYMENT_ID);

    expect(() => decryptDetails(encrypted, OTHER_PAYMENT_ID)).toThrow("Не вдалося розшифрувати");
  });

  it("бере ключ тієї версії, яка збережена в записі", () => {
    const encrypted = { ...encryptDetails(details, PAYMENT_ID), keyVersion: 2 };

    expect(() => decryptDetails(encrypted, PAYMENT_ID)).toThrow("Не задано змінну середовища DETAILS_ENCRYPTION_KEY_V2");

    vi.stubEnv("DETAILS_ENCRYPTION_KEY_V2", process.env[KEY_NAME]);
    expect(decryptDetails(encrypted, PAYMENT_ID)).toEqual(details);
  });
});

describe("перевірка ключа", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([undefined, ""])("повідомляє, що ключ не задано: %j", (value) => {
    vi.stubEnv(KEY_NAME, value);

    expect(() => encryptDetails(details, PAYMENT_ID)).toThrow(`Не задано змінну середовища ${KEY_NAME}`);
  });

  it("повідомляє про неправильний ключ і не показує його значення", () => {
    const shortKey = randomBytes(16).toString("hex");

    for (const value of [shortKey, "z".repeat(64), `${createKey()}00`]) {
      vi.stubEnv(KEY_NAME, value);

      expect(() => encryptDetails(details, PAYMENT_ID)).toThrow("64 шістнадцяткові символи");
      expect(() => encryptDetails(details, PAYMENT_ID)).not.toThrow(value);
    }
  });
});
