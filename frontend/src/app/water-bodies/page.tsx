'use client';

import React, { useState, useEffect } from 'react';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { getWaterBodiesApi, createWaterBodyApi } from '../../lib/api';
import { WaterBody, LocationType } from '../../types';
import { 
  Cpu, 
  Droplets, 
  Globe, 
  MapPin, 
  Plus, 
  RefreshCw, 
  Waves, 
  X 
} from 'lucide-react';

export default function WaterBodiesPage() {
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([]);
  const [loading, setLoading] = useState(true);

  // Register Modal state
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [name, setName] = useState('');
  const [locationType, setLocationType] = useState<LocationType>('lake');
  const [country, setCountry] = useState('Zimbabwe');
  const [region, setRegion] = useState('Mashonaland West');
  const [latitude, setLatitude] = useState(-17.9012);
  const [longitude, setLongitude] = useState(30.7945);
  const [areaKm2, setAreaKm2] = useState(26.5);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getWaterBodiesApi();
      setWaterBodies(data);
    } catch (err) {
      console.error('Failed to load water bodies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      await createWaterBodyApi({
        name: name.trim(),
        location_type: locationType,
        country,
        region,
        latitude,
        longitude,
        area_km2: areaKm2,
        description
      });
      setIsRegisterOpen(false);
      setName('');
      setDescription('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to register water body');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-panel p-6 tech-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <Droplets className="w-6 h-6 text-cyan-400" />
              Water Bodies & Aquatic Ecosystem Registry
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Catalog of Lakes, Rivers, Dams, and Reservoirs Under Submarine Surveillance
            </p>
          </div>

          <button
            onClick={() => setIsRegisterOpen(true)}
            className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>REGISTER NEW WATER BODY</span>
          </button>
        </div>

        {/* Grid Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {waterBodies.map((wb) => (
            <div key={wb.id} className="glass-panel p-6 tech-border space-y-4 hover:border-cyan-500/40 transition-all">
              <div className="flex justify-between items-start">
                <div>
                  <span className="px-2.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded-full text-[10px] font-mono font-bold uppercase">
                    {wb.location_type}
                  </span>
                  <h3 className="text-lg font-bold text-white tracking-tight mt-2 font-mono">{wb.name}</h3>
                  <div className="text-xs text-slate-400 font-mono flex items-center gap-1 mt-1">
                    <Globe className="w-3.5 h-3.5 text-slate-500" /> {wb.region ? `${wb.region}, ` : ''}{wb.country}
                  </div>
                </div>

                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-center">
                  <Cpu className="w-5 h-5 text-cyan-400 mx-auto" />
                  <span className="text-[10px] font-mono text-cyan-300 font-bold block mt-1">{wb.device_count || 0} Devices</span>
                </div>
              </div>

              {wb.description && (
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {wb.description}
                </p>
              )}

              <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {wb.latitude.toFixed(4)}°, {wb.longitude.toFixed(4)}°
                </span>
                {wb.area_km2 && <span>{wb.area_km2} km²</span>}
              </div>
            </div>
          ))}

          {waterBodies.length === 0 && (
            <div className="col-span-full glass-panel p-12 text-center text-slate-500 font-mono text-sm">
              No registered water bodies found. Click "Register New Water Body" to add your first ecosystem.
            </div>
          )}
        </div>

        {/* Register Modal */}
        {isRegisterOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="glass-panel p-6 tech-border max-w-md w-full space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="font-bold text-white text-base font-mono">Register New Water Body</h3>
                <button onClick={() => setIsRegisterOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-4 font-mono text-xs">
                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">
                    Water Body Name:
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Lake Chivero"
                    className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Type:</label>
                    <select
                      value={locationType}
                      onChange={(e) => setLocationType(e.target.value as LocationType)}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="lake">Lake</option>
                      <option value="river">River</option>
                      <option value="dam">Dam</option>
                      <option value="reservoir">Reservoir</option>
                      <option value="wetland">Wetland</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Country:</label>
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Region / Province:</label>
                  <input
                    type="text"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Latitude:</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={latitude}
                      onChange={(e) => setLatitude(parseFloat(e.target.value))}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold uppercase mb-1">Longitude:</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={longitude}
                      onChange={(e) => setLongitude(parseFloat(e.target.value))}
                      className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold uppercase mb-1">Description:</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter ecosystem description, ecological notes, or drinking water importance..."
                    className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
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
                    {isSubmitting ? 'SAVING...' : 'REGISTER ECOSYSTEM'}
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
