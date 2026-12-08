/**
 * Case study content, derived from the project source code. Every claim here was checked against
 * the code. Where the code does not say WHY something was done, the text is a TODO(Aditya) marker
 * for you to fill in. Do not replace those with guesses.
 */

export interface DiagramNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
}

export interface DiagramEdge {
  points: [number, number][];
  label?: string;
  /** Position of the label as [x, y] in diagram units. */
  at?: [number, number];
  both?: boolean;
}

export interface DiagramSpec {
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  /** Plain-language reading of the diagram for screen readers and for anyone who skips it. */
  inWords: string[];
}

export interface Decision {
  title: string;
  body: string;
  /** Shown as a visible marker so unfinished text is never mistaken for a finished claim. */
  todo?: string;
}

export interface CaseStudy {
  slug: string;
  title: string;
  badge: string;
  summary: string;
  problem: string[];
  built: string[];
  diagram: DiagramSpec;
  decisions: Decision[];
  differently: string[];
  stack: { group: string; items: string[] }[];
  notes?: string[];
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "claude-control-center",
    title: "Claude Control Center",
    badge: "Personal tool",
    summary:
      "A local dashboard that shows every Claude Code session on my machine and lets me approve its permission requests, or answer its questions, from my phone.",
    problem: [
      "Claude Code stops and waits whenever it needs permission to run a command or needs an answer from me. If I am away from the desk, the work stalls at a prompt nobody sees.",
      "There is no supported external interface for answering a running session's prompt. The project's own README states this as the reason it uses Claude Code's hook mechanism instead.",
    ],
    built: [
      "A Node server that discovers Claude Code processes by polling /proc every two seconds, and tracks sessions by id through lifecycle hooks.",
      "Permission requests arrive as pending cards. Each is approved, denied or expired, flagged by simple risk heuristics (for example sudo, rm -rf, piping curl into a shell, force pushes, secret files), and written to an append-only JSONL audit log.",
      "Questions Claude asks can be answered from the phone, and ended sessions can be resumed from the dashboard.",
      "Sessions launched through the controller use the Claude Agent SDK, so their permission prompts show up in the same phone UI.",
      "An installer CLI (install, start, stop, status, logs, pair, doctor, hooks) and a systemd user service that starts at boot.",
    ],
    diagram: {
      width: 800,
      height: 380,
      nodes: [
        { id: "cc", x: 20, y: 40, w: 190, h: 56, label: "Claude Code", sub: "terminal session" },
        {
          id: "hooks",
          x: 20,
          y: 170,
          w: 190,
          h: 56,
          label: "Hook forwarders",
          sub: "3 hook scripts",
        },
        {
          id: "srv",
          x: 305,
          y: 170,
          w: 190,
          h: 56,
          label: "Node server",
          sub: "node:http · registry",
        },
        {
          id: "phone",
          x: 590,
          y: 170,
          w: 190,
          h: 56,
          label: "Phone browser",
          sub: "paired · cookie auth",
        },
        {
          id: "audit",
          x: 305,
          y: 40,
          w: 190,
          h: 56,
          label: "Audit + state",
          sub: "JSONL · registry-state",
        },
        { id: "proc", x: 20, y: 300, w: 190, h: 56, label: "/proc poller", sub: "every 2 s" },
        {
          id: "sdk",
          x: 305,
          y: 300,
          w: 190,
          h: 56,
          label: "Agent SDK sessions",
          sub: "canUseTool bridge",
        },
      ],
      edges: [
        {
          points: [
            [115, 96],
            [115, 170],
          ],
          label: "hook events",
          at: [125, 138],
        },
        {
          points: [
            [210, 198],
            [305, 198],
          ],
          label: "POST",
          at: [257, 190],
        },
        {
          points: [
            [495, 198],
            [590, 198],
          ],
          label: "SSE",
          at: [542, 190],
          both: true,
        },
        {
          points: [
            [400, 170],
            [400, 96],
          ],
          label: "append",
          at: [410, 138],
        },
        {
          points: [
            [115, 300],
            [115, 262],
            [350, 262],
            [350, 226],
          ],
          label: "process facts",
          at: [232, 254],
        },
        {
          points: [
            [450, 300],
            [450, 226],
          ],
          at: [460, 266],
          both: true,
        },
      ],
      inWords: [
        "Claude Code runs hook scripts. The permission, lifecycle and question forwarders send events to the Node server over loopback.",
        "The server keeps a registry of sessions, writes decisions to an append-only audit log, and pushes updates to the phone over server-sent events. The phone answers with POST requests.",
        "A /proc poller feeds process facts into the registry, and sessions launched through the Agent SDK connect to the same approval flow.",
      ],
    },
    decisions: [
      {
        title: "Hooks fail open",
        body: "If the server is down, slow or errors, the forwarder prints nothing and exits 0, so Claude Code shows its normal terminal prompt. Nothing is ever approved automatically, and answers are never invented. A broken dashboard therefore costs convenience, not safety.",
      },
      {
        title: "One secret is the pairing token and the cookie",
        body: "A 32-byte random secret, stored with mode 0600, is both the pairing token and the cookie value, so there is no session store to manage. Rotating it signs every phone out. The pairing link carries the token in the URL fragment, which is never sent to the server, and the page removes it from the address bar after use. Comparison is constant-time.",
      },
      {
        title: "Loopback trusted, everything else authenticated",
        body: "The server binds only to loopback and the Tailscale address. Hook endpoints accept loopback connections only. Anything else needs the cookie, and cookie-authenticated POSTs also check that the Origin matches the Host as a CSRF guard. The cookie has no Secure flag because traffic is plain HTTP inside the encrypted tailnet.",
      },
      {
        title: "Server-sent events instead of WebSockets",
        body: "The phone mostly receives updates and sends occasional decisions. SSE with a heartbeat and a per-stream sequence number lets clients drop stale data.",
        todo: "TODO(Aditya): why SSE over WebSockets? The code does not say.",
      },
      {
        title: "Plain node:http and vanilla JS, no framework",
        body: "The server uses no web framework and the frontend has no build step. The only runtime dependency is the Claude Agent SDK.",
        todo: "TODO(Aditya): why no framework? The code does not say.",
      },
      {
        title: "Polling /proc as well as hooks",
        body: "Hooks report what Claude says is happening. Polling /proc gives a backstop for crashes and sessions that never fire a hook.",
        todo: "TODO(Aditya): confirm this was the reason for adding the poller.",
      },
    ],
    differently: [
      "The shipped repository contains only compiled JavaScript. I would keep the TypeScript source in the repository so the code can be reviewed and rebuilt.",
      "The README is out of date: it still says the dashboard is read-only with no authentication and no runtime dependencies. I would bring it in line with the code.",
      "There are no tests, and no push notifications. A phone has to have the page open to be alerted, so a service worker would close that gap.",
      "It is Linux-only (/proc, systemd, gnome-terminal for resume). Supporting macOS would need different discovery and service code.",
      "TODO(Aditya): add anything you would change that the code does not show.",
    ],
    stack: [
      {
        group: "Server",
        items: [
          "Node.js ≥ 20",
          "TypeScript (compiled)",
          "node:http",
          "@anthropic-ai/claude-agent-sdk",
        ],
      },
      { group: "Client", items: ["Vanilla HTML, CSS and JS", "Server-Sent Events"] },
      { group: "Ops", items: ["systemd user service", "Tailscale", "JSONL audit log"] },
    ],
  },
  {
    slug: "compass",
    title: "Compass — AI Support Intelligence",
    badge: "Hackathon project",
    summary:
      "A support platform built for a hackathon: tickets, calls and live chat, with LLM-backed analysis and reply drafting on top.",
    problem: [
      "Support teams read tickets and listen to calls by hand, which makes it hard to check quality, spot unhappy customers, watch response deadlines and help agents write good replies.",
      "This describes the problem as the product itself presents it (audit quality, predict churn, monitor SLA compliance, coach agents). The repository's README is an unedited template and does not state the problem.",
      "TODO(Aditya): add the hackathon brief or team context in your own words.",
    ],
    built: [
      "A FastAPI backend and Next.js dashboard covering tickets, calls, customers, a knowledge base, compliance, SLA and churn alerts, analytics and an admin area.",
      "Thirteen LLM-backed features: ticket and call audits, intent, sentiment, compliance checks, reply drafting, coaching, natural-language search, routing, churn, pattern detection, quality reports and knowledge-gap detection.",
      "A browser softphone using the Twilio Voice SDK. Calls are recorded, then a background pipeline transcribes, audits, scores sentiment and summarises them.",
      "A WebSocket live-chat channel and an embeddable chat widget, with a masked copy of each message stored for PII.",
      "Role-based access (admin, supervisor, agent, viewer) with JWT auth, and per-company API keys for webhook ingestion.",
    ],
    diagram: {
      width: 800,
      height: 380,
      nodes: [
        {
          id: "web",
          x: 20,
          y: 40,
          w: 170,
          h: 56,
          label: "Next.js app",
          sub: "dashboard · softphone",
        },
        { id: "api", x: 315, y: 40, w: 170, h: 56, label: "FastAPI", sub: "REST · WebSocket" },
        { id: "pg", x: 610, y: 40, w: 170, h: 56, label: "PostgreSQL", sub: "async SQLAlchemy" },
        { id: "tw", x: 20, y: 170, w: 170, h: 56, label: "Twilio Voice", sub: "SDK · webhooks" },
        {
          id: "cel",
          x: 315,
          y: 170,
          w: 170,
          h: 56,
          label: "Celery worker",
          sub: "post-call pipeline",
        },
        { id: "redis", x: 610, y: 170, w: 170, h: 56, label: "Redis", sub: "Celery broker only" },
        {
          id: "stt",
          x: 20,
          y: 300,
          w: 170,
          h: 56,
          label: "Speech to text",
          sub: "Whisper (Groq/OpenAI)",
        },
        {
          id: "orch",
          x: 315,
          y: 300,
          w: 170,
          h: 56,
          label: "LLM orchestrator",
          sub: "priority + failover",
        },
        {
          id: "llm",
          x: 610,
          y: 300,
          w: 170,
          h: 56,
          label: "Model providers",
          sub: "4 providers",
        },
      ],
      edges: [
        {
          points: [
            [190, 68],
            [315, 68],
          ],
          label: "HTTP / WS",
          at: [252, 60],
          both: true,
        },
        {
          points: [
            [485, 68],
            [610, 68],
          ],
          at: [547, 60],
          both: true,
        },
        {
          points: [
            [60, 96],
            [60, 170],
          ],
          label: "Voice SDK",
          at: [70, 138],
        },
        {
          points: [
            [150, 170],
            [150, 125],
            [350, 125],
            [350, 96],
          ],
          label: "TwiML · status · recording",
          at: [250, 117],
        },
        {
          points: [
            [450, 96],
            [450, 170],
          ],
          label: "enqueue",
          at: [460, 138],
        },
        {
          points: [
            [485, 198],
            [610, 198],
          ],
          at: [547, 190],
          both: true,
        },
        {
          points: [
            [340, 226],
            [340, 262],
            [105, 262],
            [105, 300],
          ],
          at: [200, 254],
        },
        {
          points: [
            [400, 226],
            [400, 300],
          ],
          label: "prompts",
          at: [410, 266],
        },
        {
          points: [
            [485, 328],
            [610, 328],
          ],
          at: [547, 320],
        },
      ],
      inWords: [
        "The Next.js app talks to the FastAPI backend over HTTP and WebSocket. Twilio calls the backend's webhooks, and the backend stores data in PostgreSQL.",
        "After a call, a Celery worker (with Redis as its broker) fetches the recording, sends it to speech-to-text, then runs audit, sentiment and summary steps.",
        "Every LLM call goes through one orchestrator that tries configured models in priority order and falls back to the next on failure.",
      ],
    },
    decisions: [
      {
        title: "One LLM layer with database-configured priority and failover",
        body: "All thirteen AI features call a single client and orchestrator. Models and their priority live in a database table, an admin screen can reorder and test them, and a failing provider falls through to the next. Anthropic, OpenAI, Groq and Ollama are supported, with Claude Haiku first and GPT-4o Mini second in the seeded configuration. Prompts are kept together in one file.",
        todo: "TODO(Aditya): why this design (resilience, cost, free local models)? The code does not say.",
      },
      {
        title: "Mock-by-default Twilio",
        body: "When the account SID starts with ACmock, every Twilio function returns fake data and the frontend simulates the call, so the whole flow can be demonstrated without credentials. Real credentials switch it to live Twilio with no code change.",
        todo: "TODO(Aditya): was the live Twilio path exercised end to end? The code cannot show that.",
      },
      {
        title: "Recorded calls processed in the background, not streamed",
        body: "Calls are recorded dual-channel, then a Celery task with retries and a time limit runs transcription, audit, sentiment and summary. Transcription is batch, not live. Speaker labels come from a simple gap heuristic, and the source says a real diarization model would be used in production.",
      },
      {
        title: "Lightweight PII masking",
        body: "A regex masker covers emails, phone numbers, cards, SSNs, IPs and dates of birth. A code comment calls it a lightweight alternative to Presidio chosen for hackathon speed.",
      },
      {
        title: "Native WebSockets for live chat",
        body: "An in-memory connection manager keyed by ticket persists messages and sends history on connect. It is simple, and it only works within a single process.",
      },
    ],
    differently: [
      "Embeddings are stubbed and knowledge-base search is keyword overlap. I would implement real semantic search.",
      "Redis is used only as the Celery broker. I would either use it for caching or drop it from the stack list.",
      "The sentiment heatmap on the dashboard renders hard-coded sample data. I would drive it from the real analyses.",
      "Public registration accepts a role in the request, so anyone can register as admin. I would lock that down. CORS is open to all origins and the rate limiter is never applied to a route.",
      "Platform settings are held in memory and lost on restart. I would move them to the database.",
      "There are no tests and no CI. The AI features especially need evaluation sets.",
      "The landing page's testimonials, statistics and compliance badge are static sample content, not real customers. I would label them as sample content.",
      "TODO(Aditya): add anything else you would change.",
    ],
    stack: [
      {
        group: "Backend",
        items: [
          "Python",
          "FastAPI",
          "SQLAlchemy 2 (async)",
          "Alembic",
          "Celery",
          "PostgreSQL 16",
          "Redis 7",
        ],
      },
      {
        group: "Frontend",
        items: [
          "Next.js 16",
          "React 19",
          "TypeScript",
          "Tailwind CSS 4",
          "TanStack Query",
          "Zustand",
        ],
      },
      {
        group: "AI and voice",
        items: ["Anthropic", "OpenAI", "Groq", "Ollama", "Whisper", "Twilio Voice SDK"],
      },
    ],
    notes: [
      "The product is named “Support Intelligence Platform” and “NexaAI” inside the code. “Compass” is the name used on this site.",
    ],
  },
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug);
}
