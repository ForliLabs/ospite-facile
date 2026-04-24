import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const servicePackage = searchParams.get("servicePackage");

    const profiles = await prisma.coHostProfile.findMany({
      where: { isActive: true },
      orderBy: { rating: "desc" },
    });

    const filtered = servicePackage
      ? profiles.filter((p) => {
          const packages: string[] = JSON.parse(p.servicePackages || "[]");
          return packages.includes(servicePackage);
        })
      : profiles;

    const matches = await prisma.coHostMatch.findMany({
      include: {
        coHostProfile: true,
        ratings: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json({ profiles: filtered, matches });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "create_profile") {
      const profile = await prisma.coHostProfile.create({
        data: {
          userId: data.userId,
          displayName: data.displayName,
          bio: data.bio ?? "",
          phone: data.phone ?? "",
          coverageArea: data.coverageArea ?? "Forlì-Cesena",
          servicePackages: JSON.stringify(data.servicePackages ?? []),
          portfolioSize: data.portfolioSize ?? 0,
          yearsExperience: data.yearsExperience ?? 0,
        },
      });
      return Response.json(profile);
    }

    if (action === "create_match") {
      const match = await prisma.coHostMatch.create({
        data: {
          ownerUserId: data.ownerUserId,
          coHostProfileId: data.coHostProfileId,
          propertyIds: JSON.stringify(data.propertyIds ?? []),
          serviceType: data.serviceType ?? "full_management",
          commissionType: data.commissionType ?? "percent",
          commissionValue: data.commissionValue ?? 20,
          platformFeePercent: data.platformFeePercent ?? 7.5,
          status: "pending",
          notes: data.notes ?? "",
        },
        include: { coHostProfile: true },
      });
      return Response.json(match);
    }

    if (action === "update_match") {
      const match = await prisma.coHostMatch.update({
        where: { id: data.matchId },
        data: { status: data.status },
        include: { coHostProfile: true },
      });
      return Response.json(match);
    }

    if (action === "rate") {
      const rating = await prisma.coHostRating.create({
        data: {
          matchId: data.matchId,
          raterType: data.raterType,
          rating: data.rating,
          comment: data.comment ?? "",
        },
      });
      return Response.json(rating);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
