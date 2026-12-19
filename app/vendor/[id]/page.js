'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { STATUS, rupiah } from '../../../lib/format';
import Attachments from './Attachments';
import Payments from './Payments';

export default function Vendor() {
  const { id } = useParams();
  const router = useRouter();
  const [vendor, setVendor] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const { data, error } = await supabase
      .from('vendors')
      .select('*, events(name, guests), categories(name), packages(*)')
      .eq('id', id)
      .single();
    if (error) return setError(error.message);
    data.packages.sort((a, b) => a.price - b.price);
    setVendor(data);
  }

  useEffect(() => { if (supabase) load(); }, [id]);

  async function saveVendor(e) {
    e.preventDefault();
    setError('');
    const f = new FormData(e.target);
    const { error } = await supabase.from('vendors').update({
      name: f.get('name').trim(),
      contact: f.get('contact'),
      status: f.get('status'),
      notes: f.get('notes'),
    }).eq('id', id);
    if (error) return setError(error.message);
    setMessage('Perubahan tersimpan.');
    load();
  }

  async function savePackage(e) {
    e.preventDefault();
    setError('');
    const form = e.target;
    const f = new FormData(form);
    const row = {
      vendor_id: Number(id),
      name: f.get('name').trim(),
      price: Number(f.get('price')),
      price_type: f.get('price_type'),
      extra_cost: Number(f.get('extra_cost') || 0),
      detail: f.get('detail'),
      service: f.get('service'),
      price_note: f.get('price_note'),
      quoted_at: f.get('quoted_at') || null,
    };
    const { error } = editing?.id
      ? await supabase.from('packages').update(row).eq('id', editing.id)
      : await supabase.from('packages').insert(row);
    if (error) return setError(error.message);
    form.reset();
    setEditing(null);
    load();
  }

  async function removePackage(p) {
    if (!window.confirm(`Hapus paket "${p.name}"?`)) return;
    const { error } = await supabase.from('packages').delete().eq('id', p.id);
    if (error) return setError(error.message);
    if (editing?.id === p.id) setEditing(null);
    load();
  }

  async function removeVendor() {
    if (!window.confirm('Hapus vendor ini beserta semua paket dan lampirannya? Kalau hanya tidak jadi, pakai status "dicoret".')) return;
    const { data: att } = await supabase.from('attachments').select('path').eq('vendor_id', id);
    const paths = (att || []).filter((a) => a.path).map((a) => a.path);
    if (paths.length) await supabase.storage.from('lampiran').remove(paths);
    const { error } = await supabase.from('vendors').delete().eq('id', id);
    if (error) return setError(error.message);
    router.push(`/acara/${vendor.event_id}`);
  }

  if (!vendor) return <main><Link href="/">← Semua acara</Link>{error ? <p className="error">{error}</p> : <p>Memuat...</p>}</main>;

  const guests = vendor.events.guests;
  const p0 = editing || {};

  return (
    <main>
      <Link href={`/acara/${vendor.event_id}`}>← {vendor.events.name}</Link>
      <h1>{vendor.name}</h1>
      <p className="muted center">{vendor.categories.name}</p>
      {error && <p className="error">{error}</p>}

      <form onSubmit={saveVendor}>
        <label htmlFor="name">Nama</label>
        <input id="name" name="name" defaultValue={vendor.name} required />
        <label htmlFor="contact">Kontak (WA, Instagram)</label>
        <input id="contact" name="contact" defaultValue={vendor.contact ?? ''} />
        <label htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={vendor.status}>
          {STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label htmlFor="notes">Catatan</label>
        <textarea id="notes" name="notes" rows="3" defaultValue={vendor.notes ?? ''} />
        <button>Simpan vendor</button>
      </form>
      {message && <p>{message}</p>}

      <h2>Paket</h2>
      {vendor.packages.length === 0 && <p className="muted">Belum ada paket.</p>}
      <ul>
        {vendor.packages.map((p) => {
          const perGuest = p.price_type === 'per_tamu';
          return (
            <li key={p.id} className="card">
              <strong>{p.name}</strong>
              <div>{rupiah(p.price)}{perGuest ? ' per tamu' : ''}{p.extra_cost ? ` + biaya tambahan ${rupiah(p.extra_cost)}` : ''}</div>
              {perGuest && <small>{guests ? `${guests} tamu: ${rupiah(p.price * guests + p.extra_cost)}` : 'Isi perkiraan tamu di halaman acara untuk melihat total.'}</small>}
              {p.detail && <p><b>Detail:</b> {p.detail}</p>}
              {p.service && <p><b>Service:</b> {p.service}</p>}
              {p.price_note && <p><b>Kenaikan harga:</b> {p.price_note}</p>}
              {p.quoted_at && <small>Penawaran tanggal {p.quoted_at}</small>}
              <div className="chips">
                <button type="button" className="chip" onClick={() => setEditing(p)}>Ubah</button>
                <button type="button" className="chip" onClick={() => removePackage(p)}>Hapus</button>
              </div>
            </li>
          );
        })}
      </ul>

      <h2>{editing ? `Ubah: ${editing.name}` : 'Tambah paket'}</h2>
      <form key={editing?.id ?? 'new'} onSubmit={savePackage}>
        <input name="name" placeholder="Nama paket" defaultValue={p0.name ?? ''} required />
        <input name="price" type="number" min="0" inputMode="numeric" placeholder="Harga (angka saja)" defaultValue={p0.price ?? ''} required />
        <select name="price_type" defaultValue={p0.price_type ?? 'tetap'}>
          <option value="tetap">Harga tetap</option>
          <option value="per_tamu">Harga per tamu</option>
        </select>
        <input name="extra_cost" type="number" min="0" inputMode="numeric" placeholder="Biaya tambahan (kalau ada)" defaultValue={p0.extra_cost || ''} />
        <textarea name="detail" rows="3" placeholder="Detail paket" defaultValue={p0.detail ?? ''} />
        <textarea name="service" rows="2" placeholder="Service" defaultValue={p0.service ?? ''} />
        <input name="price_note" placeholder="Catatan kenaikan harga" defaultValue={p0.price_note ?? ''} />
        <label htmlFor="quoted_at">Tanggal penawaran</label>
        <input id="quoted_at" name="quoted_at" type="date" defaultValue={p0.quoted_at ?? ''} />
        <button>Simpan paket</button>
        {editing && <button type="button" className="link" onClick={() => setEditing(null)}>Batal ubah</button>}
      </form>

      <Attachments vendorId={id} />
      <Payments packages={vendor.packages} />

      <p className="center"><button type="button" className="link" onClick={removeVendor}>Hapus vendor</button></p>
    </main>
  );
}
