import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PrintButton } from './print-button';

export default async function CertificatePage(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect('/login');
  const [{data:profile},{data:progress}]=await Promise.all([
    supabase.from('profiles').select('full_name,role').eq('id',user.id).maybeSingle(),
    supabase.from('learning_progress').select('points,completed_activities').eq('student_id',user.id).eq('activity_key','overall').maybeSingle()
  ]);
  if(profile?.role!=='student') redirect('/dashboard');
  const completed=progress?.completed_activities??[];
  const eligible=(progress?.points??0)>=30 && completed.length>=3;
  return <main className="certificate-shell"><div className="certificate-actions"><Link href="/dashboard">← Back to dashboard</Link>{eligible&&<PrintButton/>}</div>{eligible?<article className="certificate"><div className="certificate-stars">✦ ✧ ✦</div><div className="certificate-brand">🌈 SMARTKIDS ACADEMY</div><p className="certificate-kicker">CERTIFICATE OF ACHIEVEMENT</p><h1>Little Learning Champion</h1><p className="certificate-intro">This certificate is proudly presented to</p><h2>{profile?.full_name||user.user_metadata?.full_name||'Little Learner'}</h2><p className="certificate-copy">for showing curiosity, effort and progress in learning. Keep exploring, practising and growing every day!</p><div className="certificate-stats"><span><b>{progress?.points??0}</b> learning points</span><span><b>{completed.length}</b> milestones completed</span></div><div className="certificate-footer"><span>SmartKids Academy<br/><small>Learn • Play • Grow</small></span><span>{new Date().toLocaleDateString('en-GH',{day:'numeric',month:'long',year:'numeric'})}<br/><small>Date awarded</small></span></div><div className="certificate-stars">★ ★ ★</div></article>:<section className="certificate-locked"><div>🏅</div><h1>Your certificate is waiting!</h1><p>Earn at least <b>30 learning points</b> and complete <b>3 learning milestones</b> to unlock your Little Learning Champion certificate.</p><p>Keep practising in the learning playground. Every step counts!</p><Link className="auth-submit" href="/">Continue learning</Link></section>}</main>
}
