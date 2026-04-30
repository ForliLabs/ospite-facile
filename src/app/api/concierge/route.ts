import { prisma } from "@/lib/prisma";
import { generateConciergeResponse, buildDefaultKnowledgeBase } from "@/lib/ai-concierge";
import { generateGuestReply, type GuestMessageContext, type PropertyKnowledge } from "@/lib/ai-guest-comms";
import type { KnowledgeBase } from "@/lib/ai-concierge";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("propertyId");

    if (propertyId) {
      const kb = await prisma.propertyKnowledgeBase.findUnique({
        where: { propertyId },
      });
      return Response.json(kb);
    }

    const conversations = await prisma.conciergeConversation.findMany({
      include: { messages: { orderBy: { createdAt: "desc" }, take: 20 } },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });

    return Response.json(conversations);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "update_kb") {
      const kb = await prisma.propertyKnowledgeBase.upsert({
        where: { propertyId: data.propertyId },
        update: {
          houseRules: data.houseRules ?? "",
          checkInInstructions: data.checkInInstructions ?? "",
          localRecommendations: data.localRecommendations ?? "",
          amenityDetails: data.amenityDetails ?? "",
          faqPairs: JSON.stringify(data.faqPairs ?? []),
          customContext: data.customContext ?? "",
        },
        create: {
          propertyId: data.propertyId,
          houseRules: data.houseRules ?? "",
          checkInInstructions: data.checkInInstructions ?? "",
          localRecommendations: data.localRecommendations ?? "",
          amenityDetails: data.amenityDetails ?? "",
          faqPairs: JSON.stringify(data.faqPairs ?? []),
          customContext: data.customContext ?? "",
        },
      });
      return Response.json(kb);
    }

    if (action === "message") {
      const { bookingId, guestMessage, guestEmail, propertyId, useLLM } = data;

      if (!bookingId || !guestMessage || !propertyId) {
        return Response.json({ error: "bookingId, guestMessage e propertyId sono obbligatori" }, { status: 400 });
      }

      // Get or create conversation
      let conversation = await prisma.conciergeConversation.findFirst({
        where: { bookingId, status: "active" },
      });

      if (!conversation) {
        conversation = await prisma.conciergeConversation.create({
          data: { bookingId, guestEmail: guestEmail ?? "", channel: "email" },
        });
      }

      // Save guest message
      await prisma.conciergeMessage.create({
        data: {
          conversationId: conversation.id,
          role: "guest",
          content: guestMessage,
        },
      });

      // Get knowledge base
      const kbRecord = await prisma.propertyKnowledgeBase.findUnique({
        where: { propertyId },
      });

      // Use LLM-powered response if enabled, fall back to keyword matching
      if (useLLM) {
        const property = await prisma.property.findUnique({ where: { id: propertyId } });
        const booking = await prisma.booking.findFirst({ where: { id: bookingId } });

        const prevMessages = await prisma.conciergeMessage.findMany({
          where: { conversationId: conversation.id },
          orderBy: { createdAt: "asc" },
          take: 10,
        });

        const pkb: PropertyKnowledge = {
          houseRules: kbRecord?.houseRules ?? "",
          checkInInstructions: kbRecord?.checkInInstructions ?? "",
          localRecommendations: kbRecord?.localRecommendations ?? "",
          amenities: kbRecord?.amenityDetails ?? "",
          faqPairs: kbRecord ? JSON.parse(kbRecord.faqPairs || "[]") : [],
        };

        const context: GuestMessageContext = {
          propertyName: property?.name ?? "Proprietà",
          guestName: booking?.guestName ?? "Ospite",
          language: "it",
          checkInDate: booking?.startDate,
          checkOutDate: booking?.endDate,
          knowledgeBase: pkb,
          conversationHistory: prevMessages.map((m) => ({
            role: m.role === "guest" ? "user" as const : "assistant" as const,
            content: m.content,
          })),
        };

        const aiResponse = await generateGuestReply(guestMessage, context);

        const aiMessage = await prisma.conciergeMessage.create({
          data: {
            conversationId: conversation.id,
            role: "assistant",
            content: aiResponse.reply,
            confidence: aiResponse.confidence,
            escalated: !aiResponse.shouldAutoSend,
          },
        });

        if (!aiResponse.shouldAutoSend) {
          await prisma.conciergeConversation.update({
            where: { id: conversation.id },
            data: { status: "escalated" },
          });
        }

        return Response.json({
          message: aiMessage,
          response: {
            content: aiResponse.reply,
            confidence: aiResponse.confidence,
            shouldEscalate: !aiResponse.shouldAutoSend,
            intent: aiResponse.intent,
            language: aiResponse.language,
            tokensUsed: aiResponse.tokensUsed,
            estimatedCost: aiResponse.estimatedCost,
          },
        });
      }

      // Fallback: keyword-based concierge
      const kb: KnowledgeBase = kbRecord
        ? {
            ...kbRecord,
            faqPairs: JSON.parse(kbRecord.faqPairs || "[]"),
          }
        : buildDefaultKnowledgeBase({ name: "", address: "", description: "" });

      const response = generateConciergeResponse(guestMessage, kb);

      const aiMessage = await prisma.conciergeMessage.create({
        data: {
          conversationId: conversation.id,
          role: "assistant",
          content: response.content,
          confidence: response.confidence,
          escalated: response.shouldEscalate,
        },
      });

      if (response.shouldEscalate) {
        await prisma.conciergeConversation.update({
          where: { id: conversation.id },
          data: { status: "escalated" },
        });
      }

      return Response.json({ message: aiMessage, response });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
