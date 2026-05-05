import { getSession } from "@/lib/auth";
import {
  getOnboardingErrorStatus,
  getOnboardingProgress,
  importFromAirbnbUrl,
  isOnboardingComplete,
  ONBOARDING_STEPS,
  processOnboardingStep,
  ROMAGNA_DEFAULTS,
  type OnboardingStep,
} from "@/lib/onboarding";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  void request;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const progress = await getOnboardingProgress(session.userId);
    const complete = await isOnboardingComplete(session.userId);

    return NextResponse.json({
      progress,
      complete,
      steps: ONBOARDING_STEPS,
      defaults: ROMAGNA_DEFAULTS,
      totalEstimatedMinutes: ONBOARDING_STEPS.reduce((sum, step) => sum + step.estimatedMinutes, 0),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: getOnboardingErrorStatus(error) }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = typeof body.action === "string" ? body.action : undefined;

    if (action === "import_airbnb") {
      const url = typeof body.url === "string" ? body.url : "";
      if (!url) {
        return NextResponse.json({ error: "URL è obbligatorio" }, { status: 400 });
      }

      const data = await importFromAirbnbUrl(url);
      if (!data) {
        return NextResponse.json({ error: "URL Airbnb non valido" }, { status: 400 });
      }

      return NextResponse.json(data);
    }

    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const step = typeof body.step === "string" ? (body.step as OnboardingStep) : undefined;
    if (!step) {
      return NextResponse.json({ error: "step obbligatorio" }, { status: 400 });
    }

    const payload = body.data && typeof body.data === "object" ? body.data : body;
    const result = await processOnboardingStep(session.userId, step, payload as Record<string, unknown>);
    const progress = await getOnboardingProgress(session.userId);

    return NextResponse.json({ result, progress });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: getOnboardingErrorStatus(error) }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const result = await processOnboardingStep(
      session.userId,
      "review_launch",
      (body ?? {}) as Record<string, unknown>
    );
    const progress = await getOnboardingProgress(session.userId);

    return NextResponse.json({ result, progress, complete: progress.isComplete });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: getOnboardingErrorStatus(error) }
    );
  }
}
