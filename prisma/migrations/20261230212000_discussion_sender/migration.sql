-- Existing comment and reply notifications still use the comment author.
ALTER TABLE "Notification" ADD COLUMN "senderId" TEXT;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_senderId_fkey"
    FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Notification_senderId_idx" ON "Notification"("senderId");
