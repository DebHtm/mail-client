ALTER TABLE "emails"
ADD COLUMN "links" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "scheduled_at" TIMESTAMPTZ(3),
ADD COLUMN "next_attempt_at" TIMESTAMPTZ(3),
ADD COLUMN "schedule_failed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "draft_revision" INTEGER NOT NULL DEFAULT 0,
ADD CONSTRAINT "emails_schedule_state_check" CHECK (
  ("scheduled_at" IS NULL AND "next_attempt_at" IS NULL AND NOT "schedule_failed")
  OR ("scheduled_at" IS NOT NULL AND "folder" = 'sent' AND
    (("next_attempt_at" IS NULL AND "schedule_failed") OR
     ("next_attempt_at" IS NOT NULL AND NOT "schedule_failed")))
);

CREATE INDEX "emails_next_attempt_at_idx" ON "emails"("next_attempt_at");

CREATE TABLE "email_attachments" (
  "id" UUID NOT NULL,
  "email_id" UUID NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "size" INTEGER NOT NULL,
  "position" INTEGER NOT NULL,
  "content" BYTEA NOT NULL,
  CONSTRAINT "email_attachments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "email_attachments_email_id_fkey" FOREIGN KEY ("email_id")
    REFERENCES "emails"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "email_attachments_email_id_idx" ON "email_attachments"("email_id");
