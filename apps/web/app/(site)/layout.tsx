import '@fontsource-variable/hanken-grotesk';
import '@fontsource/bebas-neue/latin-400.css';
import { Content } from '@/components/Content';
import { StageProvider } from '@/components/Stage';
import { Visit } from '@/components/Visit';
import { loadContent } from '@/lib/content';
import { currentVideos } from '@/lib/videos';
import { person } from '@portfolio/profile';
import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  await loadContent();
  const description = `Talk to the AI version of ${person.name}, ${person.role}, by message or on a call. Then try the projects in the portfolio.`;
  return {
    metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
    title: { default: `${person.name}, ${person.role}`, template: `%s | ${person.name}` },
    description,
    icons: '/face.jpg',
    openGraph: { title: `${person.name}, ${person.role}`, description, images: ['/room.jpg'] },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const content = await loadContent();
  return (
    <html lang="en">
      <body>
        <Content content={content} videos={currentVideos()}>
          <StageProvider>
            {children}
            <Suspense><Visit /></Suspense>
          </StageProvider>
        </Content>
      </body>
    </html>
  );
}
