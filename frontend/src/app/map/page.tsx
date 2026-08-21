'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getWaterBodiesApi, getDevicesApi, getTelemetryHistoryApi } from '../../lib/api';
import { WaterBody, Device, TelemetryReading } from '../../types';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Cpu, 
  Droplets, 
  Globe, 
  Layers, 
  MapPin, 
  Navigation, 
  RefreshCw, 
  ShieldAlert, 
  Sliders, 
  Wifi, 
  X 
} from 'lucide-react';

// Dynamic import of Leaflet Map component with ssr disabled
const GisMap = dynamic(() => import('../../components/map/GisMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[500px] glass-panel tech-border flex flex-col items-center justify-center text-cyan-400 font-mono text-xs">
      <Globe className="w-10 h-10 animate-spin mb-3 text-cyan-400" />
      <span>LOADING SATELLITE GIS MAP TILES...</span>
    </div>
  ),
});

export default function MapPage() {
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected entity for slide-over drawer
  const [selectedEntity, setSelectedEntity] = useState<{ type: 'waterbody' | 'device'; data: any } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [wbData, devData, telData] = await Promise.all([
        getWaterBodiesApi().catch(() => []),
        getDevicesApi().catch(() => []),
        getTelemetryHistoryApi({ limit: 50 }).catch(() => [])
      ]);
      setWaterBodies(wbData);
      setDevices(devData);
      setReadings(telData);
    } catch (err) {
      console.error('Failed to load GIS data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <DashboardShell>
      <div className="space-y-6 flex flex-col h-[calc(100vh-6rem)]">
        {/* Top GIS Control Bar */}
        <div className="glass-panel p-4 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
          <div>
            <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2 font-mono">
              <MapPin className="w-5 h-5 text-cyan-400" />
              GIS Satellite Ecosystem Map & Vessel Tracking
            </h1>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              Live Submarine GPS Telemetry & CartoDB Dark Matter Overlay
            </p>
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 border border-emerald-500" />
              <span className="text-slate-300">Optimal WQI (&ge;80)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 border border-amber-500" />
              <span className="text-slate-300">Caution (65-79)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500 border border-rose-600" />
              <span className="text-slate-300">Anomaly Alert</span>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg border border-slate-700 transition-all flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>REFRESH TILES</span>
            </button>
          </div>
        </div>

        {/* Full-Screen GIS Map Area with Slide-Over Drawer */}
        <div className="flex-1 relative overflow-hidden rounded-2xl">
          <GisMap
            waterBodies={waterBodies}
            devices={devices}
            readings={readings}
            onSelectEntity={(entity) => setSelectedEntity(entity)}
          />

          {/* Slide-Over Drawer for Selected Marker */}
          {selectedEntity && (
            <div className="absolute top-4 right-4 bottom-4 w-96 glass-panel p-6 tech-border z-30 shadow-2xl overflow-y-auto flex flex-col justify-between space-y-4 bg-slate-950/90 backdrop-blur-xl">
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <span className="px-2.5 py-0.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-full text-[10px] font-mono font-bold uppercase">
                    {selectedEntity.type === 'waterbody' ? 'Water Body Ecosystem' : 'ASV Submarine Telemetry'}
                  </span>
                  <button
                    onClick={() => setSelectedEntity(null)}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {selectedEntity.type === 'waterbody' ? (
                  /* Water Body Drawer Details */
                  <div className="space-y-4 font-mono text-xs">
                    <h2 className="text-xl font-extrabold text-white tracking-tight">{selectedEntity.data.name}</h2>
                    <div className="text-slate-400">Location: <strong className="text-white">{selectedEntity.data.region}, {selectedEntity.data.country}</strong></div>
                    <div className="text-slate-400">Ecosystem Type: <span className="text-cyan-400 uppercase font-bold">{selectedEntity.data.location_type}</span></div>

                    <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                      <span className="text-slate-500 font-bold uppercase text-[10px]">GPS Coordinates:</span>
                      <div className="text-white font-bold">{selectedEntity.data.latitude.toFixed(4)}°, {selectedEntity.data.longitude.toFixed(4)}°</div>
                    </div>

                    {selectedEntity.data.description && (
                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                        <span className="text-slate-500 font-bold uppercase text-[10px]">Ecosystem Notes:</span>
                        <p className="text-slate-300 text-xs leading-relaxed font-sans">{selectedEntity.data.description}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Device Telemetry Drawer Details */
                  <div className="space-y-4 font-mono text-xs">
                    <div>
                      <h2 className="text-lg font-extrabold text-white tracking-tight">Device: {selectedEntity.data.device_id.slice(0, 12)}...</h2>
                      <span className="text-slate-400">Timestamp: {new Date(selectedEntity.data.timestamp).toLocaleString()}</span>
                    </div>

                    <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl flex justify-between items-center">
                      <span className="text-cyan-300">WQI Score</span>
                      <span className="text-cyan-400 font-extrabold text-base">{selectedEntity.data.wqi_score}/100</span>
                    </div>

                    {selectedEntity.data.is_anomaly && (
                      <div className="p-3 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-300 font-bold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>Environmental Anomaly Flagged</span>
                      </div>
                    )}

                    <div className="space-y-2">
                      <span className="text-[10px] uppercase text-slate-500 font-bold block">Live Metrics:</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                          <span className="text-slate-500 block text-[10px]">pH</span>
                          <span className="text-white font-bold">{selectedEntity.data.metrics.ph}</span>
                        </div>
                        <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                          <span className="text-slate-500 block text-[10px]">Temp</span>
                          <span className="text-white font-bold">{selectedEntity.data.metrics.temperature_c} °C</span>
                        </div>
                        <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                          <span className="text-slate-500 block text-[10px]">Turbidity</span>
                          <span className="text-white font-bold">{selectedEntity.data.metrics.turbidity_ntu} NTU</span>
                        </div>
                        <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                          <span className="text-slate-500 block text-[10px]">Dissolved Oxygen</span>
                          <span className="text-white font-bold">{selectedEntity.data.metrics.dissolved_oxygen_mg_l} mg/L</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedEntity(null)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-mono font-bold rounded-xl text-xs transition-all mt-4"
              >
                CLOSE DRAWER
              </button>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
