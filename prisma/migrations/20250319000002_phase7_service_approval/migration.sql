-- Add publishStatus and approval fields to services
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "publish_status" "PublishStatus";
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "approved_by_user_id" UUID REFERENCES "users"("id") ON DELETE SET NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "approved_at" TIMESTAMPTZ;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "rejected_by_user_id" UUID REFERENCES "users"("id") ON DELETE SET NULL;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "rejected_at" TIMESTAMPTZ;
ALTER TABLE "services" ADD COLUMN IF NOT EXISTS "rejection_notes" TEXT;

CREATE INDEX IF NOT EXISTS "services_location_id_publish_status_idx" ON "services"("location_id", "publish_status");
