import { requireApiSession, jsonError } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { validate, propertySchema } from "@/lib/validation";

type ChannelPayload = { name: string; active?: boolean };

function parseJsonArray<T>(value: string): T[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function serializeProperty(property: Record<string, unknown> & { photos: string; channels: string }) {
  return {
    ...property,
    photos: parseJsonArray<string>(property.photos),
    channels: parseJsonArray<ChannelPayload>(property.channels),
  };
}

export async function GET() {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const properties = await prisma.property.findMany({
    where: { userId: auth.session.userId },
    orderBy: { name: "asc" },
  });

  return Response.json(properties.map(serializeProperty));
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Corpo della richiesta non valido", 400);
  }

  const result = validate(propertySchema, body);
  if (!result.success) {
    return Response.json({ error: "Validazione fallita", details: result.errors }, { status: 400 });
  }

  const property = await prisma.property.create({
    data: {
      userId: auth.session.userId,
      name: result.data.name,
      address: result.data.address,
      city: result.data.city,
      province: result.data.province,
      description: result.data.description ?? "",
      status: result.data.status ?? "libero",
      nightlyRate: result.data.nightlyRate ?? 0,
      minNights: result.data.minNights ?? 1,
      cleaningFee: result.data.cleaningFee ?? 0,
    },
  });

  return Response.json(serializeProperty(property), { status: 201 });
}
