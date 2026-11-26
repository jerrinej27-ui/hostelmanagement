import React, { useState } from 'react';
import { FacultyResident, CampusConfig, DepartureClearance, GuestBooking } from '../types/index.ts';
import {
  GraduationCap, Plus, Search, Building, UserCheck, Phone,
  Mail, Car, Users, LogOut, CheckCircle2, AlertCircle, Calendar,
  ShieldCheck, ArrowUpRight, DollarSign
} from 'lucide-react';

interface FacultyDirectoryProps {
  facultyList: FacultyResident[];
  campus: CampusConfig;
  onRefreshData: () => void;
  guestBookings?: GuestBooking[];
  clearances?: DepartureClearance[];
}

export const FacultyDirectory: React.FC<FacultyDirectoryProps> = ({
  facultyList,
  campus,
  onRefreshData,
  guestBookings = [],
  clearances = [],
}) => {
  const [activeTab, setActiveTab] = useState<'faculty' | 'guests' | 'clearances'>('faculty');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddFacultyModalOpen, setIsAddFacultyModalOpen] = useState(false);
  const [isAddGuestModalOpen, setIsAddGuestModalOpen] = useState(false);
  const [isVacateModalOpen, setIsVacateModalOpen] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyResident | null>(null);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Faculty Form
  const [facultyForm, setFacultyForm] = useState({
    facultyId: '',
    name: '',
    designation: 'Professor' as FacultyResident['designation'],
    department: 'Computer Science & AI',
    email: '',
    phone: '',
    emergencyPhone: '',
    familyDependentsCount: 2,
    vehicleNumber: '',
    quarterNumber: '3104',
    blockName: campus.blocks[0]?.name || 'Bhabha International',
    roomType: 'AC' as 'AC' | 'Non-AC',
    monthlyHRA: 18000,
  });

  // New Guest Form
  const [guestForm, setGuestForm] = useState({
    eventName: 'International AI & Robotics Colloquium 2026',
    guestName: '',
    institutionOrOrganization: 'Stanford AI Institute',
    phone: '',
    email: '',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
    roomNumber: '3101',
    blockName: campus.blocks[0]?.name || 'Bhabha International',
    guestCount: 1,
    totalFee: 8000,
  });

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const filteredFaculty = facultyList.filter(f =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.facultyId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (f.quarterNumber && f.quarterNumber.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // 1. Add Faculty
  const handleAddFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...facultyForm,
        familyDependentsCount: Number(facultyForm.familyDependentsCount),
        monthlyHRA: Number(facultyForm.monthlyHRA),
        allotmentDate: new Date().toISOString().split('T')[0],
        status: 'active',
      };

      const res = await fetch('/api/v1/faculty/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to allot faculty quarters');

      showFeedback('success', `Quarters ${payload.quarterNumber} successfully allotted to ${payload.name}.`);
      setIsAddFacultyModalOpen(false);
      onRefreshData();
      setFacultyForm({
        facultyId: '',
        name: '',
        designation: 'Professor',
        department: 'Computer Science & AI',
        email: '',
        phone: '',
        emergencyPhone: '',
        familyDependentsCount: 2,
        vehicleNumber: '',
        quarterNumber: '3105',
        blockName: campus.blocks[0]?.name || 'Bhabha International',
        roomType: 'AC',
        monthlyHRA: 18000,
      });
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Vacate Faculty Quarters
  const handleVacateFaculty = async () => {
    if (!selectedFaculty) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/faculty/${selectedFaculty.id}/vacate`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to vacate quarters');

      showFeedback('success', `Quarters ${selectedFaculty.quarterNumber} vacated for ${selectedFaculty.name}.`);
      setIsVacateModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Add Guest Booking
  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...guestForm,
        guestCount: Number(guestForm.guestCount),
        totalFee: Number(guestForm.totalFee),
      };

      const res = await fetch('/api/v1/guests/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register guest accommodation');

      showFeedback('success', `Event guest accommodation booked for ${payload.guestName} in Room ${payload.roomNumber}.`);
      setIsAddGuestModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalOccupiedQuarters = facultyList.filter(f => f.status === 'active').length;
  const totalMonthlyHRA = facultyList.filter(f => f.status === 'active').reduce((acc, f) => acc + (f.monthlyHRA || 0), 0);

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Top Banner and Navigation */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">Faculty Quarters & Event Accommodations</h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                {totalOccupiedQuarters} Quarters Allotted
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Residential quarters for permanent faculty, professors, visiting scholars, and event-based delegate suites.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsAddGuestModalOpen(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              Book Event Guest
            </button>
            <button
              onClick={() => setIsAddFacultyModalOpen(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-950/40"
            >
              <Plus className="w-4 h-4" />
              Allot Faculty Quarters
            </button>
          </div>
        </div>

        {/* Metric summary */}
        <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400">Occupied Quarters</span>
            <div className="text-lg font-bold text-white font-mono">{totalOccupiedQuarters}</div>
          </div>
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400">Total Monthly HRA</span>
            <div className="text-lg font-bold text-emerald-400 font-mono">₹{totalMonthlyHRA.toLocaleString()}</div>
          </div>
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400">Active Event Guests</span>
            <div className="text-lg font-bold text-cyan-400 font-mono">{guestBookings.length}</div>
          </div>
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400">Departure Clearances</span>
            <div className="text-lg font-bold text-amber-400 font-mono">{clearances.length}</div>
          </div>
        </div>

        {/* Tab switch */}
        <div className="flex items-center gap-2 border-b border-slate-800 mt-6 pt-2 pb-2 text-xs">
          <button
            onClick={() => setActiveTab('faculty')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors ${
              activeTab === 'faculty' ? 'bg-slate-800 text-indigo-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            Permanent Faculty Residents ({facultyList.length})
          </button>
          <button
            onClick={() => setActiveTab('guests')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors ${
              activeTab === 'guests' ? 'bg-slate-800 text-indigo-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            External Event & Guest Suites ({guestBookings.length})
          </button>
          <button
            onClick={() => setActiveTab('clearances')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors ${
              activeTab === 'clearances' ? 'bg-slate-800 text-indigo-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            Departure Clearances & Caution Deposit Refunds ({clearances.length})
          </button>
        </div>
      </div>

      {/* 1. Permanent Faculty Tab */}
      {activeTab === 'faculty' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search faculty name, ID, or department..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50"
            />
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono">
                  <tr>
                    <th className="py-3 px-4">Faculty Member</th>
                    <th className="py-3 px-4">Employee ID & Dept</th>
                    <th className="py-3 px-4">Quarter & Block</th>
                    <th className="py-3 px-4">Monthly HRA</th>
                    <th className="py-3 px-4">Dependents & Vehicle</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredFaculty.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-500">
                        No permanent faculty resident records found.
                      </td>
                    </tr>
                  ) : (
                    filteredFaculty.map(faculty => (
                      <tr key={faculty.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-white">{faculty.name}</div>
                          <div className="text-[11px] text-indigo-400">{faculty.designation}</div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-mono text-emerald-400 font-medium">{faculty.facultyId}</div>
                          <div className="text-[11px] text-slate-400">{faculty.department}</div>
                        </td>

                        <td className="py-3 px-4 font-mono">
                          {faculty.quarterNumber ? (
                            <div>
                              <span className="text-white font-semibold">Quarter {faculty.quarterNumber}</span>
                              <div className="text-[11px] text-slate-400 font-sans">{faculty.blockName} ({faculty.roomType})</div>
                            </div>
                          ) : (
                            <span className="text-slate-500 italic font-sans text-[11px]">Vacated</span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-mono text-emerald-400">
                          ₹{faculty.monthlyHRA?.toLocaleString()}/mo
                        </td>

                        <td className="py-3 px-4">
                          <div className="text-slate-300">{faculty.familyDependentsCount || 0} Dependents</div>
                          <div className="text-[11px] text-slate-400 font-mono">{faculty.vehicleNumber || 'No vehicle'}</div>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                              faculty.status === 'active'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {faculty.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          {faculty.status === 'active' && (
                            <button
                              onClick={() => {
                                setSelectedFaculty(faculty);
                                setIsVacateModalOpen(true);
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded transition-colors text-[11px]"
                            >
                              Vacate Quarter
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. External Event & Guest Suites Tab */}
      {activeTab === 'guests' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono">
                <tr>
                  <th className="py-3 px-4">Guest Name</th>
                  <th className="py-3 px-4">Event & Affiliation</th>
                  <th className="py-3 px-4">Assigned Room</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4">Total Fee</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {guestBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">
                      No active event guest bookings recorded.
                    </td>
                  </tr>
                ) : (
                  guestBookings.map(gb => (
                    <tr key={gb.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{gb.guestName}</div>
                        <div className="text-[11px] text-slate-400">{gb.phone}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-indigo-400 font-medium">{gb.eventName}</div>
                        <div className="text-[11px] text-slate-400">{gb.institutionOrOrganization}</div>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        Room {gb.roomNumber} ({gb.blockName})
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-300">
                        {gb.checkInDate} → {gb.checkOutDate}
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-400">
                        ₹{gb.totalFee.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {gb.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Departure Clearances Tab */}
      {activeTab === 'clearances' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Room & Block</th>
                  <th className="py-3 px-4">Keys & Inspection</th>
                  <th className="py-3 px-4">Caution Deposit</th>
                  <th className="py-3 px-4">Deductions</th>
                  <th className="py-3 px-4">Net Refund Processed</th>
                  <th className="py-3 px-4">Clearance Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {clearances.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-500">
                      No departure clearances filed yet.
                    </td>
                  </tr>
                ) : (
                  clearances.map(clr => (
                    <tr key={clr.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-semibold text-white">{clr.residentName}</td>
                      <td className="py-3 px-4 font-mono">Room {clr.roomNumber} ({clr.blockName})</td>
                      <td className="py-3 px-4 text-emerald-400">
                        {clr.keysHandedOver ? '✓ Keys Handed Over' : 'Pending'}
                      </td>
                      <td className="py-3 px-4 font-mono">₹{clr.cautionDepositAmount.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-rose-400">₹{clr.damageDeductions.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-emerald-400 font-bold">₹{clr.refundAmount.toLocaleString()}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{clr.clearanceDate.split('T')[0]}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ALLOT FACULTY QUARTERS */}
      {isAddFacultyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">Allot Permanent Faculty Quarters</h3>
              </div>
              <button onClick={() => setIsAddFacultyModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddFaculty} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Faculty Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Prof. S. R. Ramanujan"
                    value={facultyForm.name}
                    onChange={e => setFacultyForm({ ...facultyForm, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Employee ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="FAC-CS-301"
                    value={facultyForm.facultyId}
                    onChange={e => setFacultyForm({ ...facultyForm, facultyId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Designation</label>
                  <select
                    value={facultyForm.designation}
                    onChange={e => setFacultyForm({ ...facultyForm, designation: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Dean">Dean</option>
                    <option value="Visiting Fellow">Visiting Fellow</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={facultyForm.department}
                    onChange={e => setFacultyForm({ ...facultyForm, department: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={facultyForm.email}
                    onChange={e => setFacultyForm({ ...facultyForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={facultyForm.phone}
                    onChange={e => setFacultyForm({ ...facultyForm, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Quarter Number</label>
                  <input
                    type="text"
                    required
                    value={facultyForm.quarterNumber}
                    onChange={e => setFacultyForm({ ...facultyForm, quarterNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Monthly HRA (₹)</label>
                  <input
                    type="number"
                    value={facultyForm.monthlyHRA}
                    onChange={e => setFacultyForm({ ...facultyForm, monthlyHRA: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddFacultyModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold"
                >
                  {isSubmitting ? 'Allotting...' : 'Allot Quarters'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BOOK EVENT GUEST */}
      {isAddGuestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Register Event Guest Accommodation</h3>
              </div>
              <button onClick={() => setIsAddGuestModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddGuest} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">Conference / Event Name</label>
                <input
                  type="text"
                  required
                  value={guestForm.eventName}
                  onChange={e => setGuestForm({ ...guestForm, eventName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Guest Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Dr. Gregory Hinton"
                    value={guestForm.guestName}
                    onChange={e => setGuestForm({ ...guestForm, guestName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Organization</label>
                  <input
                    type="text"
                    value={guestForm.institutionOrOrganization}
                    onChange={e => setGuestForm({ ...guestForm, institutionOrOrganization: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Check-in Date</label>
                  <input
                    type="date"
                    required
                    value={guestForm.checkInDate}
                    onChange={e => setGuestForm({ ...guestForm, checkInDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Check-out Date</label>
                  <input
                    type="date"
                    required
                    value={guestForm.checkOutDate}
                    onChange={e => setGuestForm({ ...guestForm, checkOutDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Suite / Room #</label>
                  <input
                    type="text"
                    required
                    value={guestForm.roomNumber}
                    onChange={e => setGuestForm({ ...guestForm, roomNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Total Fee (₹)</label>
                  <input
                    type="number"
                    value={guestForm.totalFee}
                    onChange={e => setGuestForm({ ...guestForm, totalFee: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddGuestModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-semibold"
                >
                  {isSubmitting ? 'Booking...' : 'Confirm Guest Reservation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VACATE QUARTERS */}
      {isVacateModalOpen && selectedFaculty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-white">Vacate Faculty Quarters?</h3>
            <p className="text-slate-300 leading-relaxed">
              Are you sure you want to vacate Quarters {selectedFaculty.quarterNumber} for <span className="font-semibold text-white">{selectedFaculty.name}</span> ({selectedFaculty.designation})? The residential quarter will be marked available immediately.
            </p>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsVacateModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVacateFaculty}
                disabled={isSubmitting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold"
              >
                {isSubmitting ? 'Vacating...' : 'Confirm Vacate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
