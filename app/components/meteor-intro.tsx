"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

const SESSION_KEY = "eric-portfolio-meteor-intro-played";

const INTRO_CONFIG = {
  landscapeSrc: "/meteor-landscape.jpg",
  rockTextureSrc: "/meteor-rock.jpg",
  millisecondsPerSecond: 1000,
  meteorApproachMs: 3800,
  impactSettleMs: 350,
  cloudWipeMs: 2300,
  imageLoadTimeoutMs: 1500,
  animationWatchdogMs: 1500,
  watchdogPollMs: 400,
  resizeDebounceMs: 100,
  impactBloomMs: 260,
  impactShakeMs: 350,
  impactShakePx: 4,
  impactRumbleXMs: 27,
  impactRumbleYMs: 31,
  impactDustDelayMs: 80,
  impactDustSpreadMs: 650,
  flameFlickerMs: 43,
  smokeDriftMs: 2800,
  smokeFadeMs: 1050,
  dustFadeMs: 1150,
  frameRate: 60,
  maxDpr: 1.5,
  maxMaskWidth: 540,
  cloudTextureWidth: 512,
  cloudTextureHeight: 176,
  cloudFeatherPx: 78,
  cloudEdgeVariationPx: 62,
  cloudFadeStart: 0.84,
  cloudFadeEnd: 1,
  particles: {
    trail: 58,
    smoke: 25,
    dust: 30,
    rockGrains: 34,
  },
} as const;

const WIPE_START_MS = INTRO_CONFIG.meteorApproachMs + INTRO_CONFIG.impactSettleMs;
const INTRO_DURATION_MS = WIPE_START_MS + INTRO_CONFIG.cloudWipeMs;

type Stage = "idle" | "preparing" | "approach" | "impact" | "wipe" | "done";

type FlameParticle = {
  lag: number;
  lateral: number;
  size: number;
  phase: number;
  heat: number;
};

type SmokeParticle = {
  lag: number;
  lateral: number;
  size: number;
  phase: number;
};

type DustParticle = {
  angle: number;
  distance: number;
  size: number;
  phase: number;
};

type RockGrain = {
  x: number;
  y: number;
  radius: number;
  shade: number;
  alpha: number;
  phase: number;
};

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(value: number) {
  const progress = clamp(value);
  return progress * progress * (3 - 2 * progress);
}

function randomValues<T>(count: number, seed: number, create: (random: () => number) => T): T[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  return Array.from({ length: count }, () => create(random));
}

function hashNoise(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453;
  return value - Math.floor(value);
}

function valueNoise(x: number, y: number, scale: number) {
  const gridX = x / scale;
  const gridY = y / scale;
  const x0 = Math.floor(gridX);
  const y0 = Math.floor(gridY);
  const tx = gridX - x0;
  const ty = gridY - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const top = hashNoise(x0, y0) * (1 - sx) + hashNoise(x0 + 1, y0) * sx;
  const bottom = hashNoise(x0, y0 + 1) * (1 - sx) + hashNoise(x0 + 1, y0 + 1) * sx;
  return top * (1 - sy) + bottom * sy;
}

function createLandscapeLayer(image: HTMLImageElement, width: number, height: number, ratio: number) {
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(width * ratio);
  layer.height = Math.ceil(height * ratio);
  const context = layer.getContext("2d");
  if (!context) throw new Error("Could not create the landscape image layer.");

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  );

  const grade = context.createLinearGradient(0, 0, 0, height);
  grade.addColorStop(0, "rgba(18, 30, 42, 0.08)");
  grade.addColorStop(0.55, "rgba(246, 165, 94, 0.04)");
  grade.addColorStop(1, "rgba(37, 24, 13, 0.12)");
  context.fillStyle = grade;
  context.fillRect(0, 0, width, height);
  return layer;
}

function createCloudTexture() {
  const width = INTRO_CONFIG.cloudTextureWidth;
  const height = INTRO_CONFIG.cloudTextureHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the cloud texture.");

  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    const vertical = Math.sqrt(clamp(Math.min(y, height - 1 - y) / 34));
    for (let x = 0; x < width; x += 1) {
      const density =
        valueNoise(x, y, 128) * 0.49 +
        valueNoise(x, y, 48) * 0.27 +
        valueNoise(x, y, 18) * 0.16 +
        valueNoise(x, y, 7) * 0.08;
      const mass = smoothstep((density - 0.4) / 0.27) * vertical;
      const index = (y * width + x) * 4;
      const shade = Math.round(196 + density * 46);
      image.data[index] = shade;
      image.data[index + 1] = Math.min(255, shade + 4);
      image.data[index + 2] = Math.min(255, shade + 8);
      image.data[index + 3] = Math.round(mass * 224);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function drawPhotoAtmosphere(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
) {
  if (elapsed < INTRO_CONFIG.meteorApproachMs * 0.24) return;
  const progress = clamp(elapsed / INTRO_CONFIG.meteorApproachMs);
  const lightX = width * (0.72 - progress * 0.2);
  const lightY = height * (0.13 + progress * 0.55);
  const radius = Math.max(width, height) * (0.03 + progress * 0.3);
  const opacity = 0.06 + progress * 0.2;
  const light = context.createRadialGradient(lightX, lightY, 0, lightX, lightY, radius);
  light.addColorStop(0, `rgba(255, 195, 116, ${opacity})`);
  light.addColorStop(0.32, `rgba(255, 126, 67, ${opacity * 0.42})`);
  light.addColorStop(1, "rgba(238, 93, 46, 0)");
  context.save();
  context.globalCompositeOperation = "screen";
  context.fillStyle = light;
  context.fillRect(lightX - radius, lightY - radius, radius * 2, radius * 2);
  context.restore();
}

function drawRock(
  context: CanvasRenderingContext2D,
  radius: number,
  shape: number[],
  grains: RockGrain[],
  texture: HTMLImageElement,
) {
  context.save();
  context.beginPath();
  shape.forEach((pointRadius, index) => {
    const angle = (index / shape.length) * Math.PI * 2;
    const x = Math.cos(angle) * radius * pointRadius;
    const y = Math.sin(angle) * radius * pointRadius;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.shadowColor = "rgba(255, 115, 49, 0.9)";
  context.shadowBlur = Math.max(8, radius * 1.7);
  const surface = context.createLinearGradient(-radius, -radius, radius, radius);
  surface.addColorStop(0, "#f5a65f");
  surface.addColorStop(0.24, "#7f5543");
  surface.addColorStop(0.68, "#302d30");
  surface.addColorStop(1, "#171b20");
  context.fillStyle = surface;
  context.fill();
  context.shadowBlur = 0;
  context.clip();

  context.globalCompositeOperation = "multiply";
  context.globalAlpha = 0.88;
  context.drawImage(
    texture,
    texture.naturalWidth * 0.33,
    texture.naturalHeight * 0.29,
    texture.naturalWidth * 0.41,
    texture.naturalHeight * 0.59,
    -radius,
    -radius,
    radius * 2,
    radius * 2,
  );
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";

  for (const grain of grains) {
    context.beginPath();
    context.arc(grain.x * radius, grain.y * radius, grain.radius * radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(${grain.shade}, ${grain.shade - 4}, ${grain.shade - 7}, ${grain.alpha})`;
    context.fill();
  }

  for (const crater of grains.slice(0, 8)) {
    const x = crater.x * radius;
    const y = crater.y * radius;
    const size = crater.radius * radius * 2;
    const bevel = context.createRadialGradient(x - size * 0.22, y - size * 0.22, 0, x, y, size);
    bevel.addColorStop(0, "rgba(235, 181, 133, 0.26)");
    bevel.addColorStop(0.55, "rgba(16, 17, 18, 0.45)");
    bevel.addColorStop(1, "rgba(8, 10, 12, 0)");
    context.beginPath();
    context.ellipse(x, y, size, size * 0.7, crater.phase ?? 0, 0, Math.PI * 2);
    context.fillStyle = bevel;
    context.fill();
  }
  context.restore();

  context.save();
  context.beginPath();
  shape.forEach((pointRadius, index) => {
    const angle = (index / shape.length) * Math.PI * 2;
    const x = Math.cos(angle) * radius * pointRadius;
    const y = Math.sin(angle) * radius * pointRadius;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
  context.clip();
  const hotEdge = context.createLinearGradient(radius * 0.1, 0, radius, 0);
  hotEdge.addColorStop(0, "rgba(255, 106, 39, 0)");
  hotEdge.addColorStop(0.5, "rgba(255, 147, 54, 0.35)");
  hotEdge.addColorStop(1, "rgba(255, 246, 199, 0.96)");
  context.fillStyle = hotEdge;
  context.fillRect(radius * 0.05, -radius, radius, radius * 2);
  context.restore();

  context.save();
  context.beginPath();
  for (let index = 0; index < shape.length; index += 1) {
    const angle = (index / shape.length) * Math.PI * 2;
    const nextAngle = ((index + 1) / shape.length) * Math.PI * 2;
    if (Math.cos(angle) < 0.2 && Math.cos(nextAngle) < 0.2) continue;
    context.moveTo(Math.cos(angle) * radius * shape[index], Math.sin(angle) * radius * shape[index]);
    context.lineTo(
      Math.cos(nextAngle) * radius * shape[(index + 1) % shape.length],
      Math.sin(nextAngle) * radius * shape[(index + 1) % shape.length],
    );
  }
  context.strokeStyle = "rgba(255, 192, 106, 0.82)";
  context.lineWidth = Math.max(1, radius * 0.12);
  context.shadowColor = "#ff843d";
  context.shadowBlur = radius;
  context.stroke();
  context.restore();

  const core = context.createRadialGradient(radius * 0.49, -radius * 0.08, 0, radius * 0.49, 0, radius * 0.72);
  core.addColorStop(0, "rgba(255, 255, 236, 1)");
  core.addColorStop(0.18, "rgba(255, 235, 173, 0.94)");
  core.addColorStop(0.56, "rgba(255, 133, 52, 0.38)");
  core.addColorStop(1, "rgba(255, 100, 34, 0)");
  context.beginPath();
  context.ellipse(radius * 0.42, 0, radius * 0.68, radius * 0.48, 0, 0, Math.PI * 2);
  context.fillStyle = core;
  context.fill();
}

function drawMeteor(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  particles: FlameParticle[],
  smoke: SmokeParticle[],
  shape: number[],
  grains: RockGrain[],
  rockTexture: HTMLImageElement,
) {
  if (elapsed >= INTRO_CONFIG.meteorApproachMs) return;
  const progress = clamp(elapsed / INTRO_CONFIG.meteorApproachMs);
  const travel = progress ** 1.85;
  const startX = width * 0.76;
  const startY = height * 0.13;
  const impactX = width * 0.53;
  const impactY = height * 0.68;
  const x = startX + (impactX - startX) * travel;
  const y = startY + (impactY - startY) * travel;
  const directionX = impactX - startX;
  const directionY = impactY - startY;
  const angle = Math.atan2(directionY, directionX);
  const radius = 2.2 + Math.min(width, height) * 0.038 * travel;
  const tailLength = width * (0.105 + travel * 0.16);
  const flickerTime = elapsed / INTRO_CONFIG.flameFlickerMs;

  context.save();
  context.globalCompositeOperation = "screen";
  const atmosphere = context.createRadialGradient(x, y, 0, x, y, tailLength * 0.42);
  atmosphere.addColorStop(0, `rgba(255, 197, 117, ${0.23 + progress * 0.35})`);
  atmosphere.addColorStop(0.35, `rgba(255, 97, 44, ${0.12 + progress * 0.16})`);
  atmosphere.addColorStop(1, "rgba(255, 72, 32, 0)");
  context.fillStyle = atmosphere;
  context.fillRect(x - tailLength * 0.42, y - tailLength * 0.42, tailLength * 0.84, tailLength * 0.84);
  context.restore();

  context.save();
  context.translate(x, y);
  context.rotate(angle);
  const fire = context.createLinearGradient(-tailLength, 0, radius * 0.8, 0);
  fire.addColorStop(0, "rgba(119, 49, 52, 0)");
  fire.addColorStop(0.28, "rgba(197, 70, 43, 0.12)");
  fire.addColorStop(0.63, "rgba(255, 105, 45, 0.58)");
  fire.addColorStop(0.86, "rgba(255, 189, 91, 0.92)");
  fire.addColorStop(1, "rgba(255, 251, 224, 0.96)");

  const plumeSections = Array.from({ length: 19 }, (_, index) => {
    const along = index / 18;
    return {
      x: -tailLength + tailLength * along,
      y: Math.sin(along * 17 + flickerTime * 0.55) * (2 + progress * 8) * (1 - along * 0.35),
      thickness:
        (4 + radius * (1.1 + progress * 0.6)) *
        Math.pow(along, 0.68) *
        (0.78 + Math.sin(along * 31 + flickerTime) * 0.22),
    };
  });
  context.beginPath();
  plumeSections.forEach((section, index) => {
    if (index === 0) context.moveTo(section.x, section.y - section.thickness);
    else context.lineTo(section.x, section.y - section.thickness);
  });
  for (let index = plumeSections.length - 1; index >= 0; index -= 1) {
    const section = plumeSections[index];
    context.lineTo(section.x, section.y + section.thickness);
  }
  context.closePath();
  context.fillStyle = fire;
  context.shadowColor = "#ff7440";
  context.shadowBlur = 8 + radius * 1.3;
  context.fill();
  context.shadowBlur = 0;

  for (let filament = 0; filament < 5; filament += 1) {
    const wave = Math.sin(flickerTime + filament * 1.9) * (2 + radius * 0.42 + progress * 6);
    context.beginPath();
    context.moveTo(-tailLength, wave * 0.24);
    context.bezierCurveTo(
      -tailLength * 0.66,
      wave - filament * 1.8,
      -tailLength * 0.36,
      -wave + filament * 2.2,
      radius * 0.45,
      wave * 0.14,
    );
    context.strokeStyle = fire;
    context.lineWidth = Math.max(1, radius * (0.12 + (3 - filament) * 0.055));
    context.lineCap = "round";
    context.shadowColor = filament === 0 ? "#fff0a9" : "#ff7438";
    context.shadowBlur = 7 + progress * 12;
    context.stroke();
  }
  context.shadowBlur = 0;

  for (const particle of particles) {
    const shimmer = 0.38 + Math.abs(Math.sin(flickerTime + particle.phase)) * 0.62;
    const px = -tailLength * particle.lag;
    const py =
      particle.lateral * (3 + radius * 0.34) +
      Math.sin(flickerTime * 0.8 + particle.phase) * (1 + radius * 0.04);
    context.beginPath();
    context.ellipse(px, py, particle.size * (1 + progress), particle.size * 0.48, particle.phase, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, ${Math.round(92 + particle.heat * 135)}, ${Math.round(38 + particle.heat * 90)}, ${shimmer})`;
    context.shadowColor = particle.heat > 0.7 ? "#fff3c2" : "#ff6d36";
    context.shadowBlur = particle.size * 2.8;
    context.fill();
  }
  context.shadowBlur = 0;

  for (const puff of smoke) {
    const px = -tailLength * puff.lag;
    const py = puff.lateral * (8 + radius * 0.75) + Math.sin(flickerTime * 0.16 + puff.phase) * 7;
    const puffSize = puff.size * (0.55 + progress * 0.95);
    const alpha = clamp((progress * 0.52 + 0.12) * (1 - puff.lag * 0.42));
    const cloud = context.createRadialGradient(px, py, 1, px, py, puffSize);
    cloud.addColorStop(0, `rgba(219, 194, 172, ${alpha * 0.36})`);
    cloud.addColorStop(0.54, `rgba(114, 94, 84, ${alpha * 0.18})`);
    cloud.addColorStop(1, "rgba(75, 67, 65, 0)");
    context.beginPath();
    context.ellipse(px, py, puffSize, puffSize * 0.62, puff.phase, 0, Math.PI * 2);
    context.fillStyle = cloud;
    context.fill();
  }

  drawRock(context, radius, shape, grains, rockTexture);
  context.restore();
}

function drawImpact(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  dust: DustParticle[],
) {
  const age = elapsed - INTRO_CONFIG.meteorApproachMs;
  if (age < 0) return;

  const progress = clamp(age / INTRO_CONFIG.impactSettleMs);
  const impactX = width * 0.53;
  const impactY = height * 0.68;
  const bloomRadius = Math.max(width, height) * (0.09 + progress * 0.24);
  const bloomAlpha = Math.exp(-age / INTRO_CONFIG.impactBloomMs) * 0.32;
  const bloom = context.createRadialGradient(impactX, impactY, 0, impactX, impactY, bloomRadius);
  bloom.addColorStop(0, `rgba(255, 247, 221, ${bloomAlpha})`);
  bloom.addColorStop(0.26, `rgba(255, 180, 103, ${bloomAlpha * 0.52})`);
  bloom.addColorStop(1, "rgba(237, 96, 53, 0)");
  context.save();
  context.globalCompositeOperation = "screen";
  context.fillStyle = bloom;
  context.fillRect(impactX - bloomRadius, impactY - bloomRadius, bloomRadius * 2, bloomRadius * 2);
  context.restore();

  const dustAge = Math.max(0, age - INTRO_CONFIG.impactDustDelayMs);
  for (const particle of dust) {
    const distance =
      particle.distance *
      Math.max(width, height) *
      smoothstep(dustAge / INTRO_CONFIG.impactDustSpreadMs);
    const x = impactX + Math.cos(particle.angle) * distance;
    const y = impactY + Math.sin(particle.angle) * distance * 0.62;
    const alpha = Math.exp(-dustAge / INTRO_CONFIG.dustFadeMs) * (0.28 + progress * 0.3);
    const size = particle.size * (1 + progress * 1.4);
    const haze = context.createRadialGradient(x, y, 0, x, y, size * 4);
    haze.addColorStop(0, `rgba(229, 210, 187, ${alpha})`);
    haze.addColorStop(0.5, `rgba(176, 154, 134, ${alpha * 0.5})`);
    haze.addColorStop(1, "rgba(151, 131, 118, 0)");
    context.beginPath();
    context.arc(x, y, size * 4, 0, Math.PI * 2);
    context.fillStyle = haze;
    context.fill();
  }

  if (age < INTRO_CONFIG.smokeFadeMs) {
    const smokeOpacity = Math.exp(-age / INTRO_CONFIG.smokeFadeMs) * 0.22;
    const smokeRadius = Math.max(width, height) * (0.06 + smoothstep(age / INTRO_CONFIG.smokeDriftMs) * 0.2);
    const smoke = context.createRadialGradient(impactX, impactY, 2, impactX, impactY, smokeRadius);
    smoke.addColorStop(0, `rgba(221, 207, 190, ${smokeOpacity})`);
    smoke.addColorStop(0.55, `rgba(172, 162, 153, ${smokeOpacity * 0.58})`);
    smoke.addColorStop(1, "rgba(145, 137, 132, 0)");
    context.fillStyle = smoke;
    context.fillRect(impactX - smokeRadius, impactY - smokeRadius, smokeRadius * 2, smokeRadius * 2);
  }
}

export function MeteorIntro({
  children,
  onComplete,
}: {
  children: ReactNode;
  onComplete?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
    cleanupRef.current?.();
    cleanupRef.current = null;
    setStage("done");
    callbackRef.current?.();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    let sceneCanvas: HTMLCanvasElement | null = null;
    let sceneContext: CanvasRenderingContext2D | null = null;
    let maskCanvas: HTMLCanvasElement | null = null;
    let maskContext: CanvasRenderingContext2D | null = null;
    let maskPixels: ImageData | null = null;
    let maskBoundary: Float32Array | null = null;
    let photoLayer: HTMLCanvasElement | null = null;
    let cloudTexture: HTMLCanvasElement | null = null;
    let image: HTMLImageElement | null = null;
    let rockTexture: HTMLImageElement | null = null;
    const pendingImageLoads: Array<() => void> = [];
    let animationFrame = 0;
    let initializationTimeout = 0;
    let watchdogInterval = 0;
    let resizeTimeout = 0;
    let width = 1;
    let height = 1;
    let ratio = 1;
    let startTime = 0;
    let lastDrawTime = 0;
    let lastProgressTime = 0;
    let lockedScroll = false;
    let bodyOverflow = "";
    let htmlOverflow = "";
    let cancelled = false;
    let stageNow: Stage = "idle";

    const restoreScroll = () => {
      if (!lockedScroll) return;
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = htmlOverflow;
      lockedScroll = false;
    };

    const cleanup = () => {
      if (cancelled) return;
      cancelled = true;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      if (initializationTimeout) window.clearTimeout(initializationTimeout);
      if (watchdogInterval) window.clearInterval(watchdogInterval);
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      [...pendingImageLoads].forEach((cancelLoad) => cancelLoad());
      restoreScroll();
      if (cleanupRef.current === cleanup) cleanupRef.current = null;
    };

    cleanupRef.current = cleanup;

    const setCurrentStage = (nextStage: Stage) => {
      stageNow = nextStage;
      setStage(nextStage);
    };

    const onKeyDown = () => completeIntro();
    const onVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        startTime > 0 &&
        performance.now() - lastProgressTime > INTRO_CONFIG.animationWatchdogMs
      ) {
        console.error("The landscape intro animation stalled after the tab became visible.");
        completeIntro();
      }
    };
    const onResize = () => {
      if (resizeTimeout) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        try {
          resizeScene();
          if (startTime > 0) drawFrame(performance.now() - startTime);
        } catch (error) {
          console.error("The landscape intro could not resize its canvas.", error);
          completeIntro();
        }
      }, INTRO_CONFIG.resizeDebounceMs);
    };

    const resizeScene = () => {
      if (!canvas || !context || !sceneCanvas || !sceneContext || !maskCanvas || !maskContext || !image) {
        throw new Error("The landscape intro is missing a rendering resource.");
      }
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      ratio = Math.min(window.devicePixelRatio || 1, INTRO_CONFIG.maxDpr);
      const pixelWidth = Math.ceil(width * ratio);
      const pixelHeight = Math.ceil(height * ratio);
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      sceneCanvas.width = pixelWidth;
      sceneCanvas.height = pixelHeight;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      sceneContext.setTransform(ratio, 0, 0, ratio, 0, 0);

      photoLayer = createLandscapeLayer(image, width, height, ratio);
      const maskWidth = Math.min(INTRO_CONFIG.maxMaskWidth, Math.max(1, Math.ceil(width / 3)));
      const maskHeight = Math.max(1, Math.ceil((maskWidth * height) / width));
      maskCanvas.width = maskWidth;
      maskCanvas.height = maskHeight;
      maskPixels = maskContext.createImageData(maskWidth, maskHeight);
      maskBoundary = new Float32Array(maskWidth);
      for (let x = 0; x < maskWidth; x += 1) {
        const progressX = x / Math.max(1, maskWidth - 1);
        maskBoundary[x] =
          Math.sin(progressX * Math.PI * 5.2 + 0.4) * 0.55 +
          Math.sin(progressX * Math.PI * 13.7 + 2.1) * 0.28 +
          Math.sin(progressX * Math.PI * 29.4 + 0.8) * 0.17;
      }
    };

    const updateCloudMask = (progress: number) => {
      if (!maskPixels || !maskContext || !maskBoundary) {
        throw new Error("The cloud wipe mask is not ready.");
      }
      const boundary = progress * (height + 190) - 18;
      const feather = INTRO_CONFIG.cloudFeatherPx;
      const pixelHeight = height / maskPixels.height;
      const data = maskPixels.data;
      for (let y = 0; y < maskPixels.height; y += 1) {
        const cssY = (y + 0.5) * pixelHeight;
        for (let x = 0; x < maskPixels.width; x += 1) {
          const edge =
            boundary + maskBoundary[x] * INTRO_CONFIG.cloudEdgeVariationPx;
          const alpha = Math.round(
            smoothstep((cssY - edge + feather) / (feather * 2)) * 255,
          );
          const index = (y * maskPixels.width + x) * 4;
          data[index] = 255;
          data[index + 1] = 255;
          data[index + 2] = 255;
          data[index + 3] = alpha;
        }
      }
      maskContext.putImageData(maskPixels, 0, 0);
      return boundary;
    };

    const drawCloudBank = (target: CanvasRenderingContext2D, boundary: number, progress: number) => {
      if (!cloudTexture) throw new Error("The cloud bank texture is not ready.");
      const fade =
        1 -
        smoothstep(
          (progress - INTRO_CONFIG.cloudFadeStart) /
            (INTRO_CONFIG.cloudFadeEnd - INTRO_CONFIG.cloudFadeStart),
        );
      if (fade <= 0.005) return;

      const cloudHeight = Math.max(210, height * 0.34);
      target.save();
      target.globalAlpha = 0.88 * fade;
      target.drawImage(cloudTexture, 0, boundary - cloudHeight * 0.57, width, cloudHeight);
      target.globalAlpha = 0.34 * fade;
      target.drawImage(
        cloudTexture,
        0,
        boundary - cloudHeight * 0.34,
        width,
        cloudHeight * 1.16,
      );
      target.restore();
    };

    const trailParticles = randomValues(
      INTRO_CONFIG.particles.trail,
      0x417129,
      (random) => ({
        lag: random() * 0.95,
        lateral: (random() - 0.5) * 2.4,
        size: 0.7 + random() * 3.2,
        phase: random() * Math.PI * 2,
        heat: random(),
      }),
    );
    const smokeParticles = randomValues(
      INTRO_CONFIG.particles.smoke,
      0x511831,
      (random) => ({
        lag: random() * 0.96,
        lateral: (random() - 0.5) * 2.2,
        size: 8 + random() * 36,
        phase: random() * Math.PI * 2,
      }),
    );
    const dustParticles = randomValues(
      INTRO_CONFIG.particles.dust,
      0x91821,
      (random) => ({
        angle: random() * Math.PI * 2,
        distance: 0.015 + random() * 0.26,
        size: 2 + random() * 8,
        phase: random() * Math.PI * 2,
      }),
    );
    const rockShape = randomValues(18, 0x55217, (random) => 0.62 + random() * 0.7);
    const rockGrains = randomValues(INTRO_CONFIG.particles.rockGrains, 0x89174, (random) => ({
      x: (random() - 0.5) * 1.42,
      y: (random() - 0.5) * 1.42,
      radius: 0.025 + random() * 0.1,
      shade: Math.round(52 + random() * 132),
      alpha: 0.08 + random() * 0.28,
      phase: random() * Math.PI * 2,
    }));

    const drawFrame = (elapsed: number) => {
      if (
        !context ||
        !sceneContext ||
        !sceneCanvas ||
        !photoLayer ||
        !maskCanvas ||
        !cloudTexture ||
        !rockTexture
      ) {
        throw new Error("The landscape intro cannot draw without its initialized layers.");
      }

      const impactAge = elapsed - INTRO_CONFIG.meteorApproachMs;
      const shakeProgress = 1 - smoothstep(impactAge / INTRO_CONFIG.impactShakeMs);
      const shakeX =
        impactAge >= 0
              ? Math.sin(impactAge / INTRO_CONFIG.impactRumbleXMs) *
                INTRO_CONFIG.impactShakePx *
                shakeProgress
          : 0;
      const shakeY =
        impactAge >= 0
              ? Math.cos(impactAge / INTRO_CONFIG.impactRumbleYMs) *
                INTRO_CONFIG.impactShakePx *
                0.62 *
                shakeProgress
          : 0;

      sceneContext.clearRect(0, 0, width, height);
      sceneContext.save();
      sceneContext.translate(shakeX, shakeY);
      sceneContext.drawImage(
        photoLayer,
        -INTRO_CONFIG.impactShakePx,
        -INTRO_CONFIG.impactShakePx,
        width + INTRO_CONFIG.impactShakePx * 2,
        height + INTRO_CONFIG.impactShakePx * 2,
      );
      drawPhotoAtmosphere(sceneContext, width, height, elapsed);

      drawMeteor(
        sceneContext,
        width,
        height,
        elapsed,
        trailParticles,
        smokeParticles,
        rockShape,
        rockGrains,
        rockTexture,
      );
      drawImpact(sceneContext, width, height, elapsed, dustParticles);
      sceneContext.restore();

      context.clearRect(0, 0, width, height);
      let boundary = 0;
      if (elapsed >= WIPE_START_MS) {
        const wipeProgress = clamp((elapsed - WIPE_START_MS) / INTRO_CONFIG.cloudWipeMs);
        boundary = updateCloudMask(wipeProgress);
        sceneContext.save();
        sceneContext.globalCompositeOperation = "destination-in";
        sceneContext.drawImage(maskCanvas, 0, 0, width, height);
        sceneContext.restore();
        context.drawImage(sceneCanvas, 0, 0, width, height);
        drawCloudBank(context, boundary, wipeProgress);
      } else {
        context.drawImage(sceneCanvas, 0, 0, width, height);
      }
    };

    const handleAnimationFrame = (now: number) => {
      if (cancelled || completedRef.current) return;
      try {
        const elapsed = now - startTime;
        if (now - lastDrawTime >= INTRO_CONFIG.millisecondsPerSecond / INTRO_CONFIG.frameRate) {
          const nextStage: Stage =
            elapsed >= WIPE_START_MS
              ? "wipe"
              : elapsed >= INTRO_CONFIG.meteorApproachMs
                ? "impact"
                : "approach";
          if (nextStage !== stageNow) setCurrentStage(nextStage);
          drawFrame(elapsed);
          lastDrawTime = now;
          lastProgressTime = performance.now();
        }
        if (elapsed >= INTRO_DURATION_MS) {
          completeIntro();
          return;
        }
        animationFrame = window.requestAnimationFrame(handleAnimationFrame);
      } catch (error) {
        console.error("The landscape intro animation stopped while rendering.", error);
        completeIntro();
      }
    };

    const handleWatchdog = () => {
      if (
        startTime > 0 &&
        !cancelled &&
        performance.now() - lastProgressTime > INTRO_CONFIG.animationWatchdogMs
      ) {
        console.error("The landscape intro animation stalled; showing the portfolio instead.");
        completeIntro();
      }
    };

    const loadImage = (source: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const loadedImage = new Image();
        let settled = false;
        let decoding = false;
        let cancelLoad = () => {};
        const removePendingLoad = () => {
          const index = pendingImageLoads.indexOf(cancelLoad);
          if (index >= 0) pendingImageLoads.splice(index, 1);
        };
        const fail = (error: unknown) => {
          if (settled) return;
          settled = true;
          removePendingLoad();
          loadedImage.onload = null;
          loadedImage.onerror = null;
          reject(error);
        };
        const succeed = () => {
          if (settled) return;
          settled = true;
          removePendingLoad();
          loadedImage.onload = null;
          loadedImage.onerror = null;
          resolve(loadedImage);
        };
        loadedImage.decoding = "async";
        const onLoad = () => {
          if (settled || decoding) return;
          if (loadedImage.naturalWidth === 0 || loadedImage.naturalHeight === 0) {
            fail(new Error(`The image ${source} loaded without usable dimensions.`));
            return;
          }
          decoding = true;
          try {
            const decoded =
              typeof loadedImage.decode === "function"
                ? loadedImage.decode()
                : Promise.resolve();
            decoded.then(succeed, fail);
          } catch (error) {
            fail(error);
          }
        };
        const onError = () => fail(new Error(`Could not load ${source}.`));
        cancelLoad = () => {
          if (settled) return;
          fail(new Error(`Loading ${source} was cancelled.`));
          loadedImage.onload = null;
          loadedImage.onerror = null;
          loadedImage.src = "";
        };
        pendingImageLoads.push(cancelLoad);
        loadedImage.onload = onLoad;
        loadedImage.onerror = onError;
        loadedImage.src = source;
        if (loadedImage.complete && loadedImage.naturalWidth > 0) onLoad();
      });

    if (!canvas || !context) {
      console.error("The landscape intro could not create its canvas context.");
      completeIntro();
      return cleanup;
    }

    const forceIntro = new URLSearchParams(window.location.search).get("intro") === "1";
    let hasPlayed = false;
    if (!forceIntro) {
      try {
        hasPlayed = window.sessionStorage.getItem(SESSION_KEY) === "true";
      } catch (error) {
        console.warn("Could not read the intro state for this session.", error);
      }
    }
    if (hasPlayed) {
      setCurrentStage("done");
      cleanup();
      return cleanup;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      completeIntro();
      return cleanup;
    }

    setCurrentStage("preparing");
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    initializationTimeout = window.setTimeout(() => {
      console.error("The landscape intro did not initialize within the startup limit.");
      completeIntro();
    }, INTRO_CONFIG.imageLoadTimeoutMs);

    void (async () => {
      try {
        const [landscapeImage, meteoriteTexture] = await Promise.all([
          loadImage(INTRO_CONFIG.landscapeSrc),
          loadImage(INTRO_CONFIG.rockTextureSrc),
        ]);
        if (cancelled) return;
        image = landscapeImage;
        rockTexture = meteoriteTexture;
        sceneCanvas = document.createElement("canvas");
        sceneContext = sceneCanvas.getContext("2d");
        maskCanvas = document.createElement("canvas");
        maskContext = maskCanvas.getContext("2d");
        cloudTexture = createCloudTexture();
        if (!sceneContext || !maskContext) {
          throw new Error("Could not create the intro's offscreen canvas contexts.");
        }

        resizeScene();
        drawFrame(0);
        if (initializationTimeout) window.clearTimeout(initializationTimeout);
        initializationTimeout = 0;

        bodyOverflow = document.body.style.overflow;
        htmlOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
        lockedScroll = true;
        startTime = performance.now();
        lastProgressTime = startTime;
        setCurrentStage("approach");
        animationFrame = window.requestAnimationFrame(handleAnimationFrame);
        watchdogInterval = window.setInterval(handleWatchdog, INTRO_CONFIG.watchdogPollMs);
        window.addEventListener("resize", onResize);
      } catch (error) {
        if (!cancelled) {
          console.error("The landscape intro could not prepare its first frame.", error);
          completeIntro();
        }
      }
    })();

    return cleanup;
  }, [completeIntro]);

  const showSkip = stage === "preparing" || stage === "approach" || stage === "impact" || stage === "wipe";
  const introClass =
    stage === "idle" || stage === "done" ? "meteor-intro--idle" : `meteor-intro--${stage}`;

  return (
    <div className="meteor-stage">
      <div className="meteor-site">{children}</div>
      {stage !== "done" && (
        <div
          className={`meteor-intro ${introClass}`}
          onClick={stage === "approach" || stage === "impact" ? completeIntro : undefined}
          role="presentation"
        >
          <canvas ref={canvasRef} className="meteor-canvas" aria-hidden="true" />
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
