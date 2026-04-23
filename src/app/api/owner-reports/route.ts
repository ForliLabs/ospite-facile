import { prisma } from "@/lib/prisma";
import { calculateOwnerReport } from "@/lib/owner-reporting";
import type { OwnerReportData } from "@/lib/owner-reporting";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const managerId = searchParams.get("managerId");

    const where = managerId ? { managerId } : {};

    const owners = await prisma.ownerProfile.findMany({
      where,
      include: {
        reports: { orderBy: { period: "desc" }, take: 6 },
        invoices: { orderBy: { createdAt: "desc" }, take: 6 },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(owners);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "create_owner") {
      const owner = await prisma.ownerProfile.create({
        data: {
          managerId: data.managerId,
          ownerName: data.ownerName,
          ownerEmail: data.ownerEmail ?? "",
          ownerPhone: data.ownerPhone ?? "",
          partitaIva: data.partitaIva ?? "",
          codiceFiscale: data.codiceFiscale ?? "",
          address: data.address ?? "",
          commissionType: data.commissionType ?? "percent",
          commissionValue: data.commissionValue ?? 15,
          propertyIds: JSON.stringify(data.propertyIds ?? []),
        },
      });
      return Response.json(owner);
    }

    if (action === "generate_report") {
      const { ownerProfileId, period } = data;

      if (!ownerProfileId || !period) {
        return Response.json({ error: "ownerProfileId e period sono obbligatori" }, { status: 400 });
      }

      const owner = await prisma.ownerProfile.findUnique({ where: { id: ownerProfileId } });
      if (!owner) {
        return Response.json({ error: "Proprietario non trovato" }, { status: 404 });
      }

      const reportData: OwnerReportData = {
        ownerName: owner.ownerName,
        period,
        properties: data.properties ?? [],
        commissionType: owner.commissionType as "percent" | "fixed",
        commissionValue: owner.commissionValue,
      };

      const summary = calculateOwnerReport(reportData);

      const report = await prisma.ownerReport.create({
        data: {
          ownerProfileId,
          period,
          grossRevenue: summary.grossRevenue,
          otaCommissions: summary.otaCommissions,
          cleaningCosts: summary.cleaningCosts,
          maintenanceCosts: summary.maintenanceCosts,
          supplyCosts: summary.supplyCosts,
          taxCollected: summary.taxCollected,
          managerCommission: summary.managerCommission,
          netOwnerPayout: summary.netOwnerPayout,
          status: "generated",
        },
      });

      return Response.json({ report, summary });
    }

    if (action === "generate_invoice") {
      const invoice = await prisma.ownerInvoice.create({
        data: {
          ownerProfileId: data.ownerProfileId,
          invoiceNumber: data.invoiceNumber ?? "",
          period: data.period,
          amount: data.amount ?? 0,
          vatAmount: data.vatAmount ?? 0,
          totalAmount: data.totalAmount ?? 0,
          tipoDocumento: data.tipoDocumento ?? "TD01",
          sdiStatus: "generated",
          xmlContent: data.xmlContent ?? "",
        },
      });
      return Response.json(invoice);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
