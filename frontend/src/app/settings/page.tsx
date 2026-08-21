'use client';

import React, { useState } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { 
  Bell, 
  Database, 
  Key, 
  Lock, 
  Mail, 
  Save, 
  Server, 
  Settings, 
  Shield, 
  User as UserIcon, 
  Wifi 
} from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'api' | 'system'>('profile');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [samplingFrequency, setSamplingFrequency] = useState('5');
  const [backendUrl, setBackendUrl] = useState('http://localhost:8000/api/v1');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <DashboardShell>
      <div className="space-y-6 max-w-5xl">
        {/* Header */}
        <div className="glass-panel p-6 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Settings className="w-6 h-6 text-cyan-400" />
              System Settings & Security Configuration
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Configure Operator Account, Email Notifications, API Keys & Hardware Sampling Frequency
            </p>
          </div>

          {saveSuccess && (
            <span className="px-3 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-xl font-mono text-xs font-bold">
              ✓ Settings Saved Successfully!
            </span>
          )}
        </div>

        {/* Settings Navigation Tabs */}
        <div className="flex border-b border-slate-800 font-mono text-xs gap-2">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-3 font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'profile' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <UserIcon className="w-4 h-4" /> User Profile & Security
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`px-4 py-3 font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'notifications' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Bell className="w-4 h-4" /> Email Notifications
          </button>

          <button
            onClick={() => setActiveTab('system')}
            className={`px-4 py-3 font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'system' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Server className="w-4 h-4" /> Hardware & Ingestion
          </button>
        </div>

        {/* Tab Content */}
        <form onSubmit={handleSave} className="glass-panel p-6 tech-border space-y-6 font-mono text-xs">
          {activeTab === 'profile' && (
            <div className="space-y-4 max-w-lg">
              <h3 className="font-bold text-white text-base border-b border-slate-800 pb-3">Account Profile</h3>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">Full Name:</label>
                <input
                  type="text"
                  readOnly
                  value={user?.full_name || 'System Administrator'}
                  className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-white opacity-80"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">Email Address:</label>
                <input
                  type="email"
                  readOnly
                  value={user?.email || 'admin@hydrawatch.org'}
                  className="w-full p-3 bg-slate-900 border border-slate-800 rounded-xl text-white opacity-80"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">Assigned Role:</label>
                <span className="inline-block px-3 py-1 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded-lg font-bold uppercase">
                  {user?.role || 'admin'}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4 max-w-lg">
              <h3 className="font-bold text-white text-base border-b border-slate-800 pb-3">SendGrid Email Dispatch Rules</h3>

              <label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-900 rounded-xl border border-slate-800 text-slate-300">
                <input
                  type="checkbox"
                  checked={emailAlerts}
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500 bg-slate-950 border-slate-700"
                />
                <div>
                  <strong className="block text-white">Enable Automated Email Notifications</strong>
                  <span className="text-slate-400 text-[10px]">Dispatch email alerts via SendGrid API when anomalies are flagged</span>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer p-3 bg-slate-900 rounded-xl border border-slate-800 text-slate-300">
                <input
                  type="checkbox"
                  checked={criticalOnly}
                  onChange={(e) => setCriticalOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500 bg-slate-950 border-slate-700"
                />
                <div>
                  <strong className="block text-white">Critical & Emergency Alerts Only</strong>
                  <span className="text-slate-400 text-[10px]">Suppress Low/Medium severity email notifications to reduce inbox noise</span>
                </div>
              </label>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-4 max-w-lg">
              <h3 className="font-bold text-white text-base border-b border-slate-800 pb-3">Hardware Sampling & API Endpoint</h3>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">
                  Submarine Sensor Sampling Period (Seconds):
                </label>
                <select
                  value={samplingFrequency}
                  onChange={(e) => setSamplingFrequency(e.target.value)}
                  className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="2">2 Seconds (High Resolution)</option>
                  <option value="5">5 Seconds (Standard Mission)</option>
                  <option value="10">10 Seconds (Power Saving)</option>
                  <option value="30">30 Seconds (Long-term Buoy)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">
                  FastAPI Cloud API Base URL:
                </label>
                <input
                  type="text"
                  value={backendUrl}
                  onChange={(e) => setBackendUrl(e.target.value)}
                  className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-800 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20"
            >
              <Save className="w-4 h-4" /> SAVE CONFIGURATION
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
