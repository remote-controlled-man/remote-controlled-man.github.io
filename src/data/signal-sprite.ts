import { classicArt, classicColors } from './classic-arcade-art.ts';
import type { Outfit } from './wardrobe';

export const spriteSheet = {
  width: 164,
  height: 104,
  figure: { width: 96, height: 140 },
  body: { x: 0, y: 0, width: 43, height: 104 },
  head: { x: 45, y: 0, width: 35, height: 35 },
  upperArm: { x: 82, y: 0, width: 18, height: 27 },
  forearm: { x: 103, y: 0, width: 22, height: 33 },
  radioArm: { x: 128, y: 0, width: 36, height: 33 },
} as const;

type Palette = readonly [string, string, string, string];
type Point = readonly [number, number];
const ink = '#171e26';

const skins: Record<string, Palette> = {
  original: ['#a15c4e', '#cf794f', '#fcb47b', '#ffbf8a'],
  peach: ['#885455', '#b77d68', '#e4aa90', '#f5c6a6'],
  bronze: ['#674036', '#925e43', '#ba845b', '#d6a376'],
  deep: ['#4b3130', '#75493c', '#9b654d', '#bc8162'],
};

const tops: Record<string, Palette> = {
  mint: ['#233040', '#384f58', '#5b7880', '#80ab91'],
  cream: ['#4b4540', '#938471', '#c7b89d', '#e1d2b6'],
  varsity: ['#3e3038', '#6a4144', '#a26358', '#bd8773'],
  runner: ['#283b46', '#395a65', '#62818a', '#8aa0a1'],
  violet: ['#3c3548', '#66546b', '#8b7188', '#b09ba7'],
  hoodie: ['#2e383f', '#4b5b61', '#6b8083', '#93a19c'],
  workcoat: ['#39392d', '#5d5c43', '#827d58', '#a9a477'],
  vest: ['#372d29', '#695445', '#98806a', '#bdab90'],
  rugby: ['#2b3632', '#4b6352', '#77937d', '#d5c195'],
};

const bottoms: Record<string, Palette> = {
  shorts: ['#30313a', '#494b51', '#67676a', '#7e7e78'],
  cargo: ['#383a32', '#585c46', '#767b60', '#9b9a77'],
  denim: ['#292f3d', '#3a4c61', '#577186', '#789098'],
  track: ['#293536', '#414f50', '#65777a', '#87948e'],
  cropped: ['#3b3a33', '#65604e', '#867c63', '#a99a7e'],
  wide: ['#363139', '#55505b', '#766e7b', '#938894'],
  jogger: ['#30383b', '#414b4e', '#617072', '#80908d'],
};

const shoes: Record<string, Palette> = {
  white: ['#444141', '#8c877c', '#d5c8ad', '#f1e2c6'],
  gum: ['#4b3b33', '#817563', '#d2c2a3', '#b68a5d'],
  coral: ['#523636', '#8b5048', '#c28270', '#e1c1a2'],
  midnight: ['#2c323a', '#43515e', '#677f88', '#d2c1a4'],
};

export const longSleeveTops = new Set([
  'runner',
  'hoodie',
  'workcoat',
  'rugby',
]);

function pixels() {
  const { width, height } = spriteSheet;
  const data = new Uint8ClampedArray(width * height * 4);
  const rgb = (color: string) => {
    const n = Number.parseInt(color.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  function region(box: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) {
    function rect(color: string, x: number, y: number, w: number, h: number) {
      const [r, g, b] = rgb(color);
      for (let row = Math.max(0, y); row < Math.min(box.height, y + h); row++) {
        for (
          let col = Math.max(0, x);
          col < Math.min(box.width, x + w);
          col++
        ) {
          const index = ((box.y + row) * width + box.x + col) * 4;
          data[index] = r;
          data[index + 1] = g;
          data[index + 2] = b;
          data[index + 3] = 255;
        }
      }
    }

    function path(color: string, points: readonly Point[]) {
      const top = Math.min(...points.map((point) => point[1]));
      const bottom = Math.max(...points.map((point) => point[1]));
      for (let y = top; y < bottom; y++) {
        const edges: number[] = [];
        const scan = y + 0.5;
        for (let i = 0; i < points.length; i++) {
          const [x1, y1] = points[i];
          const [x2, y2] = points[(i + 1) % points.length];
          if ((scan >= y1 && scan < y2) || (scan >= y2 && scan < y1))
            edges.push(x1 + ((scan - y1) * (x2 - x1)) / (y2 - y1));
        }
        edges.sort((a, b) => a - b);
        for (let i = 0; i + 1 < edges.length; i += 2) {
          const start = Math.ceil(edges[i] - 0.5);
          const end = Math.ceil(edges[i + 1] - 0.5);
          rect(color, start, y, end - start, 1);
        }
      }
    }

    return { rect, path };
  }

  return { data, region };
}

type Brush = ReturnType<ReturnType<typeof pixels>['region']>;

type Art = keyof typeof classicArt;
type Color = keyof typeof classicColors;
type Paint = (color: Color, x: number, y: number) => string | undefined;

function paintClassic({ rect }: Brush, art: Art, material: Paint) {
  for (const [y, row] of classicArt[art].entries()) {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '.') continue;
      const color = material(row[x] as Color, x, y);
      if (color) rect(color, x, y, 1, 1);
    }
  }
}

function skinColors(key: string) {
  const [shade, mid, light, sun] = skins[key];
  return {
    s: shade,
    a: mid,
    u: key === 'original' ? classicColors.u : light,
    f: light,
    F: sun,
  };
}

function paintFace({ rect, path }: Brush, outfit: Outfit) {
  const [shade, , light] = skins[outfit.skin];
  const colors: Record<Color, string> = {
    ...classicColors,
    ...skinColors(outfit.skin),
  };
  const alternateHair = outfit.hair === 'part' || outfit.hair === 'crop';
  const coveredHair = outfit.hat !== 'none';
  if (outfit.hair === 'silver') {
    Object.assign(colors, {
      d: '#514958',
      m: '#777681',
      l: '#a397a3',
      H: '#c8b8a7',
    });
  }
  paintClassic({ rect, path }, 'head', (color, x, y) => {
    if ((alternateHair || coveredHair) && y < 19 && !'saufF'.includes(color))
      return;
    if (
      outfit.face === 'neutral' &&
      x >= 13 &&
      x <= 23 &&
      y === 26 &&
      color === 'a'
    ) {
      return x >= 17 && x <= 21 ? colors.e : light;
    }
    return colors[color];
  });

  if (alternateHair || coveredHair) {
    const cropped = outfit.hair === 'crop';
    path('#21192e', [
      [5, 17],
      [5, 12],
      [cropped ? 8 : 4, 8],
      [10, 5],
      [24, 3],
      [30, 5],
      [33, 9],
      [34, 15],
      [31, 20],
      [27, 21],
      [26, 15],
      [22, 13],
      [17, 15],
      [12, 17],
      [9, 17],
      [8, 19],
    ]);
    path(colors.m, [
      [7, 13],
      [8, 9],
      [12, 6],
      [24, 5],
      [29, 6],
      [31, 10],
      [32, 14],
      [29, 18],
      [27, 13],
      [22, 11],
      [17, 13],
      [10, 15],
    ]);
    if (cropped) {
      rect(colors.l, 12, 7, 13, 1);
      rect(colors.l, 26, 8, 3, 1);
    } else {
      path(colors.l, [
        [8, 12],
        [12, 8],
        [22, 6],
        [26, 7],
        [17, 9],
        [13, 12],
      ]);
      rect(colors.H, 17, 7, 6, 1);
    }
  }

  if (outfit.hat === 'cap') {
    path(ink, [
      [0, 16],
      [3, 12],
      [6, 11],
      [10, 4],
      [16, 2],
      [26, 2],
      [33, 7],
      [35, 13],
      [32, 17],
      [16, 15],
      [9, 18],
      [2, 18],
    ]);
    path('#3f6c73', [
      [7, 11],
      [12, 5],
      [18, 4],
      [26, 4],
      [32, 8],
      [33, 13],
      [22, 13],
      [13, 14],
    ]);
    rect('#619a98', 14, 5, 11, 2);
    path('#568685', [
      [2, 15],
      [8, 13],
      [21, 13],
      [16, 15],
      [8, 17],
      [2, 17],
    ]);
    rect('#f1cc87', 10, 9, 4, 2);
  } else if (outfit.hat === 'beanie') {
    path(ink, [
      [3, 16],
      [5, 9],
      [9, 4],
      [16, 0],
      [24, 0],
      [31, 4],
      [35, 10],
      [35, 16],
      [28, 18],
      [14, 16],
      [7, 18],
    ]);
    path('#ad604e', [
      [5, 15],
      [7, 9],
      [11, 5],
      [18, 2],
      [24, 2],
      [30, 5],
      [33, 10],
      [33, 15],
      [26, 16],
      [12, 15],
    ]);
    rect('#d08465', 12, 6, 3, 6);
    rect('#d08465', 19, 4, 2, 7);
    rect('#8d4d45', 27, 6, 3, 6);
    path('#d48c64', [
      [5, 14],
      [10, 12],
      [25, 12],
      [33, 13],
      [33, 16],
      [25, 17],
      [13, 15],
      [5, 17],
    ]);
  } else if (outfit.hat === 'bucket') {
    path(ink, [
      [0, 16],
      [5, 12],
      [8, 4],
      [13, 3],
      [28, 3],
      [31, 5],
      [35, 13],
      [36, 17],
      [31, 20],
      [21, 17],
      [12, 18],
      [3, 20],
    ]);
    path('#9a8961', [
      [7, 13],
      [10, 5],
      [15, 5],
      [26, 5],
      [29, 6],
      [32, 14],
      [24, 15],
      [13, 15],
    ]);
    rect('#c8b185', 13, 6, 12, 3);
    path('#807755', [
      [6, 12],
      [14, 11],
      [26, 11],
      [32, 14],
      [27, 15],
      [11, 15],
    ]);
    path('#bea57b', [
      [1, 17],
      [7, 14],
      [21, 13],
      [32, 15],
      [34, 17],
      [30, 18],
      [21, 16],
      [12, 17],
      [3, 19],
    ]);
  }

  if (outfit.face === 'freckles') {
    for (const [x, y] of [
      [12, 23],
      [14, 24],
      [15, 23],
      [21, 23],
      [23, 24],
      [24, 23],
    ]) {
      rect(shade, x, y, 1, 1);
    }
  } else if (outfit.face === 'glasses' || outfit.face === 'shades') {
    const shades = outfit.face === 'shades';
    const frame = shades ? '#252536' : '#7a513f';
    for (const [x, y, w] of [
      [8, 19, 7],
      [17, 18, 8],
    ]) {
      if (shades) rect('#454c59', x + 1, y + 1, w - 2, 4);
      rect(frame, x + 1, y, w - 2, 1);
      rect(frame, x, y + 1, 1, 4);
      rect(frame, x + w - 1, y + 1, 1, 4);
      rect(frame, x + 1, y + 5, w - 2, 1);
    }
    rect(frame, 15, 20, 2, 1);
    rect(frame, 25, 19, 3, 1);
  }
}

function shades(palette: Palette, keys: string) {
  return Object.fromEntries([...keys].map((key, i) => [key, palette[i]]));
}

function sleeveColors(outfit: Outfit): Record<string, string> {
  if (outfit.top === 'mint') return {};
  return { ...shades(tops[outfit.top], 'tTqQ'), H: tops[outfit.top][2] };
}

function paintBody(brush: Brush, outfit: Outfit) {
  const { rect, path } = brush;
  const [shade, mid, light, stitch] = tops[outfit.top];
  const pants = bottoms[outfit.pants];
  const long = outfit.pants !== 'shorts' && outfit.pants !== 'cargo';
  const hem =
    outfit.pants === 'cropped' ? 79 : outfit.shoes === 'white' ? 87 : 91;
  const topColors = sleeveColors(outfit);
  const skin = skinColors(outfit.skin);
  const colors = {
    ...classicColors,
    ...skin,
    ...(outfit.pants === 'shorts' ? {} : shades(pants, 'pPj')),
    ...(outfit.shoes === 'white' ? {} : shades(shoes[outfit.shoes], 'zZvV')),
  };

  paintClassic(brush, 'body', (color, x, y) => {
    if (long && y >= 59 && y < hem && y < 87 && x >= 7 && x <= 37) return;
    if (outfit.shoes !== 'white' && y >= 87 && y < 91) {
      if (long && y < hem) return;
      if (color !== 'o' && !'zZvV'.includes(color))
        return skin[color as keyof typeof skin];
      if ((x >= 10 && x <= 16) || (x >= 30 && x <= 35)) return skin.f;
      return;
    }
    if (y < 39 && topColors[color]) return topColors[color];
    return colors[color];
  });

  if (long) {
    const [dark, fabric, glint, seam] = pants;
    const wide = outfit.pants === 'wide';
    const jogger = outfit.pants === 'jogger';
    const left = wide ? 6 : jogger ? 11 : 9;
    const right = wide ? 39 : jogger ? 35 : 37;
    path(ink, [
      [9, 49],
      [38, 49],
      [37, 64],
      [right, hem],
      [26, hem],
      [22, 63],
      [20, 63],
      [20, hem],
      [left, hem],
      [7, 64],
    ]);
    path(fabric, [
      [10, 50],
      [36, 50],
      [35, 64],
      [right - 1, hem - 1],
      [27, hem - 1],
      [23, 61],
      [20, 61],
      [19, hem - 1],
      [left + 1, hem - 1],
      [8, 63],
    ]);
    path(glint, [
      [10, 53],
      [15, 52],
      [16, 62],
      [15, 74],
      [left + 3, hem - 3],
      [left + 2, hem - 3],
      [11, 69],
    ]);
    path(glint, [
      [27, 53],
      [33, 53],
      [32, 65],
      [right - 4, hem - 3],
      [29, hem - 3],
      [27, 69],
    ]);
    rect(dark, 21, 50, 2, 10);
    if (outfit.pants === 'track') {
      path(seam, [
        [9, 53],
        [10, 53],
        [10, 67],
        [left + 2, hem - 2],
        [left + 1, hem - 2],
        [9, 67],
      ]);
    }
    if (jogger || outfit.pants === 'cropped') {
      rect(jogger ? dark : seam, left + 1, hem - 3, 19 - left, 2);
      rect(jogger ? dark : seam, 27, hem - 3, right - 28, 2);
    }
  } else if (outfit.pants === 'cargo') {
    for (const x of [8, 29]) {
      rect(pants[0], x, 49, 6, 8);
      rect(pants[2], x + 1, 49, 5, 2);
      rect(pants[3], x + 2, 51, 2, 1);
    }
  }

  if (outfit.top === 'hoodie') {
    path(shade, [
      [12, 7],
      [17, 5],
      [26, 9],
      [31, 6],
      [36, 9],
      [32, 13],
      [18, 14],
    ]);
    rect(stitch, 20, 12, 1, 9);
    rect(stitch, 26, 13, 1, 7);
    path(shade, [
      [14, 34],
      [19, 30],
      [28, 30],
      [32, 34],
      [32, 38],
      [14, 38],
    ]);
    rect(light, 18, 31, 11, 1);
  } else if (outfit.top === 'workcoat' || outfit.top === 'vest') {
    const coat = outfit.top === 'workcoat';
    if (coat) {
      path(ink, [
        [11, 34],
        [34, 34],
        [37, 43],
        [29, 44],
        [11, 44],
        [8, 41],
      ]);
      path(mid, [
        [12, 34],
        [33, 34],
        [35, 42],
        [28, 43],
        [11, 43],
        [9, 41],
      ]);
    } else {
      path(shade, [
        [9, 12],
        [17, 10],
        [16, 18],
        [14, 23],
        [13, 38],
        [10, 38],
      ]);
      path(shade, [
        [29, 9],
        [33, 10],
        [35, 18],
        [34, 23],
        [35, 38],
        [30, 38],
        [30, 24],
      ]);
    }
    path(light, [
      [14, 7],
      [21, 11],
      [18, 15],
      [12, 11],
    ]);
    path(stitch, [
      [30, 7],
      [31, 10],
      [26, 15],
      [24, 11],
    ]);
    rect(shade, 22, 12, 2, coat ? 30 : 26);
    for (const x of [14, 27]) {
      rect(shade, x, coat ? 30 : 26, 6, 6);
      rect(light, x, coat ? 30 : 26, 6, 1);
    }
    for (const y of [17, 23, 29, 36]) rect(stitch, 22, y, 1, 1);
  } else if (outfit.top === 'runner' || outfit.top === 'varsity') {
    rect(shade, 22, 12, 2, 26);
    rect(stitch, 22, 14, 1, 22);
    rect(light, 16, 28, 4, 1);
    rect(light, 28, 28, 4, 1);
    if (outfit.top === 'varsity') {
      rect(stitch, 14, 16, 4, 2);
      rect(stitch, 12, 37, 21, 1);
    }
  } else if (outfit.top === 'rugby' || outfit.top === 'violet') {
    for (const y of [17, 24, 31]) rect(stitch, 12, y, 21, 2);
    if (outfit.top === 'rugby') {
      rect(light, 17, 10, 11, 3);
      rect(shade, 22, 12, 2, 5);
    }
  }
}

function paintArm(
  brush: Brush,
  art: 'upperArm' | 'forearm' | 'radioArm',
  outfit: Outfit,
) {
  const skin = skinColors(outfit.skin);
  const shirt = sleeveColors(outfit);
  const long = longSleeveTops.has(outfit.top);
  const [shadow, fabric, light, edge] = tops[outfit.top];
  paintClassic(brush, art, (color, x, y) => {
    if (long && color in skin) {
      const sleeve =
        art === 'upperArm' || (art === 'forearm' ? y < 17 : x > 12 && y > 17);
      const cuff = art === 'forearm' ? y >= 14 : art === 'radioArm' && x <= 15;
      if (sleeve && cuff)
        return outfit.top === 'rugby' || outfit.top === 'runner'
          ? edge
          : shadow;
      if (sleeve)
        return color === 's' || color === 'a'
          ? shadow
          : x % 5 < 2
            ? light
            : fabric;
    }
    if (
      outfit.top === 'varsity' &&
      art !== 'forearm' &&
      shirt[color] &&
      color !== 'H'
    ) {
      return color === 't' ? '#907860' : '#c6ac8c';
    }
    return (
      shirt[color] ?? skin[color as keyof typeof skin] ?? classicColors[color]
    );
  });
}

export function paintSprite(outfit: Outfit) {
  const { data, region } = pixels();
  paintBody(region(spriteSheet.body), outfit);
  paintFace(region(spriteSheet.head), outfit);
  paintArm(region(spriteSheet.upperArm), 'upperArm', outfit);
  paintArm(region(spriteSheet.forearm), 'forearm', outfit);
  paintArm(region(spriteSheet.radioArm), 'radioArm', outfit);
  return data;
}

export function eyelidColor(tone: string) {
  return skins[tone]?.[2];
}
