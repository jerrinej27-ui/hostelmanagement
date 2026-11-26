import React, { useState } from 'react';
import { VisitorPass, AttendanceRecord } from '../../types/index.ts';
import { Shield, QrCode, UserCheck, AlertTriangle, CheckCircle2, Clock, Plus } from 'lucide-react';

interface SecurityViewProps {
  visitorPasses: VisitorPass[];
  attendance: AttendanceRecord[];
  onRefreshData: () => void;
}

export const SecurityView: React.FC<SecurityViewProps> = ({
  visitorPasses,
  attendance,
  onRefreshData,
}) => {
  const [passInput, setPassInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Pass State
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [studentId, setStudentId] = useState('stu-101');
  const [purpose, setPurpose] = useState('Parent semester supply drop');

  const handleVerifyPass = async (action: 'entry' | 'exit') => {
    if (!passInput.trim()) return;
    setErrorMsg(null);
    setVerifyResult(null);

    try {
      const res = await fetch('/api/v1/passes/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passNumber: passInput.trim(), action }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pass verification failed');

      setVerifyResult(data);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleIssuePass = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/passes/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorName,
          visitorPhone,
          studentId,
          studentName: 'Arjun Sharma',
          roomNumber: '1101',
          purpose,
          validFrom: new Date().toISOString(),
          validUntil: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
        }),
      });

      if (!res.ok) throw new Error('Failed to issue visitor pass');
      setShowIssueModal(false);
      setVisitorName('');
      setVisitorPhone('');
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            Main Gate Security & Visitor Verification Terminal
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verify student cryptographic QR cards, issue authorized visitor day-passes, and audit curfew roll-call entries.
          </p>
        </div>

        <button
          onClick={() => setShowIssueModal(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Issue Visitor Pass
        </button>
      </div>

      {/* Verification Terminal Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <QrCode className="w-4 h-4 text-emerald-400" />
          Gate Pass Scanner & Validator
        </h3>

        <div className="flex flex-col sm:flex-row items-center gap-3 text-xs max-w-xl">
          <input
            type="text"
            placeholder="Scan QR or enter pass code (e.g. VP-2026-9041)"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono placeholder-slate-500 focus:ring-1 focus:ring-emerald-500"
          />
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleVerifyPass('entry')}
              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold transition-colors whitespace-nowrap"
            >
              Log Entry
            </button>
            <button
              onClick={() => handleVerifyPass('exit')}
              className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors whitespace-nowrap"
            >
              Log Exit
            </button>
          </div>
        </div>

        {verifyResult && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs space-y-1">
            <div className="flex items-center justify-between text-emerald-400 font-bold">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Pass Status: Valid & Authorized
              </span>
              <span className="font-mono">{verifyResult.pass?.passNumber}</span>
            </div>
            <p className="text-slate-300">
              Visitor: <span className="font-bold text-white">{verifyResult.pass?.visitorName}</span> · Visiting: <span className="text-white">{verifyResult.pass?.studentName} (Room {verifyResult.pass?.roomNumber})</span>
            </p>
            <span className="text-[11px] text-slate-400 block">
              Message: {verifyResult.message}
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Visitor Day Passes Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white">Active & Recent Visitor Passes</h3>
        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Pass Code</th>
                <th className="py-2.5 px-3">Visitor Name</th>
                <th className="py-2.5 px-3">Resident Contact</th>
                <th className="py-2.5 px-3">Purpose</th>
                <th className="py-2.5 px-3">Valid Until</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {visitorPasses.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 text-emerald-400 font-bold">{p.passNumber}</td>
                  <td className="py-2.5 px-3 text-white font-sans font-medium">{p.visitorName} ({p.visitorPhone})</td>
                  <td className="py-2.5 px-3 text-slate-300 font-sans">{p.studentName} (Room {p.roomNumber})</td>
                  <td className="py-2.5 px-3 text-slate-400 font-sans">{p.purpose}</td>
                  <td className="py-2.5 px-3 text-slate-400">{new Date(p.validUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      p.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' :
                      p.status === 'used' ? 'bg-slate-800 text-slate-400' : 'bg-rose-500/20 text-rose-400'
                    }`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Issue Visitor Pass */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form onSubmit={handleIssuePass} className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white">Issue Temporary Visitor Gate Pass</h3>
            <div>
              <label className="text-slate-400 block mb-1">Visitor Full Name</label>
              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Visitor Phone Number</label>
              <input
                type="tel"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white font-mono"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Visiting Student</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
              >
                <option value="stu-101">Arjun Sharma (Room 1101, Aryabhata)</option>
                <option value="stu-102">Priya Sundaram (Room 1102, Aryabhata)</option>
                <option value="stu-103">Karthik Raja (Room 2101, Kaveri)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Purpose of Visit</label>
              <input
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
                required
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="px-3 py-1.5 text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded"
              >
                Issue Digital Pass
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
