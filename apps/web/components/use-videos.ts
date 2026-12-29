'use client';
import { videos } from '@portfolio/profile';
import { usePathname, useSearchParams } from 'next/navigation';
import { useRef } from 'react';
import { conjure } from '@/lib/conjure';
import { softly } from '@/lib/softly';

/** The video that is playing is in the address, so it can be shared and the back button closes it. */
export function useVideos() {
  const path = usePathname();
  const id = useSearchParams().get('video');
  const index = videos.findIndex((video) => video.id === id);
  const pushed = useRef(false);
  const address = (next: string | null) => `${path}${next ? `?video=${next}` : ''}`;
  const swap = (next: string) => softly(() => window.history.replaceState(null, '', address(next)));
  return {
    video: videos[index],
    open: (next: string) => {
      pushed.current = true;
      void conjure(() => window.history.pushState(null, '', address(next)));
    },
    close: () => {
      if (pushed.current) window.history.back();
      else window.history.replaceState(null, '', address(null));
      pushed.current = false;
    },
    swap,
    step: (by: number) => swap(videos[(index + by + videos.length) % videos.length].id),
  };
}
