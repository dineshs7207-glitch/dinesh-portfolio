import { InterviewRoom } from '@/components/InterviewRoom';
import { projects } from '@portfolio/profile';

/** `/?ask=<project id>` opens the room with that project's question already asked. */
export default async function Home({ searchParams }: { searchParams: Promise<{ ask?: string }> }) {
  const { ask } = await searchParams;
  return <InterviewRoom openingQuestion={projects.find((p) => p.id === ask)?.question} />;
}
