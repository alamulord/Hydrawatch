'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getDevicesApi, registerDeviceApi, getWaterBodiesApi, getDeviceDiagnosticsApi } from '../../lib/api';
import { Device, WaterBody, DeviceRegisterResponse, DeviceDiagnostics } from '../../types';
import { 
  Activity, 
  CheckCircle2, 
  Copy, 
  Cpu, 
  Filter, 
  Key, 
  Plus, 
  RefreshCw, 
  Search, 
  ShieldAlert, 
  Wifi, 
  X 
} from 'lucide-react';

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Register Device Modal state
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [serialNumber, setSerialNumber] = useState('');
  const [deviceType, setDeviceType] = useState('asv_vessel');
  const [selectedWaterBodyId, setSelectedWaterBodyId] = useState('');
  const [firmwareVersion, setFirmwareVersion] = useState('1.0.0');
  const [createdDeviceKey, setCreatedDeviceKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Diagnostics Modal state
  const [selectedDiagDevice, setSelectedDiagDevice] = useState<DeviceDiagnostics | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [devicesData, wbData] = await Promise.all([
        getDevicesApi(statusFilter || undefined),
        getWaterBodiesApi().catch(() => [])
      ]);
      setDevices(devicesData);
      setWaterBodies(wbData);
    } catch (err) {
      console.error('Failed to load devices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialNumber.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await registerDeviceApi({
        serial_number: serialNumber.trim(),
        device_type: deviceType,
        water_body_id: selectedWaterBodyId || undefined,
        firmware_version: firmwareVersion
      });
      setCreatedDeviceKey(res.api_key);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to register device');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const viewDiagnostics = async (deviceId: string) => {
    try {
      const diag = await getDeviceDiagnosticsApi(deviceId);
      setSelectedDiagDevice(diag);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch device diagnostics');
    }
  };

  const filteredDevices = devices.filter((d) =>
    d.serial_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.water_body_name && d.water_body_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-panel p-6 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Cpu className="w-6 h-6 text-cyan-400" />
              Hardware Devices & Submarine Fleet Registry
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Registered ASV Vessels, Stationary Buoys, and Handheld Probes with SHA-256 API Key Authentication
            </p>
          </div>

          <button
            onClick={() => {
              setSerialNumber('');
              setCreatedDeviceKey(null);
              setIsRegisterOpen(true);
            }}
            className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>REGISTER NEW DEVICE</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="glass-panel p-4 tech-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 text-xs font-mono">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by serial number or water body..."
              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center gap-3">
            <Filter className="w-4 h-4 text-cyan-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="calibrating">Calibrating</option>
              <option value="error">Error</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Devices Table */}
        <div className="glass-panel p-6 tech-border">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                  <th className="py-3 px-4">Serial Number</th>
                  <th className="py-3 px-4">Device Type</th>
                  <th className="py-3 px-4">Assigned Water Body</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Firmware</th>
                  <th className="py-3 px-4">Last Seen</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredDevices.map((dev) => (
                  <tr key={dev.id} className="hover:bg-slate-900/60 transition-colors">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-cyan-400" /> {dev.serial_number}
                    </td>
                    <td className="py-3 px-4 uppercase text-slate-400">{dev.device_type.replace('_', ' ')}</td>
                    <td className="py-3 px-4 font-bold text-cyan-300">{dev.water_body_name || 'Unassigned'}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 border rounded-full text-[10px] font-bold uppercase ${
                        dev.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                        dev.status === 'calibrating' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                        'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        {dev.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">v{dev.firmware_version}</td>
                    <td className="py-3 px-4 text-slate-400">
                      {dev.last_seen_at ? new Date(dev.last_seen_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => viewDiagnostics(dev.id)}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 rounded-lg text-xs font-bold transition-all"
                      >
                        DIAGNOSTICS
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredDevices.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500 font-mono">
                      No hardware devices found matching filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Register Device Modal */}
        {isRegisterOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-panel p-6 tech-border max-w-md w-full space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="font-bold text-white text-base font-mono">Register New Hardware Device</h3>
                <button onClick={() => setIsRegisterOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!createdDeviceKey ? (
                <form onSubmit={handleRegisterSubmit} className="space-y-4 font-mono text-xs">
                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">
                      Hardware Serial Number:
                    </label>
                    <input
                      type="text"
                      required
                      value={serialNumber}
                      onChange={(e) => setSerialNumber(e.target.value)}
                      placeholder="e.g. HW-ASV-002"
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">
                      Device Type:
                    </label>
                    <select
                      value={deviceType}
                      onChange={(e) => setDeviceType(e.target.value)}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="asv_vessel">ASV Autonomous Submarine Vessel</option>
                      <option value="stationary_buoy">Stationary Monitoring Buoy</option>
                      <option value="handheld_probe">Handheld Field Probe</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">
                      Assigned Water Body:
                    </label>
                    <select
                      value={selectedWaterBodyId}
                      onChange={(e) => setSelectedWaterBodyId(e.target.value)}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="">Unassigned (General Pool)</option>
                      {waterBodies.map((wb) => (
                        <option key={wb.id} value={wb.id}>{wb.name} ({wb.location_type})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">
                      Firmware Version:
                    </label>
                    <input
                      type="text"
                      value={firmwareVersion}
                      onChange={(e) => setFirmwareVersion(e.target.value)}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsRegisterOpen(false)}
                      className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-bold hover:bg-slate-700"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/20 disabled:opacity-50"
                    >
                      {isSubmitting ? 'REGISTERING...' : 'GENERATE DEVICE KEY'}
                    </button>
                  </div>
                </form>
              ) : (
                /* Prominent API Key Display Box */
                <div className="space-y-4 font-mono text-xs">
                  <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300">
                    <strong>IMPORTANT:</strong> Save this device API key now. For security reasons, it will NOT be shown again!
                  </div>

                  <div>
                    <span className="block text-slate-400 font-bold uppercase mb-2">Device API Key:</span>
                    <div className="flex items-center gap-2 p-3 bg-slate-950 border border-cyan-500/50 rounded-xl text-cyan-400 text-sm font-extrabold select-all">
                      <Key className="w-4 h-4 shrink-0" />
                      <span className="truncate">{createdDeviceKey}</span>
                      <button
                        onClick={() => copyToClipboard(createdDeviceKey)}
                        className="ml-auto p-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 rounded-lg text-cyan-300 transition-all shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    {copiedKey && <span className="text-[10px] text-emerald-400 mt-1 block">Copied to clipboard!</span>}
                  </div>

                  <button
                    onClick={() => setIsRegisterOpen(false)}
                    className="w-full py-3 bg-cyan-500 text-slate-950 font-bold rounded-xl font-mono text-xs shadow-lg shadow-cyan-500/20"
                  >
                    DONE & CLOSE
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Device Diagnostics Modal */}
        {selectedDiagDevice && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-panel p-6 tech-border max-w-md w-full space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="font-bold text-white text-base font-mono flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-400" /> Device Hardware Diagnostics
                </h3>
                <button onClick={() => setSelectedDiagDevice(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Serial Number</span>
                  <span className="text-white font-bold">{selectedDiagDevice.serial_number}</span>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Connection Status</span>
                  <span className={`font-bold flex items-center gap-1.5 ${selectedDiagDevice.is_online ? 'text-emerald-400' : 'text-slate-500'}`}>
                    <Wifi className="w-3.5 h-3.5" /> {selectedDiagDevice.is_online ? 'ONLINE (Signal 100%)' : 'OFFLINE'}
                  </span>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Firmware Version</span>
                  <span className="text-cyan-400 font-bold">v{selectedDiagDevice.firmware_version}</span>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Total Telemetry Count</span>
                  <span className="text-white font-bold">{selectedDiagDevice.total_readings_count} readings</span>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Latest WQI Score</span>
                  <span className="text-cyan-400 font-bold">{selectedDiagDevice.latest_wqi ?? 'N/A'}</span>
                </div>
              </div>

              <button
                onClick={() => setSelectedDiagDevice(null)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold rounded-xl text-xs transition-all"
              >
                CLOSE DIAGNOSTICS
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
