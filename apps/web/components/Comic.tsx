'use client';
import { face, type Act } from '@/lib/face';
import type { CSSProperties } from 'react';
import { useSyncExternalStore } from 'react';

/** Each picture, and where its face falls in the 1280 by 720 frame of still.jpg, so that he changes on the spot. */
const LOOKS: Record<Act, { picture: string; x: number; y: number; size: number }> = {
  laugh: { picture: 'laugh', x: 260, y: 4, size: 1.1 },
  sing: { picture: 'laugh', x: 260, y: 4, size: 1.1 },
  sweat: { picture: 'sweat', x: 248, y: 4, size: 1.1 },
  snack: { picture: 'sweat', x: 248, y: 4, size: 1.1 },
  shock: { picture: 'shock', x: 261, y: 4, size: 1.1 },
  shrug: { picture: 'shrug', x: 287, y: 4, size: 1.1 },
  dance: { picture: 'dance', x: 213, y: 16, size: 1.3 },
};

const at = (i: number) => ({ '--i': i }) as CSSProperties;
const Drop = ({ x, y, i }: { x: number; y: number; i: number }) => (
  <path className="drop" style={at(i)} d={`M${x} ${y}c9 15 13 21 13 28a13 13 0 0 1-26 0c0-7 4-13 13-28z`} fill="#8fd0f7" stroke="#fff" strokeWidth="2.5" />
);
const Note = ({ x, y, i }: { x: number; y: number; i: number }) => (
  <g className="tune" style={at(i)}>
    <path d={`M${x} ${y}v-46l30-8v44`} fill="none" stroke="#17213f" strokeWidth="6" strokeLinejoin="round" />
    <ellipse cx={x - 8} cy={y} rx="11" ry="8" fill="#17213f" /><ellipse cx={x + 22} cy={y - 10} rx="11" ry="8" fill="#17213f" />
  </g>
);

function Extras({ act }: { act: Act }) {
  if (act === 'sweat') return [[562, 130], [694, 134], [706, 216], [544, 214], [628, 112]].map(([x, y], i) => <Drop key={x} x={x} y={y} i={i} />);
  if (act === 'shrug') return <text className="ask-mark" x="850" y="190" fontSize="150" fontWeight="800" fill="#17213f">?</text>;
  if (act === 'dance' || act === 'sing') return [[330, 230], [930, 270], [400, 130], [880, 140]].map(([x, y], i) => <Note key={x} x={x} y={y} i={i} />);
  return null;
}

/** His comic self, over the film of him. He turns into it and back again. */
export function Comic() {
  const now = useSyncExternalStore(face.subscribe, face.read, () => null);
  if (!now) return null;
  const { act, run, leaving } = now;
  const { picture, x, y, size } = LOOKS[act];
  const image = { href: `/comic/${picture}.webp`, x, y, width: 672 * size, height: 760 * size };
  return (
    <div className="comic" key={run} data-act={act} data-leaving={leaving} aria-hidden="true">
      <svg viewBox="0 0 1280 720">
        <image href="/comic/room.webp" width="1280" height="720" />
        {act === 'shock' && <g className="rays">{Array.from({ length: 16 }, (_, i) => <path key={i} d="M625 250 560-700h130z" fill="#fff" opacity=".55" transform={`rotate(${i * 22.5} 625 250)`} />)}</g>}
        <g className="figure">
          <image {...image} />
          {act === 'shock' && (
            <>
              <clipPath id="jaw"><path d="M519 297c4 40 18 66 44 88 40 32 92 32 132 0 26-22 38-48 40-88z" /></clipPath>
              <g className="jaw"><image {...image} clipPath="url(#jaw)" /></g>
              {[[582, 208], [669, 207]].map(([cx, cy], i) => (
                <g className="eye" key={cx} style={{ transformOrigin: `${cx}px ${cy}px`, '--out': `${i ? 26 : -26}px` } as CSSProperties}>
                  <circle cx={cx} cy={cy} r="27" fill="#fff" stroke="#d9d4cf" strokeWidth="1.5" />
                  <circle cx={cx} cy={cy} r="9.500" fill="#6b3d22" /><circle cx={cx} cy={cy} r="5" fill="#120b07" /><circle cx={cx - 4} cy={cy - 4} r="2.500" fill="#fff" />
                </g>
              ))}
            </>
          )}
          {act === 'snack' && (
            <g className="cookie">
              <g className="bites">
                <circle cx="606" cy="392" r="44" fill="#c98b45" stroke="#a86d2e" strokeWidth="4" />
                {[[590, 376], [622, 384], [602, 404], [626, 410], [584, 402]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="6.500" fill="#4a2814" />)}
              </g>
              {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} className="crumb" style={at(i)} cx={596 + i * 12} cy="342" r="5" fill="#a86d2e" />)}
            </g>
          )}
          {act === 'sing' && (
            <g transform="rotate(-14 650 470)">
              <rect x="637" y="412" width="26" height="120" rx="11" fill="#23262f" /><circle cx="650" cy="398" r="27" fill="#aeb4c0" stroke="#7d8390" strokeWidth="4" />
            </g>
          )}
        </g>
        <Extras act={act} />
      </svg>
    </div>
  );
}
