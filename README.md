# Architectural Spine

How the code is organised: [ARCHITECTURE.md](ARCHITECTURE.md). The long brief further down is the
original design specification, not a description of the current code.

## Setup, contact form and deployment

```bash
npm install
cp .env.example .env     # then fill in the values below
npm run dev              # http://localhost:3000 (port may differ)
npm run build            # runs scripts/generate-seo.mjs first (robots.txt, sitemap.xml)
npm test                 # unit tests
```

### Environment variables

| Variable | Kind | Purpose |
| --- | --- | --- |
| `VITE_FORM_ENDPOINT` | public, build time | Where the form posts. Use `/api/contact`. Empty hides the form and shows only the direct links ("Prefer email? Write to me directly."). |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | server secret | Gmail sending (SMTP) with a Google app password. Needs a host that allows outgoing SMTP; not Cloudflare Workers. If set, takes priority over Resend. |
| `RESEND_API_KEY` | server secret | API key from resend.com (works on every host). |
| `CONTACT_TO` | server secret | The address that receives messages (defaults to `GMAIL_USER` when using Gmail). |
| `CONTACT_FROM` | server, optional | Sender. Default `Portfolio <onboarding@resend.dev>` needs no domain, but Resend then delivers only to your own Resend account email. Verify your domain in Resend to use e.g. `contact@your-domain.com`. |
| `VITE_SITE_URL` | public, build time | Final origin, no trailing slash. Used for canonical, Open Graph URLs, JSON-LD and the sitemap. |

`VITE_*` values are compiled into the build (rebuild after changing them) and are public. The others are read by the server at run time and must never be given a `VITE_` prefix.

### The contact form (built-in, no third-party form service)

The form posts to this site's own endpoint, `src/routes/api.contact.ts`, which hands off to `src/services/contact/`: it validates the message and emails it to you through Gmail or Resend. Nothing is stored. Resend's free tier (about 3,000 emails/month, 100/day at time of writing; check current terms) is far more than a portfolio needs, and you can swap the provider by editing `mailer.server.ts`.

1. Create a Resend account, then **API Keys → Create** and copy the key.
2. Set `RESEND_API_KEY`, `CONTACT_TO` (your inbox) and `VITE_FORM_ENDPOINT=/api/contact` in your host's environment settings, then rebuild and deploy.
3. Open the live site, send a test message, and check the inbox (and spam) for it. Replying goes to the visitor, because their address is set as Reply-To.
4. Optional: verify your domain in Resend and set `CONTACT_FROM`, so mail comes from your own address and deliverability improves.

Protections in the endpoint: same-origin check, size limit, field validation, a hidden honeypot field, and a per-IP limit of 5 messages per 10 minutes (kept in memory per server instance; add your host's rate limiting too if you want a hard guarantee). With no `VITE_FORM_ENDPOINT` the form is hidden; with it set but the Resend variables missing, visitors see "Could not send" and the direct links.

Requires a host that runs the server (Cloudflare, Node, Vercel, Netlify, AWS), not a plain static file host.

### Editing content

All content lives in `src/data/`: `projects.ts` (links, badges, one verified fact per project), `caseStudies.ts`, `experience.ts` (including an optional `impact` field), `capabilities.ts`, `contact.ts` and `site.ts` (the availability toggle). Items marked `TODO(Aditya)` are placeholders for you to fill in.

### Hosting

The site builds with TanStack Start and Nitro. The checked-in config targets Cloudflare, so **Cloudflare Pages/Workers** works with no changes. For another host set `NITRO_PRESET` when building (for example `node-server`, `vercel` or `netlify`), or deploy the build output to Vercel, Netlify or AWS (S3 + CloudFront needs a static export, which this setup does not produce). Set `VITE_FORM_ENDPOINT` and `VITE_SITE_URL` in the host's environment variables.

The four project landing pages are plain static files under `public/projects/` and are served as is. Their sources live in `projects/<name>/landing-*`; rebuild and copy the output into `public/projects/` after editing them. Their "Back to portfolio" links read `VITE_PORTFOLIO_URL` / `NEXT_PUBLIC_PORTFOLIO_URL` and default to `/`.

---

# BUILD A PREMIUM SOFTWARE ENGINEER PORTFOLIO FOR ADITYA RAI

You are building a **production-grade personal portfolio website for Aditya Rai, a Software Engineer**.

This is NOT a generic portfolio template.

This should feel like a **premium software product disguised as a portfolio**-minimal, technical, editorial, architectural, highly intentional, and engineered with the same care as the products being showcased.

The portfolio itself should demonstrate engineering quality through its architecture, interactions, animation system, responsiveness, accessibility, performance, and visual restraint.

---

# 1. CORE CREATIVE CONCEPT

The central concept is:

## "A living software architecture that becomes a portfolio."

Do not build a conventional portfolio where the visitor simply scrolls through disconnected sections.

Instead, create a **scroll-driven system** where the entire page feels like one connected software architecture.

The visitor should feel like they are exploring an engineer's system as they scroll.

The core visual metaphor is a **single architectural vertical line/spine** that connects the entire page.

The experience should work like this:

1. The page loads.
2. The architectural line draws itself into view.
3. As the user scrolls, the line progressively extends through the page.
4. Major sections are represented by nodes on the line.
5. When a section becomes active, its node activates.
6. Project content enters with subtle, purposeful motion.
7. Project images have restrained parallax/depth.
8. Capabilities reveal as the user reaches them.
9. The line continues through Experience and About.
10. Everything ultimately converges toward the final CTA.
11. The entire page should feel like one connected system rather than a collection of cards.

The architectural line is both:

* a visual metaphor for software architecture
* a navigation/comprehension mechanism
* the primary motion system of the site

Every animation must have a purpose.

If an animation does not improve navigation, hierarchy, comprehension, or perceived depth, DO NOT ADD IT.

---

# 2. PRIMARY OBJECTIVES

The portfolio must accomplish three things:

### Recruiters / Hiring Managers

Within approximately 10 seconds they should understand:

* who Aditya Rai is
* that he is a Software Engineer
* what he builds
* his technical range
* that he has real project experience

### Potential Clients

They should immediately understand that Aditya can take:

**idea → architecture → implementation → production**

The projects should provide concrete evidence rather than relying on exaggerated claims.

### Engineering Credibility

The portfolio itself should demonstrate:

* frontend engineering
* backend thinking
* architecture
* animation implementation
* performance optimization
* accessibility
* responsive engineering
* attention to detail

---

# 3. PERSONAL POSITIONING

Primary identity:

**ADITYA RAI**

**SOFTWARE ENGINEER**

Primary specialization:

* Full-stack web development
* AI/ML systems
* RAG implementations
* Backend architecture
* APIs
* DevOps
* System design
* Automation and workflow systems

The positioning should feel:

* professional but not corporate
* technically credible
* direct
* confident without being arrogant
* concise
* outcome-oriented

Do NOT use generic portfolio language such as:

"I'm a passionate developer with 5+ years of experience."

Prefer:

"I build digital products from idea to production."

The copy should show rather than tell.

---

# 4. VISUAL DIRECTION

The aesthetic must be:

* premium
* minimalist
* monochromatic
* editorial
* architectural
* technical
* restrained
* spacious
* sophisticated

Typography, spacing, alignment, line work, and motion are the primary design elements.

Do NOT make this look like:

* a creative agency website
* a SaaS landing page
* a Dribbble concept overloaded with effects
* a futuristic cyberpunk portfolio
* a colorful developer portfolio
* a glassmorphism website
* a neumorphism website

Absolutely avoid:

* gradients
* excessive glow
* glassmorphism
* neumorphism
* oversized typography
* excessive rounded cards
* decorative particles
* excessive 3D
* animated backgrounds
* unnecessary loading screens
* excessive parallax
* animation on every element

The engineering work must remain the hero.

---

# 5. DESIGN PRINCIPLES

Follow these five rules throughout the entire implementation.

## Rule 1, Every animation serves a purpose

No decorative motion.

Animation should communicate:

* hierarchy
* section progression
* navigation
* depth
* state
* relationships between elements

If you cannot explain why an element moves, don't animate it.

## Rule 2, Minimalism = Premium

Use:

* generous whitespace
* strong typography
* precise alignment
* restrained borders
* subtle opacity changes
* consistent spacing

Fewer elements, executed extremely well.

## Rule 3, Dark + Light parity

Dark and light mode should be the same design system.

Do not redesign the page for either mode.

Only the colors should invert.

## Rule 4, Content over decoration

This is a software engineer portfolio.

Projects prove capability.

Do not replace project evidence with generic diagrams or skills walls.

## Rule 5, Performance is part of design

The website must feel fast.

Target:

* Lighthouse 90+
* LCP < 2.5 seconds
* CLS < 0.1
* 60fps animation
* optimized images
* lazy loading
* responsive behavior
* reduced-motion support

---

# 6. COLOR SYSTEM

The design is strictly monochromatic.

## DARK MODE, PRIMARY

```text
Background:       #000000
Primary Text:     #FFFFFF
Secondary Text:   #A0A0A0
Subtle Divider:   #1A1A1A
```

Lines use the primary text color with opacity variations.

## LIGHT MODE

```text
Background:       #FFFFFF
Primary Text:     #000000
Secondary Text:   #666666
Subtle Divider:   #E8E8E8
```

Lines automatically invert with the theme.

### Important

Do NOT introduce arbitrary accent colors.

The system should remain black/white/gray.

Necessary UI states such as error/success may use appropriate semantic colors only when genuinely required.

---

# 7. CSS COLOR VARIABLES

Implement the color system through CSS variables.

Use the following conceptual structure:

```css
:root {
  --color-bg: #FFFFFF;
  --color-text-primary: #000000;
  --color-text-secondary: #666666;
  --color-text-tertiary: #A0A0A0;
  --color-border: #E8E8E8;
  --color-line: #000000;
  --color-line-opacity-20: rgba(0, 0, 0, 0.2);
  --color-line-opacity-40: rgba(0, 0, 0, 0.4);
  --color-node-bg: transparent;
  --color-node-border: #000000;
  --color-surface: #F5F5F5;
}
```

Dark mode:

```css
:root[data-mode="dark"] {
  --color-bg: #000000;
  --color-text-primary: #FFFFFF;
  --color-text-secondary: #A0A0A0;
  --color-text-tertiary: #666666;
  --color-border: #1A1A1A;
  --color-line: #FFFFFF;
  --color-line-opacity-20: rgba(255, 255, 255, 0.2);
  --color-line-opacity-40: rgba(255, 255, 255, 0.4);
  --color-node-bg: transparent;
  --color-node-border: #FFFFFF;
  --color-surface: #0A0A0A;
}
```

---

# 8. TYPOGRAPHY

Use only two font families.

## Primary

Inter OR Geist.

Used for:

* headlines
* body
* navigation
* buttons
* UI

Use only:

* 400 regular
* 500 medium

Never use 600+ weights.

## Secondary

Fira Code.

Used for:

* technical labels
* metadata
* code
* project technology information
* system labels

Use:

* 400 weight
* approximately 12px

---

# 9. TYPE SCALE

Use:

```text
Hero Display:       48px / 500
Section Heading:    32px / 500
Project Title:      24px / 500
Body:               16px / 400
Small:              14px / 400
Caption/Code:       12px / 400
```

Typography:

* body line-height: approximately 1.7
* heading line-height: approximately 1.2
* code line-height: approximately 1.5
* headings use approximately `-0.02em` letter spacing

Do not create huge 80px/120px hero typography.

Maximum hero headline size is 48px.

Within any individual section, avoid using too many different type sizes.

---

# 10. SPACING SYSTEM

Use an 8px-based spacing system.

```text
xs   = 4px
sm   = 8px
md   = 16px
lg   = 24px
xl   = 32px
2xl  = 48px
3xl  = 64px
4xl  = 80px
5xl  = 100px
```

Use these consistently.

Spacing should feel intentional and engineered.

---

# 11. LINES, BORDERS AND NODES

## Lines

Structural line:

* 1px–1.5px

Subtle divider:

* approximately 0.5px

Opacity:

```text
Primary:   100%
Secondary: 40%
Inactive:  20%
```

Use SVG for lines that need animation.

Use CSS borders for static dividers.

## Borders

* subtle border: approximately 0.5px
* stronger border: 1px
* no rounded corners

Corner radius should generally be:

```text
0px
```

The visual language must remain architectural and sharp.

## Nodes

Each section node:

* approximately 8px diameter
* inactive = outlined circle, approximately 20% opacity
* active = filled circle, 100% opacity
* active state can create a restrained expanding ring
* hover = ring effect
* activation can use subtle scale from 0.8/1.0 to 1.0/1.1

---

# 12. HEADER / NAVIGATION

Create a fixed/sticky minimal header.

Desktop structure:

```text
[ADITYA RAI]                    [WORK] [CAPABILITIES] [EXPERIENCE] [ABOUT] [CONTACT] [☀️/🌙]
```

Left:

* ADITYA RAI
* clicking it returns to the top/home

Right:

* WORK
* CAPABILITIES
* EXPERIENCE
* ABOUT
* CONTACT
* theme toggle

Navigation font:

```text
14px
```

Header behavior:

* fixed at top
* initially visually transparent/subtle
* becomes more opaque as the user scrolls
* target approximately 95% opacity
* current section gets a tiny 4px node or subtle indicator
* current-section state updates as user scrolls

Theme toggle:

* small icon button
* sun/moon concept
* persists user preference
* updates `data-mode` on ``
* no elaborate transition
* theme switch should be instant

## Mobile

At approximately 390px:

```text
[A. RAI]                       [≡ Menu] [☀️]
```

Mobile header:

* approximately 56px high
* hamburger opens a slide-down menu
* navigation remains accessible
* theme toggle remains available
* touch target minimum approximately 44px

---

# 13. HERO SECTION

Hero content:

```text
ADITYA RAI
SOFTWARE ENGINEER

I build digital products from idea to production.

Full-stack engineering • AI systems • Automation • Scalable digital products.

[VIEW WORK →] [LET'S WORK TOGETHER →]
```

Layout:

* maximum content width approximately 1200px
* centered container
* content aligned left
* desktop hero = approximately 100vh
* mobile = approximately 90vh/full-height behavior depending on viewport
* architectural line positioned on the right

Desktop architectural line:

```text
approximately x = 70% of viewport
```

The line should feel like it continues beyond the hero.

At the bottom of the hero line, include a small system label such as:

```text
SYSTEM / 001
```

or

```text
INITIALIZED
```

Do not make this visually loud.

## Hero typography

Headline:

```text
48px / 500
```

Subtitle:

```text
24px
```

Supporting text:

```text
16px
```

## Hero CTA buttons

Primary:

```text
VIEW WORK →
```

Secondary:

```text
LET'S WORK TOGETHER →
```

Primary button:

* solid
* background = primary text color
* text = background color
* height approximately 44px
* horizontal padding approximately 24px

Secondary:

* transparent
* border
* text = primary text color
* same approximate height

Hover:

* subtle opacity/background change
* arrow shifts approximately 2–4px right
* restrained shadow if appropriate

Hero spacing:

```text
Title → Subtitle:              16px
Subtitle → Supporting copy:   24px
Supporting copy → Buttons:    32px
Button gap:                    16px
```

---

# 14. ARCHITECTURAL SCROLL LINE, CORE SYSTEM

This is the most important visual/animation component.

Create a reusable:

```text
ScrollLine
```

component.

It should be implemented as an SVG path.

The architectural line is the visual spine of the entire page.

It should:

1. begin in the hero
2. draw itself on initial load
3. continue down the document
4. progressively reveal based on scroll position
5. contain nodes at major sections
6. activate nodes when their corresponding section becomes visible
7. visually connect the entire portfolio
8. eventually converge toward the final CTA

---

# 15. SCROLL LINE IMPLEMENTATION

Use Framer Motion scroll APIs.

Conceptually:

```tsx
const { scrollYProgress } = useScroll();
```

Map scroll progress to the SVG path's:

```text
strokeDashoffset
```

Use:

```text
stroke-dasharray
stroke-dashoffset
```

to reveal the line progressively.

Conceptual mapping:

```text
scroll progress: 0 → ~0.95
dashoffset:      full length → 0
```

Do not hardcode the path length if it can be measured reliably.

Calculate/adjust the actual SVG path length according to the rendered document.

The SVG can be an overlay/fixed system or appropriately positioned through page flow, but it must visually remain aligned with the page sections across breakpoints.

---

# 16. SCROLL LINE NODES

Major nodes should correspond to:

```text
Hero
Work
Capabilities
Experience
CTA
```

Potential node positions in the conceptual SVG:

```text
Hero:          y ≈ 80
Work:          y ≈ 400
Capabilities:  y ≈ 900
Experience:    y ≈ 1400
CTA:           y ≈ 1800
```

These are conceptual values.

The implementation must adapt them to the actual page height and responsive layout.

Node state:

### Inactive

* outline
* approximately 20% opacity
* scale approximately 0.8

### Active

* filled
* 100% opacity
* scale approximately 1.0–1.2
* optional subtle ring expansion

Activate the node when the relevant section enters the viewport.

Use approximately ±100px threshold around section activation.

---

# 17. INITIAL LINE DRAW ANIMATION

On page load:

* architectural line should draw itself
* duration approximately 600ms
* no loading spinner
* no blocking preloader

The line should appear engineered and intentional.

Do not make it flashy.

---

# 18. SCROLL-LINKED SECTION MOTION

## Hero → Work

As the user transitions from Hero to Work:

* line continues naturally
* Work node activates
* project content begins revealing

## Project rows

When a project enters the viewport:

Project number:

```text
opacity 20% → 100%
```

Project content:

```text
opacity 0 → 1
translateX(-12px) → 0
```

Timing:

```text
approximately 400ms
```

Stagger:

```text
approximately 80ms
```

Sequence:

```text
Project number: 0ms
Title:          80ms
Description:    160ms
```

Do not over-animate.

---

# 19. PROJECT IMAGE PARALLAX

Project images should have restrained parallax.

The image should move slightly slower than surrounding content.

Target range:

```text
approximately +40px → -40px
```

or approximately 2–4% of image movement depending on implementation.

Use GPU-accelerated transforms.

Use:

```text
will-change: transform
```

where appropriate.

This effect should create depth, not distraction.

Parallax is primarily for desktop.

On mobile:

* simplify it heavily
* or disable it

---

# 20. CAPABILITIES ANIMATION

Capability cards:

* fade in
* slide upward
* activate as section enters viewport

Target:

```text
Duration: 400ms
Stagger: 60ms
```

Conceptually:

```text
opacity: 0 → 1
translateY: approximately 24px → 0
```

Do not add unnecessary hover effects.

---

# 21. REDUCED MOTION

This is mandatory.

Respect:

```css
prefers-reduced-motion: reduce
```

When reduced motion is enabled:

DISABLE:

* scroll-linked transforms
* parallax
* perspective effects
* complex multi-step animation
* animated architectural line drawing
* progressive staggered reveals

Keep content immediately visible.

The architectural line becomes a static SVG.

Nodes become immediately visible/filled.

Simple entrance transitions may remain, but should be simplified.

Use approximately:

```text
500–700ms
```

for simple fade/slide if retained.

No content should depend on animation to become accessible.

---

# 22. WORK / SELECTED PROJECTS

Section label:

```text
01 / SELECTED WORK
```

Purpose:

Showcase the strongest 3–4 projects.

Quality over quantity.

Do not create a giant project grid.

Each project should feel like an editorial case-study row.

Structure:

```text
[PROJECT NUMBER] [PROJECT TITLE]

────────────────────────────────────

[PROJECT IMAGE / SCREENSHOT]

[PROJECT DESCRIPTION]

[ROLE • TECH STACK] [↗ VIEW DETAILS]
```

Each project needs:

* project number
* title
* short description
* role
* technologies
* image
* alt text
* link
* CTA

Project title:

* approximately 3–5 words

One-line description:

* concise
* approximately 40 characters maximum where possible

Technologies:

* 3–5 key technologies
* metadata, not the primary message

---

# 23. PROJECT DESKTOP LAYOUT

At 1440px:

```text
45% content | 55% image
```

Content:

* project number
* title
* description
* role
* tech
* CTA

Image:

* high-quality screenshot/mockup
* recommended 16:9
* approximately 24px internal padding
* subtle 0.5px border
* restrained presentation

Text/image gap:

```text
approximately 32px
```

Between projects:

```text
approximately 64px
```

Project section padding:

```text
approximately 80px top/bottom
```

---

# 24. PROJECT TABLET/MOBILE LAYOUT

At 768px:

```text
Image
↓
Content
```

At 390px:

```text
Full-width image
↓
Content with approximately 16px padding
```

Use one column.

Do not simply shrink the desktop layout.

The mobile layout should feel deliberately designed.

---

# 25. PROJECT INTERACTIONS

Desktop hover:

* image becomes approximately 5% brighter/more visible
* CTA becomes slightly more prominent
* corresponding architectural node can activate/glow
* no exaggerated scale effect

Project link:

* external links open in a new tab where appropriate
* include external-link icon `↗`

Possible destination:

* detailed case study
* GitHub
* live demo/product

---

# 26. EXAMPLE PROJECT CONTENT MODEL

Use this structure as a data model, not necessarily literal final content:

```typescript
interface Project {
  id: string;
  number: string;
  title: string;
  description: string;
  role: string;
  technologies: string[];
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  link: {
    text: string;
    url: string;
    external?: boolean;
  };
}
```

Example provided in the source brief:

```text
02 / RAG-Powered Knowledge System

A production AI system that helps teams
retrieve and reason over their internal documentation.

Role: Lead Backend Engineer
Tech: Python • LangChain • PostgreSQL • Docker • AWS

[VIEW DETAILS →]
```

Do not invent real project claims, metrics, URLs, employers, or experience that have not been supplied.

Use editable data structures/placeholders where actual content is missing.

---

# 27. CAPABILITIES / WHAT I BUILD

Section:

```text
02 / WHAT I BUILD
```

Do NOT make this a skills checklist.

The purpose is to communicate what Aditya can build.

Use four outcome-based categories:

## DIGITAL PRODUCTS

SaaS applications, web apps, dashboards, internal tools, MVPs

## AI SYSTEMS

RAG systems, LLM integrations, AI agents, automation workflows

## BACKEND ENGINEERING

APIs, databases, authentication, system architecture, deployment

## INFRASTRUCTURE & DEVOPS

Containerization, cloud deployment, CI/CD, system reliability

---

# 28. CAPABILITIES GRID

1440px:

```text
4 columns
```

1024px:

```text
2 columns
```

768px:

```text
2 columns
```

390px:

```text
1 column
```

Card:

* subtle surface background
* approximately 5% surface contrast
* 0.5px subtle border
* 24px internal padding
* zero border radius

Typography:

Category:

```text
18px / medium
```

Description:

```text
14px / regular
```

Technology metadata:

```text
12px / Fira Code
```

Example:

```text
React • Next.js • TypeScript • PostgreSQL
```

Do not allow technology tags to dominate the card.

---

# 29. EXPERIENCE

Section:

```text
03 / EXPERIENCE
```

Purpose:

Establish professional credibility.

Show:

```text
3–5 roles
```

in reverse chronological order.

Each role:

```text
COMPANY NAME                YEAR, YEAR

Role Title

Brief description of impact or key projects.

Key highlights:
• Achievement
• Achievement
• Achievement
```

Focus on:

* impact
* measurable results
* scale
* architecture
* outcomes

Avoid generic responsibilities.

Bad:

```text
Responsible for building backend systems.
```

Good style:

```text
Led architecture redesign that reduced API latency by 60%.
```

Use metrics whenever real metrics are available.

Do not fabricate metrics.

---

# 30. EXPERIENCE VISUAL STYLE

Keep experience simpler than projects.

Do not create a flashy timeline.

Preferred:

* clean rows/cards
* dividers
* whitespace
* concise information

Company:

```text
14px / medium
```

Dates:

```text
12px / secondary
```

Role:

```text
16px / medium
```

Description:

```text
14px / secondary
```

Bullets:

```text
14px
```

Between roles:

```text
approximately 40px
```

Section padding:

```text
approximately 80px
```

---

# 31. ABOUT / POSITIONING

Section:

```text
04 / ABOUT
```

Keep this brief.

Maximum content width:

```text
approximately 800px
```

Center it.

Example positioning:

```text
I turn ideas into working software.
```

Then 1–2 short paragraphs about approach/philosophy.

Possible source examples:

```text
I believe great products solve real problems,
start small, and scale intelligently.
```

or:

```text
My approach combines technical depth with a focus
on shipping fast and iterating based on real user feedback.
```

Optional short statement about what Aditya enjoys.

Do not force a photo.

A professional photo is optional.

The quick reference specifically recommends skipping the photo unless needed.

---

# 32. PROCESS SECTION

Do NOT automatically include a generic process section.

The source brief recommends either:

* removing it entirely
* replacing it with a project retrospective
* using a short statement about how Aditya works

The portfolio should let the actual projects demonstrate the process.

If a Process section is eventually included, it can use:

```text
PROBLEM DISCOVERY
        ↓
DESIGN & ARCHITECTURE
        ↓
RAPID PROTOTYPING
        ↓
TEST & ITERATE
        ↓
DEPLOY
        ↓
MEASURE & LEARN
```

But this should NOT be a default MVP requirement.

---

# 33. START A PROJECT / CTA

Section:

```text
06 / START A PROJECT
```

Main headline:

```text
HAVE A PROBLEM WORTH BUILDING?
```

Supporting copy:

```text
Whether it's a product idea, internal tool, AI workflow,
automation system, or web application-let's turn it into something real.
```

Primary CTA:

```text
START A PROJECT →
```

Secondary:

```text
SEND EMAIL
LINKEDIN
GITHUB
```

This is a major conversion point.

Use generous whitespace.

Section padding:

```text
approximately 100px top/bottom
```

Centered content.

Primary CTA:

* solid
* approximately 48px high
* approximately 32px horizontal padding
* subtle hover scale around 1.02
* restrained shadow

Secondary:

* ghost/outlined
* approximately 44px high
* transparent background

Use the actual contact information once supplied.

Do NOT invent an email address.

The source example contains a placeholder email only; treat it as a placeholder.

---

# 34. FOOTER

Minimal footer.

Structure:

```text
© Aditya Rai. All rights reserved.

[PRIVACY POLICY] [TERMS]
```

Design:

* divider above
* subtle secondary text
* approximately 12px
* approximately 40px vertical padding
* approximately 32px horizontal padding
* links underline on hover

Mobile:

* full width
* centered
* remain readable

Do not add unnecessary footer content.

---

# 35. RESPONSIVE SYSTEM

Support:

```text
390px   Mobile
768px   Tablet
1024px  Desktop
1440px  Large desktop / target
```

Design mobile-first.

---

# 36. RESPONSIVE HERO

At 1440px:

* 100vh
* architectural line around x=70%

At 1024px:

* approximately 85vh
* line remains visible

At 768px:

* approximately 80vh
* line moves toward right edge

At 390px:

* full-height behavior
* simplified line
* node at right edge or line hidden if necessary

Mobile should not feel like a scaled-down desktop.

---

# 37. RESPONSIVE PROJECTS

1440px:

```text
45% content
55% image
```

1024px:

```text
48% content
52% image
```

768px:

```text
stacked
image first
content second
```

390px:

```text
stacked
full width
```

---

# 38. RESPONSIVE CAPABILITIES

```text
1440px → 4 columns
1024px → 2 columns
768px  → 2 columns
390px  → 1 column
```

---

# 39. RESPONSIVE NAVIGATION

At 1024px+:

Full horizontal navigation.

At 768px:

Keep horizontal navigation where space permits, adjusting sizing.

At 390px:

Hamburger menu.

Menu should slide down beneath the header.

---

# 40. RESPONSIVE TYPOGRAPHY

Hero:

```text
Desktop: 48px
Mobile: approximately 32px
```

Body:

```text
Desktop: 16px
Tablet: 15px
Mobile: 14px
```

Do not go below approximately 14px for body text on mobile.

---

# 41. MOBILE UX

Minimum touch target:

```text
44px
```

Mobile horizontal margins:

```text
16–20px
```

Do not rely on hover states.

Use:

* active states
* focus states
* tap-friendly interactions

The architectural line should have minimal visual footprint on mobile.

It can be:

* simplified
* positioned at the extreme right
* or hidden where necessary

Nodes can shrink:

```text
8px → approximately 6px
```

---

# 42. MICRO-INTERACTIONS

Keep them subtle.

## Buttons

On hover:

* arrow moves approximately 2–4px right
* opacity increases slightly
* optional subtle shadow

Duration:

```text
200–300ms
```

## Navigation

On hover:

* text opacity increases
* subtle underline
* no large movement

## Project rows

On hover:

* image opacity increases slightly
* CTA becomes more visible
* corresponding node can glow

## Links

* underline appears on hover
* subtle color/opacity shift

No giant scale effects.

---

# 43. FOCUS STATES / ACCESSIBILITY

All interactive elements must have visible focus.

Use:

```text
2px outline
4px outline offset
```

Never remove focus indicators.

Keyboard navigation must work completely.

Use semantic HTML:

```html



```

Use:

* real `` elements for buttons
* real `` elements for links
* correct heading hierarchy
* proper form labels if a form is added
* alt text on every meaningful image
* ARIA labels for icon-only buttons
* skip-to-content link
* screen-reader friendly navigation

Target:

```text
WCAG 2.1 AA
```

Contrast:

```text
Text: 4.5:1
UI:   3:1
```

---

# 44. KEYBOARD BEHAVIOR

Ensure:

* all interactive elements reachable with Tab
* logical tab order
* Enter activates links/buttons
* Escape closes mobile dropdowns/modals if applicable
* focus remains understandable
* current navigation state is accessible

---

# 45. SEO

Implement:

* semantic HTML
* title metadata
* description metadata
* Open Graph metadata
* social sharing metadata
* Person JSON-LD structured data
* sitemap if needed
* robots.txt if appropriate
* customized 404 page

Suggested metadata structure:

```text
Title:
Aditya Rai, Software Engineer

Description:
Full-stack engineer specializing in AI systems,
backend architecture, and digital products.
```

Use actual deployed domain once supplied.

Do not blindly hardcode placeholder URLs into production.

---

# 46. TECH STACK

Use the architecture specified in the technical brief.

Preferred:

```text
Next.js
React
TypeScript
Tailwind CSS
Framer Motion
next-themes
clsx
```

Recommended versions from the technical reference:

```text
Next.js:       ^14.0.0
React:         ^18.0.0
Framer Motion: ^10.16.0
Tailwind CSS:  ^3.4.0
clsx:          ^2.0.0
next-themes:   ^0.2.1
react-hook-form: ^7.48.0 (only if a contact form is eventually added)
```

Deployment target:

```text
Vercel
```

---

# 47. COMPONENT ARCHITECTURE

Use a clean reusable component architecture.

Suggested structure:

```text
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   └── favicon.ico
│
├── components/
│   ├── Header.tsx
│   ├── Navigation.tsx
│   ├── ThemeToggle.tsx
│   ├── Hero.tsx
│   ├── ScrollLine.tsx
│   ├── ProjectRow.tsx
│   ├── CapabilitiesGrid.tsx
│   ├── ExperienceSection.tsx
│   ├── AboutSection.tsx
│   ├── CTASection.tsx
│   ├── Footer.tsx
│   └── ui/
│       ├── Button.tsx
│       ├── Card.tsx
│       └── Node.tsx
│
├── hooks/
│   ├── useScrollProgress.ts
│   ├── useActiveSection.ts
│   └── useReducedMotion.ts
│
├── data/
│   ├── projects.ts
│   ├── experience.ts
│   ├── capabilities.ts
│   └── navigation.ts
│
├── lib/
│   └── constants.ts
│
└── styles/
    ├── animations.css
    └── variables.css
```

Keep components modular.

Avoid putting the entire portfolio into one massive component.

---

# 48. REUSABLE UI COMPONENTS

## Button

Support:

```text
primary
secondary
ghost
```

and:

```text
sm
md
lg
```

Button requirements:

* proper semantic element
* keyboard accessible
* minimum 44px mobile touch target
* focus outline
* arrow interaction where applicable

## Card

Card requirements:

* surface background
* subtle border
* 24px padding
* zero border radius

---

# 49. DATA-DRIVEN CONTENT

Projects, experience, capabilities, and navigation should be stored separately from layout components.

For example:

```text
src/data/projects.ts
src/data/experience.ts
src/data/capabilities.ts
src/data/navigation.ts
```

This makes future updates easy without rewriting UI components.

Do not hardcode every project directly into JSX.

---

# 50. IMAGE OPTIMIZATION

Use Next.js image optimization where appropriate.

Preferred:

```text
WebP
```

with JPG fallback where necessary.

Project images:

* approximately 1200px minimum desktop source width
* recommended 16:9
* lazy load below-the-fold images
* provide explicit dimensions
* include descriptive alt text

Use responsive image sizes.

Do not load every project image at maximum resolution immediately.

---

# 51. PERFORMANCE

Targets:

```text
Lighthouse:        90+
LCP:               < 2.5s
CLS:               < 0.1
Animation:         60fps
```

The technical brief also targets a bundle around:

```text
<200KB gzipped
```

where realistically achievable.

Use:

* lazy loading
* code splitting
* optimized SVGs
* optimized images
* CSS transforms
* GPU-friendly transforms
* minimal dependencies
* system/optimized fonts
* critical CSS where appropriate

Avoid:

* expensive JS loops tied to scroll
* unnecessary DOM updates
* heavy animation libraries beyond the required stack
* oversized images
* blocking analytics
* unnecessary third-party scripts

---

# 52. ANIMATION PERFORMANCE

Prefer CSS over JavaScript where CSS is sufficient.

Use Framer Motion specifically for:

* scroll-linked transforms
* viewport-driven transitions
* architectural line behavior
* project parallax

Prefer GPU-friendly properties:

```text
transform
opacity
```

Avoid animating expensive layout properties whenever possible.

Use:

```text
will-change: transform
```

only where useful.

Use `useCallback` / `useMemo` appropriately to prevent unnecessary renders.

Keep dependencies minimal.

---

# 53. FRAMER MOTION PATTERNS

Use `useScroll`, `useTransform`, and `useInView`.

Conceptual line pattern:

```tsx
const { scrollYProgress } = useScroll();

const strokeDashoffset = useTransform(
  scrollYProgress,
  [0, 1],
  [2000, 0]
);
```

Conceptual project parallax:

```tsx
const { scrollYProgress } = useScroll({
  target: ref,
  offset: ['start end', 'end start']
});

const imageY = useTransform(
  scrollYProgress,
  [0, 1],
  [40, -40]
);
```

Conceptual entrance animation:

```tsx
const isInView = useInView(ref, {
  once: true,
  amount: 0.2
});
```

Then:

```text
opacity: 0 → 1
x: -12px → 0
```

with approximately 400ms easing.

---

# 54. MOTION TOKENS

Use consistent motion values:

```text
Fast:      200ms
Base:      300ms
Slow:      400ms
Reduced:   500–700ms
```

Primary easing:

```text
cubic-bezier(0.25, 0.46, 0.45, 0.94)
```

Use scroll-linked motion without fixed durations where appropriate.

---

# 55. DARK MODE IMPLEMENTATION

Use `next-themes` or equivalent robust theme management.

Theme should:

* update `data-mode`
* persist preference
* avoid hydration mismatch
* render correctly on initial load
* switch instantly

Do NOT create a fancy color-transition animation.

The theme toggle should feel predictable.

---

# 56. ACCESSIBILITY QA

Before considering the implementation complete, test:

* keyboard-only navigation
* screen reader semantics
* focus visibility
* contrast
* reduced-motion behavior
* mobile touch targets
* navigation dropdown
* image alt text
* heading hierarchy
* CTA accessibility

Use:

```text
WAVE
axe DevTools
keyboard-only navigation
```

---

# 57. BROWSER SUPPORT

Support modern:

* Chrome
* Firefox
* Safari
* Edge

Desktop and mobile.

No IE11 support required.

Test on actual mobile devices rather than relying only on browser responsive mode.

---

# 58. MOBILE ANIMATION RULE

Mobile performance is more important than preserving every desktop animation.

On mobile:

* simplify the architectural line
* disable/reduce parallax
* reduce motion complexity
* preserve hierarchy
* preserve content visibility
* prioritize scrolling performance

The mobile experience must be intentionally designed, not merely scaled down.

---

# 59. WHAT NOT TO DO

Absolutely avoid:

1. Colored gradients
2. Glassmorphism
3. Neumorphism
4. Excessive glow
5. Excessive 3D
6. Giant 80–120px headlines
7. Animated background particles
8. Animating every section
9. Parallax on everything
10. Excessive rounded corners
11. Skills checklist walls
12. Generic process flowcharts
13. Fake metrics
14. Fake project claims
15. Placeholder content presented as real information
16. Auto-playing media
17. Loading spinners unless genuinely necessary
18. Excessive page transitions
19. Slow initial rendering
20. Tiny mobile typography

The design must remain restrained.

---

# 60. INFORMATION ARCHITECTURE

The final homepage should approximately follow:

```text
HEADER

HERO
  ↓
ARCHITECTURAL LINE
  ↓
01 / SELECTED WORK
  ├── Project 01
  ├── Project 02
  ├── Project 03
  └── Project 04
  ↓
02 / WHAT I BUILD
  ├── Digital Products
  ├── AI Systems
  ├── Backend Engineering
  └── Infrastructure & DevOps
  ↓
03 / EXPERIENCE
  ├── Role 01
  ├── Role 02
  ├── Role 03
  └── ...
  ↓
04 / ABOUT
  ↓
06 / START A PROJECT
  ↓
FOOTER
```

The Process section is optional and should be omitted from MVP unless there is strong content to justify it.

---

# 61. NAVIGATION ANCHORS

Navigation should map cleanly to sections:

```text
WORK
CAPABILITIES
EXPERIENCE
ABOUT
CONTACT
```

Scrolling to sections should be smooth.

The current section indicator should update as the user scrolls.

The architectural node system and header navigation should feel like two representations of the same page state.

---

# 62. CONTENT RULES

The site should use:

* concise copy
* measurable outcomes
* honest claims
* specific descriptions
* technical depth where useful

Avoid:

* buzzword stuffing
* unnecessary jargon
* generic skill lists
* long paragraphs
* corporate language
* inflated claims

For projects, prioritize:

```text
What problem?
What did it build?
What was Aditya's role?
What technology mattered?
What was the outcome?
```

---

# 63. MISSING CONTENT HANDLING

Actual portfolio content such as:

* real project names
* real screenshots
* real GitHub links
* real live demos
* real employment history
* real metrics
* actual email
* actual LinkedIn
* actual GitHub

may not yet be supplied.

DO NOT invent them.

Build the entire UI and architecture using clearly editable placeholder data structures.

The final content should be easy to replace through the data files.

Do not make placeholder URLs appear as real production links.

---

# 64. PROJECT DATA ARCHITECTURE

Use a typed structure similar to:

```typescript
interface Project {
  id: string;
  number: string;
  title: string;
  description: string;
  role: string;
  technologies: string[];
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  link: {
    text: string;
    url: string;
    external?: boolean;
  };
}
```

---

# 65. EXPERIENCE DATA ARCHITECTURE

Use:

```typescript
interface Role {
  id: string;
  company: string;
  title: string;
  startYear: number;
  endYear: number;
  description: string;
  achievements: string[];
}
```

Keep data separate from presentation.

---

# 66. CAPABILITY DATA ARCHITECTURE

Use:

```typescript
interface Capability {
  id: string;
  title: string;
  description: string;
  technologies?: string;
}
```

---

# 67. INITIAL PAGE LOAD

The initial load should prioritize:

1. Header
2. Hero content
3. Primary CTA
4. Architectural line
5. Essential CSS/fonts

Do not delay meaningful content behind animation.

The visitor should see the portfolio immediately.

The line animation is enhancement-not a content dependency.

---

# 68. LOADING STATES

Do not use a generic full-page loading spinner.

Hero line can draw during initial load.

Images that have not loaded yet can use a subtle placeholder surface.

Content should not jump when images load.

Reserve image dimensions to prevent CLS.

---

# 69. SEO STRUCTURE

Use a clean semantic structure:

```text
html
 ├── header
 │    └── nav
 ├── main
 │    ├── section Hero
 │    ├── section Work
 │    │    └── article Project
 │    ├── section Capabilities
 │    ├── section Experience
 │    ├── section About
 │    └── section CTA
 └── footer
```

Use one primary H1.

Maintain proper heading hierarchy.

---

# 70. JSON-LD

Include Person structured data.

Conceptually:

```json
{
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Aditya Rai",
  "jobTitle": "Software Engineer",
  "url": "YOUR_ACTUAL_DOMAIN",
  "sameAs": [
    "YOUR_LINKEDIN",
    "YOUR_GITHUB"
  ]
}
```

Do not use fake URLs.

---

# 71. DEPLOYMENT

Target:

```text
Vercel
```

Before deployment:

* optimize all images
* verify Lighthouse
* verify accessibility
* test mobile
* test cross-browser
* verify environment variables
* verify redirects
* verify domain
* verify HTTPS

After deployment:

* verify production
* verify custom domain
* verify sitemap
* verify robots.txt
* optionally configure analytics
* optionally configure Vercel Analytics/Sentry
* monitor Web Vitals

---

# 72. DEVELOPMENT WORKFLOW

Build in phases.

## Phase 1, Foundation

First create:

* complete static homepage
* all sections
* all content structures
* responsive layouts
* theme system
* navigation
* CTA behavior

Do NOT start with complex animation.

Make the static architecture excellent first.

## Phase 2, Animation & Polish

Then implement:

* architectural line
* node activation
* entrance animations
* project parallax
* button interactions
* navigation state indicators

## Phase 3, Optimization & QA

Then:

* Lighthouse testing
* accessibility testing
* browser testing
* mobile testing
* reduced-motion testing
* animation performance testing

## Phase 4, Deployment

Finally:

* domain
* production deployment
* analytics if desired
* performance monitoring

---

# 73. MVP SCOPE

The MVP should contain:

* responsive homepage
* Hero
* Selected Work
* Capabilities
* Experience
* About
* CTA
* Footer
* dark/light mode
* architectural scroll line
* active nodes
* entrance animations
* desktop project parallax
* mobile simplification
* keyboard accessibility
* reduced motion
* SEO metadata
* optimized images
* production-quality responsive layout

Do NOT include by default:

* blog
* newsletter
* testimonials
* elaborate contact form
* speaking section
* excessive case-study pages
* interactive project demos

These are Phase 2 possibilities.

---

# 74. PHASE 2 POSSIBILITIES

Potential future additions:

* technical blog
* detailed case studies
* testimonials
* contact form + email notifications
* animated theme transitions
* detailed project pages
* newsletter
* speaking engagements
* open-source showcase
* interactive project demonstrations

Do not build these into the MVP unless explicitly requested.

---

# 75. SUCCESS CRITERIA

The implementation is successful only when:

### Design

* premium minimalist aesthetic
* monochromatic visual language
* coherent typography
* intentional spacing
* no visual clutter
* architectural metaphor feels unified

### UX

* recruiters understand the portfolio quickly
* project proof is immediately accessible
* CTAs are obvious
* navigation is clear
* scrolling feels natural

### Animation

* architectural line works correctly
* nodes activate correctly
* project animations are subtle
* parallax is restrained
* animations remain smooth
* reduced motion works correctly

### Responsive

* 390px works
* 768px works
* 1024px works
* 1440px works
* mobile feels intentionally designed

### Accessibility

* WCAG 2.1 AA target
* keyboard navigation
* focus indicators
* semantic HTML
* alt text
* ARIA where needed
* reduced motion
* proper contrast

### Performance

Target:

```text
Lighthouse: 90+
LCP: <2.5s
CLS: <0.1
60fps animation
```

### Technical quality

* modular React components
* TypeScript
* data-driven content
* reusable UI components
* minimal dependencies
* optimized images
* clean architecture
* maintainable code

---

# 76. IMPORTANT IMPLEMENTATION PRIORITY

When making implementation decisions, prioritize in this exact order:

```text
1. Content clarity
2. Layout quality
3. Responsive behavior
4. Accessibility
5. Performance
6. Architectural line system
7. Entrance animations
8. Parallax
9. Micro-interactions
```

Never sacrifice:

* readability
* accessibility
* performance
* mobile usability

for visual effects.

---

# 77. FINAL DESIGN TEST

Before considering the site finished, ask:

### If all animations were disabled, would the portfolio still be excellent?

It should.

### If the colors were inverted, would both themes still feel equally intentional?

They should.

### If a recruiter only spends 10 seconds on the page, will they understand who Aditya is?

They should.

### If the user opens it on a phone, does it feel intentionally designed?

It must.

### Does every animation have a reason?

It must.

### Does the design itself communicate engineering quality?

It should.

---

# 78. FINAL CREATIVE DIRECTION

The final result should feel like:

**A software architecture diagram transformed into a premium editorial portfolio.**

Not:

**a portfolio with some developer-themed animations.**

The distinction is extremely important.

The architectural line should unify the entire experience.

Typography and whitespace should establish the premium character.

Projects should provide the evidence.

Animation should communicate progression.

The interface should remain monochromatic.

The engineering should be visible through the quality of the implementation itself.

The final experience should be memorable without becoming flashy.

---

# 79. NON-NEGOTIABLES

DO NOT:

* introduce gradients
* introduce arbitrary accent colors
* use glassmorphism
* use neumorphism
* overuse rounded cards
* overanimate
* create giant typography
* add decorative effects without purpose
* fabricate portfolio information
* fabricate metrics
* hide content behind animations
* ignore reduced motion
* ignore mobile
* ignore keyboard navigation
* sacrifice performance for animation

DO:

* preserve the architectural line metaphor
* keep the monochromatic palette
* use typography and whitespace as the primary design language
* use purposeful scroll-driven motion
* make projects outcome-focused
* keep technical metadata secondary
* maintain dark/light parity
* make mobile intentional
* optimize aggressively
* keep the code modular
* make content data-driven
* test accessibility
* test real mobile devices

---

# 80. BUILD INSTRUCTION

Now implement the complete portfolio described above.

Do not produce a generic interpretation of this brief.

Treat this prompt as the **single source of truth for the visual and technical direction**.

Build the actual working site-not merely a visual mockup.

The result should be production-quality, responsive, accessible, performant, and maintainable.

Start with the complete static architecture and content structure, then layer in the architectural scroll-line system, then add purposeful motion and micro-interactions, then optimize and QA.

The final product should communicate:

**Aditya Rai, Software Engineer**

**I build digital products from idea to production.**

And the portfolio itself should prove that statement through its execution.

**Think: premium software product disguised as a portfolio.**

## Development

Prefer working locally? You need Node.js and npm, [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
# architectural-spine
