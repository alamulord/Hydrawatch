'use client';

import React, { ReactNode } from 'react';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { Droplets } from 'lucide-react';

function DashboardContent({ children }: { children: ReactNode }) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 font-mono">
        <Droplets className="w-12 h-12 text-cyan-400 animate-bounce mb-4" />
        <span>AUTHENTICATING TELEMETRY SESSION...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Header />
      <div className="flex flex-1 overflow-visible md:overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
          {children}
        </main>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <DashboardContent>{children}</DashboardContent>
    </AuthProvider>
  );
}
