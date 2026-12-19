---
name: security-privacy
description: Enforce R3's privacy-conscious requirements, secret hygiene, role-based access control, data minimization, and health safety guardrails. Use when reviewing code, adding auth/data features, or preparing for judging.
---

# Security & Privacy Guardrails (R3)

"Privacy-conscious" is an explicit requirement in the R3 problem statement. Treat every rule below as non-negotiable.

## 1. Secret & Credential Hygiene
- Never commit `.env`, API keys, Supabase `service_role` keys, or tokens.
- Keep `.env` in `.gitignore` and maintain an up-to-date `.env.example` with placeholder values.
- Only the Supabase `anon` key and project URL may exist in frontend env vars (`VITE_*` / `NEXT_PUBLIC_*`).

## 2. Data Minimization & Elder Dignity
- Store **only** what is required for daily coordination: display names, routines, appointments, tasks, handovers.
- **Do not collect:** Aadhaar/government IDs, full clinical/EHR records, financial details, or continuous GPS tracking.
- **Transparency:** Provide a clear "Who can see this" / Privacy & Sharing view so the elder and family know who is in the Care Circle and what each role can access.
- **User control:** Include (or cleanly wire) data export (JSON) and circle/account deletion controls.

## 3. Access Control
- Enforce Care Circle isolation and role permissions on the **backend (RLS)**, never by hiding buttons in React alone.
- Validate all inputs and avoid rendering unsanitized HTML (`dangerouslySetInnerHTML`).

## 4. Zero Surveillance & Zero Trackers
- Do **not** add Google Analytics, Meta Pixel, Hotjar, or third-party ad/tracking scripts.

## 5. Health & Safety Disclaimer
- Medication items are **reminders only**. Never diagnose conditions, recommend dosages, or provide medical advice anywhere in the UI or AI responses.
- Keep a clear, calm disclaimer in the app footer/about modal.
