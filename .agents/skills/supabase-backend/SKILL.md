---
name: supabase-backend
description: Design and manage the Supabase backend (Postgres schema, Auth, Row-Level Security, Realtime, Edge Functions) for R3. Use when modifying tables, queries, policies, auth flows, or serverless functions.
---

# Supabase Backend & R3 Data Model

## Core Entities
Keep the database schema aligned with R3's four pillars (**routines, appointments, responsibilities, handovers**):
- `care_circles`: `id`, `name`, `elder_name`, `created_at`
- `members`: `id`, `circle_id`, `user_id`, `display_name`, `role` (`elder` | `primary_caregiver` | `family` | `helper`), `created_at`
- `routine_items`: `id`, `circle_id`, `title`, `category` (`medicine` | `meal` | `walk` | `exercise` | `other`), `scheduled_time`, `recurrence`, `assignee_id`, `notes`, `active`
- `routine_logs`: `id`, `routine_item_id`, `circle_id`, `scheduled_date`, `status` (`pending` | `done` | `missed` | `skipped`), `completed_by`, `completed_at`
- `appointments`: `id`, `circle_id`, `title`, `doctor_or_place`, `appointment_at`, `escort_member_id`, `notes`, `status`
- `tasks`: `id`, `circle_id`, `title`, `due_at`, `assignee_id`, `status` (`open` | `in_progress` | `done`), `created_by`
- `handovers`: `id`, `circle_id`, `from_member_id`, `to_member_id`, `done_summary`, `pending_summary`, `concerns`, `notes`, `created_at`

## Supabase Best Practices
1. **Row-Level Security (RLS) on every table:** Enable RLS on all tables. Users may only read/write rows belonging to a `care_circle` where they exist in `members`.
2. **Role enforcement:**
   - `elder`: can view today's routines/appointments and log own routine completions; cannot delete circle or edit other members' roles.
   - `helper`: restricted to assigned shift routines/tasks and handover notes; cannot manage members or billing/settings.
   - `primary_caregiver` & `family`: full coordination access within their circle (only `primary_caregiver` manages roles/circle deletion).
3. **Realtime publications:** Enable Supabase Realtime on `routine_logs`, `tasks`, `appointments`, and `handovers` so all family screens stay live.
4. **Migrations & SQL:** Keep schema and RLS SQL scripts versioned in `supabase/` (or `docs/schema.sql`) so the team can reproduce the DB cleanly.
5. **Edge Functions for secrets:** Any external API call (such as Gemini AI) must run in a Supabase Edge Function or backend endpoint — never expose service role keys or AI keys to the client.
