import { PrismaClient } from "@/generated/prisma";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

function createLocalAdapter() {
  return new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? `file:${process.cwd()}/dev.db`,
  });
}

// Production-ready Prisma client with Turso support
// When TURSO_DATABASE_URL is set, uses libSQL adapter for managed SQLite
let _prismaInstance: PrismaClient | null = null;
let _prismaPromise: Promise<PrismaClient> | null = null;

function getPrismaSync(): PrismaClient {
  if (_prismaInstance) return _prismaInstance;
  const adapter = createLocalAdapter();
  _prismaInstance = new PrismaClient({ adapter });
  return _prismaInstance;
}

export async function getPrisma(): Promise<PrismaClient> {
  if (_prismaInstance) return _prismaInstance;

  const useTurso = !!process.env.TURSO_DATABASE_URL;

  if (useTurso) {
    if (!_prismaPromise) {
      _prismaPromise = (async () => {
        const { PrismaLibSql } = await import("@prisma/adapter-libsql");
        const tursoConfig = {
          url: process.env.TURSO_DATABASE_URL!,
          authToken: process.env.TURSO_AUTH_TOKEN,
        };
        const adapter = new PrismaLibSql(tursoConfig);
        _prismaInstance = new PrismaClient({ adapter });
        return _prismaInstance;
      })();
    }
    return _prismaPromise;
  }

  _prismaInstance = getPrismaSync();
  return _prismaInstance;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Synchronous export for backward compatibility (uses local SQLite in dev, Turso resolves async)
export const prisma = globalForPrisma.prisma ?? getPrismaSync();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Database environment info for health checks
export function getDatabaseInfo() {
  const useTurso = !!process.env.TURSO_DATABASE_URL;
  return {
    provider: useTurso ? "turso" : "sqlite",
    url: useTurso
      ? process.env.TURSO_DATABASE_URL?.replace(/authToken=.*/, "authToken=***")
      : process.env.DATABASE_URL ?? "file:./dev.db",
    region: useTurso ? (process.env.TURSO_REGION ?? "fra") : "local",
  };
}
