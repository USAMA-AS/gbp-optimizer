-- AlterEnum ApprovalDecision
ALTER TYPE "ApprovalDecision" ADD VALUE IF NOT EXISTS 'request_changes';

-- AlterEnum ChangelogActionType
ALTER TYPE "ChangelogActionType" ADD VALUE IF NOT EXISTS 'submitted';
ALTER TYPE "ChangelogActionType" ADD VALUE IF NOT EXISTS 'approved';
ALTER TYPE "ChangelogActionType" ADD VALUE IF NOT EXISTS 'rejected';
ALTER TYPE "ChangelogActionType" ADD VALUE IF NOT EXISTS 'request_changes';

-- AlterEnum ChangelogEntityType
ALTER TYPE "ChangelogEntityType" ADD VALUE IF NOT EXISTS 'recommendation';

-- Add prior_status and new_status to approvals
ALTER TABLE "approvals" ADD COLUMN IF NOT EXISTS "prior_status" VARCHAR(50);
ALTER TABLE "approvals" ADD COLUMN IF NOT EXISTS "new_status" VARCHAR(50);

-- Add original_proposed_value_json to recommendations
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "original_proposed_value_json" JSONB;
