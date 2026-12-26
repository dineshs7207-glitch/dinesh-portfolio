import { ZivaRoom } from '@/components/admin/ZivaRoom';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Ziva' };

export default async function Page() {
  await ownerOnly();
  return <ZivaRoom />;
}
