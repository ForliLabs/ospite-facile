import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");

    const where = propertyId ? { propertyId } : {};

    const items = await prisma.inventoryItem.findMany({
      where,
      include: { logs: { orderBy: { createdAt: "desc" }, take: 5 } },
      orderBy: { name: "asc" },
    });

    return Response.json(items);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "create_item") {
      const item = await prisma.inventoryItem.create({
        data: {
          propertyId: data.propertyId,
          name: data.name,
          category: data.category ?? "general",
          unit: data.unit ?? "pz",
          costPerUnit: data.costPerUnit ?? 0,
          reorderThreshold: data.reorderThreshold ?? 5,
          preferredSupplier: data.preferredSupplier ?? "",
        },
      });
      return Response.json(item);
    }

    if (action === "update_level") {
      const item = await prisma.inventoryItem.update({
        where: { id: data.itemId },
        data: { currentLevel: data.level },
      });

      // Log the level change
      await prisma.supplyLog.create({
        data: {
          inventoryItemId: data.itemId,
          action: data.level === "low" ? "flagged_low" : "consumed",
          reportedBy: data.reportedBy ?? "system",
          notes: data.notes ?? "",
        },
      });

      return Response.json(item);
    }

    if (action === "restock") {
      const item = await prisma.inventoryItem.update({
        where: { id: data.itemId },
        data: { currentLevel: "ok" },
      });

      await prisma.supplyLog.create({
        data: {
          inventoryItemId: data.itemId,
          action: "restock",
          quantity: data.quantity ?? 0,
          cost: data.cost ?? 0,
          reportedBy: data.reportedBy ?? "system",
          notes: data.notes ?? "",
        },
      });

      return Response.json(item);
    }

    if (action === "generate_shopping_list") {
      const lowItems = await prisma.inventoryItem.findMany({
        where: { currentLevel: { in: ["low", "out"] } },
        orderBy: { propertyId: "asc" },
      });

      return Response.json(lowItems);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
