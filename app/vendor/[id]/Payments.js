'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { rupiah } from '../../../lib/format';

export default function Payments({ packages }) {
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState('');
  const ids = packages.map((p) => p.id);

  async function load() {
    if (!ids.length) return setPayments([]);
    const { data, error } = await supabase.from('payments').select('*').in('package_id', ids).order('due_date');
    if (error) return setError(error.message);
    setPayments(data);
  }

  useEffect(() => { load(); }, [ids.join(',')]);

  async function add(e) {
    e.preventDefault();
    setError('');
    const form = e.target;
    const f = new FormData(form);
    const { error } = await supabase.from('payments').insert({
      package_id: Number(f.get('package')),
      kind: f.get('kind'),
      amount: Number(f.get('amount')),
      due_date: f.get('due_date') || null,
    });
    if (error) return setError(error.message);
    form.reset();
    load();
  }

  async function toggle(p) {
    const { error } = await supabase.from('payments').update({ paid: !p.paid }).eq('id', p.id);
    if (error) return setError(error.message);
    load();
  }

  async function remove(p) {
    if (!window.confirm('Hapus catatan pembayaran ini?')) return;
    const { error } = await supabase.from('payments').delete().eq('id', p.id);
    if (error) return setError(error.message);
    load();
  }

  const name = (id) => packages.find((p) => p.id === id)?.name;

  return (
    <section>
      <h2>Pembayaran (DP dan pelunasan)</h2>
      {error && <p className="error">{error}</p>}
      {payments.length === 0 && <p className="muted">Belum ada catatan pembayaran.</p>}
      <ul>
        {payments.map((p) => (
          <li key={p.id} className={`card ${p.paid ? 'dropped' : ''}`}>
            <strong>{p.kind === 'dp' ? 'DP' : 'Pelunasan'}: {rupiah(p.amount)}</strong>
            <small>{name(p.package_id)}{p.due_date ? `, jatuh tempo ${p.due_date}` : ''}</small>
            <div className="chips">
              <button type="button" className="chip" onClick={() => toggle(p)}>{p.paid ? 'Batal lunas' : 'Tandai sudah dibayar'}</button>
              <button type="button" className="chip" onClick={() => remove(p)}>Hapus</button>
            </div>
          </li>
        ))}
      </ul>
      {packages.length === 0 ? (
        <p className="muted">Tambah paket dulu sebelum mencatat pembayaran.</p>
      ) : (
        <form onSubmit={add}>
          <select name="package" required defaultValue="">
            <option value="" disabled>Pilih paket</option>
            {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select name="kind"><option value="dp">DP</option><option value="pelunasan">Pelunasan</option></select>
          <input name="amount" type="number" min="0" inputMode="numeric" placeholder="Nominal (angka saja)" required />
          <label htmlFor="due_date">Jatuh tempo</label>
          <input id="due_date" name="due_date" type="date" />
          <button>Catat pembayaran</button>
        </form>
      )}
    </section>
  );
}
