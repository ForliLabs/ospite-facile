import { requireApiSession, getOwnedProperty, jsonError } from "@/lib/api-auth";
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const property = await getOwnedProperty(id, auth.session.userId);
  if (!property) {
    return jsonError("Proprietà non trovata", 404);
  }

  return Response.json(serializeProperty(property));
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const existing = await getOwnedProperty(id, auth.session.userId);
  if (!existing) {
    return jsonError("Proprietà non trovata", 404);
  }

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

  const updated = await prisma.property.update({
    where: { id },
    data: {
      name: result.data.name,
      address: result.data.address,
      city: result.data.city,
      province: result.data.province,
      ...(result.data.description !== undefined && { description: result.data.description }),
      ...(result.data.status !== undefined && { status: result.data.status }),
      ...(result.data.nightlyRate !== undefined && { nightlyRate: result.data.nightlyRate }),
      ...(result.data.minNights !== undefined && { minNights: result.data.minNights }),
      ...(result.data.cleaningFee !== undefined && { cleaningFee: result.data.cleaningFee }),
    },
  });

  return Response.json(serializeProperty(updated));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const existing = await getOwnedProperty(id, auth.session.userId);
  if (!existing) {
    return jsonError("Proprietà non trovata", 404);
  }

  await prisma.property.delete({ where: { id } });

  return Response.json({ success: true });
}
