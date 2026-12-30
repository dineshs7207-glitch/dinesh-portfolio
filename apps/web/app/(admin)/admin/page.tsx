import '@fontsource-variable/outfit/wght.css';
import { City } from '@/components/admin/City';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';
import '../city.css';

export const metadata: Metadata = { title: 'City' };

export default async function Page() {
  await ownerOnly();
  return <City />;
}
