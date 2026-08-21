export type UserRole = 'researcher' | 'developer' | 'admin' | 'auditor';

export interface User {
  id: string;
  email: string;
  full_name?: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export type LocationType = 'lake' | 'river' | 'dam' | 'reservoir' | 'wetland';

export interface WaterBody {
  id: string;
  name: string;
  location_type: LocationType;
  country: string;
  region?: string;
  latitude: number;
  longitude: number;
  area_km2?: number;
  description?: string;
  created_at: string;
  device_count?: number;
}

export type DeviceType = 'asv_vessel' | 'stationary_buoy' | 'handheld_probe';
export type DeviceStatus = 'active' | 'inactive' | 'error' | 'calibrating';

export interface Device {
  id: string;
  serial_number: string;
  device_type: DeviceType;
  water_body_id?: string;
  water_body_name?: string;
  firmware_version: string;
  status: DeviceStatus;
  last_seen_at?: string;
  created_at: string;
}

export interface DeviceRegisterResponse {
  id: string;
  serial_number: string;
  device_type: DeviceType;
  water_body_id?: string;
  firmware_version: string;
  status: DeviceStatus;
  api_key: string;
  created_at: string;
}

export interface DeviceDiagnostics {
  id: string;
  serial_number: string;
  status: DeviceStatus;
  firmware_version: string;
  last_seen_at?: string;
  total_readings_count: number;
  latest_wqi?: number;
  battery_level_pct?: number;
  is_online: boolean;
}

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  altitude_m?: number;
}

export interface TelemetryMetrics {
  temperature_c: number;
  ph: number;
  turbidity_ntu: number;
  dissolved_oxygen_mg_l: number;
  tds_ppm: number;
  battery_level_pct?: number;
  depth_m?: number;
  pressure_bar?: number;
  density_g_cm3?: number;
  light_surface_lux?: number;
  light_underwater_lux?: number;
  extinction_coefficient_kd?: number;
  tilt_x?: number;
  tilt_y?: number;
}

export interface TelemetryReading {
  id: string;
  device_id: string;
  timestamp: string;
  location: LocationCoordinates;
  metrics: TelemetryMetrics;
  wqi_score: number;
  is_anomaly: boolean;
}

export interface TelemetryStats {
  total_readings: number;
  avg_wqi: number;
  avg_ph: number;
  avg_temp: number;
  avg_turbidity: number;
  avg_tds: number;
  min_ph: number;
  max_ph: number;
  max_turbidity: number;
  max_tds: number;
  anomaly_count: number;
}

export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type AlertCategory = 'Biological' | 'Security / Human Activity' | 'Chemical Balance' | 'Physical Anomaly';
export type AlertStatus = 'active' | 'acknowledged' | 'resolved';

export interface Alert {
  id: string;
  reading_id: string;
  device_id: string;
  serial_number?: string;
  water_body_id?: string;
  water_body_name?: string;
  title: string;
  severity: AlertSeverity;
  category: AlertCategory;
  general_summary: string;
  scientific_detail: string;
  action_item: string;
  status: AlertStatus;
  acknowledged_by_user_id?: string;
  acknowledged_by_user_name?: string;
  acknowledged_at?: string;
  resolved_by_user_id?: string;
  resolved_by_user_name?: string;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface AlertStats {
  total_alerts: number;
  active_count: number;
  acknowledged_count: number;
  resolved_count: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  by_category: Record<string, number>;
}

export type AudienceMode = 'dual' | 'general' | 'scientific';

export interface ComplianceReport {
  id: string;
  title: string;
  water_body_id: string;
  water_body_name?: string;
  format: 'pdf' | 'csv';
  report_type: string;
  file_path: string;
  file_size_bytes: number;
  created_at: string;
}

export interface ReportGeneratePayload {
  title: string;
  water_body_id: string;
  start_date: string;
  end_date: string;
  format: 'pdf' | 'csv';
  report_type: string;
}
