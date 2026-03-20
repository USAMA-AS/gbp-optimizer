import { prisma } from "@/lib/db";

export async function getLatestAudit(locationId: string) {
  return prisma.auditScore.findFirst({
    where: { locationId },
    orderBy: { auditDate: "desc" },
  });
}
