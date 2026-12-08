import type { ConceptLinkType, PrismaClient } from '@prisma/client';

/** All the graph checks need is the links table, so they work on the normal client and inside a transaction. */
type Database = Pick<PrismaClient, 'conceptLink'>;

/**
 * Depth-first search over edges of `type`, following the from -> to
 * direction, starting at `startId`. Returns true if `targetId` is reachable.
 *
 * At personal scale (hundreds to a few thousand concepts) this plain
 * iterative traversal is fast enough that a graph database buys nothing --
 * see IMPLEMENTATION_PLAN.md §13.2.
 */
export async function isReachable(
  db: Database,
  userId: string,
  type: ConceptLinkType,
  startId: string,
  targetId: string,
): Promise<boolean> {
  const visited = new Set<string>();
  const stack = [startId];

  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined) break;
    if (current === targetId) return true;
    if (visited.has(current)) continue;
    visited.add(current);

    const edges = await db.conceptLink.findMany({
      where: { userId, type, fromConceptId: current },
      select: { toConceptId: true },
    });

    for (const edge of edges) {
      if (!visited.has(edge.toConceptId)) stack.push(edge.toConceptId);
    }
  }

  return false;
}

/**
 * For a directed link type (builds_on/part_of), inserting `from -> to` would
 * create a cycle exactly when `to` can already reach `from` through existing
 * edges of the same type.
 */
export async function wouldCreateCycle(
  db: Database,
  userId: string,
  type: ConceptLinkType,
  fromConceptId: string,
  toConceptId: string,
): Promise<boolean> {
  if (fromConceptId === toConceptId) return true;
  return isReachable(db, userId, type, toConceptId, fromConceptId);
}
