import {
  ONBOARDING_STEPS,
  importFromAirbnbUrl,
  ROMAGNA_DEFAULTS,
} from "@/lib/onboarding";

export async function GET() {
  return Response.json({
    steps: ONBOARDING_STEPS,
    defaults: ROMAGNA_DEFAULTS,
    totalEstimatedMinutes: ONBOARDING_STEPS.reduce((sum, s) => sum + s.estimatedMinutes, 0),
  });
}

export async function POST(request: Request) {
  try {
    const { action, url } = await request.json();

    if (action === "import_airbnb") {
      if (!url) {
        return Response.json({ error: "URL è obbligatorio" }, { status: 400 });
      }
      const data = await importFromAirbnbUrl(url);
      if (!data) {
        return Response.json({ error: "URL Airbnb non valido" }, { status: 400 });
      }
      return Response.json(data);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
