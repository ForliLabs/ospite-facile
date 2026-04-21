import { prisma } from "@/lib/prisma";

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function normalizeSettings(settings: Record<string, unknown>) {
  return {
    ...(typeof settings.slug === "string" ? { slug: slugify(settings.slug) } : {}),
    ...(typeof settings.customDomain === "string" ? { customDomain: settings.customDomain } : {}),
    ...(typeof settings.template === "string" ? { template: settings.template } : {}),
    ...(typeof settings.isPublished === "boolean" ? { isPublished: settings.isPublished } : {}),
    ...(typeof settings.heroTitle === "string" ? { heroTitle: settings.heroTitle } : {}),
    ...(typeof settings.heroSubtitle === "string" ? { heroSubtitle: settings.heroSubtitle } : {}),
    ...(typeof settings.primaryColor === "string" ? { primaryColor: settings.primaryColor } : {}),
    ...(typeof settings.contactEmail === "string" ? { contactEmail: settings.contactEmail } : {}),
    ...(typeof settings.contactPhone === "string" ? { contactPhone: settings.contactPhone } : {}),
    ...(typeof settings.seoTitle === "string" ? { seoTitle: settings.seoTitle } : {}),
    ...(typeof settings.seoDescription === "string" ? { seoDescription: settings.seoDescription } : {}),
    ...(settings.galleryPhotos !== undefined
      ? {
          galleryPhotos:
            typeof settings.galleryPhotos === "string"
              ? settings.galleryPhotos
              : JSON.stringify(settings.galleryPhotos ?? []),
        }
      : {}),
    ...(settings.amenities !== undefined
      ? {
          amenities:
            typeof settings.amenities === "string"
              ? settings.amenities
              : JSON.stringify(settings.amenities ?? []),
        }
      : {}),
    ...(typeof settings.houseRules === "string" ? { houseRules: settings.houseRules } : {}),
  };
}

export async function GET(request: Request) {
  try {
    const propertyId = new URL(request.url).searchParams.get("propertyId");
    if (!propertyId) {
      return Response.json({ error: "propertyId obbligatorio" }, { status: 400 });
    }

    const bookingSite = await prisma.bookingSite.findUnique({
      where: { propertyId },
      include: { property: true },
    });

    if (!bookingSite) {
      return Response.json({ error: "Booking site non trovato" }, { status: 404 });
    }

    return Response.json(bookingSite);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { propertyId, settings = {} } = (await request.json()) as {
      propertyId?: string;
      settings?: Record<string, unknown>;
    };

    if (!propertyId) {
      return Response.json({ error: "propertyId obbligatorio" }, { status: 400 });
    }

    const property = await prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) {
      return Response.json({ error: "Proprietà non trovata" }, { status: 404 });
    }

    const existing = await prisma.bookingSite.findUnique({ where: { propertyId } });
    const normalized = normalizeSettings(settings);
    const slug =
      normalized.slug ??
      existing?.slug ??
      `${slugify(property.name || property.id)}-${property.id.slice(-6)}`;

    const bookingSite = await prisma.bookingSite.upsert({
      where: { propertyId },
      update: {
        ...normalized,
        slug,
      },
      create: {
        propertyId,
        userId: property.userId,
        slug,
        ...normalized,
      },
      include: { property: true },
    });

    return Response.json(bookingSite);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
