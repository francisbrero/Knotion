-- Existing links stay in Saved and existing comments keep their DOM anchors.
ALTER TABLE "Link"
    ADD COLUMN "author" TEXT,
    ADD COLUMN "imageUrl" TEXT,
    ADD COLUMN "archivedAt" TIMESTAMP(3);

ALTER TABLE "Comment" ADD COLUMN "quote" TEXT;
