import Image from 'next/image';

/** A company's mark on a white tile. The name is always written beside it. 7Conserve has no website to take one from. */
export function Logo({ id }: { id: string }) {
  return <span className="logo" data-logo={id} aria-hidden="true">{id === '7conserve' ? '7C' : <Image src={`/logos/${id}.webp`} alt="" width={96} height={96} />}</span>;
}
