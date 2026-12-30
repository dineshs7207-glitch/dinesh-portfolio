import { Town } from '@/components/Town';
import { loadContent } from '@/lib/content';
import { person } from '@portfolio/profile';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  return { title: 'City', description: `The portfolio of ${person.name} as a small city: projects, experience, skills, videos and links are buildings you can go into.` };
}

export default function Page() {
  return <Suspense><Town /></Suspense>;
}
