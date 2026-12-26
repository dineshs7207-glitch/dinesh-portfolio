import { TalkRoom } from '@/components/TalkRoom';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: "Let's talk" };

export default function Talk() {
  return <TalkRoom />;
}
