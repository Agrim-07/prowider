'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon, type Glyph } from './ui';

const routes: [string, string, Glyph][] = [['/dashboard', 'Dashboard', 'grid'], ['/request-service', 'Request service', 'form'], ['/test-tools', 'Test tools', 'flask']];
const themes = ['system', 'light', 'dark'];
export function Header() {
  const path = usePathname();
  const [theme, setTheme] = useState('system');
  useEffect(() => setTheme(document.documentElement.dataset.theme ?? 'system'), []);
  function next() {
    const t = themes[(themes.indexOf(theme) + 1) % 3];
    setTheme(t); document.documentElement.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch {}
  }
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-5 px-4 sm:px-8 lg:h-[72px]">
        <Link href="/dashboard" prefetch={false} className="my-2 flex min-h-11 items-center gap-2.5 rounded-lg text-[1.65rem] font-extrabold tracking-[-.055em]">
          <span className="grid size-9 place-items-center rounded-xl bg-accent text-white"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3.5 11 8.5-7 8.5 7M6 10v9h12v-9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 16.7 9.6 14.4a1.55 1.55 0 0 1 2.2-2.2l.2.2.2-.2a1.55 1.55 0 0 1 2.2 2.2L12 16.7Z" fill="currentColor"/></svg></span>Prowider
        </Link>
        <nav aria-label="Main navigation" className="order-last flex w-full justify-between gap-1 border-t border-line py-1.5 sm:justify-center lg:order-none lg:w-auto lg:border-0">
          {routes.map(([href, title, icon]) => <Link key={href} href={href} prefetch={false} aria-current={path === href ? 'page' : undefined}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-muted hover:bg-soft aria-[current=page]:bg-selected aria-[current=page]:text-accent-text sm:px-3.5"><Icon name={icon} size={16} />{title}</Link>)}
        </nav>
        <button type="button" className="btn capitalize" aria-label={`Theme: ${theme}. Change theme`} onClick={next}><Icon name="sun" size={18} /><span className="hidden sm:inline">{theme}</span></button>
      </div>
    </header>
  );
}
