import { person } from '@portfolio/profile';
import Image from 'next/image';

export type Mode = 'ready' | 'listening' | 'thinking' | 'speaking';

/** Dinesh on the sofa. A photo for now; `mode` is where listening and talking video will switch. */
export function Avatar({ mode, sizes = '(max-width: 860px) 400vw, 100vw' }: { mode: Mode; sizes?: string }) {
  return (
    <div className="photo" data-pose={mode === 'speaking' ? 'talking' : 'listening'}>
      <Image src="/room.jpg" alt={`${person.name} in a navy shirt, seated on a white sofa and facing you`} fill priority sizes={sizes} draggable={false} />
    </div>
  );
}
