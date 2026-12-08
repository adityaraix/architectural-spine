/**
 * A domain pack: starter vocabulary for one kind of learning. Packs are data,
 * not code paths. The core engine never branches on a pack; a pack only
 * supplies starter concepts (through the same review flow as AI proposals),
 * suggestions for what to call creations, and hints for AI prompts.
 * See IMPLEMENTATION_PLAN.md §12.
 */

export type ItemKind = 'concept' | 'skill' | 'technique' | 'tool';

/** [title, kind, one-sentence summary, titles of items it builds on (in any module)] */
export type PackItem = [title: string, kind: ItemKind, summary: string, buildsOn?: string[]];

export interface PackModule {
  key: string;
  /** Becomes the area the module's items are filed under. */
  name: string;
  description: string;
  items: PackItem[];
}

export interface PackSessionField {
  key: string;
  label: string;
  type: 'number' | 'text';
}

export interface DomainPack {
  key: string;
  name: string;
  /** One emoji shown on the topic card. */
  description: string;
  /** What people in this domain call the things they make. Suggestions only; creation kinds stay free text. */
  creationKinds: string[];
  /** Optional extra stats worth tracking in this domain. Left empty unless a stat is genuinely meaningful. */
  sessionFields: PackSessionField[];
  modules: PackModule[];
  /** Appended to AI prompts for spaces in this domain. */
  promptHints: string;
  /**
   * Which practice tools to offer in this domain (see the Tools page). The practice timer suits every
   * domain and is always offered; the rest are for domains where they make sense.
   */
  tools?: Array<'timer' | 'metronome' | 'fretboard' | 'chords'>;
  /** Questions worth asking yourself in this domain, shown when you write a reflection. */
  reflectionPrompts?: string[];
}
