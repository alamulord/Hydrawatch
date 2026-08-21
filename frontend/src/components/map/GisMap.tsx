'use client';

import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { WaterBody, Device, TelemetryReading } from '../../types';
import { Activity, Cpu, Droplets, MapPin, Navigation, ShieldAlert } from 'lucide-react';

// Fix Leaflet marker icon asset path bug in Webpack/Next.js
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

interface GisMapProps {
  waterBodies: WaterBody[];
  devices: Device[];
  readings: TelemetryReading[];
  onSelectEntity: (entity: { type: 'waterbody' | 'device'; data: any }) => void;
}

export default function GisMap({ waterBodies, devices, readings, onSelectEntity }: GisMapProps) {
  // Center map on Southern Africa (Zimbabwe / Zambia Lake Kariba / Chivero region)
  const defaultCenter: [number, number] = [-17.9012, 30.7945];

  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden tech-border border border-slate-800">
      <MapContainer
        center={defaultCenter}
        zoom={7}
        scrollWheelZoom={true}
        className="w-full h-full z-10"
        style={{ background: '#090d16' }}
      >
        {/* Dark Map Tiles — CartoDB Dark Matter */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        {/* Water Bodies Markers */}
        {waterBodies.map((wb) => (
          <CircleMarker
            key={wb.id}
            center={[wb.latitude, wb.longitude]}
            radius={18}
            pathOptions={{
              color: '#06b6d4',
              fillColor: '#0284c7',
              fillOpacity: 0.4,
              weight: 2,
            }}
            eventHandlers={{
              click: () => onSelectEntity({ type: 'waterbody', data: wb }),
            }}
          >
            <Popup className="custom-leaflet-popup">
              <div className="p-2 font-mono text-xs text-slate-900">
                <strong className="block text-cyan-700 text-sm">{wb.name}</strong>
                <span className="text-slate-600 uppercase font-bold">{wb.location_type} &bull; {wb.country}</span>
                <div className="mt-1 text-[11px] text-slate-700">
                  Devices: {wb.device_count || 0} active
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {/* Telemetry Sensor Devices & Submarine Location Markers */}
        {readings.map((r) => {
          const isAnomaly = r.is_anomaly;
          const wqi = r.wqi_score;
          const markerColor = isAnomaly ? '#f43f5e' : wqi >= 80 ? '#10b981' : '#f59e0b';

          return (
            <CircleMarker
              key={r.id}
              center={[r.location.latitude, r.location.longitude]}
              radius={10}
              pathOptions={{
                color: markerColor,
                fillColor: markerColor,
                fillOpacity: 0.8,
                weight: 3,
              }}
              eventHandlers={{
                click: () => onSelectEntity({ type: 'device', data: r }),
              }}
            >
              <Popup className="custom-leaflet-popup">
                <div className="p-2 font-mono text-xs text-slate-900">
                  <strong className="block text-slate-900 text-sm">Device: {r.device_id.slice(0, 8)}...</strong>
                  <div className="mt-1 text-cyan-700 font-bold">WQI Score: {r.wqi_score}/100</div>
                  <div className="text-slate-600">
                    pH: {r.metrics.ph} | Temp: {r.metrics.temperature_c}°C
                  </div>
                  {isAnomaly && (
                    <div className="mt-1 text-rose-600 font-bold uppercase text-[10px]">
                      ⚠ Environmental Anomaly Detected
                    </div>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
