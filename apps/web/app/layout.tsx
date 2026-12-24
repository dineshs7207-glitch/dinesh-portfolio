import '@fontsource-variable/hanken-grotesk';
import { person } from '@portfolio/profile';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const description = `Interview the AI version of ${person.name}, ${person.role}, by typing or talking. Then see the full portfolio.`;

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
      <body>{children}</body>
    </html>
  );
}
