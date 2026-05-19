import { createPasswordResetRequest } from "@/lib/password-reset";
import { logger } from "@/lib/observability";
import { createRateLimiter, getClientIp, verifyStateChangingRequest } from "@/lib/security";
import { validate, z } from "@/lib/validation";

const forgotPasswordSchema = z.object({
  email: z.email(),
});

const forgotPasswordRateLimiter = createRateLimiter(15 * 60 * 1000, 5);

export async function POST(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const rateLimit = forgotPasswordRateLimiter.check(getClientIp(request));
    if (!rateLimit.allowed) {
      return Response.json(
        { error: "Troppi tentativi di recupero password. Riprova tra qualche minuto." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = validate(forgotPasswordSchema, body);
    if (!parsed.success) {
      return Response.json({ error: parsed.errors[0] }, { status: 400 });
    }

    const { previewUrl, expiresAt } = await createPasswordResetRequest(
      parsed.data.email,
      new URL(request.url).origin
    );

    return Response.json({
      success: true,
      previewUrl,
      expiresAt,
      message:
        "Se l'email è associata a un account, riceverai istruzioni per reimpostare la password.",
    });
  } catch (error) {
    logger.error("auth.forgot-password.failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
