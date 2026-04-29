import { getSystemHealth, getBusinessMetrics, getRecentErrors } from "@/lib/observability";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const health = await getSystemHealth();
    const statusCode = health.status === "healthy" ? 200 : health.status === "degraded" ? 200 : 503;

    return Response.json(health, { status: statusCode });
  } catch {
    return Response.json(
      { status: "unhealthy", error: "Health check failed" },
      { status: 503 }
    );
  }
}

// POST /api/health — returns extended diagnostics (admin only)
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const includeErrors = (body as Record<string, unknown>).includeErrors === true;

    const health = await getSystemHealth();
    const metrics = getBusinessMetrics();

    const response: Record<string, unknown> = { ...health, metrics };
    if (includeErrors) {
      response.recentErrors = getRecentErrors().slice(-20);
    }

    return Response.json(response);
  } catch {
    return Response.json({ error: "Diagnostics failed" }, { status: 500 });
  }
}
