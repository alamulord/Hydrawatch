# Contributing to HydraWatch

Welcome to the HydraWatch project. This document defines the standards all contributors must follow to ensure a consistent, high-quality codebase.

---

## Table of Contents
1. [Git Flow Branching Strategy](#1-git-flow-branching-strategy)
2. [Commit Message Conventions](#2-commit-message-conventions)
3. [Pull Request Process](#3-pull-request-process)
4. [Backend Coding Standards](#4-backend-coding-standards)
5. [Frontend Coding Standards](#5-frontend-coding-standards)
6. [Testing Requirements](#6-testing-requirements)
7. [Environment Setup](#7-environment-setup)

---

## 1. Git Flow Branching Strategy

```
main          ← Production-ready code only. Protected branch. Requires PR + 1 approval.
  └── dev     ← Integration branch. All feature branches merge here first.
        └── feature/<sprint>-<description>   e.g. feature/s1-jwt-auth
        └── bugfix/<description>             e.g. bugfix/wqi-calculation-clamp
        └── hotfix/<description>             e.g. hotfix/device-api-key-hash
```

**Rules:**
- **Never** commit directly to `main` or `dev`.
- Branch from `dev` for all new features.
- All branches must be merged via a reviewed Pull Request.
- Delete branches after merging.

---

## 2. Commit Message Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/).

```
<type>(<scope>): <short description>

[optional body]

[optional footer]
```

**Types:**

| Type | When to Use |
|---|---|
| `feat` | New feature or endpoint |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `style` | Formatting, no logic change |
| `refactor` | Code restructuring, no behaviour change |
| `test` | Adding or fixing tests |
| `chore` | Build config, dependencies, CI changes |
| `perf` | Performance improvement |

**Examples:**
```
feat(telemetry): add POST /api/v1/telemetry endpoint
fix(wqi): clamp score to 0-100 range
test(auth): add JWT expiry edge case test
docs(adr): add 0003-monorepo-structure ADR
chore(ci): add ruff linting step to GitHub Actions
```

---

## 3. Pull Request Process

1. **Branch naming:** `feature/<sprint-number>-<description>` (e.g. `feature/s1-jwt-auth`).
2. **PR Title:** Must match the commit message convention (e.g. `feat(auth): implement JWT login endpoint`).
3. **PR Description must include:**
   - What was changed and why
   - How to test it locally
   - Screenshot or curl example if it's an API endpoint
4. **Review Requirements:** At least **1 approving review** before merging to `dev`.
5. **CI must pass** before merge is allowed (linting, type checks, tests).
6. **No merge commits.** Use **Squash and Merge** on GitHub.

---

## 4. Backend Coding Standards (Python / FastAPI)

### Code Style
- **Formatter:** `ruff format` (replaces black)
- **Linter:** `ruff check`
- **Type Checker:** `mypy`
- **Target Python:** 3.12+

### Rules
- All functions must have type annotations.
- All public functions must have a docstring.
- No raw SQL strings — use SQLAlchemy ORM exclusively.
- No hardcoded secrets — all config via Pydantic v2 `Settings` from `.env`.
- Endpoint functions must be thin — business logic lives in `services/`.
- All database models live in `backend/app/models/`.
- All Pydantic schemas live in `backend/app/schemas/`.

### Running Checks Locally
```bash
cd backend
ruff check app/
ruff format app/
mypy app/
pytest tests/ -v --cov=app
```

---

## 5. Frontend Coding Standards (Next.js / TypeScript)

- **Formatter:** Prettier
- **Linter:** ESLint (Next.js config)
- **Type Safety:** Strict TypeScript (`"strict": true` in `tsconfig.json`)
- No `any` types without an explicit comment justification.
- All API calls go through `lib/api.ts` — never `fetch()` directly in components.
- All pages live in `frontend/app/<page>/page.tsx`.
- Reusable components live in `frontend/components/`.

### Running Checks Locally
```bash
cd frontend
npm run lint
npm run type-check
npm run build
```

---

## 6. Testing Requirements

### Testing Pyramid

| Level | Tool | Location | Coverage Target |
|---|---|---|---|
| Unit Tests | `pytest` | `backend/tests/unit/` | All services, WQI calculator, alert rules |
| Integration Tests | `pytest` + `httpx` | `backend/tests/integration/` | All API endpoints with test DB |
| Hardware Simulator Tests | `pytest` | `backend/tests/hardware/` | Telemetry ingestion with mocked ESP32 payloads |
| Frontend Visual Tests | Manual / Playwright | Sprint 9 | Dashboard renders correctly |

**Requirement:** Every new endpoint must have at least one passing integration test before the PR can be merged.

---

## 7. Environment Setup

1. Copy `.env.example` to `.env` and fill in your local values:
   ```bash
   cp .env.example .env
   ```

2. Start the local dev stack:
   ```bash
   docker compose -f infra/docker-compose.yml up -d
   ```

3. Run backend locally:
   ```bash
   cd backend
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```

4. Run frontend locally:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. View API docs at: `http://localhost:8000/docs`

---

## Questions?

Open an issue on GitHub or contact the team lead.
