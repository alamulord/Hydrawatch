'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getTelemetryHistoryApi, getTelemetryStatsApi } from '../../lib/api';
import { TelemetryReading, AudienceMode } from '../../types';
import { 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  Droplets, 
  Eye, 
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

export default function WaterAnalysisPage() {
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [audienceMode, setAudienceMode] = useState<AudienceMode>('dual');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const loadData = async () => {
    setIsAnalyzing(true);
    try {
      const data = await getTelemetryHistoryApi({ limit: 10 });
      setReadings(data);
    } catch (err) {
      console.error('Failed to load telemetry:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const latest = readings[0];
  const currentPh = latest ? latest.metrics.ph : 7.02;
  const currentTurb = latest ? latest.metrics.turbidity_ntu : 5.4;
  const currentTds = latest ? latest.metrics.tds_ppm : 156.0;
  const currentTemp = latest ? latest.metrics.temperature_c : 22.4;
  const currentDo = latest ? latest.metrics.dissolved_oxygen_mg_l : 7.8;
  const currentKd = latest?.metrics.extinction_coefficient_kd || 0.42;
  const currentWqi = latest ? latest.wqi_score : 88.5;

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Top Diagnostic Banner */}
        <div className="glass-panel p-6 tech-border relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-2.5 py-0.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-md text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" /> GEMINI AI WATER ENGINE
                </span>
                <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-mono font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> OPTIMAL WATER HEALTH ({currentWqi}/100)
                </span>
              </div>

              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                AI-Powered Water Quality Diagnostics & Predictive Analysis
              </h1>
              <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                Interpreting multi-spectral optical, acoustic, and chemical submarine streams to evaluate water health, flag human activity anomalies, and forecast environmental shifts.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto">
              <button
                onClick={loadData}
                disabled={isAnalyzing}
                className="px-5 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                <span>{isAnalyzing ? 'ANALYZING STREAM...' : 'RUN AI DIAGNOSTICS'}</span>
              </button>
            </div>
          </div>

          {/* Presentation Audience Mode Switcher (from Prototype Audit) */}
          <div className="mt-6 pt-6 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <Microscope className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-mono uppercase text-slate-300 font-bold">Presentation Audience Mode:</span>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 w-full sm:w-auto font-mono text-xs">
              <button
                onClick={() => setAudienceMode('dual')}
                className={`px-4 py-2 rounded-lg font-bold transition-all ${audienceMode === 'dual' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                Dual / Combined
              </button>
              <button
                onClick={() => setAudienceMode('general')}
                className={`px-4 py-2 rounded-lg font-bold transition-all ${audienceMode === 'general' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                General Reader
              </button>
              <button
                onClick={() => setAudienceMode('scientific')}
                className={`px-4 py-2 rounded-lg font-bold transition-all ${audienceMode === 'scientific' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                Limnologist
              </button>
            </div>
          </div>
        </div>

        {/* Dual-Audience Diagnostic Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* General Reader Executive Summary Card */}
          {(audienceMode === 'dual' || audienceMode === 'general') && (
            <div className="glass-panel p-6 tech-border space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Eye className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-base font-mono">Executive Summary (General Reader)</h3>
              </div>
              <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                Overall water quality in the monitored basin is <strong className="text-emerald-400 font-bold">GOOD</strong> (Health Index {currentWqi}/100).
                The current pH ({currentPh}) and temperature ({currentTemp}°C) are within safe boundaries for local aquatic life.
                However, moderate surface sunlight and dissolved solid levels ({currentTds} ppm) suggest shallow bays could support micro-algae growth if water temperatures rise past 24.5°C over the next 48 hours.
              </p>
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-xs font-mono text-cyan-300">
                <strong>Layman Takeaway:</strong> Water is safe for fishing and community use today. Maintain standard monitoring near shallow banks.
              </div>
            </div>
          )}

          {/* Limnologist Technical Summary Card */}
          {(audienceMode === 'dual' || audienceMode === 'scientific') && (
            <div className="glass-panel p-6 tech-border space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Microscope className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-base font-mono">Limnologist Biogeochemistry Detail</h3>
              </div>
              <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                Limnological diagnostic confirms near-neutral carbonate-bicarbonate buffering capacity at pH {currentPh}.
                Beer-Lambert extinction coefficient <strong className="text-cyan-400 font-bold font-mono">Kd = {currentKd} m⁻¹</strong> with subsurface spectral attenuation delta of 62%.
                Ionic dissolved solids ({currentTds} ppm) indicate low anthropogenic chemical pollution, but localized particulate scattering ({currentTurb} NTU) indicates benthic boundary layer sediment re-suspension.
              </p>
              <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs font-mono text-blue-300">
                <strong>Limnology Index:</strong> Dissolved Oxygen {currentDo} mg/L, Subsurface Attenuation Kd {currentKd} m⁻¹, Ion Balance Normal.
              </div>
            </div>
          )}
        </div>

        {/* Categorized Issues Section (from Prototype Audit) */}
        <div className="glass-panel p-6 tech-border space-y-4">
          <h3 className="font-bold text-white text-base font-mono flex items-center gap-2 border-b border-slate-800 pb-4">
            <ShieldAlert className="w-5 h-5 text-cyan-400" />
            Categorized Environmental Anomalies & Security Watch
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono font-bold text-rose-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" /> Area C Murkiness & Potential Net Dragging
                </span>
                <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 text-[10px] font-mono font-bold rounded-full">HIGH SEVERITY</span>
              </div>
              <p className="text-xs text-slate-300">
                <strong>General:</strong> Area C water is murky due to potential illegal net dragging or dredging. Acoustic sensors registered propeller cavitation.
              </p>
              <p className="text-xs text-slate-400 font-mono">
                <strong>Limnologist Detail:</strong> Abrupt turbidity jump to 8.4 NTU with acoustic power spectral density shift (+14 dB at 2.4 kHz).
              </p>
              <div className="pt-2 text-[11px] font-mono text-cyan-400">
                <strong>Action Item:</strong> Dispatch ASV Autonomous Patrol to sector coordinates.
              </div>
            </div>

            <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Inflow Bank Siltation
                </span>
                <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold rounded-full">MEDIUM SEVERITY</span>
              </div>
              <p className="text-xs text-slate-300">
                <strong>General:</strong> Water clarity reduced near shallow inflow banks from recent rainfall soil runoff.
              </p>
              <p className="text-xs text-slate-400 font-mono">
                <strong>Limnologist Detail:</strong> Suspended solid reflection coefficient elevated; particle size distribution peaks at 15μm silica silt.
              </p>
              <div className="pt-2 text-[11px] font-mono text-cyan-400">
                <strong>Action Item:</strong> Activate optical sensor wipers and log turbidity trajectory.
              </div>
            </div>
          </div>
        </div>

        {/* Predictive Environmental Warnings Engine Card (from Prototype Audit) */}
        <div className="glass-panel p-6 tech-border space-y-4">
          <h3 className="font-bold text-white text-base font-mono flex items-center gap-2 border-b border-slate-800 pb-4">
            <Zap className="w-5 h-5 text-cyan-400" />
            Predictive Risk Horizon Forecasting (24–48 Hours)
          </h3>

          <div className="p-5 bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-900 border border-amber-500/30 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <span className="text-sm font-extrabold text-amber-400 font-mono flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Cyanobacteria & Micro-Algae Proliferation Risk
              </span>
              <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full font-mono text-xs font-bold">
                78% PROBABILITY &bull; Horizon: 36 - 48 Hours
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>Forecast:</strong> Water conditions are good currently, but surface warmth (22.4°C) and high solar irradiance (1200 lux) create favorable conditions for Microcystis aeruginosa cell division in stagnant shallow bays within 2 days.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono pt-2">
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="text-slate-400 font-bold mb-1 uppercase text-[10px]">Trigger Factors:</div>
                <ul className="list-disc list-inside text-slate-300 space-y-1">
                  <li>Water temperature exceeding 24.0°C</li>
                  <li>Surface solar radiation &gt; 1000 lux</li>
                  <li>Stagnant water velocity &lt; 0.05 m/s</li>
                </ul>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="text-emerald-400 font-bold mb-1 uppercase text-[10px]">Preventative Actions:</div>
                <ul className="list-disc list-inside text-slate-300 space-y-1">
                  <li>Deploy micro-bubble oxygenator at shallow depth</li>
                  <li>Schedule automated spectral chlorophyll-a mission</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
