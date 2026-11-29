"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const SESSION_KEY = "eric-portfolio-meteor-intro-played";

const INTRO_CONFIG = {
  timelineMs: {
    calm: 1500,
    warning: 1500,
    approach: 2000,
    impact: 800,
    reveal: 2200,
  },
  reducedMotionMs: 400,
  impactShakeMs: 500,
  impactShakePx: 12,
  siteRevealMs: 2000,
  fps: 60,
  maxDpr: 2,
  landscapeDpr: 1,
  cloudDriftPxPerSecond: 8,
  windPeriodMs: 3200,
  birdFlapPeriodMs: 440,
  birdScatterMs: 1100,
  rumblePeriodXMs: 31,
  rumblePeriodYMs: 37,
  trailFlickerPeriodMs: 37,
  impactFlashDecayMs: 165,
  dustFadeMs: 1250,
  dustDriftMs: 240,
  dustStartMs: 150,
  dustRiseMs: 800,
  dustPulseMs: 250,
  emberSwayPeriodMs: 4200,
  emberPulsePeriodMs: 1570,
  emberFadeInMs: 500,
  smokeFadeMs: 1800,
  crackFadeMs: 1800,
  emberFadeMs: 1000,
  particles: {
    grass: 170,
    meteorTrail: 52,
    mountainDebris: 26,
    dust: 56,
    embers: 22,
  },
} as const;

const PHASES = {
  warningStart: INTRO_CONFIG.timelineMs.calm,
  approachStart: INTRO_CONFIG.timelineMs.calm + INTRO_CONFIG.timelineMs.warning,
  impactStart:
    INTRO_CONFIG.timelineMs.calm +
    INTRO_CONFIG.timelineMs.warning +
    INTRO_CONFIG.timelineMs.approach,
  revealStart:
    INTRO_CONFIG.timelineMs.calm +
    INTRO_CONFIG.timelineMs.warning +
    INTRO_CONFIG.timelineMs.approach +
    INTRO_CONFIG.timelineMs.impact,
  duration: Object.values(INTRO_CONFIG.timelineMs).reduce((total, duration) => total + duration, 0),
};

type IntroStatus = "playing" | "impact" | "reveal" | "reduced-reveal" | "done";

type LandscapeLayers = {
  sky: HTMLCanvasElement;
  clouds: HTMLCanvasElement;
  farMountains: HTMLCanvasElement;
  middleMountains: HTMLCanvasElement;
  nearHills: HTMLCanvasElement;
};

type GrassBlade = {
  x: number;
  y: number;
  height: number;
  width: number;
  phase: number;
};

type Bird = {
  x: number;
  y: number;
  speed: number;
  direction: number;
  phase: number;
  size: number;
};

type MeteorParticle = {
  distance: number;
  spread: number;
  size: number;
  phase: number;
};

type DebrisParticle = {
  angle: number;
  speed: number;
  size: number;
  rotation: number;
};

type DustParticle = {
  angle: number;
  distance: number;
  size: number;
  rise: number;
  phase: number;
};

type Ember = {
  x: number;
  y: number;
  speed: number;
  size: number;
  phase: number;
};

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(value: number) {
  const progress = clamp(value);
  return progress * progress * (3 - 2 * progress);
}

function makeRandomValues<T>(count: number, seed: number, create: (random: () => number) => T): T[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  return Array.from({ length: count }, () => create(random));
}

function createLayer(
  width: number,
  height: number,
  pixelRatio: number,
  draw: (context: CanvasRenderingContext2D) => void,
) {
  const layer = document.createElement("canvas");
  layer.width = Math.ceil(width * pixelRatio);
  layer.height = Math.ceil(height * pixelRatio);
  const context = layer.getContext("2d");
  if (!context) return layer;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  draw(context);
  return layer;
}

function drawMountainRange(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  points: [number, number][],
  color: string,
) {
  context.beginPath();
  context.moveTo(0, height);
  for (const [x, y] of points) context.lineTo(x * width, y * height);
  context.lineTo(width, height);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function drawCloud(context: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = "rgba(255, 246, 232, 0.48)";
  context.beginPath();
  context.ellipse(0, 9, 50, 12, 0, 0, Math.PI * 2);
  context.arc(-25, 4, 17, Math.PI, 0);
  context.arc(-4, -7, 24, Math.PI, 0);
  context.arc(22, 1, 18, Math.PI, 0);
  context.closePath();
  context.fill();
  context.restore();
}

function createLandscapeLayers(width: number, height: number, pixelRatio: number): LandscapeLayers {
  const sky = createLayer(width, height, pixelRatio, (context) => {
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#75b5d1");
    gradient.addColorStop(0.43, "#a9c8c8");
    gradient.addColorStop(0.69, "#efb99e");
    gradient.addColorStop(1, "#f5d6ad");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    const sunX = width * 0.76;
    const sunY = height * 0.45;
    const halo = context.createRadialGradient(sunX, sunY, 2, sunX, sunY, height * 0.31);
    halo.addColorStop(0, "rgba(255, 245, 204, 0.92)");
    halo.addColorStop(0.14, "rgba(255, 226, 176, 0.55)");
    halo.addColorStop(1, "rgba(255, 216, 173, 0)");
    context.fillStyle = halo;
    context.fillRect(sunX - height * 0.31, sunY - height * 0.31, height * 0.62, height * 0.62);
    context.beginPath();
    context.arc(sunX, sunY, Math.max(16, height * 0.055), 0, Math.PI * 2);
    context.fillStyle = "#fff0c4";
    context.fill();
  });

  const clouds = createLayer(width, height, pixelRatio, (context) => {
    drawCloud(context, width * 0.12, height * 0.23, Math.min(1, width / 1000));
    drawCloud(context, width * 0.42, height * 0.16, Math.min(0.76, width / 1300));
    drawCloud(context, width * 0.78, height * 0.3, Math.min(0.92, width / 1100));
    drawCloud(context, width * 0.98, height * 0.19, Math.min(0.7, width / 1400));
  });

  const farMountains = createLayer(width, height, pixelRatio, (context) => {
    drawMountainRange(
      context,
      width,
      height,
      [[0, 0.64], [0.1, 0.49], [0.18, 0.58], [0.31, 0.4], [0.43, 0.57], [0.58, 0.45], [0.7, 0.59], [0.84, 0.43], [0.95, 0.56], [1, 0.5]],
      "rgba(196, 216, 206, 0.88)",
    );
    drawMountainRange(
      context,
      width,
      height,
      [[0, 0.68], [0.18, 0.56], [0.32, 0.65], [0.5, 0.52], [0.68, 0.66], [0.84, 0.54], [1, 0.66]],
      "rgba(210, 221, 202, 0.75)",
    );
  });

  const middleMountains = createLayer(width, height, pixelRatio, (context) => {
    drawMountainRange(
      context,
      width,
      height,
      [[0, 0.72], [0.12, 0.62], [0.25, 0.69], [0.4, 0.55], [0.54, 0.7], [0.69, 0.59], [0.82, 0.71], [0.94, 0.58], [1, 0.65]],
      "#809e8c",
    );
  });

  const nearHills = createLayer(width, height, pixelRatio, (context) => {
    const gradient = context.createLinearGradient(0, height * 0.65, 0, height);
    gradient.addColorStop(0, "#6f946d");
    gradient.addColorStop(1, "#385d4e");
    context.beginPath();
    context.moveTo(0, height);
    context.lineTo(0, height * 0.76);
    context.bezierCurveTo(width * 0.2, height * 0.68, width * 0.27, height * 0.78, width * 0.46, height * 0.73);
    context.bezierCurveTo(width * 0.68, height * 0.67, width * 0.83, height * 0.76, width, height * 0.69);
    context.lineTo(width, height);
    context.closePath();
    context.fillStyle = gradient;
    context.fill();
  });

  return { sky, clouds, farMountains, middleMountains, nearHills };
}

function drawBirds(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  birds: Bird[],
) {
  const scatter = smoothstep((elapsed - PHASES.warningStart) / INTRO_CONFIG.birdScatterMs);
  for (const bird of birds) {
    const x = bird.x * width + scatter * bird.direction * width * 0.34 * bird.speed;
    const y = bird.y * height - scatter * height * 0.28 * bird.speed;
    if (x < -40 || x > width + 40 || y < -20) continue;

    const alpha = 1 - scatter * 0.8;
    const wing = Math.sin((elapsed / INTRO_CONFIG.birdFlapPeriodMs) * Math.PI * 2 + bird.phase) * 4;
    context.beginPath();
    context.moveTo(x - bird.size, y + wing);
    context.quadraticCurveTo(x, y - 4, x + bird.size, y + wing);
    context.strokeStyle = `rgba(56, 76, 77, ${alpha})`;
    context.lineWidth = Math.max(1, bird.size * 0.16);
    context.stroke();
  }
}

function drawGrass(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  blades: GrassBlade[],
  burn: number,
) {
  for (const blade of blades) {
    const baseX = blade.x * width;
    const baseY = blade.y * height;
    const sway = Math.sin((elapsed / INTRO_CONFIG.windPeriodMs) * Math.PI * 2 + blade.phase) * (4 + blade.height * 0.06);
    const bladeHeight = blade.height * (1 - burn * 0.88);
    if (bladeHeight < 2) continue;

    context.beginPath();
    context.moveTo(baseX, baseY);
    context.quadraticCurveTo(baseX + sway * 0.3, baseY - bladeHeight * 0.55, baseX + sway, baseY - bladeHeight);
    context.strokeStyle = burn > 0.15
      ? `rgba(186, ${Math.round(143 - burn * 80)}, 75, ${0.72 * (1 - burn * 0.65)})`
      : `rgba(${Math.round(117 + blade.phase * 3)}, ${Math.round(160 + blade.phase * 2)}, 96, 0.72)`;
    context.lineWidth = blade.width;
    context.stroke();
  }
}

function drawMeteor(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  particles: MeteorParticle[],
) {
  if (elapsed < PHASES.warningStart || elapsed >= PHASES.impactStart) return;

  const progress = clamp((elapsed - PHASES.approachStart) / INTRO_CONFIG.timelineMs.approach);
  const travel = progress ** 2.2;
  const startX = width * 0.68;
  const startY = height * 0.16;
  const impactX = width * 0.53;
  const impactY = height * 0.68;
  const x = startX + (impactX - startX) * travel;
  const y = startY + (impactY - startY) * travel;
  const directionLength = Math.hypot(impactX - startX, impactY - startY) || 1;
  const directionX = (impactX - startX) / directionLength;
  const directionY = (impactY - startY) / directionLength;
  const radius = 2 + Math.max(width, height) * 0.07 * progress ** 3.4;
  const tailLength = 28 + radius * (3 + progress * 2);
  const tailX = x - directionX * tailLength;
  const tailY = y - directionY * tailLength;

  const trail = context.createLinearGradient(tailX, tailY, x, y);
  trail.addColorStop(0, "rgba(190, 41, 28, 0)");
  trail.addColorStop(0.55, "rgba(255, 96, 38, 0.55)");
  trail.addColorStop(1, "rgba(255, 244, 202, 0.98)");
  context.beginPath();
  context.moveTo(tailX, tailY);
  context.lineTo(x, y);
  context.strokeStyle = trail;
  context.lineWidth = Math.max(2, radius * 0.2);
  context.lineCap = "round";
  context.stroke();

  for (const particle of particles) {
    const flicker =
      0.6 +
      Math.sin((elapsed / INTRO_CONFIG.trailFlickerPeriodMs) * Math.PI * 2 + particle.phase) * 0.4;
    const particleX = x - directionX * particle.distance * tailLength - directionY * particle.spread * radius;
    const particleY = y - directionY * particle.distance * tailLength + directionX * particle.spread * radius;
    context.beginPath();
    context.arc(particleX, particleY, particle.size * (1 + progress), 0, Math.PI * 2);
    context.fillStyle = `rgba(255, ${Math.round(106 + flicker * 130)}, ${Math.round(38 + flicker * 130)}, ${flicker})`;
    context.fill();
  }

  const lightRadius = 20 + Math.max(width, height) * (0.08 + progress * 0.44);
  const light = context.createRadialGradient(x, y, 0, x, y, lightRadius);
  light.addColorStop(0, "rgba(255, 255, 232, 0.96)");
  light.addColorStop(0.08, "rgba(255, 226, 154, 0.88)");
  light.addColorStop(0.3, "rgba(255, 112, 42, 0.42)");
  light.addColorStop(1, "rgba(255, 75, 30, 0)");
  context.beginPath();
  context.arc(x, y, lightRadius, 0, Math.PI * 2);
  context.fillStyle = light;
  context.fill();

  const core = context.createRadialGradient(x, y, 0, x, y, Math.max(3, radius * 0.62));
  core.addColorStop(0, "#fffef4");
  core.addColorStop(0.45, "#fff1bd");
  core.addColorStop(1, "rgba(255, 105, 44, 0)");
  context.beginPath();
  context.arc(x, y, Math.max(3, radius * 0.62), 0, Math.PI * 2);
  context.fillStyle = core;
  context.fill();
}

function drawImpact(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  debris: DebrisParticle[],
  dust: DustParticle[],
) {
  const impactAge = elapsed - PHASES.impactStart;
  if (impactAge < 0) return;

  const impactX = width * 0.53;
  const impactY = height * 0.68;
  const ageProgress = clamp(impactAge / (INTRO_CONFIG.timelineMs.impact + INTRO_CONFIG.timelineMs.reveal));
  const ringRadius = 12 + ageProgress * Math.max(width, height) * 0.78;
  context.beginPath();
  context.ellipse(impactX, impactY, ringRadius, ringRadius * 0.36, 0, 0, Math.PI * 2);
  context.lineWidth = Math.max(1, 6 * (1 - ageProgress));
  context.strokeStyle = `rgba(255, 231, 184, ${Math.max(0, 0.68 * (1 - ageProgress))})`;
  context.stroke();

  context.save();
  context.translate(impactX, impactY);
  const debrisProgress = clamp(impactAge / (INTRO_CONFIG.timelineMs.impact + 700));
  for (const chunk of debris) {
    const distance = chunk.speed * debrisProgress * Math.max(width, height) * 0.56;
    const x = Math.cos(chunk.angle) * distance;
    const y = Math.sin(chunk.angle) * distance + debrisProgress ** 2 * 36;
    const size = chunk.size * (1 - debrisProgress * 0.55);
    context.save();
    context.translate(x, y);
    context.rotate(chunk.rotation + debrisProgress * chunk.speed * 3);
    context.beginPath();
    context.moveTo(0, -size);
    context.lineTo(size * 0.8, size * 0.8);
    context.lineTo(-size, size * 0.55);
    context.closePath();
    context.fillStyle = `rgba(92, ${Math.round(79 + (1 - debrisProgress) * 34)}, 63, ${Math.max(0, 1 - debrisProgress)})`;
    context.fill();
    context.restore();
  }
  context.restore();

  if (impactAge < INTRO_CONFIG.smokeFadeMs * 1.4) {
    const smokeOpacity = Math.exp(-impactAge / INTRO_CONFIG.smokeFadeMs) * 0.3;
    const smokeRadius = Math.max(width, height) * (0.08 + ageProgress * 0.34);
    const smoke = context.createRadialGradient(impactX, impactY, 2, impactX, impactY, smokeRadius);
    smoke.addColorStop(0, `rgba(232, 213, 192, ${smokeOpacity})`);
    smoke.addColorStop(0.55, `rgba(200, 190, 177, ${smokeOpacity * 0.72})`);
    smoke.addColorStop(1, "rgba(183, 174, 166, 0)");
    context.fillStyle = smoke;
    context.fillRect(impactX - smokeRadius, impactY - smokeRadius, smokeRadius * 2, smokeRadius * 2);
  }

  const flash = Math.exp(-impactAge / INTRO_CONFIG.impactFlashDecayMs) * 0.78;
  if (flash > 0.005) {
    context.fillStyle = `rgba(255, 250, 235, ${flash})`;
    context.fillRect(0, 0, width, height);
  }

  for (const particle of dust) {
    const drift =
      particle.distance *
      Math.max(width, height) *
      (1 + impactAge / INTRO_CONFIG.dustDriftMs) *
      Math.min(1, impactAge / INTRO_CONFIG.dustStartMs);
    const x = impactX + Math.cos(particle.angle) * drift;
    const y =
      impactY +
      Math.sin(particle.angle) * drift -
      particle.rise * Math.max(0, impactAge) / INTRO_CONFIG.dustRiseMs;
    const alpha =
      Math.exp(-Math.max(0, impactAge) / INTRO_CONFIG.dustFadeMs) *
      (0.4 + Math.sin((impactAge / INTRO_CONFIG.dustPulseMs) * Math.PI * 2 + particle.phase) * 0.15);
    context.beginPath();
    context.arc(x, y, particle.size * (1 + ageProgress), 0, Math.PI * 2);
    context.fillStyle = `rgba(221, 198, 169, ${Math.max(0, alpha)})`;
    context.fill();
  }
}

function drawEmbers(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  embers: Ember[],
) {
  context.clearRect(0, 0, width, height);
  const emberStart = PHASES.impactStart + INTRO_CONFIG.timelineMs.impact * 0.35;
  if (elapsed < emberStart) return;

  const fadeStart = PHASES.duration - INTRO_CONFIG.emberFadeMs;
  const fade = 1 - smoothstep((elapsed - fadeStart) / INTRO_CONFIG.emberFadeMs);
  for (const ember of embers) {
    const age = (elapsed - emberStart) / 1000;
    const x =
      ember.x * width +
      Math.sin((elapsed / INTRO_CONFIG.emberSwayPeriodMs) * Math.PI * 2 + ember.phase) * 12;
    const y = ember.y * height - age * ember.speed * 34;
    const alpha =
      clamp((elapsed - emberStart) / INTRO_CONFIG.emberFadeInMs) *
      fade *
      (0.55 + Math.sin((elapsed / INTRO_CONFIG.emberPulsePeriodMs) * Math.PI * 2 + ember.phase) * 0.2);
    if (alpha <= 0) continue;
    const glow = context.createRadialGradient(x, y, 0, x, y, ember.size * 5);
    glow.addColorStop(0, `rgba(255, 243, 193, ${alpha})`);
    glow.addColorStop(0.2, `rgba(255, 144, 71, ${alpha * 0.85})`);
    glow.addColorStop(1, "rgba(241, 88, 42, 0)");
    context.beginPath();
    context.arc(x, y, ember.size * 5, 0, Math.PI * 2);
    context.fillStyle = glow;
    context.fill();
  }
}

function drawLandscape(
  context: CanvasRenderingContext2D,
  emberContext: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  layers: LandscapeLayers,
  grass: GrassBlade[],
  birds: Bird[],
  meteorParticles: MeteorParticle[],
  debris: DebrisParticle[],
  dust: DustParticle[],
  embers: Ember[],
) {
  const calm = smoothstep(elapsed / INTRO_CONFIG.timelineMs.calm);
  const warning = smoothstep((elapsed - PHASES.warningStart) / INTRO_CONFIG.timelineMs.warning);
  const approach = smoothstep((elapsed - PHASES.approachStart) / INTRO_CONFIG.timelineMs.approach);
  const impactAge = elapsed - PHASES.impactStart;
  const burn = smoothstep(impactAge / (INTRO_CONFIG.timelineMs.impact + 500));

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#070b12";
  context.fillRect(0, 0, width, height);
  context.save();
  const rumble = approach * 2.8;
  context.translate(
    Math.sin((elapsed / INTRO_CONFIG.rumblePeriodXMs) * Math.PI * 2) * rumble,
    Math.cos((elapsed / INTRO_CONFIG.rumblePeriodYMs) * Math.PI * 2) * rumble * 0.65,
  );
  context.globalAlpha = calm;
  context.drawImage(layers.sky, 0, 0, width, height);

  const cloudTravel =
    (elapsed / 1000) * INTRO_CONFIG.cloudDriftPxPerSecond +
    (Math.max(0, elapsed - PHASES.warningStart) / 1000) * INTRO_CONFIG.cloudDriftPxPerSecond * warning * 2.8;
  const cloudOffset = cloudTravel % width;
  context.drawImage(layers.clouds, -cloudOffset, 0, width, height);
  context.drawImage(layers.clouds, width - cloudOffset, 0, width, height);
  context.drawImage(layers.farMountains, -width * 0.006 * warning, 0, width, height);
  context.drawImage(layers.middleMountains, width * 0.01 * warning, 0, width, height);
  context.drawImage(layers.nearHills, -width * 0.016 * warning, 0, width, height);

  if (warning > 0) {
    context.fillStyle = `rgba(181, 57, 48, ${warning * 0.26})`;
    context.fillRect(0, 0, width, height);
  }

  if (approach > 0) {
    const glowX = width * 0.53;
    const glowY = height * 0.68;
    const glowRadius = Math.max(width, height) * (0.12 + approach * 0.72);
    const glow = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
    glow.addColorStop(0, `rgba(255, 135, 57, ${approach * 0.46})`);
    glow.addColorStop(0.42, `rgba(240, 98, 53, ${approach * 0.23})`);
    glow.addColorStop(1, "rgba(226, 80, 46, 0)");
    context.fillStyle = glow;
    context.fillRect(glowX - glowRadius, glowY - glowRadius, glowRadius * 2, glowRadius * 2);

    const shadow = context.createLinearGradient(glowX, glowY, width * 0.2, height);
    shadow.addColorStop(0, `rgba(34, 39, 31, ${approach * 0.22})`);
    shadow.addColorStop(1, "rgba(34, 39, 31, 0)");
    context.fillStyle = shadow;
    context.fillRect(0, height * 0.58, width, height * 0.42);
  }

  drawGrass(context, width, height, elapsed, grass, burn);
  drawBirds(context, width, height, elapsed, birds);

  if (impactAge >= 0) {
    context.beginPath();
    context.moveTo(width * 0.39, height * 0.65);
    context.lineTo(width * 0.43, height * 0.67);
    context.lineTo(width * 0.41, height * 0.72);
    context.lineTo(width * 0.47, height * 0.74);
    context.moveTo(width * 0.64, height * 0.64);
    context.lineTo(width * 0.61, height * 0.68);
    context.lineTo(width * 0.66, height * 0.72);
    context.strokeStyle = `rgba(55, 48, 42, ${Math.exp(-impactAge / INTRO_CONFIG.crackFadeMs) * 0.86})`;
    context.lineWidth = 2;
    context.stroke();
  }

  drawMeteor(context, width, height, elapsed, meteorParticles);
  drawImpact(context, width, height, elapsed, debris, dust);
  context.restore();
  drawEmbers(emberContext, width, height, elapsed, embers);

  const fadeFromBlack = 1 - calm;
  if (fadeFromBlack > 0.005) {
    context.fillStyle = `rgba(4, 7, 12, ${fadeFromBlack})`;
    context.fillRect(0, 0, width, height);
  }
}

export function MeteorIntro({ children, onComplete }: { children: ReactNode; onComplete?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const emberCanvasRef = useRef<HTMLCanvasElement>(null);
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

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const revealFrame = window.requestAnimationFrame(() => setStatus("reduced-reveal"));
      const timeout = window.setTimeout(completeIntro, INTRO_CONFIG.reducedMotionMs);
      return () => {
        window.cancelAnimationFrame(revealFrame);
        window.clearTimeout(timeout);
        document.removeEventListener("keydown", handleKeyDown);
        restoreScroll();
        if (restoreScrollRef.current === restoreScroll) restoreScrollRef.current = null;
      };
    }

    const canvas = canvasRef.current;
    const emberCanvas = emberCanvasRef.current;
    const context = canvas?.getContext("2d");
    const emberContext = emberCanvas?.getContext("2d");
    if (!canvas || !emberCanvas || !context || !emberContext) {
      console.error("The landscape intro could not create its canvas contexts.");
      completeIntro();
      return () => {
        document.removeEventListener("keydown", handleKeyDown);
        restoreScroll();
        if (restoreScrollRef.current === restoreScroll) restoreScrollRef.current = null;
      };
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = 1;
    let layers: LandscapeLayers;
    let frameId = 0;
    let lastFrameTime = 0;
    let currentStatus: IntroStatus = "playing";
    const startTime = performance.now();
    const grass = makeRandomValues(INTRO_CONFIG.particles.grass, 0x441923, (random) => ({
      x: random(),
      y: 0.76 + random() * 0.25,
      height: 7 + random() * 24,
      width: 0.7 + random() * 1.1,
      phase: random() * Math.PI * 2,
    }));
    const birds = makeRandomValues(6, 0x1a64d, (random) => ({
      x: 0.16 + random() * 0.56,
      y: 0.25 + random() * 0.14,
      speed: 0.4 + random() * 0.8,
      direction: random() > 0.5 ? 1 : -1,
      phase: random() * Math.PI * 2,
      size: 7 + random() * 5,
    }));
    const meteorParticles = makeRandomValues(INTRO_CONFIG.particles.meteorTrail, 0x667115, (random) => ({
      distance: random(),
      spread: (random() - 0.5) * 0.7,
      size: 0.5 + random() * 1.8,
      phase: random() * Math.PI * 2,
    }));
    const debris = makeRandomValues(INTRO_CONFIG.particles.mountainDebris, 0x98192, (random) => ({
      angle: random() * Math.PI * 2,
      speed: 0.16 + random() * 0.68,
      size: 5 + random() * 24,
      rotation: random() * Math.PI,
    }));
    const dust = makeRandomValues(INTRO_CONFIG.particles.dust, 0x71249, (random) => ({
      angle: random() * Math.PI * 2,
      distance: 0.02 + random() * 0.38,
      size: 1 + random() * 4,
      rise: 8 + random() * 50,
      phase: random() * Math.PI * 2,
    }));
    const embers = makeRandomValues(INTRO_CONFIG.particles.embers, 0x34617, (random) => ({
      x: random(),
      y: 0.58 + random() * 0.42,
      speed: 0.3 + random() * 1.2,
      size: 1.2 + random() * 2.5,
      phase: random() * Math.PI * 2,
    }));

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, INTRO_CONFIG.maxDpr);
      for (const target of [canvas, emberCanvas]) {
        target.width = Math.ceil(width * pixelRatio);
        target.height = Math.ceil(height * pixelRatio);
        target.style.width = `${width}px`;
        target.style.height = `${height}px`;
      }
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      emberContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      layers = createLandscapeLayers(width, height, Math.min(pixelRatio, INTRO_CONFIG.landscapeDpr));
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const render = (now: number) => {
      if (completedRef.current) return;

      if (now - lastFrameTime >= 1000 / INTRO_CONFIG.fps) {
        lastFrameTime = now;
        const elapsed = now - startTime;
        const nextStatus: IntroStatus = elapsed >= PHASES.revealStart
          ? "reveal"
          : elapsed >= PHASES.impactStart
            ? "impact"
            : "playing";
        if (nextStatus !== currentStatus) {
          currentStatus = nextStatus;
          setStatus(nextStatus);
        }

        drawLandscape(
          context,
          emberContext,
          width,
          height,
          elapsed,
          layers,
          grass,
          birds,
          meteorParticles,
          debris,
          dust,
          embers,
        );
        if (elapsed >= PHASES.duration) {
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
  const siteStyle = {
    "--meteor-site-reveal-ms": `${status === "reduced-reveal" ? INTRO_CONFIG.reducedMotionMs : INTRO_CONFIG.siteRevealMs}ms`,
  } as CSSProperties;
  const introStyle = {
    "--meteor-impact-shake-ms": `${INTRO_CONFIG.impactShakeMs}ms`,
    "--meteor-impact-shake-positive": `${INTRO_CONFIG.impactShakePx}px`,
    "--meteor-impact-shake-negative": `${-INTRO_CONFIG.impactShakePx}px`,
    "--meteor-reveal-ms": `${INTRO_CONFIG.timelineMs.reveal}ms`,
  } as CSSProperties;

  return (
    <div className="meteor-stage">
      <div className={siteClass} style={siteStyle}>{children}</div>
      {status !== "done" && status !== "reduced-reveal" && (
        <div
          className={`meteor-intro meteor-intro--${status}`}
          style={introStyle}
          onClick={completeIntro}
          role="presentation"
        >
          <div className={`meteor-scene${status === "reveal" ? " meteor-scene--reveal" : ""}`}>
            <canvas ref={canvasRef} className="meteor-canvas" aria-hidden="true" />
          </div>
          <canvas ref={emberCanvasRef} className="meteor-ember-canvas" aria-hidden="true" />
          <button className="meteor-skip" type="button" onClick={completeIntro}>
            Skip intro
          </button>
        </div>
      )}
    </div>
  );
}
