import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Не задано змінну середовища DATABASE_URL");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// Клієнт створюється за першим зверненням, щоб імпорт модуля не вимагав бази даних.
export function getDb(): PrismaClient {
  // Кешування на globalThis не дає накопичувати з'єднання під час hot reload.
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}
