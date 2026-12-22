'use client';
import { useState, type FormEvent } from 'react';
import { Icon, PageTitle } from '../../components/ui';

const fields = [['name', 'Customer name', 'e.g. Jamie Harper'], ['mobile', 'Mobile number', '10 digits'], ['city', 'City', 'e.g. Agra'],
  ['serviceId', 'Service', ''], ['description', 'Description', 'A short description of the help you need…']];
export default function Page() {
  const [result, setResult] = useState<{ tone: string; text: string }>();
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, d = Object.fromEntries(new FormData(form));
    setBusy(true); setResult(undefined); setErrors({});
    try {
      const res = await fetch('/api/enquiries', { method: 'POST', body: JSON.stringify({ ...d, serviceId: Number(d.serviceId) }) });
      const body = await res.json();
      if (res.status === 400) {
        const found = body.errors.fieldErrors as Record<string, string[]>;
        setErrors(found); setResult({ tone: 'rose', text: 'Please correct the marked fields.' });
        (form.elements.namedItem(Object.keys(found)[0]) as HTMLElement | null)?.focus();
      } else if (res.ok) {
        form.reset();
        setResult(res.status === 201 ? { tone: 'sage', text: '✓ Sent to three providers.' } : { tone: 'sand', text: 'Saved. Provider allocation is pending.' });
      } else setResult({ tone: 'rose', text: body.error });
    } catch { setResult({ tone: 'rose', text: 'Something went wrong. Please try again.' }); }
    setBusy(false);
  }
  return (<>
    <PageTitle label="Local help" title="Request a service" description="Tell us what you need and we’ll match you with local providers." />
    <div className="grid max-w-5xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form noValidate onSubmit={submit} className="panel space-y-4 p-4 sm:p-6">
        <div><h2 className="font-display text-2xl">Your enquiry</h2><p className="text-sm text-muted">All fields are required.</p></div>
        <div role="status">{result && <p data-tone={result.tone} className="rounded-xl p-3 text-sm font-semibold">{result.text}</p>}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label, placeholder]) => {
            const props = { id: key, name: key, placeholder, required: true, className: 'field', 'aria-invalid': !!errors[key], 'aria-describedby': errors[key] ? `${key}-error` : undefined };
            return (<div key={key} className={key === 'description' ? 'sm:col-span-2' : ''}>
              <label htmlFor={key} className="mb-1.5 block text-sm font-bold">{label}</label>
              {key === 'serviceId' ? <select {...props}>{[1, 2, 3].map((s) => <option key={s} value={s}>Service {s}</option>)}</select>
                : key === 'description' ? <textarea {...props} rows={4} maxLength={2000} className="field py-2" />
                : <input {...props} inputMode={key === 'mobile' ? 'numeric' : undefined} maxLength={key === 'mobile' ? 10 : 100} />}
              {errors[key] && <p id={`${key}-error`} className="mt-1 text-sm font-semibold text-error">{errors[key][0]}</p>}
            </div>);
          })}
        </div>
        <button type="submit" disabled={busy} className="btn primary">{busy ? 'Sending…' : 'Submit enquiry →'}</button>
      </form>
      <aside className="panel p-5"><span data-tone="peach" className="grid size-10 place-items-center rounded-xl"><Icon name="home" /></span>
        <h2 className="mt-3 font-display text-2xl">What happens next?</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm text-muted"><li>Choose the service that fits your request.</li><li>We match your request to three eligible providers, subject to quota.</li><li>Confirmed matches appear in the provider dashboard.</li></ol></aside>
    </div>
  </>);
}
