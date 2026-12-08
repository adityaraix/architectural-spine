-- Reading a person's map links filters by owner first; without this it scanned every link in the table.
CREATE INDEX IF NOT EXISTS "concept_links_user_idx" ON "concept_links"("user_id");
