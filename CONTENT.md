# Content map

Where each piece of text lives. Sections and their order come from `src/config/sections.ts`.

| Area | File |
| --- | --- |
| Hero | `src/components/sections/Hero.tsx` |
| Selected work | `src/data/projects.ts` |
| Case studies | `src/data/caseStudies.ts` |
| Capabilities | `src/data/capabilities.ts` |
| Experience | `src/data/experience.ts` |
| About | `src/components/sections/AboutSection.tsx` |
| Contact heading | `src/components/sections/CTASection.tsx` |
| Contact links and email | `src/data/contact.ts` |
| Site name, domain, availability line | `src/data/site.ts` |
| Page titles and descriptions | `src/routes/index.tsx`, `src/routes/case-studies.$slug.tsx` |

## Still open

- `TODO(Aditya)` notes in `caseStudies.ts` (hidden from the public build).
- Source and demo URLs in `projects.ts` are empty, so those links are not shown.
- GatiGrid and Waypoint have no case study.
- `availability.show` is off.
