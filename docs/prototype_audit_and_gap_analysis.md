# HydraWatch Prototype Audit & Gap Analysis

**Source Prototype:** `hydrawatch---omninemesis-control-system`  
**Target Codebase:** `hydrawatch` (Monorepo)  
**Date:** July 2026  
**Status:** Architectural Review & Feature Integration Blueprint  

---

## 1. Executive Summary

An in-depth audit of the **Omninemesis Prototype 1** codebase (`hydrawatch---omninemesis-control-system`) revealed several high-value domain models, derived physical metrics, multi-audience presentation layers, and AI diagnostic capabilities.

While our production monorepo architecture (FastAPI + PostgreSQL + Next.js 14) is significantly more robust in security, database normalization, and backend performance, **incorporating the domain concepts from the prototype will elevate HydraWatch from a basic sensor logger to an industry-leading water body monitoring platform.**

---

## 2. Key Audit Findings: What Is Present in the Prototype vs. Missing in Our Codebase

| Feature Category | Prototype 1 Capability | Current HydraWatch State | Action Plan |
|---|---|---|---|
| **Submarine & Optical Sensors** | Measures Depth, Pressure, Water Density, Surface Light (lux), Underwater Light (lux), Light Extinction ($K_d$), and IMU Tilt/Gyro ($x,y,z$). | Tracks pH, Temp, Turbidity, DO, TDS, Lat, Lng, Altitude only. | **Extend schema:** Add `depth_m`, `pressure_bar`, `density_g_cm3`, `light_surface_lux`, `light_underwater_lux`, `extinction_coefficient_kd`, and `imu_tilt_x/y` to `SensorReading` model. |
| **Dual-Audience Presentation** | Supports 3 presentation modes: **General Reader** (plain English summary for non-scientists) vs. **Limnologist** (technical biogeochemistry detail) vs. **Dual / Combined**. | Single technical view; raw numbers and alert messages. | **Implement UI & AI Mode Switcher:** Add `audienceMode` toggle (`dual`, `general`, `scientific`) to frontend and schema. |
| **Categorized Anomaly Engine** | Classifies anomalies into 4 domain categories: `Biological`, `Security / Human Activity` (poaching/dredging), `Chemical Balance`, and `Physical Anomaly`. | Binary `is_anomaly` flag and raw threshold alerts. | **Upgrade Alert System:** Add `category`, `general_summary`, `scientific_detail`, and `action_item` columns to `alerts` and `sensor_readings`. |
| **Predictive Warnings** | Generates predictive risk warnings with timeframe (24–48h), probability %, trigger factors list, and preventative measures list. | Threshold breaches fire post-event only (no predictive warnings). | **Add Predictive Warning Engine:** Create `predictive_warnings` schema and service to calculate risk horizon warnings. |
| **Biogeochemical Estimates** | Calculates derived metrics: Extinction Coefficient ($K_d$), Salinity ($ppt$), estimated Nitrates ($\text{NO}_3^-$), and Phosphates ($\text{PO}_4^{3-}$). | Direct sensor measurements only. | **Add Derived Metrics Service:** Implement sub-index estimator functions in `app/services/ai_service.py`. |
| **Gemini AI Water Engine** | Integrated Gemini 3.6 Flash structured JSON prompt for dual-audience analysis & diagnostics with local domain rule fallback. | MVP WQI formula + basic threshold rule engine. | **Integrate Gemini Diagnostic Service:** Add `app/services/ai_diagnostics.py` powered by Gemini with fallback to rule engine. |
| **Telemetry Simulator** | Built-in WebSocket simulation generator (`TOGGLE_SIMULATION` packet at 5Hz with realistic mathematical jitter). | Manual ingestion via HTTP POST only. | **Add Hardware Simulator:** Add ESP32 / ASV telemetry simulator script to `firmware/esp32/simulator.py`. |

---

## 3. Detailed Component Breakdown

### 3.1 Extended Sensor & Vessel Metrics (Hardware Payload)

The prototype collects submarine vehicle telemetry that is missing from our initial `SensorReading` model:

```python
# Proposed Extension to backend/app/models/telemetry.py
class SensorReading(Base):
    # Existing Fields...
    temperature_c = Column(Float, nullable=False)
    ph = Column(Float, nullable=False)
    turbidity_ntu = Column(Float, nullable=False)
    dissolved_oxygen_mg_l = Column(Float, nullable=False)
    tds_ppm = Column(Float, nullable=False)

    # NEW: Submarine & Optical Sensor Fields (from Prototype 1)
    depth_m = Column(Float, nullable=True)                  # Submarine depth
    pressure_bar = Column(Float, nullable=True)             # Hydrostatic pressure
    density_g_cm3 = Column(Float, nullable=True)            # Water density
    light_surface_lux = Column(Float, nullable=True)        # Solar irradiance at surface
    light_underwater_lux = Column(Float, nullable=True)     # Light at subsurface sensor
    extinction_coefficient_kd = Column(Float, nullable=True)# Kd = (ln(Is) - ln(Iu)) / depth
    tilt_x = Column(Float, nullable=True)                   # IMU roll angle
    tilt_y = Column(Float, nullable=True)                   # IMU pitch angle
```

---

### 3.2 Dual-Audience Presentation Layer

The prototype introduced a crucial product feature: **communicating with two different stakeholders simultaneously.**

```typescript
// Dual-Audience UI Strategy
export type AudienceMode = 'dual' | 'general' | 'scientific';

// Example General Reader Output (Plain Language)
"Overall water quality in Lake Chivero is GOOD (87/100). The water is safe for local fish, but elevated sunlight and warmth might support algae growth in shallow bays over the next 48 hours."

// Example Limnologist Output (Scientific Precision)
"Limnological diagnostic confirms near-neutral carbonate-bicarbonate buffering capacity at pH 7.42. Extinction coefficient Kd = 0.42 m⁻¹ with subsurface spectral attenuation delta of 62%. Current ionic dissolved solids (215 ppm) indicate low anthropogenic pollution."
```

---

### 3.3 Security & Human Activity Detection (Poaching / Illegal Dredging)

One of the most unique features in the prototype is detecting **Security & Human Activity anomalies**:
- **Poaching / Illegal Net Dragging:** Detected by abrupt turbidity spikes combined with acoustic motor cavitation frequencies.
- **Unauthorized Dredging / Benthic Disturbance:** Detected by bottom layer turbidity jumps without surface weather changes.
- **Illegal Chemical Discharge:** Detected by rapid conductivity/TDS shifts near shorelines.

---

### 3.4 Predictive Environmental Warnings Engine

Instead of only alerting *after* a threshold is breached, the prototype calculates **predictive warnings**:

```json
{
  "id": "warn_001",
  "title": "Cyanobacteria & Micro-Algae Proliferation Trajectory",
  "timeframe": "36 - 48 Hours",
  "probability": 78,
  "risk_level": "Warning",
  "general_warning": "Water condition is good currently, but warm temperatures and high sunlight may cause rapid algae growth in 2 days.",
  "scientific_prediction": "PAR at 1200 lux combined with temperature 22.4°C creates favorable conditions for Microcystis aeruginosa bloom.",
  "trigger_factors": [
    "Water temperature > 24.0°C",
    "Surface solar radiation > 1000 lux",
    "Stagnant water velocity < 0.05 m/s"
  ],
  "preventative_measures": [
    "Deploy micro-bubble oxygenator at shallow depth",
    "Schedule automated spectral chlorophyll-a scanning mission"
  ]
}
```

---

## 4. Integration Blueprint into Our Monorepo

We will merge these prototype innovations into our production roadmap:

1. **Sprint 2 (Next):** Incorporate extended sensor columns (`depth_m`, `pressure_bar`, `light_surface_lux`, `light_underwater_lux`, `extinction_coefficient_kd`) into the database schema and OpenAPI spec.
2. **Sprint 3 (Telemetry & AI):** Add the Gemini AI Dual-Audience Water Diagnostic Engine (`general_summary` vs. `scientific_detail`) with domain rule fallback.
3. **Sprint 4 (Alerts):** Add anomaly categories (`Biological`, `Security / Poaching`, `Chemical`, `Physical`) and predictive warning payloads.
4. **Sprint 6 (Frontend Dashboard):** Build the `AudienceMode` toggle (`Dual`, `General`, `Scientific`) into Next.js components.
5. **Sprint 8 (Hardware Integration):** Implement the telemetry WebSocket simulator script with realistic jitter algorithms.
