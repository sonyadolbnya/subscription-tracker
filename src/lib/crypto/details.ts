import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** Реквізити отримувача, які зберігаються в базі даних лише зашифрованими. */
export interface RecipientDetails {
  iban: string | null;
  recipientName: string | null;
  /** Код ЄДРПОУ отримувача. */
  recipientCode: string | null;
  paymentUrl: string | null;
  comment: string | null;
}

/** Поля таблиці PaymentDetails. */
export interface EncryptedDetails {
  /** IV (12 байтів), тег автентичності (16 байтів) і шифротекст, записані підряд. */
  ciphertext: Uint8Array<ArrayBuffer>;
  keyVersion: number;
}

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

// Для заміни ключа додають змінну з новою версією та збільшують це число.
// Старі записи й далі читаються ключем тієї версії, яка збережена поруч із ними.
const CURRENT_KEY_VERSION = 1;

function getKey(version: number): Buffer {
  const name = `DETAILS_ENCRYPTION_KEY_V${version}`;
  const value = process.env[name];
  if (!value) {
    throw new Error(`Не задано змінну середовища ${name}`);
  }
  // 32 байти ключа - це 64 шістнадцяткові символи.
  if (!/^[0-9a-f]{64}$/i.test(value)) {
    throw new Error(`Змінна середовища ${name} має містити 64 шістнадцяткові символи (32 байти)`);
  }
  return Buffer.from(value, "hex");
}

/** Шифрує реквізити та прив'язує їх до конкретного платежу. */
export function encryptDetails(details: RecipientDetails, paymentId: string): EncryptedDetails {
  const key = getKey(CURRENT_KEY_VERSION);
  // Повторення IV з тим самим ключем руйнує захист GCM, тому він новий для кожного запису.
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH });
  // Ідентифікатор платежу входить у тег, тому скопійований в інший платіж шифротекст не розшифрується.
  cipher.setAAD(Buffer.from(paymentId, "utf8"));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(details), "utf8"), cipher.final()]);
  return {
    ciphertext: Buffer.concat([iv, cipher.getAuthTag(), encrypted]),
    keyVersion: CURRENT_KEY_VERSION,
  };
}

export function decryptDetails(
  { ciphertext, keyVersion }: EncryptedDetails,
  paymentId: string,
): RecipientDetails {
  const key = getKey(keyVersion);
  const text = decryptText(ciphertext, key, paymentId);
  return JSON.parse(text) as RecipientDetails;
}

function decryptText(data: Uint8Array, key: Buffer, paymentId: string): string {
  const iv = data.subarray(0, IV_LENGTH);
  const tag = data.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const encrypted = data.subarray(IV_LENGTH + TAG_LENGTH);
  try {
    const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH });
    decipher.setAAD(Buffer.from(paymentId, "utf8"));
    decipher.setAuthTag(tag);
    // final() перевіряє тег і завершується помилкою, якщо змінено хоча б один байт.
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  } catch (error) {
    throw new Error("Не вдалося розшифрувати реквізити: дані змінено, ключ неправильний або це реквізити іншого платежу", {
      cause: error,
    });
  }
}
