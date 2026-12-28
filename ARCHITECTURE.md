# Architecture

Personal portfolio: TanStack Start (React 19, file-based routing, SSR) built with Vite and Nitro,
styled with Tailwind CSS 4. Content is static TypeScript; the only server feature is the contact API.

## Layout

```
src/
  routes/        URL handling and page composition only
  components/
    layout/      header, footer, progress rail, background, status pages
    sections/    one component per home page section
    work/        project row and project links
    case-study/  case study blocks and the SVG diagram
    contact/     form, links, form-state hook
    shared/      small reusable pieces (links, headings, reveal, theme toggle)
  services/contact/  validation, browser client, API handler, mail providers, rate limiter
  config/sections.ts the one list of home page sections
  data/          all site content
  hooks/  lib/
tests/           unit tests (Vitest)
```

## Dependency direction

`routes → components → services / data / config → lib`. Data and services never import components.

## Contact request

1. `ContactForm` renders; `useContactForm` holds state and validates.
2. `services/contact/client.ts` posts JSON with a timeout.
3. `routes/api.contact.ts` passes the request to `handleContact`.
4. The handler checks origin, rate limit, size, shape, honeypot and fields, in that order.
5. A `Mailer` (Gmail SMTP or Resend) sends the message. Nothing is stored.

`handleContact(request, deps)` takes the limiter and mailer as arguments, so tests need no network.

## Rules worth keeping

- **Sections:** add or reorder them in `config/sections.ts`. Menu, rail, hero sketch and sheet
  numbers follow. A new section still needs its component in `routes/index.tsx`.
- **Server code:** name it `*.server.ts`. Never give a secret a `VITE_` prefix.
- **Client state:** anything that differs between server and browser (theme, media queries) is read
  through `useSyncExternalStore` with a server value, to avoid hydration mismatches.
- **Unfinished content:** strings starting `TODO(` are shown in development only. They are still
  in the JavaScript bundle, so put nothing private in them.
- **Tailwind:** `--spacing-*` is customised, so `max-w-md` and similar mean pixels, not the usual
  widths. Use explicit values such as `max-w-[28rem]`.

## Decisions

| Decision | Why | Cost |
| --- | --- | --- |
| Content in typed files, no CMS | One author, reviewed in git | Editing needs a deploy |
| No global state library or query client | No shared or server state | Revisit if data fetching appears |
| Unused UI kit removed | About 45 files and 40 packages had no importer | Add primitives back one at a time |
| In-memory rate limit | No infrastructure for a portfolio | Per instance only; use host limits too |
| No Content-Security-Policy yet | The inline theme script needs a hash or nonce | Add when worth the upkeep |

## Commands

`npm run dev`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

`npm run preview` does not work with this Nitro setup. To run the production server locally:
`NITRO_PRESET=node-server npm run build && node .output/server/index.mjs`.

Both `package-lock.json` and `bun.lock` are committed; update both when dependencies change.
