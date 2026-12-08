'use client';

import { createContext, useContext } from 'react';
import type { ConceptRef } from '@/lib/wikilinks';

/** The topics a block's labels may point at, so a step named after a topic becomes a link to it. */
const BlockContext = createContext<ConceptRef[]>([]);

export const BlockProvider = BlockContext.Provider;
export const useBlockConcepts = () => useContext(BlockContext);
