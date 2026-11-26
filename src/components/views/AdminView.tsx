import React, { useState } from 'react';
import { CampusConfig, AuditLog, Student, FeeRecord, Complaint, FacultyResident, GuestBooking, DepartureClearance } from '../../types/index.ts';
import { Shield, Database, Sliders, Play, RotateCcw, Download, CheckCircle2, AlertCircle, FileText, Activity, Users, GraduationCap, Building } from 'lucide-react';
import { StudentDirectory } from '../StudentDirectory.tsx';
import { FacultyDirectory } from '../FacultyDirectory.tsx';

interface AdminViewProps {
  campus: CampusConfig;
  students: Student[];
  fees: FeeRecord[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
  onRefreshData: () => void;
  facultyList?: FacultyResident[];
  guestBookings?: GuestBooking[];
  clearances?: DepartureClearance[];
}

export const AdminView: React.FC<AdminViewProps> = ({
  campus,
  students,
  fees,
  complaints,
  auditLogs,
  onRefreshData,
  facultyList = [],
  guestBookings = [],
  clearances = [],
}) => {
  const [adminTab, setAdminTab] = useState<'students' | 'faculty' | 'simulator' | 'system'>('students');
  // What-If Simulator state (Feature 15)
  const [extraStudents, setExtraStudents] = useState<number>(20);
  const [tariffChangePercent, setTariffChangePercent] = useState<number>(15);
  const [closedBlockId, setClosedBlockId] = useState<string>('none');
  const [simResults, setSimResults] = useState<{
    newOccupancyRate: number;
    capacityExceeded: boolean;
    projectedRevenueIncrease: number;
    projectedUtilityCostIncrease: number;
    netMarginImpact: number;
  } | null>(null);

  // Backup & Migration state
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [migrationStatus, setMigrationStatus] = useState<string | null>(null);
  const [auditSearch, setAuditSearch] = useState('');

  // Calculate totals
  const totalBeds = campus.blocks.reduce(
    (acc, b) => acc + b.rooms.reduce((rAcc, r) => rAcc + r.capacity, 0),
    0
  );
  const occupiedBeds = students.filter(s => s.status === 'active' && s.roomNumber).length;
  const totalRevenue = fees.reduce((acc, f) => acc + f.paidAmount, 0);
  const totalDues = fees.reduce((acc, f) => acc + f.dueAmount, 0);

  // Run What-If Simulation (Feature 15)
  const handleRunSimulation = () => {
    let availableBeds = totalBeds;
    if (closedBlockId !== 'none') {
      const closed = campus.blocks.find(b => b.id === closedBlockId);
      if (closed) {
        const closedBeds = closed.rooms.reduce((acc, r) => acc + r.capacity, 0);
        availableBeds = Math.max(1, availableBeds - closedBeds);
      }
    }

    const projectedStudents = occupiedBeds + extraStudents;
    const newOccupancyRate = Math.round((projectedStudents / availableBeds) * 100);
    const capacityExceeded = projectedStudents > availableBeds;

    // Financial math
    const avgFeePerStudent = 65000;
    const projectedRevenueIncrease = extraStudents * avgFeePerStudent;
    const currentBaseUtility = 180000;
    const projectedUtilityCostIncrease = Math.round((currentBaseUtility * (tariffChangePercent / 100)) + (extraStudents * 1200));
    const netMarginImpact = projectedRevenueIncrease - projectedUtilityCostIncrease;

    setSimResults({
      newOccupancyRate,
      capacityExceeded,
      projectedRevenueIncrease,
      projectedUtilityCostIncrease,
      netMarginImpact,
    });
  };

  const handleCreateBackup = async () => {
    try {
      const res = await fetch('/api/v1/system/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: 'admin_console' }),
      });
      const data = await res.json();
      if (res.ok) {
        setBackupStatus(`Verified snapshot created: ${data.backup.backupFile} (SHA-256: ${data.backup.sha256.substring(0, 16)}...)`);
        onRefreshData();
      }
    } catch (err: any) {
      setBackupStatus(`Backup error: ${err.message}`);
    }
  };

  const handleRunMigrations = async () => {
    try {
      const res = await fetch('/api/v1/system/migrate', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setMigrationStatus(`Migrations applied (${data.appliedCount} migrations up to v${data.currentVersion})`);
        onRefreshData();
      }
    } catch (err: any) {
      setMigrationStatus(`Migration error: ${err.message}`);
    }
  };

  const handleRollbackMigration = async () => {
    try {
      const res = await fetch('/api/v1/system/rollback', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setMigrationStatus(`Rollback completed: ${data.message}`);
        onRefreshData();
      }
    } catch (err: any) {
      setMigrationStatus(`Rollback error: ${err.message}`);
    }
  };

  const filteredLogs = auditLogs.filter(
    l => l.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
         l.actorName.toLowerCase().includes(auditSearch.toLowerCase()) ||
         l.details.toLowerCase().includes(auditSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Total Resident Capacity</span>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {occupiedBeds} / {totalBeds}
          </div>
          <span className="text-[11px] text-emerald-400 font-mono">
            {Math.round((occupiedBeds / (totalBeds || 1)) * 100)}% Occupancy
          </span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Fee Revenue Collected</span>
          <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums">
            ₹{totalRevenue.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500">Autumn Semester 2026</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Outstanding Dues</span>
          <div className="text-xl font-bold text-rose-400 font-mono tabular-nums">
            ₹{totalDues.toLocaleString()}
          </div>
          <span className="text-[11px] text-amber-400">Action required</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Open Work Orders</span>
          <div className="text-xl font-bold text-cyan-400 font-mono tabular-nums">
            {complaints.filter(c => c.status !== 'resolved' && c.status !== 'closed').length}
          </div>
          <span className="text-[11px] text-slate-500">{complaints.length} Total Registered</span>
        </div>
      </div>

      {/* Sub-nav tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs">
        <button
          onClick={() => setAdminTab('students')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            adminTab === 'students' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Student Directory ({students.length})
        </button>
        <button
          onClick={() => setAdminTab('faculty')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            adminTab === 'faculty' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          Faculty Quarters ({facultyList.length})
        </button>
        <button
          onClick={() => setAdminTab('simulator')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            adminTab === 'simulator' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          What-If Simulator (Feature 15)
        </button>
        <button
          onClick={() => setAdminTab('system')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            adminTab === 'system' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Persistence, Migrations & Audit Logs
        </button>
      </div>

      {/* 1. Student Directory Tab */}
      {adminTab === 'students' && (
        <StudentDirectory
          students={students}
          campus={campus}
          onRefreshData={onRefreshData}
          userRole="admin"
        />
      )}

      {/* 2. Faculty Quarters Tab */}
      {adminTab === 'faculty' && (
        <FacultyDirectory
          facultyList={facultyList}
          campus={campus}
          onRefreshData={onRefreshData}
          guestBookings={guestBookings}
          clearances={clearances}
        />
      )}

      {/* 3. Feature 15: What-If Planning Simulator */}
      {adminTab === 'simulator' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-400" />
                What-If Campus Planning Simulator (Feature 15)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Simulate student cohort surges, block closures for maintenance, and utility price inflation on operational capacity and net margins.
              </p>
            </div>
            <button
              onClick={handleRunSimulation}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              Run Scenario Simulation
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
              <label className="text-slate-300 font-medium block">Simulate Additional Resident Intake:</label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="80"
                  step="5"
                  value={extraStudents}
                  onChange={(e) => setExtraStudents(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-500"
                />
                <span className="font-mono text-emerald-400 font-bold w-12 text-right">+{extraStudents}</span>
              </div>
              <span className="text-[10px] text-slate-500 block">Simulate new admissions cohort</span>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
              <label className="text-slate-300 font-medium block">Electricity Tariff Inflation:</label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="-10"
                  max="50"
                  step="5"
                  value={tariffChangePercent}
                  onChange={(e) => setTariffChangePercent(parseInt(e.target.value, 10))}
                  className="w-full accent-cyan-500"
                />
                <span className="font-mono text-cyan-400 font-bold w-12 text-right">+{tariffChangePercent}%</span>
              </div>
              <span className="text-[10px] text-slate-500 block">Simulate grid power rate changes</span>
            </div>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
              <label className="text-slate-300 font-medium block">Simulate Block Closure for Renovation:</label>
              <select
                value={closedBlockId}
                onChange={(e) => setClosedBlockId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
              >
                <option value="none">No Blocks Closed (100% capacity)</option>
                {campus.blocks.map(b => (
                  <option key={b.id} value={b.id}>
                    Close {b.name}
                  </option>
                ))}
              </select>
              <span className="text-[10px] text-slate-500 block">Evaluates displacement risks</span>
            </div>
          </div>

          {simResults && (
            <div className="p-4 bg-slate-950 border border-emerald-500/30 rounded-xl space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Simulation Outcome Projection
                </span>
                <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  simResults.capacityExceeded ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {simResults.capacityExceeded ? 'OVERBOOKING WARNING: EXCEEDS CAPACITY' : 'CAPACITY FEASIBLE'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                <div>
                  <span className="text-slate-500 block">Projected Occupancy:</span>
                  <span className={`font-mono text-base font-bold ${simResults.newOccupancyRate > 100 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {simResults.newOccupancyRate}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Gross Revenue Surge:</span>
                  <span className="font-mono text-base font-bold text-emerald-400">
                    +₹{simResults.projectedRevenueIncrease.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Added Utility Surcharge:</span>
                  <span className="font-mono text-base font-bold text-rose-400">
                    +₹{simResults.projectedUtilityCostIncrease.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Net Operational Impact:</span>
                  <span className="font-mono text-base font-bold text-cyan-400">
                    +₹{simResults.netMarginImpact.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. System Persistence, Migrations & Audit Logs */}
      {adminTab === 'system' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Backups */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-400" />
                  Verified Database Snapshots & Backups
                </h4>
              </div>
              <p className="text-xs text-slate-400">
                Generate verifiable JSON database snapshots with SHA-256 integrity checksums to prevent data loss.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleCreateBackup}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  Take Verified Snapshot
                </button>
              </div>
              {backupStatus && (
                <div className="p-3 bg-slate-950 rounded border border-slate-800 text-[11px] text-slate-300 font-mono">
                  {backupStatus}
                </div>
              )}
            </div>

            {/* Migrations */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-cyan-400" />
                  Reversible Schema Migration Engine
                </h4>
              </div>
              <p className="text-xs text-slate-400">
                Apply versioned schema upgrades or safely roll back to previous versions with automated pre-backup.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRunMigrations}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  Run Pending Migrations
                </button>
                <button
                  onClick={handleRollbackMigration}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
                >
                  Rollback Last Migration
                </button>
              </div>
              {migrationStatus && (
                <div className="p-3 bg-slate-950 rounded border border-slate-800 text-[11px] text-slate-300 font-mono">
                  {migrationStatus}
                </div>
              )}
            </div>
          </div>

          {/* Searchable Audit Logs */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  System Audit Logs & Provenance Ledger
                </h4>
                <span className="text-xs text-slate-400">Immutable operational history recording actor, timestamp, and action</span>
              </div>
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search action or actor..."
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white max-w-xs focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-lg max-h-80">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 sticky top-0 uppercase tracking-wider text-[11px] border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Actor</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Target Entity</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                  {filteredLogs.slice(0, 30).map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/40">
                      <td className="py-2 px-3 text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-white font-sans font-medium">{log.actorName}</td>
                      <td className="py-2 px-3">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 uppercase text-[10px]">
                          {log.actorRole}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-emerald-400 font-semibold">{log.action}</td>
                      <td className="py-2 px-3 text-slate-400">{log.targetEntity}</td>
                      <td className="py-2 px-3 text-slate-300 font-sans max-w-xs truncate" title={log.details}>
                        {log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
