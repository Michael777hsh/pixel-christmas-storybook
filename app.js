(() => {
  "use strict";

  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  const stage = document.getElementById("stage");
  const nameInput = document.getElementById("nameInput");
  const greetingName = document.getElementById("greetingName");
  const wishText = document.getElementById("wishText");
  const sceneLabel = document.getElementById("sceneLabel");
  const modeIndex = document.getElementById("modeIndex");
  const dateLabel = document.getElementById("dateLabel");
  const countdownLabel = document.getElementById("countdownLabel");
  const photoInput = document.getElementById("photoInput");
  const photoButton = document.getElementById("photoButton");
  const photoPreview = document.getElementById("photoPreview");
  const photoCaption = document.getElementById("photoCaption");
  const galleryButton = document.getElementById("galleryButton");
  const saveButton = document.getElementById("saveButton");
  const fullscreenButton = document.getElementById("fullscreenButton");
  const clearNameButton = document.getElementById("clearNameButton");
  const toast = document.getElementById("toast");
  const modeFlash = document.querySelector(".mode-flash");
  const modeButtons = [...document.querySelectorAll(".mode-button")];
  const albumOverlay = document.getElementById("albumOverlay");
  const albumGrid = document.getElementById("albumGrid");
  const albumCount = document.getElementById("albumCount");
  const albumBadge = document.getElementById("albumBadge");
  const closeAlbumButton = document.getElementById("closeAlbumButton");
  const addPhotosButton = document.getElementById("addPhotosButton");
  const photoSpotlight = document.getElementById("photoSpotlight");
  const spotlightImage = document.getElementById("spotlightImage");
  const spotlightCaption = document.getElementById("spotlightCaption");
  const spotlightIndex = document.getElementById("spotlightIndex");
  const spotlightFilmstrip = document.getElementById("spotlightFilmstrip");
  const spotlightViewport = document.querySelector(".spotlight-viewport");
  const spotlightPrev = document.getElementById("spotlightPrev");
  const spotlightNext = document.getElementById("spotlightNext");
  const spotlightBackdrop = document.getElementById("spotlightBackdrop");
  const closeSpotlightButton = document.getElementById("closeSpotlightButton");
  const storybookOverlay = document.getElementById("storybookOverlay");
  const bookCoverButton = document.getElementById("bookCoverButton");
  const bookAgainButton = document.getElementById("bookAgainButton");
  const bookRecipient = document.getElementById("bookRecipient");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const TREE_H = 430;
  const TREE_R = 174;
  const MAX_PHOTOS = 8;
  const PHOTO_DB_NAME = "aurora-noel-memories";
  const PHOTO_STORE_NAME = "photos";

  const MODES = [
    {
      id: "aurora",
      name: "雪夜星村",
      wish: (name) => `愿${name}的每个愿望，都有星光回应。`,
    },
    {
      id: "fireworks",
      name: "烟花祝福",
      wish: (name) => `把新一年的好运，全部送给${name}。`,
    },
    {
      id: "snow",
      name: "雪夜童话",
      wish: (name) => `愿${name}被温柔包围，被惊喜照亮。`,
    },
    {
      id: "memory",
      name: "心动回忆",
      wish: (name) => `愿和${name}共度的每一刻，都被好好珍藏。`,
    },
  ];

  const PALETTES = [
    {
      primary: "#ffe6a8",
      secondary: "#ffb98f",
      highlight: "#fffdf5",
      low: "#3d8066",
      ground: "#d67974",
      fire: ["#fffdf4", "#ffe09a", "#ffb98f"],
    },
    {
      primary: "#ffd166",
      secondary: "#ff5470",
      highlight: "#fffbe2",
      low: "#bd6534",
      ground: "#ffc056",
      fire: ["#ffd46b", "#ff5f80", "#fffbe0"],
    },
    {
      primary: "#e8fbff",
      secondary: "#76bdff",
      highlight: "#ffffff",
      low: "#579bd0",
      ground: "#d47c77",
      fire: ["#effdff", "#7fc4ff", "#ffffff"],
    },
    {
      primary: "#ffd0a0",
      secondary: "#ff72ac",
      highlight: "#fff7d9",
      low: "#c06f73",
      ground: "#ffb08d",
      fire: ["#ffd7a8", "#ff7db6", "#fff6dc"],
    },
  ];

  const paletteKeys = ["primary", "secondary", "highlight", "low", "ground"];
  const currentPalette = {};
  paletteKeys.forEach((key) => {
    currentPalette[key] = hexToRgb(PALETTES[0][key]);
  });

  const state = {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: 1,
    mode: 0,
    name: "平安喜乐",
    yaw: 0.18,
    tilt: -0.025,
    zoom: 1,
    dragging: false,
    pointerStartX: 0,
    pointerStartY: 0,
    pointerLastX: 0,
    pointerLastY: 0,
    dragDistance: 0,
    lastInteraction: 0,
    photo: null,
    photos: [],
    activePhotoId: null,
    toastTimer: 0,
    frameTime: 0,
    autoFireworkAt: 0,
    ambientBurstAt: 0,
    assemblyStart: 0,
    burstStart: -10,
    burstHold: false,
    assemblyAmount: 0,
    burstAmount: 0,
    hasEntered: false,
  };

  let treePoints = [];
  let ribbons = [];
  let groundPoints = [];
  let backgroundStars = [];
  let bokehLights = [];
  let snowflakes = [];
  let memoryMotes = [];
  let flareStars = [];
  let fallingStars = [];
  let sparks = [];
  let fireworkParticles = [];
  let shockwaves = [];
  let viewCosYaw = 1;
  let viewSinYaw = 0;
  let viewCosTilt = 1;
  let viewSinTilt = 0;
  let photoDatabasePromise = null;
  let burstClassTimer = 0;

  function hexToRgb(hex) {
    const value = hex.replace("#", "");
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16),
    ];
  }

  function rgba(color, alpha) {
    return `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;
  }

  function mixRgb(a, b, amount) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * amount),
      Math.round(a[1] + (b[1] - a[1]) * amount),
      Math.round(a[2] + (b[2] - a[2]) * amount),
    ];
  }

  function blendPalette(target, delta) {
    const amount = 1 - Math.exp(-delta * 4.2);
    paletteKeys.forEach((key) => {
      currentPalette[key] = mixRgb(
        currentPalette[key],
        hexToRgb(target[key]),
        amount,
      );
    });
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildSceneObjects() {
    const random = seededRandom(20261225);
    const compact = state.width < 720;
    const strandDots = compact ? 280 : 390;
    const fillDots = compact ? 720 : 1120;
    const baubleDots = compact ? 34 : 50;
    const ringDots = compact ? 44 : 66;

    treePoints = [];
    ribbons = [];

    for (let strand = 0; strand < 4; strand += 1) {
      const ribbon = [];
      for (let i = 0; i < strandDots; i += 1) {
        const f = i / Math.max(1, strandDots - 1);
        const y = 9 + f * (TREE_H - 18);
        const radius = TREE_R * Math.pow(1 - f, 0.97);
        const scallop = 1 + Math.sin(f * Math.PI * 13.5) * 0.075;
        const r = radius * scallop * (0.82 + random() * 0.16);
        const theta =
          f * 5.55 * TAU +
          (strand * TAU) / 4 +
          Math.sin(f * Math.PI * 6) * 0.09 +
          (random() - 0.5) * 0.035;
        const point = {
          x: Math.cos(theta) * r,
          y,
          z: Math.sin(theta) * r,
          size: 0.75 + random() * 0.85,
          tone: random(),
          pulse: random() * TAU,
          kind: "strand",
          phase: f,
        };
        treePoints.push(point);
        if (i % 3 === 0) ribbon.push(point);
      }
      ribbons.push(ribbon);
    }

    for (let i = 0; i < fillDots; i += 1) {
      const f = Math.pow(random(), 0.76);
      const y = 7 + f * (TREE_H - 14);
      const envelope = Math.pow(1 - f, 1.0);
      const radius = TREE_R * envelope * Math.sqrt(random()) * 0.86;
      const theta = random() * TAU;
      treePoints.push({
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        size: 0.55 + random() * 0.8,
        tone: random(),
        pulse: random() * TAU,
        kind: "fill",
      });
    }

    for (let i = 0; i < baubleDots; i += 1) {
      const f = Math.pow(random(), 0.84);
      const y = 22 + f * (TREE_H - 54);
      const radius = TREE_R * Math.pow(1 - f, 0.93) * (0.78 + random() * 0.22);
      const theta = random() * TAU;
      treePoints.push({
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        size: 1.9 + random() * 2.8,
        tone: random(),
        pulse: random() * TAU,
        kind: "bauble",
        festiveIndex: Math.floor(random() * 4),
      });
    }

    groundPoints = [];
    const rings = compact ? 10 : 14;
    for (let ring = 0; ring < rings; ring += 1) {
      const radius = TREE_R * (0.72 + ring * 0.22);
      const count = Math.round(ringDots + ring * (compact ? 3.2 : 7.2));
      for (let i = 0; i < count; i += 1) {
        const angle =
          (i / count) * TAU + ring * 0.41 + (random() - 0.5) * 0.008;
        const jitter = 1 + (random() - 0.5) * 0.014;
        groundPoints.push({
          x: Math.cos(angle) * radius * jitter,
          z: Math.sin(angle) * radius * jitter,
          size: 0.45 + random() * 0.9,
          tone: random(),
          pulse: random() * TAU,
        });
      }
    }

    backgroundStars = Array.from({ length: compact ? 130 : 230 }, () => ({
      x: random(),
      y: random() * 0.84,
      size: 0.45 + Math.pow(random(), 2) * 1.8,
      alpha: 0.18 + random() * 0.75,
      phase: random() * TAU,
    }));

    bokehLights = Array.from({ length: compact ? 8 : 14 }, (_, index) => ({
      x: random(),
      y: 0.08 + random() * 0.8,
      size: 8 + random() * 34,
      alpha: 0.025 + random() * 0.07,
      phase: random() * TAU,
      tone: index % 3,
    }));

    flareStars = Array.from({ length: compact ? 5 : 9 }, (_, index) => {
      const angle = random() * TAU;
      const radius = TREE_R * (0.66 + random() * 1.08);
      return {
        x: Math.cos(angle) * radius,
        y: 44 + random() * (TREE_H - 86),
        z: Math.sin(angle) * radius,
        size: 3.2 + random() * 8,
        phase: random() * TAU,
        tone: index % 4,
      };
    });

    fallingStars = Array.from({ length: compact ? 8 : 15 }, () => ({
      x: random(),
      y: -0.2 + random() * 0.9,
      speed: 0.05 + random() * 0.095,
      length: 18 + random() * 55,
      width: 0.6 + random() * 1.5,
      phase: random() * TAU,
      alpha: 0.26 + random() * 0.55,
    }));

    snowflakes = Array.from({ length: compact ? 90 : 160 }, () => ({
      x: random(),
      y: random(),
      size: 0.55 + Math.pow(random(), 2.15) * 6.2,
      speed: 0.018 + random() * 0.05,
      drift: 0.004 + random() * 0.012,
      phase: random() * TAU,
      alpha: 0.18 + random() * 0.65,
    }));

    memoryMotes = Array.from({ length: compact ? 24 : 42 }, (_, index) => ({
      angle: random() * TAU,
      radius: TREE_R * (1.05 + random() * 1.9),
      height: 60 + random() * (TREE_H - 100),
      size: 1 + random() * 3,
      phase: random() * TAU,
      speed: 0.08 + random() * 0.18,
      isPhoto: index % 7 === 0,
    }));
  }

  function resize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = state.width < 720 ? 0.76 : 0.62;
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    buildSceneObjects();
  }

  function updateDate() {
    const now = new Date();
    let christmasYear = now.getFullYear();
    let christmas = new Date(christmasYear, 11, 25);
    if (
      now.getMonth() === 11 &&
      now.getDate() > 25
    ) {
      christmasYear += 1;
      christmas = new Date(christmasYear, 11, 25);
    }
    const currentDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.max(0, Math.ceil((christmas - currentDay) / 86400000));
    dateLabel.textContent = `25 · DEC · ${christmasYear}`;
    countdownLabel.textContent =
      days === 0 ? "就是今天，圣诞快乐" : `距离圣诞还有 ${days} 天`;
  }

  function effectiveName() {
    return state.name.trim() || "平安喜乐";
  }

  function updateWish() {
    const name = effectiveName();
    greetingName.textContent = name;
    if (bookRecipient) bookRecipient.textContent = name;
    wishText.textContent = MODES[state.mode].wish(name);
    photoCaption.textContent = state.photos.length
      ? `${state.photos.length} 段回忆 · 打开相册`
      : "把回忆挂上树";
    if (state.photos.length && !photoSpotlight.hidden) {
      spotlightCaption.textContent = `TO · ${name}`;
    }
  }

  function setMode(index, options = {}) {
    const safeIndex = ((index % MODES.length) + MODES.length) % MODES.length;
    state.mode = safeIndex;
    const mode = MODES[safeIndex];
    document.body.dataset.mode = mode.id;
    modeButtons.forEach((button, buttonIndex) => {
      const active = buttonIndex === safeIndex;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    sceneLabel.textContent = `${String(safeIndex + 1).padStart(2, "0")} / ${mode.name}`;
    modeIndex.textContent = `${String(safeIndex + 1).padStart(2, "0")} — 04`;
    updateWish();

    if (!options.silent) {
      modeFlash.classList.remove("is-flashing");
      void modeFlash.offsetWidth;
      modeFlash.classList.add("is-flashing");
      const center = treeScreenPosition();
      const burstY = center.y - treeScreenMetrics().height * 0.45;
      shockwaves.push({
        x: center.x,
        y: burstY,
        age: 0,
        life: 1.05,
        size: treeScreenMetrics().height * 0.6,
      });
      burstSparks(center.x, burstY, state.width < 720 ? 48 : 118);
      if (safeIndex === 1) {
        triggerFireworkAt(state.width * 0.76, state.height * 0.29);
        triggerFireworkAt(state.width * 0.39, state.height * 0.21);
      }
    }
  }

  function treeScreenMetrics() {
    const mobile = state.width < 720;
    const height = Math.min(state.height * (mobile ? 0.47 : 0.59), state.height * 0.66) * state.zoom;
    const baseX = state.width * (mobile ? 0.52 : 0.61);
    const baseY = state.height * (mobile ? 0.82 : 0.805);
    return { height, baseX, baseY };
  }

  function treeScreenPosition() {
    const metrics = treeScreenMetrics();
    return { x: metrics.baseX, y: metrics.baseY - metrics.height * 0.48 };
  }

  function updateViewProjection() {
    viewCosYaw = Math.cos(state.yaw);
    viewSinYaw = Math.sin(state.yaw);
    viewCosTilt = Math.cos(state.tilt);
    viewSinTilt = Math.sin(state.tilt);
  }

  function projectPoint(x, y, z, metrics = treeScreenMetrics()) {
    const x1 = x * viewCosYaw + z * viewSinYaw;
    const z1 = -x * viewSinYaw + z * viewCosYaw;
    const y2 = y * viewCosTilt - z1 * viewSinTilt;
    const z2 = y * viewSinTilt + z1 * viewCosTilt;
    const scale = metrics.height / TREE_H;
    const perspective = 0.92 + (z2 / (TREE_R * 4.2)) * 0.16;
    return {
      x: metrics.baseX + x1 * scale * perspective,
      y: metrics.baseY - y2 * scale * perspective + z2 * scale * 0.025,
      depth: Math.max(0, Math.min(1, (z2 + TREE_R) / (TREE_R * 2))),
      scale,
      perspective,
    };
  }

  function isInsideTree(x, y) {
    const { height, baseX, baseY } = treeScreenMetrics();
    const topY = baseY - height * 1.03;
    if (y < topY || y > baseY + height * 0.04) return false;
    const progress = Math.max(0, Math.min(1, (baseY - y) / height));
    const halfWidth = (TREE_R * (height / TREE_H) * (1 - progress) + 12) * 1.1;
    return Math.abs(x - baseX) < halfWidth;
  }

  function drawBackground(time) {
    const { width: w, height: h } = state;
    const gradient = ctx.createRadialGradient(
      w * 0.62,
      h * 0.44,
      0,
      w * 0.62,
      h * 0.44,
      Math.max(w, h) * 0.82,
    );
    gradient.addColorStop(0, "#080712");
    gradient.addColorStop(0.32, "#060611");
    gradient.addColorStop(0.7, "#030309");
    gradient.addColorStop(1, "#010104");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    const modeGlow = ctx.createRadialGradient(
      w * 0.61,
      h * 0.46,
      Math.min(w, h) * 0.02,
      w * 0.61,
      h * 0.46,
      Math.min(w, h) * 0.5,
    );
    modeGlow.addColorStop(0, rgba(currentPalette.primary, 0.075));
    modeGlow.addColorStop(0.38, rgba(currentPalette.secondary, 0.032));
    modeGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = modeGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const light of bokehLights) {
      const drift =
        Math.sin(time * 0.31 + light.phase) * 5 +
        Math.cos(time * 0.17 + light.phase * 1.7) * 3;
      const x = light.x * w + drift;
      const y = light.y * h + Math.cos(time * 0.22 + light.phase) * 7;
      const color =
        light.tone === 0
          ? currentPalette.primary
          : light.tone === 1
            ? currentPalette.secondary
            : currentPalette.highlight;
      const pulse = 0.72 + Math.sin(time * 0.45 + light.phase) * 0.28;
      ctx.fillStyle = rgba(color, light.alpha * pulse * 0.36);
      ctx.beginPath();
      ctx.arc(x, y, light.size, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(color, light.alpha * pulse);
      ctx.beginPath();
      ctx.arc(x, y, light.size * 0.42, 0, TAU);
      ctx.fill();
    }
    for (const star of backgroundStars) {
      const twinkle = 0.58 + Math.sin(time * 0.7 + star.phase) * 0.42;
      ctx.fillStyle = `rgba(226,246,255,${star.alpha * twinkle})`;
      ctx.fillRect(
        Math.round(star.x * w),
        Math.round(star.y * h),
        star.size,
        star.size,
      );
    }
    ctx.restore();

    drawAurora(time);
    drawBackstageLights(time);
  }

  function drawSnowLandscape(time) {
    const intensity =
      state.mode === 2 ? 1 : state.mode === 0 ? 0.72 : state.mode === 3 ? 0.42 : 0.28;
    if (intensity < 0.02) return;
    const { width: w, height: h } = state;
    const metrics = treeScreenMetrics();
    const horizon = metrics.baseY - metrics.height * 0.04;

    ctx.save();
    ctx.globalAlpha = intensity;

    const horizonGlow = ctx.createRadialGradient(
      metrics.baseX,
      horizon - h * 0.08,
      0,
      metrics.baseX,
      horizon - h * 0.08,
      Math.max(w, h) * 0.5,
    );
    horizonGlow.addColorStop(0, "rgba(211,128,119,0.16)");
    horizonGlow.addColorStop(0.42, "rgba(111,63,71,0.08)");
    horizonGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, horizon - h * 0.4, w, h * 0.6);

    const distant = ctx.createLinearGradient(0, horizon - h * 0.28, 0, horizon + h * 0.18);
    distant.addColorStop(0, "rgba(31,79,107,0.18)");
    distant.addColorStop(0.58, "rgba(19,51,72,0.13)");
    distant.addColorStop(1, "rgba(4,12,19,0)");
    ctx.fillStyle = distant;
    ctx.beginPath();
    ctx.moveTo(0, horizon + h * 0.08);
    ctx.lineTo(0, horizon - h * 0.08);
    ctx.lineTo(w * 0.1, horizon - h * 0.14);
    ctx.lineTo(w * 0.19, horizon - h * 0.2);
    ctx.lineTo(w * 0.29, horizon - h * 0.1);
    ctx.lineTo(w * 0.4, horizon - h * 0.25);
    ctx.lineTo(w * 0.5, horizon - h * 0.13);
    ctx.lineTo(w * 0.61, horizon - h * 0.27);
    ctx.lineTo(w * 0.72, horizon - h * 0.12);
    ctx.lineTo(w * 0.84, horizon - h * 0.19);
    ctx.lineTo(w * 0.93, horizon - h * 0.1);
    ctx.lineTo(w, horizon - h * 0.15);
    ctx.lineTo(w, horizon + h * 0.18);
    ctx.closePath();
    ctx.fill();

    const snowField = ctx.createLinearGradient(0, horizon, 0, h);
    snowField.addColorStop(0, "rgba(215,126,119,0.54)");
    snowField.addColorStop(0.32, "rgba(184,96,95,0.78)");
    snowField.addColorStop(1, "rgba(119,55,65,0.94)");
    ctx.fillStyle = snowField;
    ctx.beginPath();
    ctx.moveTo(0, horizon + h * 0.07);
    ctx.bezierCurveTo(
      w * 0.2,
      horizon - h * 0.005,
      w * 0.35,
      horizon + h * 0.09,
      w * 0.53,
      horizon + h * 0.025,
    );
    ctx.bezierCurveTo(
      w * 0.72,
      horizon - h * 0.045,
      w * 0.84,
      horizon + h * 0.08,
      w,
      horizon + h * 0.035,
    );
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255,224,213,0.04)";
    for (let py = horizon + h * 0.03; py < h; py += 13) {
      for (let px = (Math.round(py) % 26) * 2; px < w; px += 31) {
        ctx.fillRect(Math.round(px), Math.round(py), 2, 1);
      }
    }

    ctx.strokeStyle = "rgba(255,222,211,0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, horizon + h * 0.065);
    ctx.bezierCurveTo(
      w * 0.2,
      horizon - h * 0.01,
      w * 0.36,
      horizon + h * 0.08,
      w * 0.53,
      horizon + h * 0.02,
    );
    ctx.bezierCurveTo(
      w * 0.72,
      horizon - h * 0.05,
      w * 0.85,
      horizon + h * 0.072,
      w,
      horizon + h * 0.028,
    );
    ctx.stroke();

    drawSnowVillage(time, w, h, horizon);

    const pineScale = Math.max(0.7, Math.min(1.15, w / 1100));
    const pines = [
      [0.035, 0.84, 0.95],
      [0.09, 0.82, 0.75],
      [0.155, 0.87, 0.53],
      [0.255, 0.91, 0.34],
      [0.79, 0.92, 0.31],
      [0.86, 0.85, 0.7],
      [0.925, 0.88, 0.55],
      [0.978, 0.84, 0.9],
    ];
    for (let i = 0; i < pines.length; i += 1) {
      const [xRatio, yRatio, sizeRatio] = pines[i];
      const x = w * xRatio;
      const y = h * yRatio;
      const height = h * 0.13 * sizeRatio * pineScale;
      const halfWidth = height * 0.29;
      ctx.fillStyle = `rgba(5,18,27,${0.72 + i * 0.025})`;
      for (let tier = 0; tier < 3; tier += 1) {
        const tierY = y - height * (0.15 + tier * 0.23);
        const tierWidth = halfWidth * (1 - tier * 0.2);
        ctx.beginPath();
        ctx.moveTo(x, tierY - height * (0.32 - tier * 0.07));
        ctx.lineTo(x - tierWidth, tierY);
        ctx.lineTo(x + tierWidth, tierY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(223,245,246,0.24)";
      ctx.lineWidth = 1;
      for (let tier = 0; tier < 3; tier += 1) {
        const tierY = y - height * (0.15 + tier * 0.23);
        const tierWidth = halfWidth * (1 - tier * 0.2);
        ctx.beginPath();
        ctx.moveTo(x - tierWidth * 0.72, tierY - height * 0.014);
        ctx.quadraticCurveTo(
          x - tierWidth * 0.16,
          tierY + height * 0.022,
          x,
          tierY - height * 0.018,
        );
        ctx.quadraticCurveTo(
          x + tierWidth * 0.32,
          tierY + height * 0.018,
          x + tierWidth * 0.68,
          tierY - height * 0.012,
        );
        ctx.stroke();
      }
    }

    const wind = Math.sin(time * 0.18) * h * 0.02;
    ctx.strokeStyle = "rgba(226,247,252,0.08)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, horizon + h * 0.12 + wind);
    ctx.bezierCurveTo(
      w * 0.3,
      horizon + h * 0.08 - wind,
      w * 0.67,
      horizon + h * 0.15 + wind,
      w * 0.92,
      horizon + h * 0.09,
    );
    ctx.stroke();
    ctx.restore();
  }

  function drawSnowVillage(time, width, height, horizon) {
    const compact = width < 720;
    const groundY = horizon + height * (compact ? 0.066 : 0.052);
    const houseScale = compact ? 0.9 : 1;

    const drawCottage = ({
      x,
      y,
      scale,
      body = "#26303a",
      roof = "#3e2e2b",
      warm = 1,
      chimney = true,
      wreath = true,
      alpha = 1,
    }) => {
      const houseWidth = scale * houseScale;
      const houseHeight = houseWidth * 0.62;
      const roofHeight = houseWidth * 0.43;
      const half = houseWidth / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = "rgba(0,0,0,0.42)";
      ctx.shadowBlur = houseWidth * 0.18;
      ctx.shadowOffsetY = houseWidth * 0.08;
      ctx.fillStyle = body;
      ctx.fillRect(x - half, y - houseHeight, houseWidth, houseHeight);
      ctx.shadowColor = "transparent";

      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(x - half * 1.17, y - houseHeight + 1);
      ctx.lineTo(x, y - houseHeight - roofHeight);
      ctx.lineTo(x + half * 1.17, y - houseHeight + 1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(229,245,244,0.78)";
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(1.2, houseWidth * 0.032);
      ctx.beginPath();
      ctx.moveTo(x - half * 1.03, y - houseHeight - roofHeight * 0.02);
      ctx.quadraticCurveTo(
        x - half * 0.37,
        y - houseHeight - roofHeight * 0.63,
        x,
        y - houseHeight - roofHeight * 0.91,
      );
      ctx.quadraticCurveTo(
        x + half * 0.38,
        y - houseHeight - roofHeight * 0.62,
        x + half * 1.03,
        y - houseHeight - roofHeight * 0.02,
      );
      ctx.stroke();

      if (chimney) {
        const chimneyX = x + half * 0.54;
        const chimneyY = y - houseHeight - roofHeight * 0.48;
        ctx.fillStyle = "rgba(84,61,54,0.9)";
        ctx.fillRect(
          chimneyX - houseWidth * 0.055,
          chimneyY - houseWidth * 0.2,
          houseWidth * 0.11,
          houseWidth * 0.24,
        );
        ctx.fillStyle = "rgba(237,247,242,0.56)";
        ctx.fillRect(
          chimneyX - houseWidth * 0.055,
          chimneyY - houseWidth * 0.2,
          houseWidth * 0.11,
          houseWidth * 0.026,
        );
        ctx.save();
        ctx.strokeStyle = "rgba(214,226,229,0.17)";
        ctx.lineWidth = Math.max(1, houseWidth * 0.028);
        for (let puff = 0; puff < 3; puff += 1) {
          const life = (time * 0.12 + puff * 0.29) % 1;
          const smokeX =
            chimneyX + Math.sin(time * 0.65 + puff * 2.1) * houseWidth * 0.045;
          const smokeY =
            chimneyY - houseWidth * 0.23 - life * houseWidth * 0.55;
          ctx.globalAlpha = alpha * (1 - life) * 0.34;
          ctx.beginPath();
          ctx.arc(smokeX, smokeY, houseWidth * (0.05 + life * 0.08), 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
      }

      const windowY = y - houseHeight * 0.62;
      const windowWidth = houseWidth * 0.2;
      const windowHeight = houseHeight * 0.25;
      for (const side of [-1, 1]) {
        const windowX = x + side * houseWidth * 0.24;
        const glow = ctx.createRadialGradient(
          windowX,
          windowY,
          0,
          windowX,
          windowY,
          houseWidth * 0.28,
        );
        glow.addColorStop(0, `rgba(255,214,122,${0.22 * warm})`);
        glow.addColorStop(0.42, `rgba(255,166,73,${0.08 * warm})`);
        glow.addColorStop(1, "rgba(255,145,53,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(
          windowX - houseWidth * 0.28,
          windowY - houseWidth * 0.28,
          houseWidth * 0.56,
          houseWidth * 0.56,
        );
        ctx.fillStyle = `rgba(255,214,121,${0.9 * warm})`;
        ctx.fillRect(
          windowX - windowWidth / 2,
          windowY - windowHeight / 2,
          windowWidth,
          windowHeight,
        );
        ctx.strokeStyle = "rgba(96,57,31,0.76)";
        ctx.lineWidth = Math.max(0.7, houseWidth * 0.012);
        ctx.beginPath();
        ctx.moveTo(windowX, windowY - windowHeight / 2);
        ctx.lineTo(windowX, windowY + windowHeight / 2);
        ctx.moveTo(windowX - windowWidth / 2, windowY);
        ctx.lineTo(windowX + windowWidth / 2, windowY);
        ctx.stroke();
      }

      const doorWidth = houseWidth * 0.19;
      const doorHeight = houseHeight * 0.43;
      ctx.fillStyle = "rgba(30,20,19,0.92)";
      ctx.fillRect(
        x - doorWidth / 2,
        y - doorHeight,
        doorWidth,
        doorHeight,
      );

      if (wreath) {
        ctx.strokeStyle = "rgba(53,123,82,0.98)";
        ctx.lineWidth = Math.max(1.2, houseWidth * 0.025);
        ctx.beginPath();
        ctx.arc(x, y - doorHeight * 0.68, houseWidth * 0.045, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = "rgba(210,54,58,0.96)";
        ctx.beginPath();
        ctx.arc(x + houseWidth * 0.023, y - doorHeight * 0.71, houseWidth * 0.011, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = "rgba(235,247,244,0.72)";
      ctx.beginPath();
      ctx.ellipse(x, y - houseHeight, half * 0.94, houseWidth * 0.026, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    };

    const houses = compact
      ? [
          {
            x: width * 0.12,
            y: groundY - height * 0.06,
            scale: 59,
            alpha: 0.86,
            warm: 1.12,
          },
          { x: width * 0.17, y: groundY + height * 0.004, scale: 42, alpha: 0.54 },
          { x: width * 0.31, y: groundY + height * 0.008, scale: 54, alpha: 0.78 },
          { x: width * 0.72, y: groundY + height * 0.012, scale: 48, alpha: 0.68 },
          { x: width * 0.87, y: groundY + height * 0.003, scale: 59, alpha: 0.82 },
          {
            x: width * 0.88,
            y: groundY - height * 0.052,
            scale: 67,
            alpha: 0.9,
            warm: 1.16,
          },
        ]
      : [
          {
            x: width * 0.245,
            y: groundY - height * 0.075,
            scale: 102,
            alpha: 0.92,
            warm: 1.08,
          },
          { x: width * 0.17, y: groundY + height * 0.009, scale: 48, alpha: 0.42 },
          { x: width * 0.31, y: groundY + height * 0.012, scale: 71, alpha: 0.72 },
          { x: width * 0.38, y: groundY + height * 0.002, scale: 56, alpha: 0.62 },
          { x: width * 0.74, y: groundY + height * 0.006, scale: 61, alpha: 0.66 },
          { x: width * 0.82, y: groundY + height * 0.012, scale: 78, alpha: 0.8 },
          { x: width * 0.91, y: groundY + height * 0.001, scale: 51, alpha: 0.46 },
          {
            x: width * 0.855,
            y: groundY - height * 0.058,
            scale: 111,
            alpha: 0.94,
            warm: 1.12,
          },
        ];

    houses.forEach((house, index) => {
      drawCottage({
        ...house,
        body: index % 3 === 0 ? "#32404b" : "#29343e",
        roof:
          index % 3 === 0
            ? "rgba(95,49,48,0.96)"
            : index % 3 === 1
              ? "rgba(69,51,47,0.96)"
              : "rgba(76,48,57,0.96)",
      });
    });

    const churchX = width * (compact ? 0.59 : 0.455);
    const churchY = groundY + height * 0.016;
    const churchWidth = compact ? 31 : 42;
    ctx.save();
    ctx.globalAlpha = compact ? 0.5 : 0.58;
    ctx.fillStyle = "#2c3741";
    ctx.fillRect(
      churchX - churchWidth * 0.42,
      churchY - churchWidth * 0.72,
      churchWidth * 0.84,
      churchWidth * 0.72,
    );
    ctx.fillStyle = "rgba(67,50,52,0.97)";
    ctx.beginPath();
    ctx.moveTo(churchX - churchWidth * 0.54, churchY - churchWidth * 0.69);
    ctx.lineTo(churchX, churchY - churchWidth * 1.08);
    ctx.lineTo(churchX + churchWidth * 0.54, churchY - churchWidth * 0.69);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#34404a";
    ctx.fillRect(
      churchX - churchWidth * 0.18,
      churchY - churchWidth * 1.63,
      churchWidth * 0.36,
      churchWidth * 0.72,
    );
    ctx.fillStyle = "rgba(72,52,53,0.98)";
    ctx.beginPath();
    ctx.moveTo(churchX - churchWidth * 0.28, churchY - churchWidth * 1.61);
    ctx.lineTo(churchX, churchY - churchWidth * 2.17);
    ctx.lineTo(churchX + churchWidth * 0.28, churchY - churchWidth * 1.61);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(231,245,240,0.82)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(churchX - churchWidth * 0.5, churchY - churchWidth * 0.73);
    ctx.lineTo(churchX, churchY - churchWidth * 1.03);
    ctx.lineTo(churchX + churchWidth * 0.5, churchY - churchWidth * 0.73);
    ctx.moveTo(churchX - churchWidth * 0.24, churchY - churchWidth * 1.64);
    ctx.lineTo(churchX, churchY - churchWidth * 2.06);
    ctx.lineTo(churchX + churchWidth * 0.24, churchY - churchWidth * 1.64);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,207,105,0.88)";
    ctx.fillRect(
      churchX - churchWidth * 0.08,
      churchY - churchWidth * 1.18,
      churchWidth * 0.16,
      churchWidth * 0.24,
    );
    ctx.restore();
  }

  function drawEvergreenTree(time) {
    const metrics = treeScreenMetrics();
    const visibility =
      state.assemblyAmount * (1 - Math.min(1, state.burstAmount * 0.94));
    if (visibility < 0.025) return;

    const { baseX: cx, baseY, height } = metrics;
    const topY = baseY - height * 0.98;
    const trunkWidth = height * 0.043;

    ctx.save();
    ctx.globalAlpha = visibility;
    ctx.globalCompositeOperation = "source-over";

    const trunk = ctx.createLinearGradient(
      cx - trunkWidth,
      topY,
      cx + trunkWidth,
      baseY,
    );
    trunk.addColorStop(0, "rgba(60,39,24,0.9)");
    trunk.addColorStop(0.55, "rgba(43,27,18,0.96)");
    trunk.addColorStop(1, "rgba(20,13,10,1)");
    ctx.fillStyle = trunk;
    ctx.beginPath();
    ctx.moveTo(cx - trunkWidth * 0.45, baseY - height * 0.26);
    ctx.lineTo(cx + trunkWidth * 0.45, baseY - height * 0.26);
    ctx.lineTo(cx + trunkWidth * 0.72, baseY + height * 0.018);
    ctx.lineTo(cx - trunkWidth * 0.72, baseY + height * 0.018);
    ctx.closePath();
    ctx.fill();

    const baseGlow = ctx.createRadialGradient(
      cx,
      baseY - height * 0.14,
      0,
      cx,
      baseY - height * 0.14,
      height * 0.42,
    );
    baseGlow.addColorStop(0, "rgba(54,112,82,0.18)");
    baseGlow.addColorStop(0.5, "rgba(20,73,55,0.09)");
    baseGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = baseGlow;
    ctx.fillRect(cx - height * 0.45, baseY - height * 0.55, height * 0.9, height * 0.55);

    const layers = 9;
    for (let layer = 0; layer < layers; layer += 1) {
      const progress = (layer + 1) / layers;
      const layerCenterY =
        topY + height * (0.055 + Math.pow(progress, 0.9) * 0.84);
      const halfWidth = height * (0.025 + Math.pow(progress, 0.78) * 0.272);
      const tierHeight = height * (0.11 + progress * 0.045);
      const sway = Math.sin(time * 0.36 + layer * 0.54) * height * 0.0018;
      const left = cx - halfWidth;
      const right = cx + halfWidth;
      const top = layerCenterY - tierHeight * 0.9;
      const bottom = layerCenterY + tierHeight * 0.17;

      const pine = ctx.createLinearGradient(left, top, right, bottom);
      pine.addColorStop(0, "rgba(5,34,28,0.74)");
      pine.addColorStop(0.34, "rgba(12,66,48,0.82)");
      pine.addColorStop(0.7, "rgba(8,52,42,0.88)");
      pine.addColorStop(1, "rgba(3,27,24,0.78)");
      ctx.fillStyle = pine;
      ctx.beginPath();
      ctx.moveTo(cx + sway, top);
      ctx.lineTo(cx - halfWidth * 0.13 + sway, top + tierHeight * 0.44);
      ctx.lineTo(left * 0.56 + cx * 0.44, top + tierHeight * 0.54);
      ctx.lineTo(cx - halfWidth * 0.33 + sway, top + tierHeight * 0.67);
      ctx.lineTo(left, bottom - tierHeight * 0.12);
      ctx.lineTo(cx - halfWidth * 0.67, bottom - tierHeight * 0.015);
      ctx.lineTo(cx - halfWidth * 0.46, top + tierHeight * 0.78);
      ctx.lineTo(cx + sway, bottom + tierHeight * 0.08);
      ctx.lineTo(cx + halfWidth * 0.46, top + tierHeight * 0.78);
      ctx.lineTo(cx + halfWidth * 0.67, bottom - tierHeight * 0.015);
      ctx.lineTo(right, bottom - tierHeight * 0.12);
      ctx.lineTo(cx + halfWidth * 0.33 + sway, top + tierHeight * 0.67);
      ctx.lineTo(right * 0.56 + cx * 0.44, top + tierHeight * 0.54);
      ctx.lineTo(cx + halfWidth * 0.13 + sway, top + tierHeight * 0.44);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle =
        layer % 2 === 0
          ? "rgba(218,241,230,0.22)"
          : "rgba(163,211,190,0.13)";
      ctx.lineWidth = Math.max(0.7, height * 0.0014);
      ctx.beginPath();
      ctx.moveTo(cx - halfWidth * 0.78, bottom - tierHeight * 0.09);
      ctx.lineTo(cx - halfWidth * 0.33, top + tierHeight * 0.66);
      ctx.moveTo(cx + halfWidth * 0.78, bottom - tierHeight * 0.09);
      ctx.lineTo(cx + halfWidth * 0.33, top + tierHeight * 0.66);
      ctx.stroke();

      if (layer > 1 && layer < layers - 1) {
        for (const side of [-1, 1]) {
          if ((layer + (side > 0 ? 1 : 0)) % 2 !== 0) continue;
          const lightX = cx + side * halfWidth * 0.78 + sway;
          const lightY = bottom - tierHeight * 0.16;
          const glow = ctx.createRadialGradient(
            lightX,
            lightY,
            0,
            lightX,
            lightY,
            height * 0.018,
          );
          glow.addColorStop(0, "rgba(255,241,171,0.8)");
          glow.addColorStop(0.24, "rgba(255,193,92,0.34)");
          glow.addColorStop(1, "rgba(255,158,59,0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lightX, lightY, height * 0.018, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "rgba(255,240,176,0.92)";
          ctx.beginPath();
          ctx.arc(lightX, lightY, Math.max(1.1, height * 0.0024), 0, TAU);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawGifts(time) {
    const metrics = treeScreenMetrics();
    const visibility =
      state.assemblyAmount * (1 - Math.min(1, state.burstAmount * 0.8));
    if (visibility < 0.03) return;
    const { baseX: cx, baseY, height } = metrics;

    const drawGift = (x, y, width, boxColor, ribbonColor, rotation) => {
      const boxHeight = width * 0.74;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = width * 0.3;
      ctx.shadowOffsetY = width * 0.12;
      ctx.fillStyle = boxColor;
      ctx.fillRect(-width / 2, -boxHeight, width, boxHeight);
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(-width / 2, -boxHeight, width, boxHeight * 0.14);
      ctx.fillStyle = ribbonColor;
      ctx.fillRect(-width * 0.075, -boxHeight, width * 0.15, boxHeight);
      ctx.fillRect(-width / 2, -boxHeight * 0.57, width, boxHeight * 0.13);
      ctx.strokeStyle = "rgba(255,248,221,0.54)";
      ctx.lineWidth = Math.max(0.7, width * 0.008);
      ctx.beginPath();
      ctx.moveTo(-width * 0.42, -boxHeight * 0.92);
      ctx.lineTo(width * 0.34, -boxHeight * 0.1);
      ctx.stroke();
      ctx.fillStyle = ribbonColor;
      ctx.beginPath();
      ctx.ellipse(-width * 0.075, -boxHeight, width * 0.11, boxHeight * 0.1, -0.52, 0, TAU);
      ctx.ellipse(width * 0.075, -boxHeight, width * 0.11, boxHeight * 0.1, 0.52, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(244,251,248,0.56)";
      ctx.beginPath();
      ctx.ellipse(0, -boxHeight * 0.96, width * 0.32, boxHeight * 0.045, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    };

    ctx.save();
    ctx.globalAlpha = visibility;
    drawGift(
      cx - height * 0.245,
      baseY + height * 0.012,
      height * 0.092,
      "rgba(150,41,48,0.96)",
      "rgba(236,190,102,0.98)",
      -0.07,
    );
    drawGift(
      cx + height * 0.19,
      baseY + height * 0.01,
      height * 0.082,
      "rgba(28,87,64,0.96)",
      "rgba(222,57,67,0.95)",
      0.055,
    );
    drawGift(
      cx - height * 0.045,
      baseY + height * 0.027,
      height * 0.124,
      "rgba(213,190,151,0.96)",
      "rgba(121,38,44,0.96)",
      0.012,
    );

    for (const side of [-1, 1]) {
      const lanternX = cx + side * height * 0.355;
      const lanternY = baseY - height * 0.03;
      const glow = ctx.createRadialGradient(
        lanternX,
        lanternY,
        0,
        lanternX,
        lanternY,
        height * 0.055,
      );
      const pulse = 0.88 + Math.sin(time * 1.7 + side) * 0.12;
      glow.addColorStop(0, `rgba(255,219,125,${0.56 * pulse})`);
      glow.addColorStop(0.28, `rgba(255,163,70,${0.2 * pulse})`);
      glow.addColorStop(1, "rgba(255,142,56,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, height * 0.055, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(105,35,33,0.92)";
      ctx.fillRect(lanternX - height * 0.012, lanternY - height * 0.035, height * 0.024, height * 0.038);
      ctx.fillStyle = "rgba(255,212,116,0.88)";
      ctx.fillRect(
        lanternX - height * 0.006,
        lanternY - height * 0.028,
        height * 0.012,
        height * 0.023,
      );
    }
    ctx.restore();
  }

  function drawBackstageLights(time) {
    const strength =
      state.mode === 1 ? 1 : state.mode === 2 ? 0.24 : state.mode === 3 ? 0.16 : 0.08;
    const metrics = treeScreenMetrics();
    const tipY = metrics.baseY - metrics.height * 1.06;
    const originX = metrics.baseX;
    const pulse = 0.78 + Math.sin(time * 0.55) * 0.22;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(originX, tipY);

    for (let i = 0; i < 7; i += 1) {
      const spread = (i - 3) / 3;
      const beamLength = metrics.height * (1.1 + (i % 3) * 0.09);
      const reach = metrics.height * (0.58 + Math.abs(spread) * 0.2);
      const gradient = ctx.createLinearGradient(
        0,
        0,
        spread * reach,
        beamLength,
      );
      gradient.addColorStop(
        0,
        rgba(
          i % 2 ? currentPalette.primary : currentPalette.secondary,
          0.045 * pulse * strength,
        ),
      );
      gradient.addColorStop(
        0.42,
        rgba(currentPalette.primary, 0.018 * pulse * strength),
      );
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(2, 0);
      ctx.lineTo(spread * reach + metrics.height * 0.13, beamLength);
      ctx.lineTo(spread * reach - metrics.height * 0.13, beamLength);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAurora(time) {
    const { width: w, height: h } = state;
    const strength =
      state.mode === 0 ? 1 : state.mode === 2 ? 0.38 : state.mode === 3 ? 0.24 : 0.12;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let band = 0; band < 3; band += 1) {
      const yBase = h * (0.12 + band * 0.055);
      const ribbon = ctx.createLinearGradient(0, yBase - h * 0.11, 0, yBase + h * 0.1);
      ribbon.addColorStop(0, "rgba(255,255,255,0)");
      ribbon.addColorStop(
        0.42,
        rgba(band === 1 ? currentPalette.secondary : currentPalette.primary, 0.045 * strength),
      );
      ribbon.addColorStop(
        0.68,
        rgba(band === 1 ? currentPalette.primary : currentPalette.secondary, 0.032 * strength),
      );
      ribbon.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath();
      ctx.moveTo(-20, yBase);
      for (let x = -20; x <= w + 20; x += Math.max(24, w / 32)) {
        const wave =
          Math.sin(x * 0.006 + time * 0.19 + band * 1.35) * (h * 0.036) +
          Math.sin(x * 0.013 - time * 0.12 + band) * (h * 0.014);
        ctx.lineTo(x, yBase + wave);
      }
      ctx.lineTo(w + 20, yBase + h * 0.14);
      for (let x = w + 20; x >= -20; x -= Math.max(24, w / 32)) {
        const wave =
          Math.sin(x * 0.006 + time * 0.19 + band * 1.35) * (h * 0.036) +
          Math.sin(x * 0.013 - time * 0.12 + band) * (h * 0.014);
        ctx.lineTo(x, yBase + h * 0.1 + wave);
      }
      ctx.closePath();
      ctx.fillStyle = ribbon;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawGroundGlow() {
    const { height, baseX, baseY } = treeScreenMetrics();
    const glow = ctx.createRadialGradient(
      baseX,
      baseY,
      0,
      baseX,
      baseY,
      Math.max(height * 0.78, 120),
    );
    glow.addColorStop(0, rgba(currentPalette.secondary, 0.23));
    glow.addColorStop(0.3, rgba(currentPalette.primary, 0.13));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.fillRect(
      baseX - height,
      baseY - height * 0.6,
      height * 2,
      height * 1.2,
    );
    ctx.strokeStyle = rgba(currentPalette.primary, 0.16);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(
      baseX,
      baseY,
      height * 0.46,
      height * 0.105,
      0,
      0,
      TAU,
    );
    ctx.stroke();
    ctx.strokeStyle = rgba(currentPalette.secondary, 0.1);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(
      baseX,
      baseY,
      height * 0.49,
      height * 0.115,
      0,
      0,
      TAU,
    );
    ctx.stroke();
    ctx.restore();
  }

  function drawGround(time) {
    const metrics = treeScreenMetrics();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const point of groundPoints) {
      const projected = projectPoint(point.x, 0.4, point.z, metrics);
      const twinkle = 0.48 + Math.sin(time * 1.15 + point.pulse) * 0.32;
      const alpha = (0.12 + projected.depth * 0.52) * twinkle;
      const color =
        point.tone > 0.72 ? currentPalette.secondary : currentPalette.ground;
      const size = point.size * (0.7 + projected.depth * 0.8);
      if (point.tone > 0.42) {
        ctx.fillStyle = rgba(color, alpha * 0.38);
        ctx.fillRect(
          projected.x - size * 1.5,
          projected.y - size * 1.5,
          size * 4,
          size * 4,
        );
      }
      ctx.fillStyle = rgba(color, alpha);
      ctx.fillRect(projected.x, projected.y, size, size);
    }

    ctx.restore();
  }

  function pointColor(point) {
    if (point.kind === "bauble") {
      const festiveColors = [
        [217, 58, 68],
        [246, 197, 102],
        [220, 241, 226],
        [77, 154, 113],
      ];
      return festiveColors[point.festiveIndex % festiveColors.length];
    }
    if (point.kind === "strand") {
      return mixRgb(currentPalette.primary, currentPalette.secondary, point.tone);
    }
    return point.tone > 0.54
      ? mixRgb(currentPalette.highlight, currentPalette.secondary, (point.tone - 0.54) * 1.35)
      : mixRgb(currentPalette.primary, currentPalette.highlight, point.tone * 0.6);
  }

  function drawTree(time) {
    const metrics = treeScreenMetrics();
    const pulse = state.mode === 1 ? 0.1 * Math.sin(time * 3.4) : 0;
    const assembly = state.assemblyAmount;
    const scatter = 1 - assembly;
    const burst = state.burstAmount;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const point of treePoints) {
      const projected = projectPoint(point.x, point.y, point.z, metrics);
      let renderX = projected.x;
      let renderY = projected.y;
      if (scatter > 0.001) {
        const scatterAngle =
          point.pulse * 2.4 + point.tone * TAU + time * (0.45 + point.tone);
        const scatterRadius =
          (24 + point.tone * 145 + (1 - projected.depth) * 85) * scatter;
        renderX += Math.cos(scatterAngle) * scatterRadius;
        renderY += Math.sin(scatterAngle) * scatterRadius * 0.72;
      }
      if (burst > 0.001) {
        const blastAngle = point.pulse * 3.1 + point.tone * TAU;
        const orbit =
          Math.sin(time * 0.62 + point.pulse * 2.2) * 0.24 +
          point.tone * 0.16;
        const blast =
          burst * (34 + (1 - projected.depth) * 190 + point.tone * 74);
        renderX += Math.cos(blastAngle + time * 0.35 + orbit) * blast;
        renderY += Math.sin(blastAngle + time * 0.35 + orbit) * blast * 0.78;
      }
      const twinkle =
        0.7 + Math.sin(time * (point.kind === "bauble" ? 2.2 : 1.25) + point.pulse) * 0.3;
      const isBauble = point.kind === "bauble";
      const color = pointColor(point);
      const risingWave = Math.pow(
        Math.max(0, Math.sin(point.y * 0.017 - time * 3.1 + projected.depth)),
        11,
      );
      const depthAlpha = 0.24 + projected.depth * 0.9;
      const alpha = Math.min(
        1,
        (isBauble ? 0.82 : 0.44 + point.tone * 0.52 + risingWave * 0.3) *
          depthAlpha *
          twinkle *
          (1 + pulse + burst * 0.36) *
          (0.16 + assembly * 0.84),
      );
      const size =
        point.size *
        (0.68 + projected.depth * 0.8) *
        (isBauble ? 1.28 : 1.08 + risingWave * 0.24) *
        (1 + burst * 0.62 + scatter * 0.28);

      if (isBauble) {
        ctx.fillStyle = rgba(color, alpha * 0.12);
        ctx.beginPath();
        ctx.arc(renderX, renderY, size * 6.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba(color, alpha * 0.3);
        ctx.beginPath();
        ctx.arc(renderX, renderY, size * 2.7, 0, TAU);
        ctx.fill();
      }

      if (isBauble || point.kind === "strand" || risingWave > 0.2 || point.tone > 0.84) {
        ctx.fillStyle = rgba(color, alpha * 0.42);
        ctx.fillRect(
          renderX - size * 1.7,
          renderY - size * 1.7,
          size * 3.4,
          size * 3.4,
        );
      }
      ctx.fillStyle = rgba(color, alpha);
      const core = Math.max(0.7, size * 0.66);
      ctx.fillRect(renderX, renderY, core, core);

      if (isBauble || risingWave > 0.66) {
        const ray = size * (5.5 + risingWave * 4);
        ctx.strokeStyle = rgba(color, alpha * 0.55);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(renderX - ray, renderY);
        ctx.lineTo(renderX + ray, renderY);
        ctx.moveTo(renderX, renderY - ray);
        ctx.lineTo(renderX, renderY + ray);
        ctx.stroke();
      }
    }

    ctx.restore();
    drawFlareStars(time, metrics);
    drawStar(time, metrics);
  }

  function drawRibbons(time, metrics) {
    const shimmer = 0.76 + Math.sin(time * 1.4) * 0.24;
    const assembly = state.assemblyAmount;
    const scatter = 1 - assembly;
    const burst = state.burstAmount;
    const visibility = assembly * (1 - burst * 0.9);
    if (visibility < 0.015) return;
    ribbons.forEach((ribbon, ribbonIndex) => {
      if (ribbon.length < 2) return;
      const color =
        ribbonIndex % 2 === 0
          ? currentPalette.primary
          : currentPalette.secondary;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ribbon.forEach((point, index) => {
        const projected = projectPoint(point.x, point.y, point.z, metrics);
        let x = projected.x;
        let y = projected.y;
        if (scatter > 0.001) {
          const angle =
            point.pulse * 2.4 + point.tone * TAU + time * (0.45 + point.tone);
          const radius =
            (24 + point.tone * 145 + (1 - projected.depth) * 85) * scatter;
          x += Math.cos(angle) * radius;
          y += Math.sin(angle) * radius * 0.72;
        }
        if (burst > 0.001) {
          const angle = point.pulse * 3.1 + point.tone * TAU;
          const orbit =
            Math.sin(time * 0.62 + point.pulse * 2.2) * 0.24 +
            point.tone * 0.16;
          const radius =
            burst * (34 + (1 - projected.depth) * 190 + point.tone * 74);
          x += Math.cos(angle + time * 0.35 + orbit) * radius;
          y += Math.sin(angle + time * 0.35 + orbit) * radius * 0.78;
        }
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = rgba(color, 0.055 * shimmer * visibility);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = rgba(color, 0.2 * shimmer * visibility);
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = rgba(
        currentPalette.highlight,
        0.24 * shimmer * visibility,
      );
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawFlareStars(time, metrics) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const star of flareStars) {
      const projected = projectPoint(star.x, star.y, star.z, metrics);
      const pulse = 0.45 + Math.max(0, Math.sin(time * 1.5 + star.phase)) * 0.75;
      const color =
        star.tone === 0
          ? currentPalette.highlight
          : star.tone === 1
            ? currentPalette.secondary
            : currentPalette.primary;
      const radius = star.size * (0.65 + projected.depth * 0.82) * pulse;
      const halo = ctx.createRadialGradient(
        projected.x,
        projected.y,
        0,
        projected.x,
        projected.y,
        radius * 6.5,
      );
      halo.addColorStop(0, rgba(currentPalette.highlight, 0.96 * pulse));
      halo.addColorStop(0.13, rgba(color, 0.72 * pulse));
      halo.addColorStop(0.4, rgba(color, 0.16 * pulse));
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y, radius * 6.5, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = rgba(currentPalette.highlight, 0.72 * pulse);
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      ctx.moveTo(projected.x - radius * 3.8, projected.y);
      ctx.lineTo(projected.x + radius * 3.8, projected.y);
      ctx.moveTo(projected.x, projected.y - radius * 3.8);
      ctx.lineTo(projected.x, projected.y + radius * 3.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar(time, metrics) {
    const tip = projectPoint(0, TREE_H + 24, 0, metrics);
    const pulse = 0.95 + Math.sin(time * 2.1) * 0.11;
    const radius = Math.max(12, metrics.height * 0.042) * pulse;
    const glowRadius = radius * 6.2;
    const glow = ctx.createRadialGradient(
      tip.x,
      tip.y,
      0,
      tip.x,
      tip.y,
      glowRadius,
    );
    glow.addColorStop(0, "rgba(255,252,224,1)");
    glow.addColorStop(0.1, "rgba(255,238,166,0.96)");
    glow.addColorStop(0.28, "rgba(255,193,92,0.42)");
    glow.addColorStop(0.55, "rgba(255,151,77,0.11)");
    glow.addColorStop(1, "rgba(0,0,0,0)");

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, glowRadius, 0, TAU);
    ctx.fill();

    ctx.translate(tip.x, tip.y);
    ctx.rotate(Math.sin(time * 0.4) * 0.06);
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const pointRadius = i % 2 === 0 ? radius : radius * 0.41;
      const px = Math.cos(angle) * pointRadius;
      const py = Math.sin(angle) * pointRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(255,239,166,0.99)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(currentPalette.highlight, 0.8);
    ctx.stroke();

    ctx.fillStyle = rgba(currentPalette.highlight, 0.96);
    ctx.fillRect(-glowRadius * 0.52, -0.8, glowRadius * 1.04, 1.6);
    ctx.fillRect(-0.8, -glowRadius * 0.52, 1.6, glowRadius * 1.04);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-glowRadius * 0.24, -0.55, glowRadius * 0.48, 1.1);
    ctx.fillRect(-0.55, -glowRadius * 0.24, 1.1, glowRadius * 0.48);
    ctx.restore();
  }

  function drawSnow(time, delta) {
    const density =
      state.mode === 2 ? 1 : state.mode === 0 ? 0.62 : state.mode === 3 ? 0.35 : 0.18;
    const { width: w, height: h } = state;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    snowflakes.forEach((flake) => {
      if (!reducedMotion) {
        flake.y += delta * flake.speed;
        flake.x +=
          delta * (flake.drift + Math.sin(time * 0.75 + flake.phase) * 0.0035);
      }
      if (flake.y > 1.06) {
        flake.y = -0.05;
        flake.x = Math.random();
      }
      if (flake.x > 1.04) flake.x = -0.03;
      if (flake.x < -0.04) flake.x = 1.03;
      const flakeX = flake.x * w;
      const flakeY = flake.y * h;
      if (flake.size > 1.8) {
        ctx.fillStyle = `rgba(255,250,255,${flake.alpha * density * 0.1})`;
        ctx.beginPath();
        ctx.arc(flakeX, flakeY, flake.size * 3.2, 0, TAU);
        ctx.fill();
      }
      if (flake.size > 2.75) {
        const radius = flake.size * (1.72 + Math.sin(time + flake.phase) * 0.08);
        ctx.save();
        ctx.translate(flakeX, flakeY);
        ctx.rotate(time * 0.11 + flake.phase);
        ctx.strokeStyle = `rgba(247,253,255,${flake.alpha * density * 0.56})`;
        ctx.lineWidth = Math.max(0.55, flake.size * 0.11);
        ctx.beginPath();
        for (let arm = 0; arm < 6; arm += 1) {
          const angle = (arm / 6) * TAU;
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          ctx.moveTo(0, 0);
          ctx.lineTo(dx * radius, dy * radius);
          const branchX = dx * radius * 0.58;
          const branchY = dy * radius * 0.58;
          for (const side of [-1, 1]) {
            const branchAngle = angle + side * 0.68;
            ctx.moveTo(branchX, branchY);
            ctx.lineTo(
              branchX + Math.cos(branchAngle) * radius * 0.28,
              branchY + Math.sin(branchAngle) * radius * 0.28,
            );
          }
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = `rgba(255,250,255,${flake.alpha * density})`;
      ctx.beginPath();
      ctx.arc(flakeX, flakeY, flake.size, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawFallingStars(time, delta) {
    const density =
      state.mode === 1 ? 1 : state.mode === 0 ? 0.82 : state.mode === 2 ? 0.68 : 0.48;
    const { width: w, height: h } = state;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    for (const star of fallingStars) {
      if (!reducedMotion) {
        star.y += delta * star.speed;
        star.x -=
          delta *
          (0.011 + Math.sin(time * 0.8 + star.phase) * 0.0028);
      }
      if (star.y > 1.08 || star.x < -0.12) {
        star.y = -0.12 - Math.random() * 0.18;
        star.x = 0.38 + Math.random() * 0.78;
      }
      const x = star.x * w;
      const y = star.y * h;
      const length = star.length * (1 + star.y * 0.35);
      const color =
        star.phase > 3.8 ? currentPalette.secondary : currentPalette.primary;
      const shimmer = 0.72 + Math.sin(time * 2.3 + star.phase) * 0.28;
      ctx.strokeStyle = rgba(color, star.alpha * shimmer * density * 0.34);
      ctx.lineWidth = star.width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length * 0.36, y - length);
      ctx.stroke();
      ctx.strokeStyle = rgba(currentPalette.highlight, star.alpha * shimmer * density);
      ctx.lineWidth = Math.max(0.5, star.width * 0.42);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length * 0.09, y - length * 0.25);
      ctx.stroke();
      ctx.fillStyle = rgba(currentPalette.highlight, star.alpha * density);
      ctx.beginPath();
      ctx.arc(x, y, star.width * 1.45, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMemoryMotes(time) {
    if (state.mode !== 3 && state.mode !== 0) return;
    const metrics = treeScreenMetrics();
    const intensity = state.mode === 3 ? 1 : 0.26;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    memoryMotes.forEach((mote, index) => {
      const angle = mote.angle + time * mote.speed * (state.mode === 3 ? 0.24 : 0.1);
      const x = Math.cos(angle) * mote.radius;
      const z = Math.sin(angle) * mote.radius;
      const y =
        mote.height +
        Math.sin(time * 0.55 + mote.phase) * 8 +
        Math.sin(angle * 1.7) * 8;
      const projected = projectPoint(x, y, z, metrics);

      const motePhoto =
        state.photos.length > 0
          ? state.photos[index % state.photos.length].image
          : null;
      if (mote.isPhoto && motePhoto && state.mode === 3) {
        const size = 18 + (index % 4) * 3;
        ctx.save();
        ctx.globalAlpha = 0.34 * intensity;
        ctx.beginPath();
        ctx.arc(projected.x, projected.y, size, 0, TAU);
        ctx.clip();
        drawCoverImage(
          ctx,
          motePhoto,
          projected.x - size,
          projected.y - size,
          size * 2,
          size * 2,
        );
        ctx.restore();
        ctx.strokeStyle = rgba(currentPalette.secondary, 0.28 * intensity);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(projected.x, projected.y, size, 0, TAU);
        ctx.stroke();
      } else {
        const alpha =
          (0.1 + projected.depth * 0.42) *
          (0.56 + Math.sin(time * 1.1 + mote.phase) * 0.44) *
          intensity;
        ctx.fillStyle = rgba(currentPalette.highlight, alpha);
        ctx.fillRect(
          projected.x,
          projected.y,
          mote.size * (0.7 + projected.depth),
          mote.size * (0.7 + projected.depth),
        );
      }
    });

    ctx.restore();
  }

  function drawPhotoFrames(time) {
    if (!state.photos.length || state.assemblyAmount < 0.48) return;
    const metrics = treeScreenMetrics();
    const slots = [
      [-255, 334, 44],
      [254, 292, -34],
      [-330, 178, -18],
      [318, 438, 22],
      [-178, 472, -92],
      [184, 494, 88],
      [-346, 390, 72],
      [346, 182, -62],
    ];
    const maxPhotos = state.width < 720 ? 5 : MAX_PHOTOS;
    const intensity = state.mode === 3 ? 1 : state.mode === 0 ? 0.72 : 0.54;
    const burst = state.burstAmount;
    const visibility =
      state.assemblyAmount * (0.82 + burst * 0.18) * intensity;
    if (visibility < 0.02) return;

    ctx.save();
    for (let index = 0; index < Math.min(state.photos.length, maxPhotos); index += 1) {
      const photo = state.photos[index];
      const slot = slots[index];
      const projected = projectPoint(slot[0], slot[1], slot[2], metrics);
      const burstAngle =
        Math.atan2(
          projected.y - (metrics.baseY - metrics.height * 0.46),
          projected.x - metrics.baseX,
        ) +
        (index % 2 ? 0.08 : -0.08);
      const burstDistance =
        burst *
        (state.width < 720 ? 105 : 185) *
        (0.86 + (index % 3) * 0.16);
      const frameX = projected.x + Math.cos(burstAngle) * burstDistance;
      const frameY =
        projected.y +
        Math.sin(burstAngle) * burstDistance * 0.72 -
        burst * 18;
      const width =
        (state.mode === 3 ? 76 : 62) *
        projected.scale *
        (0.82 + projected.depth * 0.38) *
        (1 + burst * 0.76);
      const height = width * 1.22;
      if (
        frameX < -width ||
        frameX > state.width + width ||
        frameY < -height ||
        frameY > state.height + height
      ) {
        continue;
      }
      const tilt =
        Math.sin(time * 0.42 + index * 1.3) * 0.035 +
        (index % 2 ? 1 : -1) * (0.025 + burst * 0.36);
      ctx.save();
      ctx.translate(frameX, frameY);
      ctx.rotate(tilt);
      ctx.globalAlpha =
        visibility * (0.46 + projected.depth * 0.42) * (0.92 + burst * 0.08);
      if (burst > 0.08) {
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 1.1);
        glow.addColorStop(0, rgba(currentPalette.highlight, 0.22 * burst));
        glow.addColorStop(0.42, rgba(currentPalette.secondary, 0.09 * burst));
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(-width, -height, width * 2, height * 2);
      }
      ctx.fillStyle = "rgba(5, 9, 15, 0.76)";
      ctx.fillRect(-width / 2 - 3, -height / 2 - 3, width + 6, height + 6);
      ctx.beginPath();
      ctx.rect(-width / 2, -height / 2, width, height);
      ctx.clip();
      drawCoverImage(
        ctx,
        photo.image,
        -width / 2,
        -height / 2,
        width,
        height,
      );
      ctx.restore();

      ctx.save();
      ctx.translate(frameX, frameY);
      ctx.rotate(tilt);
      ctx.globalAlpha = visibility;
      ctx.strokeStyle = rgba(currentPalette.highlight, 0.58);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-width / 2, -height / 2, width, height);
      ctx.strokeStyle = rgba(currentPalette.secondary, 0.22);
      ctx.strokeRect(-width / 2 - 4, -height / 2 - 4, width + 8, height + 8);
      ctx.restore();
    }
    ctx.restore();
    drawBurstHeroPhoto(metrics);
  }

  function drawBurstHeroPhoto(metrics) {
    const record = activePhotoRecord();
    const burst = state.burstAmount;
    if (!record || burst < 0.035) return;
    const center = projectPoint(0, TREE_H * 0.52, 0, metrics);
    const maxWidth = Math.min(
      state.width * (state.width < 720 ? 0.46 : 0.28),
      state.width < 720 ? 250 : 360,
    );
    const width = maxWidth * (0.62 + burst * 0.48);
    const height = width * 1.18;
    const alpha = Math.min(1, burst * 1.35);
    const tilt = Math.sin(state.frameTime * 1.2) * 0.025 * burst;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(center.x, center.y);
    ctx.rotate(tilt);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.95);
    glow.addColorStop(0, rgba(currentPalette.highlight, 0.26));
    glow.addColorStop(0.38, rgba(currentPalette.primary, 0.11));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-width, -height, width * 2, height * 2);
    ctx.fillStyle = "rgba(4,10,16,0.9)";
    ctx.fillRect(-width / 2 - 7, -height / 2 - 7, width + 14, height + 14);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-width / 2, -height / 2, width, height);
    ctx.clip();
    drawCoverImage(
      ctx,
      record.image,
      -width / 2,
      -height / 2,
      width,
      height,
    );
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.86)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-width / 2, -height / 2, width, height);
    ctx.strokeStyle = rgba(currentPalette.primary, 0.56);
    ctx.lineWidth = 1;
    ctx.strokeRect(-width / 2 - 8, -height / 2 - 8, width + 16, height + 16);
    ctx.restore();
  }

  function drawCoverImage(targetCtx, image, x, y, width, height) {
    const imageRatio = image.width / image.height;
    const targetRatio = width / height;
    let sx = 0;
    let sy = 0;
    let sw = image.width;
    let sh = image.height;
    if (imageRatio > targetRatio) {
      sw = image.height * targetRatio;
      sx = (image.width - sw) / 2;
    } else {
      sh = image.width / targetRatio;
      sy = (image.height - sh) / 2;
    }
    targetCtx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
  }

  function triggerTreeBurst() {
    state.burstStart = state.frameTime;
    state.burstHold = false;
    state.assemblyStart = state.frameTime - 2.5;
    clearTimeout(burstClassTimer);
    document.body.classList.remove("is-bursting");
    void document.body.offsetWidth;
    document.body.classList.add("is-bursting");
    burstClassTimer = setTimeout(() => {
      document.body.classList.remove("is-bursting");
    }, 3980);
    const metrics = treeScreenMetrics();
    const centerX = metrics.baseX;
    const centerY = metrics.baseY - metrics.height * 0.48;
    shockwaves.push({
      x: centerX,
      y: centerY,
      age: 0,
      life: 1.2,
      size: metrics.height * 0.95,
    });
    burstSparks(centerX, centerY, state.width < 720 ? 72 : 180);
    showToast("星光已爆开，稍后会重新聚拢");
  }

  function triggerTreeGather() {
    state.burstStart = -10;
    state.burstHold = false;
    state.assemblyStart = state.frameTime;
    clearTimeout(burstClassTimer);
    document.body.classList.remove("is-bursting");
    shockwaves.push({
      x: treeScreenMetrics().baseX,
      y: treeScreenMetrics().baseY - treeScreenMetrics().height * 0.46,
      age: 0,
      life: 1.05,
      size: treeScreenMetrics().height * 0.72,
    });
    showToast("粒子正在汇聚成树");
  }

  function burstSparks(x, y, count = 32) {
    const colors = PALETTES[state.mode].fire.map(hexToRgb);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * TAU;
      const speed = 58 + Math.random() * 245;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 22,
        age: 0,
        life: 0.8 + Math.random() * 1.35,
        size: 1 + Math.random() * 2.7,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  function triggerFireworkAt(x, y) {
    const colors = PALETTES[state.mode].fire.map(hexToRgb);
    const count = reducedMotion ? 28 : 68;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * TAU;
      const speed = 35 + Math.pow(Math.random(), 0.58) * 150;
      fireworkParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: 0.72 + Math.random() * 1.05,
        size: 0.7 + Math.random() * 2.1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  function updateAndDrawParticles(delta) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    shockwaves = shockwaves.filter((wave) => {
      wave.age += delta;
      if (wave.age >= wave.life) return false;
      const progress = wave.age / wave.life;
      const radius = wave.size * (0.16 + Math.pow(progress, 0.58) * 0.92);
      const alpha = Math.pow(1 - progress, 1.8);
      ctx.strokeStyle = rgba(currentPalette.primary, alpha * 0.18);
      ctx.lineWidth = 9 * alpha + 1;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, radius, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgba(currentPalette.highlight, alpha * 0.78);
      ctx.lineWidth = 1.5 * alpha + 0.45;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, radius, 0, TAU);
      ctx.stroke();
      return true;
    });

    sparks = sparks.filter((particle) => {
      particle.age += delta;
      if (particle.age >= particle.life) return false;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 48 * delta;
      particle.vx *= 0.993;
      const alpha = 1 - particle.age / particle.life;
      ctx.fillStyle = rgba(particle.color, alpha * 0.42);
      ctx.fillRect(
        particle.x - particle.size,
        particle.y - particle.size,
        particle.size * 4.2,
        particle.size * 4.2,
      );
      ctx.fillStyle = rgba(particle.color, alpha);
      ctx.fillRect(
        particle.x,
        particle.y,
        particle.size * 2.1,
        particle.size * 2.1,
      );
      return true;
    });

    fireworkParticles = fireworkParticles.filter((particle) => {
      particle.age += delta;
      if (particle.age >= particle.life) return false;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 38 * delta;
      particle.vx *= 0.987;
      particle.vy *= 0.987;
      const lifeProgress = particle.age / particle.life;
      const alpha = Math.pow(1 - lifeProgress, 1.45);
      ctx.fillStyle = rgba(particle.color, alpha * 0.86);
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, TAU);
      ctx.fill();
      return true;
    });

    ctx.restore();
  }

  function render(time, delta) {
    blendPalette(PALETTES[state.mode], delta);
    const assemblyProgress = Math.max(
      0,
      Math.min(1, (time - state.assemblyStart) / 2.55),
    );
    state.assemblyAmount = 1 - Math.pow(1 - assemblyProgress, 3);
    const burstElapsed = time - state.burstStart;
    if (burstElapsed >= 0) {
      const rise = Math.max(0, Math.min(1, burstElapsed / 0.28));
      const fall = Math.max(0, Math.min(1, (burstElapsed - 2.86) / 1.42));
      const riseEase = rise * rise * (3 - 2 * rise);
      const fallEase = fall * fall * (3 - 2 * fall);
      const breath =
        rise >= 1 && fall <= 0
          ? 1 + Math.sin((burstElapsed - 0.28) * 4.2) * 0.035
          : 1;
      state.burstAmount = riseEase * (1 - fallEase) * breath;
    } else {
      state.burstAmount = 0;
    }
    if (!state.dragging && time - state.lastInteraction > 2.8) {
      const rotateSpeed =
        state.mode === 2 ? 0.05 : state.mode === 3 ? 0.075 : 0.115;
      if (!reducedMotion) state.yaw += delta * rotateSpeed;
    }
    if (
      state.mode === 1 &&
      !reducedMotion &&
      time > state.autoFireworkAt
    ) {
      triggerFireworkAt(
        state.width * (0.72 + Math.random() * 0.18),
        state.height * (0.13 + Math.random() * 0.22),
      );
      state.autoFireworkAt = time + 1.4 + Math.random() * 1.8;
    }
    if (
      (state.mode === 0 || state.mode === 3 || state.mode === 2) &&
      !reducedMotion &&
      time > state.ambientBurstAt
    ) {
      const metrics = treeScreenMetrics();
      burstSparks(
        metrics.baseX + (Math.random() - 0.5) * metrics.height * 0.3,
        metrics.baseY - metrics.height * (0.42 + Math.random() * 0.5),
        state.mode === 3 ? 16 : 10,
      );
      state.ambientBurstAt =
        time + (state.mode === 2 ? 1.6 : 2.2) + Math.random() * 1.8;
    }

    updateViewProjection();
    drawBackground(time);
    drawSnowLandscape(time);
    drawEvergreenTree(time);
    drawGroundGlow();
    drawGround(time);
    drawTree(time);
    drawGifts(time);
    drawPhotoFrames(time);
    drawMemoryMotes(time);
    drawSnow(time, delta);
    drawFallingStars(time, delta);
    updateAndDrawParticles(delta);
  }

  let lastFrame = performance.now();
  function animate(now) {
    const delta = Math.min(0.045, (now - lastFrame) / 1000);
    lastFrame = now;
    if (!document.hidden) {
      state.frameTime += delta;
      render(state.frameTime, delta);
    }
    requestAnimationFrame(animate);
  }

  function showToast(message) {
    clearTimeout(state.toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    state.toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function setName(value, persist = true) {
    const sanitized = value.replace(/[\u0000-\u001f]/g, "").slice(0, 20);
    state.name = sanitized;
    if (nameInput.value !== sanitized) nameInput.value = sanitized;
    updateWish();
    if (persist) {
      try {
        localStorage.setItem("aurora-noel-name", sanitized);
      } catch {
        // Local storage may be disabled when the file is opened in a strict browser mode.
      }
    }
  }

  function openPhotoDatabase() {
    if (!window.indexedDB) {
      return Promise.reject(new Error("IndexedDB is unavailable"));
    }
    if (!photoDatabasePromise) {
      photoDatabasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(PHOTO_DB_NAME, 1);
        request.onupgradeneeded = () => {
          const database = request.result;
          if (!database.objectStoreNames.contains(PHOTO_STORE_NAME)) {
            const store = database.createObjectStore(PHOTO_STORE_NAME, {
              keyPath: "id",
            });
            store.createIndex("createdAt", "createdAt");
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    return photoDatabasePromise;
  }

  async function readStoredPhotos() {
    try {
      const database = await openPhotoDatabase();
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(PHOTO_STORE_NAME, "readonly");
        const request = transaction
          .objectStore(PHOTO_STORE_NAME)
          .getAll();
        request.onsuccess = () =>
          resolve(
            request.result
              .filter((record) => record?.blob instanceof Blob)
              .sort((a, b) => a.createdAt - b.createdAt),
          );
        request.onerror = () => reject(request.error);
      });
    } catch {
      return [];
    }
  }

  async function persistPhotoRecord(record) {
    try {
      const database = await openPhotoDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(PHOTO_STORE_NAME, "readwrite");
        transaction.objectStore(PHOTO_STORE_NAME).put(record);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } catch {
      // The current session still works when browser storage is disabled.
    }
  }

  async function deletePhotoRecord(id) {
    try {
      const database = await openPhotoDatabase();
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(PHOTO_STORE_NAME, "readwrite");
        transaction.objectStore(PHOTO_STORE_NAME).delete(id);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } catch {
      // Ignore storage errors; remove the in-memory copy regardless.
    }
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Unable to decode image"));
      image.src = url;
    });
  }

  function activePhotoRecord() {
    return (
      state.photos.find((photo) => photo.id === state.activePhotoId) ||
      state.photos[0] ||
      null
    );
  }

  function updatePhotoIdentity() {
    const record = activePhotoRecord();
    if (!record) {
      state.photo = null;
      state.activePhotoId = null;
      photoButton.classList.remove("has-photo");
      photoPreview.removeAttribute("src");
      photoCaption.textContent = "把回忆挂上树";
      return;
    }
    state.activePhotoId = record.id;
    state.photo = record.image;
    photoPreview.src = record.url;
    photoButton.classList.add("has-photo");
    photoCaption.textContent = `${state.photos.length} 段回忆 · 打开相册`;
  }

  function updateAlbumCount() {
    albumCount.textContent = `${state.photos.length} / ${MAX_PHOTOS}`;
    if (albumBadge) albumBadge.textContent = String(state.photos.length);
  }

  function renderAlbum() {
    updateAlbumCount();
    albumGrid.replaceChildren();

    if (state.photos.length === 0) {
      const empty = document.createElement("p");
      empty.className = "album-empty";
      empty.textContent = "还没有回忆。添加几张照片，让它们漂浮在圣诞树周围。";
      albumGrid.append(empty);
    }

    state.photos.forEach((photo, index) => {
      const item = document.createElement("div");
      item.className = "album-item";
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      item.setAttribute(
        "aria-label",
        `查看第 ${index + 1} 张照片${photo.id === state.activePhotoId ? "，当前主照片" : ""}`,
      );
      item.classList.toggle("is-active", photo.id === state.activePhotoId);

      const image = document.createElement("img");
      image.src = photo.url;
      image.alt = photo.name || `回忆照片 ${index + 1}`;
      item.append(image);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "album-delete";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "从本机相册移除这张照片");
      remove.addEventListener("click", async (event) => {
        event.stopPropagation();
        if (!window.confirm("从本机相册中移除这张照片？")) return;
        URL.revokeObjectURL(photo.url);
        state.photos = state.photos.filter((entry) => entry.id !== photo.id);
        await deletePhotoRecord(photo.id);
        if (state.activePhotoId === photo.id) {
          state.activePhotoId = state.photos[0]?.id || null;
        }
        updatePhotoIdentity();
        renderAlbum();
        showToast("照片已从本机相册移除");
      });
      item.append(remove);

      const activate = () => {
        state.activePhotoId = photo.id;
        updatePhotoIdentity();
        renderAlbum();
        showPhotoSpotlight(photo.id);
      };
      item.addEventListener("click", activate);
      item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activate();
        }
      });
      albumGrid.append(item);
    });

    if (state.photos.length < MAX_PHOTOS) {
      const add = document.createElement("button");
      add.type = "button";
      add.className = "album-add";
      add.textContent = "添加照片";
      add.addEventListener("click", openPhotoPicker);
      albumGrid.append(add);
    }
  }

  async function addPhotoFiles(fileList) {
    const files = [...fileList];
    if (!files.length) return;
    const available = MAX_PHOTOS - state.photos.length;
    if (available <= 0) {
      showToast(`相册最多放 ${MAX_PHOTOS} 张照片`);
      return;
    }

    const accepted = files
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, available);
    const oversized = accepted.filter((file) => file.size > 20 * 1024 * 1024);
    const valid = accepted.filter((file) => file.size <= 20 * 1024 * 1024);

    for (const file of valid) {
      try {
        const url = URL.createObjectURL(file);
        const image = await loadImageFromUrl(url);
        const id =
          crypto.randomUUID?.() ||
          `photo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const record = {
          id,
          name: file.name || "memory",
          blob: file,
          url,
          image,
          createdAt: Date.now() + state.photos.length,
        };
        state.photos.push(record);
        state.activePhotoId = id;
        await persistPhotoRecord({
          id,
          name: record.name,
          blob: record.blob,
          createdAt: record.createdAt,
        });
      } catch {
        showToast("有一张照片暂时无法读取");
      }
    }

    updatePhotoIdentity();
    renderAlbum();
    if (valid.length) {
      const rect = photoButton.getBoundingClientRect();
      const photoX = rect.left + rect.width / 2;
      const photoY = rect.top + rect.height / 2;
      shockwaves.push({
        x: photoX,
        y: photoY,
        age: 0,
        life: 0.9,
        size: rect.width * 1.7,
      });
      burstSparks(photoX, photoY, state.width < 720 ? 48 : 100);
      showToast(
        `${valid.length} 张照片已加入相册${oversized.length ? `，${oversized.length} 张超过 20MB 已跳过` : ""}`,
      );
    }
  }

  async function restoreStoredPhotos() {
    const records = await readStoredPhotos();
    for (const record of records.slice(0, MAX_PHOTOS)) {
      try {
        const url = URL.createObjectURL(record.blob);
        const image = await loadImageFromUrl(url);
        state.photos.push({ ...record, url, image });
      } catch {
        // Skip records that the browser can no longer decode.
      }
    }
    state.activePhotoId =
      state.photos[state.photos.length - 1]?.id || null;
    updatePhotoIdentity();
    renderAlbum();
  }

  function openAlbum() {
    renderAlbum();
    albumOverlay.hidden = false;
    closeAlbumButton.focus({ preventScroll: true });
  }

  function closeAlbum() {
    albumOverlay.hidden = true;
    photoButton.focus({ preventScroll: true });
  }

  function openPhotoPicker() {
    photoInput.value = "";
    photoInput.click();
  }

  function showPhotoSpotlight(photoId) {
    const record =
      state.photos.find((photo) => photo.id === photoId) ||
      activePhotoRecord();
    if (!record) {
      openAlbum();
      return;
    }
    state.activePhotoId = record.id;
    updatePhotoIdentity();
    spotlightImage.src = record.url;
    spotlightCaption.textContent = `TO · ${effectiveName()}`;
    renderSpotlightFilmstrip(record.id);
    photoSpotlight.hidden = false;
    const rect = photoSpotlight.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height * 0.48;
    shockwaves.push({ x, y, age: 0, life: 1.1, size: Math.min(state.width, state.height) * 0.48 });
    burstSparks(x, y, state.width < 720 ? 38 : 80);
  }

  function closePhotoSpotlight() {
    photoSpotlight.hidden = true;
  }

  function renderSpotlightFilmstrip(activeId) {
    if (!spotlightFilmstrip) return;
    spotlightFilmstrip.replaceChildren();
    const activeIndex = Math.max(
      0,
      state.photos.findIndex((photo) => photo.id === activeId),
    );
    spotlightIndex.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(
      state.photos.length,
    ).padStart(2, "0")}`;
    spotlightPrev.disabled = state.photos.length < 2;
    spotlightNext.disabled = state.photos.length < 2;

    state.photos.forEach((photo, index) => {
      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.className = "spotlight-thumb";
      thumb.classList.toggle("is-active", photo.id === activeId);
      thumb.setAttribute("aria-label", `查看第 ${index + 1} 张照片`);
      thumb.setAttribute("aria-pressed", String(photo.id === activeId));
      const image = document.createElement("img");
      image.src = photo.url;
      image.alt = "";
      thumb.append(image);
      thumb.addEventListener("click", () => showPhotoSpotlight(photo.id));
      spotlightFilmstrip.append(thumb);
    });

    spotlightFilmstrip.querySelector(".is-active")?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  }

  function stepPhotoSpotlight(direction) {
    if (state.photos.length < 2) return;
    const currentIndex = state.photos.findIndex(
      (photo) => photo.id === state.activePhotoId,
    );
    const nextIndex =
      (currentIndex + direction + state.photos.length) % state.photos.length;
    showPhotoSpotlight(state.photos[nextIndex].id);
  }

  function popNextPhoto() {
    if (!state.photos.length) {
      openAlbum();
      showToast("先添加几张照片，再用手势弹出回忆");
      return;
    }
    const currentIndex = state.photos.findIndex(
      (photo) => photo.id === state.activePhotoId,
    );
    const nextIndex = (currentIndex + 1 + state.photos.length) % state.photos.length;
    showPhotoSpotlight(state.photos[nextIndex].id);
  }

  function openStorybook() {
    storybookOverlay.hidden = false;
    storybookOverlay.classList.remove("is-opening");
    document.body.classList.remove("book-opened");
    bookCoverButton.disabled = false;
    requestAnimationFrame(() => bookCoverButton.focus({ preventScroll: true }));
  }

  function closeStorybook() {
    if (storybookOverlay.classList.contains("is-opening")) return;
    storybookOverlay.classList.add("is-opening");
    bookCoverButton.disabled = true;
    window.setTimeout(() => {
      storybookOverlay.hidden = true;
      storybookOverlay.classList.remove("is-opening");
      document.body.classList.add("book-opened");
      bookAgainButton.focus({ preventScroll: true });
    }, 3550);
  }

  function isFullscreen() {
    return Boolean(
      document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.msFullscreenElement,
    );
  }

  async function toggleFullscreen() {
    try {
      if (!isFullscreen()) {
        const target = document.documentElement;
        const request =
          target.requestFullscreen ||
          target.webkitRequestFullscreen ||
          target.msRequestFullscreen;
        if (request) await request.call(target);
      } else {
        const exit =
          document.exitFullscreen ||
          document.webkitExitFullscreen ||
          document.msExitFullscreen;
        if (exit) await exit.call(document);
      }
    } catch {
      showToast("当前浏览器不允许全屏，可直接按 F11");
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function drawPostcard() {
    const output = document.createElement("canvas");
    output.width = 1800;
    output.height = 1200;
    const out = output.getContext("2d");

    const gradient = out.createLinearGradient(0, 0, 1800, 1200);
    gradient.addColorStop(0, "#071821");
    gradient.addColorStop(0.58, "#061119");
    gradient.addColorStop(1, "#02070b");
    out.fillStyle = gradient;
    out.fillRect(0, 0, 1800, 1200);

    const imageRatio = canvas.width / canvas.height;
    const targetRatio = output.width / output.height;
    let sx = 0;
    let sy = 0;
    let sw = canvas.width;
    let sh = canvas.height;
    if (imageRatio > targetRatio) {
      sw = canvas.height * targetRatio;
      sx = (canvas.width - sw) / 2;
    } else {
      sh = canvas.width / targetRatio;
      sy = (canvas.height - sh) / 2;
    }
    out.globalAlpha = 0.9;
    out.drawImage(canvas, sx, sy, sw, sh, 0, 0, 1800, 1200);
    out.globalAlpha = 1;

    const readability = out.createLinearGradient(0, 0, 860, 0);
    readability.addColorStop(0, "rgba(2,8,12,0.76)");
    readability.addColorStop(0.7, "rgba(2,8,12,0.24)");
    readability.addColorStop(1, "rgba(2,8,12,0)");
    out.fillStyle = readability;
    out.fillRect(0, 0, 960, 1200);

    out.fillStyle = "rgba(224,241,246,0.54)";
    out.font = '500 18px "Segoe UI", sans-serif';
    out.letterSpacing = "4px";
    out.fillText(dateLabel.textContent, 112, 125);

    out.fillStyle = "rgba(244,248,249,0.68)";
    out.font = '500 20px "Segoe UI", sans-serif';
    out.letterSpacing = "5px";
    out.fillText(`TO  ${effectiveName()}`, 112, 208);

    out.fillStyle = "#f7fbfc";
    out.font = '400 104px "Baskerville", "Times New Roman", "Songti SC", serif';
    out.letterSpacing = "-4px";
    out.fillText("Merry", 106, 326);
    const titleGradient = out.createLinearGradient(110, 0, 760, 0);
    titleGradient.addColorStop(0, "#ffffff");
    titleGradient.addColorStop(0.52, PALETTES[state.mode].primary);
    titleGradient.addColorStop(1, PALETTES[state.mode].secondary);
    out.fillStyle = titleGradient;
    out.fillText("Christmas", 148, 425);

    out.fillStyle = "rgba(231,242,246,0.68)";
    out.font = '400 24px "Songti SC", "Microsoft YaHei", serif';
    out.letterSpacing = "2px";
    wrapText(out, MODES[state.mode].wish(effectiveName()), 112, 490, 500, 44);

    out.strokeStyle = "rgba(230,247,252,0.22)";
    out.lineWidth = 1;
    out.beginPath();
    out.moveTo(112, 1040);
    out.lineTo(560, 1040);
    out.stroke();
    out.fillStyle = "rgba(226,239,244,0.42)";
    out.font = '400 14px "Segoe UI", sans-serif';
    out.letterSpacing = "4px";
    out.fillText("A LITTLE LIGHT FOR YOU", 112, 1078);

    if (state.photo) {
      const cx = 1496;
      const cy = 284;
      const radius = 132;
      out.save();
      out.beginPath();
      out.arc(cx, cy, radius, 0, TAU);
      out.clip();
      drawCoverImage(
        out,
        state.photo,
        cx - radius,
        cy - radius,
        radius * 2,
        radius * 2,
      );
      out.restore();
      out.strokeStyle = "rgba(255,255,255,0.66)";
      out.lineWidth = 5;
      out.beginPath();
      out.arc(cx, cy, radius + 6, 0, TAU);
      out.stroke();
      out.strokeStyle = rgba(hexToRgb(PALETTES[state.mode].primary), 0.36);
      out.lineWidth = 1;
      out.beginPath();
      out.arc(cx, cy, radius + 15, 0, TAU);
      out.stroke();
      out.fillStyle = "rgba(239,247,249,0.58)";
      out.font = '400 17px "Songti SC", serif';
      out.textAlign = "center";
      out.fillText(`TO · ${effectiveName()}`, cx, cy + radius + 58);
      out.textAlign = "left";
    }

    const filenameName = effectiveName().replace(/[\\/:*?"<>|]/g, "").slice(0, 12);
    output.toBlob(
      (blob) => {
        if (!blob) {
          showToast("明信片生成失败，请重试");
          return;
        }
        downloadBlob(blob, `aurora-christmas-${filenameName || "card"}.png`);
        showToast("明信片已保存");
      },
      "image/png",
      0.96,
    );
  }

  function wrapText(targetCtx, text, x, y, maxWidth, lineHeight) {
    const characters = [...text];
    let line = "";
    let lineY = y;
    for (const character of characters) {
      const testLine = line + character;
      if (targetCtx.measureText(testLine).width > maxWidth && line) {
        targetCtx.fillText(line, x, lineY);
        line = character;
        lineY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) targetCtx.fillText(line, x, lineY);
  }

  function onCanvasPointerDown(event) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    state.dragging = true;
    state.pointerStartX = event.clientX;
    state.pointerStartY = event.clientY;
    state.pointerLastX = event.clientX;
    state.pointerLastY = event.clientY;
    state.dragDistance = 0;
    state.lastInteraction = performance.now() / 1000;
    canvas.classList.add("is-dragging");
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onCanvasPointerMove(event) {
    if (!state.dragging) return;
    const deltaX = event.clientX - state.pointerLastX;
    const deltaY = event.clientY - state.pointerLastY;
    state.pointerLastX = event.clientX;
    state.pointerLastY = event.clientY;
    state.dragDistance += Math.abs(deltaX) + Math.abs(deltaY);
    state.yaw += deltaX * 0.0058;
    state.tilt = Math.max(-0.24, Math.min(0.15, state.tilt + deltaY * 0.00075));
    state.lastInteraction = performance.now() / 1000;
  }

  function onCanvasPointerUp(event) {
    if (!state.dragging) return;
    state.dragging = false;
    canvas.classList.remove("is-dragging");
    canvas.releasePointerCapture?.(event.pointerId);
    state.lastInteraction = performance.now() / 1000;

    if (state.dragDistance < 8) {
      triggerTreeBurst();
      if (state.mode === 1) {
        triggerFireworkAt(event.clientX, event.clientY);
      }
    }
  }

  function onCanvasWheel(event) {
    event.preventDefault();
    state.zoom = Math.max(0.77, Math.min(1.28, state.zoom - event.deltaY * 0.0006));
    state.lastInteraction = performance.now() / 1000;
  }

  modeButtons.forEach((button, index) => {
    button.addEventListener("click", () => setMode(index));
  });

  nameInput.addEventListener("input", () => setName(nameInput.value));
  nameInput.addEventListener("blur", () => {
    if (!nameInput.value.trim()) setName("平安喜乐");
  });
  nameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") nameInput.blur();
  });
  clearNameButton.addEventListener("click", () => {
    setName("");
    nameInput.focus();
  });

  galleryButton.addEventListener("click", openAlbum);
  photoButton.addEventListener("click", openAlbum);
  photoInput.addEventListener("change", () => addPhotoFiles(photoInput.files));
  saveButton.addEventListener("click", drawPostcard);
  fullscreenButton.addEventListener("click", toggleFullscreen);
  closeAlbumButton.addEventListener("click", closeAlbum);
  addPhotosButton.addEventListener("click", openPhotoPicker);
  albumOverlay.addEventListener("click", (event) => {
    if (event.target === albumOverlay) closeAlbum();
  });
  closeSpotlightButton.addEventListener("click", closePhotoSpotlight);
  spotlightPrev.addEventListener("click", () => stepPhotoSpotlight(-1));
  spotlightNext.addEventListener("click", () => stepPhotoSpotlight(1));
  spotlightBackdrop.addEventListener("click", closePhotoSpotlight);
  bookCoverButton.addEventListener("click", closeStorybook);
  bookAgainButton.addEventListener("click", openStorybook);

  let spotlightSwipeX = null;
  let spotlightSwipeY = 0;
  spotlightViewport.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    spotlightSwipeX = event.clientX;
    spotlightSwipeY = event.clientY;
  });
  spotlightViewport.addEventListener("pointerup", (event) => {
    if (spotlightSwipeX === null) return;
    const dx = event.clientX - spotlightSwipeX;
    const dy = event.clientY - spotlightSwipeY;
    spotlightSwipeX = null;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      stepPhotoSpotlight(dx < 0 ? 1 : -1);
    }
  });
  spotlightViewport.addEventListener("pointercancel", () => {
    spotlightSwipeX = null;
  });

  canvas.addEventListener("pointerdown", onCanvasPointerDown);
  canvas.addEventListener("pointermove", onCanvasPointerMove);
  canvas.addEventListener("pointerup", onCanvasPointerUp);
  canvas.addEventListener("pointercancel", onCanvasPointerUp);
  canvas.addEventListener("wheel", onCanvasWheel, { passive: false });

  document.addEventListener("keydown", (event) => {
    if (storybookOverlay && !storybookOverlay.hidden) return;
    if (event.target instanceof HTMLInputElement) return;
    const modalOpen = !albumOverlay.hidden || !photoSpotlight.hidden;
    if (modalOpen && event.key !== "Escape") {
      if (!photoSpotlight.hidden && event.key === "ArrowLeft") {
        event.preventDefault();
        stepPhotoSpotlight(-1);
      } else if (!photoSpotlight.hidden && event.key === "ArrowRight") {
        event.preventDefault();
        stepPhotoSpotlight(1);
      }
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      setMode(state.mode + 1);
    } else if (event.key.toLowerCase() === "b") {
      triggerTreeBurst();
    } else if (event.key.toLowerCase() === "g") {
      triggerTreeGather();
    } else if (/^Digit[1-4]$/.test(event.code)) {
      setMode(Number(event.code.slice(-1)) - 1);
    } else if (event.key.toLowerCase() === "f") {
      toggleFullscreen();
    } else if (event.key === "Escape") {
      if (!photoSpotlight.hidden) closePhotoSpotlight();
      else if (!albumOverlay.hidden) closeAlbum();
    }
  });

  window.addEventListener("resize", resize, { passive: true });

  document.addEventListener("dragover", (event) => {
    if (event.dataTransfer?.types.includes("Files")) {
      event.preventDefault();
      photoButton.style.filter = "drop-shadow(0 0 30px rgba(255,157,204,.52))";
    }
  });
  document.addEventListener("dragleave", () => {
    photoButton.style.filter = "";
  });
  document.addEventListener("drop", (event) => {
    event.preventDefault();
    photoButton.style.filter = "";
    const files = [...(event.dataTransfer?.files || [])].filter((item) =>
      item.type.startsWith("image/"),
    );
    if (files.length) addPhotoFiles(files);
  });

  try {
    const savedName = localStorage.getItem("aurora-noel-name");
    if (savedName !== null) setName(savedName, false);
  } catch {
    setName("平安喜乐", false);
  }

  updateDate();
  setMode(2, { silent: true });
  resize();
  setMode(2, { silent: true });
  restoreStoredPhotos();
  requestAnimationFrame(animate);
  setTimeout(() => {
    state.hasEntered = true;
    showToast("点击画面让星光爆开 · 底部切换场景");
  }, 1100);
})();
