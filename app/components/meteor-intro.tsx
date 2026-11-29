"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const SESSION_KEY = "eric-portfolio-meteor-intro-played";
const INTRO_DURATION = 3500;
const IMPACT_START = 2200;
const REVEAL_START = 2600;

type IntroStatus = "playing" | "impact" | "reveal" | "reduced-reveal" | "done";

type Star = {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  speed: number;
};

type TrailParticle = {
  distance: number;
  spread: number;
  size: number;
  phase: number;
};

type DebrisParticle = {
  angle: number;
  speed: number;
  size: number;
  length: number;
};

function makeRandomValues(count: number, create: (random: () => number) => void) {
  let seed = 0x7f4a7c15;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let index = 0; index < count; index += 1) create(random);
}

function drawScene(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  stars: Star[],
  trail: TrailParticle[],
  debris: DebrisParticle[],
) {
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#030711";
  context.fillRect(0, 0, width, height);

  const impactX = width * 0.53;
  const impactY = height * 0.46;
  const approach = Math.min(1, Math.max(0, (elapsed - 500) / (IMPACT_START - 500)));
  const warp = approach ** 3;

  for (const star of stars) {
    const x = ((star.x + elapsed * star.speed * 0.000002) % 1) * width;
    const y = ((star.y + elapsed * star.speed * 0.000001) % 1) * height;
    const dx = x - impactX;
    const dy = y - impactY;
    const distance = Math.hypot(dx, dy) || 1;
    const streak = warp * 28;

    context.beginPath();
    context.moveTo(x - (dx / distance) * streak * 0.25, y - (dy / distance) * streak * 0.25);
    context.lineTo(x + (dx / distance) * streak, y + (dy / distance) * streak);
    context.strokeStyle = `rgba(205, 220, 255, ${star.opacity * (0.65 + warp * 0.35)})`;
    context.lineWidth = star.radius * (1 + warp * 0.6);
    context.stroke();
  }

  if (elapsed >= 500 && elapsed < IMPACT_START) {
    const progress = Math.min(1, (elapsed - 500) / (IMPACT_START - 500));
    const travel = progress ** 1.45;
    const startX = impactX - width * 0.18;
    const startY = impactY - height * 0.2;
    const x = startX + (impactX - startX) * travel;
    const y = startY + (impactY - startY) * travel;
    const directionX = (impactX - startX) / Math.hypot(width * 0.18, height * 0.2);
    const directionY = (impactY - startY) / Math.hypot(width * 0.18, height * 0.2);
    const radius = 2 + Math.max(width, height) * 1.08 * progress ** 4;
    const glowRadius = Math.max(18, radius * 1.15);
    const tailLength = Math.max(28, radius * 2.3);
    const tailX = x - directionX * tailLength;
    const tailY = y - directionY * tailLength;

    const tailGradient = context.createLinearGradient(tailX, tailY, x, y);
    tailGradient.addColorStop(0, "rgba(255, 75, 20, 0)");
    tailGradient.addColorStop(0.55, "rgba(255, 109, 35, 0.55)");
    tailGradient.addColorStop(1, "rgba(255, 245, 194, 0.98)");
    context.beginPath();
    context.moveTo(tailX, tailY);
    context.lineTo(x, y);
    context.strokeStyle = tailGradient;
    context.lineWidth = Math.max(2, radius * 0.12);
    context.lineCap = "round";
    context.stroke();

    for (const particle of trail) {
      const particleDistance = particle.distance * tailLength;
      const flicker = 0.65 + Math.sin(elapsed * 0.018 + particle.phase) * 0.35;
      const px = x - directionX * particleDistance - directionY * particle.spread * radius;
      const py = y - directionY * particleDistance + directionX * particle.spread * radius;
      context.beginPath();
      context.arc(px, py, particle.size * (1 + progress), 0, Math.PI * 2);
      context.fillStyle = `rgba(255, ${Math.round(105 + flicker * 130)}, ${Math.round(32 + flicker * 150)}, ${flicker})`;
      context.fill();
    }

    const glow = context.createRadialGradient(x, y, 0, x, y, glowRadius);
    glow.addColorStop(0, "rgba(255, 255, 246, 0.98)");
    glow.addColorStop(0.08, "rgba(255, 237, 167, 0.94)");
    glow.addColorStop(0.28, "rgba(255, 132, 47, 0.7)");
    glow.addColorStop(1, "rgba(217, 38, 18, 0)");
    context.beginPath();
    context.arc(x, y, glowRadius, 0, Math.PI * 2);
    context.fillStyle = glow;
    context.fill();
    context.beginPath();
    context.arc(x, y, Math.max(1.5, radius * 0.07), 0, Math.PI * 2);
    context.fillStyle = "#fffdf1";
    context.shadowBlur = Math.min(48, radius * 0.45);
    context.shadowColor = "#ff8c35";
    context.fill();
    context.shadowBlur = 0;
  }

  const impactAge = elapsed - IMPACT_START;
  if (impactAge >= 0 && impactAge < 800) {
    const ringProgress = impactAge / 650;
    context.beginPath();
    context.arc(impactX, impactY, 8 + ringProgress * Math.max(width, height) * 0.75, 0, Math.PI * 2);
    context.lineWidth = Math.max(1, 5 * (1 - ringProgress));
    context.strokeStyle = `rgba(255, 220, 160, ${Math.max(0, 1 - ringProgress) * 0.75})`;
    context.stroke();

    const debrisProgress = impactAge / 1000;
    for (const particle of debris) {
      const distance = particle.speed * debrisProgress * Math.max(width, height);
      const x = impactX + Math.cos(particle.angle) * distance;
      const y = impactY + Math.sin(particle.angle) * distance;
      const tailX = x - Math.cos(particle.angle) * particle.length * (1 - debrisProgress * 0.4);
      const tailY = y - Math.sin(particle.angle) * particle.length * (1 - debrisProgress * 0.4);
      context.beginPath();
      context.moveTo(tailX, tailY);
      context.lineTo(x, y);
      context.strokeStyle = `rgba(255, ${Math.round(165 + (1 - debrisProgress) * 85)}, 116, ${Math.max(0, 1 - debrisProgress)})`;
      context.lineWidth = particle.size * (1 - debrisProgress * 0.65);
      context.stroke();
    }

    const flashOpacity = Math.max(0, 0.62 * Math.exp(-impactAge / 90));
    context.fillStyle = `rgba(255, 250, 232, ${flashOpacity})`;
    context.fillRect(0, 0, width, height);
  }
}

export function MeteorIntro({ children, onComplete }: { children: ReactNode; onComplete?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbackRef = useRef(onComplete);
  const completedRef = useRef(false);
  const restoreScrollRef = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<IntroStatus>("playing");

  useEffect(() => {
    callbackRef.current = onComplete;
  }, [onComplete]);

  const completeIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      window.sessionStorage.setItem(SESSION_KEY, "true");
    } catch (error) {
      console.warn("Could not save the intro state for this session.", error);
    }
    restoreScrollRef.current?.();
    restoreScrollRef.current = null;
    setStatus("done");
    callbackRef.current?.();
  }, []);

  useEffect(() => {
    let hasPlayed = false;
    try {
      hasPlayed = window.sessionStorage.getItem(SESSION_KEY) === "true";
    } catch (error) {
      console.warn("Could not read the intro state for this session.", error);
    }

    if (hasPlayed) {
      const frame = window.requestAnimationFrame(() => setStatus("done"));
      return () => window.cancelAnimationFrame(frame);
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const restoreScroll = () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
    restoreScrollRef.current = restoreScroll;

    const handleKeyDown = () => completeIntro();
    document.addEventListener("keydown", handleKeyDown);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      const revealFrame = window.requestAnimationFrame(() => setStatus("reduced-reveal"));
      const timeout = window.setTimeout(completeIntro, 400);
      return () => {
        window.cancelAnimationFrame(revealFrame);
        window.clearTimeout(timeout);
        document.removeEventListener("keydown", handleKeyDown);
        restoreScroll();
        if (restoreScrollRef.current === restoreScroll) restoreScrollRef.current = null;
      };
    }

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      console.error("The meteor intro could not create its canvas context.");
      completeIntro();
      return () => {
        document.removeEventListener("keydown", handleKeyDown);
        restoreScroll();
        if (restoreScrollRef.current === restoreScroll) restoreScrollRef.current = null;
      };
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frameId = 0;
    let lastFrameTime = 0;
    let currentStatus: IntroStatus = "playing";
    const startTime = performance.now();
    const stars: Star[] = [];
    const trail: TrailParticle[] = [];
    const debris: DebrisParticle[] = [];

    makeRandomValues(320, (random) => {
      stars.push({
        x: random(),
        y: random(),
        radius: 0.35 + random() * 1.1,
        opacity: 0.18 + random() * 0.72,
        speed: 0.4 + random() * 1.6,
      });
    });
    makeRandomValues(90, (random) => {
      trail.push({ distance: random(), spread: (random() - 0.5) * 0.6, size: 0.5 + random() * 1.7, phase: random() * Math.PI * 2 });
    });
    makeRandomValues(100, (random) => {
      debris.push({ angle: random() * Math.PI * 2, speed: 0.15 + random() * 0.65, size: 0.7 + random() * 2.2, length: 4 + random() * 22 });
    });

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const render = (now: number) => {
      if (completedRef.current) return;

      if (now - lastFrameTime >= 1000 / 60) {
        lastFrameTime = now;
        const elapsed = now - startTime;
        const nextStatus: IntroStatus = elapsed >= REVEAL_START ? "reveal" : elapsed >= IMPACT_START ? "impact" : "playing";
        if (nextStatus !== currentStatus) {
          currentStatus = nextStatus;
          setStatus(nextStatus);
        }

        drawScene(context, width, height, elapsed, stars, trail, debris);
        if (elapsed >= INTRO_DURATION) {
          completeIntro();
          return;
        }
      }

      frameId = window.requestAnimationFrame(render);
    };

    frameId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resizeCanvas);
      document.removeEventListener("keydown", handleKeyDown);
      restoreScroll();
      if (restoreScrollRef.current === restoreScroll) restoreScrollRef.current = null;
    };
  }, [completeIntro]);

  const siteClass = status === "playing" || status === "impact"
    ? "meteor-site meteor-site--hidden"
    : status === "reveal" || status === "reduced-reveal"
      ? "meteor-site meteor-site--enter"
      : "meteor-site";

  return (
    <div className="meteor-stage">
      <div className={siteClass}>{children}</div>
      {status !== "done" && status !== "reduced-reveal" && (
        <div
          className={`meteor-intro meteor-intro--${status}`}
          onClick={completeIntro}
          role="presentation"
        >
          <canvas ref={canvasRef} className="meteor-canvas" aria-hidden="true" />
          <button className="meteor-skip" type="button" onClick={completeIntro}>
            Skip intro
          </button>
        </div>
      )}
    </div>
  );
}
