import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { integrationBus } from '@/lib/integration-bus';
import { jobEngine } from '@/lib/job-engine';
import { metricsCollector } from '@/lib/monitoring';
import { withMonitoring } from '@/lib/middleware-monitoring';

export const dynamic = 'force-dynamic';

async function handleGet(request: NextRequest) {
  void request;
  const [integrationHealth, jobQueueStatus] = await Promise.all([
    integrationBus.healthCheckAll(),
    jobEngine.getStats(),
  ]);

  const metrics = metricsCollector.getMetrics();

  return NextResponse.json({
    requestVolume: metrics.requestVolume,
    errorRate: metrics.errorRate,
    p95LatencyMs: metrics.p95LatencyMs,
    averageLatencyMs: metrics.averageLatencyMs,
    activeUsersEstimate: metrics.activeUsersEstimate,
    statusBuckets: metrics.statusBuckets,
    jobQueueStatus,
    integrationHealth,
    health: metricsCollector.getHealthSummary(),
    collectedAt: new Date().toISOString(),
  });
}

export async function GET(request: NextRequest) {
  return withMonitoring(handleGet)(request);
}
