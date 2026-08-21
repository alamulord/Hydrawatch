# HydraWatch Backend Workers

This directory contains background worker modules for async task processing.

## Purpose

Background workers handle tasks that should not block the main HTTP request/response cycle:

| Worker Module (Planned) | Sprint | Description |
|---|---|---|
| `report_worker.py` | Sprint 9 | Async PDF/CSV report generation |
| `email_worker.py` | Sprint 4 | SendGrid alert email dispatch |
| `sync_worker.py` | Sprint 8 | Edge-to-cloud retry queue processor |
| `ai_retrain_worker.py` | Post-MVP | Periodic River anomaly model retraining |

## Implementation Notes

- Workers will use **FastAPI BackgroundTasks** for simple async jobs (report generation, emails).
- If task volume grows, migrate to **Celery + Redis** or **ARQ** (async Redis queue).
- All workers must log structured JSON via `structlog` — never `print()`.
- Failed tasks must write to the `audit_logs` table with `action = "worker.failed"`.

## Current Status

**Sprint 0 placeholder only.** No workers are implemented yet.
Worker implementation begins in Sprint 4 (email alerts) and Sprint 9 (report generation).
