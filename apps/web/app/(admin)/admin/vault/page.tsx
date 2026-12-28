import { Vault } from '@/components/admin/Vault';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Vault' };

export default async function Page() {
  await ownerOnly();
  return <Vault />;
}
