import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { alertService, getRecentAlerts } from '@/lib/monitoring';
import { withMonitoring } from '@/lib/middleware-monitoring';

export const dynamic = 'force-dynamic';

async function handleGet(request: NextRequest) {
  void request;
  return NextResponse.json({
    alerts: getRecentAlerts(50),
    total: getRecentAlerts(50).length,
  });
}

async function handlePost(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    severity?: 'info' | 'warning' | 'critical' | 'emergency';
    title?: string;
    message?: string;
    context?: Record<string, unknown>;
    emailTo?: string;
    emailSubject?: string;
    emailBody?: string;
  };

  const severity = body.severity ?? 'info';
  const title = body.title ?? 'Test monitoring alert';
  const message = body.message ?? 'This is a manually triggered monitoring alert.';
  const alert = await alertService.sendAlert(severity, title, message, body.context);

  const emailSent = body.emailTo
    ? await alertService.sendEmailAlert(
        body.emailTo,
        body.emailSubject ?? `[${severity.toUpperCase()}] ${title}`,
        body.emailBody ?? `<p>${message}</p>`,
      )
    : false;

  return NextResponse.json(
    {
      ok: true,
      alert,
      emailSent,
    },
    { status: 201 },
  );
}

export async function GET(request: NextRequest) {
  return withMonitoring(handleGet)(request);
}

export async function POST(request: NextRequest) {
  return withMonitoring(handlePost)(request);
}
