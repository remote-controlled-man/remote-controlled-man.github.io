import {
  glassApertures,
  type Aperture,
  type GlassRow,
} from './arcade-window-apertures';

// Pixel coordinates in the generated 1560 × 780 harbor plate.
const sceneWidth = 1560;
const sceneHeight = 780;
const toPercent = (px: number, size: number) =>
  `${((px / size) * 100).toFixed(3)}%`;

type Boat = {
  id: string;
  sprite: string | null;
  heading: 'left' | 'right';
  sailSeconds: number;
  startSecond: number;
  width: number;
  height: number;
  waterline: number;
  cabin: {
    offset: number;
    halfWidth: number;
    rows: readonly GlassRow[];
    glow: number;
  };
};

// Share a loop so boats keep their spacing. The opening tug and ferry cross
// in opposite directions on separate waterlines where the panes are visible.
const cycleSeconds = 110;
const offscreenLeft = 24;
const offscreenRight = 110;

// Waterlines are ordered by distance so nearer hulls paint in front.
// The sprite and its cabin offset are authored facing right.
const boats: readonly Boat[] = [
  {
    id: 'tug',
    sprite: '/arcade-harbor-tug.webp',
    heading: 'left',
    sailSeconds: 36,
    startSecond: -20,
    width: 64,
    height: 19.2,
    waterline: 338,
    cabin: { offset: -20, halfWidth: 8, rows: [327, 329, 331], glow: 0.13 },
  },
  {
    id: 'launch',
    sprite: '/arcade-harbor-launch.webp',
    heading: 'right',
    sailSeconds: 40,
    startSecond: 12,
    width: 68,
    height: 22.75,
    waterline: 350,
    cabin: { offset: 2, halfWidth: 10, rows: [337, 339, 341], glow: 0.19 },
  },
  {
    id: 'coaster',
    sprite: '/arcade-harbor-coaster.webp',
    heading: 'right',
    sailSeconds: 56,
    startSecond: -7,
    width: 108,
    height: 24.5,
    waterline: 363,
    cabin: { offset: -37, halfWidth: 10, rows: [346, 349, 352], glow: 0.29 },
  },
  {
    id: 'junk',
    sprite: '/arcade-harbor-junk.webp',
    heading: 'left',
    sailSeconds: 42,
    startSecond: 43,
    width: 96,
    height: 38.77,
    waterline: 376,
    cabin: { offset: -32, halfWidth: 9, rows: [353, 358, 365], glow: 0.17 },
  },
  {
    id: 'ferry',
    sprite: null,
    heading: 'right',
    sailSeconds: 61,
    startSecond: -19,
    width: 152,
    height: 45.125,
    waterline: 393,
    cabin: { offset: 0, halfWidth: 64, rows: [367, 373, 379], glow: 0.9 },
  },
];

function glowCurve(
  from: number,
  to: number,
  { offset, halfWidth: half, rows }: Boat['cabin'],
  sailSeconds: number,
) {
  const start = (sceneWidth * from) / 100 + offset;
  const travel = (sceneWidth * (to - from)) / 100;
  const openings = rows.flatMap<Aperture>((row) => glassApertures[row]);
  const phases = new Set([0, 1]);
  // The visible width changes slope whenever either end of the cabin
  // crosses an edge of the glass. A linear easing can represent those points.
  for (const [left, right] of openings) {
    for (const center of [
      left - half,
      left + half,
      right - half,
      right + half,
    ]) {
      const phase = (center - start) / travel;
      if (phase > 0 && phase < 1) phases.add(phase);
    }
  }
  const stops = [...phases]
    .sort((a, b) => a - b)
    .map((phase) => {
      const center = start + phase * travel;
      const visible = openings.reduce(
        (width, [left, right]) =>
          width +
          Math.max(
            0,
            Math.min(right, center + half) - Math.max(left, center - half),
          ),
        0,
      );
      const transmission = Math.min(1, visible / (2 * half * rows.length));
      // Square visibility so a partly blocked cabin casts much less light.
      return `${(transmission ** 2).toFixed(4)} ${toPercent(phase * sailSeconds, cycleSeconds)}`;
    });
  return `linear(${stops.join(', ')}, 0 100%)`;
}

export const harborBoats = boats.map((boat) => {
  const goesRight = boat.heading === 'right';
  const direction = goesRight ? 1 : -1;
  const from = goesRight ? offscreenLeft : offscreenRight;
  const to = goesRight ? offscreenRight : offscreenLeft;
  const speed = Math.abs(to - from) / boat.sailSeconds;
  const cabin = { ...boat.cabin, offset: boat.cabin.offset * direction };
  const crossingPercent = (fraction: number) =>
    toPercent(boat.sailSeconds * fraction, cycleSeconds);
  const endOfCrossing = crossingPercent(1);
  return {
    id: boat.id,
    sprite: boat.sprite,
    style: {
      '--arcade-ferry-from': `${from}%`,
      '--arcade-ferry-to': `${to}%`,
      '--arcade-ferry-duration': `${cycleSeconds}s`,
      '--arcade-ferry-delay': `${boat.startSecond}s`,
      '--arcade-ferry-course': `linear(0 0%, 1 ${endOfCrossing}, 1 100%)`,
      '--arcade-boat-heading': direction,
      '--arcade-ferry-width': toPercent(boat.width, sceneWidth),
      '--arcade-ferry-height': toPercent(boat.height, sceneHeight),
      '--arcade-ferry-waterline': toPercent(boat.waterline, sceneHeight),
      '--arcade-ferry-cabin-offset': toPercent(cabin.offset, sceneWidth),
      '--arcade-ferry-glow': boat.cabin.glow,
      '--arcade-ferry-glow-curve': glowCurve(from, to, cabin, boat.sailSeconds),
      '--arcade-wake-anchor': goesRight ? '-100%' : '0%',
      '--arcade-wake-offset': toPercent(
        -direction * boat.width * 0.44,
        sceneWidth,
      ),
      '--arcade-wake-length': toPercent(
        boat.width * (0.5 + speed * 0.34),
        sceneWidth,
      ),
      '--arcade-wake-curve': `linear(0 0%, 1 ${crossingPercent(0.08)}, 1 ${crossingPercent(0.9)}, 0 ${endOfCrossing}, 0 100%)`,
      '--arcade-wake-period': `${(3 / speed).toFixed(2)}s`,
    },
  };
});
