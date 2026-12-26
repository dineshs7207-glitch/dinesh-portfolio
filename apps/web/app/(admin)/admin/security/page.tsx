import { Security } from '@/components/admin/Security';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Security' };

export default async function Page() {
  await ownerOnly();
  return <Security />;
}
