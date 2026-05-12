import { requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

type ChannelPayload = { name: string; active?: boolean };

function parseJsonArray<T>(value: string): T[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET() {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  const properties = await prisma.property.findMany({
    where: { userId: auth.session.userId },
    orderBy: { name: "asc" },
  });

  return Response.json(
    properties.map((property) => ({
      ...property,
      photos: parseJsonArray<string>(property.photos),
      channels: parseJsonArray<ChannelPayload>(property.channels),
    }))
  );
}
