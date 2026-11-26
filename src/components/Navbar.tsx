import React from 'react';
import { UserRole, Notification } from '../types/index.ts';
import { Shield, Bell, AlertTriangle, User as UserIcon, RefreshCw } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentRole: UserRole;
  onSwitchRole: (role: UserRole) => void;
  unreadNotifsCount: number;
  onOpenNotifications: () => void;
  onOpenCopilot: () => void;
  onOpenEmergency: () => void;
  institutionName: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentRole,
  onSwitchRole,
  unreadNotifsCount,
  onOpenNotifications,
  onOpenCopilot,
  onOpenEmergency,
  institutionName,
}) => {
  const roles: Array<{ key: UserRole; label: string }> = [
    { key: 'admin', label: 'Admin' },
    { key: 'warden', label: 'Warden' },
    { key: 'student', label: 'Student' },
    { key: 'accounts', label: 'Accounts' },
    { key: 'maintenance', label: 'Maintenance' },
    { key: 'security', label: 'Security' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            <Shield className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white whitespace-nowrap block">
              Apex Smart Hostel
            </span>
            <span className="text-[11px] text-slate-400 truncate max-w-[200px] block">
              {institutionName}
            </span>
          </div>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto py-1">
          <button
            onClick={() => setActiveTab('3d_twin')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === '3d_twin'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
          >
            3D Digital Twin
          </button>
          <button
            onClick={() => setActiveTab('campus_builder')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'campus_builder'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
          >
            Campus Builder & VLM
          </button>
          <button
            onClick={() => setActiveTab('role_dashboard')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'role_dashboard'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
          >
            Operations ({currentRole.toUpperCase()})
          </button>
          <button
            onClick={() => setActiveTab('acceptance_tests')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'acceptance_tests'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
          >
            Tests & Provenance
          </button>
        </nav>

        {/* Zone 3: Actions & Controls */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Role Switcher */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <span className="text-[11px] text-slate-400 px-2 flex items-center gap-1">
              <UserIcon className="w-3 h-3 text-slate-400" />
              Role:
            </span>
            <select
              value={currentRole}
              onChange={(e) => onSwitchRole(e.target.value as UserRole)}
              className="bg-slate-950 text-xs font-medium text-emerald-400 border-none rounded-md px-2 py-1 focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              {roles.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* AI Copilot Drawer Trigger */}
          <button
            onClick={onOpenCopilot}
            className="px-3 py-1.5 text-xs font-medium bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="Open AI Hostel Copilot"
          >
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
            AI Copilot
          </button>

          {/* Notifications Button */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifsCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-500 text-slate-950 text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {unreadNotifsCount}
              </span>
            )}
          </button>

          {/* Emergency SOS Trigger */}
          <button
            onClick={onOpenEmergency}
            className="p-2 text-rose-400 hover:bg-rose-500/10 border border-rose-500/30 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
            title="Emergency SOS Broadcast"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span className="hidden sm:inline">SOS</span>
          </button>
        </div>
      </div>
    </header>
  );
};
