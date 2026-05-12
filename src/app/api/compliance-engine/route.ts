import {
  COMPLIANCE_REGIONS,
  getAllMunicipalities,
  calculateRegionalTax,
  runComplianceCheck,
  validateCIN,
} from "@/lib/compliance-engine";
import { jsonError, requireApiSession } from "@/lib/api-auth";

export async function GET(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "municipalities") {
    return Response.json(getAllMunicipalities());
  }

  if (action === "regions") {
    return Response.json(
      COMPLIANCE_REGIONS.map((region) => ({
        id: region.id,
        regionName: region.regionName,
        provinceName: region.provinceName,
        provinceCode: region.provinceCode,
        municipalityCount: region.municipalities.length,
        questura: region.alloggiatiQuestura,
      }))
    );
  }

  if (action === "validate_cin") {
    const cin = searchParams.get("cin") ?? "";
    const province = searchParams.get("province") ?? "";
    return Response.json(validateCIN(cin, province));
  }

  return Response.json({
    regions: COMPLIANCE_REGIONS.length,
    totalMunicipalities: getAllMunicipalities().length,
  });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const body = await request.json();
    const { action } = body as { action?: string };

    if (action === "calculate_tax") {
      const municipality = String(body.municipality ?? "").trim();
      const province = String(body.province ?? "").trim();
      const guests = Number(body.guests ?? 0);
      const childGuests = Number(body.childGuests ?? 0);
      const nights = Number(body.nights ?? 0);

      if (!municipality || !province || Number.isNaN(guests) || Number.isNaN(nights)) {
        return jsonError("municipality, province, guests e nights sono obbligatori", 400);
      }

      const result = calculateRegionalTax(municipality, province, guests, childGuests, nights);
      return Response.json(result);
    }

    if (action === "compliance_check") {
      const municipality = String(body.municipality ?? "").trim();
      const province = String(body.province ?? "").trim();
      const propertyData = body.propertyData;

      if (!municipality || !province || typeof propertyData !== "object" || propertyData === null) {
        return jsonError("municipality, province e propertyData sono obbligatori", 400);
      }

      const result = runComplianceCheck(municipality, province, propertyData);
      return Response.json(result);
    }

    return jsonError("Azione non valida", 400);
  } catch {
    return jsonError("Errore interno", 500);
  }
}
