import '@fontsource/chakra-petch/latin-400.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-600.css';
import '@fontsource/chakra-petch/latin-ext-500.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './admin.css';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s | Admin' }, robots: { index: false, follow: false }, icons: '/face.jpg' };
export const viewport: Viewport = { themeColor: '#04141a' };

export default function AdminRoot({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
