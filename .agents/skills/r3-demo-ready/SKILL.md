---
name: r3-demo-ready
description: Prepare realistic fictional demo data, verify TECHNEX-26 submission requirements (PS ID R3), and polish the 3-minute live demo flow. Use before milestones, testing, or presentation prep.
---

# R3 Demo & Hackathon Submission Readiness

## TECHNEX-26 Submission Rules
- **PS ID: R3** (*Home-Based Elder Care Coordination and Daily Assistance Platform*) must be clearly visible in `README.md` and inside the app (e.g., About modal or subtle footer).
- Prototype must work end-to-end with real data flow — no dead buttons or placeholder lorem ipsum.

## Realistic Fictional Demo Family (Seed Data)
Always use **100% fictional personas** — never real people's health data:
- **Elder:** *Aaji / Rameshwar Deshmukh (74)* — lives at home, uses Elder Mode on a tablet/phone.
- **Primary Caregiver:** *Priya (Daughter, local)* — manages daily routines and appointments.
- **Family Member:** *Amit (Son, lives in another city)* — checks daily summary, handles bills/groceries/weekend visits.
- **Helper:** *Sunita (Daytime attendant)* — restricted view for morning routine & lunch.

Seed data should include:
- 4–5 daily routine items (morning BP tablet — done, breakfast — done, afternoon walk — due soon, evening tablet — pending).
- 1 upcoming doctor appointment tomorrow with an assigned escort.
- 3 household tasks (1 done, 1 assigned, 1 unassigned/overdue to show urgency).
- 1–2 past structured handovers showing clear continuity between Priya and Sunita/Amit.

## 3-Minute Live Demo Flow
1. **The Problem (20s):** Family care via WhatsApp & paper notes leads to missed meds and stressful handovers.
2. **Elder Mode (40s):** Show the huge-text "Today" screen; tap "Mark Done" on a routine item.
3. **Real-Time Caregiver View (45s):** Switch to Priya/Amit's view — status updates live, overdue task is clearly highlighted with ownership.
4. **Structured Handover + AI Summary (45s):** Create a quick handover (*Done / Pending / Concerns*) and generate the calm daily family summary.
5. **Privacy & Roles (30s):** Show Sunita's restricted helper view + Privacy/Who-can-see-this screen (no trackers, RLS-enforced, reminders only).

## Pre-Demo Smoke Checklist
- [ ] Clean install & build succeed (`npm install && npm run build`).
- [ ] `.env` is ignored by git and no secrets appear in client bundle.
- [ ] One-click or script-based demo reset/seed works cleanly.
- [ ] Both Elder Mode and Caregiver Dashboard look sharp on mobile viewport.
