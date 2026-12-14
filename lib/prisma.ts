import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/src/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set to initialize Prisma.");
}

// Validate PostgreSQL URL
try {
  const databaseUrl = new URL(connectionString);

  if (
    databaseUrl.protocol !== "postgres:" &&
    databaseUrl.protocol !== "postgresql:"
  ) {
    throw new Error("Invalid protocol");
  }
} catch {
  throw new Error("DATABASE_URL must be a valid PostgreSQL URL.");
}

// PostgreSQL connection adapter
const adapter = new PrismaPg({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 30000,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
