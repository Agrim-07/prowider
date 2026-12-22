'use client';
import { useEffect, useState } from 'react';
import { ProviderMatrix } from '../../components/ProviderMatrix';
import { Avatar, Metric, PageTitle, Service } from '../../components/ui';
import type { Dashboard } from '../../lib/dashboard';

export default function Page() {
  const [f, setF] = useState({ q: '', service: 0, provider: 0, page: 1 });
  const [data, setData] = useState<Dashboard>();
  const [live, setLive] = useState(true);
  const change = (p: Partial<typeof f>) => setF((old) => ({ ...old, page: 1, ...p }));
  useEffect(() => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      if (!document.hidden) {
        try {
          const res = await fetch(`/api/dashboard?q=${encodeURIComponent(f.q)}&service=${f.service}&provider=${f.provider}&page=${f.page}`, { signal: abort.signal });
          if (!res.ok) throw new Error();
          setData(await res.json()); setLive(true);
        } catch { if (!abort.signal.aborted) setLive(false); }
      }
      if (!abort.signal.aborted) timer = setTimeout(poll, 4000);
    }
    poll();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [f]);

  const chosen = data?.providers.find((p) => p.id === f.provider);
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / 10));
  const sum = (k: 'used' | 'quota') => data?.providers.reduce((a, p) => a + p[k], 0) ?? 0;
  return (<>
    <PageTitle label="Neighbourhood overview" title="Provider dashboard" description="Keep track of your local providers, enquiries, and monthly quotas.">
      <p role="status" className="panel flex min-h-11 items-center gap-2 px-3 text-sm"><span data-tone={live ? 'sage' : 'rose'} className="rounded-full px-2 py-1 font-bold">{live ? '● Live' : '⚠ Offline'}</span>{live ? 'Listening for new leads' : 'Showing older data'}</p>
    </PageTitle>
    {!data ? <p className="panel p-6">{live ? 'Loading…' : 'Could not load. Retrying…'}</p> : <>
      <div className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric icon="users" tone="peach" title="Local providers" value={data.providers.length} detail="Across 3 services" />
        <Metric icon="inbox" tone="sage" title="Total enquiries" value={data.enquiries} detail={`${data.distributed} distributed`} />
        <Metric icon="pie" tone="sand" title="Quota remaining" value={`${sum('quota') - sum('used')} / ${sum('quota')}`} detail="Available lead slots" />
        <Metric icon="calendar" tone="sky" title="Quota period" value={new Date().toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })} detail="Resets monthly (UTC)" />
      </div>
      <h2 className="mb-3 font-display text-[1.65rem]">Provider matrix</h2>
      <ProviderMatrix providers={data.providers} selected={f.provider} onSelect={(provider) => change({ provider })} />
      <section className="panel mt-6 overflow-hidden" aria-label="Received leads">
        <div className="p-4 sm:p-5">
          {chosen && <div className="mb-4 flex flex-wrap items-center gap-3.5"><Avatar id={chosen.id} /><h3 className="font-display text-3xl">{chosen.name}</h3>{chosen.services.map((s) => <Service key={s} value={s} />)}</div>}
          <h2 className="mb-3 font-display text-[1.55rem]">Received leads <span className="rounded-full bg-soft px-2 py-1 font-sans text-xs font-bold text-muted">{data.count}</span></h2>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <input type="search" aria-label="Search leads" placeholder="Search name, mobile or city…" maxLength={100} className="field" value={f.q} onChange={(e) => change({ q: e.target.value })} />
            <select aria-label="Filter by service" className="field" value={f.service} onChange={(e) => change({ service: Number(e.target.value) })}>
              {['All services', 'Service 1', 'Service 2', 'Service 3'].map((n, i) => <option key={n} value={i}>{n}</option>)}</select>
          </div>
        </div>
        <ul className="divide-y divide-line border-t border-line">{data.leads.map((l) => (
          <li key={l.id} className="grid grid-cols-2 gap-2 px-4 py-3 text-sm sm:grid-cols-[1fr_.6fr_1.4fr_.8fr] sm:px-5">
            <div><p className="font-extrabold wrap-anywhere">{l.name}</p><p className="text-muted">{l.mobile}</p></div>
            <div><Service value={l.service} /></div>
            <div className="col-span-2 min-w-0 sm:col-span-1"><p className="font-bold wrap-anywhere">{l.city}</p><p className="text-muted wrap-anywhere">{l.description}</p></div>
            <div className="col-span-2 text-muted sm:col-span-1">{new Date(l.date).toLocaleString()}<span className="block">Providers {l.providers.join(', ')}</span></div>
          </li>))}</ul>
        {!data.leads.length && <p className="border-t border-line p-8 text-center text-muted">No leads match this view.</p>}
        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3 text-sm">
          <button type="button" className="btn" disabled={f.page <= 1} onClick={() => change({ page: f.page - 1 })}>Previous</button>
          <span>Page {f.page} of {pages}</span>
          <button type="button" className="btn" disabled={f.page >= pages} onClick={() => change({ page: f.page + 1 })}>Next</button>
        </div>
      </section>
    </>}
  </>);
}
