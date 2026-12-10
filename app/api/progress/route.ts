import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { data } = await supabase.from('learning_progress').select('points,quizzes,correct,streak,completed_activities').eq('student_id', user.id).eq('activity_key', 'overall').maybeSingle();
  return NextResponse.json({ progress: data ?? null });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role !== 'student') return NextResponse.json({ error: 'Student account required.' }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || !Number.isInteger(body.points) || body.points < 0 || body.points > 1000000 || !Array.isArray(body.completed) || body.completed.length > 100) return NextResponse.json({ error: 'Invalid progress data.' }, { status: 400 });
  const safe = { student_id: user.id, activity_key: 'overall', points: body.points, completed: body.completed.length > 0, score: Math.max(0, Math.min(100, Number(body.quizzes) ? Math.round((Number(body.correct) / Number(body.quizzes)) * 100) : 0)), quizzes: Math.max(0, Math.min(100000, Number(body.quizzes) || 0)), correct: Math.max(0, Math.min(100000, Number(body.correct) || 0)), streak: Math.max(0, Math.min(3650, Number(body.streak) || 0)), completed_activities: body.completed.map((x: unknown) => String(x).slice(0, 60)) };
  const { error } = await supabase.from('learning_progress').upsert(safe, { onConflict: 'student_id,activity_key' });
  if (error) return NextResponse.json({ error: 'Could not save progress.' }, { status: 500 });
  return NextResponse.json({ saved: true });
}
