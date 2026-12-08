export interface NavItem {
  id: string;
  label: string;
  href: string;
}

export const navigation: NavItem[] = [
  { id: "work", label: "WORK", href: "#work" },
  { id: "capabilities", label: "CAPABILITIES", href: "#capabilities" },
  { id: "experience", label: "EXPERIENCE", href: "#experience" },
  { id: "about", label: "ABOUT", href: "#about" },
  { id: "contact", label: "CONTACT", href: "#contact" },
];

/** Sections represented as nodes on the architectural line. */
export const spineSections = ["hero", "work", "capabilities", "experience", "contact"] as const;

/** Sheet numbers used in section labels and the hero title block. */
export const SHEETS = {
  hero: "01",
  work: "02",
  capabilities: "03",
  experience: "04",
  about: "05",
  contact: "06",
} as const;
export const SHEET_TOTAL = "06";
