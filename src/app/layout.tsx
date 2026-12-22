import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import './globals.css';
import type { ReactNode } from 'react';
import { Header } from '../components/Header';

export const metadata = { title: 'Prowider', description: 'Local service enquiries matched with providers.' };
const theme = "try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'system'}catch(e){}";
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body className="font-sans"><Header /><main className="mx-auto max-w-[1360px] px-4 py-7 sm:px-8">{children}</main></body>
    </html>
  );
}
