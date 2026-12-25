'use client';
import { useState, type CSSProperties } from 'react';

type Look = { gown: string; shade: string; trim: string; cap: string; tassel: string };
/** Two ceremonies, two outfits: a black gown with a red hood, and a blue gown with a gold sash. */
const LOOKS: Record<'masters' | 'bachelors', Look> = {
  masters: { gown: '#23222b', shade: '#131219', trim: '#b3202c', cap: '#1a1922', tassel: '#e2b13c' },
  bachelors: { gown: '#2450a8', shade: '#183a80', trim: '#f0b429', cap: '#1d4391', tassel: '#ffffff' },
};
const CONFETTI = ['#e2b13c', '#b3202c', '#5b7df0', '#2f9e5c', '#ffffff'];

function Cap({ look }: { look: Look }) {
  return (
    <g>
      <path d="M-24 4v15c0 7 48 7 48 0V4z" fill={look.cap} />
      <path d="M0-16 46 0 0 16-46 0z" fill={look.cap} stroke="rgba(255,255,255,.35)" strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M0 0c16 2 30 3 34 6v16" fill="none" stroke={look.tassel} strokeWidth="2.500" strokeLinecap="round" />
      <path d="M31 21h6l2 13h-10z" fill={look.tassel} />
    </g>
  );
}

/** Him in a gown, throwing his cap with the rest of the class. */
export function Graduation({ degree }: { degree: 'masters' | 'bachelors' }) {
  const look = LOOKS[degree];
  const [throws, setThrows] = useState(0);
  return (
    <div className="ceremony" data-degree={degree}>
      <svg key={throws} viewBox="0 0 400 340" role="img" aria-label="A cartoon of me in a graduation gown, throwing my cap in the air">
        {Array.from({ length: 34 }, (_, i) => (
          <rect key={i} className="bit" x={(i * 97) % 400} y={-14} width={i % 3 ? 6 : 9} height={i % 2 ? 11 : 6} rx="1.500" fill={CONFETTI[i % 5]}
            style={{ '--n': i, '--drift': `${((i * 53) % 70) - 35}px`, '--still': `${30 + ((i * 71) % 250)}px` } as CSSProperties} />
        ))}
        {/* the class behind */}
        {[[48, 0.62, 0.1], [112, 0.5, 0.35], [292, 0.52, 0.22], [354, 0.62, 0.02]].map(([x, size, late]) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <g opacity=".5">
              <path d="M-40 340c0-46 14-66 40-66s40 20 40 66z" fill={look.shade} />
              <circle cx="0" cy="254" r="17" fill="#a87350" />
              <path d="M-17 252c0-26 34-26 34 0-8-9-26-9-34 0z" fill="#2a1d17" />
            </g>
            <g className="toss" style={{ '--late': `${late}s`, '--high': '-120px', '--turn': `${x < 200 ? -380 : 380}deg` } as CSSProperties}>
              <g transform={`translate(0 226) scale(${size})`} opacity=".85"><Cap look={look} /></g>
            </g>
          </g>
        ))}
        {/* him */}
        <g className="cheer">
          <g className="arm left"><path d="M158 252c-26-14-42-44-48-82l22-8c8 28 24 48 46 58z" fill={look.shade} /><circle cx="119" cy="158" r="12" fill="#a66d48" /></g>
          <g className="arm right"><path d="M242 252c26-14 42-44 48-82l-22-8c-8 28-24 48-46 58z" fill={look.shade} /><circle cx="281" cy="158" r="12" fill="#a66d48" /></g>
          <path d="M112 340c2-70 22-108 62-114h52c40 6 60 44 62 114z" fill={look.gown} />
          <path d="M200 236v104" stroke={look.shade} strokeWidth="3" />
          {degree === 'masters' ? (
            <>
              <path d="M170 224c-14 34-4 62 30 84 34-22 44-50 30-84l-12 2c8 26 2 44-18 60-20-16-26-34-18-60z" fill={look.trim} />
              <path d="M178 226c-8 28-2 46 22 64 24-18 30-36 22-64" fill="none" stroke="#fff" strokeWidth="3.500" />
              <path d="M128 280h22M126 296h23M250 280h22M251 296h23" stroke={look.trim} strokeWidth="6" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M168 226 190 340h-30l-14-106zM232 226l-22 114h30l14-106z" fill={look.trim} />
              <path d="M160 300h20M163 312h20M220 300h20M217 312h20" stroke={look.gown} strokeWidth="3" />
            </>
          )}
          <path d="M180 226h40l-20 22z" fill="#fff" />
          <path d="M186 200h28v22c0 12-28 12-28 0z" fill="#955f3d" />
          <g className="head">
            <ellipse cx="166" cy="166" rx="7" ry="11" fill="#a66d48" /><ellipse cx="234" cy="166" rx="7" ry="11" fill="#a66d48" />
            <path d="M166 150c0-30 16-42 34-42s34 12 34 42v18c0 26-18 42-34 42s-34-16-34-42z" fill="#b57a53" />
            <path d="M166 164c3 10 8 13 14 12 6-6 34-6 40 0 6 1 11-2 14-12v8c0 26-18 42-34 42s-34-16-34-42z" fill="#231814" />
            <path d="M184 183c8 13 24 13 32 0-9 4-23 4-32 0z" fill="#fff" />
            <path d="M176 157c3-5 11-5 14 0M210 157c3-5 11-5 14 0" fill="none" stroke="#231814" strokeWidth="3.500" strokeLinecap="round" />
            <path d="M174 146c5-4 12-4 17-1M209 145c5-3 12-3 17 1" fill="none" stroke="#231814" strokeWidth="4" strokeLinecap="round" />
            <path d="M200 156v11c-1 3-5 3-6 1" fill="none" stroke="#8b5535" strokeWidth="2.500" strokeLinecap="round" />
            <g fill="#1d1411"><circle cx="170" cy="134" r="12" /><circle cx="176" cy="117" r="14" /><circle cx="191" cy="107" r="15" /><circle cx="209" cy="106" r="15" /><circle cx="224" cy="116" r="14" /><circle cx="230" cy="133" r="12" /><circle cx="186" cy="125" r="9" /><circle cx="200" cy="121" r="10" /><circle cx="215" cy="125" r="9" /></g>
          </g>
        </g>
        <g className="toss main" style={{ '--late': '.12s', '--high': '-34px', '--turn': '360deg' } as CSSProperties}>
          <g transform="translate(200 62) scale(1.15)"><Cap look={look} /></g>
        </g>
      </svg>
      <button type="button" className="btn" onClick={() => setThrows(throws + 1)}>Throw it again</button>
    </div>
  );
}
