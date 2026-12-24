import '@fontsource-variable/hanken-grotesk';
import { StageProvider } from '@/components/Stage';
import { person } from '@portfolio/profile';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const description = `Talk to the AI version of ${person.name}, ${person.role}, by message or on a call. Then try the projects in the portfolio.`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: `${person.name}, ${person.role}`, template: `%s | ${person.name}` },
  description,
  icons: '/face.jpg',
  openGraph: { title: `${person.name}, ${person.role}`, description, images: ['/room.jpg'] },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StageProvider>{children}</StageProvider>
      </body>
    </html>
  );
}
