# PROJECT_NOTES.md — QuickTerms Backend

## Project Summary
QuickTerms is a backend-only JSON API built for a hackathon to help small founders and student builders run pre-audit readiness checks on visible web page scan data (form fields, checkbox states, button styles, banner text, price labels, visible disclosures, and visible third-party scripts) plus optional Terms and privacy policy text. It evaluates inputs against India's Consumer Protection (E-Commerce) (Amendment) Rules, 2026 and Digital Personal Data Protection (DPDP) Act notice/consent obligations, returning findings, a pre-audit readiness score (0-100), a confidence value, "says vs does" contradictions, items needing manual or backend verification, and copyable Before -> After fixes.

Disclaimer: QuickTerms is a pre-audit readiness helper only. It is NOT legal advice, a licence, or an official certificate, and never claims otherwise anywhere in code, comments, or output.

## Stack
- Runtime: Node.js 22 LTS
- Language: TypeScript (strict mode)
- Web framework: Express
- Schema validation: Zod
- Testing: Vitest and Supertest
- Logging: pino
- AI SDK: Official Google Gen AI SDK for Gemini (optional, with non-LLM fallback)
- Database: None
- OS / Shell: Windows with PowerShell
