CREATE TYPE "MailFolder" AS ENUM ('inbox', 'snoozed', 'sent', 'drafts', 'archive', 'trash');

CREATE UNIQUE INDEX "spaces_owner_id_id_key" ON "spaces"("owner_id", "id");

CREATE TABLE "emails" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "folder" "MailFolder" NOT NULL,
    "previous_folder" "MailFolder",
    "space_id" UUID,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "needs_reply" BOOLEAN NOT NULL DEFAULT false,
    "sender_name" TEXT NOT NULL,
    "sender_email" TEXT NOT NULL,
    "sender_initials" TEXT NOT NULL,
    "sender_avatar_url" TEXT,
    "sender_avatar_theme" "SpaceColor" NOT NULL DEFAULT 'purple',
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "preview" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "body" TEXT[] NOT NULL,
    "quick_replies" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "in_reply_to_id" UUID,
    CONSTRAINT "emails_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "emails_owner_id_created_at_id_idx" ON "emails"("owner_id", "created_at", "id");
CREATE INDEX "emails_owner_id_space_id_idx" ON "emails"("owner_id", "space_id");

ALTER TABLE "emails" ADD CONSTRAINT "emails_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "emails" ADD CONSTRAINT "emails_owner_id_space_id_fkey" FOREIGN KEY ("owner_id", "space_id") REFERENCES "spaces"("owner_id", "id") ON DELETE NO ACTION ON UPDATE CASCADE;
