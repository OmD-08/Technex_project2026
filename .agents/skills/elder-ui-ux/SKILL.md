---
name: elder-ui-ux
description: Design and audit UI components for R3's elder-friendly mode and caregiver dashboard. Use whenever creating, styling, or improving screens, forms, cards, navigation, or accessibility.
---

# Elder-Friendly UI/UX & Accessibility (R3)

This platform serves two distinct audiences: **older adults** (who need zero friction and zero confusion) and **family caregivers** (who need clarity at a glance).

## Elder Mode Rules (Strict)
1. **Large, legible typography:** Minimum `20px` (`text-xl`) for body text, `28px–36px` for headings and time labels. Never use tiny muted gray text for important info.
2. **High contrast:** Maintain WCAG AAA contrast where possible (`>= 7:1` for text). Avoid light gray on white or pastel text on pastel backgrounds.
3. **One primary action per card:** Each routine item shows *what*, *when*, and one big tap target (minimum `48px × 48px`, ideally `56px+`) such as **"Mark Done"**.
4. **Zero hidden gestures:** No swipe-to-delete, long-press menus, or hover-only tooltips. Every action must be a clearly labeled button.
5. **Plain everyday language:** Use "Morning Medicine", "Take with water", "Doctor Visit" — never technical jargon like "Sync", "Payload", or "Task ID".
6. **Read-aloud & language ready:** Keep strings clean and structured so Web Speech API (`speechSynthesis`) or Hindi/Marathi translations can be wired cleanly.

## Caregiver Dashboard Rules
1. **Attention-first hierarchy:** Show overdue routines, missed medicines, unassigned tasks, and the latest handover at the very top.
2. **Clear ownership everywhere:** Every routine item, appointment, and household task must display **who is responsible** (avatar/initials + name). Nothing is ownerless.
3. **Structured handover UI:** Handovers must visually separate **Done**, **Pending**, **Concerns**, and **Notes** so the incoming caregiver can scan it in 10 seconds.
4. **Mobile-first layout:** Design for `360px–430px` phone screens first, then scale cleanly to desktop.

## Accessibility Checklist
- Semantic HTML (`<main>`, `<nav>`, `<button>`, `<label>`, proper heading hierarchy).
- Explicit `aria-label` on icon-only buttons.
- Visible focus rings (`focus-visible:ring-2`) and full keyboard navigation.
- Never rely on color alone for status (pair green/amber/red with icons and text like "Done", "Due Soon", "Missed").
