-- Invitations to the app itself. They grant no access to any article or collection.
CREATE TABLE "FriendInvitation" (
    "id" TEXT NOT NULL,
    "inviterId" TEXT NOT NULL,
    "inviteeEmail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FriendInvitation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "FriendInvitation_inviterId_fkey" FOREIGN KEY ("inviterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "FriendInvitation_inviterId_inviteeEmail_key" ON "FriendInvitation"("inviterId", "inviteeEmail");
