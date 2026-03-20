/**
 * Repository for google_connections table.
 * Handles persistence only; no business logic.
 */

import type { ConnectionStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export const googleConnectionRepository = {
  findByUserId(userId: string) {
    return prisma.googleConnection.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        googleAccountEmail: true,
        status: true,
        scopes: true,
        createdAt: true,
        tokenExpiry: true,
      },
    });
  },

  findByIdAndUserId(connectionId: string, userId: string) {
    return prisma.googleConnection.findFirst({
      where: { id: connectionId, userId },
    });
  },

  create(data: { userId: string; googleAccountEmail: string; scopes: string[]; status: ConnectionStatus }) {
    return prisma.googleConnection.create({ data });
  },

  updateTokens(
    connectionId: string,
    data: {
      accessTokenReference: string | null;
      refreshTokenReference: string | null;
      tokenExpiry: Date | null;
      googleAccountEmail?: string;
      scopes?: string[];
    }
  ) {
    return prisma.googleConnection.update({
      where: { id: connectionId },
      data,
    });
  },

  revoke(connectionId: string) {
    return prisma.googleConnection.update({
      where: { id: connectionId },
      data: {
        status: "revoked",
        accessTokenReference: null,
        refreshTokenReference: null,
        tokenExpiry: null,
      },
    });
  },
};
