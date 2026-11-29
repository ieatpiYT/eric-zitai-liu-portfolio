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
  cloudBillowMs: 2600,
  cloudBillowOffsetMs: 280,
  maxDpr: 1.5,
  cloudEdgeAmplitude: 18,
  meteorStart: { x: 720, y: 245 },
  meteorImpact: { x: 520, y: 690 },
  meteorStartScale: 0.22,
  meteorImpactScale: 3.2,
} as const;

type Stage = "idle" | "preparing" | "approach" | "impact" | "wipe" | "reduced" | "done";
type Viewport = { width: number; height: number; dpr: number };
type EdgePoint = { x: number; y: number };
type WipeGeometry = { edge: EdgePoint[]; edgePath: string; cloudPath: string; scenePath: string };

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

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

function makeWipeGeometry(progress: number, viewport: Viewport, cloudLayer = 0): WipeGeometry {
  const scale = Math.max(viewport.width / 1000, viewport.height / 1000);
  const offsetY = (viewport.height - scale * 1000) / 2;
  const visibleTop = -offsetY / scale;
  const visibleHeight = viewport.height / scale;
  const normalizedProgress = clamp(progress);
  const layerProgress = clamp(normalizedProgress * (cloudLayer === 0 ? 1 : cloudLayer) + (cloudLayer === 0 ? 0 : (1 - cloudLayer) * 0.12));
  const base = visibleTop - 15 + normalizedProgress * (visibleHeight + 30);
  const layerBase = visibleTop - 30 + layerProgress * (visibleHeight + 60);
  const edgeBase = cloudLayer === 0 ? base : layerBase;
  const edgeProgress = cloudLayer === 0 ? normalizedProgress : layerProgress;
  const edge: EdgePoint[] = [];

  for (let x = 0; x <= 1000; x += 20) {
    const wave =
      Math.sin(x * 0.024 + edgeProgress * 7.5) * INTRO_CONFIG.cloudEdgeAmplitude * 0.58 +
      Math.sin(x * 0.052 - edgeProgress * 5.2) * INTRO_CONFIG.cloudEdgeAmplitude * 0.27 +
      Math.sin(x * 0.011 + edgeProgress * 10.1) * INTRO_CONFIG.cloudEdgeAmplitude * 0.15;
    edge.push({ x, y: edgeBase + wave });
  }

  const edgePath = edge
    .map((point, index) => `${index === 0 ? "M" : "L"} ${formatNumber(point.x)} ${formatNumber(point.y)}`)
    .join(" ");
  const scenePath = `${edgePath} L 1000 ${formatNumber(visibleTop + visibleHeight + 220)} L 0 ${formatNumber(visibleTop + visibleHeight + 220)} Z`;
  const cloudBaseline = layerBase - 8;
  const puffCenters = Array.from({ length: 12 }, (_, index) => {
    const center = -50 + index * 100;
    const radius =
      35 +
      Math.abs(Math.sin(center * 0.013 + layerProgress * 4 + cloudLayer)) * 8 +
      Math.abs(Math.sin(center * 0.031 - layerProgress * 5)) * 3;
    return { center, radius };
  });
  const upperEdge = puffCenters
    .map(({ center, radius }, index) => {
      const start = center - radius;
      const end = center + radius;
      return index === 0
        ? `M ${formatNumber(start)} ${formatNumber(cloudBaseline)} Q ${formatNumber(center)} ${formatNumber(cloudBaseline - radius * 2)} ${formatNumber(end)} ${formatNumber(cloudBaseline)}`
        : `L ${formatNumber(start)} ${formatNumber(cloudBaseline)} Q ${formatNumber(center)} ${formatNumber(cloudBaseline - radius * 2)} ${formatNumber(end)} ${formatNumber(cloudBaseline)}`;
    })
    .join(" ");
  const cloudPath = [
    upperEdge,
    `L 1000 ${formatNumber(edge[edge.length - 1].y)}`,
    [...edge].reverse().map((point) => `L ${formatNumber(point.x)} ${formatNumber(point.y)}`).join(" "),
    "Z",
  ].join(" ");

  return { edge, edgePath, cloudPath, scenePath };
}

function makeSiteClipPath(geometry: WipeGeometry, viewport: Viewport) {
  const scale = Math.max(viewport.width / 1000, viewport.height / 1000);
  const offsetX = (viewport.width - scale * 1000) / 2;
  const offsetY = (viewport.height - scale * 1000) / 2;
  const toPercent = (point: EdgePoint) => {
    const x = ((point.x * scale + offsetX) / viewport.width) * 100;
    const y = ((point.y * scale + offsetY) / viewport.height) * 100;
    return `${formatNumber(x)}% ${formatNumber(y)}%`;
  };

  const edge = [...geometry.edge].reverse().map(toPercent);
  return `polygon(0% 0%, 100% 0%, ${edge.join(", ")}, 0% ${toPercent(geometry.edge[0]).split(" ")[1]})`;
}

function makeBurstPath(cx: number, cy: number, points = 36) {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2;
    const radius = index % 2 === 0 ? 152 : 96;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    return `${index === 0 ? "M" : "L"} ${formatNumber(x)} ${formatNumber(y)}`;
  }).join(" ") + " Z";
}

function cloudShape(progress: number, layer: number) {
  const geometry = makeWipeGeometry(progress, { width: 1000, height: 1000, dpr: 1 }, layer);
  return geometry.cloudPath;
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
  const [dpr, setDpr] = useState(1);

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
    let timeline: gsap.core.Timeline | null = null;
    let reducedTween: gsap.core.Tween | null = null;
    let startupTimeout = 0;
    let watchdogInterval = 0;
    let resizeTimeout = 0;
    let startFrame = 0;
    let startedAt = 0;
    let lastProgressAt = 0;
    let currentViewport = measureViewport();
    let wipeProgress = 0;
    let previousOverflow = "";
    let previousHtmlOverflow = "";
    let previousClipPath = "";
    let previousOpacity = "";
    let scrollLocked = false;
    const ambientTweens: gsap.core.Tween[] = [];

    const restorePage = () => {
      if (scrollLocked) {
        document.body.style.overflow = previousOverflow;
        document.documentElement.style.overflow = previousHtmlOverflow;
        scrollLocked = false;
      }
      site.style.clipPath = previousClipPath;
      site.style.opacity = previousOpacity;
    };

    const cleanup = () => {
      if (cancelled) return;
      cancelled = true;
      if (timeline) timeline.kill();
      if (reducedTween) reducedTween.kill();
      ambientTweens.forEach((tween) => tween.kill());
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
    const refreshWipe = (progress: number) => {
      const current = intro.querySelector<SVGPathElement>("#meteor-scene-clip path");
      const frontCloud = intro.querySelector<SVGPathElement>("#meteor-cloud-front");
      const middleCloud = intro.querySelector<SVGPathElement>("#meteor-cloud-middle");
      const rearCloud = intro.querySelector<SVGPathElement>("#meteor-cloud-rear");
      const frontShade = intro.querySelector<SVGPathElement>("#meteor-cloud-front-shade");
      const edgeHighlight = intro.querySelector<SVGPathElement>("#meteor-cloud-edge");
      if (!current || !frontCloud || !middleCloud || !rearCloud || !frontShade || !edgeHighlight) {
        throw new Error("The SVG cloud wipe is missing a required layer.");
      }

      wipeProgress = clamp(progress);
      const front = makeWipeGeometry(wipeProgress, currentViewport);
      const middle = makeWipeGeometry(wipeProgress, currentViewport, 0.93);
      const rear = makeWipeGeometry(wipeProgress, currentViewport, 0.84);
      current.setAttribute("d", front.scenePath);
      frontCloud.setAttribute("d", front.cloudPath);
      frontShade.setAttribute("d", front.cloudPath);
      middleCloud.setAttribute("d", middle.cloudPath);
      rearCloud.setAttribute("d", rear.cloudPath);
      edgeHighlight.setAttribute("d", front.edgePath);
      site.style.clipPath =
        wipeProgress >= 0.999
          ? "inset(0)"
          : makeSiteClipPath(front, currentViewport);

      const middleGroup = intro.querySelector<SVGGElement>("#meteor-cloud-mid-layer");
      const rearGroup = intro.querySelector<SVGGElement>("#meteor-cloud-back-layer");
      if (middleGroup) gsap.set(middleGroup, { x: -24 + wipeProgress * 46 });
      if (rearGroup) gsap.set(rearGroup, { x: 22 - wipeProgress * 40 });
    };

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
          setDpr(currentViewport.dpr);
          if (wipeProgress > 0) refreshWipe(wipeProgress);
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
    setDpr(currentViewport.dpr);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    startupTimeout = window.setTimeout(() => {
      console.error("The comic intro did not initialize within the startup limit.");
      completeIntro();
    }, INTRO_CONFIG.startupTimeoutMs);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      site.style.opacity = "0.78";
      setStage("reduced");
      if (startupTimeout) window.clearTimeout(startupTimeout);
      startupTimeout = 0;
      reducedTween = gsap.to(site, {
        opacity: 1,
        duration: INTRO_CONFIG.reducedMotionMs / 1000,
        ease: "power2.out",
        onComplete: completeIntro,
      });
      return cleanup;
    }

    try {
      const sceneClip = intro.querySelector<SVGPathElement>("#meteor-scene-clip path");
      const meteor = intro.querySelector<SVGGElement>("#meteor-comet");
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
      const cloudWipe = intro.querySelector<SVGGElement>("#meteor-clouds");
      const cloudMid = intro.querySelector<SVGGElement>("#meteor-cloud-mid-layer");
      const cloudBack = intro.querySelector<SVGGElement>("#meteor-cloud-back-layer");

      if (
        !sceneClip ||
        !meteor ||
        !warmTint ||
        !speedLines ||
        !farMountains ||
        !nearMountains ||
        !grass ||
        !impactFrame ||
        !shockwave ||
        !radialLines ||
        !titleCard ||
        !sunRays ||
        !skyClouds ||
        !camera ||
        !cloudWipe ||
        !cloudMid ||
        !cloudBack
      ) {
        throw new Error("The inline comic scene is incomplete.");
      }

      previousOverflow = document.body.style.overflow;
      previousHtmlOverflow = document.documentElement.style.overflow;
      previousClipPath = site.style.clipPath;
      previousOpacity = site.style.opacity;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      scrollLocked = true;
      site.style.clipPath = "inset(0 0 100% 0)";

      gsap.set(meteor, {
        x: INTRO_CONFIG.meteorStart.x,
        y: INTRO_CONFIG.meteorStart.y,
        scale: INTRO_CONFIG.meteorStartScale,
        rotation: 132,
        transformOrigin: "0px 0px",
      });
      gsap.set([shockwave, impactFrame, radialLines], {
        transformOrigin: `${INTRO_CONFIG.meteorImpact.x}px ${INTRO_CONFIG.meteorImpact.y}px`,
      });
      gsap.set(shockwave, { opacity: 0, scale: 0.05 });
      gsap.set(radialLines, { opacity: 0, scale: 0.12 });
      gsap.set(titleCard, { transformOrigin: "500px 500px" });
      gsap.set(speedLines, { opacity: 0.14 });
      gsap.set([cloudWipe, cloudMid, cloudBack], { opacity: 1 });
      gsap.set(sceneClip, { attr: { d: "M 0 0 L 1000 0 L 1000 1200 L 0 1200 Z" } });

      const approach = { progress: 0 };
      const wipe = { progress: 0 };
      const impactAt = INTRO_CONFIG.approachMs / 1000;
      const bangAt = impactAt;
      const wipeAt =
        impactAt +
        INTRO_CONFIG.impactFrameMs / 1000 +
        INTRO_CONFIG.shockwaveMs / 1000 +
        INTRO_CONFIG.titleHoldMs / 1000;

      timeline = gsap.timeline({
        paused: true,
        onUpdate: () => {
          lastProgressAt = performance.now();
        },
        onComplete: completeIntro,
      });
      timeline.to(
        meteor,
        {
          x: INTRO_CONFIG.meteorImpact.x,
          y: INTRO_CONFIG.meteorImpact.y,
          scale: INTRO_CONFIG.meteorImpactScale,
          duration: INTRO_CONFIG.approachMs / 1000,
          ease: "expo.in",
        },
        0,
      );
      timeline.to(
        approach,
        {
          progress: 1,
          duration: INTRO_CONFIG.approachMs / 1000,
          ease: "expo.in",
          onUpdate: () => {
            const progress = approach.progress;
            gsap.set(warmTint, { opacity: 0.48 * progress });
            gsap.set(speedLines, { opacity: 0.12 + progress * 0.74, scale: 0.62 + progress * 0.56 });
            gsap.set(farMountains, { x: -progress * 10 });
            gsap.set(nearMountains, { x: progress * 18 });
            gsap.set(grass, { x: progress * 24 });
          },
        },
        0,
      );
      timeline.to(
        impactFrame,
        {
          opacity: 1,
          duration: INTRO_CONFIG.impactFrameMs / 1000,
          ease: "steps(1)",
        },
        bangAt,
      );
      timeline.call(() => setStage("impact"), [], bangAt);
      timeline.to(
        impactFrame,
        {
          opacity: 0,
          duration: INTRO_CONFIG.impactFrameFadeMs / 1000,
          ease: "power1.out",
        },
        bangAt + INTRO_CONFIG.impactFrameMs / 1000,
      );
      timeline.set(shockwave, { scale: 0.05, opacity: 0.95 }, bangAt);
      timeline.to(
        shockwave,
        {
          scale: 4.2,
          opacity: 0,
          duration: INTRO_CONFIG.shockwaveMs / 1000,
          ease: "expo.out",
        },
        bangAt,
      );
      timeline.set(radialLines, { scale: 0.12, opacity: 0.95 }, bangAt);
      timeline.to(
        radialLines,
        {
          scale: 1.5,
          opacity: 0,
          duration: INTRO_CONFIG.shockwaveMs / 1000,
          ease: "expo.out",
        },
        bangAt,
      );
      timeline.to(
        camera,
        {
          keyframes: [
            { x: 11, y: -7, duration: INTRO_CONFIG.impactShakeStepsMs[0] / 1000 },
            { x: -8, y: 6, duration: INTRO_CONFIG.impactShakeStepsMs[1] / 1000 },
            { x: 6, y: -4, duration: INTRO_CONFIG.impactShakeStepsMs[2] / 1000 },
            { x: -3, y: 2, duration: INTRO_CONFIG.impactShakeStepsMs[3] / 1000 },
            { x: 0, y: 0, duration: INTRO_CONFIG.impactShakeStepsMs[4] / 1000 },
          ],
          duration: INTRO_CONFIG.impactShakeMs / 1000,
          ease: "power2.out",
        },
        bangAt,
      );
      timeline.to(meteor, { opacity: 0, duration: INTRO_CONFIG.impactFrameFadeMs / 1000, ease: "power2.out" }, bangAt);
      timeline.fromTo(
        titleCard,
        { opacity: 0, scale: 1.7, y: 22 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: INTRO_CONFIG.titleCardMs / 1000,
          ease: "back.out(1.7)",
        },
        bangAt + INTRO_CONFIG.titleEnterDelayMs / 1000,
      );
      timeline.to(
        titleCard,
        { opacity: 0, duration: INTRO_CONFIG.titleFadeMs / 1000, ease: "power2.in" },
        wipeAt - INTRO_CONFIG.titleFadeLeadMs / 1000,
      );
      timeline.to(
        wipe,
        {
          progress: 1,
          duration: INTRO_CONFIG.wipeMs / 1000,
          ease: "power2.inOut",
          onStart: () => setStage("wipe"),
          onUpdate: () => refreshWipe(wipe.progress),
        },
        wipeAt,
      );
      timeline.to(
        [cloudWipe, cloudMid, cloudBack],
        {
          opacity: 0,
          duration: INTRO_CONFIG.cloudFadeMs / 1000,
          ease: "power2.out",
        },
        wipeAt + INTRO_CONFIG.wipeMs / 1000,
      );

      ambientTweens.push(
        gsap.to(sunRays, {
          rotation: 360,
          duration: INTRO_CONFIG.sunRayLoopMs / 1000,
          repeat: -1,
          ease: "none",
          transformOrigin: "520px 555px",
        }),
        gsap.to(skyClouds, {
          x: 34,
          duration: INTRO_CONFIG.skyCloudLoopMs / 1000,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }),
      );
      intro.querySelectorAll<SVGGElement>(".meteor-billow").forEach((cloud, index) => {
        ambientTweens.push(
          gsap.to(cloud, {
            y: index % 2 === 0 ? 8 : -7,
            scaleY: index % 2 === 0 ? 1.035 : 0.97,
            duration: INTRO_CONFIG.cloudBillowMs / 1000 + index * INTRO_CONFIG.cloudBillowOffsetMs / 1000,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
            transformOrigin: "center center",
          }),
        );
      });

      setStage("approach");
      startFrame = window.requestAnimationFrame(() => {
        if (cancelled || completedRef.current || !timeline) return;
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
  const showSkip = stage === "preparing" || stage === "approach" || stage === "impact" || stage === "wipe";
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
          onClick={stage === "approach" || stage === "impact" ? completeIntro : undefined}
          role="presentation"
        >
          <svg
            className="meteor-art"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="xMidYMid slice"
            data-dpr={dpr}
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
              <radialGradient id="meteor-comet-core">
                <stop offset="0" stopColor="#fffef0" />
                <stop offset=".42" stopColor="#fff7c0" />
                <stop offset="1" stopColor="#ff9d47" stopOpacity=".15" />
              </radialGradient>
              <radialGradient id="meteor-cloud-light">
                <stop offset="0" stopColor="#fffdf3" />
                <stop offset="1" stopColor="#ffcc9b" stopOpacity=".3" />
              </radialGradient>
              <pattern id="meteor-halftone" width="17" height="17" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.15" fill="#152d45" opacity=".3" />
              </pattern>
              <clipPath id="meteor-scene-clip">
                <path d="M 0 0 L 1000 0 L 1000 1200 L 0 1200 Z" />
              </clipPath>
            </defs>
            <g id="meteor-camera">
              <g id="meteor-scene-art" clipPath="url(#meteor-scene-clip)">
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

              <g id="meteor-speed-lines" fill="none" stroke="#fff4dd" strokeLinecap="round" opacity=".15" transform="rotate(-48 500 450)">
                <path d="M110 100h190M70 154h260M25 214h275M130 267h173M43 327h222" strokeWidth="5" />
                <path d="M180 61h111M215 365h167M2 394h190" stroke="#ff6f80" strokeWidth="3" />
              </g>

              <g id="meteor-comet">
                <path d="M-330 0C-270-48-228-56-184-43c47 14 75-24 119-13 30 8 41 28 75 29l24 7-24 21c-40-7-61 24-105 11-43-13-72 20-120 9-37-8-72-19-115-21Z" fill="url(#meteor-flame-magenta)" />
                <path d="M-275 0c62-39 99-26 143-24 43 2 72-26 111-13 28 9 47 26 82 29l18 8-22 10c-38-3-60 17-96 12-49-7-72 15-119 9-45-6-75-16-117-31Z" fill="url(#meteor-flame-orange)" />
                <path d="M-230 1c54-21 91-12 130-16 46-5 72-18 106-7 26 9 43 21 68 24l16 7-16 8c-30-2-53 8-81 7-46-2-76 9-120 1-39-7-67-11-103-24Z" fill="#ffe064" />
                <path d="M-187 1c48-16 75-7 113-13 34-5 65-6 91 5 18 7 28 13 47 17-29 2-51 9-79 9-40 0-69 4-104-1-26-4-44-8-68-17Z" fill="#fff4ad" />
                <path d="M-143 0c37-13 67-8 97-11 38-4 62-2 86 8-25 8-52 10-80 8-39-2-69 4-103-5Z" fill="url(#meteor-comet-core)" />
                <path d="M-110-4c28-9 60-7 83-4 23 3 39 5 55 12-21 8-48 5-72 3-24-2-43 1-66-11Z" fill="#fffce1" opacity=".94" />
                <path d="M-34-23c17-17 25-31 43-37-4 19 2 27 9 38 15-8 27-12 41-11-8 14-8 22-6 34 14 0 23 5 31 16-17 0-24 5-33 16-10-10-20-14-34-14-4 17-12 26-28 35 2-19-2-30-12-42-15 9-27 10-44 7 14-10 20-19 24-34-11-2-20-5-29-15 15 0 26-1 38 7Z" fill="url(#meteor-flame-orange)" stroke="#fff1aa" strokeWidth="4" />
                <circle cx="0" cy="0" r="25" fill="url(#meteor-comet-core)" />
                <circle cx="2" cy="-2" r="9" fill="#fffef5" />
                <path d="M-21-13c8-13 22-18 34-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9" />
                <path d="M-260-29c59 4 95 19 147 12M-233 30c54-19 91-21 130-9M-170-51c41 18 79 25 110 17" fill="none" stroke="#ffc3e0" strokeWidth="4" strokeLinecap="round" opacity=".78" />
              </g>

              <g id="meteor-impact-frame" opacity="0">
                <path d={makeBurstPath(520, 690)} fill="#fff2b0" stroke="#fffef1" strokeWidth="13" />
                <path d={makeBurstPath(520, 690, 18)} fill="#ff6c73" opacity=".62" />
              </g>
              <circle id="meteor-shockwave" cx="520" cy="690" r="105" fill="none" stroke="#fff6c9" strokeWidth="13" opacity="0" />
              <g id="meteor-radial-lines" fill="none" stroke="#fff3d4" strokeWidth="9" strokeLinecap="round" opacity="0">
                {Array.from({ length: 28 }, (_, index) => {
                  const angle = (index / 28) * Math.PI * 2;
                  const x1 = 520 + Math.cos(angle) * 180;
                  const y1 = 690 + Math.sin(angle) * 180;
                  const x2 = 520 + Math.cos(angle) * 330;
                  const y2 = 690 + Math.sin(angle) * 330;
                  return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} />;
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

            <g id="meteor-cloud-back-layer" className="meteor-billow" opacity="0">
              <path id="meteor-cloud-rear" d={cloudShape(0, 0.84)} fill="#8099b1" stroke="#4d6787" strokeWidth="13" />
              <path d={cloudShape(0, 0.84)} transform="translate(0 -17)" fill="none" stroke="#e5edf0" strokeWidth="8" opacity=".72" />
            </g>
            <g id="meteor-cloud-mid-layer" className="meteor-billow" opacity="0">
              <path id="meteor-cloud-middle" d={cloudShape(0, 0.93)} fill="#a7c0cc" stroke="#5d7996" strokeWidth="13" />
              <path d={cloudShape(0, 0.93)} transform="translate(0 -18)" fill="none" stroke="#fff2d6" strokeWidth="9" opacity=".84" />
            </g>
            <g id="meteor-clouds" className="meteor-billow" opacity="0">
              <path id="meteor-cloud-front-shade" d={cloudShape(0, 0)} transform="translate(0 24)" fill="#9aabc1" stroke="#4d6481" strokeWidth="15" />
              <path id="meteor-cloud-front" d={cloudShape(0, 0)} fill="#dbe8e8" stroke="#6b8197" strokeWidth="11" />
              <path id="meteor-cloud-edge" d="M0 0" fill="none" stroke="#fff8e4" strokeWidth="11" strokeLinecap="round" opacity=".94" />
              <path d="M44 -42h160M310 -61h90M655 -32h180M810 -72h100" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".76" />
              <path d="M68 45h90M410 56h132M750 40h120" fill="none" stroke="#f8bdc9" strokeWidth="5" strokeLinecap="round" opacity=".68" />
            </g>
          </svg>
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
