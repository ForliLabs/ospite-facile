import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { integrationBus } from '@/lib/integration-bus';
import { getRecentAlerts, metricsCollector } from '@/lib/monitoring';
import { withMonitoring } from '@/lib/middleware-monitoring';
import { getRecentErrors } from '@/lib/observability';
import { getDatabaseInfo, prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type HealthState = 'healthy' | 'degraded' | 'unhealthy';

function summarizeIntegrationStatus(statuses: Array<{ status: string }>): HealthState {
  if (statuses.some((entry) => entry.status === 'down')) {
    return 'unhealthy';
  }

  if (statuses.some((entry) => entry.status === 'degraded' || entry.status === 'unconfigured')) {
    return 'degraded';
  }

  return 'healthy';
}

function getOverallStatus(databaseStatus: HealthState, integrationStatus: HealthState, metricsStatus: HealthState): HealthState {
  if (databaseStatus === 'unhealthy' || integrationStatus === 'unhealthy' || metricsStatus === 'unhealthy') {
    return 'unhealthy';
  }

  if (databaseStatus === 'degraded' || integrationStatus === 'degraded' || metricsStatus === 'degraded') {
    return 'degraded';
  }

  return 'healthy';
}

async function buildHealthPayload() {
  const databaseInfo = getDatabaseInfo();
  const databaseStartedAt = Date.now();

  const database = await prisma.$queryRawUnsafe('SELECT 1')
    .then(() => ({
      status: 'healthy' as const,
      provider: databaseInfo.provider,
      region: databaseInfo.region,
      latencyMs: Date.now() - databaseStartedAt,
    }))
    .catch((error: unknown) => ({
      status: 'unhealthy' as const,
      provider: databaseInfo.provider,
      region: databaseInfo.region,
      latencyMs: Date.now() - databaseStartedAt,
      error: error instanceof Error ? error.message : 'Database probe failed',
    }));

  const integrations = await integrationBus.healthCheckAll()
    .then((adapters) => ({
      status: summarizeIntegrationStatus(adapters),
      adapters,
    }))
    .catch((error: unknown) => ({
      status: 'unhealthy' as const,
      adapters: [],
      error: error instanceof Error ? error.message : 'Integration health check failed',
    }));

  const metrics = {
    ...metricsCollector.getMetrics(),
    health: metricsCollector.getHealthSummary(),
  };

  const status = getOverallStatus(database.status, integrations.status, metrics.health.status);

  return {
    status,
    database,
    integrations,
    metrics,
    uptime: Math.floor(process.uptime()),
    version: process.env.APP_VERSION ?? process.env.npm_package_version ?? '0.1.0',
  };
}

async function handleGet(request: NextRequest) {
  void request;
  const payload = await buildHealthPayload();
  const statusCode = payload.status === 'unhealthy' ? 503 : 200;

  return NextResponse.json(payload, { status: statusCode });
}

async function handlePost(request: NextRequest) {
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
    status: payload.status === 'unhealthy' ? 503 : 200,
  });
}

export async function GET(request: NextRequest) {
  return withMonitoring(handleGet)(request);
}

export async function POST(request: NextRequest) {
  return withMonitoring(handlePost)(request);
}
