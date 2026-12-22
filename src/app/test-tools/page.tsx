'use client';
import { useState } from 'react';
import { PageTitle } from '../../components/ui';
const actions = { lead1: 'Generate 1 lead', lead10: '10 at once', lead20: '20 at once', success: 'Successful payment',
  failed: 'Failed payment', duplicate: 'Duplicate webhook', invalid: 'Invalid signature', quotas: 'View quotas',
  pending: 'View pending', retry: 'Retry allocations',
  failNotify: 'Lead with failed notification', failures: 'View failed notifications', retryNotify: 'Retry notifications' };
const groups: [string, string, (keyof typeof actions)[]][] = [
  ['Generate leads', 'Synthetic enquiries, subject to the real rules.', ['lead1', 'lead10', 'lead20']],
  ['Payment webhooks', 'Simulate each kind of gateway event.', ['success', 'failed', 'duplicate', 'invalid']],
  ['Provider quotas and pending work', 'Inspect and retry allocations.', ['quotas', 'pending', 'retry']],
  ['Notifications', 'Simulated delivery and recovery.', ['failNotify', 'failures', 'retryNotify']]];
export default function Page() {
  const [providerId, setProvider] = useState(1);
  const [output, setOutput] = useState('No operation yet.');
  const [busy, setBusy] = useState(false);
  async function run(action: string) {
    setBusy(true); setOutput('Running…');
    try {
      const res = await fetch('/api/test-tools', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, providerId }) });
      setOutput(`${res.ok ? 'Done' : 'Failed'}\n${JSON.stringify(await res.json(), null, 2)}`);
    } catch { setOutput('Failed: could not reach the server.'); }
    setBusy(false);
  }
  return (<>
    <PageTitle label="Operations" title="Test tools" description="Check allocation, payments and recovery. These create real records." />
    <div className="grid gap-5 md:grid-cols-2">{groups.map(([title, text, keys]) => <section key={title} className="panel p-5">
      <h2 className="font-display text-2xl">{title}</h2><p className="mb-4 text-sm text-muted">{text}</p>
      {title === 'Payment webhooks' && <label className="mb-3 block text-sm font-bold">Provider <select className="field" value={providerId} onChange={(e) => setProvider(Number(e.target.value))}>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <option key={i}>{i}</option>)}</select></label>}
      <div className="flex flex-wrap gap-2">{keys.map((k) => <button type="button" key={k} disabled={busy} className="btn" onClick={() => run(k)}>{actions[k]}</button>)}</div>
    </section>)}</div>
    <h2 className="mt-6 mb-2 font-display text-2xl">Result</h2>
    <p role="status" className="font-bold">{busy ? 'Running…' : output.split('\n')[0]}</p>
    <pre tabIndex={0} aria-label="Result details" className="panel max-h-96 overflow-auto p-4 text-sm">{output}</pre>
  </>);
}
