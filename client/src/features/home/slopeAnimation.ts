type TrackPoint = {
  x: number;
  y: number;
  // Unit vector pointing to the side of the track
  nx: number;
  ny: number;
  width: number;
  time: number;
  starts: boolean;
  // Lumps of broken snow: each has a shaded and a sunlit side
  lumps: { x: number; y: number; size: number }[];
};

type Powder = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
};

const TRACK_LIFE = 16000;
const POINTER_IDLE = 2200;
const MAX_POINTS = 700;
const LUMPS_PER_POINT = 7;

// Where the snow meets the sky in slope.webp, as fractions of the photo
const RIDGE = [
  [0, 0.36],
  [0.13, 0.375],
  [0.25, 0.37],
  [0.42, 0.4],
  [0.57, 0.39],
  [0.67, 0.385],
  [0.85, 0.33],
  [1, 0.28],
];

const clamp = (n: number, min: number, max: number) =>
  Math.min(Math.max(n, min), max);

function ridgeAt(u: number) {
  for (let i = 1; i < RIDGE.length; i++) {
    const [x1, y1] = RIDGE[i];
    const [x0, y0] = RIDGE[i - 1];
    if (u <= x1) return y0 + ((y1 - y0) * (u - x0)) / (x1 - x0);
  }
  return RIDGE[RIDGE.length - 1][1];
}

/**
 * Runs the hero: a snowboard chases the pointer (or rides by itself) and carves
 * tracks that slowly fill back in. Returns a function that stops it.
 */
export function startSlope(
  section: HTMLElement,
  photo: HTMLImageElement,
  trackCanvas: HTMLCanvasElement,
  riderCanvas: HTMLCanvasElement,
) {
  const tracks = trackCanvas.getContext("2d")!;
  const rider = riderCanvas.getContext("2d")!;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  let width = 0;
  let height = 0;
  let shown = { x: 0, y: 0, w: 1, h: 1 };
  let points: TrackPoint[] = [];
  let powder: Powder[] = [];
  let frame = 0;
  let last = 0;
  let run = 0;
  let pointerAt = -Infinity;
  let newRun = true;
  const pointer = { x: 0, y: 0 };
  const board = { x: 0, y: 0, vx: 0, vy: 0, angle: Math.PI / 2 };

  const ridge = (x: number) =>
    shown.y + ridgeAt(clamp((x - shown.x) / shown.w, 0, 1)) * shown.h;

  // 0 at the far ridge, 1 at the viewer's feet
  const depth = (x: number, y: number) => {
    const top = ridge(x);
    return clamp((y - top) / (height - top), 0, 1);
  };

  const resize = () => {
    width = section.clientWidth;
    height = section.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, 2);
    for (const canvas of [trackCanvas, riderCanvas]) {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.getContext("2d")!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    // Same placement as object-fit: cover with object-position: 50% 100%
    const photoWidth = photo.naturalWidth || 1920;
    const photoHeight = photo.naturalHeight || 1069;
    const scale = Math.max(
      width / photoWidth,
      photo.offsetHeight / photoHeight,
    );
    const w = photoWidth * scale;
    const h = photoHeight * scale;
    shown = { x: (width - w) / 2, y: height - h, w, h };
    points = [];
    startRun();
    if (reduceMotion) drawStill();
  };

  // The line the board rides when nobody is steering
  const autoLine = (progress: number) => {
    const x =
      width * 0.6 +
      Math.sin(progress * 11) * width * 0.2 * (0.25 + progress * 0.9);
    const top = ridge(x);
    return { x, y: top + 6 + (height + 60 - top) * progress ** 1.35 };
  };

  const startRun = () => {
    run = 0;
    Object.assign(board, autoLine(0), { vx: 0, vy: 0 });
    newRun = true;
  };

  const addPoint = (time: number) => {
    const previous = points[points.length - 1];
    if (previous && !newRun) {
      const gap = Math.hypot(board.x - previous.x, board.y - previous.y);
      if (gap < 5) return;
    }
    const size = 0.18 + depth(board.x, board.y) * 1.1;
    const nx = -Math.sin(board.angle);
    const ny = Math.cos(board.angle);
    points.push({
      x: board.x,
      y: board.y,
      nx,
      ny,
      width: (11 + Math.random() * 5) * size,
      time,
      starts: newRun,
      lumps: Array.from({ length: LUMPS_PER_POINT }, () => {
        // Dense along the edges, thinning out further away
        const side =
          (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() ** 2 * 20) * size;
        const along = (Math.random() - 0.5) * 8;
        return {
          x: board.x + nx * side - ny * along,
          y: board.y + ny * side + nx * along,
          size: (0.8 + Math.random() ** 2 * 3.6) * size,
        };
      }),
    });
    newRun = false;
    if (points.length > MAX_POINTS) points.shift();
  };

  // Multiplied onto the photo, so white leaves the snow untouched
  const shade = (strength: number) =>
    `rgb(${255 - 108 * strength},${255 - 92 * strength},${255 - 68 * strength})`;

  const drawTracks = (time: number) => {
    tracks.clearRect(0, 0, width, height);
    tracks.lineCap = "round";
    const strengthOf = (p: TrackPoint) =>
      clamp((TRACK_LIFE - (time - p.time)) / (TRACK_LIFE * 0.6), 0, 1);

    const stroke = (offset: number, widthScale: number, darkness: number) => {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (b.starts) continue;
        tracks.strokeStyle = shade(strengthOf(b) * darkness);
        tracks.lineWidth = b.width * widthScale;
        tracks.beginPath();
        tracks.moveTo(
          a.x + a.nx * a.width * offset,
          a.y + a.ny * a.width * offset,
        );
        tracks.lineTo(
          b.x + b.nx * b.width * offset,
          b.y + b.ny * b.width * offset,
        );
        tracks.stroke();
      }
    };

    // The pressed snow, then the shadow along its edge
    stroke(0, 1.1, 0.2);
    stroke(-0.38, 0.3, 0.75);

    for (const p of points) {
      tracks.fillStyle = shade(strengthOf(p) * 0.7);
      for (const { x, y, size } of p.lumps) tracks.fillRect(x, y, size, size);
    }
    return strengthOf;
  };

  // White can't show on the multiplied layer, so it goes on the one above
  const drawSunlitSnow = (strengthOf: (p: TrackPoint) => number) => {
    for (const p of points) {
      rider.fillStyle = `rgba(250,252,255,${strengthOf(p) * 0.85})`;
      for (const { x, y, size } of p.lumps) {
        const offset = size * 0.45;
        rider.fillRect(x - offset, y - offset, size * 0.8, size * 0.8);
      }
    }
  };

  const draw = (time: number) => {
    rider.clearRect(0, 0, width, height);
    drawSunlitSnow(drawTracks(time));

    for (const p of powder) {
      rider.fillStyle = `rgba(255,255,255,${p.life * 0.9})`;
      rider.beginPath();
      rider.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      rider.fill();
    }

    const size = 0.3 + depth(board.x, board.y) * 1.15;
    rider.save();
    rider.translate(board.x, board.y);
    rider.rotate(board.angle);
    rider.scale(size, size);
    rider.shadowColor = "rgba(10,30,70,.55)";
    rider.shadowBlur = 10 * size;
    rider.shadowOffsetX = 5 * size;
    rider.shadowOffsetY = 8 * size;
    rider.fillStyle = "#ffcf1a";
    rider.beginPath();
    rider.roundRect(-34, -8, 68, 16, 8);
    rider.fill();
    rider.shadowColor = "transparent";
    rider.fillStyle = "#071631";
    for (const x of [-18, 8]) {
      rider.beginPath();
      rider.roundRect(x, -7, 10, 14, 3);
      rider.fill();
    }
    rider.restore();
  };

  const step = (time: number, delta: number) => {
    const steering = time - pointerAt < POINTER_IDLE;
    let target = pointer;

    if (!steering) {
      run += (delta * 16.7) / 9000;
      if (run > 1) startRun();
      target = autoLine(run);
    }

    const pull = steering ? 0.016 : 0.03;
    const drag = (steering ? 0.86 : 0.8) ** delta;
    board.vx = (board.vx + (target.x - board.x) * pull * delta) * drag;
    board.vy = (board.vy + (target.y - board.y) * pull * delta) * drag;
    board.x += board.vx * delta;
    board.y += board.vy * delta;
    // Stay on the snow
    board.y = Math.max(board.y, ridge(board.x) + 4);

    const speed = Math.hypot(board.vx, board.vy);
    if (speed > 0.4) {
      const heading = Math.atan2(board.vy, board.vx);
      const turn = Math.atan2(
        Math.sin(heading - board.angle),
        Math.cos(heading - board.angle),
      );
      board.angle += turn * Math.min(0.22 * delta, 1);
      addPoint(time);

      const size = 0.25 + depth(board.x, board.y);
      const spray = Math.min((speed + Math.abs(turn) * 14) * 0.22, 5);
      const side = turn > 0 ? -1 : 1;
      for (let i = 0; i < spray; i++) {
        const kick = (0.6 + Math.random() * 2.2) * size * side;
        powder.push({
          x: board.x - Math.cos(board.angle) * 20 * size,
          y: board.y - Math.sin(board.angle) * 20 * size,
          vx: -Math.sin(board.angle) * kick + (Math.random() - 0.5),
          vy: Math.cos(board.angle) * kick * 0.6 - Math.random() * 2 * size,
          r: (0.8 + Math.random() * 2.6) * size,
          life: 1,
        });
      }
    }

    for (const p of powder) {
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vy += 0.07 * delta;
      p.life -= 0.026 * delta;
    }
    powder = powder.filter((p) => p.life > 0);
    points = points.filter((p) => time - p.time < TRACK_LIFE);
  };

  // With reduced motion: one finished line, no movement
  const drawStill = () => {
    const now = performance.now();
    for (let progress = 0.004; progress < 0.72; progress += 0.004) {
      const next = autoLine(progress);
      board.angle = Math.atan2(next.y - board.y, next.x - board.x);
      Object.assign(board, next);
      addPoint(now);
    }
    draw(now);
  };

  const loop = (time: number) => {
    // Capped so a background tab doesn't cause one huge jump
    const delta = clamp((time - last) / 16.7, 0, 3);
    last = time;
    step(time, delta);
    draw(time);
    frame = requestAnimationFrame(loop);
  };

  const onPointerMove = (event: PointerEvent) => {
    const box = section.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    // Only steer while the pointer is on the snow, so the text stays calm
    if (y < ridge(x) - 30) return;
    pointer.x = x;
    pointer.y = Math.max(y, ridge(x) + 6);
    pointerAt = performance.now();
    // Riding alone continues from here
    run = depth(pointer.x, pointer.y) ** (1 / 1.35);
  };

  const sizeObserver = new ResizeObserver(resize);
  const viewObserver = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  });

  resize();
  sizeObserver.observe(section);
  photo.addEventListener("load", resize);
  if (!reduceMotion) {
    viewObserver.observe(section);
    section.addEventListener("pointermove", onPointerMove);
  }

  return () => {
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    viewObserver.disconnect();
    photo.removeEventListener("load", resize);
    section.removeEventListener("pointermove", onPointerMove);
  };
}
