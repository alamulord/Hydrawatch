'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { 
  getTelemetryHistoryApi, 
  getTelemetryStatsApi, 
  getAlertStatsApi, 
  getDevicesApi 
} from '../../lib/api';
import { TelemetryReading, TelemetryStats, AlertStats, AudienceMode } from '../../types';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Cpu, 
  Database, 
  Droplets, 
  FileText, 
  Layers, 
  Microscope, 
  RefreshCw, 
  ShieldAlert, 
  Sparkles, 
  TrendingUp, 
  Waves, 
  Zap 
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  CartesianGrid, 
  XAxis, 
  YAxis, 
  Tooltip 
} from 'recharts';

export default function DashboardPage() {
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [stats, setStats] = useState<TelemetryStats | null>(null);
  const [alertStats, setAlertStats] = useState<AlertStats | null>(null);
  const [activeMetric, setActiveMetric] = useState<'wqi_score' | 'ph' | 'temperature_c' | 'turbidity_ntu' | 'dissolved_oxygen_mg_l' | 'tds_ppm'>('wqi_score');
  const [audienceMode, setAudienceMode] = useState<AudienceMode>('dual');
  const [loading, setLoading] = useState(true);

  const [wsConnected, setWsConnected] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [historyData, statsData, alertsData] = await Promise.all([
        getTelemetryHistoryApi({ limit: 20 }),
        getTelemetryStatsApi(),
        getAlertStatsApi().catch(() => null)
      ]);
      setReadings(historyData);
      setStats(statsData);
      setAlertStats(alertsData);
    } catch (err) {
      console.error('Failed to fetch telemetry dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Zero-Latency WebSocket Real-Time Telemetry Stream
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000/api/v1/telemetry/ws';
    let socket: WebSocket | null = null;

    try {
      socket = new WebSocket(wsUrl);
      socket.onopen = () => setWsConnected(true);
      socket.onmessage = (event) => {
        try {
          const newReading: TelemetryReading = JSON.parse(event.data);
          setReadings((prev) => [newReading, ...prev.filter(r => r.id !== newReading.id).slice(0, 49)]);
        } catch (e) {}
      };
      socket.onclose = () => setWsConnected(false);
    } catch (err) {}

    const interval = setInterval(loadData, 3000);
    return () => {
      if (socket) socket.close();
      clearInterval(interval);
    };
  }, []);

  const latestReading = readings[0];
  const wqiScore = latestReading ? latestReading.wqi_score : (stats?.avg_wqi || 0);

  const getWqiStatusBadge = (score: number) => {
    if (score >= 80) return <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-mono font-bold flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> OPTIMAL WATER HEALTH</span>;
    if (score >= 65) return <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full text-xs font-mono font-bold flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5" /> CAUTION ADVISED</span>;
    return <span className="px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-full text-xs font-mono font-bold flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5" /> CRITICAL ENVIRONMENT ALERT</span>;
  };

  // Recharts metric trajectory formatting
  const chartData = [...readings].reverse().map((r) => ({
    time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    wqi_score: r.wqi_score,
    ph: r.metrics.ph,
    temperature_c: r.metrics.temperature_c,
    turbidity_ntu: r.metrics.turbidity_ntu,
    dissolved_oxygen_mg_l: r.metrics.dissolved_oxygen_mg_l,
    tds_ppm: r.metrics.tds_ppm
  }));

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Top Control & Audience Mode Switcher Bar */}
        <div className="glass-panel p-6 tech-border relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="px-2.5 py-0.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-md text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" /> GEMINI AI DIAGNOSTICS READY
                </span>
                <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-md text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1.5 animate-pulse">
                  <Zap className="w-3 h-3" /> {wsConnected ? 'WEBSOCKET PUSH ACTIVE' : 'LIVE POLL STREAM'}
                </span>
                {getWqiStatusBadge(wqiScore)}
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                HydraWatch Submarine Platform Dashboard
              </h1>
              <p className="text-xs text-slate-400 font-mono mt-1">
                Real-Time Multi-Spectral Optical & Biogeochemical Submarine Telemetry
              </p>
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto">
              <button
                onClick={loadData}
                disabled={loading}
                className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>REFRESH STREAM</span>
              </button>
            </div>
          </div>

          {/* Presentation Audience Mode Selector (from Prototype Audit) */}
          <div className="mt-6 pt-4 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <Microscope className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-mono uppercase text-slate-300 font-bold">Presentation Audience Mode:</span>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 w-full sm:w-auto font-mono text-xs">
              <button
                onClick={() => setAudienceMode('dual')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${audienceMode === 'dual' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                Dual / Combined
              </button>
              <button
                onClick={() => setAudienceMode('general')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${audienceMode === 'general' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                General Reader
              </button>
              <button
                onClick={() => setAudienceMode('scientific')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${audienceMode === 'scientific' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                Limnologist
              </button>
            </div>
          </div>
        </div>

        {/* Top 4 Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel p-5 tech-border">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold">Water Quality Index</span>
                <div className="text-3xl font-extrabold text-white font-mono mt-1">{wqiScore}/100</div>
              </div>
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl">
                <Droplets className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400 font-mono">
              Status: <span className="text-emerald-400 font-bold">OPTIMAL</span> (Weighted 5-Parameter Index)
            </div>
          </div>

          <div className="glass-panel p-5 tech-border">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold">Active Alerts</span>
                <div className="text-3xl font-extrabold text-white font-mono mt-1">{alertStats?.active_count || 0}</div>
              </div>
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400 font-mono">
              Critical: <span className="text-rose-400 font-bold">{alertStats?.critical_count || 0}</span> | High: <span className="text-amber-400 font-bold">{alertStats?.high_count || 0}</span>
            </div>
          </div>

          <div className="glass-panel p-5 tech-border">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold">Active Devices</span>
                <div className="text-3xl font-extrabold text-white font-mono mt-1">1</div>
              </div>
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <Cpu className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400 font-mono">
              Vessel: <span className="text-white font-bold">HW-ASV-001</span> (100% Signal)
            </div>
          </div>

          <div className="glass-panel p-5 tech-border">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-mono uppercase text-slate-400 font-bold">Total Ingested Readings</span>
                <div className="text-3xl font-extrabold text-white font-mono mt-1">{stats?.total_readings || readings.length}</div>
              </div>
              <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                <Database className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            <div className="mt-3 text-xs text-slate-400 font-mono">
              Ingestion Protocol: <span className="text-cyan-400 font-bold">v1.0 (REST/WS)</span>
            </div>
          </div>
        </div>

        {/* Middle Section: Chart & Parameter Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Recharts Telemetry Trend Line Chart */}
          <div className="lg:col-span-2 glass-panel p-6 tech-border space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-base font-mono">Telemetry Parameter Trajectory</h3>
              </div>

              {/* Metric Selector Buttons */}
              <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                {(['wqi_score', 'ph', 'temperature_c', 'turbidity_ntu', 'dissolved_oxygen_mg_l', 'tds_ppm'] as const).map((metric) => (
                  <button
                    key={metric}
                    onClick={() => setActiveMetric(metric)}
                    className={`px-2.5 py-1 rounded-lg font-bold uppercase transition-all ${
                      activeMetric === metric
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {metric.replace('_score', '').replace('_c', ' °C').replace('_ntu', ' NTU').replace('_mg_l', ' DO').replace('_ppm', ' TDS')}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full pt-4">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.5rem', color: '#fff', fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey={activeMetric} stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#cyanGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
                  No telemetry stream readings recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Right: Sub-Index Parameter Breakdown */}
          <div className="glass-panel p-6 tech-border space-y-4">
            <h3 className="font-bold text-white text-base font-mono flex items-center gap-2 border-b border-slate-800 pb-4">
              <Layers className="w-5 h-5 text-cyan-400" />
              Live Sensor Sub-Indices
            </h3>

            {latestReading ? (
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">pH Level</span>
                  <span className="text-white font-bold">{latestReading.metrics.ph} <span className="text-[10px] text-emerald-400">(Ideal 6.5-8.5)</span></span>
                </div>

                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Temperature</span>
                  <span className="text-white font-bold">{latestReading.metrics.temperature_c} °C</span>
                </div>

                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Turbidity</span>
                  <span className="text-white font-bold">{latestReading.metrics.turbidity_ntu} NTU</span>
                </div>

                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Dissolved Oxygen</span>
                  <span className="text-white font-bold">{latestReading.metrics.dissolved_oxygen_mg_l} mg/L</span>
                </div>

                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">TDS (Solids)</span>
                  <span className="text-white font-bold">{latestReading.metrics.tds_ppm} ppm</span>
                </div>

                {latestReading.metrics.extinction_coefficient_kd && (
                  <div className="p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/30 flex justify-between items-center">
                    <span className="text-cyan-300">Light Extinction (Kd)</span>
                    <span className="text-cyan-400 font-bold">{latestReading.metrics.extinction_coefficient_kd} m⁻¹</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-500 font-mono text-xs">
                Awaiting telemetry payload...
              </div>
            )}
          </div>
        </div>

        {/* Bottom Section: Real-Time Telemetry Stream Table */}
        <div className="glass-panel p-6 tech-border space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <h3 className="font-bold text-white text-base font-mono flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-400" />
              Recent Telemetry Stream Logs
            </h3>
            <span className="text-xs text-slate-500 font-mono">Showing latest {readings.length} readings</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Device</th>
                  <th className="py-3 px-4">Coordinates</th>
                  <th className="py-3 px-4">pH</th>
                  <th className="py-3 px-4">Temp (°C)</th>
                  <th className="py-3 px-4">Turbidity (NTU)</th>
                  <th className="py-3 px-4">DO (mg/L)</th>
                  <th className="py-3 px-4">TDS (ppm)</th>
                  <th className="py-3 px-4">WQI</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {readings.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-900/60 transition-colors">
                    <td className="py-3 px-4 text-slate-400">{new Date(r.timestamp).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-white">{r.device_id.slice(0, 8)}...</td>
                    <td className="py-3 px-4 text-slate-400">{r.location.latitude.toFixed(4)}, {r.location.longitude.toFixed(4)}</td>
                    <td className="py-3 px-4">{r.metrics.ph}</td>
                    <td className="py-3 px-4">{r.metrics.temperature_c}</td>
                    <td className="py-3 px-4">{r.metrics.turbidity_ntu}</td>
                    <td className="py-3 px-4">{r.metrics.dissolved_oxygen_mg_l}</td>
                    <td className="py-3 px-4">{r.metrics.tds_ppm}</td>
                    <td className="py-3 px-4 font-bold text-cyan-400">{r.wqi_score}</td>
                    <td className="py-3 px-4">
                      {r.is_anomaly ? (
                        <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-md text-[10px] font-bold">ANOMALY</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md text-[10px] font-bold">NORMAL</span>
                      )}
                    </td>
                  </tr>
                ))}
                {readings.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-6 text-center text-slate-500 font-mono">
                      No telemetry stream readings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
