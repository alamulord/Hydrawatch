import { 
  TokenResponse, 
  User, 
  WaterBody, 
  Device, 
  DeviceRegisterResponse, 
  DeviceDiagnostics, 
  TelemetryReading, 
  TelemetryStats, 
  Alert, 
  AlertStats,
  ComplianceReport
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('hydrawatch_token');
}

export function setStoredToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('hydrawatch_token', token);
  }
}

export function clearStoredToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('hydrawatch_token');
    localStorage.removeItem('hydrawatch_refresh_token');
  }
}

async function fetchWithAuth<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    cache: 'no-store',
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearStoredToken();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'An unexpected error occurred' }));
    throw new Error(errorData.detail || `Request failed with status ${response.status}`);
  }

  return response.json();
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export async function loginApi(email: string, password: string): Promise<TokenResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Invalid credentials' }));
    throw new Error(errorData.detail || 'Login failed');
  }

  const data: TokenResponse = await response.json();
  setStoredToken(data.access_token);
  if (typeof window !== 'undefined') {
    localStorage.setItem('hydrawatch_refresh_token', data.refresh_token);
  }
  return data;
}

export async function getMeApi(): Promise<User> {
  return fetchWithAuth<User>('/auth/me');
}

// ─── Water Bodies API ─────────────────────────────────────────────────────────

export async function getWaterBodiesApi(): Promise<WaterBody[]> {
  return fetchWithAuth<WaterBody[]>('/water-bodies');
}

export async function createWaterBodyApi(data: Partial<WaterBody>): Promise<WaterBody> {
  return fetchWithAuth<WaterBody>('/water-bodies', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ─── Devices API ──────────────────────────────────────────────────────────────

export async function getDevicesApi(status?: string, waterBodyId?: string): Promise<Device[]> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (waterBodyId) params.append('water_body_id', waterBodyId);
  return fetchWithAuth<Device[]>(`/devices?${params.toString()}`);
}

export async function registerDeviceApi(data: {
  serial_number: string;
  device_type: string;
  water_body_id?: string;
  firmware_version?: string;
}): Promise<DeviceRegisterResponse> {
  return fetchWithAuth<DeviceRegisterResponse>('/devices/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getDeviceDiagnosticsApi(deviceId: string): Promise<DeviceDiagnostics> {
  return fetchWithAuth<DeviceDiagnostics>(`/devices/${deviceId}/diagnostics`);
}

// ─── Telemetry API ────────────────────────────────────────────────────────────

export async function getTelemetryHistoryApi(paramsObj: {
  device_id?: string;
  water_body_id?: string;
  is_anomaly?: boolean;
  limit?: number;
} = {}): Promise<TelemetryReading[]> {
  const params = new URLSearchParams();
  if (paramsObj.device_id) params.append('device_id', paramsObj.device_id);
  if (paramsObj.water_body_id) params.append('water_body_id', paramsObj.water_body_id);
  if (paramsObj.is_anomaly !== undefined) params.append('is_anomaly', String(paramsObj.is_anomaly));
  if (paramsObj.limit) params.append('limit', String(paramsObj.limit));

  return fetchWithAuth<TelemetryReading[]>(`/telemetry?${params.toString()}`);
}

export async function getTelemetryStatsApi(paramsObj: {
  device_id?: string;
  water_body_id?: string;
} = {}): Promise<TelemetryStats> {
  const params = new URLSearchParams();
  if (paramsObj.device_id) params.append('device_id', paramsObj.device_id);
  if (paramsObj.water_body_id) params.append('water_body_id', paramsObj.water_body_id);

  return fetchWithAuth<TelemetryStats>(`/telemetry/stats?${params.toString()}`);
}

// ─── Alerts API ───────────────────────────────────────────────────────────────

export async function getAlertsApi(paramsObj: {
  severity?: string;
  category?: string;
  status?: string;
} = {}): Promise<Alert[]> {
  const params = new URLSearchParams();
  if (paramsObj.severity) params.append('severity', paramsObj.severity);
  if (paramsObj.category) params.append('category', paramsObj.category);
  if (paramsObj.status) params.append('status', paramsObj.status);

  return fetchWithAuth<Alert[]>(`/alerts?${params.toString()}`);
}

export async function getAlertStatsApi(): Promise<AlertStats> {
  return fetchWithAuth<AlertStats>('/alerts/stats');
}

export async function acknowledgeAlertApi(alertId: string): Promise<Alert> {
  return fetchWithAuth<Alert>(`/alerts/${alertId}/acknowledge`, { method: 'POST' });
}

export async function resolveAlertApi(alertId: string, notes: string): Promise<Alert> {
  return fetchWithAuth<Alert>(`/alerts/${alertId}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ resolution_notes: notes }),
  });
}

// ─── Reports API ─────────────────────────────────────────────────────────────

export async function generateReportApi(payload: {
  title: string;
  water_body_id: string;
  start_date: string;
  end_date: string;
  format: 'pdf' | 'csv';
  report_type: string;
}): Promise<ComplianceReport> {
  return fetchWithAuth<ComplianceReport>('/reports/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getReportsApi(): Promise<ComplianceReport[]> {
  return fetchWithAuth<ComplianceReport[]>('/reports');
}

export function getReportDownloadUrl(reportId: string): string {
  return `${API_BASE_URL}/reports/${reportId}/download`;
}
