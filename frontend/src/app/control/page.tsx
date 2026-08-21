'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getDevicesApi } from '../../lib/api';
import { Device } from '../../types';
import { 
  Activity, 
  AlertTriangle, 
  ArrowDown, 
  ArrowLeft, 
  ArrowRight, 
  ArrowUp, 
  Camera, 
  Compass, 
  Cpu, 
  Eye, 
  Layers, 
  Navigation, 
  Power, 
  Radio, 
  RefreshCw, 
  ShieldAlert, 
  Settings,
  Sun, 
  Video, 
  Wifi, 
  Zap 
} from 'lucide-react';

export default function ControlConsolePage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [controlMode, setControlMode] = useState<'manual' | 'autopilot' | 'path' | 'emergency'>('manual');
  
  // Camera & Video Stream States
  const [cameraStreamUrl, setCameraStreamUrl] = useState<string>(
    process.env.NEXT_PUBLIC_CAMERA_STREAM_URL || 'http://192.168.4.1:81/stream'
  );
  const [isHardwareConnected, setIsHardwareConnected] = useState<boolean>(false);
  const [showCameraSettings, setShowCameraSettings] = useState<boolean>(false);

  // Auxiliary Payload States
  const [floodlightsOn, setFloodlightsOn] = useState(false);
  const [nightVisionOn, setNightVisionOn] = useState(false);
  const [sonarActive, setSonarActive] = useState(false);
  const [laserScaleOn, setLaserScaleOn] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeCommandLog, setActiveCommandLog] = useState<string>('STANDBY - Ready for operator commands.');

  useEffect(() => {
    getDevicesApi('active').then((devs) => {
      setDevices(devs);
      if (devs.length > 0) setSelectedDeviceId(devs[0].id);
    }).catch(() => {});
  }, []);

  const dispatchCommand = (cmdName: string) => {
    setActiveCommandLog(`[${new Date().toLocaleTimeString()}] EXECUTED: ${cmdName}`);
  };

  const selectedDevice = devices.find(d => d.id === selectedDeviceId) || devices[0];

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-panel p-6 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Navigation className="w-6 h-6 text-cyan-400" />
              ASV Submarine Remote Tele-Operation & ESP32-CAM Live Console
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Low-Latency Thruster D-Pad Steering, ESP32-CAM MJPEG Video Stream & Auxiliary Payload Controls
            </p>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="text-slate-400">Target Vessel:</span>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-cyan-400 font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.serial_number} ({d.device_type})</option>
              ))}
              {devices.length === 0 && <option value="">HW-ASV-PROD-001 (Default ASV)</option>}
            </select>
          </div>
        </div>

        {/* Main Grid: Video Stream + Telemetry Health */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Left 2-Cols: ESP32-CAM Video Stream Player */}
          <div className="xl:col-span-2 space-y-6">
            <div className="glass-panel aspect-video relative overflow-hidden bg-slate-950 tech-border border border-slate-800 rounded-2xl flex flex-col justify-between p-4">
              {/* Hardware MJPEG Video Feed */}
              {cameraStreamUrl && (
                <img
                  src={cameraStreamUrl}
                  alt="Hardware Live Stream"
                  onLoad={() => setIsHardwareConnected(true)}
                  onError={() => setIsHardwareConnected(false)}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    isHardwareConnected ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
              )}

              {/* Simulated HUD Fallback Feed (When hardware stream is offline/loading) */}
              {!isHardwareConnected && (
                <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-slate-600">
                  <div className="relative z-10 flex flex-col items-center gap-3 text-center px-4">
                    <div className="p-4 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse">
                      <Video className="w-10 h-10" />
                    </div>
                    <div className="space-y-1">
                      <span className="font-mono text-sm font-extrabold text-white">ESP32-CAM MJPEG HARDWARE FEED READY</span>
                      <p className="text-xs font-mono text-cyan-400">
                        Target Hardware Stream: <code className="text-amber-300 font-bold">{cameraStreamUrl}</code>
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 pt-1">
                        Connect ESP32-CAM / IP Camera hardware to automatically display 1080p live video feed.
                      </p>
                    </div>
                  </div>
                  {/* Tactical Gridlines */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />
                </div>
              )}

              {/* Top Video Overlay Bar */}
              <div className="relative z-20 flex justify-between items-center font-mono text-xs">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 text-white rounded-md font-bold text-[10px] flex items-center gap-1 ${
                    isHardwareConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    <span className="w-2 h-2 rounded-full bg-current animate-ping" />
                    {isHardwareConnected ? 'HARDWARE LIVE' : 'AWAITING HARDWARE CAM'}
                  </span>
                  <span className="px-2.5 py-1 bg-slate-900/80 text-cyan-400 border border-slate-700 rounded-md font-bold text-[10px]">
                    CAM_01_OPTICAL_STREAM
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowCameraSettings(!showCameraSettings)}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 rounded-md text-[10px] font-bold"
                  >
                    <Settings className="w-3.5 h-3.5 inline mr-1" /> CAM IP CONFIG
                  </button>
                  <button
                    onClick={() => setIsRecording(!isRecording)}
                    className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${
                      isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {isRecording ? 'REC ● RECORDING' : 'START REC'}
                  </button>
                  <button
                    onClick={() => dispatchCommand('SNAPSHOT_CAPTURED')}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-slate-700 rounded-md text-[10px] font-bold"
                  >
                    <Camera className="w-3.5 h-3.5 inline mr-1" /> SNAPSHOT
                  </button>
                </div>
              </div>

              {/* Stream URL Configuration Bar */}
              {showCameraSettings && (
                <div className="relative z-30 my-auto bg-slate-900/95 border border-cyan-500/40 p-4 rounded-xl backdrop-blur-xl font-mono text-xs space-y-2">
                  <div className="flex justify-between items-center text-cyan-400 font-bold">
                    <span>ESP32-CAM / IP Camera Hardware Stream URL</span>
                    <button onClick={() => setShowCameraSettings(false)} className="text-slate-400 hover:text-white">✕</button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cameraStreamUrl}
                      onChange={(e) => setCameraStreamUrl(e.target.value)}
                      placeholder="http://192.168.4.1:81/stream"
                      className="flex-1 bg-slate-950 border border-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-mono focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      onClick={() => setShowCameraSettings(false)}
                      className="px-4 py-1.5 bg-cyan-500 text-slate-950 font-bold rounded-lg hover:bg-cyan-400"
                    >
                      SAVE & CONNECT
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Video Telemetry Overlay */}
              <div className="relative z-20 flex justify-between items-end font-mono text-[11px] text-slate-400 bg-slate-950/80 p-3 rounded-xl border border-slate-800 backdrop-blur-md">
                <div>
                  <span className="text-white font-bold">LAT: -17.9012° | LNG: 30.7945°</span>
                  <div className="text-[10px] text-cyan-400">DEPTH: 1.85m | PRESSURE: 1.18 bar</div>
                </div>
                <div className="text-right text-[10px] text-slate-500">
                  HARDWARE FEED: {isHardwareConnected ? 'CONNECTED' : 'STANDBY (AWAITING MJPEG IP)'}
                </div>
              </div>
            </div>

            {/* Navigation Mode Selector Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono text-xs">
              <button
                onClick={() => setControlMode('manual')}
                className={`p-4 rounded-xl border transition-all flex flex-col items-center gap-2 font-bold ${
                  controlMode === 'manual'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/20'
                    : 'glass-panel text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                <Navigation className="w-5 h-5" />
                <span>MANUAL OVERRIDE</span>
              </button>

              <button
                onClick={() => setControlMode('autopilot')}
                className={`p-4 rounded-xl border transition-all flex flex-col items-center gap-2 font-bold ${
                  controlMode === 'autopilot'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/20'
                    : 'glass-panel text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                <Cpu className="w-5 h-5" />
                <span>AUTOPILOT AI</span>
              </button>

              <button
                onClick={() => setControlMode('path')}
                className={`p-4 rounded-xl border transition-all flex flex-col items-center gap-2 font-bold ${
                  controlMode === 'path'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                    : 'glass-panel text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                <Compass className="w-5 h-5" />
                <span>WAYPOINT PATH</span>
              </button>

              <button
                onClick={() => setControlMode('emergency')}
                className={`p-4 rounded-xl border transition-all flex flex-col items-center gap-2 font-bold ${
                  controlMode === 'emergency'
                    ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/30 animate-pulse'
                    : 'glass-panel text-rose-400 border-rose-500/30 hover:bg-rose-500/10'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
                <span>EMERGENCY E-STOP</span>
              </button>
            </div>

            {/* Manual Thruster Override Console */}
            {controlMode === 'manual' && (
              <div className="glass-panel p-6 tech-border space-y-6">
                <div className="flex justify-between items-center border-b border-slate-800 pb-4 font-mono">
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-cyan-400" />
                    Thruster Steering D-Pad & Depth Controls
                  </h3>
                  <span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-md text-[10px] font-bold">
                    RC OVERRIDE ACTIVE
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 font-mono text-xs">
                  {/* Directional Thruster D-Pad */}
                  <div className="flex flex-col items-center gap-3">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Directional Thruster D-Pad</span>
                    <div className="grid grid-cols-3 gap-2">
                      <div />
                      <button
                        onClick={() => dispatchCommand('THRUST_FORWARD')}
                        className="w-12 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 rounded-xl flex items-center justify-center transition-all"
                      >
                        <ArrowUp className="w-5 h-5" />
                      </button>
                      <div />
                      <button
                        onClick={() => dispatchCommand('THRUST_LEFT')}
                        className="w-12 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 rounded-xl flex items-center justify-center transition-all"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => dispatchCommand('HOLD_POSITION')}
                        className="w-12 h-12 bg-slate-800 border border-slate-700 text-amber-400 rounded-xl flex items-center justify-center hover:bg-slate-700"
                      >
                        <Zap className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => dispatchCommand('THRUST_RIGHT')}
                        className="w-12 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 rounded-xl flex items-center justify-center transition-all"
                      >
                        <ArrowRight className="w-5 h-5" />
                      </button>
                      <div />
                      <button
                        onClick={() => dispatchCommand('THRUST_REVERSE')}
                        className="w-12 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 rounded-xl flex items-center justify-center transition-all"
                      >
                        <ArrowDown className="w-5 h-5" />
                      </button>
                      <div />
                    </div>
                  </div>

                  {/* Vertical Depth & Yaw */}
                  <div className="flex flex-col items-center gap-3">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Vertical Depth & Yaw</span>
                    <div className="flex gap-4">
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => dispatchCommand('DEPTH_ASCEND')}
                          className="w-14 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 font-bold rounded-xl flex items-center justify-center"
                        >
                          ASCEND
                        </button>
                        <button
                          onClick={() => dispatchCommand('DEPTH_DESCEND')}
                          className="w-14 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 font-bold rounded-xl flex items-center justify-center"
                        >
                          DIVE
                        </button>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => dispatchCommand('YAW_LEFT')}
                          className="w-14 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 font-bold rounded-xl flex items-center justify-center"
                        >
                          YAW L
                        </button>
                        <button
                          onClick={() => dispatchCommand('YAW_RIGHT')}
                          className="w-14 h-12 glass-panel border border-slate-700 hover:bg-cyan-500 hover:text-slate-950 font-bold rounded-xl flex items-center justify-center"
                        >
                          YAW R
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Auxiliary Payload Toggles */}
                  <div className="space-y-3">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Auxiliary Submarine Payloads</span>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <button
                        onClick={() => { setFloodlightsOn(!floodlightsOn); dispatchCommand(floodlightsOn ? 'FLOODLIGHTS_OFF' : 'FLOODLIGHTS_ON'); }}
                        className={`p-2.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all ${
                          floodlightsOn ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" /> FLOODLIGHTS
                      </button>

                      <button
                        onClick={() => { setNightVisionOn(!nightVisionOn); dispatchCommand(nightVisionOn ? 'NIGHT_VISION_OFF' : 'NIGHT_VISION_ON'); }}
                        className={`p-2.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all ${
                          nightVisionOn ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" /> NIGHT VISION
                      </button>

                      <button
                        onClick={() => { setSonarActive(!sonarActive); dispatchCommand('SONAR_PING_TRIGGERED'); }}
                        className={`p-2.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all ${
                          sonarActive ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" /> SONAR PING
                      </button>

                      <button
                        onClick={() => { setLaserScaleOn(!laserScaleOn); dispatchCommand(laserScaleOn ? 'LASER_OFF' : 'LASER_ON'); }}
                        className={`p-2.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all ${
                          laserScaleOn ? 'bg-rose-500 text-white border-rose-400' : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" /> LASER SCALE
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 font-mono text-xs text-cyan-300 flex justify-between items-center">
                  <span>{activeCommandLog}</span>
                  <span className="text-[10px] text-slate-500">Latency: 18ms</span>
                </div>
              </div>
            )}
          </div>

          {/* Right Col: Submarine Power & Hardware System Health */}
          <div className="space-y-6">
            <div className="glass-panel p-6 tech-border space-y-4">
              <h3 className="font-bold text-white text-base font-mono flex items-center gap-2 border-b border-slate-800 pb-3">
                <Zap className="w-5 h-5 text-amber-400" />
                Submarine Hardware Health & Battery
              </h3>

              <div className="space-y-4 font-mono text-xs">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Battery Charge Level</span>
                    <span className="text-amber-400 font-bold">84%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div className="h-full bg-amber-400 w-[84%]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">CPU Temperature</span>
                    <span className="text-white font-bold text-sm">42.5 °C</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Thruster Load</span>
                    <span className="text-white font-bold text-sm">12.8 %</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">4G LTE Signal</span>
                    <span className="text-emerald-400 font-bold text-sm">-64 dBm</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Internal Pressure</span>
                    <span className="text-white font-bold text-sm">1.013 bar</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
