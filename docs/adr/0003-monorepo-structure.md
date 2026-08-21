# ADR-0003: Monorepo Project Structure

**Status:** Accepted  
**Date:** July 2026  
**Deciders:** Messier31 Technologies Engineering Team  

---

## Context

The HydraWatch system has five distinct software components:
1. **Backend** — FastAPI cloud API
2. **Frontend** — Next.js web dashboard
3. **Firmware** — ESP32 and STM32 embedded C/C++ code
4. **Edge** — Raspberry Pi gateway service (Python)
5. **Infrastructure** — Docker, Nginx, CI/CD

We must decide: monorepo or polyrepo?

## Decision

We will use a **monorepo** hosted in a single GitHub repository.

## Rationale

| Criterion | Monorepo | Polyrepo |
|---|---|---|
| Shared type definitions | Easy (single source) | Complex (package publishing) |
| Cross-component PRs | Single PR | Multiple PRs |
| CI/CD complexity | Medium | High (multiple pipelines) |
| Suitable team size | Small–Medium | Large |
| OpenAPI contract sharing | Easy (same repo) | Requires publishing |

For a small-to-medium MVP team, a monorepo significantly reduces coordination overhead. The hardware/firmware will be active primarily in Sprint 8 and beyond, so keeping it co-located simplifies JSON schema versioning.

## Directory Layout

```
hydrawatch/
├── backend/
├── frontend/
├── firmware/
├── edge/
├── infra/
├── docs/
└── .github/
```

## Consequences

- `.github/workflows/ci.yml` will use path filters to run only the relevant job (backend or frontend) on file changes.
- `docs/openapi.yaml` is the single source of truth for the REST API contract, shared by both backend (FastAPI generator) and frontend (TypeScript client generator).
- Inter-component breaking changes are visible in a single PR diff.
