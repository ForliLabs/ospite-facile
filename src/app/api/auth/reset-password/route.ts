import { logger } from "@/lib/observability";
import { resetPasswordWithToken } from "@/lib/password-reset";
import { createRateLimiter, getClientIp, verifyStateChangingRequest } from "@/lib/security";
import { validate, z } from "@/lib/validation";

const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(8).max(128),
});

const resetPasswordRateLimiter = createRateLimiter(15 * 60 * 1000, 10);

export async function POST(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const rateLimit = resetPasswordRateLimiter.check(getClientIp(request));
    if (!rateLimit.allowed) {
      return Response.json(
        { error: "Troppi tentativi di reset password. Riprova tra qualche minuto." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = validate(resetPasswordSchema, body);
    if (!parsed.success) {
      return Response.json({ error: parsed.errors[0] }, { status: 400 });
    }

    const result = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
    if (!result.success) {
      return Response.json(
        {
          error:
            result.reason === "expired"
              ? "Il link di reset non è più valido. Richiedine uno nuovo."
              : "Link di reset non valido.",
        },
        { status: result.reason === "expired" ? 410 : 400 }
      );
    }

    return Response.json({ success: true });
  } catch (error) {
    logger.error("auth.reset-password.failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
