# Agent Instructions

> Project: **TECHNEX-26 CSI Hackathon — Round 2**
> Problem Statement ID: **R3 — Home-Based Elder Care Coordination and Daily Assistance Platform**

These instructions apply to any AI agent working in this repository (Claude, Gemini, Antigravity, etc.). Read this file fully before making changes.

---

## 1. The Problem We Are Solving

Care for older adults living at home is shared among family members who coordinate routines, appointments, household tasks and changing responsibilities through paper notes and scattered messaging groups. Information gaps and unclear handovers cause **missed tasks**, **confusion for the older adult**, and **stress for caregivers**.

**Our goal:** a *simple, privacy-conscious* digital platform that organizes day-to-day support for an older adult and improves coordination among family caregivers — making **routines, appointments, responsibilities and task handovers** easy to manage and follow.

Every feature must trace back to one of these four words: **routines, appointments, responsibilities, handovers**. If it doesn't, it's probably out of scope.

### Who we build for

| User | Needs | Design implication |
|---|---|---|
| **Older adult** | Know what to do today, confirm it's done, not feel overwhelmed | Huge text, one screen, one tap, read-aloud, local language |
| **Primary caregiver** | See everything, assign work, know nothing was missed | Dashboard, alerts, handover history |
| **Other family members** (often remote) | Know their duties, pick up tasks, stay informed | Clear "my tasks", notifications, daily summary |
| **Helper / nurse** (optional) | Only what's needed for their shift | Restricted, role-based view |

---

## 2. Judging Criteria → What That Means for Us

| Criterion | How we win it |
|---|---|
| Problem Understanding | Every screen maps to a real pain point (missed meds, unclear handover, caregiver overload). Use realistic demo personas. |
| Innovation & Originality | Structured handovers, missed-task escalation, caregiver fairness meter, elder-friendly voice/large-text mode, AI daily summary. |
| Technical Feasibility | A working end-to-end prototype beats a slide deck. Real data flow, real-time sync, no fake screens. |
| Practical Impact & Scalability | Multi-family (multi-tenant) data model, mobile-first PWA, works on low-end phones. |
| Presentation & Clarity | Clean UI, seeded demo data, a 3-minute demo script that tells one family's story. |

---

## 3. Feature Scope

### MVP (must work in the demo)
1. **Care Circle** — one elder + invited family members with roles: `elder`, `primary_caregiver`, `family`, `helper`.
2. **Daily Routine** — recurring items (medicines, meals, walks, exercises) with done / missed / skipped status.
3. **Appointments** — doctor visits, tests; each has an assigned escort and reminders.
4. **Task Board** — household tasks (groceries, bills, repairs) that can be assigned, claimed, completed, reassigned.
5. **Structured Handover** — when responsibility moves between caregivers: *done / pending / concerns / notes*. This is the core differentiator — polish it.
6. **Elder Mode** — a "Today" screen with large text, big buttons, one-tap "Done".

### Stretch (only after MVP works end to end)
- Missed-task escalation (e.g., medicine not confirmed in 30 min → notify next caregiver)
- Caregiver fairness / workload meter
- AI-generated daily family summary
- Voice confirmation and read-aloud for the elder
- Hindi / Marathi language support
- SOS / emergency contact button
- Activity timeline / audit log view

### Out of scope
- Medical diagnosis or medical advice of any kind
- Video calling, payments, social feeds
- Native iOS/Android apps (PWA is enough)

---

## 4. Tech Stack (Care Pilot — MERN)

- **Frontend:** React 18 + Vite, custom calm healthcare CSS (`client/src/index.css`), Recharts, Lucide icons, Web Speech API, PWA manifest & service worker
- **Backend / DB / Auth:** Node.js + Express (`server/`), MongoDB / Mongoose with automatic persistent JSON fallback (`server/data/db.json`), JWT auth + RBAC privacy middleware, Multer file uploads
- **AI Assistant:** Server-side `/api/ai/chat` endpoint surfaced via the floating bottom-right `FloatingAiChat` widget (never expose API keys in frontend code)
- **Git Branching:** Work on your feature/member branch (`Kartik`, `Om`) and merge cleanly into `main`

### Commands
```
install:    npm run install:all
dev-server: npm run dev:server   # http://localhost:5000
dev-client: npm run dev:client   # http://localhost:5173
build:      npm run build
start:      npm start
```

---

## 5. Privacy & Safety Rules (non-negotiable)

"Privacy-conscious" is part of the problem statement — judges will look for it.

1. **Never commit secrets.** API keys go in `.env` (git-ignored). Commit only `.env.example` with placeholder values.
2. **Data minimization.** Store only what's needed: names, routines, appointments, tasks. No Aadhaar, no full medical records, no precise location unless a feature truly needs it.
3. **Role-based access.** Every read/write is scoped to the user's care circle and role. Enforce on the backend (e.g., row-level security), not just by hiding UI.
4. **Elder dignity and consent.** The elder is a user, not a monitored object. Show them what is shared and with whom.
5. **No third-party trackers or analytics** in the app.
6. **Health disclaimer.** Medicine reminders are reminders only — the app never suggests doses or treatments. AI features must not give medical advice.
7. **Demo data is fake.** Use invented personas only. Never use real people's health information.
8. **Data control.** Support (or plan for) data export and account/circle deletion.

---

## 6. UX Rules

- **Elder screens:** minimum ~20px body text (larger for headings), high contrast, max 1 primary action per card, no hidden gestures, no jargon.
- **Caregiver screens:** "What needs attention now?" first — overdue and unassigned items at the top.
- Every task, routine item and appointment always shows **who is responsible**. Nothing is ever ownerless.
- Accessibility: semantic HTML, labels on all buttons, keyboard and screen-reader friendly.
- Simple language throughout. If a grandparent wouldn't understand a label, rewrite it.

---

## 7. How Agents Should Work

1. **Working demo over perfect code.** This is a hackathon. Ship the end-to-end flow first, then polish.
2. **Small, verifiable steps.** After each change, run the app or tests and confirm it works before moving on.
3. **Check before creating.** Look for existing components, hooks and utilities before writing new ones.
4. **Ask before:** changing the tech stack, adding paid services, deleting files, rewriting large parts of the codebase, or changing the data model in a breaking way.
5. **Fix forward.** When something breaks: read the error, fix the root cause, re-test, and note any gotcha in `docs/notes.md` so it doesn't happen again.
6. **Commit often** with clear messages (e.g., `feat: add handover form`, `fix: routine status not syncing`). Never commit `.env`, `node_modules`, or build output.
7. **Keep it simple.** Prefer fewer dependencies and readable code over clever abstractions. Comment non-obvious logic.

---

## 8. Suggested Project Structure

```
/
├── AGENTS.md            # this file
├── README.md            # project overview, PS ID R3, setup, demo steps
├── .env.example         # placeholder env vars (real .env is git-ignored)
├── .gitignore
├── docs/
│   ├── notes.md         # learnings, gotchas, decisions
│   ├── data-model.md    # entities and relationships
│   └── demo-script.md   # 3-minute presentation flow
├── src/                 # application code
└── seed/                # fake demo data (personas, routines, tasks)
```

### Core data model (starting point)
- `CareCircle` — one per elder
- `Member` — user + role within a circle
- `RoutineItem` — recurring schedule (title, time, recurrence, assignee)
- `RoutineLog` — status per occurrence (done / missed / skipped, by whom, when)
- `Appointment` — date/time, place, escort, notes
- `Task` — title, due date, assignee, status
- `Handover` — from member, to member, done, pending, concerns, timestamp

---

## 9. Submission Checklist

- [ ] PS ID **R3** clearly shown in the app (e.g., footer/about) and in `README.md`
- [ ] App runs from a clean clone using the commands in section 4
- [ ] Seeded demo family with realistic (fake) data
- [ ] Elder mode, caregiver dashboard, and handover flow all demo-able
- [ ] Privacy measures listed in `README.md`
- [ ] Demo script rehearsed (`docs/demo-script.md`)
