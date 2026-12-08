import { businessPack } from './business';
import { cookingPack } from './cooking';
import { designPack } from './design';
import { fitnessPack } from './fitness';
import { languagesPack } from './languages';
import { musicPack } from './music';
import { photographyPack } from './photography';
import { programmingPack } from './programming';
import { sciencePack } from './science';
import { writingPack } from './writing';
import type { DomainPack } from './types';

export type { DomainPack, PackModule, PackItem } from './types';

export const PACKS: DomainPack[] = [musicPack, programmingPack, photographyPack, languagesPack, fitnessPack, writingPack, designPack, cookingPack, sciencePack, businessPack];

export const getPack = (key: string): DomainPack | undefined => PACKS.find((p) => p.key === key);

/** A space's `domainKey` is free text ("Music", "my music"): match it to a pack by key or name, loosely. */
export function packForDomain(domainKey: string | null | undefined): DomainPack | undefined {
  const wanted = (domainKey ?? '').trim().toLowerCase();
  if (!wanted) return undefined;
  return PACKS.find((p) => p.key === wanted || p.name.toLowerCase() === wanted);
}
