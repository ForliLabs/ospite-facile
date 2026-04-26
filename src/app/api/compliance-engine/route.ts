import {
  COMPLIANCE_REGIONS,
  getAllMunicipalities,
  calculateRegionalTax,
  runComplianceCheck,
  validateCIN,
} from "@/lib/compliance-engine";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "municipalities") {
    return Response.json(getAllMunicipalities());
  }

  if (action === "regions") {
    return Response.json(COMPLIANCE_REGIONS.map(r => ({
      id: r.id,
      regionName: r.regionName,
      provinceName: r.provinceName,
      provinceCode: r.provinceCode,
      municipalityCount: r.municipalities.length,
      questura: r.alloggiatiQuestura,
    })));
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
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "calculate_tax") {
      const { municipality, province, guests, childGuests, nights } = body;
      const result = calculateRegionalTax(municipality, province, guests, childGuests ?? 0, nights);
      return Response.json(result);
    }

    if (action === "compliance_check") {
      const { municipality, province, propertyData } = body;
      const result = runComplianceCheck(municipality, province, propertyData);
      return Response.json(result);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
