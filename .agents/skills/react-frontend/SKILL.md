---
name: react-frontend
description: Build and improve React frontend features, Tailwind styling, PWA support, and Supabase client integration for the R3 elder care platform. Use when editing React components, hooks, routes, or state.
---

# React Frontend & Integration (R3)

## Architecture & Code Conventions
1. **Inspect before adding:** Check existing folders (`components/`, `pages/`, `hooks/`, `lib/`, `types/`) and match the repository's existing patterns after pulling from git.
2. **Keep components focused:** Split large pages into small, reusable pieces (e.g., `RoutineCard`, `HandoverForm`, `AppointmentItem`, `RoleBadge`).
3. **Typed data layer:** Define TypeScript interfaces for `CareCircle`, `Member`, `RoutineItem`, `RoutineLog`, `Appointment`, `Task`, and `Handover` in a shared `types/` module.
4. **Custom hooks for data:** Keep Supabase queries and real-time subscriptions inside hooks (e.g., `useRoutines`, `useHandovers`, `useCareCircle`) rather than scattering raw queries inside UI components.

## State, Sync & UX Resilience
1. **Optimistic UI for elder actions:** When an elder taps "Mark Done", update UI immediately and reconcile with the backend; roll back with a friendly message if it fails.
2. **Real-time updates:** Subscribe to Supabase Realtime changes on routines, tasks, and handovers so family members see updates without refreshing.
3. **Handle all 4 UI states:** Every data view must cleanly handle **loading**, **empty**, **error**, and **populated** states.
4. **Role-aware routing:** Render Elder Mode directly for `elder` users (minimal nav, big "Today" view) and Caregiver Dashboard for `primary_caregiver`, `family`, and `helper`.

## PWA & Performance
- Mobile-first Tailwind CSS layout that works smoothly on low-end Android phones.
- Ensure `manifest.json`, icons, and viewport meta tags are configured if installable PWA support is enabled.
- Avoid heavy dependencies; prefer lightweight native browser APIs (e.g., `Intl.DateTimeFormat`, Web Speech API).
