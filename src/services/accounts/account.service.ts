import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";

export async function listAccountsForUser(
  userId: string,
  options?: { connectionId?: string }
) {
  const connections = await prisma.googleConnection.findMany({
    where: { userId, status: "active" },
    select: { id: true },
  });
  const connectionIds = connections.map((c) => c.id);
  return prisma.businessAccount.findMany({
    where: {
      googleConnectionId: {
        in: options?.connectionId
          ? connections.some((c) => c.id === options.connectionId)
            ? [options.connectionId]
            : []
          : connectionIds,
      },
    },
    include: {
      googleConnection: { select: { id: true, googleAccountEmail: true } },
      locations: { select: { id: true, locationName: true, lastSyncedAt: true, syncStatus: true } },
    },
  });
}

export async function getAccount(accountId: string, userId: string) {
  const account = await prisma.businessAccount.findFirst({
    where: {
      id: accountId,
      googleConnection: { userId },
    },
    include: {
      googleConnection: { select: { googleAccountEmail: true } },
      locations: true,
    },
  });
  if (!account) throw Errors.NotFound("Account");
  return account;
}
