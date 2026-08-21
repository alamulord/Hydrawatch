# HydraWatch UI/UX Design System & Reusable Component Specification

**Organization:** Messier31 Technologies  
**Document Version:** 1.0.0  
**Target Stack:** Next.js 14 (App Router) + Tailwind CSS + Shadcn UI + Lucide Icons + Recharts + Leaflet GIS  
**Design Theme:** Dark Oceanic Precision (Deep Slate, Aqua Cyan, Emerald Safe, Amber Warning, Rose Critical)

---

## 1. Design System Tokens & Aesthetics

### 1.1 Color Palette Tokens

```css
:root {
  /* Surface & Backgrounds */
  --bg-dark-base: #0B0F17;        /* Deep Space Oceanic Slate */
  --bg-dark-surface: #111827;     /* Component Card Background */
  --bg-dark-elevated: #1F2937;    /* Modal, Dropdown & Hover Surface */
  --border-subtle: #1F2937;       /* Card & Divider Borders */
  --border-active: #374151;       /* Interactive Component Borders */

  /* Core Accent Colors */
  --accent-cyan: #06B6D4;         /* Telemetry & Primary CTA Glow */
  --accent-teal: #14B8A6;         /* Secondary Water Metrics */
  --accent-blue: #3B82F6;         /* Navigation & Links */

  /* Water Quality Index (WQI) & Status Colors */
  --wqi-excellent: #10B981;      /* 90-100: Emerald Green */
  --wqi-good: #06B6D4;           /* 70-89: Cyan Blue */
  --wqi-medium: #F59E0B;         /* 50-69: Amber Warning */
  --wqi-poor: #F97316;           /* 25-49: Orange Alarm */
  --wqi-very-poor: #EF4444;      /* 0-24: Rose Critical Red */

  /* Severity Level Tokens */
  --severity-info: #3B82F6;       /* Blue Info Badge */
  --severity-warning: #F59E0B;    /* Amber Warning Badge */
  --severity-critical: #EF4444;   /* Red Critical Badge */
  --severity-emergency: #8B5CF6;  /* Purple Emergency Alert */

  /* Typography Colors */
  --text-primary: #F9FAFB;        /* High Contrast Main Text */
  --text-secondary: #9CA3AF;      /* Muted Labels & Metadata */
  --text-muted: #6B7280;          /* Disabled / Subtitle Text */
}
```

### 1.2 Typography System

- **Primary Font:** `Inter` (sans-serif) — UI controls, tables, navigation, body copy.
- **Header Font:** `Outfit` (sans-serif) — Main dashboards, metric titles, numbers.
- **Monospace Font:** `JetBrains Mono` — Serial numbers, timestamps, raw JSON, lat/lng coordinates.

| Token | Class / Size | Line Height | Weight | Usage |
|---|---|---|---|---|
| `display-xl` | `text-4xl` (36px) | 1.2 | Bold (700) | WQI Main Score Gauge |
| `heading-lg` | `text-2xl` (24px) | 1.3 | SemiBold (600) | Page Headers |
| `heading-md` | `text-xl` (20px) | 1.4 | Medium (500) | Card Headers |
| `body-md` | `text-sm` (14px) | 1.5 | Normal (400) | Table cells, body copy |
| `caption-sm` | `text-xs` (12px) | 1.4 | Normal (400) | Timestamps, metadata |
| `mono-val` | `font-mono text-lg` | 1.2 | Medium (500) | Live Telemetry Numbers |

---

## 2. Layout & Shell Architecture

### 2.1 Application Shell Wireframe

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ HEADER: Logo [HydraWatch] ── Device Selector [Lake Chivero ASV #1 ▾] ── Connection Status 🟢 ── Profile (Admin) │
├──────────────┬───────────────────────────────────────────────────────────────────────────────────┤
│ SIDEBAR      │ MAIN CONTENT AREA                                                                 │
│              │                                                                                   │
│ 📊 Dashboard │  ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌──────────────────┐  │
│ 🗺️ GIS Map   │  │  Active WQI     │ │  Active Alerts  │ │ Active Devices  │ │  Ingestion Rate  │  │
│ 📟 Devices   │  │   87 (Good) 🟢  │ │   2 Warnings ⚠️ │ │   4 Online 🛰️   │ │   1.0 req/sec ⚡ │  │
│ 🚨 Alerts    │  └─────────────────┘ └─────────────────┘ └─────────────────┘ └──────────────────┘  │
│ 📑 Reports   │                                                                                   │
│ ⚙️ Settings  │  ┌──────────────────────────────────────────────┐ ┌──────────────────────────────┐  │
│              │  │ Live Telemetry Trend (Recharts)              │ │ WQI Radial Breakdown Card    │  │
│              │  │ [pH] [DO] [Turbidity] [TDS]                │ │ [Radial Gauge 0-100]         │  │
│              │  └──────────────────────────────────────────────┘ └──────────────────────────────┘  │
│              │                                                                                   │
│              │  ┌─────────────────────────────────────────────────────────────────────────────┐  │
│              │  │ Real-Time Telemetry Data Stream Table                                       │  │
│              │  └─────────────────────────────────────────────────────────────────────────────┘  │
└──────────────┴───────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Reusable Component Specifications

This section defines the props, state, visual design, and interactive behaviors for all 10 core components.

---

### Component 1: `WQIGaugeCard`

**Description:** Radial gauge visualizing the overall Water Quality Index (0–100) with category badge and parameter sub-index breakdown.

```typescript
interface WQIGaugeCardProps {
  score: number; // 0 - 100
  category: 'excellent' | 'good' | 'medium' | 'poor' | 'very_poor';
  subIndexes: {
    ph: number;               // 0 - 100
    dissolvedOxygen: number; // 0 - 100
    turbidity: number;       // 0 - 100
    tds: number;             // 0 - 100
  };
  lastUpdated: string; // ISO 8601 UTC
  isAnomaly?: boolean;
}
```

**Visual Styling:**
- Dark Slate Card container (`#111827`) with rounded corners (`rounded-xl`), subtle border (`border border-slate-800`).
- Recharts radial progress ring glowing with category color (e.g. Cyan `#06B6D4` for Good, Emerald `#10B981` for Excellent).
- Large centered score font (`text-5xl font-bold Outfit`).
- Category Pill Badge with animated pulse dot if `isAnomaly` is true.

---

### Component 2: `SensorMetricCard`

**Description:** Modular card displaying a single telemetry parameter with live value, unit, status range indicator, and mini sparkline history chart.

```typescript
interface SensorMetricCardProps {
  title: string;                 // e.g. "pH Level"
  value: number;                // e.g. 7.42
  unit: string;                 // e.g. "pH" | "mg/L" | "NTU" | "ppm" | "°C" | "%"
  minNormal: number;            // e.g. 6.5
  maxNormal: number;            // e.g. 8.5
  sparklineData: number[];      // last 15 readings
  status: 'normal' | 'warning' | 'critical';
  icon: string;                 // Lucide icon name
}
```

**Visual Styling:**
- Grid card layout.
- Glassmorphism background (`bg-slate-900/60 backdrop-blur-md`).
- Top row: Lucide Icon + Parameter Title + Status Dot (Green for normal, Amber for warning, Red pulse for critical).
- Middle row: Large Monospace value (`font-mono text-3xl text-white`) + Unit badge.
- Bottom row: Inline SVG sparkline showing historical trajectory over the last 15 seconds.

---

### Component 3: `AlertFeedItem` & `AlertBanner`

**Description:** Interactive alert notification row representing system anomalies or threshold breaches.

```typescript
interface AlertFeedItemProps {
  id: string;
  severity: 'info' | 'warning' | 'critical' | 'emergency';
  title: string;
  message: string;
  deviceName: string;
  timestamp: string;
  isResolved: boolean;
  onResolve?: (id: string) => void;
}
```

**Visual Styling:**
- Left vertical border strip color-coded by severity:
  - `info`: Blue (`#3B82F6`)
  - `warning`: Amber (`#F59E0B`)
  - `critical`: Red (`#EF4444`)
  - `emergency`: Purple (`#8B5CF6`)
- Actionable "Acknowledge / Resolve" button with loading spinner on click.
- Timestamp displayed in relative format (e.g., "2 mins ago").

---

### Component 4: `DeviceStatusBadge`

**Description:** Compact status indicator pill used in tables, maps, and device lists.

```typescript
interface DeviceStatusBadgeProps {
  status: 'active' | 'inactive' | 'error' | 'calibrating';
  lastSeen?: string;
}
```

**Variants:**
- `active`: Emerald pill (`bg-emerald-950/50 text-emerald-400 border-emerald-800`) + animated pulse green dot.
- `inactive`: Slate pill (`bg-slate-800 text-slate-400`) + static gray dot.
- `error`: Rose pill (`bg-rose-950/50 text-rose-400 border-rose-800`) + flashing red alert icon.
- `calibrating`: Amber pill (`bg-amber-950/50 text-amber-400 border-amber-800`) + spinning gear icon.

---

### Component 5: `WaterBodyMapMarker` & `MapPopup`

**Description:** Leaflet GIS map marker representing an active water body monitor or ASV path.

```typescript
interface WaterBodyMapMarkerProps {
  waterBodyName: string;
  latitude: number;
  longitude: number;
  wqiScore: number;
  wqiCategory: string;
  activeDevicesCount: number;
  pathHistory?: Array<[number, number]>; // GPS coordinate trace
}
```

**Visual Styling:**
- Leaflet custom SVG marker with WQI color halo.
- Hover Popover displaying:
  - Water Body Name (e.g. "Lake Chivero — Sector A")
  - Live WQI Score & Badge
  - Active ASVs operating in the area
  - "View Historical Path Trace" toggle button

---

### Component 6: `TelemetryDataTable`

**Description:** High-density real-time data table for historical and live streaming sensor readings.

```typescript
interface TelemetryDataTableProps {
  readings: Array<{
    id: string;
    timestamp: string;
    deviceName: string;
    ph: number;
    tempC: number;
    turbidity: number;
    dissolvedOxygen: number;
    tds: number;
    wqiScore: number;
    isAnomaly: boolean;
  }>;
  isLoading: boolean;
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onExportCSV: () => void;
}
```

**Features:**
- Highlight animation on newly arriving rows (subtle cyan flash fade-out).
- Sortable columns for all 5 parameters + WQI.
- Filter toolbar: Date Range, Water Body, Anomaly Only toggle.
- Column threshold highlighting (e.g., pH < 5.5 highlighted in red text).

---

### Component 7: `ReportGeneratorModal`

**Description:** Dialog modal for configuring and generating PDF or CSV compliance reports.

```typescript
interface ReportGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (config: {
    waterBodyId: string;
    dateFrom: string;
    dateTo: string;
    format: 'pdf' | 'csv';
  }) => Promise<void>;
}
```

**Visual Styling:**
- Dark Slate Modal backdrop (`bg-black/70 backdrop-blur-sm`).
- Form elements: Shadcn Select dropdowns, Date Range picker, Segmented Format Toggle (PDF / CSV).
- "Generating Report..." progress state with progress bar.

---

### Component 8: `SensorCalibrationModal`

**Description:** Guided wizard modal for field technicians calibrating pH, Turbidity, DO, or TDS probes.

```typescript
interface SensorCalibrationModalProps {
  deviceId: string;
  sensorType: 'ph' | 'turbidity' | 'dissolved_oxygen' | 'tds';
  isOpen: boolean;
  onClose: () => void;
}
```

**Wizard Steps:**
1. **Prepare Standard Solution:** Instructions & target value input (e.g. pH 7.00 buffer).
2. **Read Raw Sensor Value:** Live raw voltage/reading stream from ESP32.
3. **Set Calibration Offset:** Auto-calculated offset + manual override.
4. **Save & Sync:** Send calibration command to device via backend endpoint.

---

### Component 9: `UserRoleBadge` & `AuditLogTable`

**Description:** System administration components for RBAC management and security audit trail review.

```typescript
interface UserRoleBadgeProps {
  role: 'admin' | 'developer' | 'researcher' | 'auditor';
}
```

**Variants:**
- `admin`: Purple Badge (`bg-purple-950 text-purple-300 border-purple-800`)
- `developer`: Cyan Badge (`bg-cyan-950 text-cyan-300 border-cyan-800`)
- `researcher`: Emerald Badge (`bg-emerald-950 text-emerald-300 border-emerald-800`)
- `auditor`: Slate Badge (`bg-slate-800 text-slate-300`)

---

### Component 10: `StatCard`

**Description:** Header statistics card used across summary rows.

```typescript
interface StatCardProps {
  title: string;
  value: string | number;
  changeText?: string;            // e.g. "+3.2% from yesterday"
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: string;
}
```

---

## 4. UI Screen Wireframe Specifications

### 4.1 Screen 1 — Login Page `/(auth)/login`
- Centered glassmorphic card on dark oceanic background.
- Branding header: HydraWatch logo + Messier31 Technologies tagline.
- Inputs: Email Address, Password (with show/hide toggle).
- Remember Me checkbox + "Forgot Password" link.
- CTA: "Sign In to Dashboard" (Cyan primary button with hover glow).

### 4.2 Screen 2 — Main Dashboard `/dashboard`
- **Header:** Live system status, active device picker, global connection health pulse.
- **Top Row (4 Stat Cards):** Overall WQI, Active Alerts Count, Online Devices, Ingestion Rate.
- **Middle Section (2 Columns):**
  - Left (60%): Interactive Telemetry Trend Chart (Recharts line chart with parameter toggles: pH, Temp, DO, Turbidity, TDS).
  - Right (40%): WQI Radial Score Gauge + Parameter Sub-Index breakdown list.
- **Bottom Section:** Real-Time Telemetry Streaming Table (last 10 readings, updating dynamically).

### 4.3 Screen 3 — GIS Water Body Map `/map`
- Full-screen Leaflet GIS map with dark map tile layer (CartoDB Dark Matter).
- Water body overlays (polygons / pins) with WQI status color coding.
- Click marker → Slide-over Drawer with device diagnostics, live telemetry, and historical GPS trail.

### 4.4 Screen 4 — Devices Management `/devices`
- Data table listing all registered ASVs, stationary buoys, and handheld probes.
- Columns: Device Serial, Type, Water Body, Status Badge, Firmware Version, Last Seen, WQI Score, Actions (Calibrate, Edit, Deactivate).
- Filter controls: Search by serial, filter by status or type.

### 4.5 Screen 5 — Active Alerts Feed `/alerts`
- Top filter bar: Severity (All, Info, Warning, Critical, Emergency), Resolution Status (Unresolved, Resolved).
- List of alert cards with color-coded severity borders, device links, timestamps, and "Resolve Alert" buttons.

### 4.6 Screen 6 — Compliance Reports Center `/reports`
- "Generate New Report" button → opens `ReportGeneratorModal`.
- Data table of previously generated reports: Title, Format (PDF/CSV icon), Target Water Body, Date Range, File Size, Created At, Action ("Download File").

### 4.7 Screen 7 — System Settings & Admin `/admin`
- Tabbed interface:
  - Tab 1: **User Management** (User list, Role assignment, Add User modal).
  - Tab 2: **Audit Logs** (Filterable security log table with raw JSON metadata viewer).
  - Tab 3: **System Configuration** (Default threshold limits, SendGrid notification settings).

---

## 5. UX Micro-Interactions & Feedback Rules

1. **Real-Time Data Pulse:** When new telemetry arrives via WebSocket or 10s polling, affected metric numbers flash subtle cyan (`#06B6D4`) for 500ms before returning to normal.
2. **Offline Fallback Banner:** If network connection to the FastAPI backend is lost, a fixed top amber banner appears: *"⚠️ Reconnecting to HydraWatch API... Live data paused."*
3. **Threshold Breach Flash:** If a sensor reading violates safety boundaries (e.g. pH drops below 5.5), the metric card background pulses red twice before remaining in critical state.
4. **Button Loading States:** All action buttons (Login, Resolve Alert, Calibrate, Generate Report) disable and display an inline spinner while async operations complete.
