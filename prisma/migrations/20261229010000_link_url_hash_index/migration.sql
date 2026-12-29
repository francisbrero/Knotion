-- DropIndex
DROP INDEX "Link_url_idx";

-- CreateIndex
CREATE INDEX "Link_url_idx" ON "Link" USING HASH ("url");

