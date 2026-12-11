import React from 'react';
import { Sidebar } from '../components/Sidebar';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg-app)] p-3 sm:p-5 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-[1360px] cs-shell rounded-[28px] p-4 sm:p-6 flex flex-col md:flex-row gap-6 min-h-[760px]">
        <Sidebar />
        <main className="flex-1 min-w-0 flex flex-col">{children}</main>
      </div>
    </div>
  );
}
