/** The sky behind the office: the owner's own weather and time of day. */
import type { Sky } from './bots';

export interface Weather { sky: Exclude<Sky, 'night'>; clouds: number; degrees: number; sunrise: string; sunset: string; exact: boolean }
export const WIDE = 2000;
export const HIGH = 1190;
type Color = [number, number, number];

const any = (i: number) => {
  const v = Math.sin(i * 91.7) * 4375.5;
  return v - Math.floor(v);
};
const mix = (a: Color, b: Color, t: number): Color => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (color: Color) => `rgb(${color.map(Math.round).join(',')})`;
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

/** 0 is day, 1 is night. Dusk and dawn take three quarters of an hour around sunset and sunrise. */
export function darkness(weather?: Weather, now = new Date()) {
  const hours = (date: Date) => date.getHours() + date.getMinutes() / 60;
  const [up, down] = weather ? [hours(new Date(weather.sunrise)), hours(new Date(weather.sunset))] : [6.5, 18.5];
  const time = hours(now);
  if (Number.isNaN(up) || Number.isNaN(down) || down <= up) return time > 6 && time < 19 ? 0 : 1;
  return time < 12 ? 1 - smooth((time - up + 0.5) / 0.75) : smooth((time - down + 0.25) / 0.75);
}

let cloud: HTMLCanvasElement | undefined;
function cloudPicture() {
  if (cloud) return cloud;
  cloud = document.createElement('canvas');
  cloud.width = 420;
  cloud.height = 170;
  const pen = cloud.getContext('2d')!;
  for (const [x, y, r] of [[90, 110, 38], [140, 84, 52], [205, 70, 60], [268, 88, 50], [320, 112, 36], [200, 118, 46], [150, 122, 34], [260, 122, 36]] as const) {
    const soft = pen.createRadialGradient(x, y, r * 0.15, x, y, r);
    soft.addColorStop(0, '#fff');
    soft.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = soft;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return cloud;
}

export interface Air { rain: number; snow: number; storm: number; clouds: number }
export function paintSky(pen: CanvasRenderingContext2D, time: number, dark: number, air: Air, flash: number) {
  const wet = Math.max(air.rain, air.storm);
  const grey = Math.min(1, Math.max(air.rain * 0.8, air.storm, air.snow * 0.45, (air.clouds - 0.5) * 1.1));
  const ground = pen.createLinearGradient(0, 0, 0, HIGH);
  ground.addColorStop(0, css(mix(mix([74, 168, 236], [104, 128, 146], grey), mix([9, 16, 52], [22, 28, 44], grey), dark)));
  ground.addColorStop(1, css(mix(mix([206, 236, 250], [170, 188, 198], grey), mix([52, 56, 112], [48, 58, 78], grey), dark)));
  pen.fillStyle = ground;
  pen.fillRect(0, 0, WIDE, HIGH);
  if (dark > 0.05) {
    for (let i = 0; i < 130; i++) {
      pen.fillStyle = `rgba(255,255,255,${dark * (1 - grey) * (0.35 + 0.6 * Math.abs(Math.sin(time * 1.2 + i)))})`;
      const r = 1.4 + any(i * 7) * 1.8;
      pen.fillRect(any(i) * WIDE, any(i * 3) * 1150, r, r);
    }
  }
  const clear = Math.max(0, 1 - grey * 1.25);
  const light = (y: number, r: number, color: string, halo: string, alpha: number) => {
    pen.globalAlpha = alpha;
    const glow = pen.createRadialGradient(1680, y, r * 0.6, 1680, y, r * 4);
    glow.addColorStop(0, halo);
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = glow;
    pen.fillRect(1680 - r * 4, y - r * 4, r * 8, r * 8);
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(1680, y, r, 0, 7);
    pen.fill();
    pen.globalAlpha = 1;
  };
  if (dark < 0.98) light(86 + dark * 60, 27, '#fff3c4', 'rgba(255,232,150,.55)', clear * Math.max(0, 1 - dark * 2));
  if (dark > 0.5) light(86, 21, '#fbf6df', 'rgba(220,228,255,.35)', clear * (dark * 2 - 1));
  const many = Math.round(3 + 12 * Math.max(air.clouds, grey));
  for (let i = 0; i < many; i++) {
    const s = 0.5 + any(i) * 0.7;
    const x = ((any(i * 5) * 2500 + time * (7 + any(i * 2) * 9)) % 2500) - 420;
    const y = [30, 60, 190, 420, 560, 800, 930][i % 7]! + any(i * 9) * 40;
    pen.globalAlpha = Math.min(1, 0.55 + 0.4 * grey) * (1 - dark * 0.62);
    pen.drawImage(cloudPicture(), x, y, 420 * s, 170 * s);
  }
  pen.globalAlpha = 1;
  if (wet > 0.03) {
    pen.strokeStyle = `rgba(214,236,250,${0.5 * wet})`;
    pen.lineWidth = 1.6;
    pen.beginPath();
    for (let i = 0; i < 600; i++) {
      const l = 16 + any(i * 4) * 16;
      const x = ((any(i) * 2100 - time * 90 + 9e5) % 2100) - 50;
      const y = ((any(i * 3) * 1240 + time * (640 + any(i * 2) * 320)) % 1240) - 30;
      pen.moveTo(x, y);
      pen.lineTo(x - l * 0.16, y + l);
    }
    pen.stroke();
  }
  if (air.snow > 0.03) {
    pen.fillStyle = `rgba(255,255,255,${0.92 * air.snow})`;
    pen.beginPath();
    for (let i = 0; i < 260; i++) {
      const r = 1.5 + any(i * 8) * 2.8;
      const x = (any(i) * WIDE + Math.sin(time * 0.8 + i) * 22 + WIDE) % WIDE;
      const y = ((any(i * 3) * 1220 + time * (38 + any(i * 2) * 44)) % 1220) - 12;
      pen.moveTo(x + r, y);
      pen.arc(x, y, r, 0, 7);
    }
    pen.fill();
  }
  if (flash > 0) {
    pen.fillStyle = `rgba(235,242,255,${Math.min(1, flash * 5)})`;
    pen.fillRect(0, 0, WIDE, HIGH);
  }
}
