import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { menuSectionIds, sectionIds, sheetOf, SHEET_TOTAL } from "../src/config/sections";
import { caseStudies } from "../src/data/caseStudies";
import { projects } from "../src/data/projects";

describe("content integrity", () => {
  it("numbers the sheets from the section list", () => {
    expect(sheetOf("hero")).toBe("01");
    expect(sheetOf("contact")).toBe(SHEET_TOTAL);
    expect(menuSectionIds.every((id) => sectionIds.includes(id))).toBe(true);
  });

  it("links every project case study to a real one", () => {
    const slugs = caseStudies.map((c) => c.slug);
    for (const p of projects) if (p.caseStudy) expect(slugs).toContain(p.caseStudy);
  });

  it("links every project to a landing page that exists", () => {
    for (const p of projects) expect(existsSync(`public${p.links.landing}`), p.id).toBe(true);
  });

  it("only draws diagram edges inside the canvas", () => {
    for (const { diagram } of caseStudies)
      for (const [x, y] of diagram.edges.flatMap((e) => e.points)) {
        expect(x).toBeLessThanOrEqual(diagram.width);
        expect(y).toBeLessThanOrEqual(diagram.height);
      }
  });
});
