'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { STATUS, rupiah } from '../../../lib/format';

export default function Acara() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [filter, setFilter] = useState('semua');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [ev, cat, ven] = await Promise.all([
      supabase.from('events').select('*').eq('id', id).single(),
      supabase.from('categories').select('*').order('name'),
      supabase.from('vendors').select('*, packages(price)').eq('event_id', id).order('name'),
    ]);
    const failed = ev.error || cat.error || ven.error;
    if (failed) return setError(failed.message);
    setEvent(ev.data);
    setCategories(cat.data);
    setVendors(ven.data);
  }

  useEffect(() => { if (supabase) load(); }, [id]);

  async function saveGuests(e) {
    e.preventDefault();
    setError('');
    const value = new FormData(e.target).get('guests');
    const guests = value === '' ? null : Number(value);
    const { error } = await supabase.from('events').update({ guests }).eq('id', id);
    if (error) return setError(error.message);
    setMessage('Jumlah tamu tersimpan.');
    load();
  }

  async function saveBudget(e) {
    e.preventDefault();
    setError('');
    const f = new FormData(e.target);
    const own = f.get('own_budget');
    const { error } = await supabase.from('events').update({
      in_main_budget: f.get('in_main') === 'on',
      own_budget: own === '' ? null : Number(own),
    }).eq('id', id);
    if (error) return setError(error.message);
    setMessage('Pengaturan budget tersimpan.');
    load();
  }

  async function addVendor(e) {
    e.preventDefault();
    setError('');
    const form = e.target;
    const data = new FormData(form);
    const { error } = await supabase.from('vendors').insert({
      event_id: Number(id),
      category_id: Number(data.get('category')),
      name: data.get('name').trim(),
    });
    if (error) return setError(error.message);
    form.reset();
    setFilter('semua');
    load();
  }

  async function addCategory(e) {
    e.preventDefault();
    setError('');
    const form = e.target;
    const name = new FormData(form).get('name').trim();
    if (!name) return;
    const { error } = await supabase.from('categories').insert({ name });
    if (error) return setError(error.code === '23505' ? 'Kategori itu sudah ada.' : error.message);
    form.reset();
    load();
  }

  const shown = vendors.filter((v) => filter === 'semua' || v.status === filter);

  function priceText(v) {
    if (!v.packages?.length) return 'Belum ada paket';
    const min = Math.min(...v.packages.map((p) => p.price));
    return `${v.packages.length} paket, mulai ${rupiah(min)}`;
  }

  return (
    <main>
      <Link href="/">← Semua acara</Link>
      {error && <p className="error">{error}</p>}
      {!event && !error && <p>Memuat...</p>}
      {event && (
        <>
          <h1>{event.name}</h1>
          <form onSubmit={saveGuests}>
            <label htmlFor="guests">Perkiraan tamu</label>
            <input id="guests" name="guests" type="number" min="0" defaultValue={event.guests ?? ''} />
            <button>Simpan</button>
          </form>
          {message && <p>{message}</p>}
          <form key={`b${event.in_main_budget}${event.own_budget}`} onSubmit={saveBudget}>
            <label><input type="checkbox" name="in_main" defaultChecked={event.in_main_budget} /> Masuk budget utama</label>
            <label htmlFor="own_budget">Batas budget sendiri (kalau tidak masuk budget utama)</label>
            <input id="own_budget" name="own_budget" type="number" min="0" inputMode="numeric" defaultValue={event.own_budget ?? ''} />
            <button>Simpan pengaturan budget</button>
          </form>

          <h2>Vendor</h2>
          <div className="chips">
            {['semua', ...STATUS].map((s) => (
              <button key={s} type="button" className={filter === s ? 'chip on' : 'chip'} onClick={() => setFilter(s)}>{s}</button>
            ))}
          </div>
          {shown.length === 0 && <p className="muted">Belum ada vendor di sini.</p>}
          {categories.map((c) => {
            const list = shown.filter((v) => v.category_id === c.id);
            if (!list.length) return null;
            return (
              <section key={c.id}>
                <h3>{c.name}</h3>
                <ul>
                  {list.map((v) => (
                    <li key={v.id} className={v.status === 'dicoret' ? 'dropped' : ''}>
                      <Link href={`/vendor/${v.id}`}>
                        <strong>{v.name}</strong>
                        <small>{priceText(v)}</small>
                        <span className={`badge ${v.status}`}>{v.status}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <h2>Tambah vendor</h2>
          <form onSubmit={addVendor}>
            <input name="name" placeholder="Nama vendor" required />
            <select name="category" required defaultValue="">
              <option value="" disabled>Pilih kategori</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button>Tambah vendor</button>
          </form>

          <h2>Kategori baru</h2>
          <form onSubmit={addCategory}>
            <input name="name" placeholder="Misalnya Fotografer" required />
            <button>Tambah kategori</button>
          </form>
        </>
      )}
    </main>
  );
}
