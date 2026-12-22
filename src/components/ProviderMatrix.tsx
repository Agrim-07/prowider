import type { Provider } from '../lib/dashboard';

export function ProviderMatrix({ providers, selected, onSelect }: { providers: Provider[]; selected: number; onSelect: (id: number) => void }) {
  return (
    <ul className="panel grid gap-px overflow-hidden bg-line sm:grid-cols-2 lg:grid-cols-4">
      {providers.map((p) => {
        const left = Math.max(p.quota - p.used, 0);
        return (
          <li key={p.id} className="bg-paper">
            <button type="button" aria-pressed={selected === p.id} onClick={() => onSelect(selected === p.id ? 0 : p.id)}
              aria-label={`${p.name}, services ${p.services.join(' and ')}: ${left} of ${p.quota} leads left, ${p.used} used this cycle, ${p.total} received in total${p.active ? '' : ', inactive'}. Show leads`}
              className="h-full w-full p-4 text-left hover:bg-soft focus-visible:-outline-offset-4! aria-pressed:bg-selected">
              <span className="flex justify-between font-bold">{p.name}<span aria-hidden>↗</span></span>
              <span className="block text-sm text-muted">Services {p.services.join(' & ')}{p.active ? '' : ' · Inactive'}</span>
              <span className="block font-display text-6xl tabular-nums">{String(left).padStart(2, '0')}<span className="font-sans text-sm text-muted"> / {p.quota} left</span></span>
              <span aria-hidden className="my-2 flex gap-1">{Array.from({ length: p.quota }, (_, i) => (
                <span key={i} data-seg={i < left ? 'left' : 'used'} className={`h-2 flex-1 border ${i < left ? 'border-accent-text bg-accent-text' : 'border-muted'}`} />))}</span>
              <span className="block text-sm text-muted">{p.used} used this cycle · {p.total} total</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
