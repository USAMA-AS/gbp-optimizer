/**
 * Loads location data in the format expected by recommendation rules.
 */

import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import type { LocationAnalysisInput } from "./types";

export async function loadLocationAnalysisInput(
  locationId: string,
  userId: string
): Promise<LocationAnalysisInput | null> {
  const location = await prisma.location.findFirst({
    where: {
      id: locationId,
      businessAccount: { googleConnection: { userId } },
    },
    select: {
      id: true,
      locationName: true,
      primaryPhone: true,
      websiteUrl: true,
      addressJson: true,
      hoursJson: true,
      categories: {
        select: { id: true, categoryName: true, isPrimary: true },
      },
      services: {
        select: { id: true, serviceName: true, status: true },
      },
      businessDescription: {
        select: { currentText: true },
      },
      posts: {
        select: { id: true, publishStatus: true, publishedAt: true },
      },
      reviews: {
        select: { id: true, responseStatus: true },
      },
      photoAssets: {
        select: { id: true },
      },
      attributes: {
        select: { id: true, attributeName: true, attributeValue: true },
      },
    },
  });

  if (!location) return null;

  return {
    locationId: location.id,
    locationName: location.locationName,
    categories: location.categories,
    services: location.services,
    businessDescription: location.businessDescription,
    posts: location.posts,
    reviews: location.reviews,
    photoAssets: location.photoAssets,
    attributes: location.attributes,
    primaryPhone: location.primaryPhone,
    websiteUrl: location.websiteUrl,
    addressJson: location.addressJson,
    hoursJson: location.hoursJson,
  };
}

export async function requireLocationForUser(
  locationId: string,
  userId: string
): Promise<void> {
  const loc = await prisma.location.findFirst({
    where: {
      id: locationId,
      businessAccount: { googleConnection: { userId } },
    },
  });
  if (!loc) throw Errors.NotFound("Location");
}
