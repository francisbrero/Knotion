CREATE TABLE "InvitationEmailLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "InvitationEmailLimit_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "InvitationEmailLimit_expiresAt_idx" ON "InvitationEmailLimit"("expiresAt");
