# DATC Student Portal
1. `npm install`, copy `.env.example` to `.env.local`.
2. Run `supabase/migrations/001_schema.sql` in Supabase.
3. Create users in Supabase Auth, then promote roles:
   `update profiles set role='ADMIN', id_number='A-001' where email='you@mydatc.com';`
4. Update `CURRENT_TERM` in `src/lib/config.ts`. Deploy to Vercel, add the env vars, map `portal.mydatc.com`.
