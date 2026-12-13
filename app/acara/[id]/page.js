'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';

export default function Acara() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [ev, cat] = await Promise.all([
      supabase.from('events').select('*').eq('id', id).single(),
      supabase.from('categories').select('*').order('name'),
    ]);
    if (ev.error || cat.error) return setError((ev.error || cat.error).message);
    setEvent(ev.data);
    setCategories(cat.data);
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
          <h2>Kategori vendor</h2>
          <ul>
            {categories.map((c) => (
              <li key={c.id} className="card">{c.name}</li>
            ))}
          </ul>
          <form onSubmit={addCategory}>
            <input name="name" placeholder="Kategori baru, misalnya Fotografer" required />
            <button>Tambah kategori</button>
          </form>
        </>
      )}
    </main>
  );
}
