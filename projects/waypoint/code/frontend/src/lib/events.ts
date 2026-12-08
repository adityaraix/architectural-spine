// Window CustomEvents let a few independent components (the mobile "More"
// sheet, the global keyboard shortcut handler) open the search palette and
// capture sheet without lifting their open-state into shared context --
// there's only ever one listener per event, so a context/store would be
// pure overhead at this scale.
export const OPEN_SEARCH_EVENT = 'learnstuff:open-search';
export const OPEN_CAPTURE_EVENT = 'learnstuff:open-capture';
export const OPEN_ASK_EVENT = 'learnstuff:open-ask';

export function openSearchPalette() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

export function openCaptureSheet() {
  window.dispatchEvent(new Event(OPEN_CAPTURE_EVENT));
}

/** Opens the Ask panel beside whatever page is showing. An optional question is asked straight away. */
export function openAskPanel(message?: string) {
  window.dispatchEvent(new CustomEvent<{ message?: string }>(OPEN_ASK_EVENT, { detail: { message } }));
}
