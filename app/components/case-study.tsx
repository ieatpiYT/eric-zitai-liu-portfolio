"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "../data";

function getYouTubeId(input: string): string | null {
  const m = input.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/,
  );
  if (m?.[1]) return m[1];
  return /^[a-zA-Z0-9_-]{11}$/.test(input.trim()) ? input.trim() : null;
}

function isXVideoUrl(input: string): boolean {
  return /^https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/[^/]+\/status\/\d+/i.test(input.trim());
}

function YouTubeEmbed({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const [playing, setPlaying] = useState(false);

  const id = getYouTubeId(url);

  if (!id) {
    return <p>Couldn’t read this YouTube URL.</p>;
  }

  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "16 / 9",
          overflow: "hidden",
        }}
      >
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`}
            title={`${title} video`}
            width="560"
            height="315"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            style={{
              position: "absolute",
              inset: 0,
              display: "block",
              width: "100%",
              height: "100%",
              border: 0,
            }}
          />
        ) : (
          <button
            type="button"
            aria-label={`Play ${title} video`}
            onClick={() => setPlaying(true)}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              padding: 0,
              border: 0,
              cursor: "pointer",
            }}
          >
            <img
              src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
              alt={`${title} video thumbnail`}
              style={{
                display: "block",
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
            <span
              style={{
                position: "absolute",
                inset: 0,
                display: "grid",
                placeItems: "center",
              }}
            >
              <svg
                width="72"
                height="50"
                viewBox="0 0 72 50"
                aria-hidden="true"
              >
                <rect width="72" height="50" rx="10" fill="#f00" />
                <path d="M29 13L49 25L29 37Z" fill="#fff" />
              </svg>
            </span>
          </button>
        )}
      </div>

      <a
        href={`https://www.youtube.com/watch?v=${id}`}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display: "inline-block", marginTop: 8 }}
      >
        Watch on YouTube ↗
      </a>
    </div>
  );
}

function XVideoLink({ url, title }: { url: string; title: string }) {
  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Play ${title} video on X`}
        style={{
          position: "relative",
          display: "grid",
          width: "100%",
          aspectRatio: "16 / 9",
          placeItems: "center",
          overflow: "hidden",
          background: "linear-gradient(135deg, #101010, #27313b)",
          color: "#fff",
          textDecoration: "none",
        }}
      >
        <span style={{ display: "grid", gap: 12, placeItems: "center", textAlign: "center" }}>
          <span
            aria-hidden="true"
            style={{
              display: "grid",
              width: 72,
              height: 72,
              placeItems: "center",
              borderRadius: "50%",
              background: "#fff",
              color: "#000",
              fontSize: 30,
              fontWeight: 800,
            }}
          >
            ▶
          </span>
          <span style={{ fontWeight: 700 }}>Play on X ↗</span>
        </span>
      </a>
      <a href={url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 8 }}>
        Watch on X ↗
      </a>
    </div>
  );
}


export function CaseStudy({ project: p, onClose }: { project: Project; onClose: () => void }) {
  const root = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = root.current;
    if (!dialog) return;

    const prevOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const jump = (id: string) =>
    root.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: "auto", block: "start" });

  const primary = p.links[0];

  return (
    <dialog
      className="cs"
      ref={root}
      aria-label={`${p.name} case study`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button type="button" className="cs-close" onClick={onClose} aria-label="Close case study">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>

      <div className="cs-in">
        <header className="cs-head">
          <p className="ptag">{p.category}</p>
          <h1>{p.name}</h1>
          <div className="cs-actions">
            {p.links.map((l, i) => (
              <a key={l.href} className={`btn ${i === 0 ? "dark" : "light"}`} href={l.href} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ))}
          </div>
        </header>

        <p className="eyebrow" id="cs-overview">Overview</p>
        <div className="bento">
          <div className="bcard b-over">
            <p className="b-lead">{p.overview}</p>
            <div className="tags">
              {p.stack.map((s) => (
                <span key={s} className="tagpill">{s}</span>
              ))}
            </div>
          </div>

          {p.metrics.map(([n, l], i) => (
            <div key={l} className={`bcard b-metric m${i}`}>
              <span className="b-num">{n}</span>
              <span className="b-label">{l}</span>
            </div>
          ))}
        </div>

        <p className="eyebrow" id="cs-highlights">Highlights</p>
        <div className="bento">
          {p.features.map((f, i) => (
            <div key={f.title} className="bcard b-feat" data-n={i + 1}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}

          <div className="bcard b-preview">
            {p.youtube && isXVideoUrl(p.youtube) ? (
              <XVideoLink key={p.slug} url={p.youtube} title={p.name} />
            ) : p.youtube ? (
              <YouTubeEmbed key={p.slug} url={p.youtube} title={p.name} />
            ) : p.preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.preview} alt={`${p.name} interface preview`} />
            ) : (
              <p className="placeholder">
                [PLACEHOLDER] UI preview. Add a screenshot at /public/projects/{p.slug}.png and set{" "}
                <code>preview: &quot;/projects/{p.slug}.png&quot;</code> in data.ts.
              </p>
            )}
          </div>
        </div>
      </div>

      <section className="cs-dark" id="cs-arch">
        <div className="cs-in">
          <p className="eyebrow dim">Under the hood</p>
          <h2>How it&apos;s built</h2>
          <div className="dgrid">
            {p.architecture.map((a) => (
              <div key={a.title} className="dcard">
                <h3>{a.title}</h3>
                <p>{a.body}</p>
              </div>
            ))}
          </div>
          <div className="callout">{p.callout}</div>
        </div>
      </section>

      <nav className="dock" aria-label="Case study sections">
        <button type="button" onClick={() => jump("cs-overview")}>Overview</button>
        <button type="button" onClick={() => jump("cs-highlights")}>Highlights</button>
        <button type="button" onClick={() => jump("cs-arch")}>Architecture</button>
        {primary && <a className="dock-cta" href={primary.href} target="_blank" rel="noreferrer">{primary.label}</a>}
      </nav>
    </dialog>
  );
}
