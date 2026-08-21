'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getAlertsApi, getAlertStatsApi, acknowledgeAlertApi, resolveAlertApi } from '../../lib/api';
import { Alert, AlertStats, AlertSeverity, AlertCategory, AlertStatus } from '../../types';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Filter, 
  Layers, 
  RefreshCw, 
  ShieldAlert, 
  User, 
  X 
} from 'lucide-react';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<AlertStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [selectedSeverity, setSelectedSeverity] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // Modal state for resolving alerts
  const [resolvingAlertId, setResolvingAlertId] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const [alertsData, statsData] = await Promise.all([
        getAlertsApi({
          severity: selectedSeverity || undefined,
          category: selectedCategory || undefined,
          status: selectedStatus || undefined,
        }),
        getAlertStatsApi()
      ]);
      setAlerts(alertsData);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [selectedSeverity, selectedCategory, selectedStatus]);

  const handleAcknowledge = async (id: string) => {
    try {
      await acknowledgeAlertApi(id);
      loadAlerts();
    } catch (err: any) {
      alert(err.message || 'Failed to acknowledge alert');
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingAlertId || !resolutionNotes.trim()) return;
    setIsSubmitting(true);
    try {
      await resolveAlertApi(resolvingAlertId, resolutionNotes.trim());
      setResolvingAlertId(null);
      setResolutionNotes('');
      loadAlerts();
    } catch (err: any) {
      alert(err.message || 'Failed to resolve alert');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
      case 'High': return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'Medium': return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      default: return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-panel p-6 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-rose-400" />
              Environmental Alerts & Anomaly Feed
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Real-Time Security, Biological, Chemical, and Physical Telemetry Alerts
            </p>
          </div>

          <button
            onClick={loadAlerts}
            disabled={loading}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-mono text-xs font-bold rounded-xl border border-slate-700 transition-all flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>REFRESH ALERTS</span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass-panel p-4 tech-border">
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Total Alerts</span>
            <div className="text-2xl font-extrabold text-white font-mono mt-1">{stats?.total_alerts || 0}</div>
          </div>
          <div className="glass-panel p-4 tech-border">
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Active Unresolved</span>
            <div className="text-2xl font-extrabold text-rose-400 font-mono mt-1">{stats?.active_count || 0}</div>
          </div>
          <div className="glass-panel p-4 tech-border">
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Acknowledged</span>
            <div className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{stats?.acknowledged_count || 0}</div>
          </div>
          <div className="glass-panel p-4 tech-border">
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Resolved</span>
            <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">{stats?.resolved_count || 0}</div>
          </div>
          <div className="glass-panel p-4 tech-border">
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Critical Count</span>
            <div className="text-2xl font-extrabold text-rose-500 font-mono mt-1">{stats?.critical_count || 0}</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="glass-panel p-4 tech-border flex flex-wrap items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-2 text-slate-400 font-bold uppercase">
            <Filter className="w-4 h-4 text-cyan-400" /> Filter Feed:
          </div>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Categories</option>
            <option value="Biological">Biological</option>
            <option value="Security / Human Activity">Security / Human Activity</option>
            <option value="Chemical Balance">Chemical Balance</option>
            <option value="Physical Anomaly">Physical Anomaly</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`glass-panel p-6 tech-border space-y-4 border-l-4 ${
                alert.severity === 'Critical' ? 'border-l-rose-500' :
                alert.severity === 'High' ? 'border-l-rose-400' :
                alert.severity === 'Medium' ? 'border-l-amber-500' : 'border-l-blue-500'
              }`}
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className={`px-2.5 py-0.5 border rounded-full text-[10px] font-bold uppercase ${getSeverityStyle(alert.severity)}`}>
                    {alert.severity} SEVERITY
                  </span>
                  <span className="px-2.5 py-0.5 bg-slate-800 text-slate-300 border border-slate-700 rounded-full text-[10px] uppercase font-bold">
                    {alert.category}
                  </span>
                  <span className="text-xs text-slate-400">Device: <strong className="text-white">{alert.serial_number || alert.device_id}</strong></span>
                </div>

                <div className="text-xs font-mono text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {new Date(alert.created_at).toLocaleString()}
                </div>
              </div>

              <h3 className="text-base font-bold text-white font-mono">{alert.title}</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">General Executive Summary:</span>
                  <p className="text-slate-300">{alert.general_summary}</p>
                </div>
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Scientific Limnology Detail:</span>
                  <p className="text-slate-300 font-mono text-[11px]">{alert.scientific_detail}</p>
                </div>
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-mono text-emerald-300">
                <strong>Recommended Action:</strong> {alert.action_item}
              </div>

              {/* Status and Action Buttons */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
                  Status: <strong className="text-white uppercase">{alert.status}</strong>
                  {alert.acknowledged_by_user_name && (
                    <span className="text-amber-400">&bull; Acked by {alert.acknowledged_by_user_name}</span>
                  )}
                  {alert.resolved_by_user_name && (
                    <span className="text-emerald-400">&bull; Resolved by {alert.resolved_by_user_name}</span>
                  )}
                </div>

                <div className="flex items-center gap-2 font-mono text-xs">
                  {alert.status === 'active' && (
                    <button
                      onClick={() => handleAcknowledge(alert.id)}
                      className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg font-bold transition-all"
                    >
                      ACKNOWLEDGE
                    </button>
                  )}

                  {alert.status !== 'resolved' && (
                    <button
                      onClick={() => { setResolvingAlertId(alert.id); setResolutionNotes(''); }}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg font-bold transition-all shadow-md shadow-emerald-500/20"
                    >
                      RESOLVE ALERT
                    </button>
                  )}
                </div>
              </div>

              {alert.resolution_notes && (
                <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs font-mono text-slate-400">
                  <span className="text-emerald-400 font-bold">Resolution Notes:</span> {alert.resolution_notes}
                </div>
              )}
            </div>
          ))}

          {alerts.length === 0 && (
            <div className="glass-panel p-12 text-center text-slate-500 font-mono text-sm">
              No environmental alerts matching specified filter criteria.
            </div>
          )}
        </div>

        {/* Resolution Modal */}
        {resolvingAlertId && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-panel p-6 tech-border max-w-lg w-full space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="font-bold text-white text-base font-mono">Resolve Environmental Alert</h3>
                <button onClick={() => setResolvingAlertId(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleResolveSubmit} className="space-y-4 font-mono text-xs">
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-2">
                    Resolution Notes & Field Investigation Report:
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Enter details explaining how this alert was investigated, addressed, or verified..."
                    className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setResolvingAlertId(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-bold hover:bg-slate-700"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    {isSubmitting ? 'SAVING...' : 'MARK AS RESOLVED'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
