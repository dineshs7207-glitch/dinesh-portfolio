'use client';
import { projects } from '@portfolio/profile';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { lately } from '@/lib/at-hand';
import { conjure } from '@/lib/conjure';

/** The open project is in the address, so it can be shared and the back button closes it. */
export function useProjects() {
  const path = usePathname();
  const id = useSearchParams().get('project');
  const index = projects.findIndex((project) => project.id === id);
  const pushed = useRef(false);
  useEffect(() => {
    const opened = projects[index]?.id;
    if (opened) lately.project = opened;
    // Opened by hand: on a call he says something about it.
    if (opened && lately.opening !== opened) window.dispatchEvent(new CustomEvent('opened', { detail: opened }));
    lately.opening = undefined;
  }, [index]);
  const address = (next: string | null) => `${path}${next ? `?project=${next}` : ''}`;

  return {
    project: projects[index],
    open: (next: string) => {
      pushed.current = true;
      void conjure(() => window.history.pushState(null, '', address(next)));
    },
    close: () => {
      if (pushed.current) window.history.back();
      else window.history.replaceState(null, '', address(null));
      pushed.current = false;
    },
    step: (by: number) => conjure(() => window.history.replaceState(null, '', address(projects[(index + by + projects.length) % projects.length].id))),
  };
}
