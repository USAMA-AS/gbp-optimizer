import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { listAccounts, listLocations } from "@/services/google/google-integration.service";
import type { GbpAccount, GbpLocation } from "@/services/google/google-integration.service";
import { logger } from "@/lib/logger";
import { Errors } from "@/lib/errors";

export interface SyncAccountsResult {
  accountsAdded: number;
  accountsUpdated: number;
}

export async function syncAccountsFromGoogle(connectionId: string, userId: string): Promise<SyncAccountsResult> {
  const conn = await prisma.googleConnection.findFirst({
    where: { id: connectionId, userId },
  });
  if (!conn) throw Errors.NotFound("Connection");
  if (conn.status !== "active") throw Errors.BadRequest("Connection is not active.");

  const gbpAccounts = await listAccounts(connectionId);
  let accountsAdded = 0;
  let accountsUpdated = 0;

  for (const acc of gbpAccounts) {
    const externalAccountId = acc.name.replace(/^accounts\//, "");
    if (!externalAccountId) continue;

    const accountName = acc.accountName ?? acc.name;

    const existing = await prisma.businessAccount.findUnique({
      where: {
        googleConnectionId_externalAccountId: {
          googleConnectionId: connectionId,
          externalAccountId,
        },
      },
    });

    if (existing) {
      await prisma.businessAccount.update({
        where: { id: existing.id },
        data: { accountName },
      });
      accountsUpdated++;
    } else {
      await prisma.businessAccount.create({
        data: {
          googleConnectionId: connectionId,
          externalAccountId,
          accountName,
          accountType: acc.type === "PERSONAL" ? "person" : "organization",
        },
      });
      accountsAdded++;
    }
  }

  logger.info("Synced accounts from Google", {
    connectionId,
    accountsAdded,
    accountsUpdated,
    total: gbpAccounts.length,
  });

  return { accountsAdded, accountsUpdated };
}

export interface SyncLocationsResult {
  locationsAdded: number;
  locationsUpdated: number;
  errors: { locationId: string; error: string }[];
}

export async function syncLocationsFromGoogle(
  connectionId: string,
  userId: string,
  accountIds?: string[]
): Promise<SyncLocationsResult> {
  const conn = await prisma.googleConnection.findFirst({
    where: { id: connectionId, userId },
  });
  if (!conn) throw Errors.NotFound("Connection");
  if (conn.status !== "active") throw Errors.BadRequest("Connection is not active.");

  const accounts = await prisma.businessAccount.findMany({
    where: {
      googleConnectionId: connectionId,
      ...(accountIds?.length ? { id: { in: accountIds } } : {}),
    },
  });

  const errors: { locationId: string; error: string }[] = [];
  let locationsAdded = 0;
  let locationsUpdated = 0;

  for (const account of accounts) {
    const accountName = `accounts/${account.externalAccountId}`;
    let gbpLocations: GbpLocation[];

    try {
      gbpLocations = await listLocations(connectionId, accountName);
    } catch (e) {
      logger.error("Failed to fetch locations for account", {
        accountId: account.id,
        error: String(e),
      });
      errors.push({
        locationId: account.id,
        error: e instanceof Error ? e.message : String(e),
      });
      continue;
    }

    for (const loc of gbpLocations) {
      const externalLocationId = loc.name.replace(/^.*\/locations\//, "");
      if (!externalLocationId) continue;

      const locationName = loc.title ?? loc.name;
      const addressJson: Prisma.InputJsonValue | undefined = loc.storefrontAddress
        ? (loc.storefrontAddress as object)
        : undefined;

      const existing = await prisma.location.findUnique({
        where: {
          businessAccountId_externalLocationId: {
            businessAccountId: account.id,
            externalLocationId,
          },
        },
      });

      try {
        if (existing) {
          await prisma.location.update({
            where: { id: existing.id },
            data: {
              locationName,
              storeCode: loc.storeCode ?? null,
              addressJson,
              lastSyncedAt: new Date(),
              syncStatus: "success",
              syncError: null,
            },
          });
          locationsUpdated++;
        } else {
          await prisma.location.create({
            data: {
              businessAccountId: account.id,
              externalLocationId,
              locationName,
              storeCode: loc.storeCode ?? null,
              addressJson,
              lastSyncedAt: new Date(),
              syncStatus: "success",
              syncError: null,
            },
          });
          locationsAdded++;
        }
      } catch (e) {
        errors.push({
          locationId: loc.name,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
  }

  logger.info("Synced locations from Google", {
    connectionId,
    locationsAdded,
    locationsUpdated,
    errorCount: errors.length,
  });

  return { locationsAdded, locationsUpdated, errors };
}

export async function syncSingleLocation(
  locationId: string,
  userId: string
): Promise<SyncLocationsResult> {
  const location = await prisma.location.findUnique({
    where: { id: locationId },
    include: { businessAccount: { include: { googleConnection: true } } },
  });
  if (!location) throw Errors.NotFound("Location");
  if (location.businessAccount.googleConnection.userId !== userId) {
    throw Errors.Forbidden("You do not have access to this location.");
  }

  const connectionId = location.businessAccount.googleConnectionId;
  return syncLocationsFromGoogle(connectionId, userId, [location.businessAccountId]);
}
