import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyStateChangingRequest } from "@/lib/security";

async function getScopedProperties(userId: string) {
  return prisma.property.findMany({
    where: { userId },
    select: { id: true, name: true, city: true },
    orderBy: { name: "asc" },
  });
}

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");
    const status = searchParams.get("status");
    const properties = await getScopedProperties(session.userId);
    const propertyIds = properties.map((property) => property.id);

    if (propertyId && !propertyIds.includes(propertyId)) {
      return Response.json({ error: "Proprietà non trovata" }, { status: 404 });
    }

    const [tickets, vendors, preventive] = await Promise.all([
      propertyIds.length > 0
        ? prisma.maintenanceTicket.findMany({
            where: {
              propertyId: propertyId ?? { in: propertyIds },
              ...(status ? { status } : {}),
            },
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
      prisma.maintenanceVendor.findMany({ orderBy: { name: "asc" } }),
      propertyIds.length > 0
        ? prisma.preventiveMaintenance.findMany({
            where: { propertyId: propertyId ?? { in: propertyIds } },
            orderBy: { nextDueAt: "asc" },
          })
        : Promise.resolve([]),
    ]);

    return Response.json({ properties, tickets, vendors, preventive });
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
    const propertyIds = new Set(properties.map((property) => property.id));

    if (action === "create_ticket") {
      if (!data.propertyId || !propertyIds.has(String(data.propertyId))) {
        return Response.json({ error: "Proprietà non valida" }, { status: 400 });
      }

      const ticket = await prisma.maintenanceTicket.create({
        data: {
          propertyId: data.propertyId,
          reporterId: session.userId,
          category: data.category ?? "general",
          urgency: data.urgency ?? "normal",
          title: data.title,
          description: data.description ?? "",
          estimatedCost: typeof data.estimatedCost === "number" ? data.estimatedCost : Number(data.estimatedCost) || null,
          photos: JSON.stringify(data.photos ?? []),
        },
      });
      return Response.json(ticket);
    }

    if (action === "update_ticket") {
      const ticket = await prisma.maintenanceTicket.findUnique({ where: { id: data.ticketId } });
      if (!ticket || !propertyIds.has(ticket.propertyId)) {
        return Response.json({ error: "Ticket non trovato" }, { status: 404 });
      }

      const updated = await prisma.maintenanceTicket.update({
        where: { id: ticket.id },
        data: {
          status: data.status,
          vendorId: data.vendorId || null,
          estimatedCost: data.estimatedCost === "" ? null : typeof data.estimatedCost === "number" ? data.estimatedCost : Number(data.estimatedCost) || null,
          actualCost: data.actualCost === "" ? null : typeof data.actualCost === "number" ? data.actualCost : Number(data.actualCost) || null,
          notes: data.notes ?? "",
          scheduledFor: data.scheduledFor ? new Date(String(data.scheduledFor)) : undefined,
          resolvedAt: data.status === "resolved" ? new Date() : data.status === "closed" ? ticket.resolvedAt ?? new Date() : null,
        },
      });
      return Response.json(updated);
    }

    if (action === "create_vendor") {
      const vendor = await prisma.maintenanceVendor.create({
        data: {
          name: data.name,
          specialty: data.specialty ?? "",
          phone: data.phone ?? "",
          email: data.email ?? "",
          notes: data.notes ?? "",
        },
      });
      return Response.json(vendor);
    }

    if (action === "create_preventive") {
      if (!data.propertyId || !propertyIds.has(String(data.propertyId))) {
        return Response.json({ error: "Proprietà non valida" }, { status: 400 });
      }

      const schedule = await prisma.preventiveMaintenance.create({
        data: {
          propertyId: data.propertyId,
          taskName: data.taskName,
          category: data.category ?? "general",
          intervalDays: typeof data.intervalDays === "number" ? data.intervalDays : Number(data.intervalDays) || 90,
          nextDueAt: data.nextDueAt ? new Date(String(data.nextDueAt)) : undefined,
          notes: data.notes ?? "",
        },
      });
      return Response.json(schedule);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
