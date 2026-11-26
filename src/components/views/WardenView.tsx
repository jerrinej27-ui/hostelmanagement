import React, { useState } from 'react';
import { CampusConfig, Student, LeaveRequest, AttendanceRecord, WaitlistEntry, Allocation, FacultyResident, GuestBooking, DepartureClearance } from '../../types/index.ts';
import { ShieldCheck, UserCheck, Calendar, Clock, AlertTriangle, Check, X, Users, Search, GraduationCap } from 'lucide-react';
import { StudentDirectory } from '../StudentDirectory.tsx';
import { FacultyDirectory } from '../FacultyDirectory.tsx';

interface WardenViewProps {
  campus: CampusConfig;
  students: Student[];
  leaves: LeaveRequest[];
  attendance: AttendanceRecord[];
  waitlist: WaitlistEntry[];
  allocations: Allocation[];
  onRefreshData: () => void;
  onOpenEmergency: () => void;
  facultyList?: FacultyResident[];
  guestBookings?: GuestBooking[];
  clearances?: DepartureClearance[];
}

export const WardenView: React.FC<WardenViewProps> = ({
  campus,
  students,
  leaves,
  attendance,
  waitlist,
  allocations,
  onRefreshData,
  onOpenEmergency,
  facultyList = [],
  guestBookings = [],
  clearances = [],
}) => {
  const [activeTab, setActiveTab] = useState<'students' | 'leaves' | 'attendance' | 'allocations' | 'faculty' | 'waitlist'>('students');
  const [attendanceStates, setAttendanceStates] = useState<{ [studentId: string]: 'present' | 'absent' | 'on_leave' }>({});
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Handle Leave status update
  const handleLeaveDecision = async (leaveId: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/v1/leaves/${leaveId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setActionSuccessMsg(`Leave application marked ${status.toUpperCase()} and student notified`);
        setTimeout(() => setActionSuccessMsg(null), 3000);
        onRefreshData();
      }
    } catch (err: any) {
      console.error('Leave action error:', err);
    }
  };

  // Submit Night Attendance Roll Call
  const handleSaveAttendance = async () => {
    const records = students.map(s => ({
      studentId: s.id,
      studentName: s.name,
      blockName: s.blockName || 'Aryabhata Hall',
      roomNumber: s.roomNumber || '1101',
      status: attendanceStates[s.id] || 'present',
    }));

    try {
      const res = await fetch('/api/v1/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });
      if (res.ok) {
        setActionSuccessMsg(`Night roll-call attendance saved for ${records.length} residents`);
        setTimeout(() => setActionSuccessMsg(null), 3000);
        onRefreshData();
      }
    } catch (err: any) {
      console.error('Attendance save error:', err);
    }
  };

  const pendingLeaves = leaves.filter(l => l.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Warden Operations & Residential Discipline Desk
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage student room allocations, leave authorizations, daily curfew roll-call, and intelligent waitlists.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenEmergency}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-rose-950/40"
          >
            <AlertTriangle className="w-4 h-4" />
            Broadcast Emergency SOS
          </button>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Sub-nav tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveTab('students')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'students' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Student Directory ({students.length})
        </button>
        <button
          onClick={() => setActiveTab('leaves')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'leaves' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Pending Leaves ({pendingLeaves.length})
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'attendance' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Curfew Roll Call
        </button>
        <button
          onClick={() => setActiveTab('allocations')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'allocations' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          Active Allocations ({allocations.length})
        </button>
        <button
          onClick={() => setActiveTab('faculty')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'faculty' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          Faculty & Quarters ({facultyList.length})
        </button>
        <button
          onClick={() => setActiveTab('waitlist')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'waitlist' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Room Waitlist ({waitlist.length})
        </button>
      </div>

      {/* 0. Student Directory Tab */}
      {activeTab === 'students' && (
        <StudentDirectory
          students={students}
          campus={campus}
          onRefreshData={onRefreshData}
          userRole="warden"
        />
      )}

      {/* Faculty Quarters Tab */}
      {activeTab === 'faculty' && (
        <FacultyDirectory
          facultyList={facultyList}
          campus={campus}
          onRefreshData={onRefreshData}
          guestBookings={guestBookings}
          clearances={clearances}
        />
      )}

      {/* 1. Pending Leave Requests */}
      {activeTab === 'leaves' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white">Outstation Leave Applications</h3>
          {leaves.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">No leave applications lodged.</div>
          ) : (
            <div className="space-y-3">
              {leaves.map((leave) => (
                <div
                  key={leave.id}
                  className="p-4 bg-slate-950 border border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{leave.studentName}</span>
                      <span className="text-slate-500">· Room {leave.roomNumber} ({leave.blockName})</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        leave.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
                        leave.status === 'rejected' ? 'bg-rose-500/20 text-rose-400' :
                        'bg-amber-500/20 text-amber-400'
                      }`}>
                        {leave.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-slate-400">
                      Dates: <span className="text-white font-mono">{leave.startDate}</span> to <span className="text-white font-mono">{leave.endDate}</span> · Destination: <span className="text-slate-200">{leave.destination}</span>
                    </div>
                    <p className="text-slate-400 italic">Reason: "{leave.reason}"</p>
                    <div className="text-[11px] text-emerald-400 font-medium">
                      Guardian Consent: {leave.guardianConsent ? 'Verified via Portal' : 'Pending Confirmation'}
                    </div>
                  </div>

                  {leave.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleLeaveDecision(leave.id, 'approved')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleLeaveDecision(leave.id, 'rejected')}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white rounded text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. Night Curfew Roll Call */}
      {activeTab === 'attendance' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Daily 21:30 Curfew Roll Call Roster</h3>
              <p className="text-xs text-slate-400">Mark student presence status for night campus lock-in.</p>
            </div>
            <button
              onClick={handleSaveAttendance}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              Submit Roll Call
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Reg Number</th>
                  <th className="py-2.5 px-3">Room & Block</th>
                  <th className="py-2.5 px-3">Status Selection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {students.map((s) => {
                  const currentStatus = attendanceStates[s.id] || 'present';
                  return (
                    <tr key={s.id} className="hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-medium text-white">{s.name}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-400">{s.regNumber}</td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {s.roomNumber ? `Room ${s.roomNumber} (${s.blockName})` : 'Unassigned'}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAttendanceStates({ ...attendanceStates, [s.id]: 'present' })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                              currentStatus === 'present' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => setAttendanceStates({ ...attendanceStates, [s.id]: 'absent' })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                              currentStatus === 'absent' ? 'bg-rose-500 text-white font-bold' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            onClick={() => setAttendanceStates({ ...attendanceStates, [s.id]: 'on_leave' })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                              currentStatus === 'on_leave' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            On Leave
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Active Allocations */}
      {activeTab === 'allocations' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white">Verified Bed Allocations</h3>
          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Allocation ID</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Block & Room</th>
                  <th className="py-2.5 px-3">Bed</th>
                  <th className="py-2.5 px-3">Allocated By</th>
                  <th className="py-2.5 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                {allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 text-emerald-400">{a.id}</td>
                    <td className="py-2.5 px-3 text-white font-sans font-medium">{a.studentName}</td>
                    <td className="py-2.5 px-3 text-slate-300 font-sans">{a.blockName} - Room {a.roomNumber}</td>
                    <td className="py-2.5 px-3 text-cyan-400 font-bold">Bed {a.bedNumber}</td>
                    <td className="py-2.5 px-3 text-slate-400 font-sans">{a.allocatedBy}</td>
                    <td className="py-2.5 px-3 text-slate-500">{new Date(a.allocatedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Feature 11: Intelligent Room Waitlist */}
      {activeTab === 'waitlist' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-400" />
              Intelligent Room Waitlist (Feature 11)
            </h3>
            <p className="text-xs text-slate-400">
              Transparent algorithmic matching prioritizing distance from home campus, academic GPA, and verified mobility accessibility needs.
            </p>
          </div>

          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Rank / Score</th>
                  <th className="py-2.5 px-3">Applicant Name</th>
                  <th className="py-2.5 px-3">Preference</th>
                  <th className="py-2.5 px-3">Distance</th>
                  <th className="py-2.5 px-3">GPA</th>
                  <th className="py-2.5 px-3">Accessibility Flag</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {waitlist.map((w, idx) => (
                  <tr key={w.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">
                      #{idx + 1} ({w.priorityScore} pts)
                    </td>
                    <td className="py-2.5 px-3 font-medium text-white">{w.studentName}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        w.roomTypePreference === 'AC' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {w.roomTypePreference}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400 tabular-nums">{w.distanceFromCampusKm} km</td>
                    <td className="py-2.5 px-3 font-mono text-amber-400 font-bold">{w.gpa}</td>
                    <td className="py-2.5 px-3">
                      {w.hasAccessibilityRequirement ? (
                        <span className="text-rose-400 font-semibold">Yes (Ground Floor Req)</span>
                      ) : (
                        <span className="text-slate-500">Standard</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
                        {w.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
