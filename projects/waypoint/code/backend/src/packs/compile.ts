import type { MapNode } from '../ai/tasks/starter-map';
import type { DomainPack } from './types';

/**
 * Turns the chosen modules of a pack into the same node shape an AI proposal
 * uses, so templates go through the identical review, clean and apply flow.
 * Each module becomes an area; its items are filed under it. `buildsOn`
 * titles are resolved across all chosen modules, and a prerequisite living in
 * a module that was not chosen is left out, unless `resolveExternal` can map
 * its title to a concept the user already has (it returns that concept's alias).
 */
export function compilePack(pack: DomainPack, moduleKeys: string[], resolveExternal?: (title: string) => string | undefined): MapNode[] {
  const chosen = pack.modules.filter((m) => moduleKeys.includes(m.key));
  const refByTitle = new Map<string, string>();
  let counter = 0;
  for (const module of chosen) for (const [title] of module.items) refByTitle.set(title.toLowerCase(), `n${(counter += 1)}`);

  const nodes: MapNode[] = [];
  chosen.forEach((module, index) => {
    const areaRef = `a${index + 1}`;
    nodes.push({ ref: areaRef, title: module.name, kind: 'area', summary: module.description, parentRef: null, buildsOn: [], alreadyKnown: false, module: module.key });
    for (const [title, kind, summary, buildsOn = []] of module.items) {
      nodes.push({
        ref: refByTitle.get(title.toLowerCase())!,
        title,
        kind,
        summary,
        parentRef: areaRef,
        buildsOn: buildsOn.map((t) => refByTitle.get(t.toLowerCase()) ?? resolveExternal?.(t)).filter((r): r is string => Boolean(r)),
        alreadyKnown: false,
        module: module.key,
      });
    }
  });
  return nodes;
}
