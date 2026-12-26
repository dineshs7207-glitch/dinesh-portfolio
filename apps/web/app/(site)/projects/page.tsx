import { AllProjects } from '@/components/AllProjects';
import { Buddy } from '@/components/Buddy';
import { person, projects } from '@portfolio/profile';
import { loadContent } from '@/lib/content';
import type { Metadata } from 'next';
import { Suspense } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  return { title: 'All projects', description: `${projects.length} projects by ${person.name}, each with screenshots and something to try.` };
}

export default function Page() {
  return (
    <div id="site" className="all-projects">
      <div className="wrap">
        <Suspense><AllProjects /></Suspense>
      </div>
      <Buddy />
    </div>
  );
}
