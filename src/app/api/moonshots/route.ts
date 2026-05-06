import { getMoonshotLab } from "@/lib/moonshots";

export const dynamic = "force-static";

export async function GET(request: Request) {
  const data = getMoonshotLab();
  const { searchParams } = new URL(request.url);
  const featureId = searchParams.get("feature");

  if (!featureId) {
    return Response.json(data);
  }

  const feature = data.features.find((entry) => entry.id === featureId);
  if (!feature) {
    return Response.json({ error: "Moonshot non trovato" }, { status: 404 });
  }

  return Response.json(feature);
}
