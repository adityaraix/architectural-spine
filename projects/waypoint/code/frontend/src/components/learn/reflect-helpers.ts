const DRAFT_KEY = 'waypoint.reflect.draft';

export interface ReflectDraft {
  body: string;
  conceptIds: string[];
}

export function loadReflectDraft(): ReflectDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<ReflectDraft>) : {};
    return {
      body: typeof parsed.body === 'string' ? parsed.body : '',
      conceptIds: Array.isArray(parsed.conceptIds) ? parsed.conceptIds.filter((x): x is string => typeof x === 'string') : [],
    };
  } catch {
    return { body: '', conceptIds: [] };
  }
}

/** Stores the draft; an empty one removes the entry. Storage can be blocked, in which case the draft just lives in the page. */
export function saveReflectDraft(draft: ReflectDraft): void {
  try {
    if (!draft.body.trim() && draft.conceptIds.length === 0) window.localStorage.removeItem(DRAFT_KEY);
    else window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* ignore */
  }
}

export function clearReflectDraft(): void {
  saveReflectDraft({ body: '', conceptIds: [] });
}

/**
 * The text to save: what was written, plus an "About: [[Topic]]" line so the reflection shows under each topic's
 * "Mentioned in". `titles` are the topics' names.
 */
export function buildReflectionBody(body: string, titles: string[]): string {
  const text = body.trim();
  return titles.length ? `${text}\n\nAbout: ${titles.map((t) => `[[${t}]]`).join(', ')}` : text;
}
