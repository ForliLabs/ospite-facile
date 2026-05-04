import { jobEngine } from "@/lib/job-engine";

export async function GET() {
  try {
    const [stats, queue, history] = await Promise.all([
      jobEngine.getStats(),
      jobEngine.getQueue(),
      jobEngine.getHistory(30),
    ]);
    const schedules = jobEngine.getSchedules();

    return Response.json({ stats, queue, history, schedules });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, type, payload, priority, scheduledFor } = await request.json();

    if (action === 'enqueue') {
      if (!type) {
        return Response.json({ error: "type è obbligatorio" }, { status: 400 });
      }
      const job = await jobEngine.enqueue(type, payload ?? {}, {
        priority,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
      });
      return Response.json(job);
    }

    if (action === 'start') {
      jobEngine.start();
      return Response.json({ message: "Job engine avviato", stats: await jobEngine.getStats() });
    }

    if (action === 'stop') {
      jobEngine.stop();
      return Response.json({ message: "Job engine fermato", stats: await jobEngine.getStats() });
    }

    if (action === 'process_next') {
      const result = await jobEngine.processNext();
      return Response.json({ processed: result });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
