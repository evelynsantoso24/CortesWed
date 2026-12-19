'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { PAYER, rupiah } from '../../../lib/format';
import { itemCost, summarize } from '../../../lib/calc';

export default function Skenario() {
  const { id } = useParams();
  const router = useRouter();
  const [sc, setSc] = useState(null);
  const [items, setItems] = useState([]);
  const [events, setEvents] = useState([]);
  const [cats, setCats] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [budget, setBudget] = useState(500000000);
  const [error, setError] = useState('');

  async function load() {
    const [s, i, e, c, v, st] = await Promise.all([
      supabase.from('scenarios').select('*').eq('id', id).single(),
      supabase.from('scenario_items').select('*, packages(*, vendors(*))').eq('scenario_id', id),
      supabase.from('events').select('*').order('position'),
      supabase.from('categories').select('*').order('name'),
      supabase.from('vendors').select('*, packages(*)').neq('status', 'dicoret').order('name'),
      supabase.from('settings').select('*').maybeSingle(),
    ]);
    const failed = [s, i, e, c, v, st].find((r) => r.error);
    if (failed) return setError(failed.error.message);
    setSc(s.data); setItems(i.data); setEvents(e.data); setCats(c.data); setVendors(v.data);
    if (st.data) setBudget(st.data.main_budget);
  }

  useEffect(() => { if (supabase) load(); }, [id]);

  const selectedFor = (ev, cat) =>
    items.find((it) => it.packages.vendors.event_id === ev.id && it.packages.vendors.category_id === cat.id);

  async function pick(ev, cat, packageId) {
    setError('');
    const old = selectedFor(ev, cat);
    if (old) {
      const { error } = await supabase.from('scenario_items').delete().eq('id', old.id);
      if (error) return setError(error.message);
    }
    if (packageId) {
      const { error } = await supabase.from('scenario_items').insert({ scenario_id: Number(id), package_id: Number(packageId) });
      if (error) return setError(error.message);
    }
    load();
  }

  async function setPayer(item, payer) {
    const { error } = await supabase.from('scenario_items').update({ payer }).eq('id', item.id);
    if (error) return setError(error.message);
    load();
  }

  async function saveReserve(e) {
    e.preventDefault();
    const { error } = await supabase.from('scenarios').update({ reserve_pct: Number(new FormData(e.target).get('pct')) }).eq('id', id);
    if (error) return setError(error.message);
    load();
  }

  async function toggleApproved() {
    if (!sc.approved) {
      const r = await supabase.from('scenarios').update({ approved: false }).neq('id', id);
      if (r.error) return setError(r.error.message);
    }
    const { error } = await supabase.from('scenarios').update({ approved: !sc.approved }).eq('id', id);
    if (error) return setError(error.message);
    load();
  }

  async function remove() {
    if (!window.confirm('Hapus skenario ini?')) return;
    const { error } = await supabase.from('scenarios').delete().eq('id', id);
    if (error) return setError(error.message);
    router.push('/budget');
  }

  if (!sc) return <main><Link href="/budget">← Budget</Link>{error ? <p className="error">{error}</p> : <p>Memuat...</p>}</main>;

  const sum = summarize(items, events, budget, sc.reserve_pct);
  const mainRows = sum.rows.filter((r) => r.event.in_main_budget);
  const otherRows = sum.rows.filter((r) => !r.event.in_main_budget);

  return (
    <main>
      <Link href="/budget">← Budget</Link>
      <h1>{sc.name}</h1>
      {error && <p className="error">{error}</p>}

      <section className={`summary ${sum.over ? 'over' : 'ok'}`}>
        <div className="big">{sum.over ? `Lebih ${rupiah(-sum.remaining)}` : `Sisa ${rupiah(sum.remaining)}`}</div>
        <div>Total {rupiah(sum.mainTotal)} dari budget {rupiah(budget)}</div>
        <table>
          <tbody>
            {mainRows.map((r) => <tr key={r.event.id}><td>{r.event.name}</td><td>{rupiah(r.subtotal)}</td></tr>)}
            <tr><td>Dana cadangan ({sc.reserve_pct}%)</td><td>{rupiah(sum.reserve)}</td></tr>
            <tr className="total"><td>Total budget utama</td><td>{rupiah(sum.mainTotal)}</td></tr>
          </tbody>
        </table>
        {otherRows.length > 0 && (
          <table>
            <tbody>
              {otherRows.map((r) => (
                <tr key={r.event.id}>
                  <td>{r.event.name} (di luar budget utama)</td>
                  <td>{rupiah(r.subtotal)}{r.event.own_budget ? ` dari ${rupiah(r.event.own_budget)}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <table>
          <tbody>
            {Object.entries(PAYER).map(([k, label]) => <tr key={k}><td>{label}</td><td>{rupiah(sum.payers[k])}</td></tr>)}
          </tbody>
        </table>
        <small>Total per pihak tidak termasuk dana cadangan.</small>
      </section>

      <form className="inline" onSubmit={saveReserve} key={sc.reserve_pct}>
        <label htmlFor="pct">Dana cadangan (%)</label>
        <input id="pct" name="pct" type="number" min="0" max="100" step="0.5" defaultValue={sc.reserve_pct} />
        <button>Simpan</button>
      </form>
      <button type="button" className={sc.approved ? 'chip on' : 'chip'} onClick={toggleApproved}>
        {sc.approved ? 'Disetujui bersama pasangan (klik untuk batal)' : 'Tandai disetujui bersama pasangan'}
      </button>

      <h2>Pilih paket</h2>
      {events.map((ev) => {
        const catsHere = cats.filter((c) => vendors.some((v) => v.event_id === ev.id && v.category_id === c.id) || selectedFor(ev, c));
        return (
          <section key={ev.id}>
            <h3>{ev.name}{ev.guests ? `, ${ev.guests} tamu` : ''}</h3>
            {catsHere.length === 0 && <p className="muted small">Belum ada vendor di acara ini.</p>}
            {catsHere.map((c) => {
              const sel = selectedFor(ev, c);
              const options = vendors.filter((v) => v.event_id === ev.id && v.category_id === c.id).flatMap((v) => v.packages.map((p) => ({ v, p })));
              if (sel && !options.some((o) => o.p.id === sel.package_id)) options.push({ v: sel.packages.vendors, p: sel.packages });
              return (
                <div key={c.id} className="pick">
                  <label>{c.name}</label>
                  <select value={sel?.package_id ?? ''} onChange={(e) => pick(ev, c, e.target.value)}>
                    <option value="">Belum dipilih</option>
                    {options.map(({ v, p }) => <option key={p.id} value={p.id}>{v.name}, {p.name}, {rupiah(itemCost(p, ev.guests))}</option>)}
                  </select>
                  {sel && (
                    <select value={sel.payer} onChange={(e) => setPayer(sel, e.target.value)} aria-label="Penanggung biaya">
                      {Object.entries(PAYER).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </select>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
      <p className="center"><button type="button" className="link" onClick={remove}>Hapus skenario</button></p>
    </main>
  );
}
