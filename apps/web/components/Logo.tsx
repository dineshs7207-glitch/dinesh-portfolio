import { isOriginal, jobs } from '@portfolio/profile';
import Image from 'next/image';

/** A company's mark on a white tile. The name is always written beside it. Without a picture it shows the first letters. */
export function Logo({ id }: { id: string }) {
  const letters = id === '7conserve' ? '7C' : isOriginal('jobs', id) ? undefined : jobs.find(({ logo }) => logo === id)?.company.split(/\s+/).slice(0, 2).map((word) => word[0]).join('') ?? '';
  return <span className="logo" data-logo={id} aria-hidden="true">{letters ?? <Image src={`/logos/${id}.webp`} alt="" width={96} height={96} />}</span>;
}
