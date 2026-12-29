import qrcode from 'qrcode-generator';

const EYE = 7;
/** An address as a code to scan, in dots, with a mark in the middle. It allows for a quarter of it to be covered. */
export function Qr({ text, mark }: { text: string; mark: string }) {
  const code = qrcode(0, 'H');
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  const eyes = [[0, 0], [size - EYE, 0], [0, size - EYE]];
  const hole = Math.floor(size * 0.13);
  const inEye = (x: number, y: number) => eyes.some(([a, b]) => x >= a && x < a + EYE && y >= b && y < b + EYE);
  const inHole = (x: number, y: number) => Math.abs(x - (size - 1) / 2) <= hole && Math.abs(y - (size - 1) / 2) <= hole;
  let dots = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x) && !inEye(x, y) && !inHole(x, y)) dots += `M${x + 0.04} ${y + 0.5}a.46 .46 0 1 1 .92 0a.46 .46 0 1 1-.92 0`;
  const logo = hole * 2 - 0.4;
  return (
    <svg className="qr" viewBox={`-2 -2 ${size + 4} ${size + 4}`} aria-hidden="true">
      <path d={dots} />
      {eyes.map(([x, y]) => <g key={`${x},${y}`}><rect className="ring" x={x + 0.5} y={y + 0.5} width={EYE - 1} height={EYE - 1} rx="1.9" /><rect x={x + 2} y={y + 2} width="3" height="3" rx=".9" /></g>)}
      <svg x={(size - logo) / 2} y={(size - logo) / 2} width={logo} height={logo} viewBox="0 0 16 16"><path d={mark} /></svg>
    </svg>
  );
}
