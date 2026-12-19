---
name: gemini-ai
description: Implement and safeguard Gemini AI features (daily family summaries, handover drafting, voice-to-log assistance) for R3. Use when adding or updating AI prompts, Edge Functions, or AI UI components.
---

# Gemini AI Integration (R3)

Use Gemini to **reduce caregiver cognitive load and simplify handovers**, not to add gimmicky chatbots.

## High-Value R3 Use Cases
1. **Daily Family Summary:** Summarize today's `routine_logs`, completed/overdue `tasks`, and tomorrow's `appointments` into 3–4 calm, scannable bullet points for remote family members.
2. **Smart Handover Assistant:** Turn quick rough notes (or voice transcript) from an outgoing caregiver into a structured handover (*Done / Pending / Concerns / Notes*).
3. **Elder Voice Confirmation (optional stretch):** Parse simple spoken updates like *"I took my morning tablet"* into a suggested routine check-off (always confirm with one tap before saving).

## Technical Guardrails
1. **Server-side only:** Call Gemini strictly from a Supabase Edge Function or backend API route using `GEMINI_API_KEY` from server environment variables. Never call Gemini directly from browser code with an embedded key.
2. **Structured outputs:** Request JSON or tightly formatted Markdown with explicit sections so the UI renders reliably.
3. **Graceful fallback:** If the AI call fails, times out, or hits rate limits, fall back cleanly to a deterministic template summary so the demo never breaks.
4. **Minimal context:** Send only anonymized/first-name daily activity items needed for the summary — never send full personal profiles, phone numbers, or sensitive identifiers.

## Mandatory Safety Prompt Rule
Every system prompt must explicitly instruct Gemini:
- **Never give medical advice, diagnoses, or dosage recommendations.**
- **Only summarize facts present in the provided care logs** — never invent completed medicines or appointments.
- **If an urgent medical concern appears in notes, advise contacting a doctor or emergency services.**
