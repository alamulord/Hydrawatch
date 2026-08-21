'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getTelemetryHistoryApi } from '../../lib/api';
import { TelemetryReading } from '../../types';
import { Database, Download, Filter, RefreshCw, Search } from 'lucide-react';

export default function HistoryPage() {
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [anomalyOnly, setAnomalyOnly] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getTelemetryHistoryApi({
        is_anomaly: anomalyOnly ? true : undefined,
        limit: 100
      });
      setReadings(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [anomalyOnly]);

  const handleExportCsv = () => {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
    window.open(`${backendUrl}/telemetry/export`, '_blank');
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-panel p-6 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Database className="w-6 h-6 text-cyan-400" />
              Historical Telemetry Logs & Data Archive
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Complete Archive of Submarine Telemetry Readings with Optical Extinction and Coordinates
            </p>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            <button
              onClick={handleExportCsv}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Download className="w-4 h-4" />
              <span>EXPORT DATASET (CSV)</span>
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl border border-slate-700 transition-all flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="glass-panel p-4 tech-border flex items-center justify-between text-xs font-mono">
          <label className="flex items-center gap-2 cursor-pointer text-slate-300">
            <input
              type="checkbox"
              checked={anomalyOnly}
              onChange={(e) => setAnomalyOnly(e.target.checked)}
              className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-rose-500 focus:ring-rose-500"
            />
            <span className="font-bold">Show Anomaly Events Only</span>
          </label>

          <span className="text-slate-500">Showing {readings.length} archived entries</span>
        </div>

        {/* Log Table */}
        <div className="glass-panel p-6 tech-border">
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
                  <th className="py-3 px-4">Depth (m)</th>
                  <th className="py-3 px-4">Kd (m⁻¹)</th>
                  <th className="py-3 px-4">WQI Score</th>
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
                    <td className="py-3 px-4">{r.metrics.depth_m ?? 'N/A'}</td>
                    <td className="py-3 px-4 text-cyan-400 font-bold">{r.metrics.extinction_coefficient_kd ?? 'N/A'}</td>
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
                    <td colSpan={12} className="py-8 text-center text-slate-500 font-mono">
                      No historical telemetry readings match specified filters.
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
