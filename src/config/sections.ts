/**
 * The one list of home page sections. The header menu, the progress rail, the hero sketch and the
 * sheet numbers are all derived from it, so they cannot drift apart.
 */
export const sections = [
  { id: "hero", label: "Intro", inMenu: false },
  { id: "work", label: "Work", inMenu: true },
  { id: "capabilities", label: "Capabilities", inMenu: true },
  { id: "experience", label: "Experience", inMenu: true },
  { id: "about", label: "About", inMenu: true },
  { id: "contact", label: "Contact", inMenu: true },
] as const;

export type SectionId = (typeof sections)[number]["id"];

export const sectionIds: readonly SectionId[] = sections.map((s) => s.id);

export const menuSections = sections.filter((s) => s.inMenu);
export const menuSectionIds: readonly SectionId[] = menuSections.map((s) => s.id);

const pad = (n: number) => String(n).padStart(2, "0");

/** Two-digit sheet number of a section, e.g. "02" for work. */
export const sheetOf = (id: SectionId) => pad(sectionIds.indexOf(id) + 1);
export const SHEET_TOTAL = pad(sections.length);
