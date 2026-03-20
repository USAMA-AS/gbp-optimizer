import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";

export async function getLocation(id: string) {
  return prisma.location.findUnique({
    where: { id },
    include: { businessAccount: { include: { googleConnection: true } } },
  });
}

export async function listLocationsForUser(
  userId: string,
  options?: { accountId?: string }
) {
  const connections = await prisma.googleConnection.findMany({
    where: { userId, status: "active" },
    select: { id: true },
  });
  const connectionIds = connections.map((c) => c.id);

  return prisma.location.findMany({
    where: {
      businessAccount: {
        googleConnectionId: { in: connectionIds },
        ...(options?.accountId ? { id: options.accountId } : {}),
      },
    },
    include: {
      businessAccount: {
        select: { id: true, accountName: true, googleConnection: { select: { googleAccountEmail: true } } },
      },
    },
    orderBy: [{ businessAccount: { accountName: "asc" } }, { locationName: "asc" }],
  });
}
