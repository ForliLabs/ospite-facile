import { getSession } from "@/lib/auth";
import {
  getNextStep,
  getOnboardingErrorStatus,
  getOnboardingProgress,
  importFromAirbnbUrl,
  isOnboardingComplete,
  ONBOARDING_STEPS,
  processOnboardingStep,
  ROMAGNA_DEFAULTS,
  saveOnboardingDraft,
  type OnboardingStep,
} from "@/lib/onboarding";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function parseStep(value: unknown): OnboardingStep | undefined {
  return typeof value === "string" && ONBOARDING_STEPS.some((step) => step.id === value)
    ? (value as OnboardingStep)
    : undefined;
}

function parseSkippedSteps(value: unknown): OnboardingStep[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .map((entry) => parseStep(entry))
    .filter((entry): entry is OnboardingStep => Boolean(entry));
}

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
    const body = await request.json().catch(() => ({}));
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

    const step = parseStep(body.step);
    if (!step) {
      return NextResponse.json({ error: "step obbligatorio" }, { status: 400 });
    }

    const payload = body.data && typeof body.data === "object" ? body.data : body;
    const skippedSteps = parseSkippedSteps(body.skippedSteps);
    const resumeStep = parseStep(body.resumeStep);

    if (action === "save_draft") {
      await saveOnboardingDraft(session.userId, step, payload as Record<string, unknown>, {
        currentStep: resumeStep ?? step,
        skippedSteps,
      });
      const progress = await getOnboardingProgress(session.userId);
      return NextResponse.json({ progress, saved: true });
    }

    if (action === "skip_step") {
      const nextStep = resumeStep ?? getNextStep(step) ?? step;
      const nextSkippedSteps = Array.from(new Set([...(skippedSteps ?? []), step]));
      await saveOnboardingDraft(session.userId, step, payload as Record<string, unknown>, {
        currentStep: nextStep,
        skippedSteps: nextSkippedSteps,
      });
      const progress = await getOnboardingProgress(session.userId);
      return NextResponse.json({ progress, skipped: true });
    }

    const result = await processOnboardingStep(session.userId, step, payload as Record<string, unknown>);
    const nextStep = resumeStep ?? getNextStep(step) ?? step;
    await saveOnboardingDraft(session.userId, step, payload as Record<string, unknown>, {
      currentStep: nextStep,
      skippedSteps: skippedSteps?.filter((skippedStep) => skippedStep !== step),
    });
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
