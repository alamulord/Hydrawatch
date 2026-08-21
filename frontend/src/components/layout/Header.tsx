'use client';

import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Activity, Bell, Droplets, LogOut, Shield, User as UserIcon } from 'lucide-react';

interface HeaderProps {
  activeDeviceCount?: number;
  activeAlertCount?: number;
}

export function Header({ activeDeviceCount = 1, activeAlertCount = 0 }: HeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 bg-slate-900/80 border-b border-slate-800 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Branding & Status Pulse */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-xl">
            <Droplets className="w-5 h-5 text-cyan-400" />
          </div>
          <span className="font-extrabold text-white tracking-tight text-lg">
            HYDRAWATCH <span className="text-xs text-slate-400 font-mono font-normal">Submarine Platform</span>
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 pl-4 border-l border-slate-800 text-xs font-mono">
          <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> SYSTEM ONLINE
          </span>
          <span className="text-slate-400">Devices: <strong className="text-white">{activeDeviceCount}</strong></span>
        </div>
      </div>

      {/* Right: Notifications & User Profile */}
      <div className="flex items-center gap-4">
        {/* Alerts Badge */}
        <div className="relative">
          <button className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl border border-slate-700/60 transition-all">
            <Bell className="w-4 h-4" />
            {activeAlertCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white font-mono text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                {activeAlertCount}
              </span>
            )}
          </button>
        </div>

        {/* Profile Pill */}
        {user && (
          <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
            <div className="flex flex-col text-right hidden sm:block font-mono">
              <span className="text-xs font-bold text-white leading-none">{user.full_name || user.email}</span>
              <span className="text-[10px] text-cyan-400 uppercase tracking-widest">{user.role}</span>
            </div>
            <div className="p-2 bg-slate-800 border border-slate-700 rounded-xl">
              <UserIcon className="w-4 h-4 text-cyan-400" />
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl border border-slate-700/60 transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
