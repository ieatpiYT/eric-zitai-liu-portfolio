"use client";

import { useEffect, useState } from "react";
import { education, jobs, projects, skills, tools, type Project } from "../data";
import { CaseStudy } from "./case-study";
import { ProjectPreview } from "./project-preview";

/* ───────── Dot-matrix logos (15 x 15) ───────── */
/* "." = empty dot, other characters map to a color in `colors` */
const PHOTO_SRC = "/eric.jpeg"; // must match the exact filename in /public

// React atom: nucleus + three rotated elliptical orbits, generated in code
function atomRows(): string[] {
  const N = 15;
  const c = 7;
  return Array.from({ length: N }, (_, y) =>
    Array.from({ length: N }, (_, x) => {
      const dx = x - c;
      const dy = y - c;
      if (dx * dx + dy * dy <= 2.5) return "o";
      for (const deg of [0, 60, 120]) {
        const t = (deg * Math.PI) / 180;
        const u = dx * Math.cos(t) + dy * Math.sin(t);
        const v = -dx * Math.sin(t) + dy * Math.cos(t);
        const d = Math.sqrt((u * u) / 49 + (v * v) / 7.8);
        if (Math.abs(d - 1) < 0.2) return "#";
      }
      return ".";
    }).join(""),
  );
}

// Claude-style burst: 8 rays from a small core
function burstRows(): string[] {
  return Array.from({ length: 15 }, (_, y) =>
    Array.from({ length: 15 }, (_, x) => {
      const dx = Math.abs(x - 7);
      const dy = Math.abs(y - 7);
      const ray = dx === 0 || dy === 0 || dx === dy;
      const core = dx <= 1 && dy <= 1;
      return ray || core ? "#" : ".";
    }).join(""),
  );
}

const SHAPES: { name: string; colors: Record<string, string>; rows: string[] }[] = [
  {
    name: "VS Code",
    colors: { a: "#93C5FD", b: "#60A5FA" },
    rows: [
      "..........bbbb.",
      ".......aaabbbb.",
      "......aaa.bbbb.",
      ".....aaa..bbbb.",
      "....aaa...bbbb.",
      "...aaa....bbbb.",
      "..aaa.....bbbb.",
      ".aaa......bbbb.",
      "..aaa.....bbbb.",
      "...aaa....bbbb.",
      "....aaa...bbbb.",
      ".....aaa..bbbb.",
      "......aaa.bbbb.",
      ".......aaabbbb.",
      "..........bbbb.",
    ],
  },
  {
    name: "Node.js",
    colors: { "#": "#4ADE80", o: "#FDE047" },
    rows: [
      "......###......",
      "....#######....",
      "..###########..",
      ".#############.",
      ".#############.",
      ".#####o#ooo###.",
      ".#####o#o#####.",
      ".#####o#ooo###.",
      ".###o#o###o###.",
      ".###ooo#ooo###.",
      ".#############.",
      ".#############.",
      "..###########..",
      "....#######....",
      "......###......",
    ],
  },
  {
    name: "TypeScript",
    colors: { "#": "#60A5FA", o: "#FFFFFF" },
    rows: [
      ".#############.",
      "###############",
      "###############",
      "###############",
      "##ooooo#ooooo##",
      "####o###o######",
      "####o###o######",
      "####o###ooooo##",
      "####o#######o##",
      "####o#######o##",
      "####o###ooooo##",
      "###############",
      "###############",
      "###############",
      ".#############.",
    ],
  },
  {
    name: "React",
    colors: { "#": "#67E8F9", o: "#22D3EE" },
    rows: atomRows(),
  },
  {
    name: "Python",
    colors: { b: "#93C5FD", y: "#FDE047", e: "#FFFFFF" },
    rows: [
      "....bbbbbb.....",
      "...bebbbbbb....",
      "...bbbbbbbb....",
      ".bbbbbbbbb.....",
      ".bbbbbbbbb.....",
      ".bbbbbbbbb.....",
      ".bbbbbbbbb.....",
      ".bbbbbbbyyyyyy.",
      ".....yyyyyyyyy.",
      ".....yyyyyyyyy.",
      ".....yyyyyyyyy.",
      ".....yyyyyyyyy.",
      "....yyyyyyyy...",
      "....yyyyyyey...",
      ".....yyyyyy....",
    ],
  },
  {
    name: "PixiJS",
    colors: { "#": "#F9A8D4", o: "#FFFFFF" },
    rows: [
      "....#######....",
      "..###########..",
      ".#############.",
      ".#############.",
      "#####oooo######",
      "#####o###o#####",
      "#####o###o#####",
      "#####oooo######",
      "#####o#########",
      "#####o#########",
      "#####o#########",
      ".#############.",
      ".#############.",
      "..###########..",
      "....#######....",
    ],
  },
  {
    name: "Claude",
    colors: { "#": "#FDBA74" },
    rows: burstRows(),
  },
  {
    name: "Vercel",
    colors: { "#": "#27272A" },
    rows: [
      "...............",
      ".......#.......",
      "......###......",
      ".....#####.....",
      ".....#####.....",
      "....#######....",
      "....#######....",
      "...#########...",
      "...#########...",
      "..###########..",
      "..###########..",
      ".#############.",
      ".#############.",
      "###############",
      "...............",
    ],
  },
  {
    name: "GitHub",
    colors: { "#": "#3F3F46", o: "#E4E4E7" },
    rows: [
      "....#######....",
      "..###########..",
      ".#############.",
      ".##o#######o##.",
      "###ooo###ooo###",
      "###ooooooooo###",
      "###ooooooooo###",
      "###oo#ooo#oo###",
      "###ooooooooo###",
      "####ooooooo####",
      "#####ooooo#####",
      ".#############.",
      ".#############.",
      "..###########..",
      "....#######....",
    ],
  },
  {
    name: "Supabase",
    colors: { a: "#86EFAC", b: "#4ADE80" },
    rows: [
      ".......aaaaaaa.",
      "......aaaaaaa..",
      ".....aaaaaaa...",
      "....aaaaaaa....",
      "...aaaaaaa.....",
      "..aaaaaaa......",
      "..bbbbbbbbbbb..",
      "......bbbbbbb..",
      ".....bbbbbbb...",
      "....bbbbbbb....",
      "...bbbbbbb.....",
      "..bbbbbbb......",
      ".bbbbbbb.......",
      "bbbbbbb........",
      "...............",
    ],
  },
  {
    name: "Wajo AI",
    colors: { "#": "#A78BFA", o: "#FFFFFF" },
    rows: [
      "..###########..",
      ".#############.",
      "###############",
      "###############",
      "####o#####o####",
      "####o#####o####",
      "####o##o##o####",
      "####o##o##o####",
      "####o#o#o#o####",
      "####o#o#o#o####",
      "#####o###o#####",
      "###############",
      "###############",
      ".#############.",
      "..###########..",
    ],
  },
];

/* ───────── Icons ───────── */
const GitHubIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);
const MailIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

/* ───────── Links (EDIT) ───────── */
const LINKS = {
  github: "https://github.com/ieatpiYT",
  linkedin: "https://www.linkedin.com/in/eric-liu-b0694442a/",
  email: "mailto:ericzitailiu@gmail.com",
  devpost: "https://devpost.com/zitai",
};

/* ───────── Ocean + sharks ───────── */
function Ocean() {
  return (
    <div className="ocean" aria-hidden="true">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="shark-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4F7A8A" />
            <stop offset=".55" stopColor="#7FA6B3" />
            <stop offset="1" stopColor="#D6E8EC" />
          </linearGradient>
          <symbol id="shark" viewBox="0 0 400 130">
            <g className="tail">
              <path d="M74 58C54 48 34 30 12 10c10 24 22 44 30 54-8 12-16 28-8 46 16-14 30-30 40-40z" fill="#4F7A8A" />
            </g>
            <path d="M398 67C374 46 318 35 262 35 200 35 130 46 70 58v12c60 10 130 22 192 20 58-2 112-10 136-23z" fill="url(#shark-body)" />
            <path d="M204 37C226 8 250 3 264 8c-9 9-13 19-14 29z" fill="#4F7A8A" />
            <path d="M300 86c-10 20-30 34-56 40 14-16 22-28 24-38z" fill="#5C8696" />
            <path d="M122 54c-8-8-16-12-24-12 4 6 6 10 8 14z" fill="#4F7A8A" />
            <path d="M322 52q6 8 2 18M334 52q6 8 2 18M346 54q6 8 2 16" stroke="#FFFFFF" strokeOpacity=".5" strokeWidth="1.5" fill="none" />
            <circle cx="368" cy="58" r="2.4" fill="#1F3B47" />
          </symbol>
        </defs>
      </svg>
      <div className="shark s1"><svg viewBox="0 0 400 130"><use href="#shark" /></svg></div>
      <div className="shark s2"><svg viewBox="0 0 400 130"><use href="#shark" /></svg></div>
      <div className="shark s3"><svg viewBox="0 0 400 130"><use href="#shark" /></svg></div>
    </div>
  );
}

/* ───────── Components ───────── */
function Navbar({ hasResume }: { hasResume: boolean }) {
  return (
    <header className="nav">
      <a href="#top" className="nav-name">Eric Liu</a>
      <nav className="nav-links" aria-label="Primary">
        <a href="#projects">Projects</a>
        <a href="#experience">Experience</a>
        {hasResume ? (
          <a href="/resume.pdf" target="_blank" rel="noreferrer">Resume</a>
        ) : (
          <span aria-disabled="true">Resume</span>
        )}
      </nav>
      <div className="nav-social">
        <a href={LINKS.github} target="_blank" rel="noreferrer" aria-label="GitHub"><GitHubIcon /></a>
        <a href={LINKS.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><LinkedInIcon /></a>
        <a href={LINKS.email} aria-label="Email"><MailIcon /></a>
      </div>
    </header>
  );
}

function DotMatrix() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setI((v) => (v + 1) % SHAPES.length), 3000);
    return () => window.clearInterval(t);
  }, []);

  const shape = SHAPES[i];

  return (
    <div className="dm-wrap">
      <button
        type="button"
        className="dm"
        aria-label={`Dot-matrix logo of ${shape.name}. Click for the next one.`}
        onClick={() => setI((v) => (v + 1) % SHAPES.length)}
      >
        {shape.rows.map((row, r) =>
          row.split("").map((ch, c) => {
            const color = shape.colors[ch];
            return (
              <span
                key={`${r}-${c}`}
                className={`dm-dot${color ? " on" : ""}`}
                style={{ background: color, transitionDelay: `${(r + c) * 14}ms` }}
              />
            );
          }),
        )}
      </button>
      <span key={shape.name} className="dm-label">{shape.name}</span>
    </div>
  );
}

function Hero() {
  return (
    <section id="top" className="hero">
      <div className="hero-copy">
        <div className="hero-top">
          <div className="avatar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PHOTO_SRC} alt="Portrait of Eric Liu" width={110} height={110} />
            <span className="hi">hi 👋</span>
          </div>
          <div className="hero-pills">
            <span className="pill yellow bob-a">Ryluno</span>
            <span className="pill orange bob-b">duels.io</span>
            <span className="pill yellow bob-a">Rashomon</span>
            <span className="pill orange bob-b">Vexcel</span>
          </div>
        </div>

        <h1>
          {/* EDIT: name / school */}
          <span className="h1-name">Eric Zitai Liu</span>
          <span className="h1-muted">CS @ McMaster University</span>
          <span className="h1-name">
             building <span className="tag-mono">&lt;software&gt;</span> you can{" "}
            <em className="tag-serif">trust</em>
          </span>
        </h1>

        <div className="currently">
          <p className="currently-label">Currently</p>
          <ul>
            <li><span className="star">✦</span> Product Operations at <span className="pill purple sm">Wajo AI</span></li>
            <li><span className="star">✦</span> Curriculum Development Intern at <span className="pill green sm">Cuddles Learning</span></li>
            <li><span className="star">✦</span> Building <span className="pill yellow sm">Ryluno</span> and <span className="pill orange sm">Rashomon</span></li>
            <li><span className="star">✦</span> Winner, Hardware Track at <span className="pill purple sm">Sheridan Datathon</span></li>
          </ul>
        </div>
      </div>

      <div className="hero-art">
        <DotMatrix />
      </div>
    </section>
  );
}

function ProjectCard({ p, onOpen }: { p: Project; onOpen: () => void }) {
  return (
    <article className="pcard">
      <button type="button" className="thumb" data-accent={p.accent} onClick={onOpen} aria-label={`View case study: ${p.name}`}>
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="thumb-img" src={p.image} alt="" />
        ) : (
          <>
            <ProjectPreview project={p} />
            <span className="thumb-name">{p.name}</span>
            <span className="thumb-chips">
              {p.metrics.slice(0, 2).map(([n, l]) => (
                <span key={l} className="chip">
                  <b>{n}</b> {l}
                </span>
              ))}
            </span>
          </>
        )}
        <span className="cs-pill">view case study</span>
      </button>
      <div className="pmeta">
        <h3>{p.name}</h3>
        <span className="ptag">{p.category}</span>
      </div>
      <p className="pdesc">{p.blurb}</p>
    </article>
  );
}

function Projects({ onOpen }: { onOpen: (p: Project) => void }) {
  return (
    <section id="projects" className="sec">
      <div className="divider">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
        <span>projects</span>
      </div>
      <div className="pgrid">
        {projects.map((p) => (
          <ProjectCard key={p.slug} p={p} onOpen={() => onOpen(p)} />
        ))}
      </div>
    </section>
  );
}

function Marquee() {
  const row = (hidden: boolean) => (
    <div className="marquee-row" aria-hidden={hidden || undefined}>
      {tools.map((t, i) => (
        <span key={t.label + i} className={`badge ${t.tone}`} style={{ animationDelay: `${(i % 5) * -0.7}s` }}>
          <span className="badge-icon">{t.icon}</span>
          {t.label}
        </span>
      ))}
    </div>
  );
  return (
    <div className="marquee" aria-label="Tools and technologies I use">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

function Experience() {
  return (
    <section id="experience" className="sec narrow">
      <div className="divider">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
        <span>experience</span>
      </div>

      <div className="rows">
        {jobs.map((j) => (
          <article className="row" key={j.org}>
            <p className="row-when">{j.when}</p>
            <div>
              <h3>
                {j.role} <span className="muted">· {j.org}</span>
              </h3>
              <ul>
                {j.points.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}

        <article className="row">
          <p className="row-when">{education.when}</p>
          <div>
            <h3>
              {education.school} <span className="muted">· Education</span>
            </h3>
            <p className="degree">{education.degree}</p>
          </div>
        </article>
      </div>

      <dl className="skills">
        {skills.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Footer() {
  return (
    <footer id="contact" className="foot">
      <h2>Let&apos;s talk.</h2>
      <div className="foot-links">
        <a href={LINKS.email}>ericzitailiu@gmail.com</a>
        <a href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={LINKS.devpost} target="_blank" rel="noreferrer">Devpost</a>
      </div>
      <p className="foot-small">© 2026 Eric Zitai Liu</p>
    </footer>
  );
}

export function Portfolio({ hasResume }: { hasResume: boolean }) {
  const [open, setOpen] = useState<Project | null>(null);

  return (
    <>
      <Ocean />
      <div className="site">
        <Navbar hasResume={hasResume} />
        <main>
          <div className="wrap">
            <Hero />
            <Projects onOpen={setOpen} />
          </div>
          <Marquee />
          <div className="wrap">
            <Experience />
            <Footer />
          </div>
        </main>
        {open && <CaseStudy project={open} onClose={() => setOpen(null)} />}
      </div>
    </>
  );
}
