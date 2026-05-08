import { getSession } from "@/lib/auth";
import { logger } from "@/lib/observability";
import { prisma } from "@/lib/prisma";
import { validate, z } from "@/lib/validation";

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

const bookingInquirySchema = z.object({
  slug: z.string().min(2).max(180),
  checkIn: z.string().min(10).max(10),
  checkOut: z.string().min(10).max(10),
  guests: z.number().min(1).max(20),
  guestName: z.string().min(2).max(120),
  guestEmail: z.email(),
  guestPhone: z.string().max(32).optional(),
});

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const propertyId = new URL(request.url).searchParams.get("propertyId");
    if (!propertyId) {
      return Response.json({ error: "propertyId obbligatorio" }, { status: 400 });
    }

    const bookingSite = await prisma.bookingSite.findFirst({
      where: { propertyId, userId: session.userId },
      include: { property: true },
    });

    if (!bookingSite) {
      return Response.json({ error: "Booking site non trovato" }, { status: 404 });
    }

    return Response.json(bookingSite);
  } catch (error) {
    logger.error("booking-site.get.failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: string;
      propertyId?: string;
      settings?: Record<string, unknown>;
    } & Record<string, unknown>;

    if (body.action === "create_inquiry") {
      const parsed = validate(bookingInquirySchema, body);
      if (!parsed.success) {
        return Response.json({ error: parsed.errors[0] }, { status: 400 });
      }

      if (parsed.data.checkOut <= parsed.data.checkIn) {
        return Response.json({ error: "Le date selezionate non sono valide" }, { status: 400 });
      }

      const bookingSite = await prisma.bookingSite.findUnique({
        where: { slug: parsed.data.slug },
        include: { property: true },
      });

      if (!bookingSite?.isPublished) {
        return Response.json({ error: "Sito di prenotazione non disponibile" }, { status: 404 });
      }

      const checkInDate = new Date(parsed.data.checkIn);
      const checkOutDate = new Date(parsed.data.checkOut);
      const nights = Math.max(
        1,
        Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24))
      );
      const totalAmount = bookingSite.property.nightlyRate * nights + bookingSite.property.cleaningFee;

      const inquiry = await prisma.directBooking.create({
        data: {
          bookingSiteId: bookingSite.id,
          guestName: parsed.data.guestName,
          guestEmail: parsed.data.guestEmail,
          guestPhone: parsed.data.guestPhone ?? "",
          checkIn: parsed.data.checkIn,
          checkOut: parsed.data.checkOut,
          guests: parsed.data.guests,
          totalAmount,
          status: "pending",
        },
      });

      return Response.json({
        success: true,
        id: inquiry.id,
        totalAmount,
      });
    }

    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const propertyId = typeof body.propertyId === "string" ? body.propertyId : "";
    if (!propertyId) {
      return Response.json({ error: "propertyId obbligatorio" }, { status: 400 });
    }

    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: session.userId },
    });
    if (!property) {
      return Response.json({ error: "Proprietà non trovata" }, { status: 404 });
    }

    const existing = await prisma.bookingSite.findUnique({ where: { propertyId } });
    const normalized = normalizeSettings(
      body.settings && typeof body.settings === "object" ? body.settings : {}
    );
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
  } catch (error) {
    logger.error("booking-site.post.failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
