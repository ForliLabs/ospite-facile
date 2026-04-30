import { getSession } from "@/lib/auth";
import { calculatePortfolioSummary, getRevenueTimeSeries, generateRevenueForecast } from "@/lib/revenue-analytics";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") ?? getCurrentPeriod();
    const type = searchParams.get("type") ?? "summary";

    if (type === "timeseries") {
      const months = parseInt(searchParams.get("months") ?? "6", 10);
      const series = await getRevenueTimeSeries(session.userId, months);
      return Response.json(series);
    }

    if (type === "forecast") {
      const months = parseInt(searchParams.get("months") ?? "3", 10);
      const forecast = await generateRevenueForecast(session.userId, months);
      return Response.json(forecast);
    }

    // Default: portfolio summary
    const summary = await calculatePortfolioSummary(session.userId, period);
    return Response.json(summary);
  } catch (error) {
    return Response.json(
      { error: "Errore nel calcolo delle analisi", details: error instanceof Error ? error.message : undefined },
      { status: 500 }
    );
  }
}

function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
