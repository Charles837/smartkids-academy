# SmartKids Academy — Final-Year Project Starter (v5)

**Academic title:** Design and Implementation of a Gamified Interactive E-Learning Platform for Early Childhood Education.

**Target learners:** Children aged 3–8 years. **Roles:** Student, Teacher and Administrator.

## v5 capabilities

### Child learning playground
- Alphabet A–Z, example words and browser speech synthesis.
- Numbers 1–20 with countable objects and spoken numbers.
- Spelling practice, addition/subtraction and mini brain challenges.
- Points, completed learning milestones, quiz accuracy and streak display.
- Responsive colourful interface for mobile, tablet and desktop.

### Secure learning community
- Supabase email/password authentication and protected dashboard.
- Teacher class creation, assignment publishing and enrolled learner roster.
- Administrator user/role management and class enrollment.
- Student assignment submission and resubmission until marked.
- Teacher marking with a score from 0–100 and written feedback.
- Cloud progress synchronization for signed-in student accounts, with local browser progress retained as a fallback.
- A printable Little Learning Champion certificate unlocked at 30 points and 3 completed milestones.
- Row Level Security and role-checked database functions for sensitive actions.

## Technology
Next.js 15, React 19, TypeScript, Supabase Auth, PostgreSQL, Supabase Row Level Security, CSS and Vercel.

## Requirements and local setup
- Node.js 20.9 or newer
- npm
- A Supabase project

```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. Add the Supabase Project URL and publishable/anon key to `.env.local` using the variable names in `.env.example`.

## Database setup and upgrades
1. Create a Supabase project and copy its Project URL and publishable/anon key into `.env.local`.
2. For a **brand-new** Supabase project, run the entire `supabase/schema.sql` file once in SQL Editor.
3. If upgrading an existing v4 installation, do **not** rerun the whole file. Run only the final section beginning `-- SmartKids Academy v5: richer cloud learning analytics and assignment workflow.`
4. Configure Supabase Authentication Site URL and Redirect URLs for local development and the deployed domain.
5. Register the intended owner account. Promote it to administrator manually from the Supabase SQL Editor after verifying its auth user UUID:

```sql
update public.profiles set role = 'admin' where id = 'YOUR_AUTH_USER_UUID';
```

Public registration never grants administrator privileges. The trusted owner promotes teacher accounts through the admin dashboard. Never expose a Supabase service-role key in browser code or commit it to GitHub.

## Main workflows

**Teacher:** sign in after administrator approval → create a class → publish an assignment → wait for enrolled learners to submit → review responses → assign a score and feedback.

**Student:** sign in → open the learning playground → practise activities → view enrolled classes and assignments → submit answers → review teacher feedback → earn progress milestones and unlock the printable certificate.

**Administrator:** sign in → approve/change student and teacher roles → create/oversee class enrollment → manage the learning community. Administrator privileges remain manually controlled by the trusted project owner.

## GitHub and Vercel deployment

```bash
git init
git add .
git commit -m "Build SmartKids Academy v5"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/smartkids-academy.git
git push -u origin main
```

Import the repository into Vercel, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables, deploy with the Next.js preset, then add the Vercel domain to Supabase Authentication URL Configuration. Redeploy after environment changes.

## Demonstration and evaluation checklist
1. Demonstrate alphabet audio, number counting, spelling, maths and the mini-game.
2. Sign in as a teacher, create a class and publish a sample assignment.
3. Sign in as administrator and enroll a test student.
4. Sign in as student, submit an answer and complete learning activities.
5. Return as teacher, grade the submission and provide feedback.
6. Show cloud progress, student certificate eligibility and print-to-PDF.
7. Explain database relationships, role-based access, RLS, test cases, deployment and ethical safeguards.

## Research and future-facing extensions
These are **recommended next-generation research extensions**, not features claimed as implemented in v5:
- Adaptive learning recommendations based on topic-level mastery and age-appropriate difficulty.
- Parent/guardian view with consent management, weekly summaries and screen-time guidance.
- Offline-first lesson packs and queued synchronization for unreliable connectivity.
- English and Ghanaian-language audio/lesson packs, subject to educator review and professionally checked recordings.
- Teacher analytics with class mastery maps, learning gaps and exportable reports.
- Accessibility options: captions, keyboard navigation, high contrast, reduced motion and tested screen-reader support.
- Carefully governed AI-assisted hints for teachers, with no open-ended chatbot access for young children and no automated high-stakes decisions.

## Privacy, safety and project limitations
This is an academic development build, not a certified child-data platform. Use synthetic/test accounts for demonstrations until guardian consent, data minimization, retention/deletion procedures, access-control testing, accessibility evaluation, security review and institutional ethics approval are complete. Avoid collecting children's sensitive information. Browser speech synthesis depends on device voice availability; recorded and professionally reviewed audio should be added before production. The cloud progress API stores a learner's aggregate progress for their authenticated account; offline progress remains in the browser until a signed-in connection can synchronize it. Review database policies in your own Supabase project before deployment.

## Testing status
The source archive has been packaged and structurally checked. Dependency installation and a full Next.js production build were not completed in this environment. Run `npm install`, `npm run lint` and `npm run build` locally, then test each role using separate Supabase test accounts before presenting it as fully verified.
