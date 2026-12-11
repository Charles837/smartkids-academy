'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.push(params.get('next') || '/dashboard');
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to sign in.'); }
    finally { setLoading(false); }
  }

  return <main className="auth-shell"><section className="auth-card"><Link href="/" className="auth-brand">🌈 <span>SmartKids <small>ACADEMY</small></span></Link><div className="auth-emoji">🦊</div><p className="auth-kicker">WELCOME BACK</p><h1>Ready for another adventure?</h1><p className="auth-desc">Sign in to continue learning, playing and growing.</p><form onSubmit={submit}><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>{error&&<p className="auth-error">{error}</p>}<button className="auth-submit" disabled={loading}>{loading?'Signing in…':'Sign in to SmartKids →'}</button></form><p className="auth-switch">New to SmartKids? <Link href="/register">Create an account</Link></p><Link href="/" className="back-home">← Back to learning playground</Link></section></main>;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth-shell"><p>Loading sign in...</p></main>}>
      <LoginForm />
    </Suspense>
  );
}
