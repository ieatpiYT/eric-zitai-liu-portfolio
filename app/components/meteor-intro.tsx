/*
meteor-intro.tsx
*/

"use client";

import { gsap } from "gsap";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const SESSION_KEY = "eric-portfolio-meteor-intro-played";

const INTRO_CONFIG = {
  approachMs: 1800,
  impactFrameMs: 55,
  impactFrameFadeMs: 70,
  shockwaveMs: 470,
  titleCardMs: 420,
  titleEnterDelayMs: 120,
  titleHoldMs: 260,
  titleFadeMs: 160,
  titleFadeLeadMs: 140,
  wipeMs: 1120,
  cloudFadeMs: 300,
  reducedMotionMs: 300,
  startupTimeoutMs: 1500,
  animationWatchdogMs: 1500,
  watchdogPollMs: 400,
  resizeDebounceMs: 100,
  impactShakeMs: 250,
  impactShakeStepsMs: [35, 40, 50, 60, 65],
  sunRayLoopMs: 9000,
  skyCloudLoopMs: 5600,
  maxDpr: 1.5,
  meteorStartScale: 0.02,
  meteorImpactScale: 8,
} as const;

type Stage = "idle" | "preparing" | "approach" | "reduced" | "done";
type Viewport = { width: number; height: number; dpr: number };

function formatNumber(value: number) {
  return Number(value.toFixed(2));
}

function measureViewport(): Viewport {
  return {
    width: Math.max(1, window.innerWidth),
    height: Math.max(1, window.innerHeight),
    dpr: Math.min(window.devicePixelRatio || 1, INTRO_CONFIG.maxDpr),
  };
}

function makeBurstPath(cx: number, cy: number, points = 36, outerRadius = 152, innerRadius = 96) {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2;
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    return `${index === 0 ? "M" : "L"} ${formatNumber(x)} ${formatNumber(y)}`;
  }).join(" ") + " Z";
}

const GRASS_BLADES = Array.from({ length: 42 }, (_, index) => {
  const x = (index * 71 + 19) % 1000;
  const baseY = 840 + ((index * 37) % 150);
  const height = 18 + ((index * 23) % 38);
  const lean = ((index * 17) % 25) - 12;
  return `M ${x} ${baseY} Q ${x + lean * 0.35} ${baseY - height * 0.58} ${x + lean} ${baseY - height}`;
});

export function MeteorIntro({
  children,
  onComplete,
}: {
  children: ReactNode;
  onComplete?: () => void;
}) {
  const introRef = useRef<HTMLDivElement>(null);
  const siteRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onComplete);
  const cleanupRef = useRef<(() => void) | null>(null);
  const completedRef = useRef(false);
  const [stage, setStage] = useState<Stage>("idle");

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
    if (introRef.current) {
      introRef.current.style.visibility = "hidden";
      introRef.current.style.pointerEvents = "none";
    }
    cleanupRef.current?.();
    cleanupRef.current = null;
    setStage("done");
    callbackRef.current?.();
  }, []);

  useEffect(() => {
    const intro = introRef.current;
    const site = siteRef.current;
    if (!intro || !site) {
      console.error("The comic intro could not find its rendered elements.");
      completeIntro();
      return;
    }

    let cancelled = false;
    let animationContext: gsap.Context | null = null;
    let timeline: gsap.core.Timeline | null = null;
    let startupTimeout = 0;
    let watchdogInterval = 0;
    let resizeTimeout = 0;
    let startFrame = 0;
    let startedAt = 0;
    let lastProgressAt = 0;
    let currentViewport = measureViewport();
    let previousOverflow = "";
    let previousHtmlOverflow = "";
    let previousOpacity = "";
    let previousArtMaskImage = "";
    let previousArtWebkitMaskImage = "";
    let scrollLocked = false;
    const artLayerRef = intro.querySelector<HTMLDivElement>(".meteor-art-layer");
    const artSvgRef = intro.querySelector<SVGSVGElement>("svg.meteor-art");
    previousOpacity = site.style.opacity;
    previousArtMaskImage = artLayerRef?.style.maskImage ?? "";
    previousArtWebkitMaskImage = artLayerRef?.style.webkitMaskImage ?? "";

    const restorePage = () => {
      if (scrollLocked) {
        document.body.style.overflow = previousOverflow;
        document.documentElement.style.overflow = previousHtmlOverflow;
        scrollLocked = false;
      }
      site.style.opacity = previousOpacity;
      if (artLayerRef) {
        artLayerRef.style.maskImage = previousArtMaskImage;
        artLayerRef.style.webkitMaskImage = previousArtWebkitMaskImage;
      }
    };

    const cleanup = () => {
      if (cancelled) return;
      cancelled = true;
      timeline?.kill();
      animationContext?.revert();
      if (startupTimeout) window.clearTimeout(startupTimeout);
      if (watchdogInterval) window.clearInterval(watchdogInterval);
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      if (startFrame) window.cancelAnimationFrame(startFrame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      restorePage();
      if (cleanupRef.current === cleanup) cleanupRef.current = null;
    };

    cleanupRef.current = cleanup;

    const onKeyDown = () => completeIntro();
    const onVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        startedAt > 0 &&
        performance.now() - lastProgressAt > INTRO_CONFIG.animationWatchdogMs
      ) {
        console.error("The comic intro stalled while the page was hidden.");
        completeIntro();
      }
    };
    const onResize = () => {
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        try {
          currentViewport = measureViewport();
          artSvgRef?.setAttribute("data-dpr", String(currentViewport.dpr));
        } catch (error) {
          console.error("The comic intro could not update after resizing.", error);
          completeIntro();
        }
      }, INTRO_CONFIG.resizeDebounceMs);
    };

    let hasPlayed = false;
    const forceIntro = new URLSearchParams(window.location.search).get("intro") === "1";
    if (!forceIntro) {
      try {
        hasPlayed = window.sessionStorage.getItem(SESSION_KEY) === "true";
      } catch (error) {
        console.warn("Could not read the intro state for this session.", error);
      }
    }
    if (hasPlayed) {
      setStage("done");
      cleanup();
      return cleanup;
    }

    setStage("preparing");
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    startupTimeout = window.setTimeout(() => {
      console.error("The comic intro did not initialize within the startup limit.");
      completeIntro();
    }, INTRO_CONFIG.startupTimeoutMs);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      if (startupTimeout) window.clearTimeout(startupTimeout);
      startupTimeout = 0;
      site.style.opacity = "0.78";
      startFrame = window.requestAnimationFrame(() => {
        if (!cancelled) setStage("reduced");
      });
      animationContext = gsap.context(() => {
        gsap.to(site, {
          opacity: 1,
          duration: INTRO_CONFIG.reducedMotionMs / 1000,
          ease: "power2.out",
          force3D: true,
          onComplete: completeIntro,
        });
      }, intro);
      return cleanup;
    }

    try {
      const artLayer = intro.querySelector<HTMLDivElement>(".meteor-art-layer");
      const meteor = intro.querySelector<HTMLDivElement>(".meteor-fireball-layer");
      const warmTint = intro.querySelector<SVGRectElement>("#meteor-warm-tint");
      const speedLines = intro.querySelector<SVGGElement>("#meteor-speed-lines");
      const farMountains = intro.querySelector<SVGGElement>("#meteor-far-mountains");
      const nearMountains = intro.querySelector<SVGGElement>("#meteor-near-mountains");
      const grass = intro.querySelector<SVGGElement>("#meteor-grass");
      const impactFrame = intro.querySelector<SVGGElement>("#meteor-impact-frame");
      const shockwave = intro.querySelector<SVGCircleElement>("#meteor-shockwave");
      const radialLines = intro.querySelector<SVGGElement>("#meteor-radial-lines");
      const titleCard = intro.querySelector<SVGGElement>("#meteor-title-card");
      const sunRays = intro.querySelector<SVGGElement>("#meteor-sun-rays");
      const skyClouds = intro.querySelector<SVGGElement>("#meteor-sky-clouds");
      const camera = intro.querySelector<SVGGElement>("#meteor-camera");
      const cloudWipe = intro.querySelector<HTMLDivElement>(".meteor-cloud-front");
      const cloudMid = intro.querySelector<HTMLDivElement>(".meteor-cloud-middle");
      const cloudBack = intro.querySelector<HTMLDivElement>(".meteor-cloud-back");
      const sceneMaskCircle = intro.querySelector<SVGCircleElement>("#meteor-scene-mask-circle");

      if (
        !artLayer || !meteor || !warmTint || !speedLines || !farMountains || !nearMountains ||
        !grass || !impactFrame || !shockwave || !radialLines || !titleCard || !sunRays ||
        !skyClouds || !camera || !cloudWipe || !cloudMid || !cloudBack || !sceneMaskCircle
      ) {
        throw new Error("The inline comic scene is incomplete.");
      }

      previousOverflow = document.body.style.overflow;
      previousHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      scrollLocked = true;
      artLayer.style.maskImage = "url(#meteor-scene-hide-mask)";
      artLayer.style.webkitMaskImage = "url(#meteor-scene-hide-mask)";

      const impactAt = INTRO_CONFIG.approachMs / 1000;
      const wipeAt =
        impactAt +
        INTRO_CONFIG.impactFrameMs / 1000 +
        INTRO_CONFIG.shockwaveMs / 1000 +
        INTRO_CONFIG.titleHoldMs / 1000;

      animationContext = gsap.context(() => {
        gsap.set(artLayer, { force3D: true });
        gsap.set(meteor, { scale: INTRO_CONFIG.meteorStartScale, opacity: 1, force3D: true });
        gsap.set([shockwave, impactFrame, radialLines], {
          transformOrigin: "50% 50%",
          force3D: true,
        });
        gsap.set(shockwave, { opacity: 0, scale: 0.05 });
        gsap.set(radialLines, { opacity: 0, scale: 0.12 });
        gsap.set(titleCard, { transformOrigin: "50% 50%", opacity: 0 });
        gsap.set(speedLines, { opacity: 0.14, scale: 0.62, transformOrigin: "50% 50%" });
        gsap.set([cloudWipe, cloudMid, cloudBack], {
          opacity: 0,
          scale: 0.08,
          transformOrigin: "50% 50%",
          force3D: true,
        });
        gsap.set(sceneMaskCircle, { scale: 0, transformOrigin: "50% 50%", force3D: true });

        timeline = gsap.timeline({
          paused: true,
          onUpdate: () => {
            lastProgressAt = performance.now();
          },
          onComplete: completeIntro,
        });
        timeline.to(meteor, {
          scale: INTRO_CONFIG.meteorImpactScale,
          duration: INTRO_CONFIG.approachMs / 1000,
          ease: "expo.in",
          force3D: true,
        }, 0);
        timeline.to(warmTint, {
          opacity: 0.48,
          duration: INTRO_CONFIG.approachMs / 1000,
          ease: "expo.in",
          force3D: true,
        }, 0);
        timeline.to(speedLines, {
          opacity: 0.86,
          scale: 1.18,
          duration: INTRO_CONFIG.approachMs / 1000,
          ease: "expo.in",
          force3D: true,
        }, 0);
        timeline.to(farMountains, { x: -10, duration: impactAt, ease: "expo.in", force3D: true }, 0);
        timeline.to(nearMountains, { x: 18, duration: impactAt, ease: "expo.in", force3D: true }, 0);
        timeline.to(grass, { x: 24, duration: impactAt, ease: "expo.in", force3D: true }, 0);
        timeline.to(impactFrame, {
          opacity: 1,
          scale: 1,
          duration: INTRO_CONFIG.impactFrameMs / 1000,
          ease: "steps(1)",
          force3D: true,
        }, impactAt);
        timeline.to(impactFrame, {
          opacity: 0,
          duration: INTRO_CONFIG.impactFrameFadeMs / 1000,
          ease: "power1.out",
          force3D: true,
        }, impactAt + INTRO_CONFIG.impactFrameMs / 1000);
        timeline.set(shockwave, { scale: 0.05, opacity: 0.95 }, impactAt);
        timeline.to(shockwave, {
          scale: 4.2,
          opacity: 0,
          duration: INTRO_CONFIG.shockwaveMs / 1000,
          ease: "expo.out",
          force3D: true,
        }, impactAt);
        timeline.set(radialLines, { scale: 0.12, opacity: 0.95 }, impactAt);
        timeline.to(radialLines, {
          scale: 1.5,
          opacity: 0,
          duration: INTRO_CONFIG.shockwaveMs / 1000,
          ease: "expo.out",
          force3D: true,
        }, impactAt);
        timeline.to(camera, {
          keyframes: [
            { x: 11, y: -7, duration: INTRO_CONFIG.impactShakeStepsMs[0] / 1000 },
            { x: -8, y: 6, duration: INTRO_CONFIG.impactShakeStepsMs[1] / 1000 },
            { x: 6, y: -4, duration: INTRO_CONFIG.impactShakeStepsMs[2] / 1000 },
            { x: -3, y: 2, duration: INTRO_CONFIG.impactShakeStepsMs[3] / 1000 },
            { x: 0, y: 0, duration: INTRO_CONFIG.impactShakeStepsMs[4] / 1000 },
          ],
          duration: INTRO_CONFIG.impactShakeMs / 1000,
          ease: "power2.out",
          force3D: true,
        }, impactAt);
        timeline.to(meteor, {
          opacity: 0,
          duration: INTRO_CONFIG.impactFrameFadeMs / 1000,
          ease: "power2.out",
          force3D: true,
        }, impactAt);
        timeline.fromTo(titleCard, {
          opacity: 0,
          scale: 1.7,
          y: 22,
        }, {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: INTRO_CONFIG.titleCardMs / 1000,
          ease: "back.out(1.7)",
          force3D: true,
        }, impactAt + INTRO_CONFIG.titleEnterDelayMs / 1000);
        timeline.to(titleCard, {
          opacity: 0,
          duration: INTRO_CONFIG.titleFadeMs / 1000,
          ease: "power2.in",
          force3D: true,
        }, wipeAt - INTRO_CONFIG.titleFadeLeadMs / 1000);
        timeline.to([cloudBack, cloudMid, cloudWipe], {
          scale: 1.55,
          opacity: 1,
          duration: INTRO_CONFIG.wipeMs / 1000,
          ease: "power2.inOut",
          force3D: true,
        }, wipeAt);
        timeline.to(sceneMaskCircle, {
          scale: 1.55,
          duration: INTRO_CONFIG.wipeMs / 1000,
          ease: "power2.inOut",
          force3D: true,
        }, wipeAt);
        timeline.to([cloudBack, cloudMid, cloudWipe], {
          opacity: 0,
          duration: INTRO_CONFIG.cloudFadeMs / 1000,
          ease: "power2.out",
          force3D: true,
        }, wipeAt + INTRO_CONFIG.wipeMs / 1000);
        timeline.to(sceneMaskCircle, {
          scale: 1.8,
          duration: INTRO_CONFIG.cloudFadeMs / 1000,
          ease: "power2.out",
          force3D: true,
        }, wipeAt + INTRO_CONFIG.wipeMs / 1000);

        gsap.to(sunRays, {
          rotation: 360,
          duration: INTRO_CONFIG.sunRayLoopMs / 1000,
          repeat: -1,
          ease: "none",
          transformOrigin: "59% 55%",
          force3D: true,
        });
        gsap.to(skyClouds, {
          x: 34,
          duration: INTRO_CONFIG.skyCloudLoopMs / 1000,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          force3D: true,
        });
      }, intro);

      startFrame = window.requestAnimationFrame(() => {
        if (cancelled || completedRef.current || !timeline) return;
        setStage("approach");
        if (startupTimeout) window.clearTimeout(startupTimeout);
        startupTimeout = 0;
        startedAt = performance.now();
        lastProgressAt = startedAt;
        timeline.play(0);
        watchdogInterval = window.setInterval(() => {
          if (
            startedAt > 0 &&
            !cancelled &&
            performance.now() - lastProgressAt > INTRO_CONFIG.animationWatchdogMs
          ) {
            console.error("The comic intro animation stalled; showing the portfolio instead.");
            completeIntro();
          }
        }, INTRO_CONFIG.watchdogPollMs);
      });
      window.addEventListener("resize", onResize);
    } catch (error) {
      console.error("The comic intro could not start its timeline.", error);
      completeIntro();
    }

    return cleanup;
  }, [completeIntro]);

  const showIntro = stage !== "done" && stage !== "reduced";
  const showSkip = stage === "preparing" || stage === "approach";
  const introClass =
    stage === "idle" || stage === "done" || stage === "reduced"
      ? "meteor-intro--idle"
      : `meteor-intro--${stage}`;

  return (
    <div className="meteor-stage">
      <div ref={siteRef} className="meteor-site">
        {children}
      </div>
      {showIntro && (
        <div
          ref={introRef}
          className={`meteor-intro ${introClass}`}
          onClick={stage === "approach" ? completeIntro : undefined}
          role="presentation"
        >
          <div className="meteor-art-layer">
            <svg
              className="meteor-art"
              viewBox="0 0 1000 1000"
              preserveAspectRatio="xMidYMid slice"
              data-dpr="1"
              aria-hidden="true"
            >
            <defs>
              <linearGradient id="meteor-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f29a70" />
                <stop offset=".5" stopColor="#f8bb79" />
                <stop offset="1" stopColor="#ffe19a" />
              </linearGradient>
              <linearGradient id="meteor-far-shade" x1="0" y1="0" x2=".8" y2="1">
                <stop offset="0" stopColor="#598c99" />
                <stop offset="1" stopColor="#285d70" />
              </linearGradient>
              <linearGradient id="meteor-near-shade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#176174" />
                <stop offset="1" stopColor="#123b56" />
              </linearGradient>
              <linearGradient id="meteor-grass" x1="0" y1="0" x2=".2" y2="1">
                <stop offset="0" stopColor="#67d879" />
                <stop offset=".48" stopColor="#31b766" />
                <stop offset="1" stopColor="#0d724f" />
              </linearGradient>
              <linearGradient id="meteor-flame-magenta" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#a32177" stopOpacity="0" />
                <stop offset=".48" stopColor="#ed3f91" />
                <stop offset="1" stopColor="#ff8d48" />
              </linearGradient>
              <linearGradient id="meteor-flame-orange" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#f14178" stopOpacity="0" />
                <stop offset=".66" stopColor="#ff733c" />
                <stop offset="1" stopColor="#ffd669" />
              </linearGradient>
              <radialGradient id="meteor-sun">
                <stop offset="0" stopColor="#fff8d2" />
                <stop offset=".62" stopColor="#ffe18b" />
                <stop offset="1" stopColor="#ffb05e" stopOpacity=".2" />
              </radialGradient>
              <radialGradient id="meteor-cloud-light">
                <stop offset="0" stopColor="#fffdf3" />
                <stop offset="1" stopColor="#ffcc9b" stopOpacity=".3" />
              </radialGradient>
              <pattern id="meteor-halftone" width="17" height="17" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.15" fill="#152d45" opacity=".3" />
              </pattern>
              <mask id="meteor-scene-hide-mask" maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox">
                <rect width="1" height="1" fill="white" />
                <circle id="meteor-scene-mask-circle" cx=".5" cy=".5" r="1" fill="black" />
              </mask>
            </defs>
            <g id="meteor-camera">
              <g id="meteor-scene-art">
                <rect width="1000" height="1000" fill="url(#meteor-sky)" />
                <rect id="meteor-warm-tint" width="1000" height="1000" fill="#ef5d57" opacity="0" />
                <circle cx="590" cy="555" r="190" fill="url(#meteor-sun)" opacity=".7" />
                <g id="meteor-sun-rays" stroke="#fff5c5" strokeWidth="7" strokeLinecap="round" opacity=".48">
                  {Array.from({ length: 18 }, (_, index) => (
                    <line
                      key={index}
                      x1="590"
                      y1="555"
                      x2="590"
                      y2="332"
                      transform={`rotate(${index * 20} 590 555)`}
                    />
                  ))}
                </g>
                <circle cx="590" cy="555" r="108" fill="url(#meteor-sun)" />
                <path d="M0 370 Q155 325 275 368 T535 352 T810 365 T1000 340 V0 H0Z" fill="#ffb27b" opacity=".18" />
                <g id="meteor-sky-clouds" className="meteor-billow" fill="#fff1d2" opacity=".52">
                  <path d="M95 335c14-25 43-34 68-22 8-30 47-42 73-20 27-9 54 11 53 38 24 6 30 29 18 43H102c-20-10-19-28-7-39Z" />
                  <path d="M690 390c15-25 42-32 65-19 10-28 47-38 70-18 25-8 49 9 50 34 21 5 30 26 18 40H704c-21-9-24-25-14-37Z" opacity=".7" />
                </g>
                <g id="meteor-far-mountains">
                  <path d="M0 710V610l116-90 88 55 110-152 116 142 91-83 102 89 91-127 118 132 79-49 89 63v168Z" fill="url(#meteor-far-shade)" />
                  <path d="m204 575 110-152 61 74-29-12-29 17-28-15-31 31Z" fill="#a5a5a0" opacity=".52" />
                  <path d="m430 565 91-83 58 51-32-12-25 14-24-9-18 19Z" fill="#c6afa0" opacity=".48" />
                  <path d="m714 572 91-127 68 76-34-12-25 18-30-13-20 17Z" fill="#e2b79a" opacity=".52" />
                </g>
                <g id="meteor-near-mountains">
                  <path d="M0 750V669l107-77 93 47 110-98 116 101 121-93 99 104 94-72 105 93 83-47 72 51v132Z" fill="url(#meteor-near-shade)" />
                  <path d="m107 592 93 47 110-98 70 61-48-15-25 14-23-11-30 22-33-4-25 14Z" fill="#26758a" />
                  <path d="m425 642 121-93 62 65-42-17-24 13-27-12-22 18-30-6Z" fill="#2a8290" />
                  <path d="m744 631 94-72 77 68-41-14-27 12-24-10-27 17Z" fill="#236d83" />
                </g>
                <path d="M0 738Q190 707 345 738T650 730T1000 711V1000H0Z" fill="#164b5b" />
                <g id="meteor-grass">
                  <path d="M0 755Q180 730 365 773T690 753T1000 748V1000H0Z" fill="url(#meteor-grass)" />
                  <path d="M0 841Q210 765 412 830T735 820T1000 780V1000H0Z" fill="#18865b" opacity=".7" />
                  <path d="M0 911Q217 847 427 901T746 885T1000 851V1000H0Z" fill="#0c684e" opacity=".5" />
                  <g fill="none" strokeLinecap="round">
                    {GRASS_BLADES.map((blade, index) => (
                      <path
                        key={index}
                        d={blade}
                        stroke={index % 3 === 0 ? "#9de681" : index % 3 === 1 ? "#35bd70" : "#126b50"}
                        strokeWidth={index % 4 === 0 ? 4 : 2.5}
                        opacity=".78"
                      />
                    ))}
                  </g>
                  <path d="M0 818Q240 790 445 838T790 823T1000 791" fill="none" stroke="#b6eb90" strokeWidth="8" opacity=".42" />
                </g>
                <rect width="1000" height="1000" fill="url(#meteor-halftone)" opacity=".48" />
              </g>

              <g id="meteor-speed-lines" fill="none" stroke="#fff4dd" strokeLinecap="round" opacity=".15">
                {Array.from({ length: 20 }, (_, index) => {
                  const angle = (index / 20) * Math.PI * 2;
                  const inner = index % 2 === 0 ? 190 : 270;
                  const outer = 610;
                  const x1 = 500 + Math.cos(angle) * inner;
                  const y1 = 500 + Math.sin(angle) * inner;
                  const x2 = 500 + Math.cos(angle) * outer;
                  const y2 = 500 + Math.sin(angle) * outer;
                  return (
                    <line
                      key={index}
                      x1={formatNumber(x1)}
                      y1={formatNumber(y1)}
                      x2={formatNumber(x2)}
                      y2={formatNumber(y2)}
                      stroke={index % 3 === 0 ? "#ff6f80" : "#fff4dd"}
                      strokeWidth={index % 3 === 0 ? 4 : 6}
                    />
                  );
                })}
              </g>

              <g id="meteor-impact-frame" opacity="0">
                <path d={makeBurstPath(500, 500)} fill="#fff2b0" stroke="#fffef1" strokeWidth="13" />
                <path d={makeBurstPath(500, 500, 18)} fill="#ff6c73" opacity=".62" />
              </g>
              <circle id="meteor-shockwave" cx="500" cy="500" r="105" fill="none" stroke="#fff6c9" strokeWidth="13" opacity="0" />
              <g id="meteor-radial-lines" fill="none" stroke="#fff3d4" strokeWidth="9" strokeLinecap="round" opacity="0">
                {Array.from({ length: 28 }, (_, index) => {
                  const angle = (index / 28) * Math.PI * 2;
                  const x1 = 500 + Math.cos(angle) * 180;
                  const y1 = 500 + Math.sin(angle) * 180;
                  const x2 = 500 + Math.cos(angle) * 330;
                  const y2 = 500 + Math.sin(angle) * 330;
                  return (
                    <line
                      key={index}
                      x1={formatNumber(x1)}
                      y1={formatNumber(y1)}
                      x2={formatNumber(x2)}
                      y2={formatNumber(y2)}
                    />
                  );
                })}
              </g>
              <g id="meteor-title-card" opacity="0">
                <path d="M174 432 202 407h596l28 25v124l-28 26H202l-28-26Z" fill="#092b43" stroke="#ffe59a" strokeWidth="8" />
                <path d="M191 447h618M191 542h618" stroke="#e8478d" strokeWidth="5" opacity=".85" />
                <text x="500" y="493" textAnchor="middle" fill="#fff5d5" stroke="#08243a" strokeWidth="3" paintOrder="stroke" fontFamily="Impact, 'Arial Black', sans-serif" fontSize="56" fontWeight="900" letterSpacing="3">
                  ERIC ZITAI LIU
                </text>
                <text x="500" y="531" textAnchor="middle" fill="#ffcb67" fontFamily="Arial, sans-serif" fontSize="20" fontWeight="800" letterSpacing="7">
                  SOFTWARE ENGINEER
                </text>
              </g>
            </g>
            </svg>
          </div>
          <div className="meteor-fireball-layer" aria-hidden="true">
            <svg viewBox="0 0 1000 1000" className="meteor-fireball" aria-hidden="true">
              <path
                d={makeBurstPath(500, 500, 32, 455, 385)}
                fill="#d72d89"
                stroke="#ff79a9"
                strokeWidth="20"
              />
              <path
                d={makeBurstPath(500, 500, 28, 380, 330)}
                fill="#ff573d"
                stroke="#ffac57"
                strokeWidth="16"
              />
              <circle cx="500" cy="500" r="312" fill="#ff9c3d" />
              <circle cx="500" cy="500" r="242" fill="#ffe15e" />
              <circle cx="500" cy="500" r="168" fill="#fff3a1" />
              <circle cx="500" cy="500" r="96" fill="#fffef1" />
              <path d="M365 405c48-79 145-120 235-84" fill="none" stroke="#fff" strokeWidth="26" strokeLinecap="round" opacity=".84" />
              <path d="M378 625c65 48 164 54 230 9" fill="none" stroke="#ffb5a0" strokeWidth="18" strokeLinecap="round" opacity=".66" />
            </svg>
          </div>
          <div className="meteor-cloud-wipe" aria-hidden="true">
            <div className="meteor-cloud meteor-cloud-back">
              <i /><i /><i /><i /><i /><i />
            </div>
            <div className="meteor-cloud meteor-cloud-middle">
              <i /><i /><i /><i /><i /><i />
            </div>
            <div className="meteor-cloud meteor-cloud-front">
              <i /><i /><i /><i /><i /><i />
            </div>
          </div>
          {showSkip && (
            <button className="meteor-skip" type="button" onClick={completeIntro}>
              Skip intro
            </button>
          )}
        </div>
      )}
    </div>
  );
}
