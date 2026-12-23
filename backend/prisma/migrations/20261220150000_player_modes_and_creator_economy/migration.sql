-- AlterTable User
ALTER TABLE "User" ADD COLUMN "experienceLevel" TEXT NOT NULL DEFAULT 'beginner';

-- AlterTable Work
ALTER TABLE "Work" ADD COLUMN "priceCents" INTEGER,
ADD COLUMN "youtubeUrl" TEXT;

-- Update demo works with affordable individual purchase pricing so single-sale + membership hybrid works out of the box
UPDATE "Work" SET "priceCents" = 499 WHERE "slug" = 'aurora-de-cristal' AND "priceCents" IS NULL;

-- CreateTable CreatorFollow
CREATE TABLE "CreatorFollow" (
    "id" TEXT NOT NULL,
    "followerId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreatorFollow_pkey" PRIMARY KEY ("id")
);

-- CreateTable WorkPurchase
CREATE TABLE "WorkPurchase" (
    "id" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "workId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "creatorShareCents" INTEGER NOT NULL,
    "platformFeeCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "provider" TEXT NOT NULL DEFAULT 'sandbox',
    "status" TEXT NOT NULL DEFAULT 'paid',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable CustomOrder
CREATE TABLE "CustomOrder" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "songTitle" TEXT NOT NULL,
    "instrument" TEXT NOT NULL,
    "targetLevel" TEXT NOT NULL DEFAULT 'beginner',
    "notes" TEXT NOT NULL,
    "budgetCents" INTEGER NOT NULL,
    "creatorShareCents" INTEGER NOT NULL,
    "platformFeeCents" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "deliveredWorkSlug" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CreatorFollow_followerId_creatorId_key" ON "CreatorFollow"("followerId", "creatorId");
CREATE INDEX "CreatorFollow_creatorId_idx" ON "CreatorFollow"("creatorId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkPurchase_buyerId_workId_key" ON "WorkPurchase"("buyerId", "workId");
CREATE INDEX "WorkPurchase_workId_idx" ON "WorkPurchase"("workId");
CREATE INDEX "WorkPurchase_createdAt_idx" ON "WorkPurchase"("createdAt");

-- CreateIndex
CREATE INDEX "CustomOrder_creatorId_status_idx" ON "CustomOrder"("creatorId", "status");
CREATE INDEX "CustomOrder_requesterId_idx" ON "CustomOrder"("requesterId");

-- AddForeignKey
ALTER TABLE "CreatorFollow" ADD CONSTRAINT "CreatorFollow_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CreatorFollow" ADD CONSTRAINT "CreatorFollow_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkPurchase" ADD CONSTRAINT "WorkPurchase_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkPurchase" ADD CONSTRAINT "WorkPurchase_workId_fkey" FOREIGN KEY ("workId") REFERENCES "Work"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomOrder" ADD CONSTRAINT "CustomOrder_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CustomOrder" ADD CONSTRAINT "CustomOrder_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
