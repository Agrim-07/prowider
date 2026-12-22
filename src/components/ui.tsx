import type { ReactNode } from 'react';

const paths = {
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z', form: 'M6 3h9l4 4v14H5V3zm8 0v5h5M8 12h8m-8 4h8',
  flask: 'M9 3h6m-5 0v7L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M8 15h8', inbox: 'M3 13l3-8h12l3 8v6H3zm0 0h5l2 3h4l2-3h5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M15 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4', pie: 'M12 3a9 9 0 1 0 9 9h-9z', home: 'm3 10 9-7 9 7v10H3zM9 20v-6h6v6',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
};
export type Glyph = keyof typeof paths;
export const Icon = ({ name, size = 19 }: { name: Glyph; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
);
const tones = ['peach', 'sage', 'sand', 'sky', 'rose'];
export const Avatar = ({ id }: { id: number }) => <span data-tone={tones[(id - 1) % 5]} aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl text-lg font-extrabold">P{id}</span>;
export const Service = ({ value }: { value: number }) => <span data-tone={['peach', 'sky', 'sage'][value - 1]} className="inline-flex w-max rounded-full px-2.5 py-1 text-xs font-bold">Service {value}</span>;
export const PageTitle = ({ label, title, description, children }: { label: string; title: string; description: string; children?: ReactNode }) => (
  <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
    <div><p className="mb-2 text-sm font-extrabold tracking-[.11em] text-accent-text uppercase">{label}</p>
      <h1 className="font-display text-[2.65rem] leading-[1.06] tracking-[-.045em] sm:text-[3.35rem]">{title}</h1>
      <p className="mt-2 text-muted">{description}</p></div>{children}
  </div>
);
export const Metric = ({ icon, tone, title, value, detail }: { icon: Glyph; tone: string; title: string; value: string | number; detail: string }) => (
  <div className="panel flex items-start gap-3 p-3.5 sm:p-4">
    <span data-tone={tone} className="hidden size-10 shrink-0 place-items-center rounded-xl sm:grid"><Icon name={icon} /></span>
    <div><p className="text-sm font-semibold text-muted">{title}</p><p className="mt-1 text-xl font-extrabold tracking-tight sm:text-[1.65rem]">{value}</p><p className="text-sm text-muted">{detail}</p></div>
  </div>
);
