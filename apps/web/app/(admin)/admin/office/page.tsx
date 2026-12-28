import { Office } from '@/components/admin/Office';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Office' };

export default async function Page() {
  await ownerOnly();
  return <Office />;
}
