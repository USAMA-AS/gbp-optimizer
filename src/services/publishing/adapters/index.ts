/**
 * Publish adapter registry.
 * Maps recommendation/entity types to publish handlers.
 */

import type { PublishAdapter } from "../types";
import { publishBusinessDescription } from "./business-description.adapter";
import {
  publishServicePlaceholder,
  publishPostPlaceholder,
  publishReviewResponsePlaceholder,
  publishAttributePlaceholder,
  publishCategoryPlaceholder,
  publishMediaPlaceholder,
  publishCoreInfoPlaceholder,
} from "./placeholder.adapter";

const ADAPTERS: Record<string, PublishAdapter> = {
  business_description: publishBusinessDescription,
  description: publishBusinessDescription,
  service: publishServicePlaceholder,
  post: publishPostPlaceholder,
  review_response: publishReviewResponsePlaceholder,
  attribute: publishAttributePlaceholder,
  category: publishCategoryPlaceholder,
  media: publishMediaPlaceholder,
  core_info: publishCoreInfoPlaceholder,
};

export function getPublishAdapter(targetEntityType: string): PublishAdapter | null {
  return ADAPTERS[targetEntityType] ?? null;
}
