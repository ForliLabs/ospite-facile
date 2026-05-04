import { smartLockManager, type LockProvider } from "@/lib/smart-locks";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");
    const propertyId = searchParams.get("propertyId") ?? undefined;

    if (action === "stats") {
      return Response.json(await smartLockManager.getStats());
    }

    if (action === "events") {
      const lockId = searchParams.get("lockId") ?? undefined;
      return Response.json(await smartLockManager.getAccessEvents(lockId));
    }

    if (action === "alerts") {
      return Response.json(smartLockManager.getAlerts(propertyId));
    }

    if (action === "codes") {
      const bookingId = searchParams.get("bookingId") ?? undefined;
      return Response.json(await smartLockManager.getAccessCodes({ bookingId }));
    }

    return Response.json({
      locks: smartLockManager.getLocks(propertyId),
      stats: await smartLockManager.getStats(),
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "add_lock") {
      const { propertyId, provider, externalId, name, location, batteryLevel } = body;
      const lock = smartLockManager.addLock({
        propertyId,
        provider: provider as LockProvider,
        externalId,
        name,
        location,
        batteryLevel: batteryLevel ?? 100,
        lastActivityAt: new Date().toISOString(),
      });
      return Response.json(lock, { status: 201 });
    }

    if (action === "generate_code") {
      const { lockId, bookingId, guestName, checkIn, checkOut } = body;
      const code = await smartLockManager.generateAccessCode(lockId, bookingId, guestName, checkIn, checkOut);
      return Response.json(code, { status: 201 });
    }

    if (action === "activate_code") {
      const success = await smartLockManager.activateAccessCode(body.codeId);
      return Response.json({ success });
    }

    if (action === "deactivate_code") {
      const success = await smartLockManager.deactivateAccessCode(body.codeId);
      return Response.json({ success });
    }

    if (action === "lock") {
      const success = await smartLockManager.lockDoor(body.lockId);
      return Response.json({ success });
    }

    if (action === "unlock") {
      const success = await smartLockManager.unlockDoor(body.lockId);
      return Response.json({ success });
    }

    if (action === "acknowledge_alert") {
      const success = smartLockManager.acknowledgeAlert(body.alertId);
      return Response.json({ success });
    }

    if (action === "check_batteries") {
      const alerts = await smartLockManager.checkBatteryLevels();
      return Response.json({ alerts });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
