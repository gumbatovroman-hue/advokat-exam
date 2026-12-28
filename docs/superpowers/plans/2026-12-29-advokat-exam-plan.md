# Advokat Exam Trainer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an offline-capable PWA web trainer for the Russian Bar Qualification Exam (Moscow / Moscow Region) containing all 355 official FPA test questions (edition 21.08.2025) with legally verified keys, all 42 APMO oral exam tickets (168 structured study guides + 504 mini-quiz questions), KIS AR exam simulation (90 questions / 60 min / pass >= 80), study modes, and a combined oral-bank quiz.

**Architecture:** Static React 19 + TypeScript + Vite + Tailwind CSS v4 + `vite-plugin-pwa` application using `HashRouter` for local/GitHub Pages/Vercel compatibility. All exam content lives in validated, lazy-loaded JSON chunks (`fpa-questions.json` + 6 ticket chunks `tickets-01-07.json`..`tickets-36-42.json` + lightweight `tickets/index.json`). User progress persists locally via an isolated `ProgressStore` interface over `localStorage` with JSON export/import.

**Tech Stack:** React 19, TypeScript 5, Vite 6, Tailwind CSS v4, `react-router-dom`, `lucide-react`, `vite-plugin-pwa`, Vitest, Python 3 (built-in `zipfile`/`xml.etree.ElementTree` for `.docx` parsing).

**Spec:** `docs/superpowers/specs/2026-12-29-advokat-exam-design.md`

## Global Constraints

- Repository path: `C:\Users\gumba\Documents\GitHub\advokat-exam`.
- Language: Russian UI and content throughout; concise professional legal style without AI clichés.
- Source `.docx` files must be copied read-only into `source-docs/` and never modified.
- Exact FPA KIS AR exam rules: 90 random questions from 355, 60-minute countdown timer, pass threshold >= 80 correct answers; `multiple` choice requires exact set equality.
- 100% content coverage in v1: all 355 FPA questions (`1..355`), all 42 APMO tickets × 4 questions = 168 study guides (~350–600 words each), and 3 mini-quiz questions per oral question (= 504 questions).
- Statutory collision rule: `correctIndices` reflects what KIS AR scores; if law changed after 21.08.2025, populate `lawUpdateNote` and display a visible warning banner in UI.
- Keyboard shortcuts in quiz views: `1`–`9` (and `0` for option 10) toggle/select options, `Enter` checks/advances, arrow keys navigate where applicable — disabled whenever an `<input>` or `<textarea>` has focus.
- Windows PowerShell note: invoke `npm.cmd` / `npx.cmd` instead of `npm` / `npx` if ExecutionPolicy blocks `.ps1`.

## Review Focus

1. **Multiple-choice order & partial match:** Selecting `[3, 1]` must equal `[1, 3]`, while `[1]` against `[1, 3]` must be scored strictly wrong (Task 5).
2. **Merged tables & page breaks in FPA `.docx`:** 354 tables hold 355 questions; parser must split by `Задание № N` rows and stitch multi-page options without dropping a single question or option (Task 2).
3. **Corrupt `localStorage` or invalid JSON import:** Malformed or wrong-schema JSON must never crash the app or overwrite existing progress; return a structured error (Task 5).
4. **Exam timer expiration & accidental page reload:** Timer hitting `00:00` must auto-submit current answers; reloading mid-exam must offer/restore the active exam session from storage (Task 5 & Task 7).
5. **Keyboard shortcuts vs. text inputs:** Pressing `1`–`9` or `Enter` inside search inputs or personal note textareas must never trigger quiz option selection or submission (Task 7).

---

### Task 1: Project Scaffolding, Source Copy, Types & Taxonomy

**Files:**
- Create: `source-docs/fpa-tests-2025.docx` (copy of uploaded FPA file)
- Create: `source-docs/apmo-tickets.docx` (copy of uploaded APMO file)
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`
- Create: `src/index.css`, `src/main.tsx`
- Create: `src/types/exam.ts`
- Create: `src/data/taxonomy.ts`

**Interfaces:**
- Produces in `src/types/exam.ts`:
  - `SelectionType = 'single' | 'multiple'`
  - `FpaOption = { index: number; text: string }`
  - `FpaQuestion = { id: number; topicId: FpaTopicId; prompt: string; selectionType: SelectionType; options: FpaOption[]; correctIndices: number[]; normRef: string; explanation: string; lawUpdateNote?: string }`
  - `MiniQuizQuestion = { id: string; oralId: string; ticketNumber: number; questionNumber: number; branchId: BranchId; prompt: string; selectionType: SelectionType; options: FpaOption[]; correctIndices: number[]; normRef: string; explanation: string }`
  - `OralAnswer = { summary: string; plan: string[]; norms: string[]; sections: { heading: string; content: string }[]; lawyerRole: string; examTips: string[] }`
  - `OralQuestion = { id: string; ticketNumber: number; questionNumber: number; branchId: BranchId; title: string; answer: OralAnswer; miniQuiz: MiniQuizQuestion[] }`
  - `OralIndexItem = { id: string; ticketNumber: number; questionNumber: number; branchId: BranchId; title: string; chunk: string }`
  - `OralStudyStatus = 'unread' | 'reading' | 'learned' | 'review'`
  - `ProgressState` (with `version: 1`, `fpaStats`, `examHistory`, `oralStatus`, `oralQuizStats`)
- Produces in `src/data/taxonomy.ts`:
  - `FPA_TOPICS` (10 topics with `id`, `title`, `shortTitle`, `description`)
  - `LAW_BRANCHES` (12 branches with `id`, `title`, `shortTitle`)

- [ ] **Step 1:** Initialize `git` repo in `C:\Users\gumba\Documents\GitHub\advokat-exam`, copy both uploaded `.docx` files into `source-docs/`, and scaffold `package.json` with React 19, Vite, TypeScript, Tailwind CSS v4, `react-router-dom`, `lucide-react`, `vite-plugin-pwa`, `vitest`, `@testing-library/react`, `jsdom`.
- [ ] **Step 2:** Install dependencies (`npm.cmd install`) and configure `vite.config.ts` (Tailwind v4 plugin + VitePWA manifest for offline caching), `vitest.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`.
- [ ] **Step 3:** Create `src/types/exam.ts` and `src/data/taxonomy.ts` with all exported types and constants.
- [ ] **Step 4:** Verify TypeScript compilation (`npx.cmd tsc --noEmit`) and commit.

---

### Task 2: Deterministic `.docx` Parser & Data Validator

**Files:**
- Create: `scripts/parse-docx.py`
- Create: `scripts/validate-data.mjs`
- Create: `scripts/raw/fpa-raw.json` (generated)
- Create: `scripts/raw/tickets-raw.json` (generated)

**Interfaces:**
- Produces `scripts/raw/fpa-raw.json`: array of 355 `{ id, prompt, selectionType, expectedOptionCount, options: [{ index, text }] }`.
- Produces `scripts/raw/tickets-raw.json`: array of 168 `{ id, ticketNumber, questionNumber, title }`.
- Produces `scripts/validate-data.mjs`: CLI supporting `--fpa`, `--tickets`, and full validation (exit 0 on pass, exit 1 with exact error list on fail).

- [ ] **Step 1:** Implement `scripts/parse-docx.py` using Python stdlib `zipfile` + `xml.etree.ElementTree` to parse `source-docs/fpa-tests-2025.docx` by scanning all table rows sequentially and splitting on `Задание № <N>` (handling merged tables and multi-page splits) and `source-docs/apmo-tickets.docx` by `Билет <N>` and numbered questions `1.`–`4.`.
- [ ] **Step 2:** Run `python scripts/parse-docx.py` and verify output asserts: exactly 355 FPA questions (`1..355`, zero gaps, every question has non-empty prompt and `options.length === expectedOptionCount`) and exactly 42 tickets × 4 = 168 oral questions.
- [ ] **Step 3:** Implement `scripts/validate-data.mjs` validating `src/data/fpa-questions.json`, `src/data/tickets/index.json`, and all 6 ticket chunks (`tickets-01-07.json` .. `tickets-36-42.json`) against schema, count invariants (355, 168, 504), `correctIndices` bounds, and non-empty legal references.
- [ ] **Step 4:** Commit parser, raw JSONs, and validator.

---

### Task 3: Author & Legally Verify All 355 FPA Test Questions

**Files:**
- Create: `scripts/fpa-batches/batch-01.json` .. `batch-10.json` (intermediate)
- Create: `scripts/merge-fpa.py`
- Create: `src/data/fpa-questions.json`

**Interfaces:**
- Consumes: `scripts/raw/fpa-raw.json`, `FPA_TOPICS` from `src/data/taxonomy.ts`.
- Produces: `src/data/fpa-questions.json` matching `FpaQuestion[]` (length 355).

- [ ] **Step 1:** Split `scripts/raw/fpa-raw.json` into 10 batches (~35–36 questions each) and verify key statutory norms (63-ФЗ, КПЭА, Стандарты ФПА, Разъяснения КЭС, Приказ Минюста № 288, Хартия) using legal MCP `amazingcat` where needed.
- [ ] **Step 2:** Populate `topicId`, `correctIndices`, `normRef`, `explanation`, and (where statute changed after 21.08.2025) `lawUpdateNote` for all 10 batches via parallel subagents/workers.
- [ ] **Step 3:** Merge batches with `scripts/merge-fpa.py` (preserving verbatim `prompt` and `options` from `fpa-raw.json`) into `src/data/fpa-questions.json`.
- [ ] **Step 4:** Run `node scripts/validate-data.mjs --fpa` and spot-check tricky multi-select & statutory-deadline questions (e.g., № 1, 8, 14–16, 61–71, 130–146, 201–205, 333–355). Expected: PASS with 0 errors.
- [ ] **Step 5:** Commit `src/data/fpa-questions.json`.

---

### Task 4: Author 42 APMO Oral Tickets (168 Study Guides + 504 Mini-Quiz Questions)

**Files:**
- Create: `src/data/tickets/tickets-01-07.json`
- Create: `src/data/tickets/tickets-08-14.json`
- Create: `src/data/tickets/tickets-15-21.json`
- Create: `src/data/tickets/tickets-22-28.json`
- Create: `src/data/tickets/tickets-29-35.json`
- Create: `src/data/tickets/tickets-36-42.json`
- Create: `src/data/tickets/index.json`
- Create: `scripts/build-ticket-index.py`

**Interfaces:**
- Consumes: `scripts/raw/tickets-raw.json`, `LAW_BRANCHES` from `src/data/taxonomy.ts`.
- Produces: 6 chunk JSON files matching `OralQuestion[]` (28 questions each, 3 mini-quiz questions per oral question = 84 mini-quiz questions per chunk) + `src/data/tickets/index.json` matching `OralIndexItem[]` (168 entries).

- [ ] **Step 1:** Generate the 6 ticket chunks in parallel (6 workers, 7 tickets / 28 oral questions each), enforcing structured Russian legal answers (350–600 words: `summary`, `plan`, `norms`, `sections`, `lawyerRole`, `examTips`) and 3 practical mini-quiz questions per oral question.
- [ ] **Step 2:** Run `python scripts/build-ticket-index.py` to generate `src/data/tickets/index.json` and verify verbatim question titles against `scripts/raw/tickets-raw.json`.
- [ ] **Step 3:** Run `node scripts/validate-data.mjs` (full validation: 355 FPA + 168 oral + 504 mini-quiz). Expected: PASS with 0 errors.
- [ ] **Step 4:** Commit ticket chunks and index.

---

### Task 5: Core Exam Engine, Progress Store & Data Loader (TDD)

**Files:**
- Create: `src/lib/examEngine.ts`
- Create: `src/lib/progressStore.ts`
- Create: `src/lib/dataLoader.ts`
- Test: `src/lib/__tests__/examEngine.test.ts`
- Test: `src/lib/__tests__/progressStore.test.ts`

**Interfaces:**
- Produces in `src/lib/examEngine.ts`:
  - `isAnswerCorrect(selected: number[], correct: number[]): boolean`
  - `buildKisArExam(questions: FpaQuestion[], count?: number): FpaQuestion[]` (default `count = 90`)
  - `evaluateKisArExam(questions: FpaQuestion[], answers: Record<number, number[]>, elapsedSeconds: number): ExamAttempt` (`passed = score >= 80`)
  - `filterFpaQuestions(questions: FpaQuestion[], mode: FpaStudyMode, progress: ProgressState, topicId?: string): FpaQuestion[]`
  - `buildOralQuiz(pool: MiniQuizQuestion[], options: { mode: OralQuizMode; count?: number; branchId?: string; ticketNumber?: number }, progress: ProgressState): MiniQuizQuestion[]`
- Produces in `src/lib/progressStore.ts`:
  - `createDefaultProgress(): ProgressState`
  - `loadProgress(storage?: Storage): ProgressState`
  - `saveProgress(state: ProgressState, storage?: Storage): void`
  - `exportProgressJson(state: ProgressState): string`
  - `importProgressJson(raw: string): { ok: true; state: ProgressState } | { ok: false; error: string }`
  - `saveActiveExamSession(session: ActiveExamSession | null, storage?: Storage): void`
  - `loadActiveExamSession(storage?: Storage): ActiveExamSession | null`
- Produces in `src/lib/dataLoader.ts`:
  - `loadFpaQuestions(): Promise<FpaQuestion[]>`
  - `loadTicketIndex(): Promise<OralIndexItem[]>`
  - `loadTicketChunk(chunk: string): Promise<OralQuestion[]>`
  - `loadOralQuestion(id: string): Promise<OralQuestion | undefined>`
  - `loadAllMiniQuizzes(): Promise<MiniQuizQuestion[]>`

- [ ] **Step 1:** Write failing Vitest tests in `src/lib/__tests__/examEngine.test.ts` covering: exact set equality for `multiple` (`[3,1]` vs `[1,3]` true; `[1]` vs `[1,3]` false), 90 unique questions for KIS AR, pass threshold 79 = fail / 80 = pass, study mode filtering (`mistakes`, `unanswered`, `favorites`, `topic`).
- [ ] **Step 2:** Write failing Vitest tests in `src/lib/__tests__/progressStore.test.ts` covering: default state, round-trip export/import, corrupt JSON / missing fields returning `{ ok: false, error }` without throwing, corrupt `localStorage` falling back cleanly, active exam session persistence.
- [ ] **Step 3:** Run `npx.cmd vitest run` to confirm tests fail.
- [ ] **Step 4:** Implement `src/lib/examEngine.ts`, `src/lib/progressStore.ts`, and `src/lib/dataLoader.ts`.
- [ ] **Step 5:** Run `npx.cmd vitest run` — Expected: all tests PASS.
- [ ] **Step 6:** Commit.

---

### Task 6: App Shell, Progress Context, Dashboard & Stats/Backup Pages

**Files:**
- Create: `src/context/ProgressContext.tsx`
- Create: `src/components/Layout.tsx`
- Create: `src/pages/DashboardPage.tsx`
- Create: `src/pages/StatsPage.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `ProgressStore`, `dataLoader`, `FPA_TOPICS`, `LAW_BRANCHES`.
- Produces: `useProgress()` hook exposing `progress`, `recordFpaAnswer`, `toggleFpaFavorite`, `recordExamAttempt`, `setOralStatus`, `setOralNote`, `recordMiniQuizScore`, `recordOralQuizAnswer`, `importJson`, `exportJson`, `resetProgress`.

- [ ] **Step 1:** Implement `src/context/ProgressContext.tsx` wrapping `ProgressStore` and theme preference (`light`/`dark` persisted in `localStorage`).
- [ ] **Step 2:** Implement `src/components/Layout.tsx` (desktop left sidebar with 5 routes + theme toggle; mobile bottom nav bar).
- [ ] **Step 3:** Implement `src/pages/DashboardPage.tsx` (4 readiness KPI cards + quick action buttons to KIS AR exam, FPA mistakes, next oral ticket, and combined oral test).
- [ ] **Step 4:** Implement `src/pages/StatsPage.tsx` (KIS AR exam history table, accuracy breakdown across 10 FPA topics and 12 law branches, JSON export download, JSON file import with validation feedback, reset with confirmation).
- [ ] **Step 5:** Wire routes in `src/App.tsx` (`HashRouter`). Verify `npx.cmd tsc --noEmit` and commit.

---

### Task 7: FPA Testing Section (KIS AR Exam, Study Modes & Reference)

**Files:**
- Create: `src/components/QuestionCard.tsx`
- Create: `src/hooks/useQuizKeyboard.ts`
- Create: `src/pages/FpaHubPage.tsx`
- Create: `src/pages/FpaExamPage.tsx`
- Create: `src/pages/FpaStudyPage.tsx`
- Create: `src/pages/FpaReferencePage.tsx`
- Test: `src/hooks/__tests__/useQuizKeyboard.test.ts`

**Interfaces:**
- Produces `QuestionCard` reusable across FPA Study, FPA Exam, Mini-Quiz, and Combined Oral Quiz (renders prompt, `single`/`multiple` badge, numbered options, check/reveal states, `normRef`, `explanation`, yellow `lawUpdateNote` callout, favorite toggle).
- Produces `useQuizKeyboard` binding `1`–`9`/`0`/`Enter`/arrows while ignoring events when `target` is `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable`.

- [ ] **Step 1:** Write failing test in `src/hooks/__tests__/useQuizKeyboard.test.ts` verifying option keys & `Enter` fire on `document.body` and are ignored when focused in `<input>` or `<textarea>`.
- [ ] **Step 2:** Implement `src/hooks/useQuizKeyboard.ts` and `src/components/QuestionCard.tsx`. Run `npx.cmd vitest run` — PASS.
- [ ] **Step 3:** Implement `src/pages/FpaHubPage.tsx` (mode selector: KIS AR Exam, 10 topic cards with progress bars, Mistakes, Unanswered, Favorites, All 355 Reference).
- [ ] **Step 4:** Implement `src/pages/FpaExamPage.tsx` (60:00 countdown timer with auto-submit, 1–90 question grid, mid-exam restore banner if saved session exists, finish confirmation, final protocol screen with PASS/FAIL >= 80/90, topic breakdown, full mistake review).
- [ ] **Step 5:** Implement `src/pages/FpaStudyPage.tsx` (instant check, norm + explanation, mistakes removal on correct answer) and `src/pages/FpaReferencePage.tsx` (search across all 355 questions with expandable official answer & norm).
- [ ] **Step 6:** Wire routes in `src/App.tsx`, run `npx.cmd tsc --noEmit` & `npx.cmd vitest run`, and commit.

---

### Task 8: APMO Oral Tickets Reader (42 Tickets / 168 Questions) & Combined Oral Test (504 Questions)

**Files:**
- Create: `src/pages/TicketsCatalogPage.tsx`
- Create: `src/pages/TicketQuestionPage.tsx`
- Create: `src/pages/OralQuizPage.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `loadTicketIndex`, `loadOralQuestion`, `loadAllMiniQuizzes`, `QuestionCard`, `useProgress`.

- [ ] **Step 1:** Implement `src/pages/TicketsCatalogPage.tsx` (toggle «По билетам (1–42)» / «По отраслям», search input, status filter chips, progress indicator per ticket/branch).
- [ ] **Step 2:** Implement `src/pages/TicketQuestionPage.tsx` (structured study guide: Summary, Plan, Norms, Sections, Lawyer Role, Exam Tips; status selector `Не читал`/`В процессе`/`Изучено`/`Повторить`; personal note textarea; embedded 3-question **Мини-тест по теме** at the bottom with instant check & saved score; Previous/Next question navigation).
- [ ] **Step 3:** Implement `src/pages/OralQuizPage.tsx` (combined test over all 504 questions: Random 20/50/90, By Branch, By Ticket, Mistakes; in answer review, include direct link «Открыть конспект (Билет N, вопрос M)»).
- [ ] **Step 4:** Wire routes in `src/App.tsx`, run `npx.cmd tsc --noEmit`, and commit.

---

### Task 9: Final Verification, Production PWA Build & Browser Smoke Check

**Files:**
- Verify: entire repository

- [ ] **Step 1:** Run full data validation (`node scripts/validate-data.mjs`), unit tests (`npx.cmd vitest run`), and production build (`npm.cmd run build`).
- [ ] **Step 2:** Start preview server and verify all 5 main flows (Dashboard, FPA KIS AR Exam, FPA Study, APMO Ticket Reader + Mini-Quiz, Combined Oral Test, Stats JSON export) work cleanly with zero console errors.
- [ ] **Step 3:** Final commit and handoff summary with launch instructions.
