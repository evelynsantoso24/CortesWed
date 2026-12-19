'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { rupiah } from '../../lib/format';
import { itemCost } from '../../lib/calc';

export default function Bandingkan() {
  const [events, setEvents] = useState([]);
  const [cats, setCats] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [eventId, setEventId] = useState('');
  const [catId, setCatId] = useState('');
  const [picked, setPicked] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    Promise.all([
      supabase.from('events').select('*').order('position'),
      supabase.from('categories').select('*').order('name'),
      supabase.from('vendors').select('*, packages(*)').order('name'),
    ]).then(([e, c, v]) => {
      const failed = [e, c, v].find((r) => r.error);
      if (failed) return setError(failed.error.message);
      setEvents(e.data); setCats(c.data); setVendors(v.data);
    });
  }, []);

  const event = events.find((e) => String(e.id) === eventId);
  const list = vendors.filter((v) => String(v.event_id) === eventId && String(v.category_id) === catId);
  const chosen = list.filter((v) => picked.includes(v.id));

  function toggle(id) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));
  }

  const price = (p) => `${rupiah(p.price)}${p.price_type === 'per_tamu' ? '/tamu' : ''}`;

  return (
    <main className="wide">
      <h1>Bandingkan</h1>
      <p>Pilih acara dan kategori, lalu centang 2 sampai 3 vendor.</p>
      {error && <p className="error">{error}</p>}
      <div className="row2">
        <select value={eventId} onChange={(e) => { setEventId(e.target.value); setPicked([]); }}>
          <option value="">Pilih acara</option>
          {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <select value={catId} onChange={(e) => { setCatId(e.target.value); setPicked([]); }}>
          <option value="">Pilih kategori</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {eventId && catId && list.length === 0 && <p className="muted">Belum ada vendor untuk kombinasi ini.</p>}
      <div className="chips">
        {list.map((v) => (
          <button key={v.id} type="button" className={picked.includes(v.id) ? 'chip on' : 'chip'} onClick={() => toggle(v.id)}>{v.name}</button>
        ))}
      </div>
      {list.length > 0 && picked.length < 2 && <p className="muted small">Centang minimal 2 vendor untuk membandingkan.</p>}

      {chosen.length >= 2 && (
        <div className="scroll">
          <table className="compare">
            <thead>
              <tr><th></th>{chosen.map((v) => <th key={v.id}><Link href={`/vendor/${v.id}`}>{v.name}</Link></th>)}</tr>
            </thead>
            <tbody>
              <tr><th>Status</th>{chosen.map((v) => <td key={v.id}><span className={`badge ${v.status}`}>{v.status}</span></td>)}</tr>
              <tr><th>Kontak</th>{chosen.map((v) => <td key={v.id}>{v.contact || '-'}</td>)}</tr>
              <tr><th>Paket dan harga</th>{chosen.map((v) => (
                <td key={v.id}>{v.packages.length === 0 ? '-' : v.packages.map((p) => (
                  <div key={p.id} className="pkg"><b>{p.name}</b><br />{price(p)}{p.extra_cost ? ` + ${rupiah(p.extra_cost)}` : ''}
                    {p.price_type === 'per_tamu' && event?.guests ? <small>{event.guests} tamu: {rupiah(itemCost(p, event.guests))}</small> : null}
                  </div>
                ))}</td>
              ))}</tr>
              <tr><th>Detail</th>{chosen.map((v) => <td key={v.id}>{v.packages.map((p) => p.detail && <div key={p.id} className="pkg"><b>{p.name}:</b> {p.detail}</div>)}</td>)}</tr>
              <tr><th>Service</th>{chosen.map((v) => <td key={v.id}>{v.packages.map((p) => p.service && <div key={p.id} className="pkg"><b>{p.name}:</b> {p.service}</div>)}</td>)}</tr>
              <tr><th>Kenaikan harga</th>{chosen.map((v) => <td key={v.id}>{v.packages.map((p) => p.price_note && <div key={p.id} className="pkg"><b>{p.name}:</b> {p.price_note}</div>)}</td>)}</tr>
              <tr><th>Catatan</th>{chosen.map((v) => <td key={v.id}>{v.notes || '-'}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
