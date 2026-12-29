import { AllVideos } from '@/components/Videos';
import { Buddy } from '@/components/Buddy';
import { channel, person } from '@portfolio/profile';
import { loadContent } from '@/lib/content';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  return { title: 'Videos', description: `Videos and shorts by ${person.name}. ${channel.about}` };
}

export default function Page() {
  return (
    <div id="site" className="all-projects">
      <div className="wrap">
        <Suspense><AllVideos /></Suspense>
      </div>
      <Buddy />
    </div>
  );
}
