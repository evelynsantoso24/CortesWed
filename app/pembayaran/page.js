'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rupiah } from '../../lib/format';

export default function Pembayaran() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    const { data, error } = await supabase.from('payments').select('*, packages(name, vendors(id, name, events(name)))').order('due_date');
    if (error) return setError(error.message);
    setRows(data);
  }

  useEffect(() => { if (supabase) load(); }, []);

  async function toggle(p) {
    const { error } = await supabase.from('payments').update({ paid: !p.paid }).eq('id', p.id);
    if (error) return setError(error.message);
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const open = (rows || []).filter((p) => !p.paid).sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'));
  const done = (rows || []).filter((p) => p.paid);
  const totalOpen = open.reduce((s, p) => s + p.amount, 0);

  const item = (p) => (
    <li key={p.id} className={`card ${p.paid ? 'dropped' : ''}`}>
      <strong>{p.kind === 'dp' ? 'DP' : 'Pelunasan'}: {rupiah(p.amount)}</strong>
      <small><Link href={`/vendor/${p.packages.vendors.id}`}>{p.packages.vendors.name}</Link>, {p.packages.name} ({p.packages.vendors.events.name})</small>
      {p.due_date && <small className={!p.paid && p.due_date < today ? 'error' : ''}>Jatuh tempo {p.due_date}{!p.paid && p.due_date < today ? ' (lewat)' : ''}</small>}
      <button type="button" className="chip" onClick={() => toggle(p)}>{p.paid ? 'Batal lunas' : 'Tandai sudah dibayar'}</button>
    </li>
  );

  return (
    <main>
      <h1>Pembayaran</h1>
      {error && <p className="error">{error}</p>}
      {!rows && !error && <p>Memuat...</p>}
      {rows && (
        <>
          <p className="center">Belum dibayar: <b>{rupiah(totalOpen)}</b> ({open.length} tagihan)</p>
          {rows.length === 0 && <p className="muted">Belum ada catatan. Tambahkan dari halaman vendor, bagian Pembayaran.</p>}
          <ul>{open.map(item)}</ul>
          {done.length > 0 && <><h2>Sudah dibayar</h2><ul>{done.map(item)}</ul></>}
        </>
      )}
    </main>
  );
}
