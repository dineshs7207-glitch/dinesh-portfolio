import { Computers } from '@/components/admin/Computers';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Computers' };

export default async function Page() {
  await ownerOnly();
  return <Computers />;
}
