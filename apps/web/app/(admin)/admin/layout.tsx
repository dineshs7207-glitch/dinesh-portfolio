import { Shell } from '@/components/admin/Shell';
import { Content } from '@/components/Content';
import { loadContent } from '@/lib/content';
import { ownerOnly } from '@/lib/owner';
import type { ReactNode } from 'react';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await ownerOnly();
  return <Content content={await loadContent()}><Shell>{children}</Shell></Content>;
}
