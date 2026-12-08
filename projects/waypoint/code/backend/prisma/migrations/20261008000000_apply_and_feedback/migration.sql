-- Hand-written; additive only.
--
-- "Apply" is its own kind of activity and session: using what you know in something real, as opposed to
-- practising it (doing it again) or creating something new.
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'apply';
ALTER TYPE "SessionKind" ADD VALUE IF NOT EXISTS 'apply';

-- Why someone skipped or dismissed a suggestion. Lightweight feedback the recommendation engine can read.
CREATE TYPE "FeedbackReason" AS ENUM ('too_easy', 'too_hard', 'already_know', 'not_relevant', 'not_interested', 'different_approach', 'other');

ALTER TABLE "activities" ADD COLUMN "feedback_reason" "FeedbackReason";
ALTER TABLE "activities" ADD COLUMN "feedback_note" TEXT;
