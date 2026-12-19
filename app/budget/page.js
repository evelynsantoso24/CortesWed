'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rupiah } from '../../lib/format';
import { summarize } from '../../lib/calc';

export default function Budget() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState(null);
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [budget, setBudget] = useState(500000000);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [sc, it, ev, st] = await Promise.all([
      supabase.from('scenarios').select('*').order('created_at'),
      supabase.from('scenario_items').select('*, packages(*, vendors(event_id))'),
      supabase.from('events').select('*').order('position'),
      supabase.from('settings').select('*').maybeSingle(),
    ]);
    const failed = [sc, it, ev, st].find((r) => r.error);
    if (failed) return setError(failed.error.message);
    setScenarios(sc.data);
    setItems(it.data);
    setEvents(ev.data);
    if (st.data) setBudget(st.data.main_budget);
  }

  useEffect(() => { if (supabase) load(); }, []);

  async function saveBudget(e) {
    e.preventDefault();
    setError('');
    const value = Number(new FormData(e.target).get('budget'));
    const { error } = await supabase.from('settings').upsert({ main_budget: value }, { onConflict: 'owner' });
    if (error) return setError(error.message);
    setMessage('Budget utama tersimpan.');
    load();
  }

  async function create(e) {
    e.preventDefault();
    setError('');
    const name = new FormData(e.target).get('name').trim();
    const { data, error } = await supabase.from('scenarios').insert({ name }).select().single();
    if (error) return setError(error.message);
    router.push(`/budget/${data.id}`);
  }

  async function duplicate(s) {
    setError('');
    const { data, error } = await supabase.from('scenarios').insert({ name: `${s.name} (salinan)`, reserve_pct: s.reserve_pct }).select().single();
    if (error) return setError(error.message);
    const copy = items.filter((i) => i.scenario_id === s.id).map((i) => ({ scenario_id: data.id, package_id: i.package_id, payer: i.payer }));
    if (copy.length) {
      const res = await supabase.from('scenario_items').insert(copy);
      if (res.error) return setError(res.error.message);
    }
    load();
  }

  return (
    <main>
      <h1>Budget</h1>
      <p>Coba beberapa kombinasi vendor dan lihat mana yang masuk budget.</p>
      {error && <p className="error">{error}</p>}

      <form key={budget} onSubmit={saveBudget}>
        <label htmlFor="budget">Budget utama (Rp)</label>
        <input id="budget" name="budget" type="number" min="0" inputMode="numeric" defaultValue={budget} required />
        <button>Simpan budget</button>
      </form>
      {message && <p>{message}</p>}

      <h2>Skenario</h2>
      {!scenarios && !error && <p>Memuat...</p>}
      {scenarios?.length === 0 && <p className="muted">Belum ada skenario. Buat satu di bawah.</p>}
      <ul>
        {scenarios?.map((s) => {
          const sum = summarize(items.filter((i) => i.scenario_id === s.id), events, budget, s.reserve_pct);
          return (
            <li key={s.id}>
              <Link href={`/budget/${s.id}`}>
                <strong>{s.name}</strong>
                <small>Total {rupiah(sum.mainTotal)} dari {rupiah(budget)}</small>
                <span className={`badge ${sum.over ? 'dicoret' : 'dipilih'}`}>{sum.over ? `Lebih ${rupiah(-sum.remaining)}` : `Sisa ${rupiah(sum.remaining)}`}</span>
                {s.approved && <span className="badge shortlist">Disetujui</span>}
              </Link>
              <button type="button" className="link" onClick={() => duplicate(s)}>Duplikat skenario ini</button>
            </li>
          );
        })}
      </ul>

      <h2>Skenario baru</h2>
      <form onSubmit={create}>
        <input name="name" placeholder="Misalnya Hemat atau Impian" required />
        <button>Buat skenario</button>
      </form>
    </main>
  );
}
