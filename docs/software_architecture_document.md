# HydraWatch AI Water Body Monitoring System
## Software Architecture Document (SAD)
**Document Version:** 1.0.0  
**Organization:** Messier31 Technologies  
**Date:** July 2026  
**Status:** Approved Technical Blueprint  

---

## 1. Executive Summary

HydraWatch is an AI-powered, offline-first IoT environmental intelligence platform engineered to autonomously monitor lakes, rivers, dams, reservoirs, and wetlands. Operating under **Messier31 Technologies**, the platform processes multi-parameter water sensor data, executes real-time machine learning anomaly detection, displays live GIS analytics, and generates regulatory compliance reports.

This document serves as the authoritative **Software Architecture Document (SAD)**, defining the technical blueprint, component boundaries, communication contracts, security policies, AI pipelines, and deployment topology required to scale HydraWatch from MVP Stage 3 into a enterprise commercial platform.

---

## 2. Business Context & Goals

- **Target Customers & Pilot Partners:** Zimbabwe National Parks (Zimparks), Environmental Management Agency (EMA) Zimbabwe, Zambesia Conservation Company, and municipal water authorities.
- **Primary Mission:** Eliminate manual water sampling delays by providing continuous 24/7 autonomous monitoring of key parameters (pH, Temperature, Turbidity, Total Dissolved Solids, Dissolved Oxygen).
- **Commercial Goal:** Deliver a scalable SaaS and edge hardware package capable of operating in low-connectivity remote environments with sub-second local alerting and automated cloud synchronization.

---

## 3. System Architecture & Edge vs. Cloud Responsibilities

To resolve latency, connectivity loss, and processing overhead, HydraWatch employs a strict **Two-Tier (Edge Gateway + Cloud Platform)** architecture:

```mermaid
graph TD
    subgraph Embedded Hardware Layer
        Sensors[Water Quality Sensors<br/>pH, Temp, Turb, DO, TDS, GPS, IMU] --> ESP32[ESP32 Firmware]
        AuxHardware[Auxiliary Relays / Switches] --> Arduino[Arduino Uno]
        Motors[Propulsion & Steering] --> STM32[STM32 ASV Controller]
        
        ESP32 -->|UART / JSON| OrangePi[Orange Pi Zero Supervisor]
        Arduino -->|I2C| OrangePi
        STM32 -->|UART| OrangePi
    end

    subgraph Edge Gateway Layer (Raspberry Pi 4B)
        OrangePi -->|UART / USB Serial| RPi[Raspberry Pi 4B]
        RPi --> EdgeFastAPI[Edge FastAPI Service]
        EdgeFastAPI --> SQLite[SQLite Edge Buffer DB]
        EdgeFastAPI --> EdgeAI[Lightweight River Anomaly Model]
    end

    subgraph Production Cloud Platform
        RPi -->|REST HTTP / MQTT Sync| Nginx[Nginx Reverse Proxy]
        Nginx --> CloudFastAPI[Cloud FastAPI Production Server]
        CloudFastAPI --> Postgres[(PostgreSQL Database)]
        CloudFastAPI --> FullAI[Full AI Engine<br/>Scikit-learn + LightGBM + XAI]
        CloudFastAPI --> WebSockets[WebSocket Server]
        
        WebSockets --> NextJS[Next.js 14 Web Dashboard]
        CloudFastAPI --> NextJS
    end
```

### Responsibility Matrix

| Feature / Responsibility | Edge Gateway (Raspberry Pi 4B) | Cloud Platform (Production Server) |
|---|---|---|
| **Data Ingestion** | Local UART serial stream from Orange Pi Zero | Centralized REST HTTP & MQTT ingestion endpoints |
| **Persistence** | SQLite local circular cache (7-day buffer) | PostgreSQL relational database (Full history) |
| **Authentication** | Hardware device API keys | JWT tokens, OAuth2, Role-Based Access Control (RBAC) |
| **AI Processing** | Real-time online streaming anomaly detection (River) | Full WQI classification, LightGBM forecasting, & XAI layer |
| **User Interface** | Local diagnostic status page | Next.js 14 Researcher Dashboard, Developer Console, Admin UI |
| **Alerting** | Local buzzer / emergency boat return trigger | SMS, Email, Push Notifications, & WebSockets push |
| **Reporting** | Raw telemetry logs | Automated PDF & CSV compliance reports (EMA format) |

---

## 4. Hardware-Software Communication & Supervisor Layer

### 4.1 Onboard Communication Buses
- **UART (Universal Asynchronous Receiver-Transmitter):** High-speed serial link between ESP32/STM32 microcontrollers and the Orange Pi Zero supervisor.
- **I2C / SPI:** Sensor bus protocols connecting analog-to-digital converters (ADCs), IMU, and GPS modules to ESP32.
- **USB Serial / Internal Network:** Connection linking Orange Pi Zero to Raspberry Pi 4B.
- **REST HTTP & MQTT:** Gateway-to-Cloud telemetry transmission protocols with payload compression.

### 4.2 Orange Pi Zero Onboard Supervisor
The Orange Pi Zero acts as the hardware supervisor responsible for hardware-level orchestration:
- **Packet Ingestion:** Reads raw UART telemetry packets from ESP32 and STM32.
- **Packet Validation:** Validates incoming payloads against the canonical **JSON Schema v1**.
- **Hardware Diagnostics:** Monitors battery voltage, sensor disconnects, and bus parity errors.
- **Fail-Safe Routing:** Instructs the STM32 to trigger return-to-home mode if main gateway communication fails.
- **Payload Forwarding:** Sends cleaned JSON frames to the Raspberry Pi 4B edge gateway.

---

## 5. Standardized Communication Contract (JSON Schema v1)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "HydraWatchTelemetryPayload",
  "type": "object",
  "required": ["device_id", "timestamp", "protocol_version", "metrics", "location"],
  "properties": {
    "device_id": { "type": "string", "example": "HW-ASV-001" },
    "timestamp": { "type": "string", "format": "date-time" },
    "protocol_version": { "type": "string", "enum": ["v1.0"] },
    "location": {
      "type": "object",
      "required": ["latitude", "longitude"],
      "properties": {
        "latitude": { "type": "number", "minimum": -90.0, "maximum": 90.0 },
        "longitude": { "type": "number", "minimum": -180.0, "maximum": 180.0 },
        "altitude_m": { "type": "number" }
      }
    },
    "metrics": {
      "type": "object",
      "required": ["temperature_c", "ph", "turbidity_ntu", "dissolved_oxygen_mg_l", "tds_ppm"],
      "properties": {
        "temperature_c": { "type": "number" },
        "ph": { "type": "number", "minimum": 0.0, "maximum": 14.0 },
        "turbidity_ntu": { "type": "number", "minimum": 0.0 },
        "dissolved_oxygen_mg_l": { "type": "number", "minimum": 0.0 },
        "tds_ppm": { "type": "number", "minimum": 0.0 },
        "battery_level_pct": { "type": "integer", "minimum": 0, "maximum": 100 }
      }
    }
  }
}
```

---

## 6. AI Engine Architecture Pipeline

The HydraWatch AI Engine processes telemetry through a multi-stage sequential analytics pipeline:

```mermaid
flowchart LR
    RawTelemetry[Raw Sensor Metrics] --> Stage1[Stage 1: Water Quality Index Calculation]
    Stage1 --> Stage2[Stage 2: Real-time Anomaly Detection<br/>River Streaming ML]
    Stage2 --> Stage3[Stage 3: Predictive Trend Analysis<br/>LightGBM & Scikit-learn]
    Stage3 --> Stage4[Stage 4: Automated Recommendation Engine]
    Stage4 --> Stage5[Stage 5: Explainable AI Layer<br/>SHAP / Confidence Scores]
```

1. **Stage 1 — Water Quality Index (WQI):** Computes normalized WQI score (0–100) based on weighted sub-indices for pH, DO, Turbidity, TDS, and Temperature.
2. **Stage 2 — Real-Time Streaming Anomaly Detection (River):** Runs online unsupervised anomaly detection at the edge to catch sudden pollution spikes or sensor sensor hardware faults.
3. **Stage 3 — Predictive Trend Analysis (LightGBM):** Models 24-hour and 7-day parameter drift forecasts on the cloud platform.
4. **Stage 4 — Recommendation Engine:** Generates automated field intervention suggestions (e.g., *"High turbidity detected; inspect upstream runoff zone"*).
5. **Stage 5 — Explainable AI (XAI) & Confidence Scoring:** Provides feature attribution scores (SHAP values) and confidence metrics to field researchers.

---

## 7. Security Architecture

HydraWatch enforces a defense-in-depth security model across hardware, network, and application layers:

- **JWT Authentication & RBAC:** Dual access/refresh token pattern using OAuth2 with password flow. Role-Based Access Control classifies accounts into `Researcher`, `Developer`, `System Admin`, and `Auditor`.
- **Device Authentication & API Keys:** Hardware devices authenticate via cryptographically generated API keys (`X-Device-API-Key`) with HMAC signature verification.
- **Transport Security:** All cloud communication requires HTTPS/TLS 1.3 encryption. Internal edge buses enforce checksum verification.
- **Encrypted Secrets & Environment Variables:** Database credentials, JWT secret keys, and third-party tokens are loaded securely via Pydantic v2 environment settings and never committed to source control.
- **Audit Logging:** System actions (user logins, threshold modifications, calibration overrides) emit immutable structured audit log entries.

---

## 8. Database Architecture & Core Entity Schema

The PostgreSQL cloud database models the following core domain entities:

```mermaid
erDiagram
    USERS ||--o{ REPORTS : generates
    USERS ||--o{ AUDIT_LOGS : performs
    WATER_BODIES ||--o{ DEVICES : hosts
    DEVICES ||--o{ SENSOR_READINGS : emits
    DEVICES ||--o{ ALERTS : triggers
    SENSOR_READINGS ||--o{ AI_PREDICTIONS : analyzes
    DEVICES ||--o{ MISSIONS : executes

    USERS {
        uuid id PK
        string email
        string hashed_password
        string role
        boolean is_active
        timestamp created_at
    }

    WATER_BODIES {
        uuid id PK
        string name
        string type
        string location_name
        geometry coordinates
    }

    DEVICES {
        uuid id PK
        uuid water_body_id FK
        string serial_number
        string status
        string api_key_hash
        timestamp last_seen
    }

    SENSOR_READINGS {
        bigint id PK
        uuid device_id FK
        timestamp timestamp
        float temperature_c
        float ph
        float turbidity_ntu
        float dissolved_oxygen_mg_l
        float tds_ppm
        geometry location
    }

    AI_PREDICTIONS {
        uuid id PK
        bigint reading_id FK
        float wqi_score
        boolean is_anomaly
        float confidence_score
        jsonb feature_contributions
    }

    ALERTS {
        uuid id PK
        uuid device_id FK
        string severity
        string title
        text message
        boolean is_resolved
    }
```

---

## 9. Modular Software Package Tree

```
HydraWatch Platform
├── app/                      # FastAPI Production Backend
│   ├── api/                  # API Endpoint Routers
│   │   ├── v1/
│   │   │   ├── auth.py       # JWT Login & Session Router
│   │   │   ├── devices.py    # Device Management & Registration
│   │   │   ├── telemetry.py  # Telemetry Ingestion Router
│   │   │   ├── ai.py         # AI Inference & Forecast Router
│   │   │   ├── alerts.py     # Threshold & Notification Router
│   │   │   └── reports.py    # PDF/CSV Generator Router
│   ├── core/                 # Core Configuration & Security
│   │   ├── config.py         # Pydantic v2 Settings
│   │   ├── security.py       # Hashing, JWT & RBAC
│   │   └── logging.py        # Structured JSON Logger
│   ├── db/                   # Database Layer
│   │   ├── base.py           # SQLAlchemy Base
│   │   ├── session.py        # Sessionmaker Engine
│   │   └── models/           # ORM Entities
│   ├── services/             # Business Logic & AI Services
│   │   ├── ai_engine.py      # ML Classifier & Anomaly Model
│   │   ├── sync_service.py   # Edge-to-Cloud Sync Engine
│   │   └── report_service.py # EMA Compliance PDF Engine
│   └── main.py               # FastAPI App Initialization
├── firmware/                 # Microcontroller Embedded Source
│   ├── esp32_sensors/        # ESP32 C++ Arduino Code
│   ├── orange_pi_super/      # Orange Pi Serial Supervisor
│   └── stm32_navigation/     # STM32 Motor Driver Firmware
├── frontend/                 # Next.js 14 Web Application
│   ├── app/                  # App Router Pages (Dashboard, GIS, Settings)
│   ├── components/           # Shadcn UI & Sensor Metrics Cards
│   ├── lib/                  # React Query & API Clients
│   └── public/               # Static Assets & Maps
└── docker/                   # Deployment Orchestration
    ├── Dockerfile.backend
    ├── Dockerfile.frontend
    └── docker-compose.yml
```

---

## 10. Deployment Architecture & CI/CD Pipeline

```mermaid
flowchart TD
    Developer[Developer Push to Main] --> GitHub[GitHub Repository]
    GitHub --> GHActions[GitHub Actions CI/CD Pipeline]
    
    subgraph CI/CD Execution
        GHActions --> Step1[Run Pytest Suite & Linting]
        Step1 --> Step2[Build Multi-stage Docker Images]
        Step2 --> Step3[Push to Container Registry]
    end

    Step3 --> ProdServer[Production Server Deployment]
    
    subgraph Production Server Stack
        ProdServer --> NginxProxy[Nginx Reverse Proxy & SSL]
        NginxProxy --> DockerCompose[Docker Compose Cluster]
        DockerCompose --> ContainerFastAPI[FastAPI Backend Container]
        DockerCompose --> ContainerPostgres[PostgreSQL Container]
        DockerCompose --> ContainerNextJS[Next.js Frontend Container]
    end
```

---

## 11. Approval & Sign-Off

This Software Architecture Document (SAD) represents the complete technical blueprint for the **HydraWatch AI Water Body Monitoring System**. All feature development, hardware firmware implementations, API contracts, and infrastructure deployments must strictly adhere to the guidelines established in this document.

**Approved By:**
- **Lead Technical Architect / CTO:** *Messier31 Technologies*
- **Lead Systems Engineer:** *HydraWatch Development Team*
