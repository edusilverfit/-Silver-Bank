-- The initial database baseline predates some deployed environments.
-- Keep this migration safe when the virtual-card schema is already present.
DO $$
BEGIN
    CREATE TYPE "VirtualCardStatus" AS ENUM ('ACTIVE', 'BLOCKED');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    CREATE TYPE "VirtualCardModality" AS ENUM ('DEBIT', 'CREDIT', 'PREPAID');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    CREATE TYPE "VirtualCardTier" AS ENUM ('CLASSIC', 'GOLD', 'PLATINUM', 'BLACK', 'DIAMOND');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "VirtualCard" (
    "id" TEXT NOT NULL,
    "lastFour" TEXT NOT NULL,
    "holderName" TEXT NOT NULL,
    "expiryMonth" INTEGER NOT NULL,
    "expiryYear" INTEGER NOT NULL,
    "status" "VirtualCardStatus" NOT NULL DEFAULT 'ACTIVE',
    "modality" "VirtualCardModality" NOT NULL DEFAULT 'DEBIT',
    "tier" "VirtualCardTier" NOT NULL DEFAULT 'CLASSIC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    CONSTRAINT "VirtualCard_pkey" PRIMARY KEY ("id")
);

-- CREATE TABLE IF NOT EXISTS does not add columns to a table that already exists.
-- Older deployments may have the original virtual-card table without these fields.
ALTER TABLE "VirtualCard"
    ADD COLUMN IF NOT EXISTS "modality" "VirtualCardModality" NOT NULL DEFAULT 'DEBIT',
    ADD COLUMN IF NOT EXISTS "tier" "VirtualCardTier" NOT NULL DEFAULT 'CLASSIC';

CREATE UNIQUE INDEX IF NOT EXISTS "VirtualCard_userId_modality_key"
ON "VirtualCard"("userId", "modality");

-- Replace the legacy one-card-per-user constraint with the modality-aware constraint.
DROP INDEX IF EXISTS "VirtualCard_userId_key";

CREATE INDEX IF NOT EXISTS "VirtualCard_userId_idx"
ON "VirtualCard"("userId");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'VirtualCard_userId_fkey'
          AND conrelid = '"VirtualCard"'::regclass
    ) THEN
        ALTER TABLE "VirtualCard"
        ADD CONSTRAINT "VirtualCard_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
