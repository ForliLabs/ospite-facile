import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function toJsonString(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value ?? []);
}

async function getCleaningAccessFilter() {
  const session = await getSession();
  if (!session) {
    return { session: null, where: null };
  }

  const where =
    session.role === "cleaner"
      ? { cleaner: { userId: session.userId } }
      : { property: { userId: session.userId } };

  return { session, where };
}

export async function GET() {
  try {
    const { session, where } = await getCleaningAccessFilter();
    if (!session || !where) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const tasks = await prisma.cleaningTask.findMany({
      where,
      include: {
        property: true,
        cleaner: {
          include: { user: true },
        },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    });

    return Response.json(tasks);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { session, where } = await getCleaningAccessFilter();
    if (!session || !where) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { taskId, status, photos, gpsArrival, checklist } = await request.json();

    if (!taskId) {
      return Response.json({ error: "taskId è obbligatorio" }, { status: 400 });
    }

    const task = await prisma.cleaningTask.findFirst({
      where: { id: taskId, ...where },
      include: {
        property: true,
        cleaner: {
          include: { user: true },
        },
      },
    });
    if (!task) {
      return Response.json({ error: "Task non trovato o non autorizzato" }, { status: 404 });
    }

    const nextStatus = typeof status === "string" ? status : task.status;

    const updatedTask = await prisma.cleaningTask.update({
      where: { id: taskId },
      data: {
        status: nextStatus,
        ...(checklist !== undefined ? { checklist: toJsonString(checklist) } : {}),
        ...(photos !== undefined ? { photos: toJsonString(photos) } : {}),
        ...(gpsArrival !== undefined
          ? {
              gpsArrival:
                typeof gpsArrival === "string" ? gpsArrival : JSON.stringify(gpsArrival ?? null),
            }
          : {}),
        ...(nextStatus === "in_progress" && !task.startedAt ? { startedAt: new Date() } : {}),
        ...(nextStatus === "completed" ? { completedAt: new Date() } : {}),
      },
      include: {
        property: true,
        cleaner: {
          include: { user: true },
        },
      },
    });

    return Response.json(updatedTask);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
