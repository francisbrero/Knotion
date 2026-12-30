-- Existing articles keep their original collection access.
CREATE TABLE "LinkInvitation" (
    "id" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "inviteeEmail" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "focusId" TEXT,
    "message" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LinkInvitation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "LinkInvitation_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LinkInvitation_focusId_fkey" FOREIGN KEY ("focusId") REFERENCES "Comment"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LinkInvitation_role_check" CHECK ("role" IN ('VIEW', 'COMMENT'))
);

CREATE UNIQUE INDEX "LinkInvitation_linkId_inviteeEmail_key" ON "LinkInvitation"("linkId", "inviteeEmail");
CREATE INDEX "LinkInvitation_inviteeEmail_acceptedAt_idx" ON "LinkInvitation"("inviteeEmail", "acceptedAt");
CREATE INDEX "LinkInvitation_focusId_idx" ON "LinkInvitation"("focusId");
