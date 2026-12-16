CREATE TYPE "VirtualCardStatus" AS ENUM ('ACTIVE', 'BLOCKED');
CREATE TYPE "VirtualCardModality" AS ENUM ('DEBIT', 'CREDIT', 'PREPAID');
CREATE TYPE "VirtualCardTier" AS ENUM ('CLASSIC', 'GOLD', 'PLATINUM', 'BLACK', 'DIAMOND');

CREATE TABLE "VirtualCard" (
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

CREATE UNIQUE INDEX "VirtualCard_userId_modality_key"
ON "VirtualCard"("userId", "modality");

CREATE INDEX "VirtualCard_userId_idx"
ON "VirtualCard"("userId");

ALTER TABLE "VirtualCard"
ADD CONSTRAINT "VirtualCard_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
