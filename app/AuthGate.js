'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  async function login(e) {
    e.preventDefault();
    setError('');
    const form = new FormData(e.target);
    const { error } = await supabase.auth.signInWithPassword({
      email: form.get('email'),
      password: form.get('password'),
    });
    if (error) setError(error.message);
  }

  if (!supabase) return <main><p>Supabase belum disetel. Isi environment variable dulu.</p></main>;
  if (session === undefined) return <main><p>Memuat...</p></main>;

  if (!session) {
    return (
      <main>
        <h1>Masuk</h1>
        <form onSubmit={login}>
          <input name="email" type="email" placeholder="Email" required />
          <input name="password" type="password" placeholder="Password" required />
          <button>Masuk</button>
        </form>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  return (
    <>
      {children}
      <footer>
        <button className="link" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </footer>
    </>
  );
}
