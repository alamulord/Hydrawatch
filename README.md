# HydraWatch 🌊

**AI-powered water body monitoring system for autonomous surface vehicle (ASV) and stationary sensor deployments.**

> Built by [Messier31 Technologies](https://messier31.tech)

---

## 🖥️ Live Dashboard Preview

![HydraWatch Dashboard](docs/screenshots/dashboard.png)

---

## MVP Success Criterion

> A device sends a telemetry payload. The backend stores it. The dashboard updates within 10 seconds. WQI is calculated. Threshold alerts are generated. A PDF report can be exported.

If this criterion is met — HydraWatch MVP is complete and demonstrable.

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Backend API** | FastAPI (Python 3.12) |
| **Database** | SQLite (Dev) / PostgreSQL 16 (Prod) |
| **ORM / Migrations** | SQLAlchemy 2.0 + Alembic |
| **Frontend** | Next.js 16 (React 19 + TypeScript + TailwindCSS) |
| **Auth** | JWT (python-jose) + bcrypt |
| **Email Alerts** | SendGrid |
| **AI / Analytics** | Gemini AI Diagnostics + WQI weighted formula + threshold rules |
| **Hardware** | ESP32, Orange Pi Zero, Raspberry Pi 4B |
| **Edge** | Python gateway + SQLite offline buffer |
| **Infrastructure** | Docker + Nginx + Oracle Cloud (backend) + Vercel (frontend) |
| **CI/CD** | GitHub Actions |

---

## Repository Structure

```
hydrawatch/
├── backend/          # FastAPI cloud API & AI engine
├── frontend/         # Next.js 16 real-time monitoring dashboard
├── firmware/         # ESP32, Orange Pi, STM32 firmware
├── edge/             # Raspberry Pi gateway service & offline buffer
├── scripts/          # ASV telemetry simulators & utilities
├── infra/            # Docker Compose, Nginx, CI/CD
├── docs/             # Architecture docs, ADRs, OpenAPI spec, screenshots
└── .github/          # GitHub Actions workflows
```

---

## Local Development Setup

### Prerequisites
- Python 3.12+
- Node.js 20+
- Docker Desktop (optional for containerized deployments)

### 1. Clone and configure environment

```bash
git clone https://github.com/alamulord/Hydrawatch.git
cd Hydrawatch
cp .env.example .env
# Edit .env with your local values if needed
```

### 2. Run Backend API

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

- Swagger UI: [http://localhost:8000/docs](http://localhost:8000/docs)
- Seeded Admin: `admin@hydrawatch.org` / `Password123!`

### 3. Run Frontend Dashboard

```bash
cd frontend
npm install
npm run dev
```

- Live Dashboard: [http://localhost:3000](http://localhost:3000)

### 4. Run ASV Telemetry Simulator (Optional)

In a new terminal window, stream realistic optical, geochemical, and water quality telemetry:

```bash
python firmware/esp32/simulator.py
```

### 5. Run Test Suites

```bash
cd backend
pytest tests/ -v
```

---

## Sprint Roadmap

| Sprint | Focus | Status |
|---|---|---|
| **Sprint 0** | Monorepo scaffold + CI/CD + ADRs + docs | ✅ Done |
| **Sprint 1** | FastAPI core + JWT auth + Users | ✅ Done |
| **Sprint 2** | Devices + Water Bodies API | ✅ Done |
| **Sprint 3** | Telemetry ingestion + WQI + Alerts engine | ✅ Done |
| **Sprint 4** | Alerts CRUD + Email notifications (SendGrid) | ✅ Done |
| **Sprint 5** | Next.js scaffold + Login + Dashboard shell | ✅ Done |
| **Sprint 6** | Live sensor dashboard + WQI gauge | ✅ Done |
| **Sprint 7** | Leaflet GIS map + device markers | ✅ Done |
| **Sprint 8** | Hardware integration + Edge sync service | ✅ Done |
| **Sprint 9** | PDF/CSV reports + download endpoint | ✅ Done |
| **Sprint 10** | Production hardening + Oracle Cloud deploy | ✅ Done |

---

## Production Deployment

- **Backend:** Oracle Cloud Always Free VM (Docker + Nginx + Let's Encrypt)
- **Frontend:** Vercel (Next.js managed hosting)
- **Domain:** `api.hydrawatch.org` (backend) / `hydrawatch.org` (frontend) — pending domain registration

---

## Documentation

- [Build Plan & System Design](docs/build_plan_and_system_design.md)
- [Software Architecture Document](docs/software_architecture_document.md)
- [OpenAPI Specification](docs/openapi.yaml)
- [Contributing Guide](CONTRIBUTING.md)
- [Architecture Decision Records](docs/adr/)

---

## License

Proprietary — Messier31 Technologies © 2026. All rights reserved.
