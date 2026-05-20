import { getSession } from "@/lib/auth";
import {
  calculateOwnerReport,
  generateFatturaPA,
  generateInvoiceNumber,
} from "@/lib/owner-reporting";
import type { OwnerReportData } from "@/lib/owner-reporting";
import { prisma } from "@/lib/prisma";
import { calculatePropertyFinancials } from "@/lib/revenue-analytics";
import { verifyStateChangingRequest } from "@/lib/security";

async function getScopedProperties(userId: string) {
  return prisma.property.findMany({
    where: { userId },
    select: { id: true, name: true, city: true },
    orderBy: { name: "asc" },
  });
}

function parsePropertyIds(raw: unknown) {
  if (Array.isArray(raw)) {
    return raw.filter((value): value is string => typeof value === "string");
  }

  if (typeof raw !== "string") {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

function mapOwnerProfile(
  owner: {
    id: string;
    ownerName: string;
    ownerEmail: string;
    ownerPhone: string;
    partitaIva: string;
    codiceFiscale: string;
    address: string;
    commissionType: string;
    commissionValue: number;
    propertyIds: string;
    reports: unknown[];
    invoices: unknown[];
    createdAt: Date;
    updatedAt: Date;
  },
  properties: Array<{ id: string; name: string; city: string }>
) {
  const propertyIds = parsePropertyIds(owner.propertyIds);
  return {
    ...owner,
    commissionType: owner.commissionType as "percent" | "fixed",
    propertyIds,
    properties: properties.filter((property) => propertyIds.includes(property.id)),
  };
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const [properties, owners] = await Promise.all([
      getScopedProperties(session.userId),
      prisma.ownerProfile.findMany({
        where: { managerId: session.userId },
        include: {
          reports: { orderBy: [{ period: "desc" }, { createdAt: "desc" }], take: 12 },
          invoices: { orderBy: [{ period: "desc" }, { createdAt: "desc" }], take: 12 },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return Response.json({
      properties,
      owners: owners.map((owner) => mapOwnerProfile(owner, properties)),
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const { action, ...data } = await request.json();
    const properties = await getScopedProperties(session.userId);
    const scopedPropertyIds = new Set(properties.map((property) => property.id));

    if (action === "create_owner") {
      const requestedPropertyIds = parsePropertyIds(data.propertyIds).filter((propertyId) => scopedPropertyIds.has(propertyId));
      if (!data.ownerName || typeof data.ownerName !== "string") {
        return Response.json({ error: "ownerName è obbligatorio" }, { status: 400 });
      }

      const owner = await prisma.ownerProfile.create({
        data: {
          managerId: session.userId,
          ownerName: data.ownerName,
          ownerEmail: data.ownerEmail ?? "",
          ownerPhone: data.ownerPhone ?? "",
          partitaIva: data.partitaIva ?? "",
          codiceFiscale: data.codiceFiscale ?? "",
          address: data.address ?? "",
          commissionType: data.commissionType === "fixed" ? "fixed" : "percent",
          commissionValue: typeof data.commissionValue === "number" ? data.commissionValue : Number(data.commissionValue) || 15,
          propertyIds: JSON.stringify(requestedPropertyIds),
        },
        include: {
          reports: { orderBy: [{ period: "desc" }, { createdAt: "desc" }], take: 12 },
          invoices: { orderBy: [{ period: "desc" }, { createdAt: "desc" }], take: 12 },
        },
      });

      return Response.json(mapOwnerProfile(owner, properties));
    }

    const owner = data.ownerProfileId
      ? await prisma.ownerProfile.findFirst({
          where: { id: data.ownerProfileId, managerId: session.userId },
          include: {
            reports: { orderBy: [{ period: "desc" }, { createdAt: "desc" }], take: 12 },
            invoices: { orderBy: [{ period: "desc" }, { createdAt: "desc" }], take: 12 },
          },
        })
      : null;

    if (["generate_report", "generate_invoice"].includes(action) && !owner) {
      return Response.json({ error: "Proprietario non trovato" }, { status: 404 });
    }

    if (action === "generate_report" && owner) {
      const period = typeof data.period === "string" ? data.period : "";
      if (!period) {
        return Response.json({ error: "period è obbligatorio" }, { status: 400 });
      }

      const ownerPropertyIds = parsePropertyIds(owner.propertyIds).filter((propertyId) => scopedPropertyIds.has(propertyId));
      if (!ownerPropertyIds.length) {
        return Response.json({ error: "Il proprietario non ha proprietà assegnate" }, { status: 400 });
      }

      const propertyFinancials = await Promise.all(
        ownerPropertyIds.map((propertyId) => calculatePropertyFinancials(propertyId, period))
      );

      const reportData: OwnerReportData = {
        ownerName: owner.ownerName,
        period,
        properties: propertyFinancials.map((financial) => ({
          name: financial.propertyName,
          grossRevenue: financial.revenue.total,
          otaCommissions: financial.expenses.otaCommissions,
          cleaningCosts: financial.expenses.cleaning,
          maintenanceCosts: financial.expenses.maintenance,
          supplyCosts: financial.expenses.supplies,
          taxCollected: financial.expenses.touristTax,
        })),
        commissionType: owner.commissionType as "percent" | "fixed",
        commissionValue: owner.commissionValue,
      };

      const summary = calculateOwnerReport(reportData);
      const existingReport = await prisma.ownerReport.findFirst({
        where: { ownerProfileId: owner.id, period },
        orderBy: { createdAt: "desc" },
      });

      const report = existingReport
        ? await prisma.ownerReport.update({
            where: { id: existingReport.id },
            data: {
              grossRevenue: summary.grossRevenue,
              otaCommissions: summary.otaCommissions,
              cleaningCosts: summary.cleaningCosts,
              maintenanceCosts: summary.maintenanceCosts,
              supplyCosts: summary.supplyCosts,
              taxCollected: summary.taxCollected,
              managerCommission: summary.managerCommission,
              netOwnerPayout: summary.netOwnerPayout,
              status: "generated",
              sentAt: null,
            },
          })
        : await prisma.ownerReport.create({
            data: {
              ownerProfileId: owner.id,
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

      return Response.json({
        report,
        summary,
        propertyBreakdown: propertyFinancials,
      });
    }

    if (action === "generate_invoice" && owner) {
      const period = typeof data.period === "string" ? data.period : "";
      if (!period) {
        return Response.json({ error: "period è obbligatorio" }, { status: 400 });
      }

      const report = await prisma.ownerReport.findFirst({
        where: { ownerProfileId: owner.id, period },
        orderBy: { createdAt: "desc" },
      });

      if (!report) {
        return Response.json({ error: "Genera prima il report per questo periodo" }, { status: 400 });
      }

      const year = Number(period.split("-")[0]) || new Date().getFullYear();
      const annualInvoiceCount = await prisma.ownerInvoice.count({
        where: { ownerProfileId: owner.id, period: { startsWith: `${year}-` } },
      });
      const invoiceNumber = generateInvoiceNumber("OF", year, annualInvoiceCount + 1);
      const vatRate = typeof data.vatRate === "number" ? data.vatRate : Number(data.vatRate) || 22;
      const amount = report.managerCommission;
      const vatAmount = Math.round(amount * (vatRate / 100) * 100) / 100;
      const totalAmount = Math.round((amount + vatAmount) * 100) / 100;
      const xmlContent = generateFatturaPA({
        invoiceNumber,
        issueDate: new Date().toISOString().slice(0, 10),
        senderPartitaIva: process.env.DEFAULT_MANAGER_VAT ?? "00000000000",
        senderName: session.name ?? session.email,
        senderAddress: process.env.DEFAULT_MANAGER_ADDRESS ?? "Da completare",
        recipientPartitaIva: owner.partitaIva || "00000000000",
        recipientCodiceFiscale: owner.codiceFiscale || "00000000000",
        recipientName: owner.ownerName,
        recipientAddress: owner.address || "Da completare",
        amount,
        vatRate,
        description: `Commissioni gestione ${period}`,
        tipoDocumento: data.tipoDocumento ?? "TD01",
      });

      const existingInvoice = await prisma.ownerInvoice.findFirst({
        where: { ownerProfileId: owner.id, period },
        orderBy: { createdAt: "desc" },
      });

      const invoice = existingInvoice
        ? await prisma.ownerInvoice.update({
            where: { id: existingInvoice.id },
            data: {
              invoiceNumber,
              amount,
              vatAmount,
              totalAmount,
              tipoDocumento: data.tipoDocumento ?? "TD01",
              sdiStatus: "generated",
              xmlContent,
              sentAt: null,
            },
          })
        : await prisma.ownerInvoice.create({
            data: {
              ownerProfileId: owner.id,
              invoiceNumber,
              period,
              amount,
              vatAmount,
              totalAmount,
              tipoDocumento: data.tipoDocumento ?? "TD01",
              sdiStatus: "generated",
              xmlContent,
            },
          });

      return Response.json(invoice);
    }

    if (action === "mark_report_sent") {
      const report = data.reportId
        ? await prisma.ownerReport.findFirst({
            where: { id: data.reportId, ownerProfile: { managerId: session.userId } },
          })
        : null;

      if (!report) {
        return Response.json({ error: "Report non trovato" }, { status: 404 });
      }

      const updatedReport = await prisma.ownerReport.update({
        where: { id: report.id },
        data: { status: "sent", sentAt: new Date() },
      });

      return Response.json(updatedReport);
    }

    if (action === "update_invoice_status") {
      const invoice = data.invoiceId
        ? await prisma.ownerInvoice.findFirst({
            where: { id: data.invoiceId, ownerProfile: { managerId: session.userId } },
          })
        : null;

      if (!invoice) {
        return Response.json({ error: "Fattura non trovata" }, { status: 404 });
      }

      const nextStatus = typeof data.status === "string" ? data.status : invoice.sdiStatus;
      const updatedInvoice = await prisma.ownerInvoice.update({
        where: { id: invoice.id },
        data: {
          sdiStatus: nextStatus,
          sentAt: nextStatus === "sent" ? new Date() : invoice.sentAt,
        },
      });

      return Response.json(updatedInvoice);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
