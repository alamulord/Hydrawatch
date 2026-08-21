'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Activity, 
  AlertTriangle, 
  Cpu, 
  Database, 
  Droplet, 
  FileText, 
  LayoutDashboard, 
  MapPin, 
  Menu,
  Microscope, 
  Navigation, 
  Settings, 
  Sparkles,
  X
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'ASV Remote Control', href: '/control', icon: Navigation, badge: 'RC' },
  { label: 'AI Water Diagnostics', href: '/analysis', icon: Sparkles, badge: 'AI' },
  { label: 'Data History & Logs', href: '/history', icon: Database },
  { label: 'Environmental Alerts', href: '/alerts', icon: AlertTriangle },
  { label: 'Devices Registry', href: '/devices', icon: Cpu },
  { label: 'Water Bodies', href: '/water-bodies', icon: Droplet },
  { label: 'GIS Satellite Map', href: '/map', icon: MapPin },
  { label: 'Compliance Reports', href: '/reports', icon: FileText },
  { label: 'System Settings', href: '/settings', icon: Settings },
];

// Primary bottom navigation items for mobile screens
const PRIMARY_MOBILE_NAV = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Control', href: '/control', icon: Navigation },
  { label: 'AI Health', href: '/analysis', icon: Sparkles },
  { label: 'Alerts', href: '/alerts', icon: AlertTriangle },
  { label: 'Map', href: '/map', icon: MapPin },
];

export function Sidebar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* ─── Desktop Sidebar (md breakpoint and up) ───────────────────────── */}
      <aside className="w-64 bg-slate-900/60 border-r border-slate-800 flex flex-col justify-between hidden md:flex shrink-0">
        <div className="p-4 space-y-1">
          <div className="px-3 py-2 text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">
            Navigation Control
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-mono font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-lg shadow-cyan-500/10'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] rounded-md font-bold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800/80 m-4 bg-slate-950/40 rounded-xl border">
          <div className="text-[11px] font-mono text-slate-400 font-bold mb-1">Omninemesis ASV v1.0</div>
          <div className="text-[10px] text-slate-500">Autonomous Submarine Diagnostic Engine</div>
        </div>
      </aside>

      {/* ─── Mobile Bottom Navigation Bar (Below md screens) ──────────────── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-slate-950 border-t border-cyan-500/30 backdrop-blur-xl px-2 py-2 flex items-center justify-around font-mono text-[10px] shadow-2xl">
        {PRIMARY_MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center py-1 px-2.5 rounded-xl transition-all ${
                isActive
                  ? 'text-cyan-400 font-bold bg-cyan-500/10 border border-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-cyan-400 animate-pulse' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={`flex flex-col items-center py-1 px-2.5 rounded-xl transition-all ${
            mobileMenuOpen ? 'text-cyan-400 bg-cyan-500/10 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {mobileMenuOpen ? <X className="w-4 h-4 mb-0.5 text-cyan-400" /> : <Menu className="w-4 h-4 mb-0.5 text-slate-400" />}
          <span>More</span>
        </button>
      </nav>

      {/* ─── Mobile Full Drawer Modal Menu (When 'More' is clicked) ────────── */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md p-6 overflow-y-auto pb-24 font-mono animate-in fade-in duration-200">
          <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-800">
            <span className="text-xs text-cyan-400 font-bold uppercase tracking-widest">Platform Modules</span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-slate-400 hover:text-white rounded-lg bg-slate-900 border border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex flex-col p-3 rounded-xl border text-xs transition-all ${
                    isActive
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                      : 'bg-slate-900/60 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                    {item.badge && (
                      <span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[9px] rounded-md font-bold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="font-medium text-slate-200">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
