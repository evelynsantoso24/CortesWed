'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Home() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.from('events').select('*').order('position').then(({ data, error }) => {
      if (error) setError(error.message);
      else setEvents(data);
    });
  }, []);

  return (
    <main>
      <h1>Rencana Nikah 2028</h1>
      <p>Tempat mencatat vendor dan menghitung budget.</p>
      {error && <p className="error">{error}</p>}
      {!events && !error && <p>Memuat...</p>}
      {events?.length === 0 && <p>Belum ada acara. Jalankan SQL setup di Supabase.</p>}
      <ul>
        {events?.map((ev) => (
          <li key={ev.id}>
            <Link href={`/acara/${ev.id}`}>
              <strong>{ev.name}</strong>
              <small>{ev.guests ? `Perkiraan ${ev.guests} tamu` : 'Tamu belum diisi'}</small>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
