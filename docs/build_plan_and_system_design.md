# HydraWatch AI Water Body Monitoring System
# Build Plan & Complete System Design Architecture
**Organization:** Messier31 Technologies  
**Document Version:** 1.0.0  
**Date:** July 2026  
**Status:** Pre-Implementation Design Blueprint — Requires Approval Before Development Proceeds

---

## 1. Purpose of This Document

This document answers the question: **"What must be designed and decided before writing a single line of application code?"**

Every section below represents a design decision that, if left unresolved, will cause ambiguity, rework, or architectural drift during implementation. Once this document is approved, the team transitions from design into build.

---

## 2. Repository Structure & Monorepo Design

The project uses a **monorepo** layout containing all components (backend, frontend, firmware, infrastructure, docs) under a single root:

```
hydrawatch/
│
├── backend/                          # FastAPI Production Backend (Python)
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── auth.py           # JWT Login, Register, Refresh
│   │   │       ├── devices.py        # Device Registration, Status, Calibration
│   │   │       ├── telemetry.py      # Sensor Data Ingestion & Query
│   │   │       ├── alerts.py         # Alert CRUD and Acknowledgement
│   │   │       ├── waterbodies.py    # Water Body Registry
│   │   │       ├── ai.py             # AI Prediction, WQI, Anomaly Feed
│   │   │       └── reports.py        # PDF/CSV Report Generation
│   │   ├── core/
│   │   │   ├── config.py             # Pydantic v2 Settings
│   │   │   ├── security.py           # JWT Encode/Decode, Bcrypt, RBAC
│   │   │   └── logging.py            # Structured JSON Logger (structlog)
│   │   ├── db/
│   │   │   ├── session.py            # SQLAlchemy Engine & Session
│   │   │   ├── base.py               # Declarative Base
│   │   │   └── migrations/           # Alembic Migration Scripts
│   │   ├── models/                   # SQLAlchemy ORM Models
│   │   ├── schemas/                  # Pydantic Request & Response Schemas
│   │   ├── services/                 # Business Logic & AI Engine Services
│   │   └── main.py                   # FastAPI Application Init
│   ├── tests/                        # Pytest Unit & Integration Tests
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/                         # Next.js 14 Web Dashboard (TypeScript)
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/                # Login Page
│   │   ├── dashboard/                # Main Researcher Dashboard
│   │   ├── devices/                  # Device Management Table
│   │   ├── map/                      # GIS Water Body Map View
│   │   ├── alerts/                   # Alerts Feed & Acknowledgement
│   │   ├── reports/                  # Report Generation & Download
│   │   ├── settings/                 # System & User Settings
│   │   └── admin/                    # Admin Panel (System Admin Role)
│   ├── components/
│   │   ├── ui/                       # Shadcn UI Component Library
│   │   ├── charts/                   # Recharts Sensor Trend Visualizations
│   │   ├── map/                      # Leaflet GIS Map Components
│   │   ├── sensor-cards/             # Live Metric Cards (pH, Temp, DO, etc.)
│   │   └── layout/                   # Sidebar, Header, Footer Layouts
│   ├── lib/
│   │   ├── api.ts                    # TanStack React Query API Client
│   │   └── auth.ts                   # JWT Client-Side Auth Utilities
│   └── public/
│
├── firmware/                         # Embedded Hardware Source Code
│   ├── esp32/                        # ESP32 Arduino C++ Firmware
│   │   ├── sensors/                  # Sensor Driver Libraries
│   │   └── main.ino                  # Telemetry Loop & Serial Output
│   ├── orange_pi/                    # Orange Pi Zero Python Supervisor
│   │   ├── supervisor.py             # UART Packet Router & Validator
│   │   └── schemas.py                # JSON Schema Validator
│   └── stm32/                        # STM32 C Motor/Navigation Firmware
│
├── edge/                             # Raspberry Pi 4B Edge Gateway Service
│   ├── gateway.py                    # Edge FastAPI Diagnostics Server
│   ├── sync_service.py               # Offline Buffer & Cloud Sync Engine
│   ├── edge_db.py                    # SQLite Edge Buffer Manager
│   └── Dockerfile.edge               # Edge Container for RPi Deployment
│
├── infra/                            # Infrastructure & CI/CD
│   ├── docker-compose.yml            # Full-Stack Local Development Cluster
│   ├── docker-compose.prod.yml       # Production Container Configuration
│   ├── nginx/
│   │   └── nginx.conf                # Reverse Proxy & SSL Termination Config
│   └── .github/
│       └── workflows/
│           ├── ci.yml                # CI: Pytest, Lint, Type Check
│           └── cd.yml                # CD: Docker Build & Deploy on Push
│
├── docs/                             # Project Documentation
│   ├── software_architecture_document.md
│   ├── build_plan_and_system_design.md  ← this document
│   ├── openapi.yaml                  # OpenAPI 3.1 Specification
│   ├── json_schema_v1.json           # Hardware Communication JSON Schema
│   ├── hardware_guide.md             # Device Wiring & Calibration Guide
│   └── hydrawatch_trello_setup.csv   # Project Backlog Export
│
└── README.md
```

---

## 3. Complete Database Schema Design

### 3.1 Core Entity Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Primary Key Type | `UUID (string)` | Globally unique across edge + cloud sync without collision |
| Timestamp Timezone | `UTC only` | Consistent across field device timezones |
| Telemetry Table Strategy | Single `sensor_readings` table | Simple for MVP; TimescaleDB hypertable can be added later |
| GIS Storage (MVP) | `latitude / longitude float columns` | No PostGIS dependency for MVP; upgrade path is clear |
| Password Hashing | `bcrypt` via `passlib` | Industry standard; Argon2 considered for future |

### 3.2 Full Database Entity Relationship Design

```
┌─────────────────────────────────────────────────────────────────────┐
│ users                                                               │
│ id              UUID PK                                             │
│ email           VARCHAR UNIQUE NOT NULL                             │
│ hashed_password VARCHAR NOT NULL                                    │
│ full_name       VARCHAR                                             │
│ role            ENUM(researcher, developer, admin, auditor)         │
│ is_active       BOOLEAN DEFAULT TRUE                                │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└────────────────────────┬────────────────────────────────────────────┘
                         │ 1:N generates
┌────────────────────────▼────────────────────────────────────────────┐
│ reports                                                             │
│ id              UUID PK                                             │
│ user_id         UUID FK → users.id                                  │
│ title           VARCHAR NOT NULL                                    │
│ format          ENUM(pdf, csv)                                      │
│ water_body_id   UUID FK → water_bodies.id (nullable)               │
│ date_from / date_to  TIMESTAMPTZ                                    │
│ file_path       VARCHAR                                             │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│ water_bodies                                                        │
│ id              UUID PK                                             │
│ name            VARCHAR UNIQUE NOT NULL                             │
│ location_type   ENUM(lake, river, dam, reservoir, wetland)          │
│ country         VARCHAR DEFAULT 'Zimbabwe'                          │
│ region          VARCHAR                                             │
│ latitude        FLOAT NOT NULL                                      │
│ longitude       FLOAT NOT NULL                                      │
│ area_km2        FLOAT (nullable)                                    │
│ description     TEXT (nullable)                                     │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└────────────────────────┬────────────────────────────────────────────┘
                         │ 1:N hosts
┌────────────────────────▼────────────────────────────────────────────┐
│ devices                                                             │
│ id              UUID PK                                             │
│ serial_number   VARCHAR UNIQUE NOT NULL (index)                     │
│ device_type     ENUM(asv_vessel, stationary_buoy, handheld_probe)   │
│ api_key_hash    VARCHAR NOT NULL                                     │
│ water_body_id   UUID FK → water_bodies.id (nullable)               │
│ firmware_version VARCHAR DEFAULT '0.1.0'                           │
│ status          ENUM(active, inactive, error, calibrating)          │
│ last_seen_at    TIMESTAMPTZ (nullable)                              │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└────────────────────────┬────────────────────────────────────────────┘
                         │ 1:N emits
┌────────────────────────▼────────────────────────────────────────────┐
│ sensor_readings                                                     │
│ id              UUID PK                                             │
│ device_id       UUID FK → devices.id (index)                       │
│ timestamp       TIMESTAMPTZ NOT NULL (index)                        │
│ protocol_version VARCHAR DEFAULT 'v1.0'                            │
│ latitude        FLOAT NOT NULL                                      │
│ longitude       FLOAT NOT NULL                                      │
│ altitude_m      FLOAT (nullable)                                    │
│ temperature_c   FLOAT NOT NULL                                      │
│ ph              FLOAT NOT NULL  CHECK(0 <= ph <= 14)                │
│ turbidity_ntu   FLOAT NOT NULL  CHECK(>= 0)                         │
│ dissolved_oxygen_mg_l FLOAT NOT NULL CHECK(>= 0)                   │
│ tds_ppm         FLOAT NOT NULL  CHECK(>= 0)                         │
│ battery_level_pct INT (nullable) CHECK(0-100)                      │
│ wqi_score       FLOAT NOT NULL                                      │
│ is_anomaly      BOOLEAN DEFAULT FALSE                               │
│ synced_from_edge BOOLEAN DEFAULT FALSE                              │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└────────────────────────┬────────────────────────────────────────────┘
                         │ 1:N analyzed by AI
┌────────────────────────▼────────────────────────────────────────────┐
│ ai_predictions                                                      │
│ id              UUID PK                                             │
│ reading_id      UUID FK → sensor_readings.id                        │
│ model_version   VARCHAR DEFAULT '0.1.0'                             │
│ wqi_score       FLOAT NOT NULL                                      │
│ wqi_category    ENUM(excellent,good,medium,poor,very_poor)          │
│ is_anomaly      BOOLEAN                                             │
│ anomaly_type    VARCHAR (nullable)                                   │
│ confidence_score FLOAT CHECK(0-1)                                   │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└────────────────────────┬────────────────────────────────────────────┘
                         │ 1:N triggers
┌────────────────────────▼────────────────────────────────────────────┐
│ alerts                                                              │
│ id              UUID PK                                             │
│ device_id       UUID FK → devices.id                                │
│ reading_id      UUID FK → sensor_readings.id (nullable)             │
│ severity        ENUM(info, warning, critical, emergency)            │
│ title           VARCHAR NOT NULL                                    │
│ message         TEXT NOT NULL                                       │
│ is_resolved     BOOLEAN DEFAULT FALSE                               │
│ resolved_by     UUID FK → users.id (nullable)                      │
│ resolved_at     TIMESTAMPTZ (nullable)                              │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│ audit_logs                                                          │
│ id              UUID PK                                             │
│ user_id         UUID FK → users.id (nullable)                      │
│ action          VARCHAR NOT NULL                                    │
│ resource_type   VARCHAR                                             │
│ resource_id     UUID (nullable)                                     │
│ ip_address      VARCHAR                                             │
│ metadata        JSONB                                               │
│ created_at      TIMESTAMPTZ DEFAULT NOW()                           │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.3 Database Indexes
- `sensor_readings(device_id, timestamp DESC)` — most-used query pattern for dashboard timelines
- `sensor_readings(timestamp DESC)` — global recent feeds
- `devices(serial_number)` — device API key lookup at ingestion time
- `alerts(device_id, is_resolved)` — unresolved alert feed

---

## 4. Complete API Contract (26 Endpoints)

### 4.1 API Conventions
- **Base URL:** `/api/v1/`
- **User Auth:** `Authorization: Bearer <JWT>`
- **Device Auth:** `X-Device-API-Key: <key>`
- **Pagination:** `?limit=50&offset=0` on all list endpoints
- **Error Format:** `{"error": true, "code": "ERR_CODE", "message": "..."}`
- **Timestamps:** ISO 8601 UTC (`2026-07-26T00:00:00Z`)

### 4.2 Endpoint Registry

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/healthz` | None | Service liveness probe |
| `GET` | `/healthz/ready` | None | Readiness probe |
| `POST` | `/auth/login` | None | User login → JWT tokens |
| `POST` | `/auth/register` | Admin | Create user account |
| `POST` | `/auth/refresh` | Refresh Token | Refresh access token |
| `GET` | `/auth/me` | Bearer | Current user profile |
| `GET` | `/water-bodies` | Bearer | List all water bodies |
| `POST` | `/water-bodies` | Admin | Register new water body |
| `GET` | `/water-bodies/{id}` | Bearer | Single water body details |
| `GET` | `/devices` | Bearer | List all devices |
| `POST` | `/devices/register` | Admin | Register device, get API key |
| `GET` | `/devices/{id}` | Bearer | Device status & metadata |
| `PATCH` | `/devices/{id}/status` | Admin | Update device status |
| `POST` | `/devices/{id}/calibrate` | Admin | Trigger calibration command |
| `GET` | `/devices/{id}/diagnostics` | Bearer | Hardware health |
| `POST` | `/telemetry` | Device Key | Ingest sensor reading |
| `GET` | `/telemetry` | Bearer | Paginated historical readings |
| `GET` | `/telemetry/latest` | Bearer | Most recent reading per device |
| `GET` | `/telemetry/{id}` | Bearer | Single reading detail |
| `GET` | `/alerts` | Bearer | Paginated alerts feed |
| `GET` | `/alerts/{id}` | Bearer | Single alert detail |
| `PATCH` | `/alerts/{id}/resolve` | Bearer | Acknowledge alert |
| `GET` | `/ai/wqi/{device_id}` | Bearer | Latest WQI for device |
| `GET` | `/ai/anomalies` | Bearer | Recent anomaly log |
| `POST` | `/reports/generate` | Bearer | Generate report |
| `GET` | `/reports` | Bearer | List generated reports |
| `GET` | `/reports/{id}/download` | Bearer | Download PDF/CSV |

---

## 5. AI Engine — MVP Scope

> [!IMPORTANT]
> MVP AI scope: **WQI Calculator + Threshold Alert Rules only.** River streaming anomaly detection deferred to Sprint 8.

### 5.1 MVP AI Pipeline

```
POST /telemetry receives payload
          ↓
  Stage 1: WQI Calculator (weighted sub-index formula)
  → output: wqi_score (0-100), wqi_category
          ↓
  Stage 2: Threshold Rule Engine
  pH < 5.5 or > 9.0    → CRITICAL alert
  turbidity > 50 NTU    → WARNING alert
  DO < 3.0 mg/L         → CRITICAL alert
  battery < 15%         → INFO alert
  → output: is_anomaly, alert records written to DB
```

### 5.2 WQI Formula

| Parameter | Weight | Sub-Index Calculation |
|---|---|---|
| pH | 30% | `100 - abs(pH - 7.0) × 20` |
| Dissolved Oxygen | 30% | `min(100, DO / 8.0 × 100)` |
| Turbidity | 20% | `max(0, 100 - turbidity × 2)` |
| TDS | 20% | `max(0, 100 - TDS / 10)` |

| WQI Range | Category |
|---|---|
| 90–100 | Excellent |
| 70–89 | Good |
| 50–69 | Medium |
| 25–49 | Poor |
| 0–24 | Very Poor |

---

## 6. Frontend Component Architecture

```
App (Next.js 14 App Router)
├── (auth)/login/            LoginForm
├── dashboard/               SensorCardGrid + WQIGauge + AlertsPanel
│   ├── SensorCard [pH, Temp, Turbidity, DO, TDS, Battery]
│   ├── WQIScoreGauge        [0-100 radial + category badge]
│   └── RecentAlertsPanel    [last 5 alerts]
├── map/                     WaterBodyMap (Leaflet)
│   ├── WaterBodyMarker      [lat/lng, status dot]
│   ├── DevicePathTrace      [GPS track]
│   └── PopupCard            [WQI + device status]
├── devices/                 DevicesTable + DeviceDetailDrawer
├── alerts/                  AlertsTable + AlertResolveButton
├── reports/                 ReportGeneratorForm + ReportsList
└── admin/                   UserManagementTable + AuditLog
```

**Data Fetching:**
- Live sensor cards → poll `GET /telemetry/latest` every **10 seconds**
- Alerts feed → poll `GET /alerts?is_resolved=false` every **30 seconds**
- Map water bodies → fetch once, refresh every **5 minutes**

---

## 7. Hardware Communication Flow

```
[ESP32] → UART 115200 baud → [Orange Pi Zero Supervisor]
         Validates JSON Schema v1.0
         Routes STM32 motor commands
         ↓
[Raspberry Pi 4B Edge Gateway]
  ├── Stores to SQLite edge buffer (7-day rolling)
  ├── Runs local WQI calculation
  └── If online → POST /api/v1/telemetry (X-Device-API-Key)
      If offline → buffer with exponential backoff retry
                   (5s → 15s → 30s → 60s → 120s)
```

---

## 8. Infrastructure Design

### Local Dev Stack
| Container | Port | Purpose |
|---|---|---|
| `postgres:16-alpine` | 5432 | Database |
| `hydrawatch-backend` | 8000 | FastAPI |
| `hydrawatch-frontend` | 3000 | Next.js |
| `nginx:alpine` | 80 | Reverse proxy |

### CI/CD Pipeline
```
Push to feature/* → CI: ruff + mypy + pytest + next build
Push to main     → CD: Docker build → push → SSH deploy → docker compose up -d
```

---

## 9. Security Implementation Plan

| Layer | Mechanism |
|---|---|
| User Auth | JWT Bearer via `python-jose` + `passlib[bcrypt]` |
| Device Auth | Hashed API keys in `X-Device-API-Key` header |
| RBAC | `Depends(require_role("admin"))` decorators |
| Transport | HTTPS/TLS 1.3 via Nginx + Let's Encrypt |
| Secrets | `.env` file + `.gitignore`, Pydantic v2 settings |
| Audit Logs | `audit_logs` table, append-only on all mutations |

---

## 10. Sprint Build Sequence

| Sprint | Focus | Deliverable |
|---|---|---|
| **Sprint 0** | Monorepo scaffold + Git Flow + CI skeleton | Dev environment live |
| **Sprint 1** | FastAPI core + Alembic + Users + JWT auth | Auth vertical slice passing tests |
| **Sprint 2** | Devices + Water Bodies API | Device management API live |
| **Sprint 3** | Telemetry ingestion + WQI + alert engine | Live telemetry ingested, alerts fire |
| **Sprint 4** | Alerts CRUD + resolution workflow | Alerts live and resolvable |
| **Sprint 5** | Next.js scaffold + Login + protected layout | User can log in, see shell |
| **Sprint 6** | Live sensor dashboard + WQI gauge | Dashboard shows live data |
| **Sprint 7** | Leaflet GIS map + device markers | Map page live |
| **Sprint 8** | ESP32 simulator + RPi sync + offline buffer | End-to-end hardware → cloud |
| **Sprint 9** | PDF/CSV reports + download endpoint | Reports downloadable |
| **Sprint 10** | Production Docker + Nginx SSL + CD + Prometheus | MVP deployed to production |

---

## 11. Open Design Decisions (Required Before Sprint 1)

> [!IMPORTANT]
> These must be answered before any Sprint 1 work begins:

1. **Production Hosting:** Where will the cloud server run? *(VPS / cloud provider / self-hosted?)*
2. **Domain & SSL:** What domain will serve `api.hydrawatch.org`? Will Let's Encrypt be configured?
3. **Alert Notifications:** What service sends email/SMS alerts? *(SendGrid, Mailgun, or none for MVP?)*
4. **Field Device Count:** How many physical devices will be active during the first field test?
5. **Frontend Hosting:** Will Next.js be self-hosted on the same server or deployed separately (e.g., Vercel)?

---

## 12. Definition of Done (Per Sprint)

A sprint is **only complete** when ALL of the following are true:
- [ ] All planned endpoints or UI components implemented
- [ ] Automated tests exist and pass (`pytest` for backend)
- [ ] No linting (`ruff`) or type errors (`mypy`) in changed files
- [ ] Trello / Jira cards moved to `✅ Done`
- [ ] Git branch merged to `dev` via reviewed PR
- [ ] README updated if new setup steps required
