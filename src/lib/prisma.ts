/**
 * @module prisma
 * @description Database client factory with runtime adapter switching.
 *
 * Uses **better-sqlite3** for local development (synchronous, zero-config)
 * and **Turso/libSQL** for production (managed, replicated SQLite).
 *
 * The adapter is selected based on the presence of `TURSO_DATABASE_URL`:
 * - If set → dynamic import of `@prisma/adapter-libsql` (async init)
 * - If absent → `@prisma/adapter-better-sqlite3` with `DATABASE_URL` or `dev.db`
 *
 * @remarks
 * A global singleton pattern prevents connection leaks during Next.js hot reload.
 * Use `prisma` (sync export) for simple cases or `getPrisma()` (async) when
 * Turso support is needed.
 */

import { PrismaClient } from "@/generated/prisma";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

/** @internal Create a local SQLite adapter using better-sqlite3. */
function createLocalAdapter() {
  return new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? `file:${process.cwd()}/dev.db`,
  });
}

// Production-ready Prisma client with Turso support
// When TURSO_DATABASE_URL is set, uses libSQL adapter for managed SQLite
let _prismaInstance: PrismaClient | null = null;
let _prismaPromise: Promise<PrismaClient> | null = null;

/** @internal Synchronous client for local SQLite only. */
function getPrismaSync(): PrismaClient {
  if (_prismaInstance) return _prismaInstance;
  const adapter = createLocalAdapter();
  _prismaInstance = new PrismaClient({ adapter });
  return _prismaInstance;
}

/**
 * Get the Prisma client instance, creating it if necessary.
 * Automatically selects the correct adapter (local SQLite vs Turso).
 *
 * @returns A promise resolving to the shared PrismaClient instance.
 *
 * @example
 * ```ts
 * const db = await getPrisma();
 * const users = await db.user.findMany();
 * ```
 */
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

/**
 * Synchronous Prisma client export for backward compatibility.
 * Uses local SQLite in dev; for Turso, prefer the async `getPrisma()`.
 */
export const prisma = globalForPrisma.prisma ?? getPrismaSync();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Get database connection info for health check endpoints.
 * Masks auth tokens in the returned URL for safe logging.
 *
 * @returns Object with `provider` ("turso" | "sqlite"), masked `url`, and `region`.
 */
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
