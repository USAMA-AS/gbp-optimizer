import type {
  ChangelogActionType,
  ChangelogEntityType,
  PublishStatus,
  RecommendationPriority,
  RecommendationStatus,
  RecommendationType,
  ResponseStatus,
  ServiceStatus,
} from "@prisma/client";

export type DashboardHealthKey =
  | "completeness"
  | "category"
  | "service"
  | "content"
  | "media"
  | "review"
  | "engagement"
  | "attributes";

export interface ProfileHealthCard {
  key: DashboardHealthKey;
  label: string;
  score: number | null;
}

export interface DashboardOverview {
  name: string;
  accountName: string;
  status: string;
  lastSyncedAt: string | null;
  syncStatus: string | null;
  syncError: string | null;
  primaryCategory: string | null;
  connectionStatus: string | null;
  optimizationScore: number | null;
  completionPct: number;
  pendingCount: number;
}

export interface LatestAuditPayload {
  auditDate: string;
  overallScore: number | null;
  completenessScore: number | null;
  categoryScore: number | null;
  serviceScore: number | null;
  contentScore: number | null;
  mediaScore: number | null;
  reviewScore: number | null;
  engagementScore: number | null;
  attributeScore: number | null;
  notes: unknown | null;
}

export interface ServicesSummaryPayload {
  activeCount: number;
  topServices: Array<{
    id: string;
    serviceName: string;
    categoryGroup: string | null;
    status: ServiceStatus;
  }>;
}

export interface ReviewsSummaryPayload {
  totalCount: number;
  pendingCount: number;
  respondedCount: number;
  avgRating: number | null;
  pendingSample: Array<{
    id: string;
    reviewerName: string | null;
    rating: number | null;
    reviewDate: string | null;
    reviewText: string | null;
  }>;
}

export interface PostsSummaryPayload {
  draftOrReviewCount: number;
  publishedCount: number;
  topDrafts: Array<{
    id: string;
    title: string | null;
    publishStatus: PublishStatus | null;
    createdAt: string;
  }>;
}

export interface RecommendationsSummaryPayload {
  pendingCount: number;
  items: Array<{
    id: string;
    title: string;
    recommendationType: RecommendationType;
    priority: RecommendationPriority;
    status: RecommendationStatus;
  }>;
}

export interface ChangelogPreviewPayload {
  items: Array<{
    id: string;
    createdAt: string;
    entityType: ChangelogEntityType;
    actionType: ChangelogActionType;
    recommendationTitle: string | null;
  }>;
}

export interface CoreBusinessInfoPayload {
  primaryPhone: string | null;
  websiteUrl: string | null;
  addressFormatted: string | null;
  descriptionPreview: string | null;
  hasHours: boolean;
  hasAttributes: boolean;
  locationType: string | null;
  categoriesSummary: string | null;
}

export interface PerformanceSnapshotPayload {
  snapshotDate: string;
  calls: number | null;
  websiteClicks: number | null;
  directionRequests: number | null;
  profileViews: number | null;
  photoViews: number | null;
}

export interface RecommendationOutcomeSummary {
  publishedCount: number;
  failedCount: number;
}

export interface DashboardPayload {
  overview: DashboardOverview;
  latestAudit: LatestAuditPayload | null;
  healthCards: ProfileHealthCard[];
  coreBusinessInfo: CoreBusinessInfoPayload;
  servicesSummary: ServicesSummaryPayload;
  reviewsSummary: ReviewsSummaryPayload;
  postsSummary: PostsSummaryPayload;
  recommendationsSummary: RecommendationsSummaryPayload;
  changelogPreview: ChangelogPreviewPayload;
  performanceSnapshot: PerformanceSnapshotPayload | null;
  recommendationOutcomes: RecommendationOutcomeSummary | null;
}

export interface PendingApproval {
  entityType: "recommendation" | "review_draft" | "post";
  entity: Record<string, unknown>;
  review?: Record<string, unknown>;
}
