import { Prisma } from '@prisma/client';
import { db } from '../../db/client';

export interface SearchResult {
  type: 'concept' | 'note' | 'resource' | 'project' | 'creation';
  id: string;
  title: string;
  snippet: string | null;
  rank: number;
}

const RESULT_LIMIT = 30;
const SNIPPET_LENGTH = 140;

/**
 * One query across all five searchable tables, using the generated tsvector
 * columns from prisma/migrations/20260928000000_search. `Prisma.sql` binds
 * every value as a parameter (not string interpolation), so this is safe
 * against injection despite being raw SQL -- Prisma's query builder has no
 * way to express `@@ websearch_to_tsquery(...)` on its own.
 */
/**
 * Turns what someone types into a tsquery that matches as they type:
 * every word must match, and each matches as a prefix ("vocab" finds
 * "vocabulary"). Words are reduced to letters and digits first, so
 * punctuation and tsquery operators (& | ! : ' ( )) in the input can never
 * be interpreted as query syntax. Returns null when nothing searchable is left.
 */
export function toPrefixQuery(input: string): string | null {
  const words = input.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.slice(0, 8);
  return words && words.length > 0 ? words.map((w) => `${w}:*`).join(' & ') : null;
}

export async function search(userId: string, rawQuery: string, spaceId?: string): Promise<SearchResult[]> {
  const query = toPrefixQuery(rawQuery);
  if (!query) return [];
  const spaceFilter = spaceId ? Prisma.sql`AND space_id = ${spaceId}::uuid` : Prisma.empty;

  return db.$queryRaw<SearchResult[]>(Prisma.sql`
    SELECT * FROM (
      SELECT 'concept'::text AS type, id, title, summary AS snippet,
             ts_rank(search, query) AS rank
      FROM concepts, to_tsquery('english', ${query}) query
      WHERE user_id = ${userId}::uuid ${spaceFilter} AND search @@ query

      UNION ALL

      SELECT 'note'::text AS type, id, title, left(body_md, ${SNIPPET_LENGTH}::int) AS snippet,
             ts_rank(search, query) AS rank
      FROM notes, to_tsquery('english', ${query}) query
      WHERE user_id = ${userId}::uuid ${spaceFilter} AND search @@ query

      UNION ALL

      SELECT 'resource'::text AS type, id, title, summary AS snippet,
             ts_rank(search, query) AS rank
      FROM resources, to_tsquery('english', ${query}) query
      WHERE user_id = ${userId}::uuid ${spaceFilter} AND search @@ query

      UNION ALL

      SELECT 'project'::text AS type, id, title, description AS snippet,
             ts_rank(search, query) AS rank
      FROM projects, to_tsquery('english', ${query}) query
      WHERE user_id = ${userId}::uuid ${spaceFilter} AND search @@ query

      UNION ALL

      SELECT 'creation'::text AS type, id, title, left(description_md, ${SNIPPET_LENGTH}::int) AS snippet,
             ts_rank(search, query) AS rank
      FROM creations, to_tsquery('english', ${query}) query
      WHERE user_id = ${userId}::uuid ${spaceFilter} AND search @@ query
    ) combined
    ORDER BY rank DESC
    LIMIT ${RESULT_LIMIT}
  `);
}
