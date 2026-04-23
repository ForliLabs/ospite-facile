import { prisma } from "@/lib/prisma";
import { analyzeSentiment } from "@/lib/review-manager";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");

    const where = propertyId ? { propertyId } : {};

    const reviews = await prisma.guestReview.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const templates = await prisma.reviewTemplate.findMany({
      orderBy: { name: "asc" },
    });

    return Response.json({ reviews, templates });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "create_review") {
      const { sentiment } = analyzeSentiment(data.reviewText ?? "");

      const review = await prisma.guestReview.create({
        data: {
          propertyId: data.propertyId,
          bookingId: data.bookingId,
          guestName: data.guestName ?? "",
          platform: data.platform ?? "direct",
          rating: data.rating ?? 5,
          reviewText: data.reviewText ?? "",
          sentiment,
          isVerified: !!data.bookingId,
          receivedAt: new Date(),
        },
      });
      return Response.json(review);
    }

    if (action === "respond") {
      const review = await prisma.guestReview.update({
        where: { id: data.reviewId },
        data: {
          responseText: data.responseText,
          respondedAt: new Date(),
        },
      });
      return Response.json(review);
    }

    if (action === "create_template") {
      const template = await prisma.reviewTemplate.create({
        data: {
          name: data.name,
          tone: data.tone ?? "professional",
          category: data.category ?? "positive",
          language: data.language ?? "it",
          body: data.body,
        },
      });
      return Response.json(template);
    }

    if (action === "request_review") {
      const review = await prisma.guestReview.create({
        data: {
          propertyId: data.propertyId,
          bookingId: data.bookingId,
          guestName: data.guestName ?? "",
          platform: "direct",
          rating: 0,
          requestedAt: new Date(),
        },
      });
      return Response.json(review);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
