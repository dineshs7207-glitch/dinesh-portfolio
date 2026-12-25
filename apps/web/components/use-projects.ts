'use client';
import { projects } from '@portfolio/profile';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { lately } from '@/lib/at-hand';

/** The open project is in the address, so it can be shared and the back button closes it. */
export function useProjects() {
  const path = usePathname();
  const id = useSearchParams().get('project');
  const index = projects.findIndex((project) => project.id === id);
  const pushed = useRef(false);
  useEffect(() => {
    if (index >= 0) lately.project = projects[index].id;
  }, [index]);
  const address = (next: string | null) => `${path}${next ? `?project=${next}` : ''}`;

  return {
    project: projects[index],
    open: (next: string) => {
      pushed.current = true;
      window.history.pushState(null, '', address(next));
    },
    close: () => {
      if (pushed.current) window.history.back();
      else window.history.replaceState(null, '', address(null));
      pushed.current = false;
    },
    step: (by: number) => window.history.replaceState(null, '', address(projects[(index + by + projects.length) % projects.length].id)),
  };
}
