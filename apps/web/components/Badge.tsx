import { isOriginal, type Certificate } from '@portfolio/profile';
import Image from 'next/image';

/** A certificate's badge, or its first letters when it has no picture. */
export function Badge({ item, size, alt = '' }: { item: Certificate; size: number; alt?: string }) {
  const src = item.image ?? (isOriginal('certifications', item.id) ? `/badges/${item.id}.webp` : undefined);
  if (src) return <Image src={src} alt={alt} width={size} height={size} />;
  return <span className="no-badge" style={{ width: size, height: size, fontSize: size / 3 }} aria-hidden="true">{item.issuer.split(/\s+/).slice(0, 2).map((word) => word[0]).join('')}</span>;
}
