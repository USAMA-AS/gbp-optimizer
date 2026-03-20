-- Phase 10: Add is_active to users for disabled user handling
ALTER TABLE "users" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;
