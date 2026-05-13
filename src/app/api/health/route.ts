import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { integrationBus } from "@/lib/integration-bus";
import { getRecentAlerts, metricsCollector } from "@/lib/monitoring";
import { withMonitoring } from "@/lib/middleware-monitoring";
import { getRecentErrors } from "@/lib/observability";
import { getDatabaseInfo, prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type HealthState = "healthy" | "degraded" | "unhealthy";

type HealthCheckSummary = {
  status: HealthState;
  latencyMs?: number;
  detail?: string;
};

function summarizeIntegrationStatus(statuses: Array<{ status: string }>): HealthState {
  if (statuses.some((entry) => entry.status === "down")) {
    return "unhealthy";
  }

  if (statuses.some((entry) => entry.status === "degraded" || entry.status === "unconfigured")) {
    return "degraded";
  }

  return "healthy";
}

function getOverallStatus(databaseStatus: HealthState, integrationStatus: HealthState, memoryStatus: HealthState): HealthState {
  if (databaseStatus === "unhealthy" || integrationStatus === "unhealthy" || memoryStatus === "unhealthy") {
    return "unhealthy";
  }

  if (databaseStatus === "degraded" || integrationStatus === "degraded" || memoryStatus === "degraded") {
    return "degraded";
  }

  return "healthy";
}

function getMemoryHealth(): HealthCheckSummary & { heapUsedMb: number; heapTotalMb: number } {
  const usage = process.memoryUsage();
  const heapUsedMb = Math.round(usage.heapUsed / 1024 / 1024);
  const heapTotalMb = Math.max(1, Math.round(usage.heapTotal / 1024 / 1024));
  const ratio = usage.heapUsed / Math.max(usage.heapTotal, 1);

  return {
    status: ratio >= 0.9 ? "unhealthy" : ratio >= 0.75 ? "degraded" : "healthy",
    heapUsedMb,
    heapTotalMb,
    detail: `${heapUsedMb}MB / ${heapTotalMb}MB`,
  };
}

async function buildHealthPayload() {
  const databaseInfo = getDatabaseInfo();
  const databaseStartedAt = Date.now();

  const database = await prisma.$queryRaw`SELECT 1`
    .then(() => ({
      status: "healthy" as const,
      provider: databaseInfo.provider,
      region: databaseInfo.region,
      latencyMs: Date.now() - databaseStartedAt,
    }))
    .catch((error: unknown) => ({
      status: "unhealthy" as const,
      provider: databaseInfo.provider,
      region: databaseInfo.region,
      latencyMs: Date.now() - databaseStartedAt,
      error: error instanceof Error ? error.message : "Database probe failed",
    }));

  const integrations = await integrationBus.healthCheckAll()
    .then((adapters) => ({
      status: summarizeIntegrationStatus(adapters),
      adapters,
    }))
    .catch((error: unknown) => ({
      status: "unhealthy" as const,
      adapters: [],
      error: error instanceof Error ? error.message : "Integration health check failed",
    }));

  const metrics = {
    ...metricsCollector.getMetrics(),
    health: metricsCollector.getHealthSummary(),
  };
  const memory = getMemoryHealth();
  const status = getOverallStatus(database.status, integrations.status, memory.status);

  return {
    status,
    timestamp: new Date().toISOString(),
    database,
    integrations,
    metrics,
    memory,
    uptime: Math.floor(process.uptime()),
    version: process.env.APP_VERSION ?? process.env.npm_package_version ?? "0.1.0",
  };
}

function toPublicHealthPayload(payload: Awaited<ReturnType<typeof buildHealthPayload>>) {
  return {
    status: payload.status,
    timestamp: payload.timestamp,
    uptime: payload.uptime,
    version: payload.version,
    checks: {
      database: {
        status: payload.database.status,
        latencyMs: payload.database.latencyMs,
      },
      integrations: {
        status: payload.integrations.status,
        detail: `${payload.integrations.adapters.length} adapter monitorati`,
      },
      memory: {
        status: payload.memory.status,
        detail: payload.memory.detail,
      },
    },
  };
}

async function handleGet(request: NextRequest) {
  void request;
  const payload = await buildHealthPayload();
  const statusCode = payload.status === "unhealthy" ? 503 : 200;

  return NextResponse.json(toPublicHealthPayload(payload), { status: statusCode });
}

async function handlePost(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    includeErrors?: boolean;
    includeAlerts?: boolean;
  };
  const payload = await buildHealthPayload();
  const response: Record<string, unknown> = { ...payload };

  if (body.includeErrors === true) {
    response.recentErrors = getRecentErrors().slice(-20);
  }

  if (body.includeAlerts === true) {
    response.recentAlerts = getRecentAlerts(20);
  }

  return NextResponse.json(response, {
    status: payload.status === "unhealthy" ? 503 : 200,
  });
}

export async function GET(request: NextRequest) {
  return withMonitoring(handleGet)(request);
}

export async function POST(request: NextRequest) {
  return withMonitoring(handlePost)(request);
}
