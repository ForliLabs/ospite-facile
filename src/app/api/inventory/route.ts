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
    const properties = await getScopedProperties(session.userId);
    const propertyIds = properties.map((property) => property.id);

    if (propertyId && !propertyIds.includes(propertyId)) {
      return Response.json({ error: "Proprietà non trovata" }, { status: 404 });
    }

    const items = propertyIds.length > 0
      ? await prisma.inventoryItem.findMany({
          where: { propertyId: propertyId ?? { in: propertyIds } },
          include: { logs: { orderBy: { createdAt: "desc" }, take: 5 } },
          orderBy: [{ currentLevel: "asc" }, { name: "asc" }],
        })
      : [];

    return Response.json({ properties, items });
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

    if (action === "create_item") {
      if (!data.propertyId || !propertyIds.has(String(data.propertyId))) {
        return Response.json({ error: "Proprietà non valida" }, { status: 400 });
      }

      const item = await prisma.inventoryItem.create({
        data: {
          propertyId: data.propertyId,
          name: data.name,
          category: data.category ?? "general",
          unit: data.unit ?? "pz",
          costPerUnit: typeof data.costPerUnit === "number" ? data.costPerUnit : Number(data.costPerUnit) || 0,
          reorderThreshold: typeof data.reorderThreshold === "number" ? data.reorderThreshold : Number(data.reorderThreshold) || 5,
          preferredSupplier: data.preferredSupplier ?? "",
          notes: data.notes ?? "",
        },
      });
      return Response.json(item);
    }

    const item = data.itemId ? await prisma.inventoryItem.findUnique({ where: { id: data.itemId } }) : null;
    if ((action === "update_level" || action === "restock") && (!item || !propertyIds.has(item.propertyId))) {
      return Response.json({ error: "Articolo non trovato" }, { status: 404 });
    }

    if (action === "update_level" && item) {
      const updated = await prisma.inventoryItem.update({
        where: { id: item.id },
        data: { currentLevel: data.level },
      });

      await prisma.supplyLog.create({
        data: {
          inventoryItemId: item.id,
          action: data.level === "low" ? "flagged_low" : data.level === "out" ? "consumed" : "restock",
          reportedBy: data.reportedBy ?? session.userId,
          notes: data.notes ?? "",
        },
      });

      return Response.json(updated);
    }

    if (action === "restock" && item) {
      const updated = await prisma.inventoryItem.update({
        where: { id: item.id },
        data: { currentLevel: "ok" },
      });

      await prisma.supplyLog.create({
        data: {
          inventoryItemId: item.id,
          action: "restock",
          quantity: typeof data.quantity === "number" ? data.quantity : Number(data.quantity) || 0,
          cost: typeof data.cost === "number" ? data.cost : Number(data.cost) || 0,
          reportedBy: data.reportedBy ?? session.userId,
          notes: data.notes ?? "",
        },
      });

      return Response.json(updated);
    }

    if (action === "generate_shopping_list") {
      const lowItems = await prisma.inventoryItem.findMany({
        where: {
          propertyId: { in: [...propertyIds] },
          currentLevel: { in: ["low", "out"] },
        },
        orderBy: { propertyId: "asc" },
      });

      return Response.json(lowItems);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
