# Care Pilot — Home-Based Elder Care Coordination & Daily Assistance Platform

> **TECHNEX-26 CSI Hackathon (Round 2)**  
> **Problem Statement ID (PS ID): R3** — *Home-Based Elder Care Coordination and Daily Assistance Platform*

Care Pilot is a full-stack **MERN** (**M**ongoDB / Mongoose, **E**xpress.js, **R**eact, **N**ode.js) platform designed with a bold, editorial **FitLab.nl-inspired (`#000000` / `#DBDBDB` / `#ECECEC` / `#B84E31` / `#6C98A3`)** aesthetic and kinetic motion effects. It brings family caregivers together to coordinate daily elder care, medications, handovers, vitals, and emergency response in one privacy-conscious workspace.

---

## Implemented Features (All Add-ons & Core R3 Requirements)

1. **Home Dashboard with Live Counters** — Taken/pending/missed medications, duties completed, upcoming visits, alerts, latest vitals snapshot, and recent family activity.
2. **Medication Tracking + Refill Alerts + Drug-Interaction Warnings** — Mark doses `taken`, `pending`, or `missed`; automatic low-stock refill alerts with one-click `+15` restock; automatic drug-interaction detector (e.g., Aspirin + Ibuprofen).
3. **Family Role Management & Caregiver Accountability System** — Role-based ownership, shift preferences, completion scorecards, and handover notes.
4. **Escalation Alerts ("Can't do it" + No-Response Escalation)** — One-click reassignment to backup caregiver and automatic escalation alerts logged to the audit trail.
5. **Daily Routines & Doctor Appointments** — Separate tracking for hospital/lab visits and daily home routines with voice reminders.
6. **Vitals Log (BP, Sugar, Weight) with Interactive Charts & Wearables Sync** — Recharts trend lines + simulated Google Fit / Apple Health wearable sync (heart rate, SpO2, steps, sleep, fall detection).
7. **Diet & Exercise Plan, Vaccination Records, Insurance & Cashless Hospital Details** — Complete daily meal/physio checklists, vaccine booster tracker, and instant policy/TPA/hospital reference.
8. **Emergency SOS System + GPS Location Sharing + Ambulance Buttons** — Broadcast SOS to all family members with live GPS coordinates + OpenStreetMap pin, plus `tel:108`, `tel:112`, `tel:102` call buttons and custom emergency contacts.
9. **Offline-Ready Rescue Guides (All 9 Conditions)** — Expandable native HTML `<details>` guides for **CPR, Heart Attack, Stroke, Choking, Allergy, Low Sugar, Seizure, Bleeding, and Burns** cached locally with read-aloud voice support.
10. **Privacy-Controlled Document Storage** — Upload, filter, download, and delete prescriptions, lab reports, discharge summaries, and insurance cards via Multer.
11. **Family Activity Dashboard & Full Audit Log** — Per-caregiver activity stats and filterable chronological log.
12. **AI Care Assistant** — Context-aware assistant analyzing live medications, interactions, vitals, duties, diet, and emergency records.
13. **Monthly Care Reports** — Adherence summary, caregiver accountability bar chart, Print/PDF layout, and one-click CSV export.
14. **Privacy & Consent Controls** — Per-person RBAC permission toggles enforced on backend routes + consent audit log.
15. **Accessibility, Languages & PWA** — Light/Dark mode, **Large-Text Elderly Mode**, **English / Hindi (हिंदी) / Marathi (मराठी)** switcher, **Web Speech API Voice Reminders**, and PWA manifest + service worker.

---

## Tech Stack (MERN)

- **MongoDB & Mongoose**: Full schemas in `server/models/schemas.js`. Connects automatically to `MONGODB_URI` (or local `mongodb://127.0.0.1:27017/caresync_r3`), with a zero-config persistent JSON fallback (`server/data/db.json`) so the prototype runs immediately even without a local `mongod` service.
- **Express.js & Node.js**: Modular REST API (`server/routes/*`), JWT auth (`jsonwebtoken` + `bcryptjs`), RBAC privacy middleware, and Multer file uploads.
- **React & Vite**: Responsive SPA (`client/src/*`) with Recharts, Lucide icons, Web Speech API, and offline-first rescue guides.

---

## Quick Start

```bash
# 1. Install dependencies
npm run install:all

# 2. Start Backend (http://localhost:5000)
npm run dev:server

# 3. Start Frontend (http://localhost:5173)
npm run dev:client
```

Demo caregiver credentials (for Sign In modal): `om@carepilot.in` / `care123` (or use **Quick Switch** in the top bar).
