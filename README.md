# Tax Saving Assistant — FY 2025–26

An AI-powered Indian income tax planning and optimisation web application for **FY 2025–26 (AY 2026–27)**. It compares the Old and New Tax Regimes deterministically, extracts structured income and deduction figures from plain-English descriptions, generates personalised tax-saving recommendations with relevance feedback, and stores saved scenarios and financial reports securely per user.

## Live Frontend URL

- **Shared App:** https://ais-pre-oueqxfihuqyoxtt7f74lja-145674965105.asia-east1.run.app

## Problem Statement

Indian taxpayers often struggle to compare the Old and New Tax Regimes, track statutory deduction caps, and identify legal tax-saving opportunities. Manual calculations can lead to confusion and missed savings. **Tax Saving Assistant** combines a deterministic FY 2025–26 tax engine with AI-assisted parsing, explanations, and regime-aware recommendations.

## Curriculum Objectives Covered

1. **Understand Indian Tax Planning Concepts** — Interactive comparison of FY 2025–26 Old vs. New Tax Regime slabs (including Union Budget 2025 updates: ₹75,000 standard deduction and Section 87A zero-tax rebate up to ₹12,00,000 taxable income / ₹12.75L salaried), deduction sections, and an AI concept explainer.
2. **Analyze Income and Deduction Requirements** — Structured inputs across income heads (Salary, HRA, Freelance/Business, Rental, Interest, Equity Capital Gains STCG 111A / LTCG 112A) and Chapter VI-A / Section 24(b) deductions with statutory limits, plus a natural-language AI parser.
3. **Apply Tax Calculation and Web Development Concepts** — Shared deterministic FY 2025–26 tax calculation engine (`src/lib/taxEngine.ts`), Express API routes (`server.ts`), React + TypeScript frontend, and Firebase Cloud Firestore persistence.
4. **Evaluate Tax Optimisation and AI Recommendations** — Visual Old vs. New regime comparison charts, live What-If deduction sliders, breakeven extra-deduction solver, prioritised AI recommendations with estimated annual savings, and Helpful / Not relevant feedback logging.
5. **Create an AI-Powered Tax Planning Application** — End-to-end application integrating computation, deduction optimisation, AI advisory, Google Sign-In authentication, saved scenario history, CSV export, print-ready tax reports, and AI ethics/governance documentation.

## Features

- **Overview Dashboard**: Instant recommended-regime verdict, 4-metric KPI strip, Recharts regime comparison bar chart, interactive What-If deduction sliders, side-by-side computation statement, deduction headroom bars, and slab-by-slab breakdown.
- **Income & Deduction Calculator**: Full FY 2025–26 profile inputs, sample taxpayer personas, live HRA exemption calculator, statutory limit enforcement, and plain-English AI field extraction.
- **AI Advisor**: Prioritised tax-saving plan based strictly on anonymised computed figures, user relevance ratings saved to Firestore, and multi-turn contextual Q&A.
- **Saved Scenarios & Reports**: Google Sign-In with owner-scoped saved scenarios, search and regime filter, AI feedback evaluation log, CSV download, and print-ready tax statement.
- **Tax Guide & Governance**: Reference slab tables, filterable deduction matrix, curriculum summary, and transparent AI ethics and privacy practices.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend**: Express, TypeScript (`server.ts`), Zod validation
- **AI Integration**: `@google/genai` (server-side Interactions API, `gemini-helium`, stateless `store: false`)
- **Authentication & Database**: Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened security rules (`firestore.rules`)

## API Endpoints

| Method | Route | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Basic server and AI configuration health check |
| `POST` | `/api/tax/compute` | Deterministic FY 2025–26 Old vs. New tax computation |
| `POST` | `/api/tax/parse-profile` | Extract structured income and deduction fields from plain English |
| `POST` | `/api/tax/optimize` | Generate prioritised tax-saving recommendations from anonymised totals |
| `POST` | `/api/tax/explain` | Answer FY 2025–26 tax questions grounded in the current snapshot |

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and set your keys:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   APP_URL="http://localhost:3000"
   ```

3. **Run in development**
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.

4. **Type-check and build**
   ```bash
   npm run lint
   npm run build
   ```

5. **Lint Firestore security rules**
   ```bash
   npx eslint firestore.rules
   ```

## AI Ethics, Privacy & Security

- **Deterministic math first**: All tax slabs, Section 87A rebates, marginal relief, surcharge, and 4% Health & Education Cess are computed by `src/lib/taxEngine.ts` rather than generated by an LLM.
- **Data minimisation**: AI requests contain only anonymised numeric totals and statutory categories—never names, emails, or PAN numbers—and execute statelessly with `store: false`.
- **Server-side API key handling**: `GEMINI_API_KEY` is accessed strictly on the Express backend and never exposed to the browser.
- **Owner-scoped persistence**: `firestore.rules` enforces verified-user ownership checks, strict schema validation, immutable audit fields, and server timestamps across `users`, `taxScenarios`, and `aiFeedback`. Review and tailor rules in `firestore.rules` before sharing publicly.

## Disclaimer

This application provides educational tax planning estimates for **FY 2025–26 (AY 2026–27)** based on Finance Act 2025 provisions. It is not formal tax advice or a filing certificate. Verify final returns with a qualified Chartered Accountant or the official Income Tax e-Filing portal.
