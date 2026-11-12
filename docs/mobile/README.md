# 📱 Khetyatra Mobile App — Planning Documents

This directory contains the complete plan for converting the AgroSafe Travel web
platform into a native mobile application. These documents are the source of truth
for the build; update them when decisions change.

## Read in order

| # | Document | Purpose |
|---|----------|---------|
| 00 | [Master Plan](./00_master_plan.md) | Vision, owner decisions (ADR log), scope in/out, phase overview, risks |
| 01 | [Backend Changes](./01_backend_changes.md) | Every API change required for mobile: security, auth, push, pagination, uploads |
| 02 | [App Architecture](./02_app_architecture.md) | Mobile stack, repo layout, navigation, state/data layer, design system, reuse map |
| 03 | [Screen Flows](./03_screen_flows.md) | Screen inventory per role, step-by-step critical flows, UX conventions |
| 04 | [Delivery Roadmap](./04_delivery_roadmap.md) | Phased task lists, acceptance criteria, testing, CI/CD, store launch checklist |

## Status

- [x] Phase 0 — Planning documents authored
- [ ] Phase 0 — Plan walkthrough & approval gate
- [ ] Phase 1 — Backend hardening + mobile-enabling APIs
- [ ] Phase 2 — App scaffold + design system + auth
- [ ] Phase 3 — Guest journey (search → risk → booking → payment)
- [ ] Phase 4 — Alerts, citizen reports, push notifications
- [ ] Phase 5 — Host + admin consoles, settings
- [ ] Phase 6 — Offline, Hindi i18n, polish, store submission

## One-line summary

Ship a single Expo (React Native) app for iOS + Android that reuses the existing
Express API unchanged in contract (only additive endpoints), shares domain logic
with the web app via a new `shared/` workspace package, and adds the four things
the backend is missing for mobile: **push notifications, refresh-token sessions,
pagination, and hardened authorization**.
