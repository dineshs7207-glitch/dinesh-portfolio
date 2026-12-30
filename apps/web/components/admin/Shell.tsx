'use client';
import { person } from '@portfolio/profile';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { ask } from '@/lib/admin';
import { LOGO } from '@/lib/logo';
import { Browser } from './Browser';
import { ZivaCorner } from './ZivaCorner';

const PAGES = [['/admin', 'City'], ['/admin/today', 'Today'], ['/admin/ziva', 'Ziva'], ['/admin/office', 'Office'], ['/admin/portfolio', 'Portfolio'], ['/admin/visitors', 'Visitors'], ['/admin/computers', 'Computers'], ['/admin/vault', 'Vault'], ['/admin/security', 'Security']] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [path]);
  const here = PAGES.find(([href]) => href === path)?.[1] ?? 'Menu';

  const links = (
    <>
      {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === path ? 'page' : undefined}>{name}</Link>)}
      <a href="/" target="_blank" rel="noreferrer">See my site</a>
      <button type="button" onClick={() => void ask('sign-out', 'POST').catch(() => undefined).then(() => location.assign('/adminlogin'))}>Sign out</button>
    </>
  );
  return (
    <div className="shell" data-city={path === '/admin'}>
      <a className="skip" href="#main">Skip to the page</a>
      <header className="top">
        <b className="brand"><svg viewBox="-4 -4 298 328" aria-hidden="true">{LOGO.map((path) => <path key={path} d={path} />)}</svg>{person.name}</b>
        <nav className="wide" aria-label="Admin">{links}</nav>
        <details className="menu" ref={menu}>
          <summary>{here}<i aria-hidden="true" /></summary>
          <nav aria-label="Admin menu">{links}</nav>
        </details>
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      <Browser />
      <ZivaCorner />
    </div>
  );
}
