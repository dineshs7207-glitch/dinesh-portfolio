import { Overview } from '@/components/admin/Overview';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Overview' };

export default async function Page() {
  await ownerOnly();
  return <Overview />;
}
