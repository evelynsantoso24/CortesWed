'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'];

export default function Attachments({ vendorId }) {
  const [items, setItems] = useState([]);
  const [urls, setUrls] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const { data, error } = await supabase.from('attachments').select('*').eq('vendor_id', vendorId).order('created_at');
    if (error) return setError(error.message);
    setItems(data);
    const paths = data.filter((a) => a.path).map((a) => a.path);
    if (paths.length) {
      const { data: signed } = await supabase.storage.from('lampiran').createSignedUrls(paths, 3600);
      setUrls(Object.fromEntries((signed || []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl])));
    }
  }

  useEffect(() => { load(); }, [vendorId]);

  async function upload(e) {
    const files = [...e.target.files];
    e.target.value = '';
    setError('');
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    for (const file of files) {
      if (!TYPES.includes(file.type)) { setError(`${file.name}: hanya foto (JPG, PNG, WEBP, HEIC) dan PDF.`); continue; }
      if (file.size > MAX_BYTES) { setError(`${file.name}: lebih dari 10 MB.`); continue; }
      const path = `${user.id}/${vendorId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const up = await supabase.storage.from('lampiran').upload(path, file);
      if (up.error) { setError(up.error.message); continue; }
      const { error } = await supabase.from('attachments').insert({
        vendor_id: Number(vendorId),
        kind: file.type === 'application/pdf' ? 'pdf' : 'foto',
        title: file.name,
        path,
      });
      if (error) { await supabase.storage.from('lampiran').remove([path]); setError(error.message); }
    }
    setBusy(false);
    load();
  }

  async function addLink(e) {
    e.preventDefault();
    setError('');
    const form = e.target;
    const f = new FormData(form);
    let url = f.get('url').trim();
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    const { error } = await supabase.from('attachments').insert({
      vendor_id: Number(vendorId),
      kind: 'link',
      title: f.get('title').trim() || url,
      url,
    });
    if (error) return setError(error.message);
    form.reset();
    load();
  }

  async function remove(a) {
    if (!window.confirm(`Hapus "${a.title}"?`)) return;
    if (a.path) await supabase.storage.from('lampiran').remove([a.path]);
    const { error } = await supabase.from('attachments').delete().eq('id', a.id);
    if (error) return setError(error.message);
    load();
  }

  const href = (a) => (a.path ? urls[a.path] : a.url);

  return (
    <section>
      <h2>Lampiran</h2>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p className="muted">Belum ada foto, PDF, atau link.</p>}
      <div className="grid">
        {items.filter((a) => a.kind === 'foto').map((a) => (
          <div key={a.id} className="thumb">
            {href(a) ? <a href={href(a)} target="_blank" rel="noreferrer"><img src={href(a)} alt={a.title} /></a> : <span className="muted">Memuat...</span>}
            <button type="button" className="chip" onClick={() => remove(a)}>Hapus</button>
          </div>
        ))}
      </div>
      <ul>
        {items.filter((a) => a.kind !== 'foto').map((a) => (
          <li key={a.id} className="card file">
            <a href={href(a)} target="_blank" rel="noreferrer">{a.kind === 'pdf' ? 'PDF' : 'Link'}: {a.title}</a>
            <button type="button" className="chip" onClick={() => remove(a)}>Hapus</button>
          </li>
        ))}
      </ul>
      <label className="upload">
        {busy ? 'Mengunggah...' : 'Unggah foto atau PDF'}
        <input type="file" accept="image/*,application/pdf" multiple onChange={upload} disabled={busy} hidden />
      </label>
      <p className="muted small">Maksimal 10 MB per file. File hanya bisa dibuka setelah login.</p>
      <form onSubmit={addLink}>
        <input name="title" placeholder="Judul link (misalnya Instagram)" />
        <input name="url" placeholder="Alamat link" required />
        <button>Tambah link</button>
      </form>
    </section>
  );
}
