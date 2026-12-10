'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Role = 'student' | 'teacher' | 'admin';

export default function RegisterPage() {
  const router = useRouter();
  const [name,setName] = useState('');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [role,setRole] = useState<Role>('student');
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  const [loading,setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(''); setMessage(''); setLoading(true);
    try {
      const supabase = createClient();
      // Public registration intentionally permits student and teacher only.
      // Admin accounts must be provisioned by a trusted administrator in Supabase.
      if (role === 'admin') throw new Error('Administrator accounts are created by the system owner, not through public registration.');
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name, requested_role: role } },
      });
      if (error) throw error;
      if (!data.session) {
        setMessage('Account created. Check your email to confirm your address, then sign in.');
      } else {
        router.push('/dashboard'); router.refresh();
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create account.'); }
    finally { setLoading(false); }
  }

  return <main className="auth-shell"><section className="auth-card"><Link href="/" className="auth-brand">🌈 <span>SmartKids <small>ACADEMY</small></span></Link><div className="auth-emoji">🎒</div><p className="auth-kicker">JOIN THE ADVENTURE</p><h1>Create your learner account</h1><p className="auth-desc">A safe space to learn new things, one little step at a time.</p><form onSubmit={submit}><label>Full name<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label><label>Account type<select value={role} onChange={e=>setRole(e.target.value as Role)}><option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Administrator (restricted)</option></select></label>{error&&<p className="auth-error">{error}</p>}{message&&<p className="auth-success">{message}</p>}<button className="auth-submit" disabled={loading}>{loading?'Creating account…':'Create account →'}</button></form><p className="auth-switch">Already registered? <Link href="/login">Sign in</Link></p><Link href="/" className="back-home">← Back to learning playground</Link></section></main>;
}
