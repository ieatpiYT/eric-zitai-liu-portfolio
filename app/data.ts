// ─────────────────────────────────────────────────────────────
// All editable content lives here. Search for "EDIT:" to find
// anything I guessed or left as a placeholder.
// ─────────────────────────────────────────────────────────────

export type Accent = "yellow" | "purple" | "green" | "orange";

export type Project = {
  slug: string;
  name: string;
  category: string; // EDIT: uppercase tag shown under the card, e.g. "HACKATHON • 2026"
  blurb: string; // 2-line description under the card
  accent: Accent;
  image?: string; // EDIT: optional thumbnail, e.g. "/projects/ryluno.png" (put file in /public)
  preview?: string; // EDIT: optional UI screenshot for the case study
  youtube?: string; // paste any YouTube URL or video ID
  links: { label: string; href: string }[]; // first link = primary button
  overview: string;
  metrics: [string, string][]; // exactly 3
  features: { title: string; body: string }[]; // exactly 4
  architecture: { title: string; body: string }[]; // 3 cards
  stack: string[];
  callout: string;
};

export const projects: Project[] = [
  {
    slug: "ryluno",
    name: "Ryluno",
    category: "WEB APP • 2026", // EDIT: year
    blurb:
      "A practice loop for technical interviews that tells you exactly when to revisit a coding problem, based on how it went.",
    accent: "yellow",
    preview: "/Ryluno.png",
    youtube: "https://x.com/zitai_z/status/2129511997779906899?a=2emoQNKI33b3lQkJgVo&s=20",
    links: [{ label: "Live Demo", href: "https://ryluno.vercel.app/" }],
    overview:
      "An interview-practice app that takes the guesswork out of when to revisit a coding problem. Four review rules space sessions from six hours to 90 days based on how a problem went and a 1–5 confidence rating.",
    metrics: [
      ["8", "interactive charts"],
      ["28 days", "planning horizon"],
      ["1–5", "confidence rating"],
    ],
    features: [
      {
        title: "Spaced review rules",
        body: "Four rules schedule the next review anywhere from six hours to 90 days out.",
      },
      {
        title: "Study planner",
        body: "Plans sessions up to 28 days ahead in any IANA timezone, handling daylight-saving changes.",
      },
      {
        title: "No overlaps, no past starts",
        body: "The planner blocks overlapping sessions and start times that have already passed.",
      },
      {
        title: "Eight interactive charts",
        body: "See progress and weak spots at a glance, built with Recharts.",
      },
    ],
    architecture: [
      {
        title: "Local-first storage",
        body: "Validated local storage with JSON backup and recovery. No accounts and no remote APIs.",
      },
      {
        title: "Modern React stack",
        body: "TypeScript, React 19 and TanStack Start with Tailwind CSS for styling.",
      },
      {
        title: "Tested scheduling logic",
        body: "Vitest covers the review rules and timezone-aware planning.",
      },
    ],
    stack: ["TypeScript", "React 19", "TanStack Start", "Tailwind CSS", "Recharts", "Vitest"],
    callout: "No accounts, no remote APIs. Your practice history never leaves your browser.",
  },
  {
    slug: "vexcel",
    name: "Vexcel",
    category: "HACKATHON • 2026",
    blurb:
      "Space-weather analytics and a mission-control replay of the May 2024 Gannon Superstorm. Winner, Hardware Track.",
    accent: "purple",
    youtube: "https://youtu.be/Y8xA1OFTUV0?si=tb3Dk1hSztG2d0Ca",
    links: [{ label: "GitHub", href: "https://github.com/ieatpiYT/Sheridan_Datathon_Project" }],
    overview:
      "Built with a team of four (Aryan, Eric, Terry, Rita). Vexcel investigates how upstream solar-wind conditions drive geomagnetic response during the May 10–11, 2024 storm, using NASA's five-minute OMNI dataset without synthesizing any missing observations. Winner of the Hardware Track at Sheridan Datathon 2026.",
    metrics: [
      ["−497 nT", "peak SYM-H during the storm"],
      ["15 min", "sustained-event window"],
      ["2010–2026", "OMNI data span"],
    ],
    features: [
      {
        title: "48-hour storm investigation",
        body: "Compares IMF Bz against SYM-H through the Gannon Superstorm.",
      },
      {
        title: "Mission Control replay",
        body: "Backend-authoritative row-by-row replay with play, pause, step, seek and 1x/2x/5x/10x speeds.",
      },
      {
        title: "Historical analytics",
        body: "A 2010–2026 SYM-H timeline that preserves observed extrema, plus a Pearson correlation heatmap.",
      },
      {
        title: "Physical hardware dock",
        body: "A Raspberry Pi Zero W lights a blue LED when a simulated SAFE MODE response is authorized.",
      },
    ],
    architecture: [
      {
        title: "Data integrity first",
        body: "Missing samples are never interpolated. A sustained event needs three consecutive five-minute readings below Bz −10 nT or SYM-H −100 nT, and a gap breaks it.",
      },
      {
        title: "Authenticated device link",
        body: "The Pi agent opens an authenticated WebSocket for heartbeats, LED state, commands and acknowledgements. The browser never touches GPIO.",
      },
      {
        title: "Honest statistics",
        body: "Pairwise-complete Pearson correlation, with the explicit caveat that correlation is not causation. SAFE MODE is simulated and never performs real switching.",
      },
    ],
    stack: ["Python", "FastAPI", "WebSockets", "Vite", "Raspberry Pi Zero W", "NASA OMNI", "pytest"],
    callout: "Winner — Hardware Track, Sheridan Datathon 2026.",
  },
  {
    slug: "handoff",
    name: "Handoff",
    category: "HACKATHON • 2026", // EDIT: confirm year for DeltaHacks X
    blurb:
      "One shared project memory for group projects, so every teammate can use Claude, GPT or Gemini without re-explaining anything.",
    accent: "green",
    youtube: "https://youtu.be/Du74Mi8j3hM?si=Ps__ZZW4RBttu4fe",
    links: [{ label: "GitHub", href: "https://github.com/ieatpiYT/Handoff" }],
    // EDIT: Handoff is a fork of a teammate's repo (ibrahimabounaaj/Handoff).
    // Add one sentence here about what YOU built so the credit is accurate.
    overview:
      "A shared AI workspace for group projects, built for DeltaHacks X Backboard.io. Each teammate picks the model they like, and all of them read and write one persistent project memory, so nobody re-explains the project or redoes finished work.",
    metrics: [
      ["3", "AI models, one memory"],
      ["1", "shared memory per project"],
      ["4", "part session notes"],
    ],
    features: [
      {
        title: "Pick any model",
        body: "Claude, GPT or Gemini from a dropdown. Every model reads the same project memory.",
      },
      {
        title: "Hand off with @",
        body: "Type @Kevin turn this into 5 slides and the task lands in Kevin's Handoffs panel.",
      },
      {
        title: "Automatic session notes",
        body: "On exit, Handoff writes Done / Decided / In progress / Next task, tagged with who and which model.",
      },
      {
        title: "Shared files and visible memory",
        body: "Drop in drafts or data any teammate's AI can read, and remove anything wrong from memory.",
      },
    ],
    architecture: [
      {
        title: "One assistant per project",
        body: "Each project is a Backboard assistant that owns the shared memory and uploaded files.",
      },
      {
        title: "Per-message model switching",
        body: "Every message names its own provider and model, so a conversation can move from Claude to GPT to Gemini.",
      },
      {
        title: "Notes stored twice",
        body: "Session notes are saved as memories with metadata, and the app keeps its own copy because auto-memory can merge or rewrite entries.",
      },
    ],
    stack: ["Python", "Streamlit", "Backboard.io", "Claude", "GPT-4o", "Gemini"],
    callout: "Three people, three different AI models, one shared memory.",
  },
  {
    slug: "rashomon",
    name: "Rashomon",
    category: "HACKATHON • 2026", // EDIT: confirm year
    blurb:
      "3D crime reconstruction from witness testimony, where every event traces back to the witness's own words.",
    accent: "orange",
    image: "", 
    youtube: "https://youtu.be/dqd5Da_Tg48?si=urjgXKRjhmUY3Qut",
    links: [{ label: "Source Code", href: "https://github.com/iamab0b/rashomon" }],
    overview:
      "Built at Cal Hacks 13.0 in 36 hours with a team of 3. I wrote the AI extraction pipeline that turns witness testimony into event graphs using Claude Sonnet 5.5 with 7 tool schemas, 5 of them strict.",
    metrics: [
      ["36h", "hackathon build"],
      ["7", "tool schemas"],
      ["3", "hardened webhook routes"],
    ],
    features: [
      {
        title: "Testimony to event graphs",
        body: "Claude extracts structured events with 7 tool schemas, 5 of them strict.",
      },
      {
        title: "Source-grounded validator",
        body: "Rejects unknown landmarks, actors, invalid time intervals, and any event without a cited source utterance.",
      },
      {
        title: "Hardened webhooks",
        body: "Constant-time secret checks, request size caps and content-derived IDs on 3 routes.",
      },
      {
        title: "Voice interviewer",
        body: "A Cartesia voice agent asks neutral follow-ups and lets witnesses correct testimony by voice.",
      },
    ],
    architecture: [
      {
        title: "Trace every claim",
        body: "Each event must cite a source utterance, so the reconstruction can always be audited against what the witness said.",
      },
      {
        title: "Idempotent ingestion",
        body: "Content-derived IDs mean retried statements are never extracted twice.",
      },
      {
        title: "Live 3D scene",
        body: "SpacetimeDB and React Three Fiber power the reconstruction view.",
      },
    ],
    stack: ["TypeScript", "SpacetimeDB", "Claude API", "Cartesia", "React Three Fiber"],
    callout: "Every event traces back to the witness's own words.",
  },
  {
    slug: "grantcurrent",
    name: "GrantCurrent",
    category: "HACKATHON • 2026", // EDIT: confirm year
    blurb:
      "Funding intelligence for WaterAid Canada that scores every funder on eligibility and fit, and flags unknowns instead of guessing.",
    accent: "green",
    image: "",
    preview: "/GrantCurrent.jpeg",
    links: [{ label: "Source Code", href: "https://github.com/ieatpiYT/GrantCurrent" }],
    overview:
      "Built at The Foundry hackathon for a two-person fundraising team that can't chase every grant. I wrote the decision engine that scores each Canadian funder on hard eligibility gates and weighted strategic fit.",
    metrics: [
      ["8", "eligibility gates"],
      ["7", "fit criteria"],
      ["28", "public sources"],
    ],
    features: [
      {
        title: "Gates then fit",
        body: "Hard eligibility gates first, then a weighted strategic-fit score.",
      },
      {
        title: "Every claim sourced",
        body: "Each claim carries a source link and a confidence level.",
      },
      {
        title: "Flags unknowns",
        body: "When data is missing it says so instead of guessing.",
      },
      {
        title: "History analysis",
        body: "In a synthetic history of 104 applications, 59% of hours went to lost bids and one award was 74% of all funding, so I added a check that excludes it.",
      },
    ],
    architecture: [
      {
        title: "Decision engine",
        body: "Python and FastAPI service that scores funders against 8 gates and 7 criteria.",
      },
      {
        title: "Lightweight persistence",
        body: "SQLite keeps the 28 public sources and scoring data simple to run.",
      },
      {
        title: "Containerized deploy",
        body: "Docker and Nginx, hosted on Railway.",
      },
    ],
    stack: ["Python", "FastAPI", "SQLite", "Nginx", "Docker", "Railway"],
    callout: "Built for a two-person team that can't chase every grant.",
  },
  {
    slug: "duels-io",
    name: "duels.io",
    category: "GAME • 2025", // EDIT: year
    blurb:
      "A real-time multiplayer browser game with an authoritative server and binary state over WebRTC at 60 FPS.",
    accent: "purple",
    preview: "/duels.png",
    links: [{ label: "Source code", href: "https://github.com/ieatpiYT/duels.io" }],
    overview:
      "An authoritative Node.js server keeps every player's state in sync, while the TypeScript and PixiJS client holds 60 FPS. Game state travels as binary over WebRTC DataChannels, with WebSockets handling signaling.",
    metrics: [
      ["30%", "less bandwidth than JSON"],
      ["25%", "less server overhead"],
      ["20%", "lower latency"],
    ],
    features: [
      {
        title: "Authoritative server",
        body: "Node.js owns the truth, so clients can't drift or cheat on state.",
      },
      {
        title: "Binary over WebRTC",
        body: "Game state ships as binary over DataChannels instead of JSON.",
      },
      {
        title: "WebSocket signaling",
        body: "WebSockets set up the peer connections.",
      },
      {
        title: "60 FPS client",
        body: "TypeScript and PixiJS render smoothly in the browser.",
      },
    ],
    architecture: [
      {
        title: "Server authority",
        body: "Every player's state is reconciled on one Node.js server.",
      },
      {
        title: "Compact wire format",
        body: "Binary serialization cut bandwidth 30% and server overhead 25% versus JSON.",
      },
      {
        title: "Low-latency transport",
        body: "DataChannels brought latency down by 20%.",
      },
    ],
    stack: ["TypeScript", "Node.js", "WebSockets", "WebRTC", "PixiJS", "Vite"],
    callout: "30% less bandwidth than JSON.",
  },
];

export const jobs = [
  {
    when: "Nov 2026 to now",
    role: "Product Operations",
    org: "Wajo AI",
    points: [
      "Built working AI agents for automated task execution, implementing workflow logic, tool-calling, and state management end-to-end.",
      "Stress-tested real task workflows in Fo and translated reliability and UX failures into structured feedback for product priorities.",
      "Demonstrated AI engineering prototypes to student developer communities through live demos.",
    ],
  },
  {
    when: "Sep 2026 to now",
    role: "Curriculum Development Intern",
    org: "Cuddles Learning",
    points: [
      "Cut resource development time by 30% by evaluating educational tools, digital platforms, and AI-powered workflows.",
      "Raised student engagement by 50%, learning outcomes by 20%, and resource reuse by 25% with reusable, project-based materials iterated on student feedback.",
      "Documented AI-powered workflows and tool recommendations for the team to reuse across future resources.",
    ],
  },
  {
    when: "Aug 2025 to Jun 2026",
    role: "Lead Software Developer",
    org: "Lunamics",
    points: [
      "Led programmers, 3D artists, and designers to launch a Roblox game with 10,000+ monthly visits.",
      "Built the gameplay logic, player interaction, and progression systems in Lua.",
      "Worked across programming, artwork, and design to bring the game together as a ready-to-play experience.",
    ],
  },
];

export const education = {
  when: "Hamilton, ON · Jun 2030",
  school: "McMaster University",
  degree: "Bachelor of Applied Science in Computer Science",
};

export const skills: [string, string][] = [
  ["Languages", "Python, TypeScript, JavaScript, Java, C++, C, SQL, Lua, Haskell, HTML5, CSS3"],
  [
    "AI & LLMs",
    "Claude API, tool calling, structured outputs, prompt engineering, voice AI (Cartesia), output validation, Claude Code",
  ],
  ["Backend", "Node.js, Express.js, FastAPI, REST APIs, webhooks, WebSockets, WebRTC, Nginx, binary serialization"],
  ["Frontend", "React, React Three Fiber, Three.js, PixiJS, Vite"],
  ["Data", "PostgreSQL, SQLite, SpacetimeDB, data analysis, sensitivity analysis, decision models"],
  ["DevOps", "Docker, Railway, Vercel, Git, GitHub"],
];

// Marquee badges. EDIT: swap icons/labels freely.
export const tools: { icon: string; label: string; tone: Accent }[] = [
  { icon: "⚛️", label: "React", tone: "purple" },
  { icon: "📘", label: "TypeScript", tone: "yellow" },
  { icon: "🐍", label: "Python", tone: "green" },
  { icon: "⚡", label: "FastAPI", tone: "orange" },
  { icon: "🧠", label: "Claude API", tone: "purple" },
  { icon: "🎙️", label: "Cartesia", tone: "yellow" },
  { icon: "🍓", label: "Raspberry Pi", tone: "orange" },
  { icon: "🎮", label: "PixiJS", tone: "green" },
  { icon: "🧊", label: "Three.js", tone: "purple" },
  { icon: "🐳", label: "Docker", tone: "yellow" },
  { icon: "🚂", label: "Railway", tone: "orange" },
  { icon: "▲", label: "Vercel", tone: "green" },
  { icon: "🗄️", label: "SQLite", tone: "purple" },
  { icon: "🕸️", label: "WebRTC", tone: "yellow" },
  { icon: "🌙", label: "Lua", tone: "orange" },
  { icon: "🧪", label: "Vitest", tone: "green" },
];
