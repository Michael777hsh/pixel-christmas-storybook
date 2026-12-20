(() => {
  "use strict";

  const isWechatBrowser = /MicroMessenger/i.test(navigator.userAgent);
  if (isWechatBrowser) {
    document.documentElement.classList.add("is-wechat");
  }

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
  const burstOriginalPhoto = document.getElementById("burstOriginalPhoto");
  const burstOriginalImage = document.getElementById("burstOriginalImage");
  const storybookOverlay = document.getElementById("storybookOverlay");
  const bookCoverButton = document.getElementById("bookCoverButton");
  const bookAgainButton = document.getElementById("bookAgainButton");
  const bookRecipient = document.getElementById("bookRecipient");
  const bookInsideRecipient = document.getElementById("bookInsideRecipient");
  const bookLeaves = [...document.querySelectorAll(".book-leaf")]
    .filter((leaf) => leaf.querySelector(".book-leaf-face--back"))
    .sort((a, b) => Number(a.dataset.leaf) - Number(b.dataset.leaf));
  const bookTotalPages = bookLeaves.length * 2 + 1;
  const bookProgressText = document.getElementById("bookProgressText");
  const bookProgressHint = document.getElementById("bookProgressHint");

  let bookPage = 0;
  let bookBusy = false;
  let bookTimer = 0;

  function updateBookProgress() {
    if (!bookProgressText) return;
    bookProgressText.textContent = `${bookPage * 2 + 1} / ${bookTotalPages}`;
    if (bookProgressHint) {
      bookProgressHint.textContent =
        bookPage >= bookLeaves.length ? "点击走进雪夜" : "点击翻页";
    }
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BOOK_COVER_MS = reducedMotion ? 80 : isWechatBrowser ? 900 : 1500;
  const BOOK_TURN_MS = reducedMotion ? 80 : isWechatBrowser ? 680 : 1250;
  const BOOK_LEAVE_MS = reducedMotion ? 80 : 620;
  const TAU = Math.PI * 2;
  const TREE_H = 430;
  const TREE_R = 174;
  const MAX_PHOTOS = 8;
  const PHOTO_DB_NAME = "aurora-noel-memories";
  const PHOTO_STORE_NAME = "photos";
  const DEFAULT_RECIPIENT = "你";

  const MODES = [
    {
      id: "aurora",
      name: "星尘极光",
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
      primary: "#ff9fd8",
      secondary: "#8ebcff",
      highlight: "#fff9ff",
      low: "#714d9c",
      ground: "#d6a5da",
      fire: ["#fffaff", "#ff7fc8", "#8fbcff"],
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
      primary: "#dff8ff",
      secondary: "#69b8ff",
      highlight: "#ffffff",
      low: "#4f83c5",
      ground: "#b9dffc",
      fire: ["#f4feff", "#71baff", "#ffffff"],
    },
    {
      primary: "#ffcfa0",
      secondary: "#ff79b0",
      highlight: "#fff8e3",
      low: "#b96682",
      ground: "#e6a4a4",
      fire: ["#ffe3b0", "#ff76b1", "#fff7df"],
    },
  ];

  const paletteKeys = ["primary", "secondary", "highlight", "low", "ground"];
  const currentPalette = {};
  paletteKeys.forEach((key) => {
    currentPalette[key] = hexToRgb(PALETTES[0][key]);
  });

  const ORNAMENT_COLORS = [
    { base: [198, 62, 76], shade: [83, 19, 33], light: [255, 156, 147], cap: [238, 194, 117] },
    { base: [228, 177, 86], shade: [99, 63, 29], light: [255, 240, 181], cap: [255, 226, 151] },
    { base: [226, 237, 229], shade: [91, 116, 110], light: [255, 255, 249], cap: [235, 199, 126] },
    { base: [66, 145, 104], shade: [21, 66, 51], light: [174, 241, 198], cap: [233, 189, 111] },
    { base: [105, 184, 202], shade: [36, 79, 98], light: [217, 250, 255], cap: [240, 199, 122] },
  ];

  const state = {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: 1,
    mode: 0,
    name: DEFAULT_RECIPIENT,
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
    burstPhotoIndex: -1,
    burstPhotoSequenceStarted: false,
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
  let ornaments = [];
  let groundPoints = [];
  let backgroundStars = [];
  let bokehLights = [];
  let snowflakes = [];
  let memoryMotes = [];
  let flareStars = [];
  let fallingStars = [];
  let sparks = [];
  let fireworkParticles = [];
  let fireworkRings = [];
  let shockwaves = [];
  let viewCosYaw = 1;
  let viewSinYaw = 0;
  let viewCosTilt = 1;
  let viewSinTilt = 0;
  let photoDatabasePromise = null;
  let burstClassTimer = 0;
  let burstPhotoTimer = 0;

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

  // The light cone is widest near the ground, where the painted evergreen is
  // proportionally narrower. Pulling the lower turns inward keeps the lights
  // sitting on the boughs instead of floating over the snow.
  function hugCone(progress) {
    return 1 - 0.22 * Math.pow(1 - progress, 1.3);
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
        const r =
          radius * scallop * hugCone(f) * (0.82 + random() * 0.16);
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
      const radius =
        TREE_R *
        Math.pow(1 - f, 0.93) *
        hugCone(f) *
        (0.78 + random() * 0.22);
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
        glint: random() > 0.42,
      });
    }

    ornaments = [];
    const ornamentDots = compact ? 17 : 26;
    for (let i = 0; i < ornamentDots; i += 1) {
      const f = 0.13 + Math.pow((i + 0.45) / ornamentDots, 0.9) * 0.73;
      const y = 26 + f * (TREE_H - 78);
      const radius =
        TREE_R *
        Math.pow(1 - y / TREE_H, 0.96) *
        hugCone((y - 9) / (TREE_H - 18)) *
        (0.87 + random() * 0.14);
      const theta = random() * TAU;
      const hang = 0.72 + random() * 0.55;
      ornaments.push({
        x: Math.cos(theta) * radius,
        y: y + hang * 7,
        z: Math.sin(theta) * radius,
        size: 3.5 + random() * 2.6,
        phase: random() * TAU,
        colorIndex: i % ORNAMENT_COLORS.length,
        shape: i % 11 === 0 ? "star" : i % 7 === 3 ? "drop" : "ball",
        companion: i % 9 === 4,
      });
    }

    groundPoints = [];
    const rings = compact ? 8 : 11;
    for (let ring = 0; ring < rings; ring += 1) {
      const progress = rings > 1 ? ring / (rings - 1) : 0;
      const radius = TREE_R * (0.64 + progress * 1.26);
      const count = Math.round(ringDots * (1.08 - progress * 0.28));
      for (let i = 0; i < count; i += 1) {
        const angle =
          (i / count) * TAU +
          ring * 0.41 +
          (random() - 0.5) * 0.055;
        const jitter = 1 + (random() - 0.5) * 0.055;
        groundPoints.push({
          x: Math.cos(angle) * radius * jitter,
          z: Math.sin(angle) * radius * jitter,
          size: 0.45 + random() * 0.95,
          tone: random(),
          pulse: random() * TAU,
          ring: progress,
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
    return state.name.trim() || DEFAULT_RECIPIENT;
  }

  function updateWish() {
    const name = effectiveName();
    greetingName.textContent = name;
    if (bookRecipient) bookRecipient.textContent = name;
    if (bookInsideRecipient) bookInsideRecipient.textContent = name;
    document.querySelectorAll("[data-book-recipient]").forEach((node) => {
      node.textContent = name;
    });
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
      hideBurstOriginalPhoto();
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
        triggerFireworkAt(state.width * 0.73, state.height * 0.18);
        triggerFireworkAt(state.width * 0.49, state.height * 0.2);
      }
    }
  }

  function treeScreenMetrics() {
    const mobile = state.width < 720;
    // On phones the personalizer and mode switcher occupy the bottom of the
    // screen, so the tree is shorter and sits higher to keep its gifts and
    // the village visible above them.
    const height = Math.min(
      state.height * (mobile ? 0.4 : 0.59),
      state.height * 0.66,
    ) * state.zoom;
    const baseX = state.width * (mobile ? 0.52 : 0.61);
    const baseY = state.height * (mobile ? 0.775 : 0.805);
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
      ctx.fillStyle = rgba(color, light.alpha * pulse * 0.18);
      ctx.beginPath();
      ctx.arc(x, y, light.size, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(color, light.alpha * pulse * 0.5);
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
      state.mode === 2 ? 1 : state.mode === 0 ? 0.46 : state.mode === 3 ? 0.32 : 0.2;
    if (intensity < 0.02) return;
    const { width: w, height: h } = state;
    const metrics = treeScreenMetrics();
    const horizon = metrics.baseY - metrics.height * 0.04;

    ctx.save();
    ctx.globalAlpha = intensity;

    const compact = w < 720;

    // Indigo sky that warms to violet toward the horizon.
    const skyWash = ctx.createLinearGradient(0, horizon - h * 0.62, 0, horizon);
    skyWash.addColorStop(0, "rgba(26,18,58,0)");
    skyWash.addColorStop(0.58, "rgba(54,36,98,0.2)");
    skyWash.addColorStop(1, "rgba(104,70,138,0.3)");
    ctx.fillStyle = skyWash;
    ctx.fillRect(0, 0, w, horizon);

    drawMoon(
      w * (compact ? 0.63 : 0.875),
      h * (compact ? 0.2 : 0.235),
      Math.min(w, h) * (compact ? 0.036 : 0.038),
    );

    // A hazy range sits behind the main one so the horizon reads as depth.
    const step = Math.max(2, Math.round(w / 520));
    const ridgeBase = horizon + h * 0.1;
    const ridge = (points, staircase) => {
      ctx.beginPath();
      points.forEach(([px, py], index) => {
        const sx = w * px;
        const sy = horizon + h * py;
        if (index === 0) moveToStep(sx, sy);
        else if (staircase) lineToStep(sx, sy, step);
        else ctx.lineTo(sx, sy);
      });
    };

    ctx.fillStyle = "rgba(146,146,196,0.17)";
    ridge(MOUNTAIN_FAR, false);
    ctx.lineTo(w, ridgeBase);
    ctx.lineTo(0, ridgeBase);
    ctx.closePath();
    ctx.fill();

    // Near range: shaded body first, then the faces that catch the moon.
    ctx.fillStyle = "rgba(80,84,140,0.5)";
    ridge(MOUNTAIN_NEAR, true);
    ctx.lineTo(w, ridgeBase);
    ctx.lineTo(0, ridgeBase);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(172,172,216,0.42)";
    for (let i = 1; i < MOUNTAIN_NEAR.length - 1; i += 1) {
      const [px, py] = MOUNTAIN_NEAR[i];
      if (py >= MOUNTAIN_NEAR[i - 1][1] || py >= MOUNTAIN_NEAR[i + 1][1]) continue;
      moveToStep(w * px, horizon + h * py);
      lineToStep(w * MOUNTAIN_NEAR[i + 1][0], horizon + h * MOUNTAIN_NEAR[i + 1][1], step);
      ctx.lineTo(w * px, ridgeBase);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "rgba(236,236,252,0.5)";
    for (let i = 1; i < MOUNTAIN_NEAR.length - 1; i += 1) {
      const [px, py] = MOUNTAIN_NEAR[i];
      const [nx, ny] = MOUNTAIN_NEAR[i + 1];
      if (py >= MOUNTAIN_NEAR[i - 1][1] || py >= ny) continue;
      moveToStep(w * px, horizon + h * py);
      lineToStep(w * (px + (nx - px) * 0.46), horizon + h * (py + (ny - py) * 0.46), step);
      ctx.lineTo(w * px, horizon + h * (py + 0.085));
      ctx.closePath();
      ctx.fill();
    }

    // Rock striations break up the otherwise flat snow faces.
    ctx.fillStyle = "rgba(80,84,140,0.26)";
    for (let i = 1; i < MOUNTAIN_NEAR.length - 1; i += 1) {
      const [px, py] = MOUNTAIN_NEAR[i];
      const [nx, ny] = MOUNTAIN_NEAR[i + 1];
      if (py >= MOUNTAIN_NEAR[i - 1][1] || py >= ny) continue;
      for (const ratio of [0.3, 0.56, 0.78]) {
        const startX = px + (nx - px) * ratio * 0.92;
        const startY = py + (ny - py) * ratio * 0.92;
        const length = (0.1 - ratio * 0.045) * (1 + ((i * 7) % 3) * 0.3);
        ctx.fillRect(
          Math.round((w * startX) / step) * step,
          Math.round((horizon + h * startY) / step) * step,
          step,
          Math.round((h * length) / step) * step,
        );
      }
    }

    // The range fades into the treeline instead of ending on a hard edge.
    ctx.save();
    ridge(MOUNTAIN_NEAR, true);
    ctx.lineTo(w, ridgeBase);
    ctx.lineTo(0, ridgeBase);
    ctx.closePath();
    ctx.clip();
    const ridgeHaze = ctx.createLinearGradient(0, horizon - h * 0.14, 0, ridgeBase);
    ridgeHaze.addColorStop(0, "rgba(30,26,64,0)");
    ridgeHaze.addColorStop(1, "rgba(30,26,64,0.5)");
    ctx.fillStyle = ridgeHaze;
    ctx.fillRect(0, horizon - h * 0.5, w, h * 0.62);
    ctx.restore();

    ctx.strokeStyle = "rgba(240,240,255,0.24)";
    ctx.lineWidth = 1;
    ridge(MOUNTAIN_NEAR, true);
    ctx.stroke();

    // Quieten the range behind the headline on the left and behind the tree,
    // and let it stay bright on the right where the moon is.
    const hush = ctx.createLinearGradient(0, 0, w, 0);
    hush.addColorStop(0, `rgba(6,6,18,${compact ? 0.42 : 0.52})`);
    hush.addColorStop(compact ? 0.5 : 0.6, "rgba(6,6,18,0.22)");
    hush.addColorStop(1, "rgba(6,6,18,0.04)");
    ctx.fillStyle = hush;
    ctx.fillRect(0, 0, w, horizon);

    // Pine treeline at the foot of the mountains: a paler back row and a dark
    // front row, drawn as one path per row.
    const treeRows = [
      [1.3, -0.004, "rgba(52,60,104,0.72)"],
      [1, 0.012, "rgba(12,20,44,0.94)"],
    ];
    for (const [scale, lift, color] of treeRows) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const pine of TREELINE) {
        const baseX = pine.x * w;
        const baseY = horizon + h * (lift + pine.y);
        const pineHeight = h * pine.h * scale;
        const halfWidth = pineHeight * pine.w * 0.6;
        ctx.moveTo(baseX - halfWidth, baseY);
        ctx.lineTo(baseX, baseY - pineHeight);
        ctx.lineTo(baseX + halfWidth, baseY);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.fillStyle = "rgba(226,232,250,0.55)";
    for (let i = 0; i < TREELINE.length; i += 3) {
      const pine = TREELINE[i];
      ctx.fillRect(
        Math.round(pine.x * w),
        Math.round(horizon + h * (0.012 + pine.y) - h * pine.h),
        step,
        step,
      );
    }

    const snowField = ctx.createLinearGradient(0, horizon, 0, h);
    snowField.addColorStop(0, "rgba(178,180,222,0.6)");
    snowField.addColorStop(0.32, "rgba(122,120,172,0.8)");
    snowField.addColorStop(1, "rgba(56,52,96,0.94)");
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

    // The field darkens toward the bottom edge so it stops reading as one
    // flat slab of colour and the foreground panels sit on a quieter base.
    const fieldDepth = ctx.createLinearGradient(0, horizon + h * 0.08, 0, h);
    fieldDepth.addColorStop(0, "rgba(10,10,28,0)");
    fieldDepth.addColorStop(0.55, "rgba(10,10,28,0.16)");
    fieldDepth.addColorStop(1, "rgba(8,8,24,0.46)");
    ctx.fillStyle = fieldDepth;
    ctx.fillRect(0, horizon, w, h - horizon);

    // Wind-packed drifts: two low contour lines further down the slope.
    ctx.strokeStyle = "rgba(236,238,255,0.12)";
    ctx.lineWidth = 1;
    const drifts = [
      [0.14, 0.5, 0.42, 0.6, 0.58],
      [0.1, 0.62, 0.46, 0.74, 0.66],
    ];
    drifts.forEach((drift, driftIndex) => {
      const lift = h * (0.11 + driftIndex * 0.085);
      const dip = h * (0.045 + driftIndex * 0.012);
      ctx.beginPath();
      ctx.moveTo(w * drift[0], horizon + lift);
      ctx.bezierCurveTo(
        w * drift[1],
        horizon + lift - dip,
        w * drift[2],
        horizon + lift + dip,
        w * drift[3],
        horizon + lift - dip * 0.4,
      );
      ctx.bezierCurveTo(
        w * (drift[3] + 0.1),
        horizon + lift - dip * 0.8,
        w * (drift[4] + 0.14),
        horizon + lift + dip * 0.3,
        w * (drift[4] + 0.34),
        horizon + lift - dip * 0.2,
      );
      ctx.stroke();
    });

    // Pixel glints twinkling in the snow.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let glint = 0; glint < (w < 720 ? 44 : 96); glint += 1) {
      const gx = (((glint * 73 + 19) % 199) / 199) * w;
      const band = horizon + h * 0.035;
      const gy = band + ((((glint * 131 + 57) % 181) / 181) * (h - band));
      const twinkle = Math.max(0, Math.sin(time * 1.15 + glint * 1.93));
      const strength = Math.pow(twinkle, 3);
      if (strength < 0.04) continue;
      const size = 1 + (glint % 3 === 0 ? 1 : 0);
      ctx.fillStyle = `rgba(255,239,214,${0.5 * strength})`;
      ctx.fillRect(Math.round(gx), Math.round(gy), size, size);
      if (glint % 4 === 0) {
        ctx.fillStyle = `rgba(255,244,226,${0.24 * strength})`;
        ctx.fillRect(Math.round(gx) - size, Math.round(gy), size * 3, 1);
        ctx.fillRect(Math.round(gx), Math.round(gy) - size, 1, size * 3);
      }
    }
    ctx.restore();

    ctx.fillStyle = "rgba(255,224,213,0.04)";
    for (let py = horizon + h * 0.03; py < h; py += 13) {
      for (let px = (Math.round(py) % 26) * 2; px < w; px += 31) {
        ctx.fillRect(Math.round(px), Math.round(py), 2, 1);
      }
    }

    ctx.strokeStyle = "rgba(240,242,255,0.22)";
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

  // The backdrop follows the chosen reference: a hazy far range, a jagged near
  // range whose right faces catch the moon, a pine treeline at their foot.
  const MOUNTAIN_FAR = [
    [0, -0.075],
    [0.06, -0.2],
    [0.12, -0.25],
    [0.19, -0.13],
    [0.27, -0.2],
    [0.36, -0.11],
    [0.47, -0.235],
    [0.56, -0.15],
    [0.63, -0.24],
    [0.72, -0.14],
    [0.8, -0.26],
    [0.88, -0.15],
    [0.94, -0.21],
    [1, -0.13],
  ];
  const MOUNTAIN_NEAR = [
    [0, -0.036],
    [0.05, -0.115],
    [0.105, -0.223],
    [0.16, -0.122],
    [0.21, -0.144],
    [0.265, -0.072],
    [0.345, -0.259],
    [0.405, -0.137],
    [0.455, -0.187],
    [0.51, -0.086],
    [0.585, -0.238],
    [0.635, -0.144],
    [0.715, -0.288],
    [0.765, -0.173],
    [0.815, -0.216],
    [0.87, -0.115],
    [0.925, -0.194],
    [0.965, -0.101],
    [1, -0.144],
  ];
  const TREELINE = (() => {
    const random = seededRandom(7);
    return Array.from({ length: 112 }, (_, index) => ({
      x: (index + 0.5) / 112 + (random() - 0.5) * 0.009,
      h: 0.026 + random() * 0.03,
      w: 0.5 + random() * 0.3,
      y: (random() - 0.5) * 0.012,
    }));
  })();

  // Pixel-art edges: a straight segment is walked as a staircase of
  // `step`-sized tiles instead of a smooth diagonal.
  let stepCursor = { x: 0, y: 0 };

  function moveToStep(x, y) {
    stepCursor = { x, y };
    ctx.moveTo(x, y);
  }

  function lineToStep(x, y, step) {
    const startX = stepCursor.x;
    const startY = stepCursor.y;
    const count = Math.max(
      1,
      Math.round(Math.max(Math.abs(x - startX), Math.abs(y - startY)) / step),
    );
    let lastX = startX;
    let lastY = startY;
    for (let i = 1; i <= count; i += 1) {
      const ratio = i / count;
      const tileX = Math.round((startX + (x - startX) * ratio) / step) * step;
      const tileY = Math.round((startY + (y - startY) * ratio) / step) * step;
      if (tileX !== lastX) {
        ctx.lineTo(tileX, lastY);
        lastX = tileX;
      }
      if (tileY !== lastY) {
        ctx.lineTo(lastX, tileY);
        lastY = tileY;
      }
    }
    stepCursor = { x: lastX, y: lastY };
  }

  function drawMoon(x, y, radius) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 6);
    glow.addColorStop(0, "rgba(214,204,244,0.22)");
    glow.addColorStop(0.35, "rgba(170,160,220,0.08)");
    glow.addColorStop(1, "rgba(120,110,180,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 6, y - radius * 6, radius * 12, radius * 12);
    ctx.restore();

    // A disc built from stacked rows of equal squares reads as pixel art.
    const rows = 8;
    const tileSize = radius / rows;
    ctx.fillStyle = "#f2ecf8";
    for (let row = -rows; row < rows; row += 1) {
      const offsetY = (row + 0.5) * tileSize;
      const halfWidth = Math.sqrt(Math.max(0, radius * radius - offsetY * offsetY));
      const tiles = Math.max(1, Math.round(halfWidth / tileSize));
      ctx.fillRect(
        Math.round(x - tiles * tileSize),
        Math.round(y + row * tileSize),
        Math.round(tiles * 2 * tileSize),
        Math.ceil(tileSize),
      );
    }
    ctx.fillStyle = "rgba(198,188,224,0.55)";
    for (const [cx, cy, size] of [
      [-0.3, -0.25, 0.16],
      [0.18, 0.1, 0.22],
      [-0.1, 0.42, 0.12],
      [0.42, -0.4, 0.1],
    ]) {
      ctx.fillRect(
        Math.round(x + (cx - size / 2) * radius),
        Math.round(y + (cy - size / 2) * radius),
        Math.round(size * radius),
        Math.round(size * radius),
      );
    }
  }

  function drawSnowVillage(time, width, height, horizon) {
    const compact = width < 720;
    const groundY = horizon + height * (compact ? 0.07 : 0.052);
    const houseScale = compact ? 0.9 : 1;
    const unit = Math.max(1, Math.round(width / 640));

    const drawCottage = ({
      x,
      y,
      scale,
      body = "#6b4430",
      warm = 1,
      alpha = 1,
    }) => {
      const houseWidth = scale * houseScale;
      const houseHeight = houseWidth * 0.56;
      const roofHeight = houseWidth * 0.42;
      const half = houseWidth / 2;
      const step = unit * 2;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Log wall.
      ctx.fillStyle = body;
      ctx.fillRect(x - half, y - houseHeight, houseWidth, houseHeight);
      ctx.fillStyle = "rgba(40,22,14,0.4)";
      for (let logY = y - houseHeight + houseWidth * 0.09; logY < y - 2; logY += houseWidth * 0.09) {
        ctx.fillRect(x - half, logY, houseWidth, Math.max(1, houseWidth * 0.018));
      }
      const facadeShade = ctx.createLinearGradient(x - half, 0, x + half, 0);
      facadeShade.addColorStop(0, "rgba(255,236,214,0.1)");
      facadeShade.addColorStop(0.55, "rgba(0,0,0,0)");
      facadeShade.addColorStop(1, "rgba(0,0,0,0.3)");
      ctx.fillStyle = facadeShade;
      ctx.fillRect(x - half, y - houseHeight, houseWidth, houseHeight);

      // Dark eaves show as a thin strip under the snow.
      ctx.fillStyle = "#3f241b";
      ctx.beginPath();
      ctx.moveTo(x - half * 1.2, y - houseHeight + houseWidth * 0.07);
      ctx.lineTo(x, y - houseHeight - roofHeight - houseWidth * 0.02);
      ctx.lineTo(x + half * 1.2, y - houseHeight + houseWidth * 0.07);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#eef0fb";
      ctx.beginPath();
      moveToStep(x - half * 1.13, y - houseHeight + houseWidth * 0.02);
      lineToStep(x, y - houseHeight - roofHeight, step);
      lineToStep(x + half * 1.13, y - houseHeight + houseWidth * 0.02, step);
      ctx.closePath();
      ctx.fill();

      // Only the right slope of the snow takes the shade.
      ctx.save();
      ctx.beginPath();
      moveToStep(x, y - houseHeight - roofHeight - step);
      lineToStep(x + half * 1.13, y - houseHeight + houseWidth * 0.02, step);
      ctx.lineTo(x + half * 1.13, y - houseHeight + houseWidth * 0.02 + step);
      ctx.lineTo(x, y - houseHeight - roofHeight + step);
      ctx.closePath();
      ctx.clip();
      const snowShade = ctx.createLinearGradient(x, 0, x + half * 1.13, 0);
      snowShade.addColorStop(0, "rgba(150,150,200,0)");
      snowShade.addColorStop(1, "rgba(150,150,200,0.36)");
      ctx.fillStyle = snowShade;
      ctx.fillRect(x - step, y - houseHeight - roofHeight - step * 2, half * 1.3 + step, roofHeight + step * 4);
      ctx.restore();

      const chimneyX = x + half * 0.52;
      const chimneyTop = y - houseHeight - roofHeight * 0.78;
      const chimneyWidth = houseWidth * 0.11;
      ctx.fillStyle = "#4a2a20";
      ctx.fillRect(chimneyX - chimneyWidth / 2, chimneyTop, chimneyWidth, roofHeight * 0.38);
      ctx.fillStyle = "#f4f5fd";
      ctx.fillRect(
        chimneyX - chimneyWidth * 0.62,
        chimneyTop,
        chimneyWidth * 1.24,
        Math.max(1, houseWidth * 0.035),
      );
      for (let puff = 0; puff < 3; puff += 1) {
        const life = (time * 0.11 + puff * 0.33) % 1;
        const smokeSize = houseWidth * (0.045 + life * 0.075);
        const smokeX =
          chimneyX + Math.sin(time * 0.6 + puff * 2.1) * houseWidth * 0.05 + life * houseWidth * 0.1;
        const smokeY = chimneyTop - houseWidth * 0.05 - life * houseWidth * 0.55;
        ctx.fillStyle = `rgba(222,226,240,${0.4 * (1 - life)})`;
        ctx.fillRect(Math.round(smokeX), Math.round(smokeY), Math.round(smokeSize), Math.round(smokeSize));
      }

      const windowY = y - houseHeight * 0.56;
      const windowWidth = houseWidth * 0.19;
      const windowHeight = houseHeight * 0.3;
      for (const side of [-1, 1]) {
        const windowX = x + side * houseWidth * 0.245;
        const glow = ctx.createRadialGradient(
          windowX,
          windowY,
          0,
          windowX,
          windowY,
          houseWidth * 0.3,
        );
        glow.addColorStop(0, `rgba(255,214,122,${0.26 * warm})`);
        glow.addColorStop(0.42, `rgba(255,166,73,${0.09 * warm})`);
        glow.addColorStop(1, "rgba(255,145,53,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(
          windowX - houseWidth * 0.3,
          windowY - houseWidth * 0.3,
          houseWidth * 0.6,
          houseWidth * 0.6,
        );
        ctx.fillStyle = "#3a2014";
        ctx.fillRect(
          windowX - windowWidth / 2 - unit,
          windowY - windowHeight / 2 - unit,
          windowWidth + unit * 2,
          windowHeight + unit * 2,
        );
        ctx.fillStyle = `rgba(255,214,121,${0.92 * warm})`;
        ctx.fillRect(
          windowX - windowWidth / 2,
          windowY - windowHeight / 2,
          windowWidth,
          windowHeight,
        );
        ctx.fillStyle = "rgba(120,66,30,0.8)";
        ctx.fillRect(windowX - Math.max(1, unit * 0.5), windowY - windowHeight / 2, Math.max(1, unit), windowHeight);
        ctx.fillRect(windowX - windowWidth / 2, windowY - Math.max(1, unit * 0.5), windowWidth, Math.max(1, unit));
      }

      // Warm window light spills onto the snow in front of the house.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(x, y + houseWidth * 0.04);
      ctx.scale(1, 0.3);
      const spill = ctx.createRadialGradient(0, 0, 0, 0, 0, houseWidth * 0.8);
      spill.addColorStop(0, `rgba(255,196,104,${0.22 * warm})`);
      spill.addColorStop(0.5, `rgba(255,170,84,${0.07 * warm})`);
      spill.addColorStop(1, "rgba(255,150,70,0)");
      ctx.fillStyle = spill;
      ctx.fillRect(-houseWidth * 0.8, -houseWidth * 0.8, houseWidth * 1.6, houseWidth * 1.6);
      ctx.restore();

      const doorWidth = houseWidth * 0.17;
      const doorHeight = houseHeight * 0.46;
      ctx.fillStyle = "#3a2014";
      ctx.fillRect(
        x - doorWidth / 2 - unit,
        y - doorHeight - unit,
        doorWidth + unit * 2,
        doorHeight + unit,
      );
      ctx.fillStyle = "#24120c";
      ctx.fillRect(x - doorWidth / 2, y - doorHeight, doorWidth, doorHeight);
      ctx.fillStyle = "#e8c060";
      ctx.fillRect(x + doorWidth * 0.26, y - doorHeight * 0.46, unit, unit);

      ctx.fillStyle = "rgba(238,240,250,0.5)";
      ctx.beginPath();
      ctx.ellipse(x, y - unit, half * 1.12, houseWidth * 0.035, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    };

    const houses = compact
      ? [
          { x: width * 0.1, y: groundY, scale: 44, alpha: 0.7, body: "#5a3a2b" },
          { x: width * 0.2, y: groundY + height * 0.008, scale: 62, alpha: 0.92, warm: 1.1, body: "#7a4a30" },
          { x: width * 0.31, y: groundY - height * 0.004, scale: 36, alpha: 0.6, body: "#5e3c2e" },
          { x: width * 0.72, y: groundY, scale: 38, alpha: 0.62, body: "#5a3a2b" },
          { x: width * 0.83, y: groundY + height * 0.008, scale: 62, alpha: 0.92, warm: 1.1, body: "#6f452c" },
          { x: width * 0.94, y: groundY - height * 0.002, scale: 40, alpha: 0.7, body: "#5e3c2e" },
        ]
      : [
          { x: width * 0.345, y: groundY - height * 0.004, scale: 46, alpha: 0.74, body: "#5a3a2b" },
          { x: width * 0.425, y: groundY + height * 0.012, scale: 88, alpha: 0.96, warm: 1.1, body: "#7a4a30" },
          { x: width * 0.497, y: groundY - height * 0.004, scale: 34, alpha: 0.56, body: "#5e3c2e" },
          { x: width * 0.775, y: groundY + height * 0.004, scale: 54, alpha: 0.7, body: "#5a3a2b" },
          { x: width * 0.865, y: groundY + height * 0.012, scale: 100, alpha: 0.96, warm: 1.12, body: "#6f452c" },
          { x: width * 0.955, y: groundY - height * 0.002, scale: 50, alpha: 0.66, body: "#5e3c2e" },
        ];
    houses.forEach((house) => drawCottage(house));

    const churchX = width * (compact ? 0.59 : 0.455);
    const churchY = groundY + height * 0.016;
    const churchWidth = compact ? 31 : 42;
    ctx.save();
    ctx.globalAlpha = compact ? 0.5 : 0.58;
    ctx.fillStyle = "#343b5a";
    ctx.fillRect(
      churchX - churchWidth * 0.42,
      churchY - churchWidth * 0.72,
      churchWidth * 0.84,
      churchWidth * 0.72,
    );
    ctx.fillStyle = "#2a2f4c";
    ctx.beginPath();
    ctx.moveTo(churchX - churchWidth * 0.54, churchY - churchWidth * 0.69);
    ctx.lineTo(churchX, churchY - churchWidth * 1.08);
    ctx.lineTo(churchX + churchWidth * 0.54, churchY - churchWidth * 0.69);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3c4466";
    ctx.fillRect(
      churchX - churchWidth * 0.18,
      churchY - churchWidth * 1.63,
      churchWidth * 0.36,
      churchWidth * 0.72,
    );
    ctx.fillStyle = "#262b48";
    ctx.beginPath();
    ctx.moveTo(churchX - churchWidth * 0.28, churchY - churchWidth * 1.61);
    ctx.lineTo(churchX, churchY - churchWidth * 2.17);
    ctx.lineTo(churchX + churchWidth * 0.28, churchY - churchWidth * 1.61);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(231,238,255,0.82)";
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

    // Street lamps with a warm pool of light on the snow.
    const lamps = compact
      ? [
          [width * 0.055, groundY + height * 0.075, 22],
          [width * 0.945, groundY + height * 0.075, 22],
        ]
      : [
          [width * 0.295, groundY + height * 0.075, 30],
          [width * 0.74, groundY + height * 0.075, 30],
        ];
    for (const [lampX, lampY, lampHeight] of lamps) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const lampGlow = ctx.createRadialGradient(lampX, lampY - lampHeight, 0, lampX, lampY - lampHeight, lampHeight * 1.6);
      lampGlow.addColorStop(0, "rgba(255,210,120,0.34)");
      lampGlow.addColorStop(0.4, "rgba(255,180,90,0.1)");
      lampGlow.addColorStop(1, "rgba(255,160,80,0)");
      ctx.fillStyle = lampGlow;
      ctx.fillRect(lampX - lampHeight * 1.6, lampY - lampHeight * 2.6, lampHeight * 3.2, lampHeight * 3.2);
      ctx.globalAlpha *= 0.5;
      ctx.translate(lampX, lampY + unit);
      ctx.scale(1, 0.28);
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, lampHeight * 1.5);
      pool.addColorStop(0, "rgba(255,200,110,0.5)");
      pool.addColorStop(1, "rgba(255,180,90,0)");
      ctx.fillStyle = pool;
      ctx.fillRect(-lampHeight * 1.5, -lampHeight * 1.5, lampHeight * 3, lampHeight * 3);
      ctx.restore();

      ctx.fillStyle = "#1c1a2c";
      ctx.fillRect(lampX - unit, lampY - lampHeight, unit * 2, lampHeight);
      ctx.fillRect(lampX - unit * 2, lampY - lampHeight - unit, unit * 4, unit);
      ctx.fillStyle = "#ffd27a";
      ctx.fillRect(lampX - unit * 1.5, lampY - lampHeight - unit * 3, unit * 3, unit * 2);
      ctx.fillStyle = "#1c1a2c";
      ctx.fillRect(lampX - unit * 2, lampY - lampHeight - unit * 4, unit * 4, unit);
    }

    // A low wooden fence in front of the left-hand houses.
    if (!compact) {
      const fenceY = groundY + height * 0.058;
      const fenceHeight = 20;
      const fenceStart = width * 0.39;
      const fenceEnd = width * 0.47;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = "#4a3028";
      ctx.fillRect(fenceStart, fenceY - fenceHeight * 0.72, fenceEnd - fenceStart, unit * 1.5);
      ctx.fillRect(fenceStart, fenceY - fenceHeight * 0.34, fenceEnd - fenceStart, unit * 1.5);
      for (let postX = fenceStart; postX <= fenceEnd; postX += fenceHeight * 1.15) {
        ctx.fillRect(postX - unit * 1.5, fenceY - fenceHeight, unit * 3, fenceHeight);
        ctx.fillStyle = "#eef0fb";
        ctx.fillRect(postX - unit * 1.5, fenceY - fenceHeight - unit, unit * 3, unit);
        ctx.fillStyle = "#4a3028";
      }
      ctx.restore();
    }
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

    // A soft contact shadow keeps the luminous tree grounded in the snow.
    ctx.save();
    ctx.translate(cx, baseY + height * 0.012);
    ctx.scale(1, 0.28);
    const contactShadow = ctx.createRadialGradient(
      0,
      0,
      height * 0.02,
      0,
      0,
      height * 0.42,
    );
    contactShadow.addColorStop(0, "rgba(3,7,9,0.62)");
    contactShadow.addColorStop(0.58, "rgba(3,7,9,0.28)");
    contactShadow.addColorStop(1, "rgba(3,7,9,0)");
    ctx.fillStyle = contactShadow;
    ctx.fillRect(
      -height * 0.46,
      -height * 0.46,
      height * 0.92,
      height * 0.92,
    );
    ctx.restore();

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

    ctx.strokeStyle = "rgba(107,78,50,0.28)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(cx - trunkWidth * 0.18, baseY - height * 0.21);
    ctx.lineTo(cx - trunkWidth * 0.08, baseY + height * 0.015);
    ctx.moveTo(cx + trunkWidth * 0.23, baseY - height * 0.17);
    ctx.lineTo(cx + trunkWidth * 0.12, baseY + height * 0.012);
    ctx.stroke();

    const baseGlow = ctx.createRadialGradient(
      cx,
      baseY - height * 0.14,
      0,
      cx,
      baseY - height * 0.14,
      height * 0.42,
    );
    baseGlow.addColorStop(0, "rgba(54,112,82,0.16)");
    baseGlow.addColorStop(0.5, "rgba(20,73,55,0.07)");
    baseGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = baseGlow;
    ctx.fillRect(
      cx - height * 0.45,
      baseY - height * 0.55,
      height * 0.9,
      height * 0.55,
    );

    const layers = 10;
    for (let layer = 0; layer < layers; layer += 1) {
      const progress = (layer + 1) / layers;
      const layerCenterY =
        topY + height * (0.055 + Math.pow(progress, 0.9) * 0.84);
      const halfWidth = height * (0.025 + Math.pow(progress, 0.78) * 0.268);
      const tierHeight = height * (0.105 + progress * 0.046);
      const sway = Math.sin(time * 0.36 + layer * 0.54) * height * 0.0018;
      const left = cx - halfWidth;
      const right = cx + halfWidth;
      const top = layerCenterY - tierHeight * 0.9;
      const bottom = layerCenterY + tierHeight * 0.17;

      const pine = ctx.createLinearGradient(left, top, right, bottom);
      pine.addColorStop(0, "rgba(3,27,24,0.86)");
      pine.addColorStop(0.3, "rgba(10,61,46,0.9)");
      pine.addColorStop(0.58, "rgba(16,80,59,0.91)");
      pine.addColorStop(0.8, "rgba(7,52,43,0.93)");
      pine.addColorStop(1, "rgba(2,23,22,0.88)");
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

      // A cold rim light on top of each bough, dusted with tiny snow pixels.
      const rimAlpha = 0.12 + progress * 0.07;
      ctx.strokeStyle = `rgba(218,243,231,${rimAlpha})`;
      ctx.lineWidth = Math.max(0.7, height * 0.0014);
      ctx.beginPath();
      ctx.moveTo(cx - halfWidth * 0.86, bottom - tierHeight * 0.1);
      ctx.quadraticCurveTo(
        cx - halfWidth * 0.54,
        bottom - tierHeight * 0.035,
        cx - halfWidth * 0.27,
        top + tierHeight * 0.71,
      );
      ctx.moveTo(cx + halfWidth * 0.86, bottom - tierHeight * 0.11);
      ctx.quadraticCurveTo(
        cx + halfWidth * 0.52,
        bottom - tierHeight * 0.045,
        cx + halfWidth * 0.24,
        top + tierHeight * 0.72,
      );
      ctx.stroke();

      if (layer > 2) {
        const snowSeed = (layer * 37) % 11;
        for (let flake = 0; flake < 3; flake += 1) {
          const side = (flake + layer) % 2 ? 1 : -1;
          const spread =
            (((layer * 19 + flake * 23 + 7) % 80) / 100) * 0.72 + 0.14;
          const snowX = cx + side * halfWidth * spread + sway;
          const snowY =
            top + tierHeight * (0.22 + ((snowSeed + flake * 4) % 7) * 0.055);
          ctx.fillStyle = `rgba(235,250,243,${0.14 + ((flake + layer) % 3) * 0.05})`;
          ctx.fillRect(
            Math.round(snowX),
            Math.round(snowY),
            Math.max(1, height * 0.0025),
            Math.max(1, height * 0.0018),
          );
        }
      }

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
            height * 0.016,
          );
          glow.addColorStop(0, "rgba(255,241,171,0.72)");
          glow.addColorStop(0.24, "rgba(255,193,92,0.29)");
          glow.addColorStop(1, "rgba(255,158,59,0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(lightX, lightY, height * 0.016, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "rgba(255,240,176,0.86)";
          ctx.beginPath();
          ctx.arc(lightX, lightY, Math.max(1.1, height * 0.0023), 0, TAU);
          ctx.fill();
        }
      }
    }

    // A small velvet tree skirt peeks out from under the lowest boughs.
    const skirtY = baseY + height * 0.014;
    const skirtRx = height * 0.196;
    const skirtRy = height * 0.052;
    const skirt = ctx.createLinearGradient(
      cx,
      skirtY - skirtRy,
      cx,
      skirtY + skirtRy,
    );
    skirt.addColorStop(0, "rgba(92,28,33,0.96)");
    skirt.addColorStop(0.55, "rgba(126,40,43,0.98)");
    skirt.addColorStop(1, "rgba(68,18,26,0.94)");
    ctx.fillStyle = skirt;
    ctx.beginPath();
    ctx.ellipse(cx, skirtY, skirtRx, skirtRy, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(237,205,142,0.42)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      skirtY + skirtRy * 0.08,
      skirtRx * 0.84,
      skirtRy * 0.62,
      0,
      Math.PI * 0.04,
      Math.PI * 0.96,
    );
    ctx.stroke();
    ctx.strokeStyle = "rgba(240,247,243,0.3)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      skirtY + skirtRy * 0.32,
      skirtRx * 0.94,
      skirtRy * 0.4,
      0,
      Math.PI * 0.06,
      Math.PI * 0.94,
    );
    ctx.stroke();

    ctx.restore();
  }

  function drawOrnaments(time) {
    const metrics = treeScreenMetrics();
    const assembly = state.assemblyAmount;
    const scatter = 1 - assembly;
    const burst = state.burstAmount;
    const visibility = assembly * (1 - Math.min(1, burst * 0.88));
    if (visibility < 0.025) return;

    ctx.save();
    for (const ornament of ornaments) {
      const projected = projectPoint(
        ornament.x,
        ornament.y,
        ornament.z,
        metrics,
      );
      let x = projected.x;
      let y = projected.y;
      if (scatter > 0.001) {
        const angle =
          ornament.phase * 1.7 + time * 0.55 + ornament.colorIndex * 0.8;
        const radius =
          (28 + (1 - projected.depth) * 120) * scatter;
        x += Math.cos(angle) * radius;
        y += Math.sin(angle) * radius * 0.7;
      }
      if (burst > 0.001) {
        const angle = ornament.phase * 2.2 + ornament.colorIndex;
        const radius =
          burst * (52 + (1 - projected.depth) * 180);
        x += Math.cos(angle + time * 0.28) * radius;
        y += Math.sin(angle + time * 0.28) * radius * 0.74 - burst * 8;
      }

      const depthLight = 0.48 + projected.depth * 0.52;
      const radius =
        ornament.size *
        projected.scale *
        (0.72 + projected.depth * 0.46) *
        (1 + burst * 0.34);
      if (radius < 0.8) continue;
      if (x < -40 || x > state.width + 40 || y < -40 || y > state.height + 40) {
        continue;
      }
      const color = ORNAMENT_COLORS[ornament.colorIndex];
      const twinkle =
        0.86 + Math.sin(time * 1.35 + ornament.phase) * 0.14;
      const sway = Math.sin(time * 0.82 + ornament.phase) * 0.07;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sway);
      ctx.globalAlpha =
        visibility * depthLight * twinkle * (0.74 + scatter * 0.26);

      // The thread and tiny gold cap anchor each ornament to a bough.
      const thread = radius * 2.3;
      ctx.strokeStyle = rgba(color.cap, 0.34);
      ctx.lineWidth = Math.max(0.5, radius * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, -thread);
      ctx.quadraticCurveTo(
        -radius * 0.12,
        -thread * 0.62,
        0,
        -radius * 1.24,
      );
      ctx.stroke();
      ctx.fillStyle = rgba(color.cap, 0.88);
      ctx.fillRect(
        -radius * 0.2,
        -radius * 1.42,
        radius * 0.4,
        radius * 0.3,
      );

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(
        0,
        0,
        0,
        0,
        0,
        radius * 2.7,
      );
      halo.addColorStop(0, rgba(color.base, 0.11 * projected.depth));
      halo.addColorStop(0.55, rgba(color.base, 0.045));
      halo.addColorStop(1, rgba(color.base, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 2.7, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = rgba(color.shade, 0.9);
      ctx.lineWidth = Math.max(0.6, radius * 0.17);
      ctx.fillStyle = rgba(color.base, 0.98);
      ctx.beginPath();
      if (ornament.shape === "star") {
        for (let pointIndex = 0; pointIndex < 8; pointIndex += 1) {
          const angle = -Math.PI / 2 + (pointIndex * Math.PI) / 4;
          const pointRadius =
            pointIndex % 2 === 0 ? radius * 1.12 : radius * 0.42;
          const px = Math.cos(angle) * pointRadius;
          const py = Math.sin(angle) * pointRadius;
          if (pointIndex === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (ornament.shape === "drop") {
        ctx.moveTo(0, -radius * 1.18);
        ctx.quadraticCurveTo(radius * 0.95, -radius * 0.14, 0, radius);
        ctx.quadraticCurveTo(-radius * 0.95, -radius * 0.14, 0, -radius * 1.18);
        ctx.closePath();
      } else {
        ctx.arc(0, 0, radius, 0, TAU);
      }
      ctx.fill();
      ctx.stroke();

      // Glass highlights stay blocky, matching the pixel-art scene.
      ctx.fillStyle = rgba(color.light, 0.86);
      const highlightX = ornament.shape === "drop" ? -radius * 0.34 : -radius * 0.38;
      const highlightY = ornament.shape === "drop" ? -radius * 0.2 : -radius * 0.38;
      ctx.fillRect(
        highlightX,
        highlightY,
        Math.max(0.9, radius * 0.3),
        Math.max(0.8, radius * 0.22),
      );
      ctx.fillStyle = rgba(color.shade, 0.46);
      ctx.fillRect(
        radius * 0.18,
        radius * 0.18,
        Math.max(0.8, radius * 0.28),
        Math.max(0.8, radius * 0.2),
      );

      if (ornament.companion) {
        ctx.fillStyle = rgba(color.base, 0.92);
        ctx.strokeStyle = rgba(color.shade, 0.82);
        ctx.lineWidth = Math.max(0.5, radius * 0.12);
        ctx.beginPath();
        ctx.arc(radius * 1.05, radius * 0.7, radius * 0.34, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }

      const glint = Math.sin(time * 1.6 + ornament.phase * 2.1);
      if (glint > 0.72) {
        const ray = radius * (2.1 + glint * 1.5);
        ctx.strokeStyle = rgba(color.light, 0.54 * (glint - 0.72) * 3.2);
        ctx.lineWidth = Math.max(0.55, radius * 0.07);
        ctx.beginPath();
        ctx.moveTo(-ray, 0);
        ctx.lineTo(ray, 0);
        ctx.moveTo(0, -ray);
        ctx.lineTo(0, ray);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGifts(time) {
    const metrics = treeScreenMetrics();
    const visibility =
      state.assemblyAmount * (1 - Math.min(1, state.burstAmount * 0.8));
    if (visibility < 0.03) return;
    const { baseX: cx, baseY, height } = metrics;

    const drawGift = (x, y, width, palette, rotation, options = {}) => {
      const boxHeight = width * 0.72;
      const depthX = width * (options.depthX || 0.16);
      const depthY = width * (options.depthY || 0.105);
      const ribbonWidth = width * 0.14;
      const topY = -boxHeight - depthY;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      // A soft grounding shadow and a hint of snow bank beneath the parcel.
      ctx.save();
      ctx.translate(0, width * 0.035);
      ctx.scale(1, 0.24);
      const shadow = ctx.createRadialGradient(
        0,
        0,
        0,
        0,
        0,
        width * 0.85,
      );
      shadow.addColorStop(0, "rgba(3,7,9,0.52)");
      shadow.addColorStop(0.55, "rgba(3,7,9,0.2)");
      shadow.addColorStop(1, "rgba(3,7,9,0)");
      ctx.fillStyle = shadow;
      ctx.fillRect(
        -width * 0.86,
        -width * 0.86,
        width * 1.72,
        width * 1.72,
      );
      ctx.restore();

      // Front face.
      ctx.fillStyle = palette.front;
      ctx.fillRect(-width / 2, -boxHeight, width, boxHeight);

      // Receding right side.
      ctx.fillStyle = palette.side;
      ctx.beginPath();
      ctx.moveTo(width / 2, -boxHeight);
      ctx.lineTo(width / 2 + depthX, topY);
      ctx.lineTo(width / 2 + depthX, -depthY);
      ctx.lineTo(width / 2, 0);
      ctx.closePath();
      ctx.fill();

      // Top lid.
      ctx.fillStyle = palette.top;
      ctx.beginPath();
      ctx.moveTo(-width / 2, -boxHeight);
      ctx.lineTo(width / 2, -boxHeight);
      ctx.lineTo(width / 2 + depthX, topY);
      ctx.lineTo(-width / 2 + depthX, topY);
      ctx.closePath();
      ctx.fill();

      // Ribbon wrapping over the front and across the lid.
      ctx.fillStyle = palette.ribbon;
      ctx.fillRect(-ribbonWidth / 2, -boxHeight, ribbonWidth, boxHeight);
      ctx.beginPath();
      ctx.moveTo(-ribbonWidth / 2, -boxHeight);
      ctx.lineTo(ribbonWidth / 2, -boxHeight);
      ctx.lineTo(ribbonWidth / 2 + depthX, topY);
      ctx.lineTo(-ribbonWidth / 2 + depthX, topY);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(
        -width / 2,
        -boxHeight * 0.57,
        width,
        boxHeight * 0.115,
      );

      // The horizontal ribbon continues around the side face.
      ctx.beginPath();
      ctx.moveTo(width / 2, -boxHeight * 0.57);
      ctx.lineTo(width / 2 + depthX, -boxHeight * 0.57 - depthY);
      ctx.lineTo(
        width / 2 + depthX,
        -boxHeight * 0.57 - depthY + boxHeight * 0.115,
      );
      ctx.lineTo(width / 2, -boxHeight * 0.57 + boxHeight * 0.115);
      ctx.closePath();
      ctx.fill();

      // Crisp paper edges and the highlight that catches the tree glow.
      ctx.strokeStyle = "rgba(255,245,218,0.42)";
      ctx.lineWidth = Math.max(0.6, width * 0.007);
      ctx.beginPath();
      ctx.moveTo(-width / 2, -boxHeight);
      ctx.lineTo(width / 2, -boxHeight);
      ctx.lineTo(width / 2, 0);
      ctx.moveTo(width / 2, -boxHeight);
      ctx.lineTo(width / 2 + depthX, topY);
      ctx.lineTo(-width / 2 + depthX, topY);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.11)";
      ctx.fillRect(-width / 2, -boxHeight, width, boxHeight * 0.11);
      ctx.fillStyle = "rgba(0,0,0,0.1)";
      ctx.fillRect(-width / 2, -boxHeight * 0.18, width, boxHeight * 0.18);

      // Snow rests lightly on the lid and along the lower front corner.
      ctx.fillStyle = "rgba(235,248,243,0.46)";
      ctx.beginPath();
      ctx.ellipse(
        depthX * 0.35,
        topY + width * 0.03,
        width * 0.3,
        width * 0.022,
        -0.1,
        0,
        TAU,
      );
      ctx.fill();
      ctx.fillStyle = "rgba(244,252,247,0.18)";
      ctx.fillRect(-width * 0.46, -boxHeight * 0.05, width * 0.36, Math.max(0.7, width * 0.016));

      // Satin bow: four loops, a knot, and two short tails.
      const bowX = depthX * 0.5;
      const bowY = topY - width * 0.025;
      ctx.fillStyle = palette.ribbon;
      ctx.strokeStyle = "rgba(255,245,215,0.32)";
      ctx.lineWidth = Math.max(0.55, width * 0.006);
      ctx.beginPath();
      ctx.ellipse(
        bowX - ribbonWidth * 0.72,
        bowY,
        ribbonWidth * 0.75,
        ribbonWidth * 0.42,
        -0.55,
        0,
        TAU,
      );
      ctx.ellipse(
        bowX + ribbonWidth * 0.72,
        bowY,
        ribbonWidth * 0.75,
        ribbonWidth * 0.42,
        0.55,
        0,
        TAU,
      );
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.bowShade || palette.ribbon;
      ctx.beginPath();
      ctx.ellipse(
        bowX - ribbonWidth * 0.2,
        bowY + width * 0.012,
        ribbonWidth * 0.45,
        ribbonWidth * 0.18,
        -0.2,
        0,
        TAU,
      );
      ctx.ellipse(
        bowX + ribbonWidth * 0.2,
        bowY + width * 0.012,
        ribbonWidth * 0.45,
        ribbonWidth * 0.18,
        0.2,
        0,
        TAU,
      );
      ctx.fill();
      ctx.fillStyle = "rgba(255,247,214,0.64)";
      ctx.fillRect(
        bowX - ribbonWidth * 0.11,
        bowY - ribbonWidth * 0.11,
        ribbonWidth * 0.22,
        ribbonWidth * 0.22,
      );

      ctx.restore();
    };

    ctx.save();
    ctx.globalAlpha = visibility;
    drawGift(
      cx - height * 0.245,
      baseY + height * 0.012,
      height * 0.094,
      {
        front: "rgba(136,34,44,0.98)",
        side: "rgba(82,20,29,0.98)",
        top: "rgba(173,49,55,0.98)",
        ribbon: "rgba(235,187,96,0.98)",
        bowShade: "rgba(195,139,66,0.98)",
      },
      -0.07,
    );
    drawGift(
      cx + height * 0.19,
      baseY + height * 0.01,
      height * 0.084,
      {
        front: "rgba(24,82,62,0.98)",
        side: "rgba(14,51,41,0.98)",
        top: "rgba(42,113,82,0.98)",
        ribbon: "rgba(220,64,75,0.98)",
        bowShade: "rgba(166,38,53,0.98)",
      },
      0.055,
      { depthX: 0.14, depthY: 0.09 },
    );
    drawGift(
      cx - height * 0.045,
      baseY + height * 0.027,
      height * 0.126,
      {
        front: "rgba(193,166,128,0.98)",
        side: "rgba(133,103,78,0.98)",
        top: "rgba(220,199,163,0.98)",
        ribbon: "rgba(119,35,43,0.98)",
        bowShade: "rgba(83,24,33,0.98)",
      },
      0.012,
      { depthX: 0.17, depthY: 0.11 },
    );

    for (const side of [-1, 1]) {
      const lanternX = cx + side * height * 0.355;
      const lanternY = baseY - height * 0.032;
      const pulse = 0.88 + Math.sin(time * 1.7 + side) * 0.12;
      const glow = ctx.createRadialGradient(
        lanternX,
        lanternY,
        0,
        lanternX,
        lanternY,
        height * 0.065,
      );
      glow.addColorStop(0, `rgba(255,220,128,${0.46 * pulse})`);
      glow.addColorStop(0.27, `rgba(255,163,70,${0.17 * pulse})`);
      glow.addColorStop(1, "rgba(255,142,56,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, height * 0.065, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = "rgba(201,162,96,0.7)";
      ctx.lineWidth = Math.max(0.55, height * 0.0018);
      ctx.beginPath();
      ctx.moveTo(lanternX, lanternY - height * 0.055);
      ctx.lineTo(lanternX, lanternY - height * 0.043);
      ctx.stroke();
      ctx.fillStyle = "rgba(95,30,33,0.96)";
      ctx.fillRect(
        lanternX - height * 0.013,
        lanternY - height * 0.043,
        height * 0.026,
        height * 0.042,
      );
      ctx.fillStyle = "rgba(255,213,117,0.92)";
      ctx.fillRect(
        lanternX - height * 0.007,
        lanternY - height * 0.034,
        height * 0.014,
        height * 0.027,
      );
      ctx.fillStyle = "rgba(225,187,124,0.42)";
      ctx.fillRect(
        lanternX - height * 0.017,
        lanternY - height * 0.002,
        height * 0.034,
        Math.max(0.7, height * 0.002),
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
      state.mode === 0 ? 1.65 : state.mode === 2 ? 0.58 : state.mode === 3 ? 0.38 : 0.08;
    const bandCount = state.mode === 0 ? 5 : 3;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let band = 0; band < bandCount; band += 1) {
      const yBase = h * (0.1 + band * 0.052);
      const ribbon = ctx.createLinearGradient(0, yBase - h * 0.12, 0, yBase + h * 0.12);
      ribbon.addColorStop(0, "rgba(255,255,255,0)");
      ribbon.addColorStop(
        0.42,
        rgba(band === 1 ? currentPalette.secondary : currentPalette.primary, 0.11 * strength),
      );
      ribbon.addColorStop(
        0.68,
        rgba(band === 1 ? currentPalette.primary : currentPalette.secondary, 0.074 * strength),
      );
      ribbon.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath();
      ctx.moveTo(-20, yBase);
      for (let x = -20; x <= w + 20; x += Math.max(24, w / 32)) {
        const wave =
          Math.sin(x * 0.006 + time * 0.19 + band * 1.35) * (h * 0.042) +
          Math.sin(x * 0.013 - time * 0.12 + band) * (h * 0.017);
        ctx.lineTo(x, yBase + wave);
      }
      ctx.lineTo(w + 20, yBase + h * 0.14);
      for (let x = w + 20; x >= -20; x -= Math.max(24, w / 32)) {
        const wave =
          Math.sin(x * 0.006 + time * 0.19 + band * 1.35) * (h * 0.042) +
          Math.sin(x * 0.013 - time * 0.12 + band) * (h * 0.017);
        ctx.lineTo(x, yBase + h * 0.1 + wave);
      }
      ctx.closePath();
      ctx.fillStyle = ribbon;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawModeSignature(time) {
    const metrics = treeScreenMetrics();
    const center = projectPoint(0, TREE_H * 0.54, 0, metrics);
    const { width: w, height: h } = state;

    if (state.mode === 0) {
      // A tilted galaxy belt gives the stardust mode its own silhouette.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const galaxy = ctx.createRadialGradient(
        center.x,
        center.y,
        0,
        center.x,
        center.y,
        metrics.height * 0.72,
      );
      galaxy.addColorStop(0, rgba(currentPalette.highlight, 0.16));
      galaxy.addColorStop(0.24, rgba(currentPalette.primary, 0.15));
      galaxy.addColorStop(0.54, rgba(currentPalette.secondary, 0.07));
      galaxy.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = galaxy;
      ctx.fillRect(
        center.x - metrics.height * 0.78,
        center.y - metrics.height * 0.78,
        metrics.height * 1.56,
        metrics.height * 1.56,
      );

      for (let ring = 0; ring < 4; ring += 1) {
        const radius = metrics.height * (0.31 + ring * 0.085);
        const rotation = -0.22 + ring * 0.075 + Math.sin(time * 0.14 + ring) * 0.025;
        ctx.save();
        ctx.translate(center.x, center.y - metrics.height * 0.04);
        ctx.rotate(rotation);
        ctx.scale(1, 0.3);
        ctx.strokeStyle =
          ring % 2 === 0
            ? rgba(currentPalette.primary, 0.13)
            : rgba(currentPalette.secondary, 0.11);
        ctx.lineWidth = 1.2 + ring * 0.3;
        ctx.setLineDash([2, 8 + ring * 2]);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        const dustCount = state.width < 720 ? 18 : 32;
        for (let dot = 0; dot < dustCount; dot += 1) {
          const angle =
            dot * 2.399963 + time * (0.07 + ring * 0.012) + ring * 0.71;
          const pull = 0.94 + Math.sin(dot * 1.73 + time * 0.7) * 0.08;
          const x = Math.cos(angle) * radius * pull;
          const y = Math.sin(angle) * radius * pull;
          const shimmer = 0.35 + Math.max(0, Math.sin(time * 1.8 + dot * 1.31)) * 0.65;
          ctx.fillStyle = rgba(
            dot % 3 === 0 ? currentPalette.highlight : currentPalette.primary,
            0.34 * shimmer,
          );
          const dotSize = (dot % 5 === 0 ? 2 : 1) * shimmer;
          ctx.fillRect(x - dotSize / 2, y - dotSize / 2, dotSize, dotSize);
        }
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (state.mode === 1) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const afterglow = ctx.createRadialGradient(
        w * 0.73,
        h * 0.2,
        0,
        w * 0.73,
        h * 0.2,
        h * 0.48,
      );
      afterglow.addColorStop(0, "rgba(255,223,145,0.12)");
      afterglow.addColorStop(0.38, "rgba(255,104,128,0.055)");
      afterglow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = afterglow;
      ctx.fillRect(w * 0.36, 0, w * 0.64, h * 0.7);
      ctx.restore();
      return;
    }

    if (state.mode === 2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      if (w >= 900) {
        const moonX = w * 0.485;
        const moonY = h * 0.19;
        const moonRadius = Math.min(58, h * 0.065);
        const halo = ctx.createRadialGradient(
          moonX,
          moonY,
          moonRadius * 0.25,
          moonX,
          moonY,
          moonRadius * 3.4,
        );
        halo.addColorStop(0, "rgba(244,250,255,0.82)");
        halo.addColorStop(0.3, "rgba(199,228,255,0.22)");
        halo.addColorStop(1, "rgba(126,183,255,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonRadius * 3.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(238,247,255,0.88)";
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonRadius, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(157,191,228,0.2)";
        ctx.beginPath();
        ctx.arc(moonX - moonRadius * 0.27, moonY + moonRadius * 0.1, moonRadius * 0.22, 0, TAU);
        ctx.arc(moonX + moonRadius * 0.28, moonY - moonRadius * 0.2, moonRadius * 0.13, 0, TAU);
        ctx.fill();
      }

      for (let gust = 0; gust < 3; gust += 1) {
        const y = h * (0.29 + gust * 0.095);
        ctx.strokeStyle = `rgba(205,237,255,${0.12 - gust * 0.018})`;
        ctx.lineWidth = 2.2 - gust * 0.35;
        ctx.setLineDash([3, 12]);
        ctx.lineDashOffset = -time * (18 + gust * 8);
        ctx.beginPath();
        ctx.moveTo(-40, y + Math.sin(time * 0.22 + gust) * 16);
        ctx.bezierCurveTo(
          w * 0.24,
          y - h * 0.08,
          w * 0.43,
          y + h * 0.08,
          w * 0.64,
          y - h * 0.025,
        );
        ctx.bezierCurveTo(
          w * 0.77,
          y - h * 0.075,
          w * 0.9,
          y + h * 0.025,
          w + 40,
          y - h * 0.03,
        );
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const iceHalo = ctx.createRadialGradient(
        center.x,
        center.y,
        0,
        center.x,
        center.y,
        metrics.height * 0.68,
      );
      iceHalo.addColorStop(0, "rgba(206,244,255,0.11)");
      iceHalo.addColorStop(0.46, "rgba(110,190,255,0.065)");
      iceHalo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = iceHalo;
      ctx.fillRect(
        center.x - metrics.height * 0.72,
        center.y - metrics.height * 0.72,
        metrics.height * 1.44,
        metrics.height * 1.44,
      );
      ctx.restore();
      return;
    }

    // Memory mode: a warm, dotted photo orbit that only appears here.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(center.x, center.y + metrics.height * 0.02);
    ctx.rotate(-0.11);
    ctx.scale(1, 0.43);
    for (let ring = 0; ring < 3; ring += 1) {
      const radius = metrics.height * (0.34 + ring * 0.105);
      ctx.strokeStyle =
        ring === 1
          ? rgba(currentPalette.secondary, 0.18)
          : rgba(currentPalette.primary, 0.15);
      ctx.lineWidth = 1.2;
      ctx.setLineDash(ring === 1 ? [8, 6] : [2, 9]);
      ctx.lineDashOffset = time * (ring % 2 ? -12 : 9);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TAU);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawGroundGlow() {
    const { height, baseX, baseY } = treeScreenMetrics();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(baseX, baseY);
    ctx.scale(1, 0.27);
    const glow = ctx.createRadialGradient(
      0,
      0,
      0,
      0,
      0,
      Math.max(height * 0.72, 120),
    );
    glow.addColorStop(0, rgba(currentPalette.secondary, 0.19));
    glow.addColorStop(0.28, rgba(currentPalette.primary, 0.09));
    glow.addColorStop(0.62, rgba(currentPalette.secondary, 0.03));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(
      -height * 0.82,
      -height * 0.82,
      height * 1.64,
      height * 1.64,
    );
    ctx.restore();

    // A broken ring of snow light replaces the old hard concentric hoops.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(currentPalette.primary, 0.12);
    ctx.lineWidth = 1;
    ctx.setLineDash([1.5, 8]);
    ctx.beginPath();
    ctx.ellipse(
      baseX,
      baseY + height * 0.004,
      height * 0.43,
      height * 0.086,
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
      const ringFade = 1 - (point.ring || 0) * 0.46;
      const alpha = (0.1 + projected.depth * 0.45) * twinkle * ringFade;
      const color =
        point.tone > 0.72 ? currentPalette.secondary : currentPalette.ground;
      const size = point.size * (0.7 + projected.depth * 0.8);
      if (point.tone > 0.42) {
        ctx.fillStyle = rgba(color, alpha * 0.3);
        ctx.fillRect(
          projected.x - size * 1.4,
          projected.y - size * 1.4,
          size * 3.6,
          size * 3.6,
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
      // Thin out the additive bloom near the apex so the green boughs and
      // the star stay legible instead of turning into one white hotspot.
      const apexSoften =
        isBauble || point.y > 108 ? 1 : 0.56 + (point.y / 108) * 0.44;
      // Garlands carry the light; the inner fill dots stay dim so the green
      // boughs show through instead of washing out into a pale haze.
      const baseAlpha = isBauble
        ? 0.76
        : point.kind === "strand"
          ? 0.5 + point.tone * 0.4
          : 0.22 + point.tone * 0.3;
      const alpha = Math.min(
        1,
        (baseAlpha + risingWave * 0.26) *
          depthAlpha *
          twinkle *
          apexSoften *
          (1 + pulse + burst * 0.28) *
          (0.16 + assembly * 0.84),
      );
      const size =
        point.size *
        (0.68 + projected.depth * 0.8) *
        (isBauble ? 1.24 : 1.06 + risingWave * 0.22) *
        (1 + burst * 0.62 + scatter * 0.28);

      if (isBauble) {
        ctx.fillStyle = rgba(color, alpha * 0.08);
        ctx.beginPath();
        ctx.arc(renderX, renderY, size * 4.6, 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba(color, alpha * 0.21);
        ctx.beginPath();
        ctx.arc(renderX, renderY, size * 2.1, 0, TAU);
        ctx.fill();
      }

      if (isBauble || point.kind === "strand" || risingWave > 0.3 || point.tone > 0.88) {
        ctx.fillStyle = rgba(color, alpha * (isBauble ? 0.3 : 0.2));
        ctx.fillRect(
          renderX - size * 1.45,
          renderY - size * 1.45,
          size * 2.9,
          size * 2.9,
        );
      }
      ctx.fillStyle = rgba(color, alpha);
      const core = Math.max(0.7, size * 0.64);
      ctx.fillRect(renderX, renderY, core, core);

      if ((isBauble && point.glint) || risingWave > 0.82) {
        const ray = size * (3 + risingWave * 3.2);
        ctx.strokeStyle = rgba(color, alpha * 0.48);
        ctx.lineWidth = 0.65;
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
      const beadPositions = [];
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
        if (index % 8 === 3) {
          beadPositions.push({
            x,
            y,
            depth: projected.depth,
            phase: point.pulse,
          });
        }
      });
      ctx.strokeStyle = rgba(color, 0.034 * shimmer * visibility);
      ctx.lineWidth = 5.8;
      ctx.stroke();
      ctx.strokeStyle = rgba(color, 0.135 * shimmer * visibility);
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.strokeStyle = rgba(
        currentPalette.highlight,
        0.15 * shimmer * visibility,
      );
      ctx.lineWidth = 0.55;
      ctx.stroke();

      for (const bead of beadPositions) {
        const beadPulse =
          0.68 + Math.sin(time * 1.9 + bead.phase * 2.4) * 0.32;
        const beadAlpha =
          visibility * (0.17 + bead.depth * 0.38) * beadPulse;
        const beadColor =
          bead.phase > 0.55
            ? currentPalette.highlight
            : mixRgb(currentPalette.primary, currentPalette.highlight, 0.52);
        ctx.fillStyle = rgba(beadColor, beadAlpha * 0.22);
        ctx.fillRect(bead.x - 1.8, bead.y - 1.8, 3.6, 3.6);
        ctx.fillStyle = rgba(beadColor, beadAlpha);
        ctx.fillRect(bead.x - 0.45, bead.y - 0.45, 0.9, 0.9);
      }
      ctx.restore();
    });
  }

  function drawFlareStars(time, metrics) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const star of flareStars) {
      const projected = projectPoint(star.x, star.y, star.z, metrics);
      // Keep the big lens flares around the tree, not on top of its lights.
      if (isInsideTree(projected.x, projected.y)) continue;
      const pulse = 0.45 + Math.max(0, Math.sin(time * 1.5 + star.phase)) * 0.75;
      const color =
        star.tone === 0
          ? currentPalette.highlight
          : star.tone === 1
            ? currentPalette.secondary
            : currentPalette.primary;
      const radius =
        Math.min(5.6, star.size) *
        (0.58 + projected.depth * 0.62) *
        pulse;
      // A tighter halo with a bright core keeps these reading as crisp pixel
      // stars rather than soft smudges.
      const haloRadius = radius * 3.4;
      const halo = ctx.createRadialGradient(
        projected.x,
        projected.y,
        0,
        projected.x,
        projected.y,
        haloRadius,
      );
      halo.addColorStop(0, rgba(currentPalette.highlight, 0.82 * pulse));
      halo.addColorStop(0.16, rgba(color, 0.4 * pulse));
      halo.addColorStop(0.42, rgba(color, 0.07 * pulse));
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y, haloRadius, 0, TAU);
      ctx.fill();

      ctx.fillStyle = rgba(currentPalette.highlight, 0.9 * pulse);
      ctx.fillRect(
        Math.round(projected.x) - 1,
        Math.round(projected.y) - 1,
        2,
        2,
      );
      ctx.strokeStyle = rgba(currentPalette.highlight, 0.5 * pulse);
      ctx.lineWidth = 0.58;
      ctx.beginPath();
      ctx.moveTo(projected.x - radius * 2.6, projected.y);
      ctx.lineTo(projected.x + radius * 2.6, projected.y);
      ctx.moveTo(projected.x, projected.y - radius * 2.6);
      ctx.lineTo(projected.x, projected.y + radius * 2.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar(time, metrics) {
    const tip = projectPoint(0, TREE_H + 24, 0, metrics);
    const pulse = 0.95 + Math.sin(time * 2.1) * 0.11;
    const shimmer = Math.sin(time * 0.73 + 1.4);
    const radius = Math.max(12, metrics.height * 0.041) * pulse;
    const glowRadius = radius * 5.4;
    const glow = ctx.createRadialGradient(
      tip.x,
      tip.y,
      0,
      tip.x,
      tip.y,
      glowRadius,
    );
    glow.addColorStop(0, "rgba(255,252,224,0.96)");
    glow.addColorStop(0.09, "rgba(255,238,166,0.84)");
    glow.addColorStop(0.25, "rgba(255,193,92,0.32)");
    glow.addColorStop(0.52, "rgba(255,151,77,0.075)");
    glow.addColorStop(1, "rgba(0,0,0,0)");

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, glowRadius, 0, TAU);
    ctx.fill();

    ctx.translate(tip.x, tip.y);
    ctx.rotate(Math.sin(time * 0.4) * 0.06);

    ctx.strokeStyle = rgba(currentPalette.primary, 0.13);
    ctx.lineWidth = 0.7;
    ctx.setLineDash([1.5, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * (2.25 + shimmer * 0.08), 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);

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
    const starFill = ctx.createRadialGradient(0, -radius * 0.2, 0, 0, 0, radius);
    starFill.addColorStop(0, "rgba(255,255,242,1)");
    starFill.addColorStop(0.46, "rgba(255,239,166,0.98)");
    starFill.addColorStop(1, "rgba(255,191,99,0.88)");
    ctx.fillStyle = starFill;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(currentPalette.highlight, 0.66);
    ctx.stroke();

    ctx.fillStyle = rgba(currentPalette.highlight, 0.72 + Math.max(0, shimmer) * 0.22);
    ctx.fillRect(-glowRadius * 0.5, -0.65, glowRadius, 1.3);
    ctx.fillRect(-0.65, -glowRadius * 0.5, 1.3, glowRadius);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = rgba(currentPalette.primary, 0.28);
    ctx.fillRect(-glowRadius * 0.2, -0.45, glowRadius * 0.4, 0.9);
    ctx.fillRect(-0.45, -glowRadius * 0.2, 0.9, glowRadius * 0.4);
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

  function drawMemoryPlaceholders(time) {
    if (state.assemblyAmount < 0.48) return;
    const metrics = treeScreenMetrics();
    const slots = [
      [-255, 320, 36],
      [252, 312, -32],
      [-316, 175, -15],
      [310, 430, 24],
      [-164, 472, -78],
      [174, 486, 78],
    ];
    const limit = state.width < 720 ? 3 : 6;

    ctx.save();
    for (let index = 0; index < limit; index += 1) {
      const projected = projectPoint(slots[index][0], slots[index][1], slots[index][2], metrics);
      const width =
        58 * projected.scale * (0.82 + projected.depth * 0.32);
      const height = width * 1.25;
      const tilt =
        Math.sin(time * 0.36 + index * 1.17) * 0.045 +
        (index % 2 ? -1 : 1) * 0.055;
      const pulse = 0.72 + Math.sin(time * 1.3 + index * 1.8) * 0.18;

      ctx.save();
      ctx.translate(projected.x, projected.y);
      ctx.rotate(tilt);
      ctx.globalAlpha = (0.42 + projected.depth * 0.28) * pulse;

      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.95);
      glow.addColorStop(0, rgba(currentPalette.primary, 0.16));
      glow.addColorStop(0.5, rgba(currentPalette.secondary, 0.07));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-width, -height, width * 2, height * 2);

      ctx.fillStyle = "rgba(31, 17, 23, 0.86)";
      ctx.fillRect(-width / 2 - 3, -height / 2 - 3, width + 6, height + 6);
      ctx.fillStyle = "rgba(90, 39, 49, 0.82)";
      ctx.fillRect(-width / 2, -height / 2, width, height);
      const wash = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
      wash.addColorStop(0, rgba(currentPalette.primary, 0.24));
      wash.addColorStop(0.58, "rgba(255,255,255,0.02)");
      wash.addColorStop(1, rgba(currentPalette.secondary, 0.17));
      ctx.fillStyle = wash;
      ctx.fillRect(-width / 2 + 4, -height / 2 + 4, width - 8, height - 8);

      ctx.strokeStyle = rgba(currentPalette.highlight, 0.78);
      ctx.lineWidth = 1;
      ctx.strokeRect(-width / 2, -height / 2, width, height);
      ctx.strokeStyle = rgba(currentPalette.primary, 0.46);
      ctx.strokeRect(-width / 2 - 4, -height / 2 - 4, width + 8, height + 8);

      ctx.translate(0, -height * 0.04);
      ctx.strokeStyle = rgba(currentPalette.highlight, 0.76);
      ctx.fillStyle = rgba(currentPalette.highlight, 0.2);
      ctx.lineWidth = 1.1;
      if (index % 3 === 0) {
        ctx.beginPath();
        for (let point = 0; point < 10; point += 1) {
          const angle = -Math.PI / 2 + (point * Math.PI) / 5;
          const radius = point % 2 ? width * 0.09 : width * 0.21;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          if (point === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (index % 3 === 1) {
        ctx.beginPath();
        ctx.moveTo(0, width * 0.16);
        ctx.bezierCurveTo(-width * 0.34, -width * 0.02, -width * 0.17, -width * 0.28, 0, -width * 0.09);
        ctx.bezierCurveTo(width * 0.17, -width * 0.28, width * 0.34, -width * 0.02, 0, width * 0.16);
        ctx.fill();
        ctx.stroke();
      } else {
        for (let arm = 0; arm < 3; arm += 1) {
          const angle = (arm * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(-Math.cos(angle) * width * 0.18, -Math.sin(angle) * width * 0.18);
          ctx.lineTo(Math.cos(angle) * width * 0.18, Math.sin(angle) * width * 0.18);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPhotoFrames(time) {
    if (!state.photos.length) {
      if (state.mode === 3) drawMemoryPlaceholders(time);
      return;
    }
    if (state.assemblyAmount < 0.48) return;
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
    if (!burstOriginalPhoto || burstOriginalPhoto.hidden) {
      drawBurstHeroPhoto(metrics);
    }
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

  function hideBurstOriginalPhoto() {
    if (!burstOriginalPhoto) return;
    window.clearTimeout(burstPhotoTimer);
    burstOriginalPhoto.classList.remove("is-visible");
    burstOriginalPhoto.hidden = true;
    if (burstOriginalImage) burstOriginalImage.removeAttribute("src");
  }

  function resetBurstPhotoSequence() {
    state.burstPhotoIndex = -1;
    state.burstPhotoSequenceStarted = false;
  }

  function advanceBurstPhoto() {
    if (!state.photos.length) return null;
    if (!state.burstPhotoSequenceStarted) {
      const selectedIndex = state.photos.findIndex(
        (photo) => photo.id === state.activePhotoId,
      );
      state.burstPhotoIndex = selectedIndex >= 0 ? selectedIndex : 0;
      state.burstPhotoSequenceStarted = true;
    } else {
      state.burstPhotoIndex =
        (state.burstPhotoIndex + 1 + state.photos.length) % state.photos.length;
    }

    const record = state.photos[state.burstPhotoIndex];
    state.activePhotoId = record.id;
    updatePhotoIdentity();
    renderAlbum();
    return record;
  }

  function showBurstOriginalPhoto(metrics) {
    if (!burstOriginalPhoto || !burstOriginalImage) return;
    const record = activePhotoRecord();
    window.clearTimeout(burstPhotoTimer);
    burstOriginalPhoto.classList.remove("is-visible");
    if (!record) {
      burstOriginalPhoto.hidden = true;
      burstOriginalImage.removeAttribute("src");
      return;
    }

    // The scene canvas is intentionally pixel-sized. The burst photo is
    // therefore shown as a DOM <img> using the untouched local Blob URL so
    // the imported image keeps its original dimensions and sharpness.
    burstOriginalImage.src = record.url;
    burstOriginalImage.alt = record.name || "原图照片";
    const center = projectPoint(0, TREE_H * 0.52, 0, metrics);
    burstOriginalPhoto.style.setProperty("--burst-photo-x", `${center.x}px`);
    burstOriginalPhoto.style.setProperty("--burst-photo-y", `${center.y}px`);
    burstOriginalPhoto.hidden = false;
    void burstOriginalPhoto.offsetWidth;
    burstOriginalPhoto.classList.add("is-visible");
    burstPhotoTimer = window.setTimeout(() => {
      burstOriginalPhoto.classList.remove("is-visible");
      burstPhotoTimer = window.setTimeout(() => {
        burstOriginalPhoto.hidden = true;
      }, 420);
    }, 3860);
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
    advanceBurstPhoto();
    showBurstOriginalPhoto(metrics);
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
    hideBurstOriginalPhoto();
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
    const patterns = reducedMotion
      ? [{ count: 14, speed: 74, color: 0 }]
      : [
          { count: state.width < 720 ? 28 : 44, speed: 74, color: 0 },
          { count: state.width < 720 ? 34 : 56, speed: 138, color: 1 },
          { count: state.width < 720 ? 26 : 46, speed: 206, color: 2 },
          { count: 22, speed: 96, color: 1, jitter: true },
        ];

    patterns.forEach((pattern, ringIndex) => {
      const phase = ringIndex * 0.43 + Math.random() * 0.18;
      for (let i = 0; i < pattern.count; i += 1) {
        const angle = (i / pattern.count) * TAU + phase;
        const speed =
          pattern.speed *
          (pattern.jitter
            ? 0.72 + Math.random() * 0.55
            : 0.9 + Math.random() * 0.22);
        fireworkParticles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 0.95 + Math.random() * 1.28,
          size:
            (ringIndex === 0 ? 1.45 : ringIndex === 2 ? 0.82 : 1.08) +
            Math.random() * 1.3,
          color: colors[(pattern.color + (i % 7 === 0 ? 2 : 0)) % colors.length],
        });
      }
    });

    const ringCount = reducedMotion ? 1 : 3;
    for (let ring = 0; ring < ringCount; ring += 1) {
      fireworkRings.push({
        x,
        y,
        age: 0,
        life: 1.42 + ring * 0.22,
        size: 52 + ring * 34,
        color: colors[ring % colors.length],
        rays: ring === 1 ? 12 : 0,
        rotation: Math.random() * TAU,
      });
    }
  }

  function updateAndDrawParticles(delta) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    fireworkRings = fireworkRings.filter((ring) => {
      ring.age += delta;
      if (ring.age >= ring.life) return false;
      const progress = ring.age / ring.life;
      const radius = ring.size * (0.2 + Math.pow(progress, 0.58) * 1.25);
      const alpha = Math.pow(1 - progress, 1.65);
      ctx.strokeStyle = rgba(ring.color, alpha * 0.18);
      ctx.lineWidth = 7 * alpha + 0.8;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgba(ring.color, alpha * 0.86);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, TAU);
      ctx.stroke();
      if (ring.rays && progress < 0.72) {
        ctx.save();
        ctx.translate(ring.x, ring.y);
        ctx.rotate(ring.rotation + progress * 0.18);
        ctx.strokeStyle = rgba(ring.color, alpha * 0.54);
        ctx.lineWidth = Math.max(0.75, 1.6 - progress);
        ctx.beginPath();
        for (let ray = 0; ray < ring.rays; ray += 1) {
          const angle = (ray / ring.rays) * TAU;
          ctx.moveTo(
            Math.cos(angle) * radius * 0.28,
            Math.sin(angle) * radius * 0.28,
          );
          ctx.lineTo(
            Math.cos(angle) * radius * (0.82 + (ray % 2) * 0.16),
            Math.sin(angle) * radius * (0.82 + (ray % 2) * 0.16),
          );
        }
        ctx.stroke();
        ctx.restore();
      }
      return true;
    });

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
      particle.previousX = particle.x;
      particle.previousY = particle.y;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 42 * delta;
      particle.vx *= 0.984;
      particle.vy *= 0.984;
      const lifeProgress = particle.age / particle.life;
      const alpha = Math.pow(1 - lifeProgress, 1.45);
      ctx.strokeStyle = rgba(particle.color, alpha * 0.72);
      ctx.lineWidth = Math.max(0.55, particle.size * 0.72);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(
        particle.x - particle.vx * 0.042,
        particle.y - particle.vy * 0.042,
      );
      ctx.lineTo(particle.x, particle.y);
      ctx.stroke();
      ctx.fillStyle = rgba(currentPalette.highlight, alpha * 0.9);
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha * 0.82, 0, TAU);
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
        state.width * (0.6 + Math.random() * 0.17),
        state.height * (0.08 + Math.random() * 0.19),
      );
      if (state.width >= 720 && Math.random() > 0.42) {
        triggerFireworkAt(
          state.width * (0.46 + Math.random() * 0.12),
          state.height * (0.07 + Math.random() * 0.15),
        );
      }
      state.autoFireworkAt = time + 0.82 + Math.random() * 0.92;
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
    drawModeSignature(time);
    drawEvergreenTree(time);
    drawGroundGlow();
    drawGround(time);
    drawOrnaments(time);
    drawRibbons(time, treeScreenMetrics());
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

  function normalizeRecipient(value) {
    return String(value || "")
      .replace(/[\u0000-\u001f]/g, "")
      .trim()
      .slice(0, 20);
  }

  function recipientFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (!params.has("to")) return null;
      return normalizeRecipient(params.get("to")) || DEFAULT_RECIPIENT;
    } catch {
      return null;
    }
  }

  function setName(value, persist = true) {
    const sanitized = normalizeRecipient(value);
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
        resetBurstPhotoSequence();
        if (state.activePhotoId === photo.id) {
          state.activePhotoId = state.photos[0]?.id || null;
        }
        updatePhotoIdentity();
        renderAlbum();
        showToast("照片已从本机相册移除");
      });
      item.append(remove);

      const activate = () => {
        resetBurstPhotoSequence();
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
    const firstNewIndex = state.photos.length;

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

    if (valid.length) {
      resetBurstPhotoSequence();
      state.activePhotoId =
        state.photos[firstNewIndex]?.id || state.photos[0]?.id || null;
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
    const records = (await readStoredPhotos()).sort(
      (a, b) => (a.createdAt || 0) - (b.createdAt || 0),
    );
    for (const record of records.slice(0, MAX_PHOTOS)) {
      try {
        const url = URL.createObjectURL(record.blob);
        const image = await loadImageFromUrl(url);
        state.photos.push({ ...record, url, image });
      } catch {
        // Skip records that the browser can no longer decode.
      }
    }
    resetBurstPhotoSequence();
    state.activePhotoId = state.photos[0]?.id || null;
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
    window.clearTimeout(bookTimer);
    bookBusy = false;
    bookPage = 0;
    storybookOverlay.classList.remove(
      "is-open",
      "is-reading",
      "is-turning",
      "is-leaving",
    );
    for (const leaf of bookLeaves) {
      leaf.classList.remove("is-turned", "is-turning", "is-settled");
    }
    storybookOverlay.hidden = false;
    document.body.classList.remove("book-opened");
    bookCoverButton.disabled = false;
    updateBookProgress();
    requestAnimationFrame(() => bookCoverButton.focus({ preventScroll: true }));
  }

  // The book is read one spread at a time: the cover opens onto the first
  // letter page, every tap turns one leaf, and only the last page leads into
  // the snow scene.
  function openBookCover() {
    if (storybookOverlay.classList.contains("is-open")) return;
    storybookOverlay.classList.add("is-open");
    bookCoverButton.disabled = true;
    bookBusy = true;
    window.setTimeout(() => {
      bookBusy = false;
      storybookOverlay.classList.add("is-reading");
      storybookOverlay.focus({ preventScroll: true });
    }, BOOK_COVER_MS);
  }

  function turnBookPage() {
    if (bookBusy || !storybookOverlay.classList.contains("is-reading")) return;
    if (bookPage >= bookLeaves.length) {
      enterSnowNight();
      return;
    }
    bookBusy = true;
    const leaf = bookLeaves[bookPage];
    leaf.classList.add("is-turning", "is-turned");
    storybookOverlay.classList.add("is-turning");
    bookPage += 1;
    updateBookProgress();
    window.clearTimeout(bookTimer);
    bookTimer = window.setTimeout(() => {
      leaf.classList.remove("is-turning");
      storybookOverlay.classList.remove("is-turning");
      bookTimer = window.setTimeout(() => {
        leaf.classList.add("is-settled");
        bookBusy = false;
      }, 48);
    }, BOOK_TURN_MS);
  }

  function enterSnowNight() {
    if (storybookOverlay.classList.contains("is-leaving")) return;
    storybookOverlay.classList.add("is-leaving");
    window.clearTimeout(bookTimer);
    bookTimer = window.setTimeout(() => {
      storybookOverlay.hidden = true;
      storybookOverlay.classList.remove(
        "is-leaving",
        "is-open",
        "is-reading",
        "is-turning",
      );
      document.body.classList.add("book-opened");
      bookAgainButton.focus({ preventScroll: true });
      if (!state.hasEntered) {
        state.hasEntered = true;
        window.setTimeout(() => {
          showToast("点击树冠让星光爆开 · 拖动可以旋转");
        }, 600);
      }
    }, BOOK_LEAVE_MS);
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
    if (!nameInput.value.trim()) setName(DEFAULT_RECIPIENT);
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
  if (burstOriginalPhoto) {
    burstOriginalPhoto.addEventListener("click", (event) => {
      event.stopPropagation();
      triggerTreeBurst();
    });
    burstOriginalPhoto.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      triggerTreeBurst();
    });
  }
  spotlightPrev.addEventListener("click", () => stepPhotoSpotlight(-1));
  spotlightNext.addEventListener("click", () => stepPhotoSpotlight(1));
  spotlightBackdrop.addEventListener("click", closePhotoSpotlight);
  bookCoverButton.addEventListener("click", openBookCover);
  bookAgainButton.addEventListener("click", openStorybook);
  storybookOverlay.addEventListener("click", (event) => {
    if (event.target.closest("#bookCoverButton")) return;
    if (event.target.closest(".book-skip")) {
      enterSnowNight();
      return;
    }
    if (storybookOverlay.classList.contains("is-open")) turnBookPage();
  });
  storybookOverlay.addEventListener("keydown", (event) => {
    if (
      event.key === "Enter" ||
      event.key === " " ||
      event.key === "ArrowRight" ||
      event.key === "PageDown"
    ) {
      if (event.target.closest(".book-skip")) return;
      event.preventDefault();
      if (storybookOverlay.classList.contains("is-open")) turnBookPage();
    }
  });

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

  const requestedRecipient = recipientFromUrl();
  if (requestedRecipient !== null) {
    setName(requestedRecipient, false);
  } else {
    try {
      const savedName = localStorage.getItem("aurora-noel-name");
      setName(savedName !== null ? savedName : DEFAULT_RECIPIENT, false);
    } catch {
      setName(DEFAULT_RECIPIENT, false);
    }
  }

  updateDate();
  setMode(2, { silent: true });
  resize();
  setMode(2, { silent: true });
  restoreStoredPhotos();
  requestAnimationFrame(animate);
})();
