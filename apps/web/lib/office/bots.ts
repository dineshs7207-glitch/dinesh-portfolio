/** The nine little planets who work in the office, drawn from one picture each. Where each picture has its eyes, mouth and moving parts stands in `kinds`. */
type Pen = CanvasRenderingContext2D;
type Spot = [number, number];
interface Part {
  p: Spot[];
  o: Spot;
  k: string;
}
/** l, r: the eyes. m: the mouth. i: the color of the face. q: the middle and the radius. f: it floats. p: the parts that move. */
interface Kind {
  k: string;
  w: number;
  h: number;
  l: Spot;
  r: Spot;
  m: Spot;
  i: string;
  q: [number, number, number];
  f: boolean;
  p: Part[];
}
export interface Outfit {
  acc: string[];
  shell: string;
}
export interface Body {
  i: number;
  m: string;
  s: number;
  a: string;
  f: string;
  t0: number;
  d: number;
  next: number;
  ex: number;
  ey: number;
  lx: number;
  sd: number;
  bt: number;
  dir: number;
  go: boolean;
  talk: boolean;
  bits: { c: string; t: number; x: number; s: number; r: number }[];
  play?: string[];
  wear?: Outfit;
}
export type Sky = 'sunny' | 'night' | 'rain' | 'storm' | 'snow';

const kinds: Kind[] = [
  {
    k: 'mercury',
    w: 160,
    h: 184,
    l: [79, 90],
    r: [122, 87],
    m: [103, 101],
    i: '#ffc857',
    q: [87, 92, 65],
    f: false,
    p: [
      {
        p: [
          [8, 10],
          [56, 10],
          [56, 56],
          [8, 56],
        ],
        o: [47, 50],
        k: 'sway',
      },
      {
        p: [
          [108, 6],
          [160, 6],
          [160, 40],
          [108, 40],
        ],
        o: [122, 40],
        k: 'sway',
      },
      {
        p: [
          [44, 152],
          [86, 152],
          [86, 184],
          [44, 184],
        ],
        o: [68, 152],
        k: 'foot',
      },
      {
        p: [
          [92, 146],
          [140, 146],
          [140, 184],
          [92, 184],
        ],
        o: [116, 146],
        k: 'foot',
      },
    ],
  },
  {
    k: 'earth',
    w: 204,
    h: 212,
    l: [80, 114],
    r: [126, 109],
    m: [105, 125],
    i: '#7df0ff',
    q: [92, 125, 75],
    f: true,
    p: [
      {
        p: [
          [80, 0],
          [204, 0],
          [204, 92],
          [164, 92],
          [150, 62],
          [96, 44],
          [80, 44],
        ],
        o: [87, 46],
        k: 'sway',
      },
      {
        p: [
          [164, 98],
          [204, 96],
          [204, 150],
          [166, 150],
        ],
        o: [168, 140],
        k: 'wave',
      },
      {
        p: [
          [0, 128],
          [19, 130],
          [25, 152],
          [27, 206],
          [0, 206],
        ],
        o: [22, 140],
        k: 'arm',
      },
    ],
  },
  {
    k: 'mars',
    w: 172,
    h: 238,
    l: [75, 113],
    r: [122, 111],
    m: [101, 128],
    i: '#ffc857',
    q: [88, 110, 64],
    f: false,
    p: [
      {
        p: [
          [100, 4],
          [156, 4],
          [156, 53],
          [100, 53],
        ],
        o: [116, 54],
        k: 'nod',
      },
    ],
  },
  {
    k: 'jupiter',
    w: 204,
    h: 222,
    l: [73, 86],
    r: [129, 86],
    m: [101, 100],
    i: '#ffc857',
    q: [101, 107, 95],
    f: false,
    p: [
      {
        p: [
          [38, 186],
          [102, 186],
          [102, 222],
          [38, 222],
        ],
        o: [74, 186],
        k: 'foot',
      },
      {
        p: [
          [104, 186],
          [168, 186],
          [168, 222],
          [104, 222],
        ],
        o: [134, 186],
        k: 'foot',
      },
    ],
  },
  {
    k: 'venus',
    w: 172,
    h: 178,
    l: [71, 80],
    r: [120, 77],
    m: [97, 93],
    i: '#4a2a10',
    q: [89, 85, 72],
    f: false,
    p: [
      {
        p: [
          [4, 8],
          [24, 8],
          [24, 62],
          [4, 62],
        ],
        o: [16, 62],
        k: 'sway',
      },
      {
        p: [
          [142, 4],
          [164, 4],
          [164, 58],
          [142, 58],
        ],
        o: [156, 58],
        k: 'sway',
      },
    ],
  },
  {
    k: 'saturn',
    w: 240,
    h: 202,
    l: [91, 108],
    r: [138, 99],
    m: [117, 118],
    i: '#ffc857',
    q: [118, 115, 75],
    f: true,
    p: [
      {
        p: [
          [40, 26],
          [71, 26],
          [71, 54],
          [40, 54],
        ],
        o: [68, 55],
        k: 'sway',
      },
      {
        p: [
          [137, 4],
          [164, 4],
          [164, 38],
          [137, 38],
        ],
        o: [142, 39],
        k: 'sway',
      },
    ],
  },
  {
    k: 'uranus',
    w: 164,
    h: 216,
    l: [46, 103],
    r: [88, 106],
    m: [65, 117],
    i: '#7df0ff',
    q: [81, 115, 74],
    f: true,
    p: [
      {
        p: [
          [22, 4],
          [56, 4],
          [56, 46],
          [22, 46],
        ],
        o: [48, 47],
        k: 'sway',
      },
    ],
  },
  { k: 'neptune', w: 166, h: 168, l: [50, 80], r: [98, 80], m: [74, 93], i: '#7df0ff', q: [83, 85, 75], f: true, p: [] },
  {
    k: 'pluto',
    w: 152,
    h: 196,
    l: [45, 97],
    r: [88, 99],
    m: [67, 111],
    i: '#ffc857',
    q: [76, 107, 66],
    f: false,
    p: [
      {
        p: [
          [84, 2],
          [120, 2],
          [120, 40],
          [84, 40],
        ],
        o: [96, 41],
        k: 'sway',
      },
      {
        p: [
          [6, 136],
          [21, 136],
          [21, 170],
          [6, 170],
        ],
        o: [22, 140],
        k: 'arm',
      },
      {
        p: [
          [34, 168],
          [68, 168],
          [68, 198],
          [34, 198],
        ],
        o: [52, 168],
        k: 'foot',
      },
      {
        p: [
          [70, 168],
          [112, 168],
          [112, 198],
          [70, 198],
        ],
        o: [90, 168],
        k: 'foot',
      },
    ],
  },
];
export const bots = kinds.map((kind) => ({ ...kind, im: undefined as unknown as HTMLImageElement }));
/** Only once somebody opens the office. */
export function loadBots() {
  for (const bot of bots) {
    if (bot.im) continue;
    bot.im = new Image();
    bot.im.src = `/office/${bot.k}.webp`;
  }
  return Promise.all(bots.map(({ im }) => im.decode().catch(() => undefined)));
}

const R = Math.random;
export const pick = <T>(list: readonly T[]) => list[Math.floor(R() * list.length)]!;
const PLAY: Record<string, string[]> = {
  happy: ['hop', 'wave', 'dance', 'look', 'spin', 'laugh', 'stretch'],
  proud: ['stretch', 'dance', 'wave', 'hop', 'spin', 'look'],
  worried: ['fret', 'look', 'peek', 'fret', 'sigh'],
  curious: ['peek', 'look', 'look', 'hop', 'wave'],
  sleepy: ['nap', 'nap', 'nod', 'stretch', 'look'],
  excited: ['hop', 'dance', 'spin', 'wave'],
  love: ['dance', 'hop', 'shy', 'wave', 'spin'],
  shy: ['shy', 'look'],
};
const FACE: Record<string, string> = {
    hop: 'excited',
    wave: 'happy',
    dance: 'laugh',
    spin: 'wow',
    laugh: 'laugh',
    stretch: 'proud',
    fret: 'worried',
    sigh: 'teary',
    think: 'think',
    shock: 'wow',
    type: '',
    peek: 'curious',
    nap: 'sleepy',
    nod: 'sleepy',
    shy: 'love',
    dizzy: 'dizzy',
    giggle: 'laugh',
    huff: 'grumpy',
  },
  LONG: Record<string, number> = {
    nap: 5.5,
    dance: 3,
    look: 2.4,
    spin: 1.1,
    hop: 1.5,
    wave: 2.2,
    peek: 2,
    laugh: 1.7,
    stretch: 1.7,
    fret: 2.4,
    sigh: 2.2,
    shy: 2.2,
    nod: 3,
    dizzy: 1.5,
    giggle: 1.2,
    huff: 1.6,
    think: 3,
    shock: 1.2,
    type: 3,
  },
  BIT: Record<string, string> = { think: '?', shock: '!', sigh: '', nap: 'z', shy: '♥', dance: '♪', laugh: '', peek: '?', hop: '', spin: '', stretch: '✦', giggle: '♥', fret: '!', dizzy: '✦' };
export const go = (b: Body, a: string, T: number) => {
  b.a = a;
  b.t0 = T;
  b.d = LONG[a] || 2;
  b.f = FACE[a] || '';
  b.lx = a === 'look' ? pick([-1, 1]) : 0;
};
export const pop = (b: Body, c: string, T: number) => {
  b.bits.push({ c, t: T, x: (R() - 0.5) * 60, s: 20 + R() * 12, r: R() - 0.5 });
  if (b.bits.length > 7) b.bits.shift();
};
const heart = (g: Pen, x: number, y: number, s: number) => {
  g.beginPath();
  g.moveTo(x, y + s);
  g.bezierCurveTo(x - s * 1.7, y - s * 0.1, x - s * 0.8, y - s * 1.3, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.7, y - s * 0.1, x, y + s);
  g.fill();
};
const SHELL: Record<string, [string, number]> = {
    lunar: ['#8d959b', 1],
    copper: ['#d9803c', 0.85],
    ice: ['#8fd0f0', 0.8],
    brass: ['#b8923c', 0.85],
    violet: ['#7a45d8', 0.85],
    frost: ['#bfe4f7', 0.42],
    damp: ['#4f86b8', 0.32],
    dusk: ['#6a5bd0', 0.3],
    mint: ['#4fc79a', 0.8],
    rose: ['#ef7fa6', 0.8],
  },
  TINT: Record<string, HTMLCanvasElement> = {};

/** What the owner chose for each of them. Without it they dress for the weather. */
export const wearing: Record<number, Partial<Outfit>> = {};
let sky: Sky = 'sunny';
export const dressFor = (now: Sky) => void (sky = now);
const OWN = ['jetpack', 'cap', 'goggles', 'phones', 'bow', 'bowtie', 'meteor', 'beanie', 'scarf'];
const WEATHERED: Partial<Record<Sky, string>> = { snow: 'frost', rain: 'damp', storm: 'damp', night: 'dusk' };
export const outfit = (i: number): Outfit => ({ acc: wearing[i]?.acc ?? (sky === 'snow' ? ['beanie', 'scarf'] : [OWN[i]!]), shell: wearing[i]?.shell || WEATHERED[sky] || '' });
export const newBody = (i: number): Body => ({
  i,
  m: 'happy',
  s: R() * 9,
  a: '',
  f: '',
  t0: -9,
  d: 1,
  next: R() * 4 + performance.now() / 1000,
  ex: 0,
  ey: 0,
  lx: 0,
  bits: [],
  sd: 1,
  bt: 0,
  dir: 0,
  go: false,
  talk: false,
});

const shell = (z: Kind & { im: HTMLImageElement }, t: string): CanvasImageSource => {
  if (!t || !SHELL[t]) return z.im;
  const k = z.k + t;
  if (TINT[k]) return TINT[k];
  const c = document.createElement('canvas');
  c.width = z.w;
  c.height = z.h;
  const g = c.getContext('2d')!,
    D = Math.hypot(z.r[0] - z.l[0], z.r[1] - z.l[1]);
  g.drawImage(z.im, 0, 0);
  g.save();
  g.beginPath();
  g.rect(0, 0, z.w, z.h);
  if (z.k !== 'venus') g.ellipse((z.l[0] + z.r[0]) / 2, (z.l[1] + z.r[1]) / 2 - 1, D * 0.97, D * 0.66, Math.atan2(z.r[1] - z.l[1], z.r[0] - z.l[0]), 0, 7);
  g.clip('evenodd');
  g.globalCompositeOperation = 'color';
  g.globalAlpha = SHELL[t][1];
  g.fillStyle = SHELL[t][0];
  g.fillRect(0, 0, z.w, z.h);
  g.restore();
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(z.im, 0, 0);
  return (TINT[k] = c);
};
const ringHalf = (g: Pen, r: number, front: number, ice: boolean, T: number) => {
  g.save();
  g.rotate(ice ? -1.05 : -0.2 + Math.sin(T * 1.1) * 0.03);
  const a0 = front ? 0 : Math.PI,
    L: [string, number][] = ice
      ? [
          ['#2fb9c4', 0.2],
          ['#9ffbff', 0.1],
          ['#e6ffff', 0.035],
        ]
      : [
          ['#c98a4b', 0.26],
          ['#ffd58a', 0.16],
          ['#fff3c4', 0.05],
        ];
  for (const [c, w] of L) {
    g.strokeStyle = c;
    g.lineWidth = r * w;
    g.shadowColor = L[1][0];
    g.shadowBlur = 8;
    g.beginPath();
    g.ellipse(0, r * 0.1, r * 1.5, r * 0.4, 0, a0, a0 + Math.PI);
    g.stroke();
  }
  g.restore();
};
const back = (g: Pen, z: Kind, T: number, acc: string[]) => {
  const [x, y, r] = z.q,
    k = r / 65;
  g.save();
  g.translate(x, y);
  if (acc.includes('ring')) ringHalf(g, r, 0, false, T);
  if (acc.includes('icering')) ringHalf(g, r, 0, true, T);
  if (acc.includes('jetpack'))
    for (const s of [-1, 1]) {
      g.fillStyle = '#7d8a93';
      g.beginPath();
      g.moveTo(s * r * 0.8, -r * 0.1);
      g.lineTo(s * r * 1.5, r * 0.28);
      g.lineTo(s * r * 1.42, r * 0.5);
      g.lineTo(s * r * 0.8, r * 0.42);
      g.fill();
      g.fillStyle = '#e2563f';
      g.fillRect(s > 0 ? r * 1.38 : -r * 1.5, r * 0.2, r * 0.12, r * 0.34);
      const f = 14 + Math.sin(T * 30 + s) * 6;
      g.fillStyle = '#ffb347';
      g.beginPath();
      g.moveTo(s * r * 0.98 - 7, r * 0.46);
      g.lineTo(s * r * 0.98 + 7, r * 0.46);
      g.lineTo(s * r * 0.98, r * 0.46 + f);
      g.fill();
    }
  g.restore();
};
const wear = (g: Pen, z: Kind, list: string[], T: number) => {
  const [cx, cy, r] = z.q;
  g.save();
  g.translate(cx, cy);
  g.lineCap = g.lineJoin = 'round';
  for (const a of list) {
    if (a === 'ring' || a === 'icering') ringHalf(g, r, 1, a === 'icering', T);
    const top = -r * 0.62;
    if (a === 'phones') {
      g.strokeStyle = '#2b3338';
      g.lineWidth = r * 0.13;
      g.beginPath();
      g.arc(0, 0, r * 1.06, 1.08 * Math.PI, 1.92 * Math.PI);
      g.stroke();
      g.strokeStyle = '#8b989f';
      g.lineWidth = r * 0.04;
      g.stroke();
      for (const s of [-1, 1]) {
        g.fillStyle = '#1f2529';
        g.beginPath();
        g.ellipse(s * r * 1.02, 0, r * 0.17, r * 0.3, 0, 0, 7);
        g.fill();
        g.fillStyle = '#6fe0ff';
        g.beginPath();
        g.arc(s * r * 1.06, 0, r * (0.05 + 0.02 * Math.sin(T * 6)), 0, 7);
        g.fill();
      }
    }
    if (a === 'beanie') {
      g.fillStyle = '#8791a0';
      g.beginPath();
      g.moveTo(-r * 0.82, top + r * 0.06);
      g.bezierCurveTo(-r * 0.8, -r * 1.32, r * 0.8, -r * 1.32, r * 0.82, top + r * 0.06);
      g.fill();
      g.strokeStyle = '#737d8c';
      g.lineWidth = r * 0.035;
      for (let i = -2; i < 3; i++) {
        g.beginPath();
        g.moveTo(i * r * 0.27, top);
        g.quadraticCurveTo(i * r * 0.24, -r * 0.95, i * r * 0.1, -r * 1.12);
        g.stroke();
      }
      g.fillStyle = '#a5afbd';
      g.beginPath();
      g.roundRect(-r * 0.88, top - r * 0.06, r * 1.76, r * 0.2, r * 0.1);
      g.fill();
      g.beginPath();
      g.arc(Math.sin(T * 5) * 2, -r * 1.2, r * 0.17, 0, 7);
      g.fill();
    }
    if (a === 'cap') {
      g.fillStyle = '#8a6238';
      g.beginPath();
      g.moveTo(-r * 0.74, top + r * 0.02);
      g.bezierCurveTo(-r * 0.7, -r * 1.24, r * 0.7, -r * 1.24, r * 0.74, top + r * 0.02);
      g.fill();
      g.fillStyle = '#6e4c29';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(s * r * 0.62, top + r * 0.05, r * 0.42, r * 0.1, s * 0.22, 0, 7);
        g.fill();
      }
      g.strokeStyle = '#a97c4b';
      g.lineWidth = r * 0.03;
      g.beginPath();
      g.moveTo(0, top);
      g.lineTo(0, -r * 1.06);
      g.moveTo(-r * 0.38, top);
      g.lineTo(-r * 0.2, -r);
      g.moveTo(r * 0.38, top);
      g.lineTo(r * 0.2, -r);
      g.stroke();
      g.fillStyle = '#6e4c29';
      g.beginPath();
      g.arc(0, -r * 1.08, r * 0.07, 0, 7);
      g.fill();
    }
    if (a === 'ears')
      for (const s of [-1, 1]) {
        g.fillStyle = '#23292d';
        g.beginPath();
        g.moveTo(s * r * 0.82, -r * 0.56);
        g.lineTo(s * r * 0.78, -r * 1.28 + Math.sin(T * 7 + s) * 2);
        g.lineTo(s * r * 0.24, -r * 0.94);
        g.fill();
        g.fillStyle = '#ffb347';
        g.beginPath();
        g.moveTo(s * r * 0.72, -r * 0.68);
        g.lineTo(s * r * 0.7, -r * 1.1);
        g.lineTo(s * r * 0.38, -r * 0.9);
        g.fill();
      }
    if (a === 'goggles') {
      g.strokeStyle = '#6b4526';
      g.lineWidth = r * 0.13;
      g.beginPath();
      g.arc(0, r * 0.2, r * 1.04, 1.24 * Math.PI, 1.76 * Math.PI);
      g.stroke();
      for (const s of [-1, 1]) {
        g.fillStyle = '#5fb7d4';
        g.strokeStyle = '#a8763e';
        g.lineWidth = r * 0.08;
        g.beginPath();
        g.ellipse(s * r * 0.27, top - r * 0.16, r * 0.22, r * 0.17, 0, 0, 7);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.beginPath();
        g.ellipse(s * r * 0.27 - r * 0.07, top - r * 0.21, r * 0.06, r * 0.035, -0.5, 0, 7);
        g.fill();
      }
    }
    if (a === 'bow') {
      g.save();
      g.translate(r * 0.5, -r * 0.84);
      g.rotate(0.35 + Math.sin(T * 4) * 0.06);
      g.fillStyle = '#ff9fbf';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(s * r * 0.2, -r * 0.34, s * r * 0.5, -r * 0.26, s * r * 0.44, 0);
        g.bezierCurveTo(s * r * 0.5, r * 0.26, s * r * 0.2, r * 0.3, 0, 0);
        g.fill();
      }
      g.fillStyle = '#e87aa2';
      g.beginPath();
      g.arc(0, 0, r * 0.1, 0, 7);
      g.fill();
      g.restore();
    }
    if (a === 'bowtie') {
      g.fillStyle = '#20272c';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, r * 0.72);
        g.lineTo(s * r * 0.34, r * 0.56);
        g.lineTo(s * r * 0.34, r * 0.9);
        g.fill();
      }
      g.fillStyle = '#ffc857';
      g.beginPath();
      g.arc(0, r * 0.73, r * 0.08, 0, 7);
      g.fill();
    }
    if (a === 'scarf') {
      g.strokeStyle = '#d2574b';
      g.lineWidth = r * 0.24;
      g.beginPath();
      g.arc(0, -r * 0.12, r * 0.98, 0.2 * Math.PI, 0.8 * Math.PI);
      g.stroke();
      g.lineWidth = r * 0.22;
      const v = Math.sin(T * 4) * r * 0.06;
      g.beginPath();
      g.moveTo(r * 0.42, r * 0.74);
      g.quadraticCurveTo(r * 0.5 + v, r * 0.92, r * 0.46 + v * 2, r * 1.12);
      g.stroke();
      g.strokeStyle = '#f3c6a5';
      g.lineWidth = r * 0.05;
      g.beginPath();
      g.moveTo(r * 0.34 + v * 2, r * 1.02);
      g.lineTo(r * 0.57 + v * 2, r * 1.02);
      g.stroke();
    }
    if (a === 'glasses') {
      g.strokeStyle = '#dfe9ee';
      g.lineWidth = r * 0.05;
      const mx = (z.l[0] + z.r[0]) / 2 - cx,
        my = (z.l[1] + z.r[1]) / 2 - cy,
        d = (z.r[0] - z.l[0]) / 2;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(mx + s * d, my, d * 0.72, 0, 7);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(mx - d * 0.28, my);
      g.lineTo(mx + d * 0.28, my);
      g.stroke();
    }
    if (a === 'meteor') {
      const q = T * 1.6,
        x = Math.cos(q) * r * 1.3,
        y = -r * 0.5 + Math.sin(q) * r * 0.3;
      g.fillStyle = Math.sin(q) < 0 ? '#6d767c' : '#a3acb2';
      g.beginPath();
      g.arc(x, y, r * 0.13, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.beginPath();
      g.arc(x + 2, y + 2, r * 0.04, 0, 7);
      g.fill();
    }
  }
  g.restore();
};
const face = (g: Pen, z: Kind, f: string, lx: number, ly: number, bl: number, talk: boolean, T: number) => {
  const D = Math.hypot(z.r[0] - z.l[0], z.r[1] - z.l[1]),
    a = Math.atan2(z.r[1] - z.l[1], z.r[0] - z.l[0]),
    h = D / 2,
    u = D / 48,
    dark = z.k === 'venus';
  g.save();
  g.translate((z.l[0] + z.r[0]) / 2 + lx * 5, (z.l[1] + z.r[1]) / 2 + ly * 4);
  g.rotate(a);
  g.scale(u, u);
  g.strokeStyle = g.fillStyle = z.i;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 4.6;
  if (!dark) {
    g.shadowColor = z.i;
    g.shadowBlur = 9;
  }
  const my = Math.hypot(0, z.m[1] - (z.l[1] + z.r[1]) / 2) / u,
    L = (p: number[][]) => {
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.stroke();
    },
    arc = (x: number, y: number, r: number, a0: number, a1: number) => {
      g.beginPath();
      g.arc(x, y, r, a0, a1);
      g.stroke();
    },
    dot = (x: number, y: number, rx: number, ry: number) => {
      g.beginPath();
      g.ellipse(x, y, rx, Math.max(1.2, ry), 0, 0, 7);
      g.fill();
    },
    P = Math.PI,
    E = 24;
  if (dark || f === 'love' || f === 'excited' || f === 'shy') {
    g.save();
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,110,110,.5)';
    dot(-E - 9, 11, 7, 4.5);
    dot(E + 9, 11, 7, 4.5);
    g.restore();
  }
  for (const s of [-1, 1]) {
    const x = s * E;
    if (f === 'love') {
      heart(g, x, 0, 8 + Math.sin(T * 7) * 1.2);
      continue;
    }
    if (f === 'excited') {
      const q = 11 + Math.sin(T * 8 + s) * 2;
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const v = (i * P) / 4 - P / 2,
          m = i % 2 ? q * 0.32 : q;
        g.lineTo(x + Math.cos(v) * m, Math.sin(v) * m);
      }
      g.closePath();
      g.fill();
      continue;
    }
    if (f === 'wow') {
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(x, 0, 6.5, 9.5, 0, 0, 7);
      g.stroke();
      g.lineWidth = 4.6;
      continue;
    }
    if (f === 'think' && s > 0) {
      g.font = '700 25px sans-serif';
      g.textAlign = 'center';
      g.fillText('?', x, 9 + Math.sin(T * 4) * 1.5);
      continue;
    }
    if (f === 'teary') {
      L([
        [x - 8, -4],
        [x + 8, -4],
      ]);
      g.save();
      g.shadowBlur = 0;
      g.fillStyle = '#7fd4ff';
      for (let i = 0; i < 2; i++) {
        const v = (T * 1.4 + i * 0.5 + s) % 1;
        g.globalAlpha = 1 - v * 0.7;
        dot(x + s * 2, 2 + v * 15, 3, 4.5);
      }
      g.restore();
      continue;
    }
    if (f === 'dizzy') {
      g.beginPath();
      for (let i = 0; i < 26; i++) {
        const q = i * 0.55 + T * 9 * s,
          r = i * 0.38;
        g.lineTo(x + Math.cos(q) * r, Math.sin(q) * r);
      }
      g.lineWidth = 3;
      g.stroke();
      g.lineWidth = 4.6;
      continue;
    }
    if (f === 'laugh') {
      L(
        [
          [x - 6 * s * -1, -6],
          [x - 5 * s, 0],
          [x + 6 * s, 6],
        ].map((q) => [q[0], q[1]]),
      );
      continue;
    }
    if (f === 'sleepy') {
      arc(x, -3, 8, 0.25 * P, 0.75 * P);
      continue;
    }
    if (f === 'happy' || f === 'proud') {
      arc(x, 4, 8, 1.08 * P, 1.92 * P);
      continue;
    }
    if (f === 'wink' && s > 0) {
      arc(x, 4, 8, 1.08 * P, 1.92 * P);
      continue;
    }
    if (f === 'grumpy') {
      dot(x, 2, 5.5, 6 * bl);
      L(
        [
          [x - 8, -8 - s * 3],
          [x + 8, -8 + s * 3 * -1 + 0],
        ].map((q, i) => [q[0], -8 + (i ? 1 : -1) * -s * 3.5]),
      );
      continue;
    }
    const big = f === 'wow' ? 1.25 : f === 'curious' ? (s < 0 ? 1.2 : 0.8) : 1;
    dot(x, 0, 6.6 * big, 9 * big * bl);
    if (f === 'worried' || f === 'sad') {
      g.lineWidth = 3;
      L(
        [
          [x - 7, -14 - (s < 0 ? -4 : 4) * -1 * -1],
          [x + 7, -14 - (s < 0 ? 4 : -4) * -1 * -1],
        ].map((q, i) => [q[0], -14 + (i ? 1 : -1) * s * 3.5]),
      );
      g.lineWidth = 4.6;
    }
    if (f === 'curious' && s < 0) {
      g.lineWidth = 3;
      arc(x, -8, 9, 1.2 * P, 1.8 * P);
      g.lineWidth = 4.6;
    }
  }
  g.translate(0, my);
  if (talk) {
    dot(0, 1, 6.5, 2 + Math.abs(Math.sin(T * 13)) * 6);
  } else if (f === 'laugh' || f === 'proud') {
    g.beginPath();
    g.moveTo(-9, -3);
    g.quadraticCurveTo(0, 16 + (f === 'laugh' ? Math.sin(T * 22) * 3 : 0), 9, -3);
    g.closePath();
    g.fill();
  } else if (f === 'excited') {
    g.beginPath();
    g.arc(0, -3, 8, 0, P);
    g.closePath();
    g.fill();
  } else if (f === 'wow') {
    g.lineWidth = 3.4;
    g.beginPath();
    g.ellipse(0, 3, 4, 5, 0, 0, 7);
    g.stroke();
  } else if (f === 'think')
    L([
      [-5, 3],
      [5, 0],
    ]);
  else if (f === 'teary') arc(0, 8, 7, 1.2 * P, 1.8 * P);
  else if (f === 'curious') dot(1, 1, 3.4, 3.4);
  else if (f === 'sad' || f === 'grumpy') arc(0, 8, 8, 1.2 * P, 1.8 * P);
  else if (f === 'worried' || f === 'dizzy') {
    g.beginPath();
    for (let i = -8; i <= 8; i++) g.lineTo(i, Math.sin(i * 0.9 + T * 8) * 2.2);
    g.lineWidth = 3.6;
    g.stroke();
  } else if (f === 'sleepy') dot(0, 1, 2.6 + Math.sin(T * 2) * 1.2, 2.6 + Math.sin(T * 2) * 1.4);
  else arc(0, -4, 8, 0.15 * P, 0.85 * P);
  if (f === 'sad') {
    g.fillStyle = '#7fd4ff';
    dot(-E, -my + 12 + ((T * 9) % 12), 2.6, 3.8);
  }
  g.restore();
};
export const paint = (g: Pen, b: Body, T: number, still = false) => {
  const z = bots[b.i]!;
  const p = (T - b.t0) / b.d,
    e = p < 1 ? Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) : 0,
    walk = b.go,
    a = p < 1 ? b.a : '';
  let x = 0,
    y = z.f ? -9 + Math.sin(T * 2 + b.s) * 5 : 0,
    r = Math.sin(T * 1.3 + b.s) * 0.025,
    sy = 1 + Math.sin(T * 2.4 + b.s) * 0.014,
    sx = 2 - sy,
    roll = 0,
    foot = 0,
    wave = 0.06 * Math.sin(T * 2 + b.s),
    sway = 0.07 * Math.sin(T * 2.7 + b.s),
    nod = 0.09 * Math.sin(T * 1.7 + b.s);
  if (walk) {
    r = Math.sin(T * 13) * 0.12 + b.dir * 0.1;
    y -= Math.abs(Math.sin(T * 13)) * 9;
    foot = 1;
    sway = Math.sin(T * 13) * 0.28;
    wave = Math.sin(T * 13) * 0.35;
  }
  if (a === 'hop' || a === 'giggle') {
    const q = (p * (a === 'hop' ? 2 : 3)) % 1,
      j = Math.sin(q * Math.PI);
    y -= j * (a === 'hop' ? 34 : 16);
    const sq = q < 0.12 || q > 0.88 ? 0.13 : -0.05 * j;
    sy -= sq;
    sx += sq;
    sway = Math.cos(q * Math.PI) * 0.3;
    foot = 1;
  }
  if (a === 'dance') {
    x = Math.sin(T * 6) * 9 * e;
    r = Math.sin(T * 6 + 0.6) * 0.17 * e;
    y -= Math.abs(Math.sin(T * 6)) * 9 * e;
    foot = 1;
    wave = Math.sin(T * 12) * 0.4;
    sway = Math.sin(T * 12) * 0.22;
  }
  if (a === 'wave') {
    r = -0.09 * e;
    wave = Math.sin(T * 13) * 0.5 * e;
    sway = Math.sin(T * 10) * 0.2 * e;
    nod = Math.sin(T * 7) * 0.25 * e;
  }
  if (a === 'laugh') {
    y -= Math.abs(Math.sin(T * 15)) * 6 * e;
    r = Math.sin(T * 9) * 0.07;
    sy += Math.sin(T * 30) * 0.025 * e;
  }
  if (a === 'spin') {
    const q = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    if (z.k === 'mars') {
      r = Math.sin(p * 12.6) * 0.16;
      x = Math.sin(p * 6.3) * 14;
    } else {
      roll = q * Math.PI * 2;
      y -= e * 34;
    }
  }
  if (a === 'peek') {
    r = 0.2 * e * b.sd;
    x = 11 * e * b.sd;
    nod = 0.3 * e;
  }
  if (a === 'look') {
    r += 0.05 * Math.sin(p * 6.3);
    nod = Math.sin(p * 6.3) * 0.4;
  }
  if (a === 'stretch') {
    sy += 0.13 * e;
    sx -= 0.08 * e;
    wave = -0.5 * e;
    sway = -0.2 * e;
  }
  if (a === 'fret') {
    x = Math.sin(T * 17) * 2.6 * e;
    r = Math.sin(T * 5) * 0.06;
    wave = Math.sin(T * 15) * 0.3;
    sway = Math.sin(T * 15) * 0.16;
  }
  if (a === 'sigh') {
    sy -= 0.09 * e;
    sx += 0.06 * e;
    sway = 0.3 * e;
    nod = 0.3 * e;
  }
  if (a === 'nap' || a === 'nod') {
    r = 0.11 * e + Math.sin(T * 1.2) * 0.03;
    sy = 1 - 0.05 * e + Math.sin(T * 1.6) * 0.025;
    sway = 0.25 * e;
    nod = 0.4 * e;
  }
  if (a === 'shy') {
    r = 0.13 * e * b.sd;
    sy -= 0.05 * e;
    x = Math.sin(T * 5) * 3;
  }
  if (a === 'dizzy') {
    r = Math.sin(T * 7) * 0.13 * (1 - p);
    x = Math.sin(T * 5) * 7 * (1 - p);
  }
  if (a === 'type') {
    y += Math.abs(Math.sin(T * 9)) * -3;
    r = Math.sin(T * 4.5) * 0.035;
    wave = Math.sin(T * 18) * 0.25;
  }
  if (a === 'think') {
    r = 0.12 * e * b.sd;
    nod = 0.3 * e;
  }
  if (a === 'shock') {
    y -= e * 20;
    sy += 0.1 * e;
    sx -= 0.06 * e;
    x = Math.sin(T * 40) * 2;
  }
  if (a === 'huff') {
    sy += 0.05 * e;
    r = Math.sin(T * 24) * 0.03 * e;
  }
  if (still) {
    x = y = r = roll = sway = wave = nod = 0;
    sx = sy = 1;
  }
  let im: CanvasImageSource;
  const air = Math.min(1, -y / 60);
  g.fillStyle = z.f ? 'rgba(125,240,255,' + (0.2 - air * 0.1) + ')' : 'rgba(143,220,245,' + (0.2 - air * 0.12) + ')';
  g.beginPath();
  g.ellipse(x, 3, z.w * 0.34 * (1 - air * 0.4), 6, 0, 0, 7);
  g.fill();
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(sx, sy);
  if (roll) {
    g.translate(0, -z.h * 0.46);
    g.rotate(roll * b.sd);
    g.translate(0, z.h * 0.46);
  }
  g.translate(-z.w / 2, -z.h);
  const poly = (q: Spot[]) => q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))),
    part = (q: Part, i: number) => {
      const an = q.k === 'wave' ? wave : q.k === 'arm' ? -wave * 0.7 : q.k === 'nod' ? nod : q.k === 'sway' ? sway * (i % 2 ? -1 : 1) : 0,
        fy = q.k === 'foot' && foot && !still ? -Math.max(0, Math.sin(T * 13 + (i % 2) * Math.PI)) * 7 : 0;
      g.save();
      g.translate(q.o[0], q.o[1] + fy);
      g.rotate(an);
      g.translate(-q.o[0], -q.o[1]);
      g.beginPath();
      poly(q.p);
      g.closePath();
      g.clip();
      g.drawImage(im, 0, 0);
      g.restore();
    };
  if (z.im.complete && z.im.naturalWidth) {
    const w = b.wear ?? outfit(b.i);
    im = shell(z, w.shell);
    back(g, z, T, w.acc);
    z.p.forEach((q, i) => part(q, i));
    g.save();
    g.beginPath();
    g.rect(-5, -5, z.w + 10, z.h + 10);
    z.p.forEach((q) => {
      g.moveTo(q.p[0][0], q.p[0][1]);
      poly(q.p);
      g.closePath();
    });
    g.clip('evenodd');
    g.drawImage(im, 0, 0);
    g.restore();
    const f = p < 1 && b.f ? b.f : walk && b.m === 'sleepy' ? 'happy' : b.m === 'happy' || b.m === 'proud' ? (Math.sin(T * 0.7 + b.s) > 0.2 ? b.m : 'calm') : b.m,
      bl = !still && (T + b.s) % 3.7 < 0.13 ? 0.1 : 1;
    face(g, z, f, b.ex, b.ey, bl, b.talk, T);
    wear(g, z, w.acc, T);
  }
  g.restore();
  g.textAlign = 'center';
  b.bits = b.bits.filter((q) => T - q.t < 1.7);
  for (const q of b.bits) {
    const u = (T - q.t) / 1.7;
    g.globalAlpha = Math.sin(u * Math.PI);
    g.fillStyle = q.c === '♥' ? '#ff9dbb' : q.c === '!' ? '#ffc46b' : '#bff0ff';
    g.font = '600 ' + (q.s + (q.c === 'z' ? u * 10 : 0)) + 'px sans-serif';
    g.fillText(q.c, q.x + Math.sin(u * 5) * 9 + 30, -z.h * 0.8 - u * 60);
  }
  g.globalAlpha = 1;
};
export const live = (b: Body, T: number) => {
  if (b.a === 'spin' && T - b.t0 > b.d) go(b, 'dizzy', T);
  if (T > b.next && !b.go) {
    b.sd = R() < 0.5 ? -1 : 1;
    go(b, pick(b.play ?? PLAY[b.m] ?? PLAY.happy!), T);
    b.next = T + b.d + 0.6 + R() * 3.2;
  }
  if (BIT[b.a] && T - b.t0 < b.d && T > b.bt) {
    pop(b, BIT[b.a]!, T);
    b.bt = T + 0.75;
  }
};
