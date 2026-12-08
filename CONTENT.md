# Content Map

An inventory of every piece of text and data on the site, where it lives, and what still needs real content.

Use this to fill in real data without hunting through components.

---

## Page arrangement

Rendered in this order by `src/routes/index.tsx`:

| # | Section | `id` | Heading shown | Component | Content source |
|---|---------|------|---------------|-----------|----------------|
| — | Header (fixed) | — | — | `Header.tsx` | `data/navigation.ts` |
| — | Spine rail (fixed) | — | — | `ScrollLine.tsx` | `data/navigation.ts` |
| 1 | Hero | `hero` | — | `Hero.tsx` | hardcoded |
| 2 | Selected Work | `work` | `01 / Selected Work` | `WorkSection.tsx` | `data/projects.ts` |
| 3 | Capabilities | `capabilities` | `02 / What I Build` | `CapabilitiesGrid.tsx` | `data/capabilities.ts` |
| 4 | Experience | `experience` | `03 / Experience` | `ExperienceSection.tsx` | `data/experience.ts` |
| 5 | About | `about` | `04 / About` | `AboutSection.tsx` | hardcoded |
| 6 | Contact / CTA | `contact` | `06 / Start a Project` | `CTASection.tsx` | `data/contact.ts` |
| — | Footer | — | — | `Footer.tsx` | hardcoded |

Layout is consistent across all sections: `mx-auto max-w-[1200px] px-4 md:px-8`, vertical rhythm `py-16 md:py-20` (CTA is larger at `py-20 md:py-[100px]`).

---

## Status at a glance

| Content | Status |
|---------|--------|
| Hero copy | Real — confirm wording |
| Projects (4) | **Placeholder** — all fake, all links empty |
| Capabilities (4) | Generic — plausible but unconfirmed |
| Experience (3 roles) | **Placeholder** — file is explicitly marked as such |
| About copy | Generic — plausible but unconfirmed |
| Contact links (3) | **Empty** — no email, LinkedIn or GitHub |
| Social profiles (JSON-LD) | **Empty array** |

---

## 1. Hero — `src/components/Hero.tsx`

Hardcoded, not data-driven.

- Eyebrow: `System / 001 — Initialized`
- Name: `Aditya Rai`
- Title: `Software Engineer`
- Lede: `I build digital products from idea to production.`
- Support: `Full-stack engineering • AI systems • Automation • Scalable digital products.`
- Buttons: `View work` → `#work`, `Let's work together` → `#contact`

---

## 2. Selected Work — `src/data/projects.ts`

Four projects. **All placeholder.** Every `link.url` is `""`, which renders the fallback text `Case study link pending` instead of a link.

| # | Title | Role | Tech |
|---|-------|------|------|
| 01 | Product Analytics Platform | Full-Stack Engineer | TypeScript, Next.js, PostgreSQL, Redis |
| 02 | RAG Knowledge System | Lead Backend Engineer | Python, LangChain, PostgreSQL, Docker, AWS |
| 03 | Service API Architecture | Backend Architect | Node.js, FastAPI, gRPC, Postgres |
| 04 | Deployment Pipeline System | DevOps Engineer | Docker, GitHub Actions, Terraform, AWS |

Each project needs: `title`, `description` (one line), `role`, `technologies[]`, `image` (`src`/`alt`/`width`/`height`), `link.url`.

Images come from `src/assets/project-0{1..4}.jpg` and are generic stock renders — replace with real screenshots.

---

## 3. Capabilities — `src/data/capabilities.ts`

Four cards. Generic but reasonable; confirm they match what Aditya actually offers.

| Title | Technologies listed |
|-------|---------------------|
| Digital Products | React, Next.js, TypeScript, PostgreSQL |
| AI Systems | Python, LangChain, pgvector, OpenAI |
| Backend Engineering | Node.js, FastAPI, Postgres, Redis |
| Infrastructure & DevOps | Docker, AWS, GitHub Actions, Terraform |

The grid is built for exactly four (`xl:grid-cols-4`) — adding a fifth will wrap awkwardly on wide screens.

---

## 4. Experience — `src/data/experience.ts`

Three roles, **all placeholder**. The file carries this comment:

> `PLACEHOLDER DATA — replace with real roles. No metrics are stated here that have not been supplied.`

| Slot | Currently | Years |
|------|-----------|-------|
| role-01 | Company Name — Software Engineer | 2024 – Present |
| role-02 | Company Name — Backend Engineer | 2023 – 2024 |
| role-03 | Company Name — Full-Stack Developer | 2022 – 2023 |

Each role needs: `company`, `title`, `startYear`, `endYear` (number or `"Present"`), `description`, `achievements[]`.

Achievements render as a dash list. Keep metrics honest — only state numbers that are real.

---

## 5. About — `src/components/AboutSection.tsx`

Hardcoded prose, three paragraphs:

1. `I turn ideas into working software.`
2. Full-path description — problem, architecture, implementation, production.
3. Approach — technical depth plus a bias toward shipping.

Generic enough to be safe, personal enough to be worth rewriting in Aditya's own voice.

---

## 6. Contact / CTA — `src/data/contact.ts`

**All three URLs are empty**, so the CTA currently renders `Contact details pending` and no social buttons appear at all.

| id | Label | URL |
|----|-------|-----|
| `email` | SEND EMAIL | *(empty)* — needs `mailto:` |
| `linkedin` | LINKEDIN | *(empty)* |
| `github` | GITHUB | *(empty)* |

`socialProfiles: string[]` is also empty. It feeds the `sameAs` field of the JSON-LD `Person` schema in `src/routes/index.tsx` — add the real LinkedIn and GitHub URLs there too so search engines connect the profiles.

CTA copy (hardcoded in the component):
- Heading: `Have a problem worth building?`
- Body: `Whether it's a product idea, internal tool, AI workflow, automation system, or web application — let's turn it into something real.`

---

## 7. Navigation — `src/data/navigation.ts`

Two separate arrays drive two separate UI elements:

- **`navigation`** → header links: `WORK`, `CAPABILITIES`, `EXPERIENCE`, `ABOUT`, `CONTACT`
- **`spineSections`** → spine rail nodes: `hero`, `work`, `capabilities`, `experience`, `contact`

Rail labels live in `ScrollLine.tsx` as `SECTION_LABELS`: `INTRO`, `WORK`, `SKILLS`, `EXPERIENCE`, `CONTACT`.

---

## 8. Metadata — `src/routes/index.tsx`

- Title: `Aditya Rai — Software Engineer`
- Description: `Software engineer building digital products from idea to production: full-stack engineering, AI systems, automation and scalable web platforms.`
- Open Graph + Twitter card tags derive from the two values above
- JSON-LD `Person` schema — `sameAs` is omitted entirely while `socialProfiles` is empty

No Open Graph image is set. Add one before sharing the link anywhere.

---

## 9. Footer — `src/components/Footer.tsx`

- `© {current year} Aditya Rai. All rights reserved.` (year is computed, not hardcoded)
- One link: `Back to top` → `#top`

---

## Known inconsistencies

Three numbering problems, currently unfixed:

1. **Heading numbers skip `05`.** Work `01`, Capabilities `02`, Experience `03`, About `04`, Contact `06`. `CTASection.tsx` should read `index="05"`.

2. **Two numbering systems are visible at once.** The spine rail numbers by position in `spineSections` (hero `01`, work `02`, capabilities `03`, experience `04`, contact `05`), while headings are numbered independently. On the Work section the rail reads `02 / NOW` and the heading reads `01 / Selected Work`.

3. **About has no spine node.** `spineSections` omits `about`. The rail shows a stale active node while About is in view, and because the header tracks `navigation` (which *does* include `about`) the header and rail disagree about the current section.

Suggested fix: make `navigation.ts` the single source of truth — add `about` to `spineSections` and derive each heading index from that array instead of hardcoding it per component.

One naming drift: the Capabilities section is called **SKILLS** in the rail, **CAPABILITIES** in the header, and **What I Build** in the heading.

---

## Fill-in checklist

- [ ] Email, LinkedIn, GitHub in `data/contact.ts`
- [ ] Same LinkedIn + GitHub URLs into `socialProfiles`
- [ ] Replace three placeholder roles in `data/experience.ts`
- [ ] Replace four placeholder projects in `data/projects.ts`
- [ ] Swap `src/assets/project-0{1..4}.jpg` for real screenshots
- [ ] Confirm or rewrite the four capability cards
- [ ] Rewrite About in Aditya's own voice
- [ ] Confirm hero lede and support line
- [ ] Add an Open Graph image
- [ ] Fix the section numbering inconsistencies above
