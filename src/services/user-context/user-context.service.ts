/**
 * User location context: persisted selected account and location.
 * Used for dashboard and navigation context.
 */

import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";

export interface UserContext {
  selectedAccountId: string | null;
  selectedLocationId: string | null;
  selectedAccount?: { id: string; accountName: string } | null;
  selectedLocation?: { id: string; locationName: string } | null;
}

export async function getUserContext(userId: string): Promise<UserContext> {
  const ctx = await prisma.userLocationContext.findUnique({
    where: { userId },
    include: {
      selectedAccount: { select: { id: true, accountName: true } },
      selectedLocation: { select: { id: true, locationName: true } },
    },
  });

  if (!ctx) {
    return {
      selectedAccountId: null,
      selectedLocationId: null,
      selectedAccount: null,
      selectedLocation: null,
    };
  }

  return {
    selectedAccountId: ctx.selectedAccountId,
    selectedLocationId: ctx.selectedLocationId,
    selectedAccount: ctx.selectedAccount ?? null,
    selectedLocation: ctx.selectedLocation ?? null,
  };
}

export async function setUserContext(
  userId: string,
  data: { selectedAccountId?: string | null; selectedLocationId?: string | null }
): Promise<UserContext> {
  await verifyUserHasAccess(userId, data.selectedAccountId, data.selectedLocationId);

  const ctx = await prisma.userLocationContext.upsert({
    where: { userId },
    update: {
      ...(data.selectedAccountId !== undefined && { selectedAccountId: data.selectedAccountId }),
      ...(data.selectedLocationId !== undefined && { selectedLocationId: data.selectedLocationId }),
    },
    create: {
      userId,
      selectedAccountId: data.selectedAccountId ?? null,
      selectedLocationId: data.selectedLocationId ?? null,
    },
    include: {
      selectedAccount: { select: { id: true, accountName: true } },
      selectedLocation: { select: { id: true, locationName: true } },
    },
  });

  return {
    selectedAccountId: ctx.selectedAccountId,
    selectedLocationId: ctx.selectedLocationId,
    selectedAccount: ctx.selectedAccount ?? null,
    selectedLocation: ctx.selectedLocation ?? null,
  };
}

async function verifyUserHasAccess(
  userId: string,
  accountId?: string | null,
  locationId?: string | null
): Promise<void> {
  const connectionIds = await prisma.googleConnection
    .findMany({ where: { userId, status: "active" }, select: { id: true } })
    .then((r) => r.map((c) => c.id));

  if (accountId) {
    const account = await prisma.businessAccount.findFirst({
      where: {
        id: accountId,
        googleConnectionId: { in: connectionIds },
      },
    });
    if (!account) throw Errors.Forbidden("You do not have access to this account.");
  }

  if (locationId) {
    const location = await prisma.location.findFirst({
      where: {
        id: locationId,
        businessAccount: { googleConnectionId: { in: connectionIds } },
      },
    });
    if (!location) throw Errors.Forbidden("You do not have access to this location.");
  }
}
