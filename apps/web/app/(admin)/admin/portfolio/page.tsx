import { Editor } from '@/components/admin/Editor';
import { ownerOnly } from '@/lib/owner';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Portfolio' };

export default async function Page() {
  await ownerOnly();
  return <Editor />;
}
