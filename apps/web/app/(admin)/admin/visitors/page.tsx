import { Visitors } from '@/components/admin/Visitors';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Visitors' };

export default async function Page() {
  await ownerOnly();
  return <Visitors />;
}
