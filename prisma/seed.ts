import type {
  AccountType,
  ChangelogActionType,
  ChangelogEntityType,
  ConnectionStatus,
  LocationStatus,
  PublishStatus,
  PostType,
  RecommendationPriority,
  RecommendationStatus,
  RecommendationType,
  ResponseStatus,
  ServiceStatus,
  TriggeredBy,
} from "@prisma/client";
import {
  PrismaClient,
  type ChangelogActionType as PrismaChangelogActionType,
  type ChangelogEntityType as PrismaChangelogEntityType,
} from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_EXTERNAL_ACCOUNT_ID = "demo-account-1";
const DEMO_LOCATION_EXTERNAL_ID = "demo-location-1";
const DEMO_LOCATION_NAME = "Demo Location";
const DEMO_ACCOUNT_NAME = "Demo Business Account";
const DEMO_GOOGLE_EMAIL = "demo-google-user@example.com";

async function seedAdminUser() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "changeme";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { id: existing.id, email: existing.email };
  }

  const passwordHash = await hash(password, 12);
  const created = await prisma.user.create({
    data: {
      email,
      name: "Admin",
      role: "admin",
      passwordHash,
    },
  });

  console.log(`Created admin user: ${email}`);
  console.log("Default password: changeme — change this immediately.");

  return { id: created.id, email: created.email };
}

async function seedDemoLocation(userId: string) {
  const existingConnection = await prisma.googleConnection.findFirst({
    where: { userId, googleAccountEmail: DEMO_GOOGLE_EMAIL },
  });

  const connection = existingConnection
    ? existingConnection
    : await prisma.googleConnection.create({
        data: {
          userId,
          googleAccountEmail: DEMO_GOOGLE_EMAIL,
          scopes: ["https://www.googleapis.com/auth/business.manage"],
          status: "active",
        },
      });

  const account = await prisma.businessAccount.findUnique({
    where: {
      googleConnectionId_externalAccountId: {
        googleConnectionId: connection.id,
        externalAccountId: DEMO_EXTERNAL_ACCOUNT_ID,
      },
    },
  });

  const demoAccount = account
    ? account
    : await prisma.businessAccount.create({
        data: {
          googleConnectionId: connection.id,
          externalAccountId: DEMO_EXTERNAL_ACCOUNT_ID,
          accountName: DEMO_ACCOUNT_NAME,
          accountType: "organization",
        },
      });

  const location = await prisma.location.findFirst({
    where: {
      businessAccountId: demoAccount.id,
      externalLocationId: DEMO_LOCATION_EXTERNAL_ID,
    },
  });

  if (location) {
    const servicesCount = await prisma.service.count({
      where: { locationId: location.id },
    });
    if (servicesCount > 0) {
      console.log("Demo location already seeded.");
      return;
    }
  }

  const demoLocation = location
    ? location
    : await prisma.location.create({
        data: {
          businessAccountId: demoAccount.id,
          externalLocationId: DEMO_LOCATION_EXTERNAL_ID,
          locationName: DEMO_LOCATION_NAME,
          status: "active",
          lastSyncedAt: new Date(),
          syncStatus: "success",
        },
      });

  // Profile description
  await prisma.businessDescription.upsert({
    where: { locationId: demoLocation.id },
    update: {
      currentText:
        "We are a local team dedicated to friendly service and fast turnaround.",
      lastSyncedAt: new Date(),
    },
    create: {
      locationId: demoLocation.id,
      currentText:
        "We are a local team dedicated to friendly service and fast turnaround.",
      lastSyncedAt: new Date(),
    },
  });

  // Services
  await prisma.service.createMany({
    data: [
      {
        locationId: demoLocation.id,
        serviceName: "Residential Plumbing",
        categoryGroup: "Plumbing",
        status: "active" as ServiceStatus,
        displayOrder: 1,
        source: "gbp_optimizer",
      },
      {
        locationId: demoLocation.id,
        serviceName: "Drain Cleaning",
        categoryGroup: "Plumbing",
        status: "active" as ServiceStatus,
        displayOrder: 2,
        source: "gbp_optimizer",
      },
      {
        locationId: demoLocation.id,
        serviceName: "Water Heater Repair",
        categoryGroup: "Plumbing",
        status: "active" as ServiceStatus,
        displayOrder: 3,
        source: "gbp_optimizer",
      },
    ],
  });

  // Reviews
  await prisma.review.createMany({
    data: [
      {
        locationId: demoLocation.id,
        reviewerName: "Jordan K.",
        rating: 5,
        reviewText: "Quick response and great work. Highly recommend!",
        responseStatus: "pending" as ResponseStatus,
        reviewDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
      },
      {
        locationId: demoLocation.id,
        reviewerName: "Alex M.",
        rating: 4,
        reviewText: "Solid service and professional communication.",
        responseStatus: "pending" as ResponseStatus,
        reviewDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8),
      },
      {
        locationId: demoLocation.id,
        reviewerName: "Sam R.",
        rating: 3,
        reviewText: "It was okay—would use again.",
        responseStatus: "responded" as ResponseStatus,
        reviewDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18),
        respondedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 16),
        responseText: "Thanks for the feedback!",
      },
    ],
  });

  // Posts
  await prisma.post.createMany({
    data: [
      {
        locationId: demoLocation.id,
        postType: "standard" as PostType,
        title: "Same-Day Plumbing Repairs",
        body: "Need help today? We offer same-day repair appointments.",
        publishStatus: "draft" as PublishStatus,
        source: "gbp_optimizer",
      },
      {
        locationId: demoLocation.id,
        postType: "offer" as PostType,
        title: "20% Off Drain Cleaning (This Week)",
        body: "Book now and save on drain cleaning services.",
        publishStatus: "needs_review" as PublishStatus,
        source: "gbp_optimizer",
      },
      {
        locationId: demoLocation.id,
        postType: "standard" as PostType,
        title: "Meet the Team",
        body: "A quick intro to our plumbing specialists.",
        publishStatus: "published" as PublishStatus,
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5),
        source: "gbp_optimizer",
      },
    ],
  });

  // Recommendations
  const recommendation1 = await prisma.recommendation.create({
    data: {
      locationId: demoLocation.id,
      recommendationType: "service" as RecommendationType,
      priority: "high" as RecommendationPriority,
      title: "Add a clearer service category for drain cleaning",
      summary: "Strengthen your Services section with a more specific drain cleaning category.",
      status: "new" as RecommendationStatus,
    },
  });

  const recommendation2 = await prisma.recommendation.create({
    data: {
      locationId: demoLocation.id,
      recommendationType: "post" as RecommendationType,
      priority: "medium" as RecommendationPriority,
      title: "Draft a new seasonal offer post",
      summary: "Create a post aligned with upcoming seasonal demand.",
      status: "needs_review" as RecommendationStatus,
    },
  });

  // Audit score
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existingAudit = await prisma.auditScore.findFirst({
    where: { locationId: demoLocation.id, auditDate: today },
  });

  if (!existingAudit) {
    await prisma.auditScore.create({
      data: {
        locationId: demoLocation.id,
        auditDate: today,
        overallScore: 78,
        completenessScore: 74,
        categoryScore: 81,
        serviceScore: 76,
        contentScore: 70,
        mediaScore: 60,
        reviewScore: 86,
        engagementScore: 55,
        attributeScore: 72,
        notesJson: {
          generatedBy: "seed",
          assumptions: ["Uses mock counts until Google sync is enabled."],
        },
      },
    });
  }

  // Changelog preview entries
  const changeActionUpdate: ChangelogActionType = "update";
  const entityTypeService: ChangelogEntityType = "service";
  const entityTypePost: ChangelogEntityType = "post";

  await prisma.changeLog.createMany({
    data: [
      {
        locationId: demoLocation.id,
        entityType: entityTypeService,
        actionType: changeActionUpdate,
        recommendationId: recommendation1.id,
        triggeredBy: "recommendation" as TriggeredBy,
        previousValueJson: { from: "Loose category grouping" },
        newValueJson: { to: "Drain Cleaning category" },
      },
      {
        locationId: demoLocation.id,
        entityType: entityTypePost,
        actionType: changeActionUpdate,
        recommendationId: recommendation2.id,
        triggeredBy: "recommendation" as TriggeredBy,
        previousValueJson: { from: "No seasonal offer draft" },
        newValueJson: { to: "Seasonal offer draft in needs_review" },
      },
    ],
  });
}

async function main() {
  const admin = await seedAdminUser();
  await seedDemoLocation(admin.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
