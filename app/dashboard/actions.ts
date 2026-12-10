'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

async function getActor() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return { supabase, user, role: profile?.role ?? 'student' };
}

export async function createClass(formData: FormData) {
  const { supabase, user, role } = await getActor();
  if (role !== 'teacher') throw new Error('Only teachers can create classes.');
  const name = String(formData.get('name') ?? '').trim();
  if (!name || name.length > 80) throw new Error('Enter a class name (up to 80 characters).');
  const { error } = await supabase.from('classes').insert({ teacher_id: user.id, name });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}

export async function createAssignment(formData: FormData) {
  const { supabase, role } = await getActor();
  if (role !== 'teacher') throw new Error('Only teachers can publish assignments.');
  const classId = Number(formData.get('class_id'));
  const title = String(formData.get('title') ?? '').trim();
  const instructions = String(formData.get('instructions') ?? '').trim();
  const due = String(formData.get('due_at') ?? '').trim();
  if (!Number.isSafeInteger(classId) || classId < 1 || !title || title.length > 100) throw new Error('Choose a class and enter a valid assignment title.');
  const { error } = await supabase.from('assignments').insert({ class_id: classId, title, instructions, due_at: due || null });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}

export async function changeUserRole(formData: FormData) {
  const { supabase, role } = await getActor();
  if (role !== 'admin') throw new Error('Administrator access is required.');
  const userId = String(formData.get('user_id') ?? '');
  const nextRole = String(formData.get('role') ?? '');
  if (!userId || !['student', 'teacher'].includes(nextRole)) throw new Error('Invalid user or role.');
  const { error } = await supabase.rpc('admin_set_profile_role', { target_user_id: userId, new_role: nextRole });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}

export async function enrollStudent(formData: FormData) {
  const { supabase, role } = await getActor();
  if (role !== 'admin') throw new Error('Administrator access is required.');
  const classId = Number(formData.get('class_id'));
  const studentId = String(formData.get('student_id') ?? '');
  if (!Number.isSafeInteger(classId) || classId < 1 || !studentId) throw new Error('Choose a class and a student.');
  const { error } = await supabase.rpc('admin_enroll_student', { target_class_id: classId, target_student_id: studentId });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}

export async function submitAssignment(formData: FormData) {
  const { supabase, user, role } = await getActor();
  if (role !== 'student') throw new Error('Student access is required.');
  const assignmentId = Number(formData.get('assignment_id'));
  const response = String(formData.get('response') ?? '').trim();
  if (!Number.isSafeInteger(assignmentId) || assignmentId < 1 || !response || response.length > 5000) throw new Error('Enter your answer (up to 5,000 characters).');
  const { error } = await supabase.from('assignment_submissions').upsert({ assignment_id: assignmentId, student_id: user.id, response, submitted_at: new Date().toISOString() }, { onConflict: 'assignment_id,student_id' });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}

export async function gradeSubmission(formData: FormData) {
  const { supabase, role } = await getActor();
  if (role !== 'teacher') throw new Error('Teacher access is required.');
  const submissionId = Number(formData.get('submission_id'));
  const score = Number(formData.get('score'));
  const feedback = String(formData.get('feedback') ?? '').trim();
  if (!Number.isSafeInteger(submissionId) || submissionId < 1 || !Number.isInteger(score) || score < 0 || score > 100 || feedback.length > 2000) throw new Error('Enter a valid score from 0 to 100.');
  const { error } = await supabase.rpc('teacher_grade_submission', { target_submission_id: submissionId, awarded_score: score, feedback_text: feedback });
  if (error) throw new Error(error.message);
  revalidatePath('/dashboard');
}
