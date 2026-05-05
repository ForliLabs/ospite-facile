import {
  buildIstatReport,
  getIstatConfigFromEnv,
  IstatApiClient,
} from "@/lib/istat-reporting";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const reportId = request.nextUrl.searchParams.get("reportId");
    const propertyId = request.nextUrl.searchParams.get("propertyId");

    if (!reportId) {
      const reports = await prisma.istatReport.findMany({
        where: propertyId ? { propertyId } : undefined,
        orderBy: { period: "desc" },
        take: 24,
      });

      return NextResponse.json({ reports });
    }

    const report = await prisma.istatReport.findUnique({ where: { id: reportId } });
    if (!report) {
      return NextResponse.json({ error: "Report ISTAT non trovato" }, { status: 404 });
    }

    const property = await prisma.property.findUnique({ where: { id: report.propertyId } });
    const client = new IstatApiClient({
      ...getIstatConfigFromEnv(property?.province),
      province: property?.province,
    });
    const remoteStatus = await client.getSubmissionStatus(report.id);

    return NextResponse.json({
      report,
      remoteStatus,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const requestedReportId = typeof body.reportId === "string" ? body.reportId : undefined;
    const propertyId = typeof body.propertyId === "string" ? body.propertyId : undefined;
    const period = typeof body.period === "string" ? body.period : undefined;

    let targetPropertyId = propertyId;
    let targetPeriod = period;

    if (requestedReportId) {
      const existingReport = await prisma.istatReport.findUnique({ where: { id: requestedReportId } });
      if (!existingReport) {
        return NextResponse.json({ error: "Report ISTAT non trovato" }, { status: 404 });
      }

      targetPropertyId = existingReport.propertyId;
      targetPeriod = existingReport.period;
    }

    if (!targetPropertyId || !targetPeriod) {
      return NextResponse.json(
        { error: "reportId oppure coppia propertyId + period sono obbligatori" },
        { status: 400 }
      );
    }

    const builtReport = await buildIstatReport(targetPropertyId, targetPeriod);
    const property = await prisma.property.findUnique({ where: { id: builtReport.propertyId } });
    if (!property) {
      return NextResponse.json({ error: "Proprietà del report non trovata" }, { status: 404 });
    }

    const client = new IstatApiClient({
      ...getIstatConfigFromEnv(property.province),
      province: property.province,
    });
    const submission = await client.submitMonthlyReport(builtReport);
    const refreshedReport = await prisma.istatReport.findUnique({ where: { id: builtReport.id } });

    const benchmarks = await client.getRegionalBenchmarks(property.province, builtReport.period);

    return NextResponse.json({
      report: refreshedReport,
      submission,
      benchmarks,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 500 }
    );
  }
}
